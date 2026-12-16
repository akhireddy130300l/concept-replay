import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/layouts/AppShell";
import { PageHeader } from "@/components/layouts/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Check, Headphones, Keyboard, RotateCcw, ShieldCheck, VolumeX } from "lucide-react";
import { buildPhoneticTiles, isPhoneticAnswer } from "@/lib/phoneticPractice";
import { challengeSchema, clearPracticeCache, readPracticeCache, writePracticeCache, type Challenge } from "@/lib/quickPracticeCache";

const UNLOCK_SHORTCUT_URL = "shortcuts://run-shortcut?name=UnlockInstagram";

class PracticeLoadError extends Error {
  constructor(message: string, public accessDenied = false) { super(message); }
}

async function loadChallenge(): Promise<Challenge | null> {
  const { data, error } = await supabase.functions.invoke("english-quick-practice", { body: { action: "latest" } });
  if (error) {
    let message = "Could not load your phrase. Try again in a moment.";
    if (error instanceof FunctionsHttpError) { try { message = (await error.context.json()).error || message; } catch { /* retain safe message */ } }
    throw new PracticeLoadError(message, error instanceof FunctionsHttpError && [401, 403].includes(error.context.status));
  }
  return data.challenge === null ? null : challengeSchema.parse(data.challenge);
}

