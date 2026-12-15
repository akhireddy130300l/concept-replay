import { describe, expect, it } from "vitest";
import { buildPhoneticTiles, isPhoneticAnswer, pronunciationPieces } from "../phoneticPractice";

describe("phonetic unscrambling", () => {
  it("splits syllable hyphens and word spaces into exact sound pieces", () => {
    expect(pronunciationPieces("WAH-der")).toEqual(["WAH", "der"]);
    expect(pronunciationPieces("PITCH in")).toEqual(["PITCH", "in"]);
    expect(pronunciationPieces("fig-yur it OUT")).toEqual(["fig", "yur", "it", "OUT"]);
  });

  it("scrambles only the saved pieces without adding distractors or dropping sounds", () => {
    const tiles = buildPhoneticTiles("fig-yur it OUT");
    expect(tiles).toEqual([
      { id: 3, text: "OUT" },
      { id: 2, text: "it" },
      { id: 1, text: "yur" },
      { id: 0, text: "fig" },
    ]);
  });

  it("keeps stable identities when a sound occurs more than once", () => {
    expect(buildPhoneticTiles("tuh TAKE tuh")).toEqual([
      { id: 2, text: "tuh" },
      { id: 1, text: "TAKE" },
      { id: 0, text: "tuh" },
    ]);
    expect(isPhoneticAnswer([0, 1, 2], "tuh TAKE tuh")).toBe(true);
    expect(isPhoneticAnswer([2, 1, 0], "tuh TAKE tuh")).toBe(false);
  });

  it("accepts only the complete pronunciation order", () => {
    expect(isPhoneticAnswer([0, 1, 2, 3], "fig-yur it OUT")).toBe(true);
    expect(isPhoneticAnswer([1, 0, 2, 3], "fig-yur it OUT")).toBe(false);
  });

  it("rejects incomplete, repeated, and extra-piece answers", () => {
    expect(isPhoneticAnswer([0, 1], "fig-yur it OUT")).toBe(false);
    expect(isPhoneticAnswer([0, 0, 2, 3], "fig-yur it OUT")).toBe(false);
    expect(isPhoneticAnswer([0, 1, 2, 3, 0], "fig-yur it OUT")).toBe(false);
  });

  it("does not create an answerable challenge from empty pronunciation text", () => {
    expect(buildPhoneticTiles("  ")).toEqual([]);
    expect(isPhoneticAnswer([], "  ")).toBe(false);
  });
});
