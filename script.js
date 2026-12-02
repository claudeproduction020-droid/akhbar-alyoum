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

(function () {
  const box = document.createElement("div");
  box.style.cssText =
    "max-width:720px;margin:24px auto;padding:16px;border:1px solid #d1d5db;border-radius:12px;background:#f9fafb;font-family:inherit;direction:rtl;text-align:right;";

  box.innerHTML = `
    <h3 style="margin:0 0 10px;font-size:18px;">ملخص الخبر بالذكاء الاصطناعي</h3>
    <textarea id="ai-news-input" rows="5" placeholder="الصق نص الخبر هنا لتلخيصه..." style="width:100%;padding:10px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;font-family:inherit;"></textarea>
    <button id="ai-summarize-btn" type="button" style="margin-top:10px;padding:10px 18px;border:none;border-radius:8px;background:#15803d;color:#fff;font-size:15px;cursor:pointer;">تلخيص الخبر</button>
    <div id="ai-summary-result" style="margin-top:14px;white-space:pre-line;line-height:1.7;color:#111827;"></div>
  `;

  document.body.appendChild(box);

  const btn = document.getElementById("ai-summarize-btn");
  const input = document.getElementById("ai-news-input");
  const result = document.getElementById("ai-summary-result");

  btn.addEventListener("click", async function () {
    const text = input.value.trim();
    if (!text) {
      result.textContent = "يرجى إدخال نص الخبر أولاً.";
      return;
    }

    btn.disabled = true;
    btn.textContent = "جاري التلخيص...";
    result.textContent = "";

    try {
    const res = await fetch("https://akhbar-alyoum-summary.claudeproduction020.workers.dev", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, maxSentences: 3 }),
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
        result.textContent = `حدث خطأ أثناء التلخيص (${res.status}): ${reason}`;
        return;
      }

      result.textContent = data.summary || "لم يتم إرجاع ملخص.";
    } catch (e) {
      result.textContent = `تعذر الاتصال بخدمة التلخيص: ${e?.message || "خطأ في الشبكة"}`;
    } finally {
      btn.disabled = false;
      btn.textContent = "تلخيص الخبر";
    }
  });
})();
