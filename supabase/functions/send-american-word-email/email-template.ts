export type EmailItem = {
  word: string;
  pronunciation: string;
  meaning: string;
  sentence: string;
  situation?: string;
};

// Budget only newly generated material; never trim a saved sentence or its audio source.
export const EMAIL_CONTENT_LIMITS = {
  word: 4,
  pronunciation: 4,
  meaning: 5,
  sentence: 14,
  situation: 6,
} as const;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function renderEnglishEmail(it: EmailItem, hourLabel: string, audioUrl: string | null, kind: string) {
  return `<!doctype html><html><body style="margin:0;padding:0;background:#f3f4f6;font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f3f4f6;"><tr><td align="center" style="padding:16px 12px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border-radius:8px;"><tr><td style="padding:24px;">
<div style="font-size:12px;color:#64748b;line-height:1.5;">${kind === "new" ? "New phrase" : "Recall"} · ${esc(hourLabel)}</div>
${kind !== "new" ? `<div style="font-size:16px;line-height:1.5;color:#334155;margin:12px 0 16px;">${esc(it.situation || it.meaning)}</div><div style="border-top:1px solid #cbd5e1;padding-top:12px;">` : ""}
<div style="font-size:28px;font-weight:700;line-height:1.25;overflow-wrap:anywhere;color:#0f172a;margin:12px 0 6px;">${esc(it.word)}</div>
<div style="font-size:15px;line-height:1.5;color:#475569;margin-bottom:8px;">${esc(it.meaning)}</div>
<div style="font-size:15px;line-height:1.5;color:#0891b2;font-weight:700;margin-bottom:12px;">Say it: ${esc(it.pronunciation)}</div>
<div style="font-size:18px;line-height:1.5;color:#0f172a;margin-bottom:16px;">&ldquo;${esc(it.sentence)}&rdquo;</div>
${audioUrl ? `<a href="${esc(audioUrl)}" style="display:inline-block;background:#0891b2;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 20px;border-radius:8px;font-size:16px;">&#9654; Hear it</a>` : ""}
<p style="font-size:14px;line-height:1.5;color:#334155;margin:14px 0 0;">Say it your way.</p>
${kind !== "new" ? "</div>" : ""}
</td></tr></table></td></tr></table></body></html>`;
}