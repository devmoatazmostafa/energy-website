(() => {
  const $ = id => document.getElementById(id);
  const clone = value => JSON.parse(JSON.stringify(value));
  const empty = () => ({ version: 1, pages: { index: {}, login: {} }, navigation: null, sections: [] });
  const draftKey = "energy-cms-draft";
  let published = empty(), draft = empty(), defaults = {}, defaultNav = [], backend = false;
  let activeTab = "nav", dragIndex = -1;
  function status(message) { $("status").textContent = message; }
  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function saveDraft() {
    try { localStorage.setItem(draftKey, JSON.stringify(draft)); status("تم حفظ المسودة في المتصفح."); }
    catch { status("تعذر حفظ المسودة في المتصفح. صدّر JSON للاحتفاظ بها."); }
  }
  function valid(data) {
    return data && data.version === 1 && data.pages && typeof data.pages === "object" &&
      (data.navigation === null || Array.isArray(data.navigation)) &&
      (data.sections === undefined || Array.isArray(data.sections));
  }
  function normalize(data) {
    const result = clone(data);
    result.pages.index ||= {};
    result.pages.login ||= {};
    result.sections ||= [];
    if (!result.navigation) result.navigation = clone(defaultNav);
    return result;
  }
  function field(label, value, onChange, multiline = false) {
    const wrap = element("label", label);
    const input = element(multiline ? "textarea" : "input");
    input.value = value || "";
    input.addEventListener("input", () => { onChange(input.value); saveDraft(); });
    wrap.appendChild(input);
    return wrap;
  }
  function button(label, fn, className = "mini") {
    const b = element("button", label, className);
    b.type = "button";
    b.addEventListener("click", fn);
    return b;
  }
  function switchTab(tab) {
    activeTab = tab;
    document.querySelectorAll(".tab").forEach(el => el.hidden = el.id !== tab);
    document.querySelectorAll("[data-tab]").forEach(el => el.setAttribute("aria-selected", String(el.dataset.tab === tab)));
    if (tab === "view") refreshPreview();
  }
  document.querySelectorAll("[data-tab]").forEach(b => b.addEventListener("click", () => switchTab(b.dataset.tab)));
  function moveNav(from, to) {
    if (from < 0 || to < 0 || from >= draft.navigation.length || to >= draft.navigation.length || from === to) return;
    const [item] = draft.navigation.splice(from, 1);
    draft.navigation.splice(to, 0, item);
    saveDraft(); renderNav();
  }
  function renderNav() {
    const list = $("navList"); list.replaceChildren();
    draft.navigation.forEach((item, index) => {
      const row = element("div", undefined, "card nav-item");
      const handle = element("span", "⠿", "handle");
      handle.title = "اسحب لترتيب الرابط"; handle.draggable = true;
      handle.addEventListener("dragstart", event => {
        dragIndex = index; row.classList.add("dragging");
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", String(index));
      });
      handle.addEventListener("dragend", () => {
        dragIndex = -1; row.classList.remove("dragging");
        list.querySelectorAll(".over").forEach(el => el.classList.remove("over"));
      });
      row.addEventListener("dragover", event => { if (dragIndex >= 0) { event.preventDefault(); row.classList.add("over"); } });
      row.addEventListener("dragleave", () => row.classList.remove("over"));
      row.addEventListener("drop", event => { event.preventDefault(); row.classList.remove("over"); moveNav(dragIndex, index); dragIndex = -1; });
      const fields = element("div", undefined, "stack");
      fields.append(
        field("الاسم بالعربية", item.ar, v => item.ar = v),
        field("الاسم بالإنجليزية", item.en, v => item.en = v),
        field("الرابط", item.href, v => item.href = v)
      );
      const actions = element("div", undefined, "move stack");
      actions.append(
        button("↑", () => moveNav(index, index - 1)),
        button("↓", () => moveNav(index, index + 1)),
        button("حذف", () => { draft.navigation.splice(index, 1); saveDraft(); renderNav(); })
      );
      row.append(handle, fields, actions); list.appendChild(row);
    });
  }
  $("addNav").addEventListener("click", () => {
    draft.navigation.push({ ar: "رابط جديد", en: "New link", href: "#home" });
    saveDraft(); renderNav();
  });
  function patch(page, id, key, value) {
    draft.pages[page][id] ||= {};
    draft.pages[page][id][key] = value;
  }
  function renderFields() {
    const page = $("pageSelect").value, query = $("search").value.trim().toLowerCase();
    const list = $("fields"); list.replaceChildren();
    const groups = {};
    (defaults[page] || []).forEach(item => {
      const current = { ...item, ...(draft.pages[page][item.id] || {}) };
      if (query && ![current.ar, current.en, current.href, current.group].join(" ").toLowerCase().includes(query)) return;
      (groups[item.group] ||= []).push({ item, current });
    });
    Object.entries(groups).forEach(([group, entries]) => {
      const title = element("h2", ({ home:"الرئيسية", about:"عن الفريق", projects:"باقاتنا", contact:"التواصل", login:"تسجيل الدخول", header:"العنوان" })[group] || group);
      list.appendChild(title);
      entries.forEach(({ item, current }) => {
        const detail = element("details");
        const name = item.type === "image" ? "صورة" : (current.ar || current.en || item.id);
        detail.appendChild(element("summary", name.length > 80 ? name.slice(0, 80) + "…" : name));
        const fields = element("div", undefined, "stack");
        if (item.type === "image") {
          const img = element("img", undefined, "image-preview"); img.src = current.src; img.alt = current.alt || "";
          const upload = element("input"); upload.type = "file"; upload.accept = "image/*";
          const uploadLabel = element("label", "اختيار صورة"); uploadLabel.appendChild(upload);
          upload.addEventListener("change", () => {
            const file = upload.files[0]; if (!file) return;
            if (file.size > 2 * 1024 * 1024) { status("اختر صورة لا تتجاوز 2 MB."); return; }
            const reader = new FileReader();
            reader.onload = () => { patch(page, item.id, "src", reader.result); img.src = reader.result; saveDraft(); };
            reader.readAsDataURL(file);
          });
          fields.append(img, uploadLabel);
          fields.append(field("رابط الصورة (اختياري)", current.src.startsWith("data:") ? "" : current.src, v => { patch(page, item.id, "src", v); img.src = v; }));
          fields.append(field("النص البديل", current.alt, v => patch(page, item.id, "alt", v)));
        } else if (item.bilingual) {
          fields.append(
            field("العربية", current.ar, v => patch(page, item.id, "ar", v), true),
            field("English", current.en, v => patch(page, item.id, "en", v), true)
          );
        } else {
          fields.append(field("النص", current.ar, v => { patch(page, item.id, "ar", v); patch(page, item.id, "en", v); }, true));
        }
        if (item.type === "link") fields.append(field("الرابط", current.href, v => patch(page, item.id, "href", v)));
        detail.appendChild(fields); list.appendChild(detail);
      });
    });
  }
  $("pageSelect").addEventListener("change", renderFields);
  $("search").addEventListener("input", renderFields);
  function renderSections() {
    const list = $("sectionList"); list.replaceChildren();
    draft.sections.forEach((section, index) => {
      const card = element("div", undefined, "card stack");
      card.append(
        element("h3", "قسم " + (index + 1)),
        field("معرّف الرابط", section.id, v => section.id = v),
        field("العنوان بالعربية", section.titleAr, v => section.titleAr = v),
        field("Title", section.titleEn, v => section.titleEn = v),
        field("النص بالعربية", section.bodyAr, v => section.bodyAr = v, true),
        field("Body", section.bodyEn, v => section.bodyEn = v, true),
        button("حذف القسم", () => { draft.sections.splice(index, 1); saveDraft(); renderSections(); })
      );
      list.appendChild(card);
    });
  }
  $("addSection").addEventListener("click", () => {
    draft.sections.push({ id: "custom-" + Date.now(), titleAr: "عنوان جديد", titleEn: "New section", bodyAr: "", bodyEn: "" });
    saveDraft(); renderSections();
  });
  function refreshPreview() {
    saveDraft();
    $("frame").src = $("previewPage").value + "?preview=1&t=" + Date.now();
  }
  $("preview").addEventListener("click", () => switchTab("view"));
  $("refresh").addEventListener("click", refreshPreview);
  $("previewPage").addEventListener("change", refreshPreview);
  $("export").addEventListener("click", () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(draft, null, 2)], { type: "application/json" }));
    const a = element("a"); a.href = url; a.download = "content.json"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  $("import").addEventListener("change", async event => {
    try {
      const file = event.target.files[0]; if (!file) return;
      const data = JSON.parse(await file.text()); if (!valid(data)) throw new Error();
      draft = normalize(data); saveDraft(); renderAll();
    } catch { status("ملف JSON غير صالح."); }
    event.target.value = "";
  });
  function renderAll() { renderNav(); renderFields(); renderSections(); }
  $("reset").addEventListener("click", () => {
    if (!confirm("استعادة المحتوى المنشور وحذف المسودة الحالية؟")) return;
    draft = normalize(published); saveDraft(); renderAll();
  });
  $("publish").addEventListener("click", async () => {
    if (!backend || !confirm("نشر التعديلات على الموقع؟")) return;
    try {
      const { error } = await window.db.from("site_data").upsert({ key: "site", value: draft });
      if (error) throw error;
      published = clone(draft); saveDraft(); status("تم نشر المحتوى على الخادم.");
    } catch { status("تعذر النشر. بقيت المسودة محفوظة محليًا."); }
  });
  function applyTheme(light) { document.body.classList.toggle("light", light); }
  try { applyTheme(localStorage.getItem("energy-theme") === "light"); } catch {}
  $("theme").addEventListener("click", () => {
    const light = !document.body.classList.contains("light"); applyTheme(light);
    try { localStorage.setItem("energy-theme", light ? "light" : "dark"); } catch {}
  });
  async function init() {
    $("publish").disabled = true;
    try {
      const pages = await Promise.all(["index.html", "login.html"].map(async path => {
        const response = await fetch(path, { cache: "no-store" });
        if (!response.ok) throw new Error();
        return new DOMParser().parseFromString(await response.text(), "text/html");
      }));
      defaults.index = SiteContent.describe(pages[0], "index");
      defaults.login = SiteContent.describe(pages[1], "login");
      defaultNav = SiteContent.readNav(pages[0]);
      const result = await SiteContent.loadPublished();
      backend = result.backend;
      published = valid(result.data) ? result.data : empty();
      draft = normalize(published);
      try {
        const saved = JSON.parse(localStorage.getItem(draftKey) || "null");
        if (valid(saved)) draft = normalize(saved);
      } catch {}
      $("connection").textContent = backend ? "متصل بقاعدة البيانات. اضغط نشر ليظهر التعديل للزوار." : "تعذر الاتصال بقاعدة البيانات. المسودة محفوظة على جهازك.";
      $("publish").disabled = !backend;
      renderAll();
    } catch {
      $("connection").textContent = "تعذر تحميل الصفحات. افتح اللوحة من خادم محلي أو استضافة الموقع.";
    }
  }
  init();
})();
