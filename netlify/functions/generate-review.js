// Netlify Function v1 (CommonJS): Generiert einen Bewertungstext mit Claude 3.5 Haiku
// Umgebungsvariable ANTHROPIC_API_KEY muss in Netlify gesetzt sein
// Diese Datei muss in das andere Netlify-Projekt (dulcet-biscuit-dcd2fc) deployed werden

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Content-Type": "application/json",
};

exports.handler = async (event) => {
  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers, body: "" };
  }

  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: "Method not allowed" }),
    };
  }

  try {
    const body = JSON.parse(event.body || "{}");
    const { wasGemacht, wasHilfreich, wasVerbessert, name } = body;

    if (!wasGemacht || !wasHilfreich || !wasVerbessert) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: "Alle drei Antworten werden benötigt." }),
      };
    }

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({ error: "API-Key nicht konfiguriert." }),
      };
    }

    const systemPrompt = `Du bist ein Assistent, der aus Kundenantworten einen natürlichen, authentischen Google-Bewertungstext formuliert. Der Text soll in der Ich-Perspektive geschrieben sein, natürlich klingen und nicht wie Werbung wirken. Verwende die Informationen des Kunden und ergänze nur natürliche Verbindungsstücke. Der Text soll 3-5 Sätze lang sein. Schreibe auf Deutsch. Erfinde keine zusätzlichen Leistungen oder Ergebnisse, die der Kunde nicht genannt hat. Beende den Text mit einer kurzen Weiterempfehlung, aber ohne Übertreibung.`;

    const userMessage = `Formuliere aus diesen drei Antworten einen fertigen Google-Bewertungstext:

Was wurde gemacht?
${wasGemacht}

Was war besonders hilfreich?
${wasHilfreich}

Was hat sich dadurch verbessert?
${wasVerbessert}

${name ? `Name des Kunden: ${name}` : ""}

Schreibe den Text als zusammenhängenden Bewertungstext in der Ich-Perspektive. Keine Aufzählung, keine Überschriften, nur den fertigen Text.`;

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-3-5-haiku-20241022",
        max_tokens: 500,
        system: systemPrompt,
        messages: [{ role: "user", content: userMessage }],
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error("Anthropic API error:", errorData);
      return {
        statusCode: 502,
        headers,
        body: JSON.stringify({ error: "Fehler bei der Textgenerierung." }),
      };
    }

    const data = await response.json();
    const generatedText = data.content?.[0]?.text || "";

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ text: generatedText.trim() }),
    };
  } catch (error) {
    console.error("Function error:", error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: "Ein unerwarteter Fehler ist aufgetreten." }),
    };
  }
};
