import { jsonResponse, readSessionUser } from "../_lib/auth.js";

const KV_KEY = "library_v1";

function sanitizeUrl(url) {
  if (typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (/^(https?:\/\/|mailto:|tel:)/i.test(trimmed)) return trimmed;
  return "https://" + trimmed;
}

function sanitizeLibrary(raw) {
  if (!raw || !Array.isArray(raw.sections)) {
    throw new Error("Invalid bookmark library format: sections array required");
  }
  const sections = raw.sections.map((sec, sIdx) => {
    const id = String(sec.id || `section-${sIdx + 1}`)
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "-")
      .replace(/-+/g, "-")
      .slice(0, 48) || `section-${sIdx + 1}`;
    const label = String(sec.label || "Untitled").trim().slice(0, 80);
    const icon = String(sec.icon || "📁").trim().slice(0, 8);
    const groups = Array.isArray(sec.groups)
      ? sec.groups.map((grp, gIdx) => {
          const cleanItems = (arr) =>
            Array.isArray(arr)
              ? arr
                  .map((it, iIdx) => {
                    const url = sanitizeUrl(it?.url);
                    if (!url) return null;
                    const item = {
                      id: String(it.id || `${id}-${gIdx}-${iIdx}-${Date.now()}`).slice(0, 96),
                      title: String(it.title || url).trim().slice(0, 160),
                      url,
                    };
                    if (it.tag) item.tag = String(it.tag).trim().slice(0, 48);
                    if (it.tagClass) item.tagClass = String(it.tagClass).trim().slice(0, 24);
                    if (it.copy) item.copy = String(it.copy).trim().slice(0, 200);
                    if (it.private === true) item.private = true;
                    return item;
                  })
                  .filter(Boolean)
              : [];

          const cleanNotes = Array.isArray(grp.notes)
            ? grp.notes
                .map((n) => {
                  const labelStr = String(n?.label || "").trim().slice(0, 80);
                  const valStr = String(n?.value || "").trim().slice(0, 240);
                  if (!labelStr && !valStr) return null;
                  const note = { label: labelStr || "Note", value: valStr };
                  if (n?.href && /^(https?:\/\/|mailto:|tel:)/i.test(String(n.href).trim())) {
                    note.href = String(n.href).trim();
                  }
                  if (n?.copy) note.copy = String(n.copy).trim().slice(0, 240);
                  return note;
                })
                .filter(Boolean)
            : [];

          const g = {
            id: String(grp.id || `${id}-grp-${gIdx + 1}`).slice(0, 96),
            title: String(grp.title || "Links").trim().slice(0, 100),
            accent: grp.accent === "magenta" ? "magenta" : "cyan",
            items: cleanItems(grp.items),
          };
          if (grp.private === true) g.private = true;
          if (cleanNotes.length > 0) g.notes = cleanNotes;
          const dep = cleanItems(grp.deprecated);
          if (dep.length > 0) g.deprecated = dep;
          return g;
        })
      : [];
    const s = { id, label, icon, groups };
    if (sec.private === true) s.private = true;
    return s;
  });

  const quickGoogle = Array.isArray(raw.quickGoogle)
    ? raw.quickGoogle
        .map((q) => {
          const url = sanitizeUrl(q?.url);
          if (!url) return null;
          const item = { title: String(q.title || url).trim().slice(0, 60), url };
          if (q.private === true) item.private = true;
          return item;
        })
        .filter(Boolean)
    : undefined;

  return { sections, ...(quickGoogle !== undefined ? { quickGoogle } : {}) };
}

function stripPrivateForPublic(library) {
  if (!library || !Array.isArray(library.sections)) return library;
  const publicSections = [];
  for (const sec of library.sections) {
    if (sec.private === true) continue;
    const publicGroups = [];
    for (const grp of sec.groups || []) {
      if (grp.private === true) continue;
      const items = (grp.items || []).filter((it) => it.private !== true);
      const deprecated = (grp.deprecated || []).filter((it) => it.private !== true);
      const notes = grp.notes || [];
      if (items.length === 0 && deprecated.length === 0 && notes.length === 0) continue;
      const cleanGrp = { ...grp, items };
      if (deprecated.length > 0) cleanGrp.deprecated = deprecated;
      else delete cleanGrp.deprecated;
      publicGroups.push(cleanGrp);
    }
    if (publicGroups.length > 0) {
      publicSections.push({ ...sec, groups: publicGroups });
    }
  }
  const publicQuick = Array.isArray(library.quickGoogle)
    ? library.quickGoogle.filter((q) => q.private !== true)
    : undefined;
  return {
    ...library,
    sections: publicSections,
    ...(publicQuick !== undefined ? { quickGoogle: publicQuick } : {}),
  };
}

export async function onRequestGet({ request, env }) {
  if (!env.BOOKMARKS_KV) {
    return jsonResponse({ source: "default", library: null });
  }
  try {
    const stored = await env.BOOKMARKS_KV.get(KV_KEY, "json");
    if (!stored) {
      return jsonResponse({ source: "default", library: null });
    }
    const user = await readSessionUser(request, env);
    const library = user ? stored : stripPrivateForPublic(stored);
    return jsonResponse({ source: "kv", library });
  } catch (err) {
    return jsonResponse({ error: "Failed to read bookmarks from KV" }, 500);
  }
}

export async function onRequestPut({ request, env }) {
  const user = await readSessionUser(request, env);
  if (!user) {
    return jsonResponse({ error: "Sign in with an authorized Google account to save changes." }, 401);
  }
  if (!env.BOOKMARKS_KV) {
    return jsonResponse({ error: "BOOKMARKS_KV binding is not configured." }, 503);
  }

  let body;
  try {
    const rawText = await request.text();
    if (rawText.length > 2_000_000) {
      return jsonResponse({ error: "Payload too large (max 2 MB)" }, 413);
    }
    body = JSON.parse(rawText);
  } catch (_) {
    return jsonResponse({ error: "Invalid JSON payload" }, 400);
  }

  let clean;
  try {
    clean = sanitizeLibrary(body);
  } catch (err) {
    return jsonResponse({ error: err.message }, 400);
  }

  const saved = {
    ...clean,
    updatedAt: new Date().toISOString(),
    updatedBy: user.email,
  };

  await env.BOOKMARKS_KV.put(KV_KEY, JSON.stringify(saved));
  return jsonResponse({ ok: true, updatedAt: saved.updatedAt, updatedBy: saved.updatedBy });
}
