# Phonetic Quick English

## What changes
- Replace typed and dictated answers on Quick English with tappable pronunciation pieces, using the existing saved pronunciation text.
- Split hyphens and spaces into sound units, scramble the exact units without distractors, and let the learner tap selected units to move them back.
- Keep a clear Check answer button. Wrong or incomplete answers stay locked; only the exact sound order completes the exercise.
- On a correct answer, launch `shortcuts://run-shortcut?name=UnlockInstagram` and show a manual fallback button. The page must not claim the timestamp was saved: iOS may ask permission, and the user's one-action Shortcut performs the actual write.
- Preserve the existing delivered phrase, sentence, private audio, reveal help, authentication, feature access, and read-only backend behavior.

## Technical work
- Add pure pronunciation-token and answer-order helpers with stable IDs for repeated sounds.
- Update only the Quick English page and its focused tests; no email generation, database, stock, scoring, streak, or schedule changes.
- Update the iPhone instructions for the read-only Instagram automation and the separate one-action `UnlockInstagram` Shortcut.
- Test splitting, scrambling without added/lost pieces, duplicate sounds, incomplete/wrong/correct order, and the empty-pronunciation guard.
- Verify desktop and phone-sized flows with sample data, including no Shortcut launch on a wrong answer and a launch attempt only after a correct answer. A physical iPhone and real saved timestamp still require the owner's device check.
