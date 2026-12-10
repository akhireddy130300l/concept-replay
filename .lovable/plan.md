# Picture-free English emails: Read less, hear more

## Recommendation
Use a tiny phrase card and the existing sentence audio instead of pictures or longer stories. Aim for roughly 30–40 words of learning content per email, excluding the subject and audio-button label. No method guarantees remembering a phrase after one exposure.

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

## Cost and safety
- No pictures, image requests, new AI calls, or additional audio clips.
- Use the existing text-generation request to create more concrete situations; use existing fields for the email layout.
- Preserve all nine emails: 2:10 PM, then 3–10 PM Eastern, plus the unchanged 10:30 PM recap.
- Preserve the maximum of three new phrases daily, review selection, non-repetition checks, catch-up sends, private audio links, and delivery protections.
- Do not change stocks, Speaking Gym, quizzes, rewards, authentication, or other features.

## Technical implementation and verification
- Adjust the existing new-phrase and review prompts for short, natural content, without adding response fields or database changes.
- Simplify the hourly email template using email-safe HTML and inline CSS. New phrases are visible immediately; review answers follow a short recall cue without relying on unsupported interactive reveal controls.
- Run existing English schedule, learning-plan, audio, and image-cost regression tests.
- Preview new and review emails on narrow and wide screens using saved sample content; check brevity, answer order, and audio-link preservation.
- Deploy only the changed hourly email function. Use the existing test-email control for an inbox check without advancing learning or schedules; distinguish confirmed provider acceptance from actual inbox receipt.
