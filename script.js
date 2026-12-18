/* ENERGY TEAM — ملف JavaScript الرئيسي
   مسؤول عن التنقل بين الصفحات، تغيير اللغة، وتحميل اللوجو. */

// اختصار للوصول إلى عنصر عن طريق الـ ID.
const getElement = (id) => document.getElementById(id);

// اللغة الافتراضية للموقع هي العربية.
let currentLanguage = "ar";

/**
 * تعرض القسم الذي اختاره المستخدم وتخفي باقي الأقسام.
 * @param {string} page اسم القسم المطلوب.
 */
function showPage(page) {
  // إظهار القسم المطلوب فقط.
  document.querySelectorAll(".view").forEach((section) => {
    section.classList.toggle("active", section.id === page);
  });

  // تحديث شكل زر التنقل النشط.
  document.querySelectorAll(".nav button").forEach((button) => {
    button.classList.toggle("active", button.dataset.page === page);
  });

  // إعادة المحتوى إلى بدايته عند فتح قسم جديد.
  const panel = document.querySelector(".panel");
  if (panel) panel.scrollTop = 0;
}

/**
 * تغيّر لغة الموقع واتجاه الكتابة.
 * @param {"ar" | "en"} language اللغة الجديدة.
 */
function setLanguage(language) {
  currentLanguage = language;
  document.documentElement.lang = language;
  document.documentElement.dir = language === "ar" ? "rtl" : "ltr";

  // اختيار النص العربي أو الإنجليزي لكل عنصر مجهز للترجمة.
  document.querySelectorAll("[data-ar][data-en]").forEach((element) => {
    element.innerHTML = element.dataset[language];
  });

  // تغيير النص الظاهر على زر تبديل اللغة.
  const languageButton = getElement("langBtn");
  if (languageButton) {
    languageButton.textContent = language === "ar" ? "EN" : "عربي";
  }
}

// ربط أزرار شريط التنقل بالأقسام المقابلة لها.
document.querySelectorAll(".nav button[data-page]").forEach((button) => {
  button.addEventListener("click", () => showPage(button.dataset.page));
});

// ربط أزرار الانتقال السريع، مثل زر "اكتشف خدماتنا".
document.querySelectorAll("[data-go]").forEach((button) => {
  button.addEventListener("click", () => showPage(button.dataset.go));
});

// تبديل اللغة عند الضغط على زر اللغة.
const languageButton = getElement("langBtn");
if (languageButton) {
  languageButton.addEventListener("click", () => {
    setLanguage(currentLanguage === "ar" ? "en" : "ar");
  });
}

// تحميل اللوجو من مجلد assets، وإظهار نص بديل إذا تعذر تحميل الصورة.
const mainLogo = getElement("logo");
const logoFallback = getElement("fallback");

if (mainLogo) {
  mainLogo.src = "assets/energy-logo.png";

  mainLogo.addEventListener("error", () => {
    mainLogo.hidden = true;
    if (logoFallback) logoFallback.hidden = false;
  });

  mainLogo.addEventListener("load", () => {
    mainLogo.hidden = false;
    if (logoFallback) logoFallback.hidden = true;
  });
}