function RecallCard({ challenge }: { challenge: Challenge }) {
  const tiles = useMemo(() => buildPhoneticTiles(challenge.pronunciation), [challenge.pronunciation]);
  const tileById = useMemo(() => new Map(tiles.map(tile => [tile.id, tile])), [tiles]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [attempts, setAttempts] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [complete, setComplete] = useState(false);
  const [message, setMessage] = useState("");

  const launchUnlockShortcut = () => { window.location.assign(UNLOCK_SHORTCUT_URL); };
  const addTile = (id: number) => {
    setSelectedIds(current => current.includes(id) ? current : [...current, id]);
    setMessage("");
  };
  const removeTile = (id: number) => {
    setSelectedIds(current => current.filter(selectedId => selectedId !== id));
    setMessage("");
  };
  const check = (event: React.FormEvent) => {
    event.preventDefault();
    if (selectedIds.length !== tiles.length) {
      setMessage("Use every sound piece before checking.");
      return;
    }
    if (isPhoneticAnswer(selectedIds, challenge.pronunciation)) {
      setComplete(true);
      setMessage(revealed ? "Correct order — nice review." : "Correct order — nice recall.");
      launchUnlockShortcut();
    } else {
      const count = attempts + 1;
      setAttempts(count);
      setSelectedIds([]);
      if (count >= 2) setRevealed(true);
      setMessage(count >= 2
        ? "Not quite. The full pronunciation is below; arrange the pieces once more."
        : "Not quite. Try a different sound order.");
    }
  };

  return <section aria-label="Phonetic unscrambling practice" className="rounded-3xl border border-border/60 bg-card/80 backdrop-blur-xl p-6 sm:p-8 shadow-xl space-y-6">
    <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
      <span className="inline-flex items-center gap-2"><VolumeX className="h-4 w-4" /> Silent by default</span>
      <span>{challenge.isPreviousDay ? "Earlier email · review" : "Latest email"}</span>
    </div>
    <div>
      <p className="text-xs font-semibold tracking-widest uppercase text-primary mb-3">Build the American sound</p>
      <h2 className="text-2xl sm:text-3xl leading-relaxed font-semibold tracking-tight break-words">{challenge.prompt ?? "Which phrase means this?"}</h2>
      <p className="mt-3 text-sm text-muted-foreground break-words">Hint: {challenge.hint}</p>
    </div>
    {!complete && <form onSubmit={check} className="space-y-5">
      <div>
        <div className="flex items-center justify-between gap-3 mb-2">
          <span className="text-sm font-medium">Your sound order</span>
          {selectedIds.length > 0 && <Button type="button" variant="ghost" size="sm" onClick={() => { setSelectedIds([]); setMessage(""); }}><RotateCcw /> Reset</Button>}
        </div>
        <div aria-label="Your sound order" className="min-h-20 rounded-2xl border border-border/70 bg-background/50 p-3 flex flex-wrap gap-2 items-center">
          {selectedIds.length === 0 && <p className="px-2 text-sm text-muted-foreground">Tap the pieces below in the order you say them.</p>}
          {selectedIds.map(id => {
            const tile = tileById.get(id);
            return tile ? <Button key={id} type="button" variant="secondary" onClick={() => removeTile(id)} aria-label={`Remove sound ${tile.text}`} className="h-11 min-w-14 px-4 text-base font-semibold">{tile.text}</Button> : null;
          })}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Tap a selected piece to move it back. CAPITALS carry the stress.</p>
      </div>
      <div>
        <span className="text-sm font-medium">Sound pieces</span>
        <div aria-label="Available sound pieces" className="mt-2 flex flex-wrap gap-2">
          {tiles.map(tile => <Button key={tile.id} type="button" variant="outline" onClick={() => addTile(tile.id)} disabled={selectedIds.includes(tile.id)} aria-label={`Add sound ${tile.text}`} className="h-12 min-w-16 px-5 text-lg font-semibold disabled:opacity-20">{tile.text}</Button>)}
        </div>
        {tiles.length === 0 && <p role="alert" className="mt-3 text-sm text-muted-foreground">Pronunciation pieces are unavailable for this phrase. Please practice from your original email.</p>}
      </div>
      <Button type="submit" disabled={tiles.length === 0 || selectedIds.length !== tiles.length} className="h-12 rounded-xl w-full"><Check /> Check answer</Button>
      <p className="text-xs text-muted-foreground">No typing, microphone, or new audio generation. A wrong order never opens your unlock Shortcut.</p>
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
    {complete ? <div className="space-y-3 border-t border-border/50 pt-5">
      <p className="font-medium flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-primary" /> Correct — opening UnlockInstagram</p>
      <p className="text-sm text-muted-foreground">If your iPhone asks, tap <strong>Open</strong>. Your Shortcut saves the time; this page cannot write practice.txt itself. Open Instagram yourself after it finishes.</p>
      <Button asChild className="h-12 rounded-xl w-full"><a href={UNLOCK_SHORTCUT_URL}>Open UnlockInstagram again</a></Button>
      <p className="text-xs text-muted-foreground">If the Shortcut did not run, your unlock time was not saved. This practice does not change scores, streaks, or stock emails.</p>
    </div> : <Button variant="ghost" className="text-muted-foreground" onClick={() => { setRevealed(true); setMessage("Read the pronunciation once, then arrange its pieces."); }}>I’m learning this — show the phrase</Button>}
    <p className="text-xs text-muted-foreground">Email saved {new Date(challenge.deliveredAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</p>
  </section>;
}

export default function EnglishQuickPractice() {
  const queryClient = useQueryClient();
  const [darkMode, setDarkMode] = useState(() => window.matchMedia("(prefers-color-scheme: dark)").matches);
  useEffect(() => {
    const preference = window.matchMedia("(prefers-color-scheme: dark)");
    const updateTheme = () => setDarkMode(preference.matches);
    updateTheme();
    preference.addEventListener("change", updateTheme);
    return () => preference.removeEventListener("change", updateTheme);
  }, []);
  const session = useQuery({ queryKey: ["quick-practice-session"], queryFn: async () => {
    const { data, error } = await supabase.auth.getSession(); if (error) throw error; return data.session;
  }, retry: false, gcTime: 0, staleTime: 0, refetchOnMount: "always" });
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      const previous = queryClient.getQueryData<{ user: { id: string } } | null>(["quick-practice-session"]);
      if (!nextSession || (previous && previous.user.id !== nextSession.user.id)) {
        clearPracticeCache();
        void queryClient.cancelQueries({ queryKey: ["english-quick-practice"] });
        queryClient.removeQueries({ queryKey: ["english-quick-practice"] });
      }
      queryClient.setQueryData(["quick-practice-session"], nextSession);
    });
    return () => subscription.unsubscribe();
  }, [queryClient]);
  const userId = session.data?.user.id;
  const practice = useQuery({ queryKey: ["english-quick-practice", userId], queryFn: async ({ signal }) => {
    try {
      const challenge = await loadChallenge();
      if (!signal.aborted) writePracticeCache(userId!, challenge);
      return challenge;
    } catch (error) {
      if (!signal.aborted && error instanceof PracticeLoadError && error.accessDenied) {
        clearPracticeCache(userId);
        queryClient.setQueryData(["english-quick-practice", userId], null);
      }
      throw error;
    }
  }, initialData: () => userId ? readPracticeCache(userId) : undefined, initialDataUpdatedAt: 0,
    enabled: Boolean(session.data), retry: false, staleTime: 0, refetchOnMount: "always",
    refetchOnWindowFocus: true, refetchOnReconnect: true });
  const accessDenied = practice.error instanceof PracticeLoadError && practice.error.accessDenied;
  const challenge = session.data && !accessDenied ? practice.data : null;
  const [copied, setCopied] = useState(false);
  useEffect(() => { document.title = "Quick English — Concept Replay"; }, []);
  const practiceUrl = `${window.location.origin}/english-quick-practice`;
  return <AppShell themeClass={darkMode ? "dark [color-scheme:dark]" : "[color-scheme:light]"}><div className="mx-auto max-w-2xl">
    <PageHeader eyebrow="A tiny pause. A real sound recall." title="Quick English" subtitle="Put the American sound pieces in order. Silent and public-friendly." />
    <div className="space-y-5">
      {session.isPending && <p role="status">Checking sign-in…</p>}
      {session.isError && <p role="alert">Could not check sign-in. Reload this page to try again.</p>}
      {session.isSuccess && !session.data && <section className="rounded-3xl bg-card border border-border p-6 space-y-3">
        <h2 className="text-xl font-semibold">Your English, privately</h2><p className="text-sm text-muted-foreground">Sign in here once in Safari to access your email phrases. No password or access key goes in Shortcuts.</p>
        <Button asChild><Link to="/auth?post_login_redirect=/english-quick-practice">Sign in to practice</Link></Button>
      </section>}
      {session.data && practice.isPending && <p role="status">Loading your latest phrase…</p>}
      {challenge && practice.isFetching && <p role="status" className="text-xs text-muted-foreground">Ready to practice. Checking for a newer phrase…</p>}
      {session.data && practice.isError && <section role="alert" className="rounded-2xl bg-card border border-border p-5 space-y-3"><p>{challenge ? "Could not check for a newer phrase. You can still practice the last saved phrase." : practice.error.message}</p><Button variant="outline" onClick={() => practice.refetch()}>Try loading again</Button></section>}
      {session.data && practice.isSuccess && !practice.data && <section className="rounded-2xl bg-card border border-border p-5"><h2 className="font-semibold">No delivered phrase yet</h2><p className="text-sm text-muted-foreground mt-2">Come back after your first English email. We won’t generate an extra lesson.</p></section>}
      {challenge && <RecallCard key={`${userId}:${challenge.id}`} challenge={challenge} />}
      <details className="rounded-2xl bg-card/60 border border-border/60 p-5">
        <summary className="cursor-pointer text-sm font-semibold flex items-center gap-2"><Keyboard className="h-4 w-4" /> Set up Instagram in Shortcuts</summary>
        <div className="mt-4 space-y-4 text-sm text-muted-foreground">
          <ol className="list-decimal pl-5 space-y-3">
            <li>Keep a separate Shortcut named <strong>UnlockInstagram</strong> with two actions: <strong>Current Date</strong>, then <strong>Save File</strong> to <strong>practice.txt</strong> with overwrite on. It must not open Instagram.</li>
            <li>Your <strong>When Instagram is Opened</strong> automation should only read <strong>practice.txt</strong>: stop if it was modified less than 15 minutes ago; otherwise open the practice address below. Do not save the date in this automation.</li>
            <li>On this page, arrange the sound pieces and tap <strong>Check answer</strong>. Only a correct order launches <strong>UnlockInstagram</strong>. If iOS asks, tap <strong>Open</strong>.</li>
            <li>After the Shortcut finishes, open Instagram yourself. A skipped or wrong answer leaves the timestamp unchanged.</li>
          </ol>
          <label className="block text-xs font-medium" htmlFor="shortcut-address">Practice address — use your live app, not an editor preview</label>
          <Input id="shortcut-address" readOnly value={practiceUrl} className="text-xs" />
          <Button variant="outline" onClick={async () => { try { await navigator.clipboard.writeText(practiceUrl); setCopied(true); } catch { setCopied(false); } }}>{copied ? "Address copied" : "Copy practice address"}</Button>
          <p>This is a voluntary practice pause, not a lock. You can cancel it or disable the automation. It checks saved sound order, not your pronunciation quality.</p>
          <p>Sound and the microphone stay off unless you choose the saved audio. Never use this while driving; disable the automation if it distracts you.</p>
          <a href="https://support.apple.com/guide/shortcuts/intro-to-automation-shortcuts-apd690170742/ios" target="_blank" rel="noreferrer" className="text-primary underline">Apple’s automation guide</a>
        </div>
      </details>
      <Link to="/dashboard" className="inline-block text-sm text-muted-foreground underline">Leave practice</Link>
    </div>
  </div></AppShell>;
}
