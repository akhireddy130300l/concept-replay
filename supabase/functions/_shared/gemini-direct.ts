declare const Deno: { env: { get(name: string): string | undefined } };
import { GEMINI_TEXT_MODEL, geminiModelFor, geminiThinkingFor } from "./gemini-models.ts";
// Direct provider only. Never fall back to the Lovable AI Gateway.
export const DIRECT_GEMINI_MODEL = GEMINI_TEXT_MODEL;
export async function geminiGenerate(params: {
  prompt: string; system?: string; apiKey?: string; schema?: unknown;
  json?: boolean; search?: boolean; maxTokens?: number; timeoutMs?: number;
}): Promise<string> {
  const key = params.apiKey ?? Deno.env.get("GEMINI_API_KEY");
  if (!key) throw new Error("gemini_unconfigured");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), params.timeoutMs ?? 25_000);
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${geminiModelFor(params.search)}:generateContent`, {
      method: "POST", signal: controller.signal,
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        ...(params.system ? { systemInstruction: { parts: [{ text: params.system }] } } : {}),
        contents: [{ role: "user", parts: [{ text: params.prompt }] }],
        ...(params.search ? { tools: [{ google_search: {} }] } : {}),
        generationConfig: { maxOutputTokens: params.maxTokens ?? 4096,
          ...geminiThinkingFor(params.search),
          ...(!params.search && (params.json || params.schema) ? { responseMimeType: "application/json" } : {}),
          ...(!params.search && params.schema ? { responseSchema: params.schema } : {}),
        },
      }),
    });
    if (!res.ok) throw new Error(`gemini_http_${res.status}`);
    const data = await res.json();
    const candidate = data?.candidates?.[0];
    if (candidate?.finishReason && candidate.finishReason !== "STOP") throw new Error("gemini_incomplete_response");
    const text = (candidate?.content?.parts ?? []).filter((p: { thought?: boolean }) => !p.thought)
      .map((p: { text?: string }) => p.text ?? "").join("").trim();
    if (!text) throw new Error("gemini_empty_response");
    return text;
  } finally { clearTimeout(timer); }
}

// Keep existing large email prompts intact while translating their message format.
export async function geminiChatCompletion(body: {
  model?: string; messages: Array<{ role: string; content: string }>; tools?: unknown[];
  response_format?: unknown; max_tokens?: number;
}, key?: string): Promise<Response> {
  try {
    const text = await geminiGenerate({ apiKey: key,
      system: body.messages.filter(m => m.role === "system").map(m => m.content).join("\n"),
      prompt: body.messages.filter(m => m.role !== "system").map(m => m.content).join("\n"),
      search: Boolean(body.tools?.length), json: Boolean(body.response_format), maxTokens: body.max_tokens,
    });
    return Response.json({ choices: [{ message: { content: text } }] });
  } catch (error) {
    const safe = error instanceof Error ? error.message : "gemini_failed";
    const status = Number(safe.match(/^gemini_http_(\d+)$/)?.[1]) || 502;
    return Response.json({ error: "Gemini generation unavailable" }, { status });
  }
}