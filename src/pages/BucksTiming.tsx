import { useState } from 'react';
import { z } from 'zod';
import TimingStudy from './TimingStudy';

type Exit = {
  name: string; status: 'sold' | 'scheduled' | 'waiting' | 'missing';
  at: string; price: number | null; net: number | null; reason: string;
};
type Snapshot = {
  symbol: string; day: string; through: string; final: boolean;
  evaluated: number; sessions: number; rows: Exit[];
};
const names = ['Open','Close','Technical','Forest + news'];
const labels = ['Opening price','Closing price','10-minute reversal','Random forest + news'];
const tabs = ['Today','Comparison','Historical research','Performance'];
const dollars = (v: number | null) => v == null ? '—' : '$' + v.toFixed(4);
const etDay = () => new Intl.DateTimeFormat('sv-SE', {timeZone:'America/New_York'}).format(new Date());

const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const entry = z.object({
  name:z.enum(['Open','Close','Technical','Forest + news']),
  status:z.enum(['sold','scheduled','waiting','missing']), at:clock,
  price:z.number().positive().nullable(), net:z.number().positive().nullable(), reason:z.string().max(120)
}).strict().refine(r => (r.status === 'sold') === (r.price !== null) &&
  (r.status === 'sold') === (r.net !== null));
const checkpoint = z.object({
  through:clock, evaluated:z.number().int().min(0).max(78),
  rows:z.array(entry).length(4).refine(rows=>rows.every((r,i)=>r.name===names[i]))
}).strict();
const schema = checkpoint.extend({
  symbol:z.string().regex(/^[A-Z]{1,5}$/), day:z.string().date(), final:z.boolean(),
  sessions:z.number().int().positive(), history:z.array(checkpoint).max(7)
}).strict();

export function parseReplay(text:string):Snapshot[] {
  const {history,...latest}=schema.parse(JSON.parse(text));
  const records=[...history.map(h=>({...latest,...h,final:false})),latest];
  const sold = new Map<string,Exit>();
  let through = '';
  for (const r of records) {
    if (r.through <= through) throw Error('Invalid order');
    through=r.through;
    for (const x of r.rows) {
      const prev=sold.get(x.name);
      if (prev && (x.at!==prev.at || x.price!==prev.price || x.net!==prev.net)) throw Error('Duplicate sale');
      if (x.status==='sold') {
        if (x.at>through || Math.abs(x.net! - x.price! * .99925) > .000001) throw Error('Invalid price');
        sold.set(x.name,x);
      }
    }
  }
  return records;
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
  return <TimingView key={experiment} experiment={experiment}/>;
}

function TimingView({experiment}:{experiment?:string}) {
  const [tab,setTab]=useState(0);
  const [all,setAll]=useState<Snapshot[]>([]);
  const [input,setInput]=useState('');
  const [error,setError]=useState(false);
  const [selected,setSelected]=useState('');
  function add() {
    try {
      const rows=parseReplay(input);
      const {day,symbol}=rows[0];
      setAll(prev=>[...prev.filter(r=>r.day!==day || r.symbol!==symbol),...rows]
        .sort((a,b)=>(a.day+a.through).localeCompare(b.day+b.through)));
      setSelected(symbol);
      setDate(day);
      setError(false);
      setInput('');
      setTab(0);
    } catch { setError(true); }
  }
  const sameStock=all.filter(r=>r.symbol===selected);
  const last=sameStock.at(-1);
  const today=etDay();
  const [date,setDate]=useState('');
  const dateShown = date || today;
  const records=sameStock.filter(r=>r.day===dateShown);
  return <>
    <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-muted p-1 sm:grid-cols-4">
      {tabs.map((t,i)=><button key={t} type="button" aria-pressed={tab===i} onClick={()=>{setTab(i);if(i===0)setDate(today)}}
        className={'rounded-lg px-2 py-2 text-xs font-medium sm:text-sm '+(tab===i?'bg-background shadow-sm':'text-muted-foreground')}>{t}</button>)}
    </div>
    {tab===2 ? <TimingStudy/> : <section className="glass-card p-4 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">{last?.symbol ?? 'Swing research'} · {tab===0 && dateShown!==today ? 'Replay' : tabs[tab]}</h2>
        {all.length>0 && <select aria-label="Stock" className="rounded-md bg-muted p-2" value={selected} onChange={event=>{setSelected(event.target.value);setDate('')}}>
          {[...new Set(all.map(r=>r.symbol))].map(symbol=><option key={symbol}>{symbol}</option>)}
        </select>}
      </div>
      {experiment && <details className="my-4 rounded-xl border border-border p-3" open={!last}>
        <summary className="cursor-pointer font-medium">Import replay</summary>
        <p className="my-2 text-sm">Open a completed <a className="text-primary underline" target="_blank" rel="noreferrer" href="https://github.com/akhireddy130300l/bucks-private-runner/actions/workflows/seller-checkpoints.yml">GitHub checkpoint</a>. Copy the JSON block from its summary. One closing report covers the whole day.</p>
        <textarea className="w-full rounded-lg border bg-background p-2 font-mono text-xs" aria-label="Checkpoint JSON"
          value={input} onChange={event=>setInput(event.target.value)} maxLength={50000} placeholder="Paste checkpoint JSON here" />
        <button type="button" disabled={!input.trim()} onClick={add} className="rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground disabled:opacity-50">Import replay</button>
        {error && <p role="alert">Invalid replay. Copy the complete JSON block from the Actions summary.</p>}
        <p className="mt-2 text-xs text-muted-foreground">Local to this view. Leaving Timing or refreshing clears imports. Import multiple dates to compare performance.</p>
      </details>}
      <p className="mb-4 mt-2 text-sm text-muted-foreground">Each strategy starts with its own virtual share held overnight. It can sell once. A later check can revise the replay without creating another sale. No portfolio orders.</p>
      {last && <p className="mb-4 rounded-xl bg-muted p-3 text-sm">Latest imported {last.final?'closing':'partial'} replay · {last.day} through {last.through} ET · IEX · {last.evaluated} checks · {last.sessions} training sessions</p>}
      {tab===0 && last && <select className="mb-3 rounded-lg bg-muted p-2" aria-label="Replay date" value={dateShown} onChange={e=>setDate(e.target.value)}>
        {[...new Set([today,...sameStock.map(r=>r.day)])].map(d=><option value={d} key={d}>{d===today?'Today · ':''}{d}</option>)}
      </select>}
      {!experiment ? <p>Set up a Bucks experiment to view its checkpoints.</p>
        : tab===0 && !records.length ? <p>No checkpoints imported for {dateShown} ET yet. The first weekday check is scheduled for 9:38 AM ET.</p>
        : !last ? <p>Import a checkpoint to see results.</p>
        : tab===0 ? <Timeline records={records}/> : tab===1 ? <Comparison last={last}/> : <Performance records={sameStock}/>}
      <p className="mt-5 text-xs text-muted-foreground">Periodic five-minute bar replays · All times Eastern · 0.075% simulated cost. Earlier times are reconstructed from the imported replay. Historical research uses a separate sample.</p>
    </section>}
  </>;
}
