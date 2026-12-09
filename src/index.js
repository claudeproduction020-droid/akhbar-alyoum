const BASE_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff"
};

const ALLOWED_ORIGINS = new Set([
  "https://akhbar-alyoum.netlify.app",
  "https://akhbar-alyoum.claudeproduction020.workers.dev",
  "https://akhbar-alyoum-summary.claudeproduction020.workers.dev"
]);

function responseHeaders(request) {
  const headers = new Headers(BASE_HEADERS);
  const origin = request.headers.get("Origin");
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Vary", "Origin");
  }
  headers.set("Access-Control-Allow-Methods", "POST, OPTIONS, GET");
  headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
  return headers;
}

function json(request, data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: responseHeaders(request) });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/summarize") {
      if (request.method === "OPTIONS") {
        return new Response(null, { status: 204, headers: responseHeaders(request) });
      }
      if (request.method !== "POST") {
        return json(request, { error: "هذه الخدمة تقبل طلبات POST فقط." }, 405);
      }

      try {
        const body = await request.json();
        const text = typeof body?.text === "string" ? body.text.trim() : "";
        const requestedCount = Number(body?.maxSentences ?? 3);
        const maxSentences = [2, 3, 5].includes(requestedCount) ? requestedCount : 3;

        if (!text) return json(request, { error: "يرجى إدخال نص الخبر أولاً." }, 400);
        if (text.length > 30000) {
          return json(request, { error: "النص طويل جداً. الحد الأقصى 30000 حرف." }, 413);
        }

        const apiKey = env?.GEMINI_API_KEY_TECH_ARABIA_2026;
        if (!apiKey) {
          return json(request, {
            error: "مفتاح Gemini غير مضبوط في Cloudflare.",
            message: "تأكد من وجود Secret باسم GEMINI_API_KEY_TECH_ARABIA_2026 في Worker akhbar-alyoum ضمن Production."
          }, 500);
        }

        const prompt =
          "أنت محرر أخبار محترف في صحيفة عربية. لخّص الخبر التالي باللغة العربية الفصحى بأسلوب صحفي واضح ومحايد، في عدد لا يتجاوز " +
          maxSentences +
          " جمل. التزم حصراً بالمعلومات الواردة في النص، ولا تضف معلومات أو استنتاجات أو أسماء غير موجودة فيه. اذكر أهم الوقائع والأرقام والأماكن والأطراف بوضوح.\n\nنص الخبر:\n" +
          text;

        const upstream = await fetch(
          "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=" + encodeURIComponent(apiKey),
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ role: "user", parts: [{ text: prompt }] }],
              generationConfig: { maxOutputTokens: 600, temperature: 0.2 }
            })
          }
        );

        const data = await upstream.json().catch(() => ({}));
        if (!upstream.ok) {
          console.error("Gemini API error:", upstream.status, data?.error?.message || "Unknown error");
          return json(request, {
            error: "فشل التلخيص لدى خدمة Gemini.",
            message: data?.error?.message || ("رمز الخدمة: " + upstream.status)
          }, 502);
        }

        const summary = (data?.candidates?.[0]?.content?.parts || [])
          .map(part => typeof part?.text === "string" ? part.text : "")
          .join("\n").trim();

        if (!summary) {
          return json(request, {
            error: "لم تُرجع خدمة Gemini ملخصاً. حاول بنص آخر.",
            message: data?.promptFeedback?.blockReason || "لا يوجد نص في استجابة النموذج."
          }, 502);
        }
        return json(request, { summary });
      } catch (error) {
        const invalidJson = error instanceof SyntaxError;
        console.error("Summarize request error:", error?.message || error);
        return json(request, {
          error: invalidJson ? "صيغة JSON في جسم الطلب غير صالحة." : "تعذر معالجة طلب التلخيص.",
          message: error?.message || "Unknown error"
        }, invalidJson ? 400 : 500);
      }
    }

    if (env?.ASSETS && typeof env.ASSETS.fetch === "function") {
      return env.ASSETS.fetch(request);
    }
    return new Response(
      "أخبار اليوم: ملفات الموقع الثابتة غير متاحة في هذه المعاينة. افتح رابط Worker المنشور أو تحقق من إعداد Assets في wrangler.jsonc.",
      { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } }
    );
  }
};