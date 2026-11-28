export interface Env {
  GEMINI_API_KEY?: string;
  OPENAI_API_KEY?: string;
  GROQ_API_KEY?: string;
  ASSETS: Fetcher;
}

type Provider = "gemini" | "openai" | "groq";
type ChatBody = { provider?: Provider; message?: string; history?: Array<{ role: "user" | "assistant"; content: string }> };

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", ...corsHeaders } });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/api/chat") {
      if (request.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
      if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);
      let body: ChatBody;
      try { body = await request.json() as ChatBody; } catch { return json({ error: "Invalid JSON body." }, 400); }
      const message = typeof body.message === "string" ? body.message.trim() : "";
      const provider = body.provider;
      if (!message) return json({ error: "Please enter a message." }, 400);
      if (!["gemini", "openai", "groq"].includes(provider || "")) return json({ error: "Choose a supported AI provider." }, 400);
      const history = Array.isArray(body.history) ? body.history.slice(-12).filter(m => (m.role === "user" || m.role === "assistant") && typeof m.content === "string").map(m => ({ role: m.role, content: m.content.slice(0, 6000) })) : [];
      try {
        const reply = await askProvider(provider as Provider, message, history, env);
        return json({ reply });
      } catch (error) {
        const detail = error instanceof Error ? error.message : "Provider request failed.";
        return json({ error: detail }, 502);
      }
    }
    return env.ASSETS.fetch(request);
  },
};

async function askProvider(provider: Provider, message: string, history: Array<{ role: "user" | "assistant"; content: string }>, env: Env): Promise<string> {
  if (provider === "gemini") {
    if (!env.GEMINI_API_KEY) throw new Error("Gemini is not configured yet. Add GEMINI_API_KEY as a Cloudflare Worker secret.");
    const contents = [...history, { role: "user" as const, content: message }].map(item => ({ role: item.role === "assistant" ? "model" : "user", parts: [{ text: item.content }] }));
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${env.GEMINI_API_KEY}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contents, generationConfig: { temperature: 0.7, maxOutputTokens: 2048 } }) });
    const data = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>; error?: { message?: string } };
    if (!response.ok) throw new Error(data.error?.message || "Gemini request failed.");
    return data.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "The model returned an empty response.";
  }
  const key = provider === "openai" ? env.OPENAI_API_KEY : env.GROQ_API_KEY;
  if (!key) throw new Error(`${provider === "openai" ? "OpenAI" : "Groq"} is not configured yet. Add its API key as a Cloudflare Worker secret.`);
  const endpoint = provider === "openai" ? "https://api.openai.com/v1/chat/completions" : "https://api.groq.com/openai/v1/chat/completions";
  const model = provider === "openai" ? "gpt-4o-mini" : "llama-3.3-70b-versatile";
  const response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` }, body: JSON.stringify({ model, messages: [...history, { role: "user", content: message }], temperature: 0.7, max_tokens: 2048 }) });
  const data = await response.json() as { choices?: Array<{ message?: { content?: string } }>; error?: { message?: string } };
  if (!response.ok) throw new Error(data.error?.message || `${provider} request failed.`);
  return data.choices?.[0]?.message?.content || "The model returned an empty response.";
}
