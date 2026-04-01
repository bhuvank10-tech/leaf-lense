const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      return new Response(
        JSON.stringify({ error: "API key not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { imageBase64, plantName, environmentalData, language } = await req.json();

    const langMap: Record<string, string> = {
      en: "English",
      ta: "Tamil",
      te: "Telugu",
      hi: "Hindi",
    };
    const responseLang = langMap[language] || "English";

    const prompt = imageBase64
      ? `Analyze this plant image. The plant has been identified as "${plantName || "unknown"}". Environmental readings: Temperature: ${environmentalData?.temperature ?? "N/A"}°C, Humidity: ${environmentalData?.humidity ?? "N/A"}%, Soil Moisture: ${environmentalData?.soilMoisture ?? "N/A"}%, pH Level: ${environmentalData?.phLevel ?? "N/A"}.

Please provide:
1. Estimated pH level assessment based on visible leaf color, yellowing, or deficiency signs
2. Overall health assessment
3. Specific actionable advice to improve the plant's health
4. Any visible disease or stress signs

Respond in ${responseLang} language. Be concise and practical.`
      : `The plant "${plantName || "unknown"}" has these environmental readings: Temperature: ${environmentalData?.temperature ?? "N/A"}°C, Humidity: ${environmentalData?.humidity ?? "N/A"}%, Soil Moisture: ${environmentalData?.soilMoisture ?? "N/A"}%, pH Level: ${environmentalData?.phLevel ?? "N/A"}.

Please provide:
1. pH level assessment and whether it's optimal for this plant
2. Overall health assessment based on environmental data
3. Specific actionable advice to improve the plant's health

Respond in ${responseLang} language. Be concise and practical.`;

    const messages: any[] = [
      {
        role: "system",
        content: `You are an expert botanist and plant health advisor. Analyze plant conditions and provide practical advice. Always respond in ${responseLang}.`,
      },
    ];

    if (imageBase64) {
      messages.push({
        role: "user",
        content: [
          { type: "text", text: prompt },
          {
            type: "image_url",
            image_url: { url: `data:image/jpeg;base64,${imageBase64}` },
          },
        ],
      });
    } else {
      messages.push({ role: "user", content: prompt });
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages,
      }),
    });

    if (response.status === 429) {
      return new Response(
        JSON.stringify({ error: "Rate limit exceeded, please try again later." }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    if (response.status === 402) {
      return new Response(
        JSON.stringify({ error: "Credits exhausted. Please add funds." }),
        { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    if (!response.ok) {
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(
        JSON.stringify({ error: "AI analysis failed" }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const result = await response.json();
    const advice = result.choices?.[0]?.message?.content || "No analysis available.";

    return new Response(
      JSON.stringify({ advice }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("analyze-plant error:", err);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
