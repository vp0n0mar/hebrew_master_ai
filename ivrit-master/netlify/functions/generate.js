const responseSchema = {
  type: "OBJECT",
  properties: {
    hebrew: { type: "STRING", description: "Слово или инфинитив на иврите с полными огласовками (никуд)" },
    hebrewClean: { type: "STRING", description: "То же слово на иврите БЕЗ огласовок" },
    category: { type: "STRING", enum: ["verbs", "work", "slang", "everyday", "pronouns"] },
    binyan: { type: "STRING", description: "Название биньяна или пустая строка" },
    root: { type: "STRING", description: "Трёхбуквенный корень или пустая строка" },
    prep: { type: "STRING", description: "Предлог управления или пустая строка" },
    translit: {
      type: "OBJECT",
      properties: {
        ru: { type: "STRING" },
        en: { type: "STRING" },
        fr: { type: "STRING" }
      },
      required: ["ru", "en", "fr"]
    },
    meaning: {
      type: "OBJECT",
      properties: {
        ru: { type: "STRING" },
        en: { type: "STRING" },
        fr: { type: "STRING" }
      },
      required: ["ru", "en", "fr"]
    },
    example: {
      type: "OBJECT",
      properties: {
        he: { type: "STRING" },
        ru: { type: "STRING" },
        en: { type: "STRING" },
        fr: { type: "STRING" }
      },
      required: ["he", "ru", "en", "fr"]
    },
    isVerb: { type: "BOOLEAN" },
    tenses: {
      type: "OBJECT",
      properties: {
        present: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              pronoun: { type: "STRING" },
              he: { type: "STRING" },
              tr_ru: { type: "STRING" },
              tr_en: { type: "STRING" }
            },
            required: ["pronoun", "he", "tr_ru", "tr_en"]
          }
        },
        past: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              pronoun: { type: "STRING" },
              he: { type: "STRING" },
              tr_ru: { type: "STRING" },
              tr_en: { type: "STRING" }
            },
            required: ["pronoun", "he", "tr_ru", "tr_en"]
          }
        },
        future: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              pronoun: { type: "STRING" },
              he: { type: "STRING" },
              tr_ru: { type: "STRING" },
              tr_en: { type: "STRING" }
            },
            required: ["pronoun", "he", "tr_ru", "tr_en"]
          }
        }
      }
    }
  },
  required: ["hebrew", "hebrewClean", "category", "translit", "meaning", "example", "isVerb"]
};

export const handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ error: "Method Not Allowed" }) };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return { statusCode: 500, body: JSON.stringify({ error: "Missing GEMINI_API_KEY" }) };
  }

  try {
    const { query } = JSON.parse(event.body || "{}");
    if (!query || query.trim().length > 120) {
      return { statusCode: 400, body: JSON.stringify({ error: "Invalid query" }) };
    }

    const prompt = `Ты — эксперт по современному израильскому ивриту. Разбери запрос пользователя: "${query.trim()}".
Запрос может быть на русском, английском, французском, на иврите (с огласовками или без) или записан русской/латинской транскрипцией.
Определи точное слово/выражение на иврите, расставь правильный никуд (огласовки), дай переводы и транскрипции на 3 языка (RU, EN, FR) и живой разговорный пример.
Если это глагол (isVerb: true), обязательно заполни tenses (present, past, future) для всех 10 лиц и родов строго в порядке:
אֲנִי, אַתָּה, אַתְּ, הוּא, הִיא, אֲנַחְנוּ, אַתֶּם, אַתֶּן, הֵם, הֵן.`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema: responseSchema,
            temperature: 0.2
          }
        })
      }
    );

    const data = await res.json();
    if (!res.ok) {
      console.error("Gemini API error:", data);
      return {
        statusCode: 500,
        body: JSON.stringify({ error: data.error?.message || "Gemini API error" })
      };
    }

    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || "{}";

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: rawText
    };
  } catch (err) {
    console.error("Gemini error:", err);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "Failed to generate word data" })
    };
  }
};
