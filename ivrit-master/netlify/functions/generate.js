import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    hebrew: { type: Type.STRING, description: "Слово или инфинитив на иврите с полными огласовками (никуд)" },
    hebrewClean: { type: Type.STRING, description: "То же слово на иврите БЕЗ огласовок" },
    category: { type: Type.STRING, enum: ["verbs", "work", "slang", "everyday", "pronouns"] },
    binyan: { type: Type.STRING, description: "Название биньяна или пустая строка" },
    root: { type: Type.STRING, description: "Трёхбуквенный корень или пустая строка" },
    prep: { type: Type.STRING, description: "Предлог управления или пустая строка" },
    translit: {
      type: Type.OBJECT,
      properties: {
        ru: { type: Type.STRING },
        en: { type: Type.STRING },
        fr: { type: Type.STRING }
      },
      required: ["ru", "en", "fr"]
    },
    meaning: {
      type: Type.OBJECT,
      properties: {
        ru: { type: Type.STRING },
        en: { type: Type.STRING },
        fr: { type: Type.STRING }
      },
      required: ["ru", "en", "fr"]
    },
    example: {
      type: Type.OBJECT,
      properties: {
        he: { type: Type.STRING },
        ru: { type: Type.STRING },
        en: { type: Type.STRING },
        fr: { type: Type.STRING }
      },
      required: ["he", "ru", "en", "fr"]
    },
    isVerb: { type: Type.BOOLEAN },
    tenses: {
      type: Type.OBJECT,
      properties: {
        present: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              pronoun: { type: Type.STRING },
              he: { type: Type.STRING },
              tr_ru: { type: Type.STRING },
              tr_en: { type: Type.STRING }
            },
            required: ["pronoun", "he", "tr_ru", "tr_en"]
          }
        },
        past: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              pronoun: { type: Type.STRING },
              he: { type: Type.STRING },
              tr_ru: { type: Type.STRING },
              tr_en: { type: Type.STRING }
            },
            required: ["pronoun", "he", "tr_ru", "tr_en"]
          }
        },
        future: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              pronoun: { type: Type.STRING },
              he: { type: Type.STRING },
              tr_ru: { type: Type.STRING },
              tr_en: { type: Type.STRING }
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

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
        temperature: 0.2
      }
    });

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: response.text
    };
  } catch (err) {
    console.error("Gemini error:", err);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "Failed to generate word data" })
    };
  }
};
