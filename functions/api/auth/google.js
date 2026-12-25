import {
  jsonResponse,
  verifyGoogleIdToken,
  getAllowedEmails,
  createSessionCookieHeader,
} from "../../_lib/auth.js";

export async function onRequestPost({ request, env }) {
  const clientId = (env.GOOGLE_CLIENT_ID || "").trim();
  const sessionSecret = env.SESSION_SECRET;
  if (!clientId) {
    return jsonResponse(
      { error: "Google Sign-In is not configured yet (missing GOOGLE_CLIENT_ID)." },
      503
    );
  }
  if (!sessionSecret) {
    return jsonResponse(
      { error: "Server session secret is not configured." },
      503
    );
  }

  let body;
  try {
    body = await request.json();
  } catch (_) {
    return jsonResponse({ error: "Invalid JSON body" }, 400);
  }

  let user;
  try {
    user = await verifyGoogleIdToken(body?.credential, clientId);
  } catch (err) {
    return jsonResponse({ error: err.message || "Google token verification failed" }, 401);
  }

  const { set, ownerEmails, allAllowed } = await getAllowedEmails(env);
  if (!set.has(user.email)) {
    return jsonResponse(
      {
        error: `The Google account "${user.email}" is not authorized to edit bookmarks.allenhart.com.`,
      },
      403
    );
  }

  const cookieHeader = await createSessionCookieHeader(user, sessionSecret, request.url);
  return jsonResponse(
    {
      authenticated: true,
      user,
      ownerEmails,
      allowedEmails: allAllowed,
    },
    200,
    { "Set-Cookie": cookieHeader }
  );
}
