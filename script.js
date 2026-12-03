// التاريخ والسنة وإضافة رابط أداة التلخيص
(() => {
  const now = new Date();
  const today = document.getElementById("today");
  const year = document.getElementById("year");

  if (today) {
    today.textContent = now.toLocaleDateString("ar-DZ", {
      weekday: "long", year: "numeric", month: "long", day: "numeric"
    });
  }
  if (year) year.textContent = now.getFullYear();

  const nav = document.querySelector(".nav-inner");
  if (nav && !nav.querySelector('[href="summarize.html"]')) {
    const link = document.createElement("a");
    link.href = "summarize.html";
    link.textContent = "تلخيص الأخبار بالذكاء الاصطناعي";
    nav.appendChild(link);
  }
})();