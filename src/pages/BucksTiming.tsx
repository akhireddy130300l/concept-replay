import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import TimingStudy from './TimingStudy';

type Exit = {
  name: string; status: 'sold' | 'scheduled' | 'waiting' | 'missing';
  at: string; price: number | null; net: number | null; reason: string;
};
type Snapshot = {
  symbol: string; day: string; through: string; received: string; final: boolean;
  evaluated: number; sessions: number; rows: Exit[];
};
const names = ['Open','Close','Technical','Forest + news'];
const labels = ['Opening price','Closing price','10-minute reversal','Random forest + news'];
const tabs = ['Today','Comparison','Historical research','Performance'];
const dollars = (v: number | null) => v == null ? '—' : '$' + v.toFixed(4);
const etDay = () => new Intl.DateTimeFormat('sv-SE', {timeZone:'America/New_York'}).format(new Date());

async function loadReports(): Promise<Snapshot[]> {
  const {data} = await supabase.auth.getSession();
  if (!data.session) throw Error('Session expired');
  const response = await fetch('/api/bucks-timing', {
    headers:{Authorization:'Bearer ' + data.session.access_token}, cache:'no-store', redirect:'error'
  });
  if (!response.ok) throw Error('Reports unavailable');
  return (await response.json()).records;
}

function Comparison({last}:{last:Snapshot}) {
  const close = last.rows.find(r => r.name === 'Close')?.net;
  return <div className="grid gap-3 sm:grid-cols-2">
    {last.rows.map(r => <article key={r.name} className="rounded-xl border border-border/70 p-4">
      <h4 className="font-medium">{labels[names.indexOf(r.name)]}</h4>
      <p className="my-2 text-xl font-semibold tabular-nums">
        {r.status === 'sold' ? dollars(r.net) : r.status === 'scheduled' ? 'Exit scheduled' : r.status === 'waiting' ? 'Waiting' : 'Price missing'}
      </p>
      <p className="text-xs text-muted-foreground">{r.status === 'sold' ? 'Net per share · Sold once at ' + r.at + ' ET · Gross ' + dollars(r.price)
        : r.status === 'waiting' ? 'No signal yet' : r.at + ' ET'}</p>
      <p className="mt-2 text-xs">{r.reason}</p>
      {close != null && r.net != null && r.name !== 'Close' &&
        <p className="mt-2 text-sm">{r.net >= close ? '+' : '−'}{dollars(Math.abs(r.net-close))} vs close</p>}
    </article>)}
  </div>;
}

function Timeline({records}:{records:Snapshot[]}) {
  return <div className="space-y-3">{names.map((name,index) => {
    const exits = records.map(r=>({through:r.through, exit:r.rows.find(x=>x.name===name)!}));
    const first = exits.find(x=>x.exit.status==='sold');
    return <article key={name} className="rounded-xl border border-border/70 p-4">
      <h4 className="mb-3 font-semibold">{labels[index]}</h4>
      {exits.map(({exit,through}) => {
        const sold = exit.status === 'sold';
        const changed = sold && first && (first.exit.at !== exit.at || first.exit.price !== exit.price);
        return <div key={through} className="flex gap-3 border-t border-border/50 py-2 text-sm">
          <span className="tabular-nums text-muted-foreground">{through}</span>
          <span className={sold && first?.through === through ? 'font-semibold text-primary' : ''}>
            {sold ? first?.through === through ? 'Sold once at ' + exit.at + ' · ' + dollars(exit.price)
              : changed ? 'Replay revised to ' + exit.at + ' · ' + dollars(exit.price) : 'Already sold · no new sale'
              : exit.status === 'scheduled' ? 'Scheduled for ' + exit.at + ' · awaiting price'
              : exit.status === 'missing' ? 'No price available' : 'Waiting for signal'}
          </span>
        </div>;
      })}
    </article>;
  })}</div>;
}

function Performance({records}:{records:Snapshot[]}) {
  const finals = records.filter(r=>r.final && r.rows.every(x=>x.status==='sold' && x.net!=null));
  if (!finals.length) return <p>No complete closing comparisons yet.</p>;
  return <>
    <p className="mb-4 text-sm">One result per complete session · {finals.length} session(s). A win means a higher net sale price than the close. Ties count separately.</p>
    {names.map((name,i)=>{
      const diffs = finals.map(f=>f.rows.find(r=>r.name===name)!.net! - f.rows.find(r=>r.name==='Close')!.net!);
      const avg = diffs.reduce((a,b)=>a+b,0)/diffs.length;
      return <div key={name} className="flex flex-wrap justify-between gap-2 border-t border-border/60 py-3 text-sm">
        <strong>{labels[i]}</strong>
        <span>{i===1 ? 'Reference' : diffs.filter(d=>d>0).length + ' wins · ' + diffs.filter(d=>d===0).length +
          ' ties · ' + (avg>=0?'+':'−') + dollars(Math.abs(avg)) + ' average per share'}</span>
      </div>;
    })}
    <p className="mt-3 text-xs text-muted-foreground">These are simulated price differences. They do not measure forecast accuracy or portfolio profit.</p>
  </>;
}

export default function BucksTiming({experiment}:{experiment?:string}) {
  const [tab,setTab]=useState(0);
  const query=useQuery({queryKey:['timing-reports',experiment],queryFn:loadReports,
    enabled:!!experiment && tab!==2,refetchInterval:300000,retry:1});
  const all=query.data ?? [];
  const last=all.at(-1);
  const today=etDay();
  const sameStock=all.filter(r=>r.symbol===last?.symbol);
  const records=sameStock.filter(r=>r.day===today);
  return <>
    <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-muted p-1 sm:grid-cols-4">
      {tabs.map((t,i)=><button key={t} type="button" aria-pressed={tab===i} onClick={()=>setTab(i)}
        className={'rounded-lg px-2 py-2 text-xs font-medium sm:text-sm '+(tab===i?'bg-background shadow-sm':'text-muted-foreground')}>{t}</button>)}
    </div>
    {tab===2 ? <TimingStudy/> : <section className="glass-card p-4 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">{last?.symbol ?? 'Swing research'} · {tabs[tab]}</h2>
        {experiment && <button type="button" className="text-sm text-primary" disabled={query.isFetching}
          onClick={()=>query.refetch()}>{query.isFetching?'Updating…':'Refresh results'}</button>}
      </div>
      <p className="mb-4 mt-2 text-sm text-muted-foreground">Each strategy starts with its own virtual share held overnight. It can sell once. A later check can revise the replay without creating another sale. No portfolio orders.</p>
      {last && <p className="mb-4 rounded-xl bg-muted p-3 text-sm">Latest {last.final?'closing':'partial'} replay · {last.day} through {last.through} ET · IEX · {last.evaluated} checks · {last.sessions} training sessions</p>}
      {!experiment ? <p>Set up a Bucks experiment to view its checkpoints.</p> : query.isError ? <p role="alert">Unable to refresh private timing data. Try again or check GitHub Actions.</p>
        : query.isPending ? <p>Loading checkpoints…</p>
        : tab===0 && !records.length ? <p>No checkpoints received for {today} ET yet. The first weekday check is scheduled for 9:38 AM ET.</p>
        : !last ? <p>Waiting for the first checkpoint.</p>
        : tab===0 ? <Timeline records={records}/> : tab===1 ? <Comparison last={last}/> : <Performance records={sameStock}/>}
      <p className="mt-5 text-xs text-muted-foreground">Periodic five-minute bar replays · All times Eastern · 0.075% simulated cost. Recent results are cached and can expire. Historical research uses a separate sample.</p>
    </section>}
  </>;
}
