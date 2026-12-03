
      const res = await fetch("https://akhbar-alyoum-summary.claudeproduction020.workers.dev", {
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
          data.message ||
          data.details ||
          data.error ||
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
