(() => {
  const selector = "[data-ar][data-en], .view h1, .view h2, .view h3, .view h4, .view p, .view small, .view strong, .view img, .view a, .brand";
  function plain(html) {
    const el = document.createElement("div");
    el.innerHTML = html || "";
    return el.textContent || "";
  }
  function escapeText(text) {
    const el = document.createElement("div");
    el.textContent = String(text);
    return el.innerHTML;
  }
  function elements(doc) {
    return Array.from(doc.querySelectorAll(selector)).filter(el =>
      !el.closest(".bottom-nav") && !el.closest("#msg, #welcome") &&
      (el.matches("img, a, .brand") || el.textContent.trim())
    );
  }
  function describe(doc, page) {
    return elements(doc).map((el, index) => {
      const bilingual = el.hasAttribute("data-ar") && el.hasAttribute("data-en");
      const type = el.tagName === "IMG" ? "image" : el.tagName === "A" ? "link" : "text";
      const text = el.textContent.trim();
      return {
        id: "e" + index, type, bilingual,
        group: el.closest("section")?.id || (page === "login" ? "login" : "header"),
        ar: bilingual ? plain(el.dataset.ar) : text,
        en: bilingual ? plain(el.dataset.en) : text,
        href: el.getAttribute("href") || "",
        src: el.getAttribute("src") || "",
        alt: el.getAttribute("alt") || ""
      };
    });
  }
  function readNav(doc) {
    return Array.from(doc.querySelectorAll(".bottom-nav > [data-ar]")).map(el => ({
      ar: plain(el.dataset.ar), en: plain(el.dataset.en),
      href: el.dataset.page ? "#" + el.dataset.page : el.getAttribute("href") || ""
    }));
  }
  function setText(el, value) {
    if (el.querySelector("svg")) {
      Array.from(el.childNodes).filter(n => n.nodeType === 3).forEach(n => n.remove());
      el.appendChild(document.createTextNode(" " + value));
    } else {
      el.textContent = value;
    }
  }
  function apply(doc, page, data) {
    if (!data || data.version !== 1) return;
    const changes = data.pages?.[page] || {};
    const language = doc.documentElement.lang === "en" ? "en" : "ar";
    elements(doc).forEach((el, index) => {
      const item = changes["e" + index];
      if (!item) return;
      if (typeof item.ar === "string" || typeof item.en === "string") {
        if (el.hasAttribute("data-ar")) {
          if (typeof item.ar === "string") el.dataset.ar = escapeText(item.ar);
          if (typeof item.en === "string") el.dataset.en = escapeText(item.en);
          el.innerHTML = el.dataset[language];
        } else {
          setText(el, item[language] ?? item.ar ?? item.en);
        }
      }
      for (const attr of ["href", "src", "alt"]) {
        if (typeof item[attr] === "string" && el.hasAttribute(attr)) el.setAttribute(attr, item[attr]);
      }
    });
    const panel = doc.querySelector(".view")?.parentElement;
    if (page === "index" && panel) (data.sections || []).forEach(section => {
      if (!section.id || doc.getElementById(section.id)) return;
      const block = doc.createElement("section");
      block.className = "view";
      block.id = section.id;
      for (const [tag, ar, en] of [["h2", section.titleAr, section.titleEn], ["p", section.bodyAr, section.bodyEn]]) {
        const el = doc.createElement(tag);
        el.dataset.ar = escapeText(ar || "");
        el.dataset.en = escapeText(en || "");
        el.innerHTML = el.dataset[language];
        block.appendChild(el);
      }
      panel.appendChild(block);
    });
    const nav = doc.querySelector(".bottom-nav");
    if (nav && Array.isArray(data.navigation)) {
      const old = Array.from(nav.children);
      const used = [];
      data.navigation.forEach(item => {
        const href = item.href || "#home";
        const id = href.startsWith("#") ? href.slice(1) : "";
        let el = old.find(n => id ? n.dataset.page === id || n.getAttribute("href") === "index.html" + href || (id === "home" && n.getAttribute("href") === "index.html") : n.getAttribute("href") === href);
        if (!el) {
          el = doc.createElement(id && page === "index" ? "button" : "a");
          if (id && page === "index") {
            el.dataset.page = id;
            el.addEventListener("click", () => showPage(id));
          } else {
            el.setAttribute("href", id ? "index.html" + href : href);
          }
        }
        el.dataset.ar = escapeText(item.ar || "");
        el.dataset.en = escapeText(item.en || "");
        el.innerHTML = el.dataset[language];
        nav.appendChild(el);
        used.push(el);
      });
      old.filter(n => !used.includes(n)).forEach(n => n.remove());
    }
  }
  async function loadPublished() {
    let backend = false;
    try {
      const response = await fetch("https://olekddmtfulmnfyeqexn.supabase.co/rest/v1/site_data?key=eq.site&select=value", {
        headers: { apikey: "sb_publishable_3-BjCJhVafUVnlzB-_q9Rw_oOnBfseP" }, cache: "no-store"
      });
      if (response.ok) {
        backend = true;
        const rows = await response.json();
        if (rows[0]?.value?.version === 1) return { data: rows[0].value, backend };
      }
    } catch {}
    const response = await fetch("content.json", { cache: "no-store" });
    if (!response.ok) throw new Error("Content unavailable");
    return { data: await response.json(), backend };
  }
  window.SiteContent = { describe, readNav, apply, loadPublished };
  const script = document.currentScript;
  if (script?.dataset.siteContent) {
    const page = script.dataset.siteContent;
    const preview = new URLSearchParams(location.search).get("preview") === "1";
    async function load() {
      let data;
      if (preview) {
        try { data = JSON.parse(localStorage.getItem("energy-cms-draft") || "null"); } catch {}
      }
      if (!data) {
        data = (await loadPublished()).data;
      }
      apply(document, page, data);
    }
    load().catch(() => {});
  }
})();
