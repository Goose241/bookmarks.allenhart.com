(function () {
  var COLLAPSE_KEY = "allenhart_bookmarks_collapsed";
  var PINS_KEY = "allenhart_bookmarks_pins";
  var THEME_KEY = "allenhart_bookmarks_theme";
  var EDIT_LOCK_KEY = "allenhart_bookmarks_edit_locked";

  var state = {
    library: cloneDefaultLibrary(),
    tab: "all",
    query: "",
    pinnedOnly: false,
    pinned: [],
    collapsed: {},
    auth: {
      authenticated: false,
      user: null,
      ownerEmails: ["goose241@gmail.com"],
      allowedEmails: ["goose241@gmail.com"],
      googleClientId: ""
    },
    editingBookmark: null,
    editingCategory: null,
    editingSectionId: null,
    editingQuickIdx: null,
    organizeDraft: null,
    dragPayload: null,
    importParsed: null,
    lastSnapshot: null,
    saving: false,
    loaded: false,
    editLocked: false,
    guestPreview: false
  };

  function isEditorView() {
    return !!(state.auth.authenticated && !state.editLocked && !state.guestPreview);
  }

  function cloneDefaultLibrary() {
    var src = window.BOOKMARKS_DATA || { quickGoogle: [], sections: [] };
    var copy = JSON.parse(JSON.stringify({
      quickGoogle: src.quickGoogle || [],
      sections: src.sections || []
    }));
    ensureIds(copy);
    return copy;
  }

  function ensureIds(lib) {
    (lib.sections || []).forEach(function (sec, sIdx) {
      if (!sec.id) sec.id = slugify(sec.label || "section-" + (sIdx + 1));
      if (!sec.icon) sec.icon = "📁";
      (sec.groups || []).forEach(function (grp, gIdx) {
        if (!grp.id) grp.id = sec.id + "__" + slugify(grp.title || "group-" + (gIdx + 1));
        if (!grp.accent) grp.accent = gIdx % 2 === 1 ? "magenta" : "cyan";
        (grp.items || []).forEach(function (it, iIdx) {
          if (!it.id) it.id = grp.id + "__" + iIdx + "_" + Math.random().toString(36).slice(2, 7);
        });
        (grp.deprecated || []).forEach(function (it, iIdx) {
          if (!it.id) it.id = grp.id + "__dep_" + iIdx;
        });
      });
    });
  }

  function slugify(str) {
    return String(str || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 42) || "item";
  }

  function loadLocalPrefs() {
    try {
      var savedPins = JSON.parse(localStorage.getItem(PINS_KEY) || "[]");
      if (Array.isArray(savedPins)) state.pinned = savedPins;
    } catch (e) {}
    try {
      var savedCol = JSON.parse(localStorage.getItem(COLLAPSE_KEY) || "{}");
      if (savedCol && typeof savedCol === "object") state.collapsed = savedCol;
    } catch (e) {}
    try {
      state.editLocked = localStorage.getItem(EDIT_LOCK_KEY) === "1";
    } catch (e) {}
  }

  function saveEditLock() {
    try { localStorage.setItem(EDIT_LOCK_KEY, state.editLocked ? "1" : "0"); } catch (e) {}
  }

  function savePins() {
    try { localStorage.setItem(PINS_KEY, JSON.stringify(state.pinned)); } catch (e) {}
  }

  function saveCollapsed() {
    try { localStorage.setItem(COLLAPSE_KEY, JSON.stringify(state.collapsed)); } catch (e) {}
  }

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function escAttr(str) {
    return esc(str).replace(/'/g, "&#39;");
  }

  function jsArg(str) {
    return esc(String(str || "").replace(/\\/g, "\\\\").replace(/'/g, "\\'"));
  }

  function getHost(url) {
    try { return new URL(url).hostname; } catch (e) { return url; }
  }

  function displayUrl(url) {
    return String(url || "").replace(/^https?:\/\//i, "").replace(/\/$/, "");
  }

  function normalizeUrl(url) {
    var u = String(url || "").trim();
    if (!u) return "";
    if (!/^(https?:\/\/|mailto:|tel:)/i.test(u)) u = "https://" + u;
    return u;
  }

  function canonicalUrlKey(url) {
    try {
      var parsed = new URL(normalizeUrl(url));
      return (parsed.hostname.replace(/^www\./i, "") + parsed.pathname.replace(/\/+$/, "") + parsed.search).toLowerCase();
    } catch (e) {
      return String(url || "").trim().toLowerCase();
    }
  }

  function isPrivateOrNoFavicon(host) {
    if (/^(\d{1,3}\.){3}\d{1,3}$/.test(host) || host.endsWith(".local") || host === "localhost") return true;
    return /\.(mil|us)$/.test(host) ||
      /(allenhart\.com|gdit\.com|cloudflareaccess\.com|apogeeusa\.com|mydeltekgcc\.com|ultipro\.com|peraton\.com|perspecta\.com|procas\.com|d2armorpicker\.com|cwahm\.com)$/i.test(host);
  }

  function resolveFaviconUrl(url) {
    var parsed;
    try { parsed = new URL(normalizeUrl(url)); } catch (e) { return null; }
    var host = parsed.hostname.toLowerCase();
    var path = parsed.pathname.toLowerCase();

    // Hart family sites — use each site's own neon heart emblem
    if (host === "bookmarks.allenhart.com" || host === "www.allenhart.com" || host === "allenhart.com" || host === "bookmarks-allenhart.pages.dev") {
      return { src: "/media/logo-header.jpg?v=2", cover: true };
    }
    if (host === "tree.allenhart.com") {
      return { src: "https://tree.allenhart.com/favicon.png", cover: true };
    }
    if (host === "recipes.allenhart.com") {
      return { src: "https://recipes.allenhart.com/favicon.png", cover: true };
    }

    if (isPrivateOrNoFavicon(host)) return null;

    // Official Google product icons (Google's s2/favicons?domain= falls back to generic "G" for many Google apps)
    if (host === "gmail.com" || host === "www.gmail.com" || host === "mail.google.com") {
      return { src: "https://ssl.gstatic.com/ui/v1/icons/mail/rfr/gmail.ico" };
    }
    if (host === "calendar.google.com") {
      return { src: "https://calendar.google.com/googlecalendar/images/favicons_2020q4/calendar_31.ico" };
    }
    if (host === "drive.google.com") {
      return { src: "https://ssl.gstatic.com/images/branding/product/1x/drive_2020q4_48dp.png" };
    }
    if (host === "messages.google.com") {
      return { src: "https://ssl.gstatic.com/images/branding/product/2x/messages_2022_48dp.png" };
    }
    if (host === "contacts.google.com") {
      return { src: "https://ssl.gstatic.com/images/branding/product/1x/contacts_2022_48dp.png" };
    }
    if (host === "sites.google.com") {
      return { src: "https://ssl.gstatic.com/atari/images/public/favicon.ico" };
    }
    if (host === "gemini.google.com") {
      return { src: "https://www.gstatic.com/lamda/images/gemini_favicon_f069958c85030456e93de685481c559f160ea06b.png" };
    }
    if (host === "docs.google.com") {
      if (path.indexOf("/spreadsheets") === 0) return { src: "https://ssl.gstatic.com/docs/spreadsheets/spreadsheets_2023q4.ico" };
      if (path.indexOf("/presentation") === 0) return { src: "https://ssl.gstatic.com/docs/presentations/images/favicon-2023q4.ico" };
      if (path.indexOf("/forms") === 0) return { src: "https://ssl.gstatic.com/docs/spreadsheets/forms/favicon_qp2.png" };
      return { src: "https://ssl.gstatic.com/docs/documents/images/kix-favicon-2023q4.ico" };
    }
    if (host === "keep.google.com") {
      return { src: "https://ssl.gstatic.com/keep/keep_2023q4.ico" };
    }

    // Use domain_url with full origin so Google S2 resolves subdomain icons (Voice, News, AI Studio, Antigravity, etc.)
    return {
      src: "https://www.google.com/s2/favicons?sz=64&domain_url=" + encodeURIComponent(parsed.origin + "/"),
      checkSmall: true
    };
  }

  function faviconHtml(url, title) {
    var host = getHost(url);
    var letter = (title || host || "?").trim().charAt(0).toUpperCase();
    var info = resolveFaviconUrl(url);
    if (!info) {
      return '<div class="bm-icon" aria-hidden="true">' + esc(letter) + "</div>";
    }
    var styleAttr = info.cover ? ' style="width:100%;height:100%;object-fit:cover;border-radius:6px;"' : "";
    var onloadAttr = info.checkSmall ? ' onload="if(this.naturalWidth<=16){this.parentNode.textContent=\'' + jsArg(letter) + '\'}"' : "";
    return '<div class="bm-icon" aria-hidden="true"><img src="' + escAttr(info.src) + '" alt="" loading="lazy"' + styleAttr + onloadAttr + ' onerror="this.parentNode.textContent=\'' + jsArg(letter) + '\'"></div>';
  }

  var toastTimer = null;
  function showToast(message, opts) {
    opts = opts || {};
    var el = document.getElementById("toast");
    el.className = "toast visible" + (opts.error ? " error" : "");
    var undoBtn = opts.undo
      ? '<button type="button" class="mini-action-btn" style="border-color:var(--primary);color:var(--primary);" onclick="undoLastChange()">Undo</button>'
      : "";
    el.innerHTML = "<span>" + esc(message) + "</span>" + undoBtn;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove("visible");
    }, opts.undo ? 6500 : 3200);
  }

  /* ---------------- THEME ---------------- */
  function syncThemeButton() {
    var cur = document.documentElement.getAttribute("data-theme") || "dark";
    var btn = document.getElementById("themeToggleBtn");
    if (btn) btn.innerHTML = cur === "dark" ? "&#9728; Light" : "&#9790; Dark";
    var tc = document.getElementById("themeColorMeta");
    if (tc) tc.setAttribute("content", cur === "light" ? "#eef4fc" : "#080d1a");
  }

  window.toggleTheme = function () {
    var cur = document.documentElement.getAttribute("data-theme") || "dark";
    var next = cur === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    syncThemeButton();
  };

  /* ---------------- API & CLOUD SYNC ---------------- */
  async function fetchBookmarksFromApi() {
    try {
      var res = await fetch("/api/bookmarks", { cache: "no-store" });
      if (!res.ok) return;
      var data = await res.json();
      if (data && data.library && Array.isArray(data.library.sections)) {
        state.library = data.library;
        if (!Array.isArray(state.library.quickGoogle)) {
          state.library.quickGoogle = (window.BOOKMARKS_DATA && window.BOOKMARKS_DATA.quickGoogle) || [];
        }
        ensureIds(state.library);
      }
    } catch (e) {}
  }

  async function initRemoteState() {
    try {
      var results = await Promise.all([
        fetch("/api/config", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }),
        fetch("/api/auth/me", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : { authenticated: false }; }).catch(function () { return { authenticated: false }; }),
        fetch("/api/bookmarks", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : { library: null }; }).catch(function () { return { library: null }; })
      ]);

      state.auth.googleClientId = (results[0] && results[0].googleClientId) || "";
      if (results[1] && results[1].authenticated) {
        state.auth.authenticated = true;
        state.auth.user = results[1].user;
        state.auth.ownerEmails = results[1].ownerEmails || state.auth.ownerEmails;
        state.auth.allowedEmails = results[1].allowedEmails || state.auth.allowedEmails;
      }
      if (results[2] && results[2].library && Array.isArray(results[2].library.sections)) {
        state.library = results[2].library;
        if (!Array.isArray(state.library.quickGoogle)) {
          state.library.quickGoogle = (window.BOOKMARKS_DATA && window.BOOKMARKS_DATA.quickGoogle) || [];
        }
        ensureIds(state.library);
      }
    } catch (e) {}
    state.loaded = true;
    routeFromLocation();
  }

  async function saveLibraryToCloud(successMessage, allowUndo) {
    if (!state.auth.authenticated) {
      showToast("Sign in with Google to save changes.", { error: true });
      return false;
    }
    if (state.editLocked) {
      showToast("Page is locked from editing. Click 🔒 Locked in the header to unlock.", { error: true });
      return false;
    }
    state.saving = true;
    try {
      var resp = await fetch("/api/bookmarks", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(state.library)
      });
      var data = await resp.json().catch(function () { return {}; });
      if (!resp.ok) {
        if (resp.status === 401 || resp.status === 403) {
          state.auth.authenticated = false;
          state.auth.user = null;
          renderAll();
        }
        showToast(data.error || "Failed to save to cloud.", { error: true });
        return false;
      }
      state.library.updatedAt = data.updatedAt;
      state.library.updatedBy = data.updatedBy;
      showToast(successMessage || "Saved to Cloudflare ✓", { undo: !!allowUndo });
      return true;
    } catch (e) {
      showToast("Network error saving bookmarks.", { error: true });
      return false;
    } finally {
      state.saving = false;
    }
  }

  window.undoLastChange = async function () {
    if (!state.lastSnapshot) return;
    state.library = JSON.parse(state.lastSnapshot);
    state.lastSnapshot = null;
    renderAll();
    if (document.getElementById("organizeModal").classList.contains("open")) {
      renderOrganizeModal();
    }
    if (document.getElementById("quickLaunchModal").classList.contains("open")) {
      renderQuickLaunchModal();
    }
    await saveLibraryToCloud("Change undone ✓", false);
  };

  /* ---------------- GOOGLE SIGN-IN ---------------- */
  window.openSignInModal = function () {
    var errEl = document.getElementById("signInError");
    errEl.style.display = "none";
    var host = document.getElementById("googleBtnHost");
    var notice = document.getElementById("googleSetupNotice");
    host.innerHTML = "";
    notice.style.display = "none";

    openModal("signInModal");

    if (!state.auth.googleClientId) {
      notice.style.display = "block";
      notice.innerHTML =
        "<strong>One-time setup needed:</strong> Add your Google OAuth Web Client ID as the <code>GOOGLE_CLIENT_ID</code> variable on Cloudflare Pages (<code>bookmarks-allenhart</code>) with Authorized JavaScript Origin <code>https://bookmarks.allenhart.com</code>, then refresh this page.";
      return;
    }

    function mountButton() {
      if (window.google && window.google.accounts && window.google.accounts.id) {
        window.google.accounts.id.initialize({
          client_id: state.auth.googleClientId,
          callback: handleGoogleCredential
        });
        window.google.accounts.id.renderButton(host, {
          theme: "filled_blue",
          size: "large",
          shape: "pill",
          text: "signin_with",
          width: 280
        });
      } else {
        setTimeout(mountButton, 180);
      }
    }
    mountButton();
  };

  async function handleGoogleCredential(response) {
    var errEl = document.getElementById("signInError");
    errEl.style.display = "none";
    try {
      var resp = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential: response.credential })
      });
      var data = await resp.json().catch(function () { return {}; });
      if (!resp.ok) {
        errEl.textContent = data.error || "Sign-in was rejected.";
        errEl.style.display = "block";
        return;
      }
      state.auth.authenticated = true;
      state.auth.user = data.user;
      state.auth.ownerEmails = data.ownerEmails || state.auth.ownerEmails;
      state.auth.allowedEmails = data.allowedEmails || state.auth.allowedEmails;
      state.guestPreview = false;
      closeModal("signInModal");
      await fetchBookmarksFromApi();
      renderAll();
      showToast("Signed in as " + data.user.email + " — Edit Mode unlocked!");
    } catch (e) {
      errEl.textContent = "Could not reach authentication endpoint.";
      errEl.style.display = "block";
    }
  }

  window.signOut = async function () {
    try { await fetch("/api/auth/logout", { method: "POST" }); } catch (e) {}
    state.auth.authenticated = false;
    state.auth.user = null;
    state.guestPreview = false;
    if (window.google && window.google.accounts && window.google.accounts.id) {
      try { window.google.accounts.id.disableAutoSelect(); } catch (e) {}
    }
    await fetchBookmarksFromApi();
    if (state.tab !== "all" && state.tab !== "terms" && !(state.library.sections || []).some(function (s) { return s.id === state.tab; })) {
      state.tab = "all";
    }
    renderAll();
    showToast("Signed out.");
  };

  window.toggleEditLock = function () {
    if (!state.auth.authenticated) return;
    state.editLocked = !state.editLocked;
    saveEditLock();
    if (state.editLocked) {
      state.guestPreview = false;
      ["bookmarkModal", "categoryModal", "sectionModal", "organizeModal", "quickLaunchModal", "importModal", "editorsModal"].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.classList.remove("open");
      });
    }
    renderAll();
    showToast(state.editLocked ? "🔒 Page locked from editing" : "🔓 Edit Mode unlocked");
  };

  window.toggleGuestPreview = function () {
    if (!state.auth.authenticated) return;
    state.guestPreview = !state.guestPreview;
    if (state.guestPreview && state.tab !== "all" && state.tab !== "terms") {
      var curSec = (state.library.sections || []).find(function (s) { return s.id === state.tab; });
      if (curSec && curSec.private) state.tab = "all";
    }
    renderAll();
    showToast(state.guestPreview ? "Previewing public guest view (private items hidden)" : "Returned to Edit Mode");
  };

  /* ---------------- RENDERING ---------------- */
  function getActiveSections() {
    var sections = state.library.sections || [];
    if (!state.guestPreview) return sections;
    return sections
      .filter(function (sec) { return !sec.private; })
      .map(function (sec) {
        var pubGroups = (sec.groups || [])
          .filter(function (g) { return !g.private; })
          .map(function (g) {
            return Object.assign({}, g, {
              items: (g.items || []).filter(function (i) { return !i.private; }),
              deprecated: (g.deprecated || []).filter(function (i) { return !i.private; })
            });
          })
          .filter(function (g) {
            return g.items.length > 0 || g.deprecated.length > 0 || (g.notes || []).length > 0;
          });
        return Object.assign({}, sec, { groups: pubGroups });
      })
      .filter(function (sec) { return sec.groups.length > 0; });
  }

  function countPrivateEntries() {
    var n = 0;
    (state.library.sections || []).forEach(function (sec) {
      if (sec.private) { n++; return; }
      (sec.groups || []).forEach(function (g) {
        if (g.private) { n++; return; }
        (g.items || []).forEach(function (i) { if (i.private) n++; });
        (g.deprecated || []).forEach(function (i) { if (i.private) n++; });
      });
    });
    return n;
  }

  function getAllItems() {
    var all = [];
    getActiveSections().forEach(function (sec) {
      (sec.groups || []).forEach(function (grp) {
        (grp.items || []).forEach(function (it) {
          all.push({ item: it, section: sec, group: grp, deprecated: false });
        });
        (grp.deprecated || []).forEach(function (it) {
          all.push({ item: it, section: sec, group: grp, deprecated: true });
        });
      });
    });
    return all;
  }

  function renderNav() {
    var nav = document.getElementById("siteNav");
    var html = '<button type="button" class="tab-btn ' + (state.tab === "all" ? "active" : "") + '" data-tab="all" onclick="selectTab(\'all\')">All</button>';
    getActiveSections().forEach(function (sec) {
      var active = state.tab === sec.id ? "active" : "";
      var lockMark = (isEditorView() && sec.private) ? "🔒 " : "";
      html += '<button type="button" class="tab-btn ' + active + '" data-tab="' + escAttr(sec.id) + '" onclick="selectTab(\'' + escAttr(sec.id) + '\')">' + lockMark + esc(sec.label) + "</button>";
    });
    html += '<a class="tab-btn" href="https://www.wunderground.com/weather/us/ne/papillion" target="_blank" rel="noopener">⛅ Weather &#8599;</a>';

    if (state.auth.authenticated && state.auth.user) {
      var avatar = state.auth.user.picture
        ? '<img class="user-avatar" src="' + escAttr(state.auth.user.picture) + '" alt="" referrerpolicy="no-referrer">'
        : "";
      var lockBtnCls = state.editLocked ? "locked" : "unlocked";
      var lockBtnLabel = state.editLocked ? "🔒 Locked" : "🔓 Editing";
      var lockBtnTitle = state.editLocked
        ? "Page is locked from editing — click to unlock Edit Mode"
        : "Edit Mode is unlocked — click to lock page from accidental edits";
      html += '<button type="button" class="lock-btn ' + lockBtnCls + '" onclick="toggleEditLock()" title="' + escAttr(lockBtnTitle) + '">' + lockBtnLabel + "</button>";
      html += '<span class="user-pill">' + avatar + '<span>' + esc(state.auth.user.email) + '</span>' +
        '<button type="button" class="signout-link" onclick="signOut()" title="Sign out">Sign out</button></span>';
    } else {
      html += '<button type="button" class="auth-btn" onclick="openSignInModal()" title="Sign in with Google to edit bookmarks">' +
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M21.35 11.1H12v2.9h5.35c-.23 1.47-1.68 4.3-5.35 4.3-3.22 0-5.85-2.67-5.85-5.95S8.78 6.4 12 6.4c1.83 0 3.06.78 3.76 1.45l2.56-2.48C16.68 3.85 14.56 2.9 12 2.9 6.97 2.9 2.9 6.97 2.9 12S6.97 21.1 12 21.1c6.92 0 9.15-4.86 9.15-7.38 0-.5-.05-.88-.12-1.26z"/></svg>' +
        "Sign In</button>";
    }

    html += '<button type="button" class="theme-btn" id="themeToggleBtn" onclick="toggleTheme()" aria-label="Toggle light and dark theme">&#9728; Light</button>';
    nav.innerHTML = html;
    syncThemeButton();
  }

  function renderQuickStrip() {
    var editorOn = isEditorView();
    var items = (state.library.quickGoogle || []).filter(function (q) {
      return !state.guestPreview || !q.private;
    });
    var strip = document.getElementById("quickStrip");
    if (items.length === 0 && !editorOn) {
      strip.style.display = "none";
      return;
    }
    strip.style.display = "";
    var html = '<span class="quick-label">Quick Launch</span>';
    items.forEach(function (q) {
      var info = resolveFaviconUrl(q.url);
      var iconHtml = info
        ? '<img src="' + escAttr(info.src) + '" alt="" loading="lazy" onerror="this.style.display=\'none\'">'
        : "";
      var privCls = (editorOn && q.private) ? " is-private" : "";
      var lockMark = (editorOn && q.private) ? "🔒 " : "";
      html += '<a class="quick-pill' + privCls + '" href="' + escAttr(q.url) + '" target="_blank" rel="noopener">' +
        iconHtml + lockMark + esc(q.title) + "</a>";
    });
    if (editorOn) {
      html += '<button type="button" class="quick-edit-pill" onclick="openQuickLaunchModal()" title="Add, edit, or reorder Quick Launch links">✎ Edit Quick Launch</button>';
    }
    strip.innerHTML = html;
  }

  function getVisibleGroups() {
    var list = [];
    getActiveSections().forEach(function (sec) {
      if (state.tab !== "all" && sec.id !== state.tab && !state.query.trim()) return;
      (sec.groups || []).forEach(function (grp) { list.push(grp); });
    });
    return list;
  }

  function syncCollapseAllBtn() {
    var btn = document.getElementById("collapseAllBtn");
    if (!btn) return;
    var groups = getVisibleGroups();
    var allCollapsed = groups.length > 0 && groups.every(function (g) { return !!state.collapsed[g.id]; });
    btn.textContent = allCollapsed ? "▸ Expand All" : "▾ Collapse All";
  }

  function renderStats() {
    document.getElementById("pinnedCount").textContent = "(" + state.pinned.length + ")";
    document.getElementById("pinnedFilterBtn").classList.toggle("active", state.pinnedOnly);
    document.getElementById("editorBar").style.display = (state.auth.authenticated && !state.editLocked) ? "flex" : "none";
    var gBtn = document.getElementById("guestPreviewBtn");
    if (gBtn) {
      gBtn.classList.toggle("guest-active", !!state.guestPreview);
      gBtn.textContent = state.guestPreview ? "✕ Exit Guest Preview" : "👁 Preview as Guest";
    }
    syncCollapseAllBtn();
  }

  function renderItemRow(it, secId, grpId, isDep, idx, total, allowReorder) {
    var isPinned = state.pinned.indexOf(it.id) !== -1;
    var editorOn = isEditorView();
    var isPriv = !!it.private;
    var tagHtml = it.tag ? '<span class="bm-tag ' + escAttr(it.tagClass || "") + '">' + esc(it.tag) + "</span>" : "";
    var privBadge = (editorOn && isPriv) ? '<span class="private-badge">🔒 Private</span>' : "";
    var copyBtn = it.copy
      ? '<button type="button" class="icon-btn" title="Copy ' + escAttr(it.copy) + '" onclick="copyValue(\'' + jsArg(it.copy) + '\', this, event)">📋</button>'
      : "";
    var canReorder = !!(allowReorder && editorOn);
    var moveBtns = canReorder
      ? (idx > 0 ? '<button type="button" class="icon-btn" title="Move link up" onclick="moveBookmark(\'' + jsArg(secId) + '\',\'' + jsArg(grpId) + '\',\'' + jsArg(it.id) + '\',' + (isDep ? "true" : "false") + ',-1,event)">↑</button>' : "") +
        (idx < total - 1 ? '<button type="button" class="icon-btn" title="Move link down" onclick="moveBookmark(\'' + jsArg(secId) + '\',\'' + jsArg(grpId) + '\',\'' + jsArg(it.id) + '\',' + (isDep ? "true" : "false") + ',1,event)">↓</button>' : "")
      : "";
    var privBtn = editorOn
      ? '<button type="button" class="icon-btn ' + (isPriv ? "is-private" : "") + '" title="' + (isPriv ? "Hidden unless signed in — click to make public" : "Public — click to hide unless signed in") + '" onclick="toggleBookmarkPrivate(\'' + jsArg(secId) + '\',\'' + jsArg(grpId) + '\',\'' + jsArg(it.id) + '\',' + (isDep ? "true" : "false") + ',event)">' + (isPriv ? "🔒" : "👁") + "</button>"
      : "";
    var editBtns = editorOn
      ? moveBtns +
        privBtn +
        '<button type="button" class="icon-btn" title="Edit link" onclick="openBookmarkModal(\'' + jsArg(secId) + '\',\'' + jsArg(grpId) + '\',\'' + jsArg(it.id) + '\',' + (isDep ? "true" : "false") + ', event)">✎</button>' +
        '<button type="button" class="icon-btn danger" title="Remove link" onclick="deleteBookmark(\'' + jsArg(secId) + '\',\'' + jsArg(grpId) + '\',\'' + jsArg(it.id) + '\',' + (isDep ? "true" : "false") + ', event)">🗑</button>'
      : "";
    var dragAttrs = canReorder
      ? ' draggable="true" ondragstart="onLinkDragStart(event,\'' + jsArg(secId) + '\',\'' + jsArg(grpId) + '\',\'' + jsArg(it.id) + '\',' + (isDep ? "true" : "false") + ')" ondragover="onLinkDragOver(event)" ondragleave="onLinkDragLeave(event)" ondrop="onLinkDrop(event,\'' + jsArg(secId) + '\',\'' + jsArg(grpId) + '\',\'' + jsArg(it.id) + '\',' + (isDep ? "true" : "false") + ')" ondragend="onCategoryDragEnd(event)"'
      : "";
    var dragHandle = canReorder
      ? '<span class="bm-drag-handle" title="Drag to reorder link or drop into another category">⠿</span>'
      : "";

    return '<div class="bm-item' + (editorOn && isPriv ? " is-private" : "") + '"' + dragAttrs + '>' +
      dragHandle +
      '<a class="bm-link" href="' + escAttr(it.url) + '" target="_blank" rel="noopener" draggable="false">' +
        faviconHtml(it.url, it.title) +
        '<div class="bm-meta">' +
          '<div class="bm-title-line"><span class="bm-title">' + esc(it.title) + "</span>" + tagHtml + privBadge + "</div>" +
          '<div class="bm-url">' + esc(displayUrl(it.url)) + "</div>" +
        "</div>" +
      "</a>" +
      '<div class="bm-actions">' +
        copyBtn +
        editBtns +
        '<button type="button" class="icon-btn ' + (isPinned ? "pinned" : "") + '" title="' + (isPinned ? "Unpin bookmark" : "Pin to favorites") + '" onclick="togglePin(\'' + escAttr(it.id) + '\', event)">' + (isPinned ? "★" : "☆") + "</button>" +
      "</div>" +
    "</div>";
  }

  function matchesQuery(item, grp, sec, q) {
    if (!q) return true;
    var hay = [item.title, item.url, item.tag || "", grp.title, sec.label].join(" ").toLowerCase();
    return hay.indexOf(q) !== -1;
  }

  function noteMatchesQuery(note, grp, sec, q) {
    if (!q) return true;
    var hay = [note.label, note.value, grp.title, sec.label].join(" ").toLowerCase();
    return hay.indexOf(q) !== -1;
  }

  function renderMain() {
    renderStats();
    var main = document.getElementById("mainContent");
    var controlsBar = document.getElementById("controlsBar");

    if (state.tab === "terms") {
      controlsBar.style.display = "none";
      main.innerHTML =
        '<div class="terms-card">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.75rem;margin-bottom:1rem;padding-bottom:0.85rem;border-bottom:1px solid var(--border);">' +
            '<h2 style="margin:0;font-size:1.55rem;">Terms and Conditions</h2>' +
            '<button type="button" class="tool-btn" onclick="selectTab(\'all\')">&larr; Back to Bookmarks</button>' +
          "</div>" +
          ((window.BOOKMARKS_DATA && window.BOOKMARKS_DATA.termsHtml) || "") +
        "</div>";
      return;
    }

    controlsBar.style.display = "";

    if (!state.loaded) {
      main.innerHTML = '<div class="empty-state"><h3>Loading bookmarks…</h3></div>';
      return;
    }

    var q = state.query.trim().toLowerCase();
    var editorOn = isEditorView();
    var html = "";
    var visibleCount = 0;

    if (state.pinned.length > 0 && !q && (state.pinnedOnly || state.tab === "all")) {
      var pinnedEntries = getAllItems().filter(function (entry) {
        return state.pinned.indexOf(entry.item.id) !== -1;
      });
      if (pinnedEntries.length > 0) {
        html += '<section class="pinned-section">' +
          '<div class="section-header"><div class="section-header-left"><h2>★ Pinned Favorites</h2><span class="section-count">' + pinnedEntries.length + "</span></div></div>" +
          '<div class="pinned-grid">' +
          pinnedEntries.map(function (e) { return renderItemRow(e.item, e.section.id, e.group.id, e.deprecated); }).join("") +
          "</div></section>";
        if (state.pinnedOnly) {
          visibleCount = pinnedEntries.length;
          main.innerHTML =
            '<div class="results-bar"><span>Showing ' + visibleCount + " pinned bookmark" + (visibleCount === 1 ? "" : "s") + "</span>" +
            '<button type="button" class="link-btn" onclick="resetFilters()">Show all bookmarks</button></div>' + html;
          return;
        }
      }
    } else if (state.pinnedOnly && state.pinned.length === 0) {
      main.innerHTML =
        '<div class="empty-state"><h3>No pinned bookmarks yet</h3>' +
        "<p>Click the ☆ star on any bookmark card to pin your favorites right to the top.</p>" +
        '<button type="button" class="tool-btn" style="margin-top:0.7rem;" onclick="resetFilters()">Show All Bookmarks</button></div>';
      return;
    }

    var activeSections = getActiveSections();
    var sectionsToShow = activeSections.filter(function (sec) {
      if (q) return true;
      return state.tab === "all" || sec.id === state.tab;
    });

    var totalSections = (state.library.sections || []).length;
    sectionsToShow.forEach(function (sec) {
      var secIndexInAll = (state.library.sections || []).findIndex(function (s) { return s.id === sec.id; });
      var groupsHtml = "";
      var secItemCount = 0;
      var totalGrpsInSec = (sec.groups || []).length;

      (sec.groups || []).forEach(function (grp, grpIdx) {
        var items = (grp.items || []).filter(function (it) {
          if (state.pinnedOnly && state.pinned.indexOf(it.id) === -1) return false;
          return matchesQuery(it, grp, sec, q);
        });
        var dep = (grp.deprecated || []).filter(function (it) {
          if (state.pinnedOnly && state.pinned.indexOf(it.id) === -1) return false;
          return matchesQuery(it, grp, sec, q);
        });
        var notes = (grp.notes || []).filter(function (n) {
          if (state.pinnedOnly) return false;
          return noteMatchesQuery(n, grp, sec, q);
        });

        var isEmptyAndSignedIn = editorOn && !q && !state.pinnedOnly;
        if (items.length === 0 && dep.length === 0 && notes.length === 0 && !isEmptyAndSignedIn) return;

        secItemCount += items.length + dep.length;
        visibleCount += items.length + dep.length;

        var isCollapsed = !q && !!state.collapsed[grp.id];
        var isGrpPriv = !!grp.private;
        var accentCls = grp.accent === "magenta" ? " accent-magenta" : "";
        var collapsedCls = isCollapsed ? " collapsed" : "";
        var privCardCls = (editorOn && isGrpPriv) ? " is-private" : "";
        var canDrag = editorOn && !q && !state.pinnedOnly;
        var dragAttrs = canDrag
          ? ' draggable="true" ondragstart="onCategoryDragStart(event,\'' + jsArg(sec.id) + '\',\'' + jsArg(grp.id) + '\')" ondragover="onCategoryDragOver(event)" ondragleave="onCategoryDragLeave(event)" ondrop="onCategoryDrop(event,\'' + jsArg(sec.id) + '\',\'' + jsArg(grp.id) + '\')" ondragend="onCategoryDragEnd(event)"'
          : "";
        var dragHandle = canDrag
          ? '<span class="drag-handle" title="Drag to reorder or move to another section" onclick="event.stopPropagation()">⠿</span>'
          : "";
        var moveLeftBtn = (canDrag && grpIdx > 0)
          ? '<button type="button" class="icon-btn" title="Move category earlier" onclick="moveCategory(\'' + jsArg(sec.id) + '\',\'' + jsArg(grp.id) + '\',-1,event)">←</button>'
          : "";
        var moveRightBtn = (canDrag && grpIdx < totalGrpsInSec - 1)
          ? '<button type="button" class="icon-btn" title="Move category later" onclick="moveCategory(\'' + jsArg(sec.id) + '\',\'' + jsArg(grp.id) + '\',1,event)">→</button>'
          : "";
        var grpPrivBtn = editorOn
          ? '<button type="button" class="icon-btn ' + (isGrpPriv ? "is-private" : "") + '" title="' + (isGrpPriv ? "Hidden unless signed in — click to make public" : "Public — click to hide category unless signed in") + '" onclick="toggleCategoryPrivate(\'' + jsArg(sec.id) + '\',\'' + jsArg(grp.id) + '\',event)">' + (isGrpPriv ? "🔒" : "👁") + "</button>"
          : "";
        var groupEditBtns = editorOn
          ? moveLeftBtn + moveRightBtn + grpPrivBtn +
            '<button type="button" class="icon-btn" title="Add link to ' + escAttr(grp.title) + '" onclick="openBookmarkModal(\'' + jsArg(sec.id) + '\',\'' + jsArg(grp.id) + '\',null,false,event)">+</button>' +
            '<button type="button" class="icon-btn" title="Edit category" onclick="openCategoryModal(\'' + jsArg(sec.id) + '\',\'' + jsArg(grp.id) + '\',event)">✎</button>'
          : "";
        var grpPrivBadge = (editorOn && isGrpPriv) ? '<span class="private-badge">🔒 Private</span>' : "";

        groupsHtml += '<article class="group-card' + accentCls + collapsedCls + privCardCls + '" data-group-id="' + escAttr(grp.id) + '"' + dragAttrs + '>' +
          '<div class="group-header" role="button" tabindex="0" aria-expanded="' + (!isCollapsed) + '" onclick="toggleGroupCollapse(\'' + jsArg(grp.id) + '\')" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();toggleGroupCollapse(\'' + jsArg(grp.id) + '\')}">' +
            '<div class="group-toggle-left">' +
              dragHandle +
              '<span class="chevron" aria-hidden="true">▾</span>' +
              "<h3>" + esc(grp.title) + "</h3>" +
              grpPrivBadge +
            "</div>" +
            '<div class="group-header-right">' +
              groupEditBtns +
              '<span class="group-badge">' + (items.length + dep.length) + "</span>" +
            "</div>" +
          "</div>" +
          '<div class="group-body">';

        if (items.length > 0) {
          groupsHtml += '<div class="bm-list">' + items.map(function (it, idx) {
            return renderItemRow(it, sec.id, grp.id, false, idx, items.length, canDrag);
          }).join("") + "</div>";
        } else if (isEmptyAndSignedIn && notes.length === 0 && dep.length === 0) {
          groupsHtml += '<div style="font-size:0.82rem;color:var(--muted);padding:0.25rem 0;">No links yet &mdash; click <strong>+</strong> above to add one.</div>';
        }

        if (notes.length > 0) {
          groupsHtml += '<div class="notes-box">' + notes.map(function (n) {
            var valHtml = n.href
              ? '<a href="' + escAttr(n.href) + '">' + esc(n.value) + "</a>"
              : esc(n.value);
            var copyHtml = n.copy
              ? '<button type="button" class="copy-chip" onclick="copyValue(\'' + jsArg(n.copy) + '\', this, event)">Copy</button>'
              : "";
            return '<div class="note-row"><div class="note-val"><strong>' + esc(n.label) + ":</strong> " + valHtml + "</div>" + copyHtml + "</div>";
          }).join("") + "</div>";
        }

        if (dep.length > 0) {
          groupsHtml += '<div class="sub-divider">Deprecated</div><div class="bm-list">' + dep.map(function (it, idx) {
            return renderItemRow(it, sec.id, grp.id, true, idx, dep.length, canDrag);
          }).join("") + "</div>";
        }

        groupsHtml += "</div></article>";
      });

      var showEmptySec = editorOn && !q && !state.pinnedOnly;
      if (groupsHtml || showEmptySec) {
        var allSecCollapsed = (sec.groups || []).length > 0 && (sec.groups || []).every(function (g) { return !!state.collapsed[g.id]; });
        var isSecPriv = !!sec.private;
        var canDropSec = editorOn && !q && !state.pinnedOnly;
        var secDropAttrs = canDropSec
          ? ' ondragover="onSectionDragOver(event)" ondragleave="onSectionDragLeave(event)" ondrop="onSectionDrop(event,\'' + jsArg(sec.id) + '\')"'
          : "";
        var secPrivBtn = editorOn
          ? '<button type="button" class="mini-action-btn ' + (isSecPriv ? "is-private" : "") + '" title="' + (isSecPriv ? "Hidden unless signed in — click to make public" : "Public — click to hide section unless signed in") + '" onclick="toggleSectionPrivate(\'' + jsArg(sec.id) + '\')">' + (isSecPriv ? "🔒 Hidden" : "👁 Public") + "</button>"
          : "";
        var secOrderBtns = editorOn
          ? secPrivBtn +
            (secIndexInAll > 0 ? '<button type="button" class="mini-action-btn" title="Move section up" onclick="moveSection(\'' + jsArg(sec.id) + '\',-1)">↑</button>' : "") +
            (secIndexInAll < totalSections - 1 ? '<button type="button" class="mini-action-btn" title="Move section down" onclick="moveSection(\'' + jsArg(sec.id) + '\',1)">↓</button>' : "") +
            '<button type="button" class="mini-action-btn" title="Rename or edit section" onclick="openSectionModal(\'' + jsArg(sec.id) + '\')">✎ Section</button>' +
            '<button type="button" class="mini-action-btn" onclick="openCategoryModal(\'' + jsArg(sec.id) + '\')">+ Category</button>'
          : "";
        var secPrivBadge = (editorOn && isSecPriv) ? '<span class="private-badge">🔒 Hidden from guests</span>' : "";
        var gridInner = groupsHtml || '<div class="empty-state" style="padding:1.25rem;grid-column:1/-1;">No categories in this section yet &mdash; click <strong>+ Category</strong> or drag a category card here.</div>';
        html += '<section class="tab-section' + (editorOn && isSecPriv ? " is-private" : "") + '" data-section-id="' + escAttr(sec.id) + '"' + secDropAttrs + '>' +
          '<div class="section-header">' +
            '<div class="section-header-left"><h2>' + esc(sec.icon) + " " + esc(sec.label) + '</h2><span class="section-count">' + secItemCount + "</span>" + secPrivBadge + "</div>" +
            '<div class="section-actions">' +
              ((sec.groups || []).length > 0 ? '<button type="button" class="mini-action-btn" onclick="toggleSectionCollapse(\'' + jsArg(sec.id) + '\')">' + (allSecCollapsed ? "▸ Expand section" : "▾ Minimize section") + "</button>" : "") +
              secOrderBtns +
            "</div>" +
          "</div>" +
          '<div class="groups-grid">' + gridInner + "</div></section>";
      }
    });

    if (!html) {
      main.innerHTML =
        '<div class="empty-state"><h3>No matching bookmarks</h3>' +
        "<p>Try a different search keyword or reset your filters.</p>" +
        '<button type="button" class="tool-btn" style="margin-top:0.7rem;" onclick="resetFilters()">Reset Filters</button></div>';
      return;
    }

    var privSummary = (state.auth.authenticated && !state.guestPreview)
      ? (function () {
          var p = countPrivateEntries();
          return p > 0 ? " &bull; 🔒 " + p + " hidden" : "";
        })()
      : "";
    var modeTag = (state.auth.authenticated && state.editLocked)
      ? " &bull; 🔒 Locked"
      : (state.guestPreview ? " &bull; 👁 Guest preview" : "");
    var summary = q
      ? "Found " + visibleCount + " matching bookmark" + (visibleCount === 1 ? "" : "s") + ' for "' + esc(state.query.trim()) + '"'
      : (state.tab === "all"
          ? "Showing " + visibleCount + " bookmarks across " + activeSections.length + " sections" + privSummary + modeTag
          : "Showing " + visibleCount + " bookmarks" + privSummary + modeTag);

    var resetBtn = (q || state.pinnedOnly || state.tab !== "all")
      ? '<button type="button" class="link-btn" onclick="resetFilters()">Reset view</button>'
      : "";

    main.innerHTML = '<div class="results-bar"><span>' + summary + "</span>" + resetBtn + "</div>" + html;
  }

  function renderAll() {
    renderNav();
    renderQuickStrip();
    renderMain();
  }

  /* ---------------- COLLAPSE / EXPAND ---------------- */
  window.toggleGroupCollapse = function (grpId) {
    state.collapsed[grpId] = !state.collapsed[grpId];
    if (!state.collapsed[grpId]) delete state.collapsed[grpId];
    saveCollapsed();
    renderMain();
  };

  window.toggleSectionCollapse = function (secId) {
    var sec = (state.library.sections || []).find(function (s) { return s.id === secId; });
    if (!sec) return;
    var allCollapsed = (sec.groups || []).every(function (g) { return !!state.collapsed[g.id]; });
    (sec.groups || []).forEach(function (g) {
      if (allCollapsed) delete state.collapsed[g.id];
      else state.collapsed[g.id] = true;
    });
    saveCollapsed();
    renderMain();
  };

  window.toggleCollapseAll = function () {
    var groups = getVisibleGroups();
    var allCollapsed = groups.length > 0 && groups.every(function (g) { return !!state.collapsed[g.id]; });
    groups.forEach(function (g) {
      if (allCollapsed) delete state.collapsed[g.id];
      else state.collapsed[g.id] = true;
    });
    saveCollapsed();
    renderMain();
  };

  /* ---------------- TABS, PINS, COPY ---------------- */
  window.selectTab = function (tabName, evt, pushUrl) {
    if (evt) evt.preventDefault();
    state.tab = tabName;
    if (tabName !== "all") state.pinnedOnly = false;
    var pathMap = {
      all: "/",
      home: "/home",
      gaming: "/home/gaming",
      servers: "/home/servers",
      google: "/google",
      work: "/work",
      terms: "/terms-and-conditions"
    };
    var sec = (state.library.sections || []).find(function (s) { return s.id === tabName; });
    document.title = tabName === "all"
      ? "bookmarks.allenhart.com"
      : (tabName === "terms" ? "bookmarks.allenhart.com — Terms and Conditions" : "bookmarks.allenhart.com — " + (sec ? sec.label : tabName));
    if (pushUrl !== false && window.history && window.history.pushState) {
      var targetPath = pathMap[tabName] || ("/" + tabName);
      if (window.location.pathname !== targetPath) {
        try { window.history.pushState({ tab: tabName }, "", targetPath); } catch (e) {}
      }
    }
    renderAll();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  window.togglePin = function (id, evt) {
    if (evt) { evt.preventDefault(); evt.stopPropagation(); }
    var idx = state.pinned.indexOf(id);
    if (idx === -1) state.pinned.push(id);
    else state.pinned.splice(idx, 1);
    savePins();
    renderMain();
  };

  window.togglePinnedOnly = function () {
    state.pinnedOnly = !state.pinnedOnly;
    renderMain();
  };

  window.resetFilters = function () {
    state.query = "";
    state.pinnedOnly = false;
    var input = document.getElementById("searchInput");
    input.value = "";
    document.getElementById("searchClear").classList.remove("visible");
    window.selectTab("all");
  };

  window.copyValue = function (val, btn, evt) {
    if (evt) { evt.preventDefault(); evt.stopPropagation(); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(val).then(function () {
        var orig = btn.textContent;
        btn.textContent = btn.classList.contains("icon-btn") ? "✓" : "Copied!";
        btn.classList.add("copied");
        setTimeout(function () {
          btn.textContent = orig;
          btn.classList.remove("copied");
        }, 1400);
      });
    }
  };

  /* ---------------- MODALS ---------------- */
  function openModal(id) {
    document.getElementById(id).classList.add("open");
  }

  window.closeModal = function (id) {
    document.getElementById(id).classList.remove("open");
  };

  window.backdropClose = function (evt, id) {
    if (evt.target && evt.target.id === id) window.closeModal(id);
  };

  /* ---------------- ADD / EDIT / DELETE BOOKMARK ---------------- */
  window.openBookmarkModal = function (secId, grpId, itemId, isDep, evt) {
    if (evt) { evt.preventDefault(); evt.stopPropagation(); }
    if (!state.auth.authenticated) { window.openSignInModal(); return; }

    var secSel = document.getElementById("bmSectionSelect");
    secSel.innerHTML = (state.library.sections || []).map(function (s) {
      return '<option value="' + escAttr(s.id) + '">' + esc(s.icon + " " + s.label) + "</option>";
    }).join("");

    var defaultSecId = secId || (state.tab !== "all" && state.tab !== "terms" ? state.tab : (state.library.sections[0] && state.library.sections[0].id));
    if (defaultSecId) secSel.value = defaultSecId;

    state.editingBookmark = null;
    document.getElementById("bmModalTitle").textContent = "Add Bookmark";
    document.getElementById("bmTitleInput").value = "";
    document.getElementById("bmUrlInput").value = "";
    document.getElementById("bmTagInput").value = "";
    document.getElementById("bmCopyInput").value = "";
    document.getElementById("bmNewGroupInput").value = "";
    document.getElementById("bmPrivateInput").checked = false;

    window.onBmSectionChange(grpId);

    if (itemId && secId && grpId) {
      var sec = state.library.sections.find(function (s) { return s.id === secId; });
      var grp = sec && sec.groups.find(function (g) { return g.id === grpId; });
      var list = grp && (isDep ? grp.deprecated : grp.items);
      var found = list && list.find(function (i) { return i.id === itemId; });
      if (found) {
        state.editingBookmark = { secId: secId, grpId: grpId, itemId: itemId, isDep: !!isDep };
        document.getElementById("bmModalTitle").textContent = "Edit Bookmark";
        document.getElementById("bmTitleInput").value = found.title || "";
        document.getElementById("bmUrlInput").value = found.url || "";
        document.getElementById("bmTagInput").value = found.tag || "";
        document.getElementById("bmCopyInput").value = found.copy || "";
        document.getElementById("bmPrivateInput").checked = !!found.private;
      }
    }

    openModal("bookmarkModal");
    setTimeout(function () { document.getElementById("bmTitleInput").focus(); }, 40);
  };

  window.onBmSectionChange = function (preferredGrpId) {
    var secId = document.getElementById("bmSectionSelect").value;
    var sec = (state.library.sections || []).find(function (s) { return s.id === secId; });
    var grpSel = document.getElementById("bmGroupSelect");
    var html = ((sec && sec.groups) || []).map(function (g) {
      return '<option value="' + escAttr(g.id) + '">' + esc(g.title) + "</option>";
    }).join("");
    html += '<option value="__new__">+ New Category…</option>';
    grpSel.innerHTML = html;
    if (preferredGrpId && sec && sec.groups.some(function (g) { return g.id === preferredGrpId; })) {
      grpSel.value = preferredGrpId;
    }
    window.onBmGroupChange();
  };

  window.onBmGroupChange = function () {
    var isNew = document.getElementById("bmGroupSelect").value === "__new__";
    document.getElementById("bmNewGroupWrap").style.display = isNew ? "flex" : "none";
    document.getElementById("bmNewGroupInput").required = isNew;
  };

  window.submitBookmarkForm = async function (evt) {
    evt.preventDefault();
    var title = document.getElementById("bmTitleInput").value.trim();
    var url = normalizeUrl(document.getElementById("bmUrlInput").value);
    var secId = document.getElementById("bmSectionSelect").value;
    var grpId = document.getElementById("bmGroupSelect").value;
    var newGrpName = document.getElementById("bmNewGroupInput").value.trim();
    var tag = document.getElementById("bmTagInput").value.trim();
    var copyVal = document.getElementById("bmCopyInput").value.trim();
    var isPrivate = document.getElementById("bmPrivateInput").checked;

    if (!title || !url) return;

    state.lastSnapshot = JSON.stringify(state.library);
    var targetSec = state.library.sections.find(function (s) { return s.id === secId; });
    if (!targetSec) return;

    var targetGrp;
    if (grpId === "__new__") {
      if (!newGrpName) return;
      targetGrp = {
        id: secId + "__" + slugify(newGrpName) + "_" + Date.now().toString(36),
        title: newGrpName,
        accent: targetSec.groups.length % 2 === 1 ? "magenta" : "cyan",
        items: []
      };
      targetSec.groups.push(targetGrp);
    } else {
      targetGrp = targetSec.groups.find(function (g) { return g.id === grpId; });
    }
    if (!targetGrp) return;

    var newItem = {
      id: state.editingBookmark ? state.editingBookmark.itemId : ("bm_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6)),
      title: title,
      url: url
    };
    if (tag) {
      newItem.tag = tag;
      if (/^lan$/i.test(tag)) newItem.tagClass = "lan";
      else if (/^deprecated$/i.test(tag)) newItem.tagClass = "deprecated";
    }
    if (copyVal) newItem.copy = copyVal;
    if (isPrivate) newItem.private = true;

    if (state.editingBookmark) {
      var oldSec = state.library.sections.find(function (s) { return s.id === state.editingBookmark.secId; });
      var oldGrp = oldSec && oldSec.groups.find(function (g) { return g.id === state.editingBookmark.grpId; });
      var oldList = oldGrp && (state.editingBookmark.isDep ? oldGrp.deprecated : oldGrp.items);
      if (oldList) {
        var oldIdx = oldList.findIndex(function (i) { return i.id === state.editingBookmark.itemId; });
        if (oldIdx !== -1) {
          if (oldGrp === targetGrp && !state.editingBookmark.isDep) {
            oldList[oldIdx] = newItem;
          } else {
            oldList.splice(oldIdx, 1);
            targetGrp.items.push(newItem);
          }
        }
      }
    } else {
      targetGrp.items.push(newItem);
    }

    delete state.collapsed[targetGrp.id];
    saveCollapsed();
    window.closeModal("bookmarkModal");
    renderAll();
    await saveLibraryToCloud(state.editingBookmark ? "Bookmark updated ✓" : "Bookmark added ✓", true);
  };

  window.deleteBookmark = async function (secId, grpId, itemId, isDep, evt) {
    if (evt) { evt.preventDefault(); evt.stopPropagation(); }
    if (!state.auth.authenticated) return;
    var sec = state.library.sections.find(function (s) { return s.id === secId; });
    var grp = sec && sec.groups.find(function (g) { return g.id === grpId; });
    var list = grp && (isDep ? grp.deprecated : grp.items);
    if (!list) return;
    var idx = list.findIndex(function (i) { return i.id === itemId; });
    if (idx === -1) return;

    var removedTitle = list[idx].title;
    state.lastSnapshot = JSON.stringify(state.library);
    list.splice(idx, 1);
    renderAll();
    await saveLibraryToCloud('Removed "' + removedTitle + '"', true);
  };

  /* ---------------- ADD / EDIT / DELETE CATEGORY ---------------- */
  window.openCategoryModal = function (secId, grpId, evt) {
    if (evt) { evt.preventDefault(); evt.stopPropagation(); }
    if (!state.auth.authenticated) { window.openSignInModal(); return; }

    var secSel = document.getElementById("catSectionSelect");
    var opts = (state.library.sections || []).map(function (s) {
      return '<option value="' + escAttr(s.id) + '">' + esc(s.icon + " " + s.label) + "</option>";
    }).join("");
    opts += '<option value="__new_section__">+ Create New Section Tab…</option>';
    secSel.innerHTML = opts;

    var defaultSecId = secId || (state.tab !== "all" && state.tab !== "terms" ? state.tab : (state.library.sections[0] && state.library.sections[0].id));
    if (defaultSecId) secSel.value = defaultSecId;

    state.editingCategory = null;
    document.getElementById("catModalTitle").textContent = "Add Category";
    document.getElementById("catTitleInput").value = "";
    document.getElementById("catAccentSelect").value = "cyan";
    document.getElementById("catNotesInput").value = "";
    document.getElementById("catPrivateInput").checked = false;
    document.getElementById("catNewSectionLabel").value = "";
    document.getElementById("catNewSectionIcon").value = "📁";
    document.getElementById("catDeleteBtn").style.display = "none";
    document.getElementById("catSortBtn").style.display = "none";
    document.getElementById("catMergeBox").style.display = "none";

    if (secId && grpId) {
      var sec = state.library.sections.find(function (s) { return s.id === secId; });
      var grp = sec && sec.groups.find(function (g) { return g.id === grpId; });
      if (grp) {
        state.editingCategory = { secId: secId, grpId: grpId };
        document.getElementById("catModalTitle").textContent = "Edit Category";
        document.getElementById("catTitleInput").value = grp.title || "";
        document.getElementById("catAccentSelect").value = grp.accent || "cyan";
        document.getElementById("catPrivateInput").checked = !!grp.private;
        document.getElementById("catNotesInput").value = (grp.notes || []).map(function (n) {
          return n.label + ": " + n.value;
        }).join("\n");
        document.getElementById("catDeleteBtn").style.display = "inline-flex";
        document.getElementById("catSortBtn").style.display = ((grp.items || []).length > 1) ? "inline-flex" : "none";

        // Populate merge target dropdown with every other category across all sections
        var mergeOpts = '<option value="">— Choose target category to merge into —</option>';
        var otherCount = 0;
        var curTitleLower = (grp.title || "").trim().toLowerCase();
        (state.library.sections || []).forEach(function (s) {
          var inner = "";
          (s.groups || []).forEach(function (g) {
            if (s.id === secId && g.id === grpId) return;
            otherCount++;
            var sameMark = (g.title || "").trim().toLowerCase() === curTitleLower ? "★ " : "";
            inner += '<option value="' + escAttr(s.id + "::" + g.id) + '">' + sameMark + esc(g.title) + " (" + ((g.items || []).length + (g.deprecated || []).length) + " links)</option>";
          });
          if (inner) mergeOpts += '<optgroup label="' + escAttr(s.icon + " " + s.label) + '">' + inner + "</optgroup>";
        });
        if (otherCount > 0) {
          document.getElementById("catMergeTargetSelect").innerHTML = mergeOpts;
          document.getElementById("catMergeBox").style.display = "flex";
        }
      }
    }

    window.onCatSectionChange();
    openModal("categoryModal");
    setTimeout(function () { document.getElementById("catTitleInput").focus(); }, 40);
  };

  window.onCatSectionChange = function () {
    var isNew = document.getElementById("catSectionSelect").value === "__new_section__";
    document.getElementById("catNewSectionRow").style.display = isNew ? "grid" : "none";
    document.getElementById("catNewSectionLabel").required = isNew;
  };

  function parseNotesText(raw) {
    return String(raw || "")
      .split(/\r?\n/)
      .map(function (line) { return line.trim(); })
      .filter(Boolean)
      .map(function (line) {
        var idx = line.indexOf(":");
        var label = idx > 0 ? line.slice(0, idx).trim() : "Note";
        var value = idx > 0 ? line.slice(idx + 1).trim() : line;
        var note = { label: label, value: value, copy: value };
        if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) note.href = "mailto:" + value;
        else if (/^https?:\/\//i.test(value)) note.href = value;
        return note;
      });
  }

  window.submitCategoryForm = async function (evt) {
    evt.preventDefault();
    if (state.editingCategory) {
      var mergeVal = document.getElementById("catMergeTargetSelect").value;
      if (mergeVal) {
        await window.mergeCurrentCategory();
        return;
      }
    }
    var secVal = document.getElementById("catSectionSelect").value;
    var title = document.getElementById("catTitleInput").value.trim();
    var accent = document.getElementById("catAccentSelect").value;
    var notes = parseNotesText(document.getElementById("catNotesInput").value);
    var isCatPrivate = document.getElementById("catPrivateInput").checked;
    if (!title) return;

    state.lastSnapshot = JSON.stringify(state.library);
    var targetSec;
    if (secVal === "__new_section__") {
      var newSecLabel = document.getElementById("catNewSectionLabel").value.trim();
      var newSecIcon = document.getElementById("catNewSectionIcon").value.trim() || "📁";
      if (!newSecLabel) return;
      var newSecId = slugify(newSecLabel);
      if (state.library.sections.some(function (s) { return s.id === newSecId; })) {
        newSecId = newSecId + "-" + Date.now().toString(36).slice(-3);
      }
      targetSec = { id: newSecId, label: newSecLabel, icon: newSecIcon, groups: [] };
      state.library.sections.push(targetSec);
    } else {
      targetSec = state.library.sections.find(function (s) { return s.id === secVal; });
    }
    if (!targetSec) return;

    if (state.editingCategory) {
      var oldSec = state.library.sections.find(function (s) { return s.id === state.editingCategory.secId; });
      var oldIdx = oldSec ? oldSec.groups.findIndex(function (g) { return g.id === state.editingCategory.grpId; }) : -1;
      if (oldIdx !== -1) {
        var grp = oldSec.groups[oldIdx];
        grp.title = title;
        grp.accent = accent;
        if (isCatPrivate) grp.private = true;
        else delete grp.private;
        if (notes.length > 0) grp.notes = notes;
        else delete grp.notes;
        if (oldSec !== targetSec) {
          oldSec.groups.splice(oldIdx, 1);
          targetSec.groups.push(grp);
        }
      }
    } else {
      var newGrp = {
        id: targetSec.id + "__" + slugify(title) + "_" + Date.now().toString(36),
        title: title,
        accent: accent,
        items: []
      };
      if (isCatPrivate) newGrp.private = true;
      if (notes.length > 0) newGrp.notes = notes;
      targetSec.groups.push(newGrp);
    }

    window.closeModal("categoryModal");
    renderAll();
    await saveLibraryToCloud(state.editingCategory ? "Category updated ✓" : "Category added ✓", true);
  };

  window.deleteCurrentCategory = async function () {
    if (!state.editingCategory) return;
    var sec = state.library.sections.find(function (s) { return s.id === state.editingCategory.secId; });
    if (!sec) return;
    var idx = sec.groups.findIndex(function (g) { return g.id === state.editingCategory.grpId; });
    if (idx === -1) return;
    var title = sec.groups[idx].title;
    state.lastSnapshot = JSON.stringify(state.library);
    sec.groups.splice(idx, 1);
    window.closeModal("categoryModal");
    renderAll();
    await saveLibraryToCloud('Deleted category "' + title + '"', true);
  };

  /* ---------------- UNIVERSAL BROWSER BOOKMARK IMPORTER ---------------- */
  window.openImportModal = function () {
    if (!state.auth.authenticated) { window.openSignInModal(); return; }
    state.importParsed = null;
    document.getElementById("importError").style.display = "none";
    document.getElementById("importPreviewWrap").style.display = "none";
    document.getElementById("importConfirmBtn").disabled = true;
    document.getElementById("importFileInput").value = "";

    var secSel = document.getElementById("importSectionSelect");
    secSel.innerHTML = (state.library.sections || []).map(function (s) {
      return '<option value="' + escAttr(s.id) + '">' + esc(s.icon + " " + s.label) + "</option>";
    }).join("") + '<option value="__new_section__">+ Create New Section…</option>';
    if (state.tab !== "all" && state.tab !== "terms") secSel.value = state.tab;
    window.onImportSectionChange();

    openModal("importModal");
  };

  window.onImportSectionChange = function () {
    var isNew = document.getElementById("importSectionSelect").value === "__new_section__";
    document.getElementById("importNewSecWrap").style.display = isNew ? "flex" : "none";
  };

  function parseNetscapeHtmlBookmarks(htmlText) {
    var doc = new DOMParser().parseFromString(htmlText, "text/html");
    var foldersMap = {};
    var folderOrder = [];

    function addLink(folderName, title, url) {
      var cleanUrl = String(url || "").trim();
      if (!/^https?:\/\//i.test(cleanUrl)) return;
      var fname = String(folderName || "Imported Bookmarks").trim() || "Imported Bookmarks";
      if (!foldersMap[fname]) {
        foldersMap[fname] = { name: fname, selected: true, links: [] };
        folderOrder.push(foldersMap[fname]);
      }
      foldersMap[fname].links.push({
        title: String(title || cleanUrl).trim().slice(0, 140),
        url: cleanUrl
      });
    }

    function walkDl(dlNode, trail) {
      var currentFolder = trail.length ? trail[trail.length - 1] : "Bookmarks Bar";
      var children = Array.from(dlNode.children || []);
      for (var i = 0; i < children.length; i++) {
        var child = children[i];
        var tag = child.tagName ? child.tagName.toUpperCase() : "";
        if (tag === "DT") {
          var h3 = child.querySelector(":scope > h3, :scope > H3");
          var a = child.querySelector(":scope > a, :scope > A");
          var nestedDl = child.querySelector(":scope > dl, :scope > DL");
          if (h3) {
            var nextName = h3.textContent.trim() || "Folder";
            var nextTrail = trail.concat([nextName]);
            if (nestedDl) {
              walkDl(nestedDl, nextTrail);
            } else if (children[i + 1] && children[i + 1].tagName && children[i + 1].tagName.toUpperCase() === "DL") {
              walkDl(children[i + 1], nextTrail);
              i++;
            }
          } else if (a) {
            addLink(currentFolder, a.textContent.trim(), a.getAttribute("href"));
          } else if (nestedDl) {
            walkDl(nestedDl, trail);
          }
        } else if (tag === "DL") {
          walkDl(child, trail);
        } else if (tag === "P") {
          var pDl = child.querySelector(":scope > dl, :scope > DL");
          if (pDl) walkDl(pDl, trail);
        }
      }
    }

    var rootDl = doc.querySelector("dl, DL");
    if (rootDl) {
      walkDl(rootDl, []);
    } else {
      // Fallback: grab any http(s) links in the HTML file
      Array.from(doc.querySelectorAll("a[href]")).forEach(function (a) {
        addLink("Imported Links", a.textContent.trim(), a.getAttribute("href"));
      });
    }

    return folderOrder;
  }

  function parseJsonBookmarks(jsonText) {
    var data = JSON.parse(jsonText);
    var folders = [];
    // Chrome / Edge local Bookmarks JSON format
    if (data && data.roots && typeof data.roots === "object") {
      function walkNode(node, folderName) {
        if (!node) return;
        if (node.type === "url" && /^https?:\/\//i.test(node.url || "")) {
          var f = folders.find(function (x) { return x.name === folderName; });
          if (!f) { f = { name: folderName, selected: true, links: [] }; folders.push(f); }
          f.links.push({ title: node.name || node.url, url: node.url });
        } else if (Array.isArray(node.children)) {
          var nextName = node.name || folderName;
          node.children.forEach(function (c) { walkNode(c, nextName); });
        }
      }
      Object.keys(data.roots).forEach(function (k) {
        walkNode(data.roots[k], data.roots[k].name || k);
      });
      return folders;
    }
    // Our own JSON format
    if (data && Array.isArray(data.sections)) {
      data.sections.forEach(function (sec) {
        (sec.groups || []).forEach(function (grp) {
          var links = (grp.items || []).filter(function (it) { return /^https?:\/\//i.test(it.url || ""); });
          if (links.length) {
            folders.push({ name: grp.title || sec.label, selected: true, links: links.map(function (l) { return { title: l.title, url: l.url }; }) });
          }
        });
      });
      return folders;
    }
    throw new Error("Unrecognized JSON bookmark structure.");
  }

  function handleImportFile(file) {
    var errEl = document.getElementById("importError");
    errEl.style.display = "none";
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var text = String(reader.result || "");
        var isJson = file.name.toLowerCase().endsWith(".json") || text.trim().startsWith("{");
        var folders = isJson ? parseJsonBookmarks(text) : parseNetscapeHtmlBookmarks(text);
        if (!folders || folders.length === 0) {
          throw new Error("No web bookmarks were found in that file.");
        }
        state.importParsed = folders;
        document.getElementById("importPreviewWrap").style.display = "block";
        window.renderImportPreview();
      } catch (e) {
        errEl.textContent = e.message || "Could not parse bookmark file.";
        errEl.style.display = "block";
        document.getElementById("importPreviewWrap").style.display = "none";
        document.getElementById("importConfirmBtn").disabled = true;
      }
    };
    reader.readAsText(file);
  }

  window.renderImportPreview = function () {
    if (!state.importParsed) return;
    var skipDupes = document.getElementById("importSkipDupes").checked;
    var existingUrls = new Set(getAllItems().map(function (e) { return canonicalUrlKey(e.item.url); }));

    var totalNew = 0;
    var totalSkipped = 0;
    var selectedFolderCount = 0;

    var listHtml = state.importParsed.map(function (folder, idx) {
      var seenInFolder = new Set();
      var fresh = [];
      var dupes = 0;
      folder.links.forEach(function (l) {
        var key = canonicalUrlKey(l.url);
        if (seenInFolder.has(key)) return;
        seenInFolder.add(key);
        if (skipDupes && existingUrls.has(key)) dupes++;
        else fresh.push(l);
      });
      if (folder.selected) {
        selectedFolderCount++;
        totalNew += fresh.length;
        totalSkipped += dupes;
      }
      var previewNames = fresh.slice(0, 3).map(function (l) { return esc(l.title); }).join(" · ");
      var moreCount = fresh.length > 3 ? " +" + (fresh.length - 3) + " more" : "";
      return '<div class="import-folder">' +
        '<div class="import-folder-head">' +
          '<label><input type="checkbox" ' + (folder.selected ? "checked" : "") + ' onchange="toggleImportFolder(' + idx + ', this.checked)"> ' + esc(folder.name) + "</label>" +
          '<span class="import-meta">' + fresh.length + " new" + (dupes ? " (" + dupes + " dupes skipped)" : "") + "</span>" +
        "</div>" +
        (fresh.length ? '<div class="import-links-preview">' + previewNames + esc(moreCount) + "</div>" : "") +
      "</div>";
    }).join("");

    document.getElementById("importFolderList").innerHTML = listHtml;
    document.getElementById("importSummary").textContent =
      "Ready to import " + totalNew + " bookmark" + (totalNew === 1 ? "" : "s") +
      " across " + selectedFolderCount + " folder" + (selectedFolderCount === 1 ? "" : "s") +
      (totalSkipped ? " (" + totalSkipped + " duplicates skipped)" : "");
    document.getElementById("importConfirmBtn").disabled = totalNew === 0;
  };

  window.toggleImportFolder = function (idx, checked) {
    if (!state.importParsed || !state.importParsed[idx]) return;
    state.importParsed[idx].selected = !!checked;
    window.renderImportPreview();
  };

  window.setAllImportFolders = function (checked) {
    if (!state.importParsed) return;
    state.importParsed.forEach(function (f) { f.selected = !!checked; });
    window.renderImportPreview();
  };

  window.confirmImportBookmarks = async function () {
    if (!state.importParsed || !state.auth.authenticated) return;
    var skipDupes = document.getElementById("importSkipDupes").checked;
    var secVal = document.getElementById("importSectionSelect").value;
    var existingUrls = new Set(getAllItems().map(function (e) { return canonicalUrlKey(e.item.url); }));

    state.lastSnapshot = JSON.stringify(state.library);
    var targetSec;
    if (secVal === "__new_section__") {
      var newLabel = document.getElementById("importNewSecInput").value.trim() || "Imported";
      var newId = slugify(newLabel);
      if (state.library.sections.some(function (s) { return s.id === newId; })) {
        newId = newId + "-" + Date.now().toString(36).slice(-3);
      }
      targetSec = { id: newId, label: newLabel, icon: "🔖", groups: [] };
      state.library.sections.push(targetSec);
    } else {
      targetSec = state.library.sections.find(function (s) { return s.id === secVal; });
    }
    if (!targetSec) return;

    var addedCount = 0;
    state.importParsed.forEach(function (folder) {
      if (!folder.selected) return;
      var toAdd = [];
      folder.links.forEach(function (l) {
        var key = canonicalUrlKey(l.url);
        if (skipDupes && existingUrls.has(key)) return;
        existingUrls.add(key);
        toAdd.push({
          id: "imp_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7),
          title: l.title,
          url: l.url
        });
      });
      if (toAdd.length === 0) return;

      var existingGrp = targetSec.groups.find(function (g) {
        return g.title.toLowerCase() === folder.name.toLowerCase();
      });
      if (existingGrp) {
        existingGrp.items = (existingGrp.items || []).concat(toAdd);
      } else {
        targetSec.groups.push({
          id: targetSec.id + "__" + slugify(folder.name) + "_" + Date.now().toString(36).slice(-4),
          title: folder.name,
          accent: targetSec.groups.length % 2 === 1 ? "magenta" : "cyan",
          items: toAdd
        });
      }
      addedCount += toAdd.length;
    });

    if (addedCount === 0) return;
    window.closeModal("importModal");
    state.tab = targetSec.id;
    renderAll();
    await saveLibraryToCloud("Imported " + addedCount + " bookmark" + (addedCount === 1 ? "" : "s") + " ✓", true);
  };

  /* ---------------- EXPORT NETSCAPE HTML ---------------- */
  window.exportBookmarksHtml = function () {
    var lines = [
      "<!DOCTYPE NETSCAPE-Bookmark-file-1>",
      '<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">',
      "<TITLE>bookmarks.allenhart.com</TITLE>",
      "<H1>bookmarks.allenhart.com</H1>",
      "<DL><p>"
    ];
    (state.library.sections || []).forEach(function (sec) {
      lines.push("  <DT><H3>" + esc(sec.label) + "</H3>");
      lines.push("  <DL><p>");
      (sec.groups || []).forEach(function (grp) {
        lines.push("    <DT><H3>" + esc(grp.title) + "</H3>");
        lines.push("    <DL><p>");
        (grp.items || []).forEach(function (it) {
          lines.push('      <DT><A HREF="' + escAttr(it.url) + '">' + esc(it.title) + "</A>");
        });
        lines.push("    </DL><p>");
      });
      lines.push("  </DL><p>");
    });
    lines.push("</DL><p>");

    var blob = new Blob([lines.join("\n")], { type: "text/html;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "allenhart-bookmarks.html";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showToast("Exported allenhart-bookmarks.html ✓");
  };

  /* ---------------- ALLOWED EDITORS MODAL ---------------- */
  window.openEditorsModal = function () {
    if (!state.auth.authenticated) return;
    renderEditorsList();
    document.getElementById("newEditorEmail").value = "";
    openModal("editorsModal");
  };

  function renderEditorsList() {
    var owners = new Set(state.auth.ownerEmails || []);
    var html = (state.auth.allowedEmails || []).map(function (email) {
      var isOwner = owners.has(email);
      return '<div class="email-chip-row">' +
        "<span>" + esc(email) + (isOwner ? ' <span class="bm-tag">Owner</span>' : "") + "</span>" +
        (isOwner ? "" : '<button type="button" class="mini-action-btn" onclick="removeAllowedEditor(\'' + escAttr(email) + '\')">Remove</button>') +
      "</div>";
    }).join("");
    document.getElementById("editorsList").innerHTML = html;
  }

  async function saveAllowedEmails(extraList) {
    var resp = await fetch("/api/allowed-emails", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ emails: extraList })
    });
    var data = await resp.json().catch(function () { return {}; });
    if (!resp.ok) {
      showToast(data.error || "Failed to update allowed editors.", { error: true });
      return;
    }
    state.auth.ownerEmails = data.ownerEmails || state.auth.ownerEmails;
    state.auth.allowedEmails = data.allowedEmails || state.auth.allowedEmails;
    renderEditorsList();
    showToast("Updated allowed editors ✓");
  }

  window.addAllowedEditor = async function (evt) {
    evt.preventDefault();
    var input = document.getElementById("newEditorEmail");
    var email = input.value.trim().toLowerCase();
    if (!email) return;
    var owners = new Set(state.auth.ownerEmails || []);
    var extras = (state.auth.allowedEmails || []).filter(function (e) { return !owners.has(e); });
    if (extras.indexOf(email) === -1 && !owners.has(email)) extras.push(email);
    input.value = "";
    await saveAllowedEmails(extras);
  };

  window.removeAllowedEditor = async function (email) {
    var owners = new Set(state.auth.ownerEmails || []);
    var extras = (state.auth.allowedEmails || []).filter(function (e) { return !owners.has(e) && e !== email; });
    await saveAllowedEmails(extras);
  };

  /* ---------------- REORDER & ORGANIZE SECTIONS / CATEGORIES ---------------- */
  window.moveSection = async function (secId, delta) {
    if (!state.auth.authenticated) return;
    var list = state.library.sections || [];
    var idx = list.findIndex(function (s) { return s.id === secId; });
    var nextIdx = idx + delta;
    if (idx === -1 || nextIdx < 0 || nextIdx >= list.length) return;
    state.lastSnapshot = JSON.stringify(state.library);
    var moved = list.splice(idx, 1)[0];
    list.splice(nextIdx, 0, moved);
    renderAll();
    await saveLibraryToCloud('Moved section "' + moved.label + '" ✓', true);
  };

  window.moveCategory = async function (secId, grpId, delta, evt) {
    if (evt) { evt.preventDefault(); evt.stopPropagation(); }
    if (!state.auth.authenticated) return;
    var sec = (state.library.sections || []).find(function (s) { return s.id === secId; });
    if (!sec) return;
    var list = sec.groups || [];
    var idx = list.findIndex(function (g) { return g.id === grpId; });
    var nextIdx = idx + delta;
    if (idx === -1 || nextIdx < 0 || nextIdx >= list.length) return;
    state.lastSnapshot = JSON.stringify(state.library);
    var moved = list.splice(idx, 1)[0];
    list.splice(nextIdx, 0, moved);
    renderAll();
    await saveLibraryToCloud('Moved "' + moved.title + '" ✓', true);
  };

  window.sortCurrentCategoryAZ = async function () {
    if (!state.editingCategory || !state.auth.authenticated) return;
    var sec = (state.library.sections || []).find(function (s) { return s.id === state.editingCategory.secId; });
    var grp = sec && (sec.groups || []).find(function (g) { return g.id === state.editingCategory.grpId; });
    if (!grp || !(grp.items || []).length) return;
    state.lastSnapshot = JSON.stringify(state.library);
    grp.items.sort(function (a, b) {
      return String(a.title || "").localeCompare(String(b.title || ""), undefined, { sensitivity: "base" });
    });
    window.closeModal("categoryModal");
    renderAll();
    await saveLibraryToCloud('Sorted links in "' + grp.title + '" A–Z ✓', true);
  };

  window.moveBookmark = async function (secId, grpId, itemId, isDep, delta, evt) {
    if (evt) { evt.preventDefault(); evt.stopPropagation(); }
    if (!state.auth.authenticated) return;
    var sec = (state.library.sections || []).find(function (s) { return s.id === secId; });
    var grp = sec && (sec.groups || []).find(function (g) { return g.id === grpId; });
    var list = grp && (isDep ? grp.deprecated : grp.items);
    if (!list) return;
    var idx = list.findIndex(function (i) { return i.id === itemId; });
    var nextIdx = idx + delta;
    if (idx === -1 || nextIdx < 0 || nextIdx >= list.length) return;
    state.lastSnapshot = JSON.stringify(state.library);
    var moved = list.splice(idx, 1)[0];
    list.splice(nextIdx, 0, moved);
    renderAll();
    await saveLibraryToCloud('Reordered "' + moved.title + '" ✓', true);
  };

  /* Drag-and-drop for individual links (within or across categories) */
  window.onLinkDragStart = function (evt, secId, grpId, itemId, isDep) {
    if (!state.auth.authenticated) return;
    evt.stopPropagation();
    state.dragPayload = { kind: "link", secId: secId, grpId: grpId, itemId: itemId, isDep: !!isDep };
    try {
      evt.dataTransfer.effectAllowed = "move";
      evt.dataTransfer.setData("text/plain", itemId);
    } catch (e) {}
    if (evt.currentTarget) evt.currentTarget.classList.add("dragging");
  };

  window.onLinkDragOver = function (evt) {
    if (!state.dragPayload || state.dragPayload.kind !== "link") return;
    evt.preventDefault();
    evt.stopPropagation();
    if (evt.dataTransfer) evt.dataTransfer.dropEffect = "move";
    if (evt.currentTarget) evt.currentTarget.classList.add("drag-over");
  };

  window.onLinkDragLeave = function (evt) {
    if (evt.currentTarget) evt.currentTarget.classList.remove("drag-over");
  };

  window.onLinkDrop = async function (evt, targetSecId, targetGrpId, targetItemId, targetIsDep) {
    if (!state.dragPayload || state.dragPayload.kind !== "link") return;
    evt.preventDefault();
    evt.stopPropagation();
    if (evt.currentTarget) evt.currentTarget.classList.remove("drag-over");
    var drag = state.dragPayload;
    state.dragPayload = null;
    if (!state.auth.authenticated) return;
    if (drag.secId === targetSecId && drag.grpId === targetGrpId && drag.itemId === targetItemId) return;

    var fromSec = (state.library.sections || []).find(function (s) { return s.id === drag.secId; });
    var toSec = (state.library.sections || []).find(function (s) { return s.id === targetSecId; });
    var fromGrp = fromSec && (fromSec.groups || []).find(function (g) { return g.id === drag.grpId; });
    var toGrp = toSec && (toSec.groups || []).find(function (g) { return g.id === targetGrpId; });
    if (!fromGrp || !toGrp) return;
    var fromList = drag.isDep ? fromGrp.deprecated : fromGrp.items;
    var toList = targetIsDep ? (toGrp.deprecated = toGrp.deprecated || []) : (toGrp.items = toGrp.items || []);
    if (!fromList) return;
    var fromIdx = fromList.findIndex(function (i) { return i.id === drag.itemId; });
    if (fromIdx === -1) return;

    state.lastSnapshot = JSON.stringify(state.library);
    var moved = fromList.splice(fromIdx, 1)[0];
    var insertIdx = toList.findIndex(function (i) { return i.id === targetItemId; });
    if (insertIdx === -1) toList.push(moved);
    else toList.splice(insertIdx, 0, moved);

    renderAll();
    var msg = fromGrp === toGrp
      ? 'Reordered "' + moved.title + '" ✓'
      : 'Moved "' + moved.title + '" to "' + toGrp.title + '" ✓';
    await saveLibraryToCloud(msg, true);
  };

  /* Drag-and-drop for category cards (within or across sections) */
  window.onCategoryDragStart = function (evt, secId, grpId) {
    if (!state.auth.authenticated || (state.dragPayload && state.dragPayload.kind === "link")) return;
    state.dragPayload = { kind: "category", secId: secId, grpId: grpId };
    try {
      evt.dataTransfer.effectAllowed = "move";
      evt.dataTransfer.setData("text/plain", grpId);
    } catch (e) {}
    if (evt.currentTarget) evt.currentTarget.classList.add("dragging");
  };

  window.onCategoryDragOver = function (evt) {
    if (!state.dragPayload) return;
    evt.preventDefault();
    if (evt.dataTransfer) evt.dataTransfer.dropEffect = "move";
    if (evt.currentTarget) evt.currentTarget.classList.add("drag-over");
  };

  window.onCategoryDragLeave = function (evt) {
    if (evt.currentTarget) evt.currentTarget.classList.remove("drag-over");
  };

  window.onCategoryDrop = async function (evt, targetSecId, targetGrpId) {
    evt.preventDefault();
    evt.stopPropagation();
    if (evt.currentTarget) evt.currentTarget.classList.remove("drag-over");
    var drag = state.dragPayload;
    state.dragPayload = null;
    if (!drag || !state.auth.authenticated) return;

    // Allow dropping a dragged link onto any category card to move it into that category!
    if (drag.kind === "link") {
      if (drag.secId === targetSecId && drag.grpId === targetGrpId && !drag.isDep) return;
      var lFromSec = (state.library.sections || []).find(function (s) { return s.id === drag.secId; });
      var lToSec = (state.library.sections || []).find(function (s) { return s.id === targetSecId; });
      var lFromGrp = lFromSec && (lFromSec.groups || []).find(function (g) { return g.id === drag.grpId; });
      var lToGrp = lToSec && (lToSec.groups || []).find(function (g) { return g.id === targetGrpId; });
      if (!lFromGrp || !lToGrp) return;
      var lFromList = drag.isDep ? lFromGrp.deprecated : lFromGrp.items;
      if (!lFromList) return;
      var lIdx = lFromList.findIndex(function (i) { return i.id === drag.itemId; });
      if (lIdx === -1) return;
      state.lastSnapshot = JSON.stringify(state.library);
      var movedLink = lFromList.splice(lIdx, 1)[0];
      lToGrp.items = lToGrp.items || [];
      lToGrp.items.push(movedLink);
      renderAll();
      await saveLibraryToCloud('Moved "' + movedLink.title + '" to "' + lToGrp.title + '" ✓', true);
      return;
    }

    if (drag.secId === targetSecId && drag.grpId === targetGrpId) return;

    var fromSec = (state.library.sections || []).find(function (s) { return s.id === drag.secId; });
    var toSec = (state.library.sections || []).find(function (s) { return s.id === targetSecId; });
    if (!fromSec || !toSec) return;
    var fromIdx = (fromSec.groups || []).findIndex(function (g) { return g.id === drag.grpId; });
    var toIdx = (toSec.groups || []).findIndex(function (g) { return g.id === targetGrpId; });
    if (fromIdx === -1 || toIdx === -1) return;

    state.lastSnapshot = JSON.stringify(state.library);
    var moved = fromSec.groups.splice(fromIdx, 1)[0];
    var insertIdx = toSec.groups.findIndex(function (g) { return g.id === targetGrpId; });
    if (insertIdx === -1) toSec.groups.push(moved);
    else toSec.groups.splice(insertIdx, 0, moved);

    renderAll();
    var msg = fromSec === toSec
      ? 'Reordered "' + moved.title + '" ✓'
      : 'Moved "' + moved.title + '" to ' + toSec.label + " ✓";
    await saveLibraryToCloud(msg, true);
  };

  window.onSectionDragOver = function (evt) {
    if (!state.dragPayload || state.dragPayload.kind !== "category") return;
    evt.preventDefault();
    if (evt.dataTransfer) evt.dataTransfer.dropEffect = "move";
    if (evt.currentTarget) evt.currentTarget.classList.add("drag-over");
  };

  window.onSectionDragLeave = function (evt) {
    if (evt.currentTarget) evt.currentTarget.classList.remove("drag-over");
  };

  window.onSectionDrop = async function (evt, targetSecId) {
    evt.preventDefault();
    if (evt.currentTarget) evt.currentTarget.classList.remove("drag-over");
    var drag = state.dragPayload;
    state.dragPayload = null;
    if (!drag || drag.kind !== "category" || !state.auth.authenticated) return;

    var fromSec = (state.library.sections || []).find(function (s) { return s.id === drag.secId; });
    var toSec = (state.library.sections || []).find(function (s) { return s.id === targetSecId; });
    if (!fromSec || !toSec) return;
    var fromIdx = (fromSec.groups || []).findIndex(function (g) { return g.id === drag.grpId; });
    if (fromIdx === -1) return;

    state.lastSnapshot = JSON.stringify(state.library);
    var moved = fromSec.groups.splice(fromIdx, 1)[0];
    toSec.groups.push(moved);
    renderAll();
    await saveLibraryToCloud('Moved "' + moved.title + '" to ' + toSec.label + " ✓", true);
  };

  window.onCategoryDragEnd = function () {
    state.dragPayload = null;
    document.querySelectorAll(".dragging, .drag-over").forEach(function (el) {
      el.classList.remove("dragging");
      el.classList.remove("drag-over");
    });
  };

  /* Shared lossless merge helpers (deduplicates exact URLs & notes) */
  function mergeGroupInto(sourceGrp, targetGrp) {
    targetGrp.items = targetGrp.items || [];
    var seen = new Set(targetGrp.items.map(function (i) { return canonicalUrlKey(i.url); }));
    (targetGrp.deprecated || []).forEach(function (i) { seen.add(canonicalUrlKey(i.url)); });

    var added = 0;
    var skipped = 0;
    (sourceGrp.items || []).forEach(function (it) {
      var key = canonicalUrlKey(it.url);
      if (seen.has(key)) { skipped++; return; }
      seen.add(key);
      targetGrp.items.push(it);
      added++;
    });

    if (sourceGrp.deprecated && sourceGrp.deprecated.length) {
      targetGrp.deprecated = targetGrp.deprecated || [];
      sourceGrp.deprecated.forEach(function (it) {
        var key = canonicalUrlKey(it.url);
        if (seen.has(key)) { skipped++; return; }
        seen.add(key);
        targetGrp.deprecated.push(it);
        added++;
      });
    }

    if (sourceGrp.notes && sourceGrp.notes.length) {
      targetGrp.notes = targetGrp.notes || [];
      var seenNotes = new Set(targetGrp.notes.map(function (n) {
        return (String(n.label || "") + ":" + String(n.value || "")).toLowerCase();
      }));
      sourceGrp.notes.forEach(function (n) {
        var nk = (String(n.label || "") + ":" + String(n.value || "")).toLowerCase();
        if (!seenNotes.has(nk)) {
          seenNotes.add(nk);
          targetGrp.notes.push(n);
        }
      });
    }
    return { added: added, skipped: skipped };
  }

  function mergeSectionInto(sourceSec, targetSec, combineSameNames) {
    targetSec.groups = targetSec.groups || [];
    var movedCats = 0;
    var combinedCats = 0;
    (sourceSec.groups || []).forEach(function (srcGrp) {
      if (combineSameNames) {
        var match = targetSec.groups.find(function (tg) {
          return tg.title.trim().toLowerCase() === srcGrp.title.trim().toLowerCase();
        });
        if (match) {
          mergeGroupInto(srcGrp, match);
          combinedCats++;
          return;
        }
      }
      targetSec.groups.push(srcGrp);
      movedCats++;
    });
    return { movedCats: movedCats, combinedCats: combinedCats };
  }

  window.mergeCurrentCategory = async function () {
    if (!state.editingCategory || !state.auth.authenticated) return;
    var raw = document.getElementById("catMergeTargetSelect").value;
    if (!raw || raw.indexOf("::") === -1) {
      showToast("Pick a target category from the dropdown first.", { error: true });
      return;
    }
    var parts = raw.split("::");
    var targetSecId = parts[0];
    var targetGrpId = parts.slice(1).join("::");

    var srcSec = (state.library.sections || []).find(function (s) { return s.id === state.editingCategory.secId; });
    var dstSec = (state.library.sections || []).find(function (s) { return s.id === targetSecId; });
    if (!srcSec || !dstSec) return;
    var srcIdx = (srcSec.groups || []).findIndex(function (g) { return g.id === state.editingCategory.grpId; });
    var dstGrp = (dstSec.groups || []).find(function (g) { return g.id === targetGrpId; });
    if (srcIdx === -1 || !dstGrp) return;
    var srcGrp = srcSec.groups[srcIdx];
    if (srcGrp === dstGrp) return;

    state.lastSnapshot = JSON.stringify(state.library);
    var stats = mergeGroupInto(srcGrp, dstGrp);
    srcSec.groups.splice(srcIdx, 1);
    delete state.collapsed[dstGrp.id];
    saveCollapsed();
    window.closeModal("categoryModal");
    renderAll();
    var detail = stats.skipped ? " (" + stats.added + " added, " + stats.skipped + " dupes skipped)" : " (" + stats.added + " links)";
    await saveLibraryToCloud('Merged "' + srcGrp.title + '" into "' + dstGrp.title + '"' + detail + " ✓", true);
  };

  /* ---------------- PRIVACY TOGGLES (HIDE UNLESS LOGGED IN) ---------------- */
  window.toggleSectionPrivate = async function (secId) {
    if (!state.auth.authenticated) return;
    var sec = (state.library.sections || []).find(function (s) { return s.id === secId; });
    if (!sec) return;
    state.lastSnapshot = JSON.stringify(state.library);
    if (sec.private) delete sec.private;
    else sec.private = true;
    renderAll();
    if (document.getElementById("organizeModal").classList.contains("open")) renderOrganizeModal();
    await saveLibraryToCloud(
      sec.private
        ? '🔒 Section "' + sec.label + '" hidden unless signed in'
        : '👁 Section "' + sec.label + '" is now public',
      true
    );
  };

  window.toggleCategoryPrivate = async function (secId, grpId, evt) {
    if (evt) { evt.preventDefault(); evt.stopPropagation(); }
    if (!state.auth.authenticated) return;
    var sec = (state.library.sections || []).find(function (s) { return s.id === secId; });
    var grp = sec && (sec.groups || []).find(function (g) { return g.id === grpId; });
    if (!grp) return;
    state.lastSnapshot = JSON.stringify(state.library);
    if (grp.private) delete grp.private;
    else grp.private = true;
    renderAll();
    if (document.getElementById("organizeModal").classList.contains("open")) renderOrganizeModal();
    await saveLibraryToCloud(
      grp.private
        ? '🔒 Category "' + grp.title + '" hidden unless signed in'
        : '👁 Category "' + grp.title + '" is now public',
      true
    );
  };

  window.toggleBookmarkPrivate = async function (secId, grpId, itemId, isDep, evt) {
    if (evt) { evt.preventDefault(); evt.stopPropagation(); }
    if (!state.auth.authenticated) return;
    var sec = (state.library.sections || []).find(function (s) { return s.id === secId; });
    var grp = sec && (sec.groups || []).find(function (g) { return g.id === grpId; });
    var list = grp && (isDep ? grp.deprecated : grp.items);
    var it = list && list.find(function (i) { return i.id === itemId; });
    if (!it) return;
    state.lastSnapshot = JSON.stringify(state.library);
    if (it.private) delete it.private;
    else it.private = true;
    renderAll();
    await saveLibraryToCloud(
      it.private
        ? '🔒 Link "' + it.title + '" hidden unless signed in'
        : '👁 Link "' + it.title + '" is now public',
      true
    );
  };

  /* Edit / Rename / Delete / Merge Section Modal */
  window.openSectionModal = function (secId) {
    if (!state.auth.authenticated) { window.openSignInModal(); return; }
    var sec = (state.library.sections || []).find(function (s) { return s.id === secId; });
    if (!sec) return;
    state.editingSectionId = secId;
    document.getElementById("secModalTitle").textContent = "Edit Section";
    document.getElementById("secLabelInput").value = sec.label || "";
    document.getElementById("secIconInput").value = sec.icon || "📁";
    document.getElementById("secPrivateInput").checked = !!sec.private;
    var others = (state.library.sections || []).filter(function (s) { return s.id !== secId; });
    document.getElementById("secDeleteBtn").style.display = others.length > 0 ? "inline-flex" : "none";
    if (others.length > 0) {
      document.getElementById("secMergeTargetSelect").innerHTML =
        '<option value="">— Choose target section to merge into —</option>' +
        others.map(function (s) {
          return '<option value="' + escAttr(s.id) + '">' + esc(s.icon + " " + s.label) + " (" + (s.groups || []).length + " categories)</option>";
        }).join("");
      document.getElementById("secMergeCombineSame").checked = true;
      document.getElementById("secMergeBox").style.display = "flex";
    } else {
      document.getElementById("secMergeBox").style.display = "none";
    }
    openModal("sectionModal");
    setTimeout(function () { document.getElementById("secLabelInput").focus(); }, 40);
  };

  window.mergeCurrentSection = async function () {
    if (!state.auth.authenticated) return;
    var targetSecId = document.getElementById("secMergeTargetSelect").value;
    if (!targetSecId) {
      showToast("Pick a target section from the dropdown first.", { error: true });
      return;
    }
    var combineSame = document.getElementById("secMergeCombineSame").checked;
    var list = state.library.sections || [];
    var srcIdx = list.findIndex(function (s) { return s.id === state.editingSectionId; });
    var dstSec = list.find(function (s) { return s.id === targetSecId; });
    if (srcIdx === -1 || !dstSec || list[srcIdx] === dstSec) return;

    var srcSec = list[srcIdx];
    state.lastSnapshot = JSON.stringify(state.library);
    mergeSectionInto(srcSec, dstSec, combineSame);
    list.splice(srcIdx, 1);
    if (state.tab === srcSec.id) state.tab = dstSec.id;
    window.closeModal("sectionModal");
    renderAll();
    await saveLibraryToCloud('Merged section "' + srcSec.label + '" into "' + dstSec.label + '" ✓', true);
  };

  window.submitSectionForm = async function (evt) {
    evt.preventDefault();
    var mergeVal = document.getElementById("secMergeTargetSelect").value;
    if (mergeVal) {
      await window.mergeCurrentSection();
      return;
    }
    var sec = (state.library.sections || []).find(function (s) { return s.id === state.editingSectionId; });
    if (!sec) return;
    var label = document.getElementById("secLabelInput").value.trim();
    var icon = document.getElementById("secIconInput").value.trim() || "📁";
    var isSecPriv = document.getElementById("secPrivateInput").checked;
    if (!label) return;
    state.lastSnapshot = JSON.stringify(state.library);
    sec.label = label;
    sec.icon = icon;
    if (isSecPriv) sec.private = true;
    else delete sec.private;
    window.closeModal("sectionModal");
    renderAll();
    await saveLibraryToCloud('Updated section "' + label + '" ✓', true);
  };

  window.deleteCurrentSection = async function () {
    var list = state.library.sections || [];
    if (list.length <= 1) return;
    var idx = list.findIndex(function (s) { return s.id === state.editingSectionId; });
    if (idx === -1) return;
    var removed = list[idx];
    state.lastSnapshot = JSON.stringify(state.library);
    list.splice(idx, 1);
    if (state.tab === removed.id) state.tab = "all";
    window.closeModal("sectionModal");
    renderAll();
    await saveLibraryToCloud('Deleted section "' + removed.label + '"', true);
  };

  /* Full Bird's-Eye Organize Modal (Live Auto-Save to Cloudflare KV) */
  window.openOrganizeModal = function () {
    if (!state.auth.authenticated) { window.openSignInModal(); return; }
    document.getElementById("orgNewSecLabel").value = "";
    document.getElementById("orgNewSecIcon").value = "📁";
    renderOrganizeModal();
    openModal("organizeModal");
  };

  function countDuplicateCategoryNames() {
    var count = 0;
    (state.library.sections || []).forEach(function (sec) {
      var seen = new Set();
      (sec.groups || []).forEach(function (g) {
        var key = (g.title || "").trim().toLowerCase();
        if (seen.has(key)) count++;
        else seen.add(key);
      });
    });
    return count;
  }

  function renderOrganizeModal() {
    var sections = state.library.sections || [];
    var totalCatsAll = sections.reduce(function (acc, s) { return acc + (s.groups || []).length; }, 0);

    var dupeCount = countDuplicateCategoryNames();
    var dupeBanner = document.getElementById("orgDupeBanner");
    if (dupeCount > 0) {
      dupeBanner.style.display = "flex";
      dupeBanner.className = "merge-box";
      dupeBanner.innerHTML =
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:0.75rem;flex-wrap:wrap;">' +
          '<span style="font-size:0.84rem;color:var(--text);">Found <strong>' + dupeCount + '</strong> duplicate category name' + (dupeCount === 1 ? "" : "s") + ' inside the same section (e.g. from importing).</span>' +
          '<button type="button" class="tool-btn magenta" onclick="orgMergeAllDuplicateNames()">Merge Duplicate Names Now</button>' +
        "</div>";
    } else {
      dupeBanner.style.display = "none";
      dupeBanner.innerHTML = "";
    }

    var html = sections.map(function (sec, sIdx) {
      var catsHtml = (sec.groups || []).map(function (grp, gIdx) {
        var moveOpts = sections.map(function (targetSec, tIdx) {
          return '<option value="' + tIdx + '"' + (tIdx === sIdx ? " selected" : "") + ">" + esc(targetSec.label) + "</option>";
        }).join("");

        var curTitleLower = (grp.title || "").trim().toLowerCase();
        var mergeCatSel = "";
        if (totalCatsAll > 1) {
          var mOpts = '<option value="">Merge into…</option>';
          sections.forEach(function (ms, mSIdx) {
            var inner = "";
            (ms.groups || []).forEach(function (mg, mGIdx) {
              if (mSIdx === sIdx && mGIdx === gIdx) return;
              var sameMark = (mg.title || "").trim().toLowerCase() === curTitleLower ? "★ " : "";
              var cnt = (mg.items || []).length + (mg.deprecated || []).length;
              inner += '<option value="' + mSIdx + ":" + mGIdx + '">' + sameMark + esc(mg.title) + " (" + cnt + ")</option>";
            });
            if (inner) mOpts += '<optgroup label="' + escAttr(ms.label) + '">' + inner + "</optgroup>";
          });
          mergeCatSel = '<select class="org-move-select merge-sel" aria-label="Merge category into another category" onchange="if(this.value){orgMergeCategoryInto(' + sIdx + ',' + gIdx + ',this.value)}">' + mOpts + "</select>";
        }

        var catPrivBtn = '<button type="button" class="mini-action-btn ' + (grp.private ? "is-private" : "") + '" title="' + (grp.private ? "Hidden unless signed in — click to unhide" : "Public — click to hide unless signed in") + '" onclick="toggleCategoryPrivate(\'' + jsArg(sec.id) + '\',\'' + jsArg(grp.id) + '\',event)">' + (grp.private ? "🔒" : "👁") + "</button>";
        return '<div class="org-cat-row">' +
          '<div class="org-cat-name"><span>' + esc(grp.title) + '</span><span class="group-badge">' + ((grp.items || []).length + (grp.deprecated || []).length) + "</span>" + (grp.private ? '<span class="private-badge">🔒 Private</span>' : "") + "</div>" +
          '<div class="org-controls">' +
            catPrivBtn +
            '<button type="button" class="mini-action-btn" ' + (gIdx === 0 ? "disabled" : "") + ' title="Move up" onclick="orgMoveCategory(' + sIdx + ',' + gIdx + ',-1)">↑</button>' +
            '<button type="button" class="mini-action-btn" ' + (gIdx === sec.groups.length - 1 ? "disabled" : "") + ' title="Move down" onclick="orgMoveCategory(' + sIdx + ',' + gIdx + ',1)">↓</button>' +
            '<select class="org-move-select" aria-label="Move category to section" onchange="orgMoveCategoryToSection(' + sIdx + ',' + gIdx + ',Number(this.value))">' + moveOpts + "</select>" +
            mergeCatSel +
          "</div>" +
        "</div>";
      }).join("");

      if (!catsHtml) {
        catsHtml = '<div style="font-size:0.8rem;color:var(--muted);padding:0.2rem 0.4rem;">No categories in this section yet.</div>';
      }

      var mergeSecSel = "";
      if (sections.length > 1) {
        var sOpts = '<option value="">Merge section into…</option>' +
          sections.map(function (ts, tIdx) {
            if (tIdx === sIdx) return "";
            return '<option value="' + tIdx + '">' + esc(ts.icon + " " + ts.label) + "</option>";
          }).join("");
        mergeSecSel = '<select class="org-move-select merge-sel" aria-label="Merge section into another section" onchange="if(this.value!==\'\'){orgMergeSectionInto(' + sIdx + ',Number(this.value))}">' + sOpts + "</select>";
      }

      var secOrgPrivBtn = '<button type="button" class="mini-action-btn ' + (sec.private ? "is-private" : "") + '" title="' + (sec.private ? "Hidden unless signed in — click to unhide" : "Public — click to hide section unless signed in") + '" onclick="toggleSectionPrivate(\'' + jsArg(sec.id) + '\')">' + (sec.private ? "🔒 Hidden" : "👁 Public") + "</button>";
      return '<div class="org-section">' +
        '<div class="org-section-head">' +
          '<div class="org-section-title"><span>' + esc(sec.icon) + "</span><span>" + esc(sec.label) + '</span><span class="section-count">' + (sec.groups || []).length + " cat</span></div>" +
          '<div class="org-controls">' +
            secOrgPrivBtn +
            mergeSecSel +
            '<button type="button" class="mini-action-btn" ' + (sIdx === 0 ? "disabled" : "") + ' title="Move section up" onclick="orgMoveSection(' + sIdx + ',-1)">↑</button>' +
            '<button type="button" class="mini-action-btn" ' + (sIdx === sections.length - 1 ? "disabled" : "") + ' title="Move section down" onclick="orgMoveSection(' + sIdx + ',1)">↓</button>' +
            (sections.length > 1 ? '<button type="button" class="mini-action-btn" style="color:var(--danger);" title="Remove section" onclick="orgDeleteSection(' + sIdx + ')">✕</button>' : "") +
          "</div>" +
        "</div>" +
        '<div class="org-cat-list">' + catsHtml + "</div>" +
      "</div>";
    }).join("");

    document.getElementById("organizeList").innerHTML = html;
  }

  async function commitOrgChange(msg) {
    renderAll();
    renderOrganizeModal();
    var statusEl = document.getElementById("orgSaveStatus");
    if (statusEl) statusEl.textContent = "Saving…";
    var ok = await saveLibraryToCloud(msg, true);
    if (statusEl) statusEl.textContent = ok ? "✓ Saved to Cloudflare" : "Save failed";
  }

  window.orgMergeAllDuplicateNames = async function () {
    if (!state.auth.authenticated) return;
    state.lastSnapshot = JSON.stringify(state.library);
    var mergedGroups = 0;
    var totalAdded = 0;
    (state.library.sections || []).forEach(function (sec) {
      var byName = {};
      var kept = [];
      (sec.groups || []).forEach(function (grp) {
        var key = (grp.title || "").trim().toLowerCase();
        if (byName[key]) {
          var st = mergeGroupInto(grp, byName[key]);
          totalAdded += st.added;
          mergedGroups++;
        } else {
          byName[key] = grp;
          kept.push(grp);
        }
      });
      sec.groups = kept;
    });
    if (mergedGroups === 0) return;
    await commitOrgChange("Merged " + mergedGroups + " duplicate categor" + (mergedGroups === 1 ? "y" : "ies") + " (" + totalAdded + " links combined) ✓");
  };

  window.orgMergeSectionInto = async function (fromSecIdx, toSecIdx) {
    if (fromSecIdx === toSecIdx || !state.auth.authenticated) return;
    var list = state.library.sections || [];
    var src = list[fromSecIdx];
    var dst = list[toSecIdx];
    if (!src || !dst) return;
    state.lastSnapshot = JSON.stringify(state.library);
    mergeSectionInto(src, dst, true);
    list.splice(fromSecIdx, 1);
    if (state.tab === src.id) state.tab = dst.id;
    await commitOrgChange('Merged section "' + src.label + '" into "' + dst.label + '" ✓');
  };

  window.orgMergeCategoryInto = async function (fromSecIdx, fromGrpIdx, targetPair) {
    if (!state.auth.authenticated) return;
    var parts = String(targetPair || "").split(":");
    var toSecIdx = Number(parts[0]);
    var toGrpIdx = Number(parts[1]);
    if (isNaN(toSecIdx) || isNaN(toGrpIdx)) return;
    if (fromSecIdx === toSecIdx && fromGrpIdx === toGrpIdx) return;
    var list = state.library.sections || [];
    var srcSec = list[fromSecIdx];
    var dstSec = list[toSecIdx];
    if (!srcSec || !dstSec) return;
    var srcGrp = srcSec.groups[fromGrpIdx];
    var dstGrp = dstSec.groups[toGrpIdx];
    if (!srcGrp || !dstGrp) return;
    state.lastSnapshot = JSON.stringify(state.library);
    var stats = mergeGroupInto(srcGrp, dstGrp);
    srcSec.groups.splice(fromGrpIdx, 1);
    var detail = stats.skipped ? " (" + stats.added + " added, " + stats.skipped + " dupes skipped)" : " (" + stats.added + " links)";
    await commitOrgChange('Merged "' + srcGrp.title + '" into "' + dstGrp.title + '"' + detail + " ✓");
  };

  window.orgMoveSection = async function (sIdx, delta) {
    if (!state.auth.authenticated) return;
    var list = state.library.sections || [];
    var next = sIdx + delta;
    if (next < 0 || next >= list.length) return;
    state.lastSnapshot = JSON.stringify(state.library);
    var item = list.splice(sIdx, 1)[0];
    list.splice(next, 0, item);
    await commitOrgChange('Moved section "' + item.label + '" ✓');
  };

  window.orgMoveCategory = async function (sIdx, gIdx, delta) {
    if (!state.auth.authenticated) return;
    var sec = (state.library.sections || [])[sIdx];
    if (!sec) return;
    var next = gIdx + delta;
    if (next < 0 || next >= sec.groups.length) return;
    state.lastSnapshot = JSON.stringify(state.library);
    var item = sec.groups.splice(gIdx, 1)[0];
    sec.groups.splice(next, 0, item);
    await commitOrgChange('Reordered "' + item.title + '" ✓');
  };

  window.orgMoveCategoryToSection = async function (fromSecIdx, gIdx, toSecIdx) {
    if (fromSecIdx === toSecIdx || !state.auth.authenticated) return;
    var fromSec = (state.library.sections || [])[fromSecIdx];
    var toSec = (state.library.sections || [])[toSecIdx];
    if (!fromSec || !toSec) return;
    state.lastSnapshot = JSON.stringify(state.library);
    var moved = fromSec.groups.splice(gIdx, 1)[0];
    if (!moved) return;
    toSec.groups.push(moved);
    await commitOrgChange('Moved "' + moved.title + '" to ' + toSec.label + " ✓");
  };

  window.orgDeleteSection = async function (sIdx) {
    if (!state.auth.authenticated) return;
    var list = state.library.sections || [];
    if (list.length <= 1) return;
    state.lastSnapshot = JSON.stringify(state.library);
    var removed = list.splice(sIdx, 1)[0];
    if (state.tab === removed.id) state.tab = "all";
    await commitOrgChange('Deleted section "' + removed.label + '"');
  };

  window.orgAddSection = async function (evt) {
    evt.preventDefault();
    if (!state.auth.authenticated) return;
    var labelEl = document.getElementById("orgNewSecLabel");
    var iconEl = document.getElementById("orgNewSecIcon");
    var label = labelEl.value.trim();
    var icon = iconEl.value.trim() || "📁";
    if (!label) return;
    state.lastSnapshot = JSON.stringify(state.library);
    var id = slugify(label);
    if ((state.library.sections || []).some(function (s) { return s.id === id; })) {
      id = id + "-" + Date.now().toString(36).slice(-3);
    }
    state.library.sections.push({ id: id, label: label, icon: icon, groups: [] });
    labelEl.value = "";
    iconEl.value = "📁";
    await commitOrgChange('Added section "' + label + '" ✓');
  };

  /* ---------------- QUICK LAUNCH EDITOR ---------------- */
  window.openQuickLaunchModal = function () {
    if (!state.auth.authenticated) { window.openSignInModal(); return; }
    if (!Array.isArray(state.library.quickGoogle)) state.library.quickGoogle = [];
    window.resetQuickLaunchForm();
    renderQuickLaunchModal();
    openModal("quickLaunchModal");
  };

  window.resetQuickLaunchForm = function () {
    state.editingQuickIdx = null;
    document.getElementById("qlFormHeading").textContent = "Add Quick Launch Link";
    document.getElementById("qlTitleInput").value = "";
    document.getElementById("qlUrlInput").value = "";
    document.getElementById("qlPrivateInput").checked = false;
    document.getElementById("qlSubmitBtn").textContent = "+ Add to Quick Launch";
    document.getElementById("qlCancelEditBtn").style.display = "none";
  };

  function renderQuickLaunchModal() {
    var list = state.library.quickGoogle || [];
    var container = document.getElementById("quickLaunchList");
    if (list.length === 0) {
      container.innerHTML = '<div style="font-size:0.84rem;color:var(--muted);padding:0.6rem;">No Quick Launch links yet &mdash; add one below.</div>';
      return;
    }
    container.innerHTML = list.map(function (q, idx) {
      var isPriv = !!q.private;
      return '<div class="ql-row' + (isPriv ? " is-private" : "") + '">' +
        faviconHtml(q.url, q.title) +
        '<div class="ql-row-info">' +
          '<div class="ql-row-title"><span>' + esc(q.title) + "</span>" + (isPriv ? '<span class="private-badge">🔒 Private</span>' : "") + "</div>" +
          '<div class="ql-row-url">' + esc(displayUrl(q.url)) + "</div>" +
        "</div>" +
        '<div class="org-controls">' +
          '<button type="button" class="mini-action-btn ' + (isPriv ? "is-private" : "") + '" title="' + (isPriv ? "Hidden unless signed in — click to unhide" : "Public — click to hide unless signed in") + '" onclick="qlTogglePrivate(' + idx + ')">' + (isPriv ? "🔒" : "👁") + "</button>" +
          '<button type="button" class="mini-action-btn" ' + (idx === 0 ? "disabled" : "") + ' title="Move up" onclick="qlMove(' + idx + ',-1)">↑</button>' +
          '<button type="button" class="mini-action-btn" ' + (idx === list.length - 1 ? "disabled" : "") + ' title="Move down" onclick="qlMove(' + idx + ',1)">↓</button>' +
          '<button type="button" class="mini-action-btn" title="Edit" onclick="qlEdit(' + idx + ')">✎</button>' +
          '<button type="button" class="mini-action-btn" style="color:var(--danger);" title="Remove" onclick="qlRemove(' + idx + ')">✕</button>' +
        "</div>" +
      "</div>";
    }).join("");
  }

  async function commitQuickLaunchChange(msg) {
    renderAll();
    renderQuickLaunchModal();
    var statusEl = document.getElementById("qlSaveStatus");
    if (statusEl) statusEl.textContent = "Saving…";
    var ok = await saveLibraryToCloud(msg, true);
    if (statusEl) statusEl.textContent = ok ? "✓ Saved to Cloudflare" : "Save failed";
  }

  window.qlEdit = function (idx) {
    var q = (state.library.quickGoogle || [])[idx];
    if (!q) return;
    state.editingQuickIdx = idx;
    document.getElementById("qlFormHeading").textContent = 'Editing "' + q.title + '"';
    document.getElementById("qlTitleInput").value = q.title || "";
    document.getElementById("qlUrlInput").value = q.url || "";
    document.getElementById("qlPrivateInput").checked = !!q.private;
    document.getElementById("qlSubmitBtn").textContent = "Save Link";
    document.getElementById("qlCancelEditBtn").style.display = "inline-flex";
    document.getElementById("qlTitleInput").focus();
  };

  window.submitQuickLaunchItem = async function (evt) {
    evt.preventDefault();
    if (!state.auth.authenticated) return;
    var title = document.getElementById("qlTitleInput").value.trim();
    var url = normalizeUrl(document.getElementById("qlUrlInput").value);
    var isPriv = document.getElementById("qlPrivateInput").checked;
    if (!title || !url) return;

    state.lastSnapshot = JSON.stringify(state.library);
    if (!Array.isArray(state.library.quickGoogle)) state.library.quickGoogle = [];
    var item = { title: title, url: url };
    if (isPriv) item.private = true;

    var wasEdit = state.editingQuickIdx !== null && state.library.quickGoogle[state.editingQuickIdx];
    if (wasEdit) {
      state.library.quickGoogle[state.editingQuickIdx] = item;
    } else {
      state.library.quickGoogle.push(item);
    }
    window.resetQuickLaunchForm();
    await commitQuickLaunchChange(wasEdit ? 'Updated Quick Launch "' + title + '" ✓' : 'Added "' + title + '" to Quick Launch ✓');
  };

  window.qlMove = async function (idx, delta) {
    if (!state.auth.authenticated) return;
    var list = state.library.quickGoogle || [];
    var next = idx + delta;
    if (next < 0 || next >= list.length) return;
    state.lastSnapshot = JSON.stringify(state.library);
    var item = list.splice(idx, 1)[0];
    list.splice(next, 0, item);
    if (state.editingQuickIdx === idx) state.editingQuickIdx = next;
    await commitQuickLaunchChange('Reordered Quick Launch "' + item.title + '" ✓');
  };

  window.qlTogglePrivate = async function (idx) {
    if (!state.auth.authenticated) return;
    var q = (state.library.quickGoogle || [])[idx];
    if (!q) return;
    state.lastSnapshot = JSON.stringify(state.library);
    if (q.private) delete q.private;
    else q.private = true;
    await commitQuickLaunchChange(
      q.private
        ? '🔒 Quick Launch "' + q.title + '" hidden unless signed in'
        : '👁 Quick Launch "' + q.title + '" is now public'
    );
  };

  window.qlRemove = async function (idx) {
    if (!state.auth.authenticated) return;
    var list = state.library.quickGoogle || [];
    if (!list[idx]) return;
    state.lastSnapshot = JSON.stringify(state.library);
    var removed = list.splice(idx, 1)[0];
    if (state.editingQuickIdx === idx) window.resetQuickLaunchForm();
    await commitQuickLaunchChange('Removed "' + removed.title + '" from Quick Launch');
  };

  /* ---------------- ROUTING & EVENTS ---------------- */
  function routeFromLocation() {
    var p = (window.location.pathname || "/").toLowerCase().replace(/\/+$/, "") || "/";
    if (p === "/home/gaming" || p === "/gaming") state.tab = "gaming";
    else if (p === "/home/servers" || p === "/servers") state.tab = "servers";
    else if (p === "/google") state.tab = "google";
    else if (p === "/work") state.tab = "work";
    else if (p === "/home") state.tab = "home";
    else if (p === "/terms-and-conditions" || p === "/terms") state.tab = "terms";
    else {
      var slug = p.slice(1);
      var match = (state.library.sections || []).find(function (s) { return s.id === slug; });
      state.tab = match ? match.id : "all";
    }
    renderAll();
  }

  var searchInput = document.getElementById("searchInput");
  var searchClear = document.getElementById("searchClear");
  searchInput.addEventListener("input", function () {
    state.query = searchInput.value;
    searchClear.classList.toggle("visible", state.query.length > 0);
    renderMain();
  });
  searchClear.addEventListener("click", function () {
    searchInput.value = "";
    state.query = "";
    searchClear.classList.remove("visible");
    searchInput.focus();
    renderMain();
  });

  var importFileInput = document.getElementById("importFileInput");
  importFileInput.addEventListener("change", function () {
    if (importFileInput.files && importFileInput.files[0]) {
      handleImportFile(importFileInput.files[0]);
    }
  });

  var dropZone = document.getElementById("importDropZone");
  dropZone.addEventListener("dragover", function (e) {
    e.preventDefault();
    dropZone.classList.add("dragover");
  });
  dropZone.addEventListener("dragleave", function () {
    dropZone.classList.remove("dragover");
  });
  dropZone.addEventListener("drop", function (e) {
    e.preventDefault();
    dropZone.classList.remove("dragover");
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleImportFile(e.dataTransfer.files[0]);
    }
  });

  document.addEventListener("keydown", function (e) {
    var tag = document.activeElement && document.activeElement.tagName;
    var typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
    if (e.key === "/" && !typing && state.tab !== "terms") {
      e.preventDefault();
      searchInput.focus();
    } else if (e.key === "Escape") {
      ["signInModal", "bookmarkModal", "categoryModal", "sectionModal", "organizeModal", "quickLaunchModal", "importModal", "editorsModal"].forEach(function (id) {
        document.getElementById(id).classList.remove("open");
      });
      if (document.activeElement === searchInput) {
        searchInput.value = "";
        state.query = "";
        searchClear.classList.remove("visible");
        searchInput.blur();
        renderMain();
      }
    }
  });

  window.addEventListener("popstate", routeFromLocation);

  loadLocalPrefs();
  routeFromLocation();
  initRemoteState();
})();
