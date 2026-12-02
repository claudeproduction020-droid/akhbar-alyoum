exports.handler = async (event) => {
  // السماح بطلبات POST فقط
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: "Method Not Allowed. Use POST." }),
    };
  }

  try {
    const { text, maxSentences = 3 } = JSON.parse(event.body || "{}");

    if (!text || typeof text !== "string" || !text.trim()) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "يرجى إرسال نص الخبر في حقل text." }),
      };
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return {
        statusCode: 500,
        body: JSON.stringify({ error: "متغير البيئة GEMINI_API_KEY غير مضبوط." }),
      };
    }

    const prompt = `لخّص الخبر التالي باللغة العربية الفصحى بأسلوب صحفي واضح ومباشر فيما لا يزيد عن ${maxSentences} جمل، دون إضافة معلومات خارج النص:\n\n${text}`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return {
        statusCode: response.status,
        body: JSON.stringify({
          error: "فشل طلب التلخيص من خدمة الذكاء الاصطناعي.",
          details: data,
        }),
      };
    }

    const summary =
      data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ summary }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: "حدث خطأ داخلي أثناء معالجة الطلب.",
        message: err.message,
      }),
    };
  }
};
