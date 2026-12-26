import { describe, it, expect } from "vitest";
import { newsEvidence, credibleNewsHost } from "../../../supabase/functions/_shared/stock-news-evidence";
const input={ticker:"ARM",company:"Arm Holdings"};
const now=Date.parse("2026-12-26T20:00:00Z");
const article={title:"ARM reports earnings",url:"https://reuters.com/news",publishedDate:"2026-12-24"};
describe("stock news evidence",()=>{
 it("accepts current company-specific news",()=>expect(newsEvidence(input,article,now).usableForSignals).toBe(true));
 it("does not use old, undated, future, or another company's news to score ARM",()=>{
   for(const change of [{publishedDate:"2026-11-01"},{publishedDate:undefined},{publishedDate:"2027-01-01"},{title:"Nvidia faces lawsuit"}]) expect(newsEvidence(input,{...article,...change},now).usableForSignals).toBe(false);
 });
 it("rejects executable URLs and lookalike credible hosts",()=>{
   expect(newsEvidence(input,{...article,url:"javascript:alert(1)"},now).usableForSignals).toBe(false);
   expect(credibleNewsHost("https://reuters.com.attacker.test/news")).toBe(false);
   expect(credibleNewsHost("https://www.reuters.com/news")).toBe(true);
 });
});
