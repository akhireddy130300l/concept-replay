import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("English email image costs", () => {
  it("has no image-generation provider or picture-storage calls in the delivery function", () => {
    const source = readFileSync("supabase/functions/send-american-word-email/index.ts", "utf8");
    expect(source).not.toMatch(/images\/generations|drawMemoryPicture|gpt-image|image\/png/);
    expect(source).not.toMatch(/\.list\("pictures"|pictures\/\$/);
    expect(source).not.toContain('Deno.env.get("LOVABLE_API_KEY")');
  });
});