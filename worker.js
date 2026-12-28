export default {
  async fetch(request, env) {
    const headers = {
      "Access-Control-Allow-Origin": "https://obebevictor88-a11y.github.io",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };
    if (request.method === "OPTIONS") return new Response(null, { headers });
    if (request.method !== "POST") return env.ASSETS.fetch(request);

    try {
      const { message, history = [] } = await request.json();
      const result = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": "Bearer " + env.GROQ_API_KEY,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "openai/gpt-oss-120b",
          messages: [
                        { role: "system", content: "You are RATRATON AI, a helpful and intelligent assistant. Reply in plain text without Markdown formatting." },
            ...history.slice(-10),
            { role: "user", content: message }
          ]
        })
      });
      const data = await result.json();
      if (!result.ok) throw new Error(data.error?.message || "AI request failed");
      return Response.json({ reply: data.choices[0].message.content }, { headers });
    } catch (error) {
      return Response.json({ error: error.message }, { status: 500, headers });
    }
  }
};
