import { beforeEach, afterEach, describe, it, expect, vi } from "vitest";
import { geminiGenerate, geminiChatCompletion } from "../../../supabase/functions/_shared/gemini-direct";
import { resilientOpportunity, validateOpportunity } from "../../../supabase/functions/_shared/start-today-research";
beforeEach(() => { vi.stubGlobal("Deno", { env: { get: () => "test-only" } }); });
afterEach(() => { vi.unstubAllGlobals(); });
describe("direct Gemini reliability", () => {
 it("uses the direct provider and preserves the structured result", async () => {
   const fetcher=vi.fn().mockResolvedValue(Response.json({candidates:[{finishReason:"STOP",content:{parts:[{text:'{"ok":true}'}]}}]})); vi.stubGlobal("fetch",fetcher);
   const response=await geminiChatCompletion({messages:[{role:"system",content:"JSON only"},{role:"user",content:"Check"}],response_format:{type:"json_object"}},"fake-test-key");
   expect((await response.json()).choices[0].message.content).toBe('{"ok":true}');
   expect(fetcher.mock.calls[0][0]).toBe("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent");
   const init=fetcher.mock.calls[0][1]; expect(init.headers["x-goog-api-key"]).toBe("fake-test-key");
   expect(JSON.parse(init.body).generationConfig.responseMimeType).toBe("application/json");
   expect(JSON.parse(init.body).generationConfig).not.toHaveProperty("thinkingConfig");
 });
 it("routes Google Search to 2.5 Flash-Lite without structured-output mode", async () => {
   const fetcher = vi.fn().mockResolvedValue(Response.json({candidates:[{finishReason:"STOP",content:{parts:[{text:"Grounded result"}]}}]}));
   vi.stubGlobal("fetch", fetcher);
   await geminiGenerate({prompt:"Public stock news", search:true, json:true, schema:{type:"OBJECT"}});
   expect(fetcher.mock.calls[0][0]).toBe("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent");
   const body = JSON.parse(fetcher.mock.calls[0][1].body);
   expect(body.tools).toEqual([{google_search:{}}]);
   expect(body.generationConfig.thinkingConfig).toEqual({thinkingBudget:0});
   expect(body.generationConfig).not.toHaveProperty("responseMimeType");
   expect(body.generationConfig).not.toHaveProperty("responseSchema");
 });
 it("routes legacy search callers by tool presence rather than their model label", async () => {
   const fetcher = vi.fn().mockResolvedValue(Response.json({candidates:[{content:{parts:[{text:"News"}]}}]}));
   vi.stubGlobal("fetch", fetcher);
   const response = await geminiChatCompletion({model:"legacy-label",messages:[{role:"user",content:"News"}],tools:[{google_search:{}}]});
   expect(response.status).toBe(200);
   expect(fetcher.mock.calls[0][0]).toContain("/gemini-2.5-flash-lite:generateContent");
 });
 it("preserves provider refusal for existing caller fallbacks without paid-model retry", async () => {
   const fetcher = vi.fn().mockResolvedValue(Response.json({error:{message:"unavailable"}},{status:404}));
   vi.stubGlobal("fetch", fetcher);
   const response = await geminiChatCompletion({messages:[{role:"user",content:"News"}],tools:[{google_search:{}}]});
   expect(response.status).toBe(404);
   expect(fetcher).toHaveBeenCalledTimes(1);
 });
 it("rejects truncated generation", async () => {
   vi.stubGlobal("fetch",vi.fn().mockResolvedValue(Response.json({candidates:[{finishReason:"MAX_TOKENS",content:{parts:[{text:"partial"}]}}]})));
   await expect(geminiGenerate({prompt:"test"})).rejects.toThrow("gemini_incomplete_response");
 });
 it("returns a clearly labelled exercise on research failure, never invented news", async () => {
   const idea=await resilientOpportunity({fieldLabel:"Technology",focusPrompt:"test",sources:[],avoidTopics:[]},"2026-12-26",async()=>{throw new Error("quota");});
   expect(idea.sources).toEqual([]); expect(idea.opportunity_stage).toBe("evergreen");
   expect(idea.why_rising).toContain("not a verified rising opportunity"); validateOpportunity(idea);
 });
 it("rejects malformed opportunity content", () => { expect(()=>validateOpportunity({topic:"only"})).toThrow("invalid_opportunity"); });
});
