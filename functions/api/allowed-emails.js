import { jsonResponse, readSessionUser, getAllowedEmails } from "../_lib/auth.js";

export async function onRequestPut({ request, env }) {
  const user = await readSessionUser(request, env);
  if (!user) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }
  if (!env.BOOKMARKS_KV) {
    return jsonResponse({ error: "BOOKMARKS_KV binding is not configured." }, 503);
  }

  let body;
  try {
    body = await request.json();
  } catch (_) {
    return jsonResponse({ error: "Invalid JSON" }, 400);
  }

  if (!Array.isArray(body?.emails)) {
    return jsonResponse({ error: "emails array required" }, 400);
  }

  const cleaned = Array.from(
    new Set(
      body.emails
        .map((e) => String(e || "").trim().toLowerCase())
        .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))
    )
  ).slice(0, 25);

  await env.BOOKMARKS_KV.put("allowed_emails", JSON.stringify(cleaned));
  const { ownerEmails, allAllowed } = await getAllowedEmails(env);
  return jsonResponse({ ok: true, ownerEmails, allowedEmails: allAllowed });
}
