import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/layouts/AppShell";
import { PageHeader } from "@/components/layouts/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Check, Headphones, Keyboard, Mic, ShieldCheck, VolumeX } from "lucide-react";
import { isPracticeAnswer } from "../../supabase/functions/_shared/english-quick-practice";

type Challenge = { id: string; phrase: string; hint: string; pronunciation: string; prompt: string | null;
  sentence: string; deliveredAt: string; learningDate: string; isPreviousDay: boolean; audioUrl: string | null };
type Recognition = { lang: string; continuous: boolean; interimResults: boolean; start: () => void; abort: () => void;
  onresult: (event: { results: { [index: number]: { [index: number]: { transcript: string } } } }) => void;
  onerror: (event: { error: string }) => void; onend: () => void };
type SpeechWindow = Window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };

async function loadChallenge(): Promise<Challenge | null> {
  const { data, error } = await supabase.functions.invoke("english-quick-practice", { body: { action: "latest" } });
  if (error) {
    let message = "Could not load your phrase. Try again in a moment.";
    if (error instanceof FunctionsHttpError) { try { message = (await error.context.json()).error || message; } catch { /* retain safe message */ } }
    throw new Error(message);
  }
  return data.challenge;
}
function RecallCard({ challenge }: { challenge: Challenge }) {
  const [answer, setAnswer] = useState("");
  const [attempts, setAttempts] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [complete, setComplete] = useState(false);
  const [message, setMessage] = useState("");
  const [listening, setListening] = useState(false);
  const speech = useRef<Recognition | null>(null);
  const supported = Boolean((window as SpeechWindow).SpeechRecognition || (window as SpeechWindow).webkitSpeechRecognition);
  useEffect(() => {
    const stop = () => { if (document.hidden) { speech.current?.abort(); setListening(false); } };
    document.addEventListener("visibilitychange", stop);
    return () => { document.removeEventListener("visibilitychange", stop); speech.current?.abort(); };
  }, []);
  const dictate = () => {
    if (listening) { speech.current?.abort(); setListening(false); return; }
    const Ctor = (window as SpeechWindow).SpeechRecognition || (window as SpeechWindow).webkitSpeechRecognition;
    if (!Ctor) return;
    const recognition = new Ctor(); speech.current = recognition;
    recognition.lang = "en-US"; recognition.continuous = false; recognition.interimResults = false;
    recognition.onresult = event => { setAnswer(event.results[0][0].transcript.slice(0, 255)); setMessage("Check the transcript, then check your answer."); };
    recognition.onerror = () => { setMessage("Voice input is unavailable. Type instead, or use your keyboard microphone."); setListening(false); };
    recognition.onend = () => setListening(false);
    try { recognition.start(); setListening(true); setMessage("Listening… say only the missing phrase."); }
    catch { setMessage("Could not start voice input. You can still type."); setListening(false); }
  };
  const check = (event: React.FormEvent) => {
    event.preventDefault();
    if (!answer.trim()) return;
    speech.current?.abort(); setListening(false);
    if (isPracticeAnswer(answer, challenge.phrase)) {
      setComplete(true); setMessage(revealed ? "Reviewed — nice work." : "Recalled — nice work.");
    } else {
      const count = attempts + 1; setAttempts(count);
      if (count >= 2) { setRevealed(true); setMessage("Let’s learn it together. Say or type the phrase shown below."); }
      else setMessage("Not quite. Try the whole phrase. You can edit a misheard transcript.");
    }
  };
  return <section aria-label="Missing-word practice" className="rounded-3xl border border-border/60 bg-card/80 backdrop-blur-xl p-6 sm:p-8 shadow-xl space-y-6">
    <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
      <span className="inline-flex items-center gap-2"><VolumeX className="h-4 w-4" /> Silent by default</span>
      <span>{challenge.isPreviousDay ? "Earlier email · review" : "Latest email"}</span>
    </div>
    <div>
      <p className="text-xs font-semibold tracking-widest uppercase text-primary mb-3">Recall before you scroll</p>
      <h2 className="text-2xl sm:text-3xl leading-relaxed font-semibold tracking-tight break-words">{challenge.prompt ?? "Which phrase means this?"}</h2>
      <p className="mt-3 text-sm text-muted-foreground break-words">Hint: {challenge.hint}</p>
    </div>
    {!complete && <form onSubmit={check} className="space-y-3">
      <label htmlFor="phrase-answer" className="text-sm font-medium">Missing phrase</label>
      <Input id="phrase-answer" value={answer} onChange={e => setAnswer(e.target.value)} maxLength={255}
        autoComplete="off" autoCorrect="off" spellCheck={false} placeholder="Type, or use your keyboard mic" className="h-14 rounded-xl text-base" />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={!answer.trim()} className="h-12 rounded-xl flex-1"><Check /> Check answer</Button>
        {supported && <Button type="button" variant="outline" onClick={dictate} className="h-12 rounded-xl"><Mic />{listening ? "Stop listening" : "Use voice"}</Button>}
      </div>
      <p className="text-xs text-muted-foreground">Voice is optional. Nothing records until you ask. Your device or browser may process dictation.</p>
    </form>}
    <div role="status" aria-live="polite" className="text-sm">{message}</div>
    {(revealed || complete) && <div className="rounded-2xl bg-primary/5 border border-primary/20 p-5 space-y-2">
      <div className="text-2xl font-semibold text-primary break-words">{challenge.phrase}</div>
      <p className="text-sm text-muted-foreground">Say it: {challenge.pronunciation}</p>
      <p className="text-base break-words">“{challenge.sentence}”</p>
      {challenge.audioUrl && <div className="pt-3"><p className="text-xs text-muted-foreground mb-2 flex items-center gap-2"><Headphones className="h-4 w-4" /> Optional: hear the original sentence</p>
        <audio aria-label="Original sentence audio" controls preload="none" src={challenge.audioUrl} className="w-full" /></div>}
      {!challenge.audioUrl && <p className="text-xs text-muted-foreground">Recording unavailable. You can still practice the phrase.</p>}
    </div>}
    {complete ? <div className="space-y-2 border-t border-border/50 pt-5">
      <p className="font-medium flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-primary" /> Practiced for this visit</p>
      <p className="text-sm text-muted-foreground">Return to Instagram using the app switcher. This avoids opening it again and triggering another check.</p>
      <p className="text-xs text-muted-foreground">This quick practice does not change your scores, streaks, or stock emails.</p>
    </div> : <Button variant="ghost" className="text-muted-foreground" onClick={() => { setRevealed(true); setMessage("Read it once, then say or type the phrase."); }}>I’m learning this — show the phrase</Button>}
    <p className="text-xs text-muted-foreground">Email saved {new Date(challenge.deliveredAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</p>
  </section>;
}
export default function EnglishQuickPractice() {
  const session = useQuery({ queryKey: ["quick-practice-session"], queryFn: async () => {
    const { data, error } = await supabase.auth.getSession(); if (error) throw error; return data.session;
  }, retry: false });
  const practice = useQuery({ queryKey: ["english-quick-practice", session.data?.user.id], queryFn: loadChallenge,
    enabled: Boolean(session.data), retry: false, staleTime: 60_000, refetchOnWindowFocus: false });
  const [copied, setCopied] = useState(false);
  useEffect(() => { document.title = "Quick English — Concept Replay"; }, []);
  const practiceUrl = `${window.location.origin}/english-quick-practice`;
  return <AppShell><div className="mx-auto max-w-2xl">
    <PageHeader eyebrow="A tiny pause. A real recall." title="Quick English" subtitle="One missing phrase. Type in public; use voice when you choose." />
    <div className="space-y-5">
      {session.isPending && <p role="status">Checking sign-in…</p>}
      {session.isError && <p role="alert">Could not check sign-in. Reload this page to try again.</p>}
      {session.isSuccess && !session.data && <section className="rounded-3xl bg-card border border-border p-6 space-y-3">
        <h2 className="text-xl font-semibold">Your English, privately</h2><p className="text-sm text-muted-foreground">Sign in here once in Safari to access your email phrases. No password or access key goes in Shortcuts.</p>
        <Button asChild><Link to="/auth?post_login_redirect=/english-quick-practice">Sign in to practice</Link></Button>
      </section>}
      {session.data && practice.isPending && <p role="status">Loading your latest phrase…</p>}
      {practice.isError && <section role="alert" className="rounded-2xl bg-card border border-border p-5 space-y-3"><p>{practice.error.message}</p><Button variant="outline" onClick={() => practice.refetch()}>Try loading again</Button></section>}
      {practice.isSuccess && !practice.data && <section className="rounded-2xl bg-card border border-border p-5"><h2 className="font-semibold">No delivered phrase yet</h2><p className="text-sm text-muted-foreground mt-2">Come back after your first English email. We won’t generate an extra lesson.</p></section>}
      {practice.data && <RecallCard key={practice.data.id} challenge={practice.data} />}
      <details className="rounded-2xl bg-card/60 border border-border/60 p-5">
        <summary className="cursor-pointer text-sm font-semibold flex items-center gap-2"><Keyboard className="h-4 w-4" /> Set up Instagram in Shortcuts</summary>
        <div className="mt-4 space-y-4 text-sm text-muted-foreground">
          <ol className="list-decimal pl-5 space-y-3">
            <li>Open this page in Safari on your live app address and sign in.</li>
            <li>Edit your existing <strong>When Instagram is Opened</strong> automation. Remove <strong>Speak Text</strong> so it stops playing aloud.</li>
            <li>Add <strong>URL</strong> with the address below, then <strong>Open URLs</strong>. Keep <strong>Run Immediately</strong> selected if your iPhone offers it.</li>
            <li>Open Instagram to test. When Safari opens, answer the missing phrase. Use the app switcher to return to Instagram.</li>
          </ol>
          <label className="block text-xs font-medium" htmlFor="shortcut-address">Practice address — use your live app, not an editor preview</label>
          <Input id="shortcut-address" readOnly value={practiceUrl} className="text-xs" />
          <Button variant="outline" onClick={async () => { try { await navigator.clipboard.writeText(practiceUrl); setCopied(true); } catch { setCopied(false); } }}>{copied ? "Address copied" : "Copy practice address"}</Button>
          <p>This is a voluntary practice pause, not a lock. You can cancel it or disable the automation. It checks the phrase, not your pronunciation.</p>
          <p>Safari cannot reliably detect headphones, silent mode, or who is nearby. Sound and the microphone stay off until you choose them. Never use this while driving; disable the automation if it distracts you.</p>
          <a href="https://support.apple.com/guide/shortcuts/intro-to-automation-shortcuts-apd690170742/ios" target="_blank" rel="noreferrer" className="text-primary underline">Apple’s automation guide</a>
        </div>
      </details>
      <Link to="/dashboard" className="inline-block text-sm text-muted-foreground underline">Leave practice</Link>
    </div>
  </div></AppShell>;
}
