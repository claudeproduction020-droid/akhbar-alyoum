(() => {
  const form = document.getElementById("summary-form");
  const input = document.getElementById("news-text");
  const count = document.getElementById("max-sentences");
  const button = document.getElementById("summary-button");
  const result = document.getElementById("summary-result");
  const API_URL = "https://akhbar-alyoum-summary.claudeproduction020.workers.dev/";

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const newsText = input.value.trim();
    if (!newsText) {
      result.textContent = "يرجى إدخال نص الخبر أولاً.";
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

      const raw = await response.text();
      let data = {};
      try { data = raw ? JSON.parse(raw) : {}; } catch (_) {}

      if (!response.ok) {
        const reason = data.message || data.details || data.error || raw || ("HTTP " + response.status);
        throw new Error("خطأ " + response.status + ": " + reason);
      }
      if (!data.summary) throw new Error("لم تُرجع الخدمة ملخصاً صالحاً.");
      result.textContent = data.summary;
    } catch (error) {
      result.textContent = "تعذر تلخيص الخبر. " + (error.message || "تحقق من اتصال الخدمة.");
    } finally {
      button.disabled = false;
      button.textContent = "لخّص الخبر";
    }
  });
})();