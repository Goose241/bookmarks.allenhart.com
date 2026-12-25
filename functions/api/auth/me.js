import { jsonResponse, readSessionUser, getAllowedEmails } from "../../_lib/auth.js";

export async function onRequestGet({ request, env }) {
  const user = await readSessionUser(request, env);
  if (!user) {
    return jsonResponse({ authenticated: false, user: null });
  }
  const { ownerEmails, allAllowed } = await getAllowedEmails(env);
  return jsonResponse({
    authenticated: true,
    user,
    ownerEmails,
    allowedEmails: allAllowed,
  });
}
