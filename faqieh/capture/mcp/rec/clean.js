// Installed on every recorded page: hides the owner's name, email, history and promos (owner rule: none may appear).
(() => {
  // Re-running replaces an older cleaner (its observer is disconnected), so rule changes apply without a reload.
  window.__fqCleanObs?.disconnect();
  // The account's names and emails, as regex sources, come from rec/private-names.json (git-ignored; see
  // private-names.example.json), which apps.py sets as window.__fqPrivate before this runs.
  const NAMES = (window.__fqPrivate || []).map((s) => new RegExp(s, "gi"));
  const ANY = NAMES.length ? new RegExp(NAMES.map((re) => re.source).join("|"), "i") : null;
  const host = location.hostname;
  // Every pass first undoes what the last pass hid, then re-applies the rules: apps reuse DOM nodes (a hidden banner's
  // node can become the permission card), so a stale inline style must never outlive the content it was meant for.
  const PROPS = ["opacity", "visibility", "pointer-events", "display"];
  window.__fqHidden?.forEach((el) => PROPS.forEach((p) => el.style.removeProperty(p)));
  const hidden = (window.__fqHidden = new Set());
  // opacity, not only visibility: a child with its own visibility:visible would still paint.
  const hide = (el) => { if (el && el.style) { hidden.add(el); el.style.setProperty("opacity", "0", "important"); el.style.setProperty("visibility", "hidden", "important"); el.style.setProperty("pointer-events", "none", "important"); } };
  const gone = (el) => { if (el && el.style) { hidden.add(el); el.style.setProperty("display", "none", "important"); } };
  // Deepest elements whose text matches (never a container that merely starts with the same words).
  // Icon fonts put private-use glyphs in the text, so they are dropped before matching.
  // textContent, not innerText: innerText is empty once an element is hidden, which would let re-renders slip through.
  const txt = (e) => (e.textContent || "").replace(/[\uE000-\uF8FF]/g, "").replace(/\s+/g, " ").trim();
  const byText = (sel, re) => [...document.querySelectorAll(sel)].filter((e) => re.test(txt(e)) && ![...e.children].some((k) => re.test(txt(k))));
  const COMPOSER = '[contenteditable="true"], textarea';
  // Climb from el while the parent still holds no composer: the whole block, never the message box with it.
  // Climb only while the parent adds little text of its own: the banner itself, never the card it sits in.
  const tight = (el, extra = 60) => { while (el.parentElement && el.parentElement !== document.body && txt(el.parentElement).length <= txt(el).length + extra) el = el.parentElement; return el; };
  const block = (el) => { while (el && el.parentElement && el.parentElement !== document.body && !el.parentElement.querySelector(COMPOSER)) el = el.parentElement; return el; };
  const scrubText = () => {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      let t = n.nodeValue;
      if (!ANY || !ANY.test(t)) continue;
      for (const re of NAMES) t = t.replace(re, "");
      t = t.replace(/,\s*$/, "").replace(/\s+$/, "");
      if (t !== n.nodeValue) n.nodeValue = t;
    }
  };
  const rules = {
    "claude.ai": () => {
      for (const h of byText("h3,h2,button,span", /^(Recents|Pinned)$/)) hide(h.closest("section"));
      for (const b of document.querySelectorAll('[data-testid="user-menu-button"]')) hide(b.closest("footer") || b);
      // The heading row and the card grid are siblings below the composer: hide the row and everything after it.
      for (const h of byText("h2,h3,div,span,p,button,a", /^Recent artifacts$/)) hide(h.closest("section") || block(h));
      for (const p of byText("div,p,span", /^Auto mode is now the default/)) gone(tight(p, 40));
    },
    "chatgpt.com": () => {
      // Every sidebar section is history or projects (headings differ by UI language, so all of them go).
      for (const sec of document.querySelectorAll("nav section, aside section")) hide(sec);
      // The owner's custom GPT row, and the account row (initials avatar + plan + usage button).
      for (const li of document.querySelectorAll('nav [role="listitem"]')) if (/^MilkBoy/.test(txt(li))) gone(li);
      // The Faqieh chip's logo (a connectors:// URL) fails to load and would show a broken-image glyph.
      for (const img of document.querySelectorAll('img')) if (img.complete && img.naturalWidth === 0 && img.getAttribute("src")) gone(img);
      // Home suggestions are built from the owner's GitHub work.
      for (const sec of document.querySelectorAll('[class*="group/home-suggestions"], [data-home-below-composer]')) hide(sec);
      // The account row sits outside <nav>; found by its avatar image (same in every UI language).
      // Climb to the whole row (the widest ancestor still one row tall), whether or not it is a button.
      for (const img of document.querySelectorAll('img[src*="/avatars/"]')) {
        if (img.getBoundingClientRect().height === 0) continue;
        let el = img;
        const tall = (e) => { const r = e.getBoundingClientRect(); return r.height === 0 || r.height > 64 || r.width > 400; };
        while (el.parentElement && el.parentElement !== document.body && !tall(el.parentElement)) el = el.parentElement;
        hide(el);
      }
    },
    "gemini.google.com": () => {
      // Account row (avatar, name, plan) at the foot of the sidebar.
      for (const f of document.querySelectorAll("sidenav-mavatar-footer")) hide(f);
      // Chat history: every chat link in the sidebar, and the history header (All + filter).
      for (const a of document.querySelectorAll('side-navigation-content a[href*="/app/"]')) hide(a.closest('[role="listitem"], li') || a);
      for (const h of byText("side-navigation-content span, side-navigation-content div, side-navigation-content button", /^(All|الكل)$/)) hide(tight(h, 4).parentElement);
      // Account chips (avatar + email) in dialogs such as the MCP consent screen.
      for (const img of document.querySelectorAll('mat-dialog-container img, [role="dialog"] img')) if (/googleusercontent|\/a\//.test(img.src)) hide(tight(img, 2).parentElement);
      // Promo cards with a dismiss pair ("Not now" / "ليس الآن").
      for (const b of byText("button", /^(Not now|ليس الآن)$/)) { let c = b; for (let i = 0; i < 6 && c.parentElement && c.getBoundingClientRect().height < 120; i++) c = c.parentElement; hide(c); }
    },
  };
  const run = () => {
    try {
      hidden.forEach((el) => PROPS.forEach((p) => el.style.removeProperty(p)));
      hidden.clear();
      (rules[host] || (() => {}))();
      scrubText();
    } catch (e) { console.warn("fq clean", e); }
  };
  run();
  // An image failing to load is not a DOM mutation, so its error event triggers a pass too.
  if (!window.__fqImgErr) { window.__fqImgErr = true; document.addEventListener("error", (e) => { if (e.target && e.target.tagName === "IMG") window.__fqRun && window.__fqRun(); }, true); }
  window.__fqRun = run;
  window.__fqCleanObs = new MutationObserver(run);
  window.__fqCleanObs.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
})();
