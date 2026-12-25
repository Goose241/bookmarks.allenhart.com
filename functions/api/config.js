import { jsonResponse } from "../_lib/auth.js";

export async function onRequestGet({ env }) {
  return jsonResponse({
    googleClientId: (env.GOOGLE_CLIENT_ID || "").trim(),
  });
}
