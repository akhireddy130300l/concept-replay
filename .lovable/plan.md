# Picture-free English emails: Scene → Phrase → Use

## Recommendation
Replace pictures with a short, concrete moment the learner can imagine, followed by one natural sentence and a personal speaking cue. This can make expressions easier to understand and practise without image-generation costs. No method guarantees remembering a phrase after one exposure.

## What is already there
The current hourly email already includes a situation-first recall prompt, the expression, pronunciation, plain meaning, one example sentence, and an audio link when available. Pictures are disabled. Improve these existing elements rather than adding another long lesson.

## Email changes
1. **A memorable text scene:** Make the situation concrete and brief—one everyday moment with a clear reason to speak. Avoid abstract explanations, forced jokes, and revealing the target phrase before the answer.
2. **A compact answer:** Show the expression, its simple meaning, and the natural example together. Keep pronunciation and the existing sentence audio.
3. **Personal use:** End with one short cue: “Think of someone you could say this to. Say your version without looking.” No recording, quiz, or scoring required.
4. **Different emphasis for new vs review:** New emails introduce the phrase clearly. Reviews ask the learner to retrieve the familiar phrase in a fresh scene before seeing the answer. Keep both self-contained for missed emails.

### Example: “chip in”
**Scene:** Your coworkers are buying a birthday cake. You want to help pay. What would you say?

**Answer below:**
- **Chip in** — contribute some money or help.
- “I can chip in ten bucks for the cake.”
- Existing pronunciation hint and sentence audio.
- **Your turn:** Think of something you could help pay for. Say your own sentence.

The example illustrates the format; it must not bypass the existing non-repetition checks.

## Cost and safety
- No pictures, image requests, new AI calls, or additional audio clips.
- Use the existing text-generation request to create more concrete situations; use existing fields for the email layout.
- Preserve all nine emails: 2:10 PM, then 3–10 PM Eastern, plus the unchanged 10:30 PM recap.
- Preserve the maximum of three new phrases daily, review selection, non-repetition checks, catch-up sends, private audio links, and delivery protections.
- Do not change stocks, Speaking Gym, quizzes, rewards, authentication, or other features.

## Technical implementation and verification
- Adjust the existing new-phrase and review prompts, without adding response fields or database changes.
- Simplify the hourly email template using email-safe HTML and inline CSS; keep the answer below the recall prompt rather than relying on unsupported interactive reveal controls.
- Run existing English schedule, learning-plan, audio, and image-cost regression tests.
- Preview new and review emails on narrow and wide screens using saved sample content; check answer order and audio-link preservation.
- Deploy only the changed hourly email function. Use the existing test-email control for an inbox check without advancing learning or schedules; distinguish confirmed provider acceptance from actual inbox receipt.
