# Short English emails + partner accountability

## Recommendation
Use a tiny phrase card and the existing sentence audio instead of pictures or longer stories. Aim for roughly 30–40 words of learning content per email, excluding the subject and audio-button label. No method guarantees remembering a phrase after one exposure.

Add a separate, voluntary daily-practice commitment with real money going to an accountability partner when an agreed practice is missed. Payment support is a prerequisite, not a promise: do not enable charges, hold deposits, or build a transfer flow until a provider explicitly supports this arrangement.

## What is already there
The current hourly email already includes a situation-first recall prompt, the expression, pronunciation, plain meaning, one example sentence, and an audio link when available. Pictures are disabled. Improve these existing elements rather than adding another long lesson.

## Email changes
1. **New emails:** Show the phrase immediately, a meaning of a few words, a short pronunciation hint, and one natural sentence. No introductory story or explanatory paragraphs.
2. **Audio-first practice:** Keep the existing audio button prominent and end with “Say it your way.” No additional audio generation, recording, quiz, or scoring.
3. **Review emails:** Start with a tiny recall cue, such as “Help pay for a cake?” Put the familiar phrase and fresh sentence below a modest visual break. Avoid a large blank scrolling area or repeated instructions.
4. **Remove reading clutter:** Remove the long headings, repeated reassurance, and multi-sentence practice instructions. Each email still includes its own answer and audio when available.

### Example: “chip in”
**Chip in** · Help pay

Say it: **CHIP in**

“I’ll chip in ten bucks for the cake.”

**▶ Hear it**

Say it your way.

For a review, add only the tiny cue “Help pay for a cake?” before the answer.

The example illustrates the format; it must not bypass the existing non-repetition checks.

## Partner accountability

### Daily experience
- Keep all emails optional to read. The commitment is **one five-minute English speaking practice per day**, not opening nine emails.
- Add a “Practise today” link to the compact emails and a small daily commitment panel in the app.
- Use already-saved phrases and sentence audio. Practise saying a phrase and making a personal sentence; no new AI evaluation or generated recordings.
- Offer an honest self-confirmation after practice. A timer, generated audio, or an email click alone must not be presented as proof of speaking. Let the learner and partner agree whether partner confirmation is also required.

### Commitment setup
Before activation, collect and confirm:
- The partner and their consent to receive money and minimal completion information.
- Currency, amount per missed day, an affordable weekly cap, selected practice days, deadline and timezone.
- What counts as completion, grace/cancellation rules, and how disputed misses are resolved.
- Provider fees and the exact supported payment method. Start in test mode; real money requires explicit activation by the learner and any recipient verification the service requires.

Do not assume an amount or activate a commitment just because this plan is approved.

### Financial safeguards
- No penalties for unopened emails, poor pronunciation, or missing an individual hourly message.
- No payment during a documented app outage or when completion evidence is uncertain; allow a correction window before settlement.
- Show a missed-day notice with the amount and reason before any money moves. Use learner-confirmed payments in the first version, not silent automatic debits.
- Apply the weekly cap before creating a payment. Pausing prevents future commitments; cancellation and any already-incurred obligation must follow the terms shown at activation.
- The app must not become an unlicensed wallet or escrow service. Do not disguise partner transfers as purchases of English lessons.
- Keep a clear ledger: practice complete, missed, disputed, payment awaiting confirmation, paid, failed, or refunded. A failed payment must not appear as paid.

### Provider feasibility gate
Verify a service that explicitly permits commitment-related person-to-person transfers for the learner's and partner's countries, currency, and recipient arrangement. Ordinary checkout availability does not establish this.

If a suitable service is confirmed, present its costs and verification requirements and request separate approval before connecting it. If none is available, stop the real-payment portion and report the limitation; do not silently replace the requested real payments with a pretend balance or self-managed pledge. The short-email improvements can still proceed independently.

## Cost and safety
- No pictures, image requests, new AI calls, or additional audio clips.
- Use the existing text-generation request to create more concrete situations; use existing fields for the email layout.
- Preserve all nine emails: 2:10 PM, then 3–10 PM Eastern, plus the unchanged 10:30 PM recap.
- Preserve the maximum of three new phrases daily, review selection, non-repetition checks, catch-up sends, private audio links, and delivery protections.
- Do not change stocks, Speaking Gym, quizzes, rewards, authentication, or other features.
- Keep financial accountability separate from existing email delivery, learning progress, and Speaking Gym completion or stock-email eligibility.

## Technical implementation and verification
- Adjust the existing new-phrase and review prompts for short, natural content, without adding response fields or database changes.
- Simplify the hourly email template using email-safe HTML and inline CSS. New phrases are visible immediately; review answers follow a short recall cue without relying on unsupported interactive reveal controls.
- Run existing English schedule, learning-plan, audio, and image-cost regression tests.
- Preview new and review emails on narrow and wide screens using saved sample content; check brevity, answer order, and audio-link preservation.
- Deploy only the changed hourly email function. Use the existing test-email control for an inbox check without advancing learning or schedules; distinguish confirmed provider acceptance from actual inbox receipt.

### Accountability implementation, after feasibility approval
- Add isolated commitment, daily check-in, and payment-ledger records with owner-scoped access; expose only explicitly consented information to the partner. No changes to existing learning tables are needed for this design.
- Validate commitments and deadlines server-side using the chosen timezone. Store immutable settlement evidence and protect payment creation and provider callbacks against duplicate processing.
- Keep credentials server-side and use provider-hosted payment and recipient setup. Implement payment code only after the supported service is connected and its rules are confirmed.
- Test agreed deadlines, weekly caps, completed-day exemptions, pauses, disputes/outages, unauthorized access, duplicate callbacks, failed payments, and refunds.
- Verify the full practice-to-payment ledger flow with signed-in test accounts and provider test payments on phone and desktop. Do not make a real transfer as an automated test.

## Delivery order
1. Confirm payment feasibility and present the result; hold all financial implementation if unsupported.
2. Shorten the English emails independently.
3. Build the daily-practice commitment and approved payment connection in test mode.
4. Review the exact amount, partner, cap, deadline, and terms with the learner before enabling real money.
