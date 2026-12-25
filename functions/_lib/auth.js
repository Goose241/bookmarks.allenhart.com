const GOOGLE_JWKS_URL = "https://www.googleapis.com/oauth2/v3/certs";
const SESSION_COOKIE_NAME = "bm_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

let jwksCache = { keys: null, fetchedAt: 0 };

export function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

function base64UrlToUint8Array(str) {
  const pad = "=".repeat((4 - (str.length % 4)) % 4);
  const base64 = (str + pad).replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function uint8ArrayToBase64Url(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function encodeJsonB64Url(obj) {
  return uint8ArrayToBase64Url(new TextEncoder().encode(JSON.stringify(obj)));
}

function decodeJsonB64Url(str) {
  return JSON.parse(new TextDecoder().decode(base64UrlToUint8Array(str)));
}

async function getGoogleJwks(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && jwksCache.keys && now - jwksCache.fetchedAt < 3600_000) {
    return jwksCache.keys;
  }
  const resp = await fetch(GOOGLE_JWKS_URL, { cf: { cacheTtl: 3600 } });
  if (!resp.ok) throw new Error("Failed to fetch Google JWKS");
  const data = await resp.json();
  jwksCache = { keys: data.keys || [], fetchedAt: now };
  return jwksCache.keys;
}

export async function verifyGoogleIdToken(idToken, expectedClientId) {
  if (!idToken || typeof idToken !== "string") {
    throw new Error("Missing Google credential token");
  }
  const parts = idToken.split(".");
  if (parts.length !== 3) {
    throw new Error("Malformed JWT");
  }
  const [headerB64, payloadB64, sigB64] = parts;
  const header = decodeJsonB64Url(headerB64);
  const payload = decodeJsonB64Url(payloadB64);

  if (header.alg !== "RS256" || !header.kid) {
    throw new Error("Unsupported JWT algorithm");
  }

  let keys = await getGoogleJwks(false);
  let jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) {
    keys = await getGoogleJwks(true);
    jwk = keys.find((k) => k.kid === header.kid);
  }
  if (!jwk) {
    throw new Error("Matching Google signing key not found");
  }

  const cryptoKey = await crypto.subtle.importKey(
    "jwk",
    jwk,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"]
  );

  const signedData = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
  const signature = base64UrlToUint8Array(sigB64);
  const valid = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    cryptoKey,
    signature,
    signedData
  );
  if (!valid) {
    throw new Error("Invalid Google token signature");
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (payload.iss !== "https://accounts.google.com" && payload.iss !== "accounts.google.com") {
    throw new Error("Invalid token issuer");
  }
  if (payload.aud !== expectedClientId) {
    throw new Error("Token audience mismatch");
  }
  if (typeof payload.exp !== "number" || payload.exp <= nowSec) {
    throw new Error("Token expired");
  }
  if (typeof payload.nbf === "number" && payload.nbf > nowSec + 60) {
    throw new Error("Token not yet valid");
  }
  if (payload.email_verified !== true || typeof payload.email !== "string") {
    throw new Error("Google account email is not verified");
  }

  return {
    email: payload.email.toLowerCase().trim(),
    name: payload.name || payload.email,
    picture: payload.picture || "",
    sub: payload.sub || "",
  };
}

async function getHmacKey(secret) {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export async function createSessionCookieHeader(user, secret, requestUrl) {
  const payload = {
    email: user.email,
    name: user.name,
    picture: user.picture || "",
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const payloadB64 = encodeJsonB64Url(payload);
  const key = await getHmacKey(secret);
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(payloadB64)
  );
  const token = `${payloadB64}.${uint8ArrayToBase64Url(new Uint8Array(sig))}`;
  const isHttps = requestUrl.startsWith("https:");
  const secureFlag = isHttps ? "; Secure" : "";
  return `${SESSION_COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_TTL_SECONDS}${secureFlag}`;
}

export function clearSessionCookieHeader(requestUrl) {
  const isHttps = requestUrl.startsWith("https:");
  const secureFlag = isHttps ? "; Secure" : "";
  return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag}`;
}

function getCookie(request, name) {
  const raw = request.headers.get("Cookie") || "";
  const parts = raw.split(";");
  for (const part of parts) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) return part.slice(idx + 1).trim();
  }
  return null;
}

export async function getAllowedEmails(env) {
  const baseRaw = env.ALLOWED_EMAILS || "goose241@gmail.com";
  const base = baseRaw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const set = new Set(base);

  if (env.BOOKMARKS_KV) {
    try {
      const extra = await env.BOOKMARKS_KV.get("allowed_emails", "json");
      if (Array.isArray(extra)) {
        for (const e of extra) {
          if (typeof e === "string" && e.includes("@")) {
            set.add(e.trim().toLowerCase());
          }
        }
      }
    } catch (_) {}
  }
  return { ownerEmails: base, allAllowed: Array.from(set), set };
}

export async function readSessionUser(request, env) {
  const secret = env.SESSION_SECRET;
  if (!secret) return null;
  const token = getCookie(request, SESSION_COOKIE_NAME);
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;

  try {
    const key = await getHmacKey(secret);
    const sig = base64UrlToUint8Array(sigB64);
    const ok = await crypto.subtle.verify(
      "HMAC",
      key,
      sig,
      new TextEncoder().encode(payloadB64)
    );
    if (!ok) return null;

    const payload = decodeJsonB64Url(payloadB64);
    const nowSec = Math.floor(Date.now() / 1000);
    if (!payload || typeof payload.exp !== "number" || payload.exp <= nowSec) {
      return null;
    }
    if (typeof payload.email !== "string") return null;

    const { set } = await getAllowedEmails(env);
    if (!set.has(payload.email.toLowerCase())) {
      return null;
    }

    return {
      email: payload.email.toLowerCase(),
      name: payload.name || payload.email,
      picture: payload.picture || "",
    };
  } catch (_) {
    return null;
  }
}
