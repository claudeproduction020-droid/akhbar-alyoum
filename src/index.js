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
  return new Response(JSON.stringify(data), {
    status,
    headers: responseHeaders(request)
  });
}

function extractOutputText(data) {
  if (typeof data?.output_text === "string" && data.output_text.trim()) {
    return data.output_text.trim();
  }
  const chunks = [];
  for (const item of data?.output || []) {
    for (const part of item?.content || []) {
      if (part?.type === "output_text" && typeof part.text === "string") {
        chunks.push(part.text);
      }
    }
  }
  return chunks.join("\n").trim();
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

        if (!text) {
          return json(request, { error: "يرجى إدخال نص الخبر أولاً." }, 400);
        }
        if (text.length > 30000) {
          return json(request, { error: "النص طويل جداً. الحد الأقصى 30000 حرف." }, 413);
        }

        // Accept the documented secret name, plus the legacy dashboard label used earlier.
        const apiKey = env?.OPENAI_API_KEY || env?.["Akhbar-Alyoum-Cloudflare"];
        if (!apiKey) {
          return json(request, {
            error: "مفتاح OpenAI غير مضبوط في Cloudflare.",
            message: "أضف المفتاح كـ Secret باسم OPENAI_API_KEY في Worker akhbar-alyoum ضمن Production. إذا كان الاسم القديم Akhbar-Alyoum-Cloudflare مستخدماً بالفعل، فالكود يدعمه أيضاً."
          }, 500);
        }

        const instructions =
          "أنت محرر أخبار محترف في صحيفة عربية. لخّص الخبر التالي باللغة العربية الفصحى بأسلوب صحفي واضح ومحايد، في عدد لا يتجاوز " +
          maxSentences +
          " جمل. التزم حصراً بالمعلومات الواردة في النص، ولا تضف معلومات أو استنتاجات أو أسماء غير موجودة فيه. اذكر أهم الوقائع والأرقام والأماكن والأطراف بوضوح.";

        const upstream = await fetch("https://api.openai.com/v1/responses", {
          method: "POST",
          headers: {
            "Authorization": "Bearer " + apiKey,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: "gpt-4.1-mini",
            instructions,
            input: text,
            max_output_tokens: 600
          })
        });

        const data = await upstream.json().catch(() => ({}));
        if (!upstream.ok) {
          console.error("OpenAI API error:", upstream.status, data?.error?.message || "Unknown error");
          return json(request, {
            error: "فشل التلخيص لدى خدمة OpenAI.",
            message: data?.error?.message || ("رمز الخدمة: " + upstream.status)
          }, 502);
        }

        const summary = extractOutputText(data);
        if (!summary) {
          return json(request, { error: "لم تُرجع خدمة OpenAI ملخصاً. حاول بنص آخر." }, 502);
        }

        return json(request, { summary });
      } catch (error) {
        const invalidJson = error instanceof SyntaxError;
        console.error("Summarize request error:", error?.message || error);
        return json(request, {
          error: invalidJson
            ? "صيغة JSON في جسم الطلب غير صالحة."
            : "تعذر معالجة طلب التلخيص.",
          message: error?.message || "Unknown error"
        }, invalidJson ? 400 : 500);
      }
    }

    // Static assets are provided by the assets binding in a normal Worker deployment.
    // Cloudflare's dashboard preview may omit that binding; return a clear response
    // instead of crashing with "Cannot read properties of undefined (reading 'fetch')".
    if (env?.ASSETS && typeof env.ASSETS.fetch === "function") {
      return env.ASSETS.fetch(request);
    }

    return new Response(
      "أخبار اليوم: ملفات الموقع الثابتة غير متاحة في هذه المعاينة. افتح رابط Worker المنشور أو تحقق من إعداد Assets في wrangler.jsonc.",
      { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } }
    );
  }
};
