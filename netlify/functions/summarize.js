
exports.handler = async (event) => {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
  };

  const method =
    event.httpMethod || event.requestContext?.http?.method || "";

  if (method !== "POST") {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({
        error: "Method Not Allowed. Use POST.",
      }),
    };
  }

  try {
    let parsedBody = {};

    if (event.body) {
      parsedBody =
        typeof event.body === "string"
          ? JSON.parse(event.body)
          : event.body;
    }

    const { text, maxSentences = 3 } = parsedBody;

    if (!text || typeof text !== "string" || !text.trim()) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          error: "يرجى إرسال نص الخبر في حقل text.",
        }),
      };
    }

    const rawSentences = Number(maxSentences);

    const safeMaxSentences = Number.isFinite(rawSentences)
      ? Math.min(Math.max(Math.trunc(rawSentences), 1), 10)
      : 3;

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({
          error: "متغير البيئة GEMINI_API_KEY غير مضبوط.",
        }),
      };
    }

    const systemInstruction =
      `أنت محرر أخبار محترف. لخّص النص المرسل باللغة العربية الفصحى بأسلوب صحفي واضح ومباشر فيما لا يزيد عن ${safeMaxSentences} جمل، والتزم بدقة بالمعلومات الواردة في النص دون إضافة أي معلومات أو استنتاجات خارجية.`;

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemInstruction }],
          },
          contents: [
            {
              role: "user",
              parts: [{ text: text.trim() }],
            },
          ],
          generationConfig: {
            temperature: 0.2,
          },
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return {
        statusCode: response.status,
        headers,
        body: JSON.stringify({
          error: "فشل طلب التلخيص من خدمة الذكاء الاصطناعي.",
          message:
            data?.error?.message || "خطأ من مزود الخدمة.",
        }),
      };
    }

    const summary =
      data?.candidates?.[0]?.content?.parts
        ?.map((part) => part.text || "")
        .join("")
        .trim() || "";

    if (!summary) {
      return {
        statusCode: 502,
        headers,
        body: JSON.stringify({
          error: "لم يتمكن النموذج من توليد ملخص للنص المرسل.",
        }),
      };
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ summary }),
    };

  } catch (err) {
    const isSyntaxError = err instanceof SyntaxError;

    return {
      statusCode: isSyntaxError ? 400 : 500,
      headers,
      body: JSON.stringify({
        error: isSyntaxError
          ? "صيغة JSON في جسم الطلب غير صالحة."
          : "حدث خطأ داخلي أثناء معالجة الطلب.",
        message: err?.message || "Unknown error",
      }),
    };
  }
};
                       
