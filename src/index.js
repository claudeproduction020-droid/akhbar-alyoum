const JSON_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/summarize") {
      if (request.method !== "POST") {
        return json({ error: "هذه الخدمة تقبل طلبات POST فقط." }, 405);
      }

      try {
        const body = await request.json();
        const text = typeof body.text === "string" ? body.text.trim() : "";
        const requestedCount = Number(body.maxSentences ?? 3);
        const maxSentences = [2, 3, 5].includes(requestedCount) ? requestedCount : 3;

        if (!text) return json({ error: "يرجى إدخال نص الخبر أولاً." }, 400);
        if (text.length > 30000) {
          return json({ error: "النص طويل جداً. الحد الأقصى 30000 حرف." }, 413);
        }
        if (!env.GEMINI_API_KEY) {
          return json({
            error: "مفتاح Gemini غير مضبوط في Cloudflare.",
            message: "أضف GEMINI_API_KEY ضمن Worker Settings ثم Variables and Secrets كـ Secret."
          }, 500);
        }

        const prompt = "أنت محرر أخبار محترف في صحيفة عربية. لخّص الخبر التالي باللغة العربية الفصحى بأسلوب صحفي واضح ومحايد، في عدد لا يتجاوز " +
          maxSentences +
          " جمل. التزم حصراً بالمعلومات الواردة في النص، ولا تضف معلومات أو استنتاجات أو أسماء غير موجودة فيه. اذكر أهم الوقائع والأرقام والأماكن والأطراف بوضوح.";

        const upstream = await fetch(
          "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": env.GEMINI_API_KEY
            },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: prompt }] },
              contents: [{ role: "user", parts: [{ text }] }],
              generationConfig: {
                temperature: 0.2,
                maxOutputTokens: 600
              }
            })
          }
        );

        const data = await upstream.json().catch(() => ({}));
        if (!upstream.ok) {
          console.error("Gemini API error:", upstream.status, data?.error?.message || "Unknown error");
          return json({
            error: "فشل التلخيص لدى خدمة Gemini.",
            message: data?.error?.message || ("رمز الخدمة: " + upstream.status)
          }, 502);
        }

        const summary = (data?.candidates?.[0]?.content?.parts || [])
          .map(part => part.text || "")
          .join("")
          .trim();

        if (!summary) {
          return json({ error: "لم تُرجع خدمة Gemini ملخصاً. حاول بنص آخر." }, 502);
        }

        return json({ summary });
      } catch (error) {
        console.error("Summarize request error:", error?.message || error);
        return json({ error: "تعذر معالجة الطلب. تأكد من إرسال نص صالح بصيغة JSON." }, 400);
      }
    }

    return env.ASSETS.fetch(request);
  }
};