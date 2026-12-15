export type PhoneticTile = {
  id: number;
  text: string;
};

// Pronunciation respellings use hyphens between syllables and spaces between words.
export function pronunciationPieces(pronunciation: string): string[] {
  return pronunciation
    .normalize("NFKC")
    .trim()
    .split(/[\s\-‐‑‒–—]+/u)
    .map(piece => piece.trim())
    .filter(Boolean);
}

export function buildPhoneticTiles(pronunciation: string): PhoneticTile[] {
  // IDs retain the correct position even when the same sound appears more than once.
  return pronunciationPieces(pronunciation)
    .map((text, id) => ({ id, text }))
    .reverse();
}

export function isPhoneticAnswer(selectedIds: number[], pronunciation: string): boolean {
  const expected = pronunciationPieces(pronunciation);
  return expected.length > 0
    && selectedIds.length === expected.length
    && selectedIds.every((id, index) => id === index);
}
