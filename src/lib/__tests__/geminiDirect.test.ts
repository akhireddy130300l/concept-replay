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
   expect(fetcher.mock.calls[0][0]).toContain("generativelanguage.googleapis.com");
   const init=fetcher.mock.calls[0][1]; expect(init.headers["x-goog-api-key"]).toBe("fake-test-key");
   expect(JSON.parse(init.body).generationConfig.responseMimeType).toBe("application/json");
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
