const OpenAI = require("openai");

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

exports.handler = async function(event) {
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      body: "Method Not Allowed",
    };
  }

  try {
    const body = JSON.parse(event.body);
    const messages = body.messages || [];

    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: messages,
      temperature: 0.5,
    });

    const responseText = completion.choices?.[0]?.message?.content;
    console.log("✅ AI odpověď:", responseText);

    // Detekce podle poslední zprávy uživatele
    const userInput = messages.at(-1)?.content?.toLowerCase() || "";
    const expectsJSON = /brief|shrnutí|překlad|přelož|vytvoř/.test(userInput);

    if (expectsJSON) {
      try {
        const cleaned = responseText.replace(/```json|```/g, "").trim();
        const parsed = JSON.parse(cleaned);
        return {
          statusCode: 200,
          body: JSON.stringify({ response: parsed }),
        };
      } catch (e) {
        console.warn("⚠️ Nepodařilo se parsovat JSON, pošlu odpověď jako text.");
        return {
          statusCode: 200,
          body: JSON.stringify({ response: responseText }),
        };
      }
    }

    // Normální konverzace – pošleme text přímo
    return {
      statusCode: 200,
      body: JSON.stringify({ response: responseText }),
    };

  } catch (err) {
    console.error("🔥 Chyba AI funkce:", err.message);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message }),
    };
  }
};
