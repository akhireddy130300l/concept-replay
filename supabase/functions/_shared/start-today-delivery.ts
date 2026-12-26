export async function deliverStableBatch(params: {
  key: string; payload: unknown; apiKey: string;
  store: { load(): Promise<{ payload: unknown; accepted_at: string | null } | null>;
    save(payload: unknown): Promise<void>; accept(): Promise<void> };
  send?: typeof fetch;
}): Promise<boolean> {
  let batch = await params.store.load();
  if (!batch) {
    await params.store.save(params.payload);
    batch = await params.store.load();
  }
  if (!batch) throw new Error("delivery_batch_not_saved");
  if (batch.accepted_at) return true;
  const response = await (params.send ?? fetch)("https://api.resend.com/emails", {
    method: "POST", headers: { Authorization: `Bearer ${params.apiKey}`,
      "Content-Type": "application/json", "Idempotency-Key": params.key },
    body: JSON.stringify(batch.payload),
  });
  if (!response.ok) return false;
  await params.store.accept();
  return true;
}