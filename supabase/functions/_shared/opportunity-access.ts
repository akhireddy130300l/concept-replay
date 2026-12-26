export type OwnedIdea = { id?: string; user_id: string; deleted_at?: string | null; topic?: string; field?: string };
// Handle both Data API join shapes; no foreign or archived idea may enter an email.
export function ownedIdeaReference(value: unknown, userId: string): OwnedIdea | null {
  const row = Array.isArray(value) ? (value.length === 1 ? value[0] : null) : value;
  if (!row || typeof row !== 'object' || row.user_id !== userId || row.deleted_at) return null;
  return row as OwnedIdea;
}
