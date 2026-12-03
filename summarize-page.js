(() => {
  const form = document.getElementById("summary-form");
  const input = document.getElementById("news-text");
  const count = document.getElementById("max-sentences");
  const button = document.getElementById("summary-button");
  const result = document.getElementById("summary-result");
  const API_URL = "https://akhbar-alyoum-summary.claudeproduction020.workers.dev/api/summarize";

  if (!form || !input || !count || !button || !result) return;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const newsText = input.value.trim();
    if (!newsText) {
      result.textContent = "يرجى إدخال نص الخبر أولاً.";
      input.focus();
      return;
    }

    button.disabled = true;
    button.textContent = "جارٍ التلخيص...";
    result.textContent = "يتم الاتصال بخدمة التلخيص، يرجى الانتظار...";

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: newsText,
          maxSentences: Number(count.value)
        })
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || data.error || ("HTTP " + response.status));
      }
      if (typeof data.summary !== "string" || !data.summary.trim()) {
        throw new Error("لم تُرجع الخدمة ملخصاً صالحاً.");
      }
      result.textContent = data.summary.trim();
    } catch (error) {
      result.textContent = "تعذر تلخيص الخبر: " + (error.message || "تحقق من إعداد خدمة التلخيص.");
    } finally {
      button.disabled = false;
      button.textContent = "لخّص الخبر";
    }
  });
})();