// ========================================
// التاريخ والسنة
// ========================================

const now = new Date();

const todayEl = document.getElementById("today");
const yearEl = document.getElementById("year");

if (todayEl) {
  todayEl.textContent = now.toLocaleDateString("ar-DZ", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

if (yearEl) {
  yearEl.textContent = now.getFullYear();
}


// ========================================
// صندوق تلخيص الأخبار بالذكاء الاصطناعي
// ========================================

(function () {
  // منع إنشاء الصندوق أكثر من مرة
  if (document.getElementById("ai-summary-box")) return;

  const box = document.createElement("div");
  box.id = "ai-summary-box";

  box.style.cssText = `
    max-width: 720px;
    margin: 24px auto;
    padding: 18px;
    border: 1px solid #d1d5db;
    border-radius: 14px;
    background: #f9fafb;
    font-family: inherit;
    direction: rtl;
    text-align: right;
    box-sizing: border-box;
  `;

  box.innerHTML = `
    <h3 style="
      margin: 0 0 12px;
      font-size: 20px;
      color: #166534;
    ">
      ملخص الخبر بالذكاء الاصطناعي
    </h3>

    <p style="
      margin: 0 0 12px;
      color: #4b5563;
      font-size: 14px;
    ">
      الصق نص الخبر واضغط على زر التلخيص للحصول على ملخص مختصر.
    </p>

    <textarea
      id="ai-news-input"
      rows="6"
      maxlength="20000"
      placeholder="الصق نص الخبر هنا..."
      style="
        width: 100%;
        padding: 12px;
        border: 1px solid #cbd5e1;
        border-radius: 9px;
        box-sizing: border-box;
        font-family: inherit;
        font-size: 15px;
        resize: vertical;
        direction: rtl;
      "
    ></textarea>

    <button
      id="ai-summarize-btn"
      type="button"
      style="
        margin-top: 12px;
        padding: 12px 22px;
        border: none;
        border-radius: 9px;
        background: #15803d;
        color: white;
        font-family: inherit;
        font-size: 15px;
        font-weight: bold;
        cursor: pointer;
      "
    >
      تلخيص الخبر
    </button>

    <div
      id="ai-summary-result"
      role="status"
      aria-live="polite"
      style="
        display: none;
        margin-top: 16px;
        padding: 14px;
        border-radius: 9px;
        background: white;
        border: 1px solid #e5e7eb;
        white-space: pre-line;
        line-height: 1.9;
        color: #111827;
        overflow-wrap: anywhere;
      "
    ></div>
  `;

  document.body.appendChild(box);

  const btn = document.getElementById("ai-summarize-btn");
  const input = document.getElementById("ai-news-input");
  const result = document.getElementById("ai-summary-result");

  btn.addEventListener("click", async function () {
    const newsText = input.value.trim();

    if (!newsText) {
      result.style.display = "block";
      result.textContent = "يرجى إدخال نص الخبر أولاً.";
      input.focus();
      return;
    }

    if (newsText.length < 30) {
      result.style.display = "block";
      result.textContent = "النص قصير جداً. يرجى إدخال نص خبر أطول.";
      return;
    }

    if (newsText.length > 20000) {
      result.style.display = "block";
      result.textContent = "النص طويل جداً. الحد الأقصى هو 20000 حرف.";
      return;
    }

    btn.disabled = true;
    btn.style.opacity = "0.6";
    btn.style.cursor = "wait";
    btn.textContent = "جاري التلخيص...";

    result.style.display = "block";
    result.textContent = "يرجى الانتظار، يتم إعداد الملخص الآن...";

    try {
      const res = await fetch("/.netlify/functions/summarize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: newsText,
          maxSentences: 3,
        }),
      });

      const rawBody = await res.text();

      let data = {};

      try {
        data = rawBody ? JSON.parse(rawBody) : {};
      } catch (_) {
        data = {};
      }

      if (!res.ok) {
        const reason =
          data.details ||
          data.error ||
          data.message ||
          rawBody ||
          `HTTP ${res.status}`;

        result.textContent =
          `حدث خطأ أثناء التلخيص (${res.status}): ${reason}`;

        return;
      }

      if (!data.summary) {
        result.textContent = "لم يتم إرجاع ملخص من خدمة الذكاء الاصطناعي.";
        return;
      }

      result.textContent = data.summary;

    } catch (error) {
      result.textContent =
        "تعذر الاتصال بخدمة التلخيص. تحقق من اتصال الإنترنت وحاول مرة أخرى.";
      
      console.error("AI Summary Error:", error);

    } finally {
      btn.disabled = false;
      btn.style.opacity = "1";
      btn.style.cursor = "pointer";
      btn.textContent = "تلخيص الخبر";
    }
  });

})();