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
const tabs = ['Today','Comparison','Historical research','Performance','Swing study'];
const dollars = (v: number | null) => v == null ? '—' : '$' + v.toFixed(4);
const etDay = () => new Intl.DateTimeFormat('sv-SE', {timeZone:'America/New_York'}).format(new Date());

type Vote = {
  leader:string|null; share:number; selectors:number; sessions:number; trades:number;
  action:'BUY'|'HOLD'|'EXIT'|'CASH'; symbol:string|null; reason:string; value:number;
  chosen:string|null; policy:string; timing:string;
  fill:null|{side:string; symbol:string; price:number; at:string; method:string};
};
type SwingReport = {day:string; vote?:Vote; arm?:{inception:string; shares:number; initial:number; movement:number; fee:number; net:number}; rows:Array<{
  timing?:string; model:string; policy:string; symbol:string|null; age:number; action:'BUY'|'HOLD'|'EXIT'|'CASH';
  reason:string; value:number; trades:number; news:number|null; outlook:number|null; allocation:number;
  fill:null|{side:string; symbol:string; price:number; at:string; method:string};
}>};

function Swing({report}:{report:SwingReport|null}) {
  const [policy,select]=useState('Adaptive + news');
  const [timing,setTiming]=useState('Random forest');
  if (!report) return <p>Waiting for the first private evening summary.</p>;
  const arm=report.arm;
  const options=Array.from(new Set(report.rows.map(r=>r.timing ?? 'Random forest')));
  const group=report.rows.filter(r=>(r.timing ?? 'Random forest')===timing);
  const rows=group.filter(r=>r.policy===policy);
  const baseline=report.rows.filter(r=>(r.timing ?? 'Random forest')==='Random forest' && r.policy===policy);
  const mean=(items:typeof rows)=>items.reduce((sum,r)=>sum+r.value,0)/items.length;
  return <>
    <p className="my-3 text-sm">Session ending {report.day} · 11 selectors × 5 holding rules × {options.length} timing {options.length===1?'method':'methods'} · {report.rows.length} accounts. Each account is a separate comparison. These balances never add to your portfolio.</p>
    {arm ? <section className="mb-4 rounded-xl border p-4 text-sm">
      <h3 className="font-medium">Starting investment · {arm.shares.toFixed(6)} ARM shares · {arm.inception}</h3>
      <dl className="my-3 grid grid-cols-2 gap-3 tabular-nums md:grid-cols-4">
        {([['Starting value',arm.initial],['ARM price change',arm.movement],['Sale cost',-arm.fee],['Net per account',arm.net]] as const).map(([label,value])=>
          <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="font-semibold">{value.toFixed(2)} Bucks</dd></div>)}
      </dl>
      <p className="text-xs text-muted-foreground">Each strategy uses a virtual copy of the original sale proceeds. The sale cost is included once.</p>
    </section> : <p className="mb-3 text-sm">Legacy comparison · awaiting ARM-based balances.</p>}
    {options.length>1 && <section className="mb-5 rounded-xl border p-4 text-sm">
      <label className="flex flex-wrap items-center gap-3 font-medium">Entry and exit timing
        <select className="rounded-lg border bg-background px-3 py-2" value={timing} onChange={e=>setTiming(e.target.value)}>
          {options.map(t=><option key={t}>{t}</option>)}
        </select>
      </label>
      <p className="mt-2 text-xs text-muted-foreground">Each method uses the same stock picks and holding rules. Forest + news adjusts forecasts with headline keywords when available. The ensemble uses the median of nine price models.</p>
      <details className="mt-3"><summary className="cursor-pointer">Compare timing methods · {policy}</summary>
        <div className="overflow-x-auto"><table className="mt-3 w-full text-left text-xs tabular-nums">
          <thead><tr><th>Method</th><th>Mean Bucks</th><th>Vs. forest</th><th>Sales</th></tr></thead>
          <tbody>{options.map(t=>{
            const accounts=report.rows.filter(r=>r.policy===policy && r.timing===t);
            const delta=mean(accounts)-mean(baseline);
            return <tr key={t} className={t===timing?'bg-primary/5 font-medium':'border-t'}>
              <td className="py-2">{t}</td><td>{mean(accounts).toFixed(4)}</td>
              <td>{delta>0?'+':''}{delta.toFixed(4)}</td><td>{accounts.reduce((n,r)=>n+r.trades,0)}</td>
            </tr>;
          })}</tbody>
        </table></div>
        <p className="mt-2 text-xs text-muted-foreground">Each mean covers 11 accounts. Results include simulated costs. Early differences can be due to chance.</p>
      </details>
    </section>}
    <p className="mb-2 text-xs text-muted-foreground">Select a holding rule to inspect its 11 accounts. Each card shows their average balance after simulated costs.</p>
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
      {['5 sessions','10 sessions','20 sessions','Adaptive','Adaptive + news'].map(p=>{
        const average=mean(group.filter(r=>r.policy===p));
        return <button type="button" key={p} aria-pressed={policy===p} onClick={()=>select(p)}
          className={'rounded-xl border p-3 text-left text-xs '+(policy===p?'border-primary bg-primary/5':'')}>
          {p}<strong className="mt-2 block text-lg tabular-nums">{average.toFixed(2)}</strong>
        </button>;
      })}
    </div>
    <p className="my-4 text-sm text-muted-foreground">Decisions at the close apply from the next trading session. Adaptive rules review prices daily and target an exit by session 30. The news rule also checks headline keywords. Missing prices can delay a sale.</p>
    <div className="grid gap-3 md:grid-cols-2">{rows.map(r=>
      <article key={r.model} className="rounded-xl border p-4 text-sm">
        <div className="flex justify-between gap-2"><strong>{r.model} · {r.symbol ?? 'Cash'}</strong><span>{r.value.toFixed(2)} Bucks</span></div>
        <p className="mt-2 font-medium text-primary">{({BUY:'Buy queued',EXIT:'Sale queued',HOLD:'Hold',CASH:'Cash'})[r.action]} · {r.reason}</p>
        <p className="my-1 text-xs">{r.age} sessions held · {r.action==='BUY'?'Target':'Invested'} {(100*r.allocation).toFixed(1)}% · {r.trades} completed sales</p>
        {r.fill && <p>{r.fill.side} {r.fill.symbol} at {dollars(r.fill.price)} · {r.fill.at} ET · {r.fill.method}</p>}
        {policy.startsWith('Adaptive') && <p className="text-xs text-muted-foreground">3-session forecast {r.outlook==null?'unavailable':(100*r.outlook).toFixed(2)+'%'}
          {policy==='Adaptive + news' && ' · Headlines '+(r.news==null?'unavailable':r.news>0?'positive':r.news<0?'negative':'neutral or none')}</p>}
      </article>)}</div>
    <p className="mt-4 text-xs text-muted-foreground">Evening replay using SIP daily prices and IEX five-minute bars. Simulated cost of 0.075% per side. A queued decision is not a completed transaction.</p>
  </>;
}

async function loadReports(): Promise<{records:Snapshot[];swing:SwingReport|null}> {
  const {data} = await supabase.auth.getSession();
  if (!data.session) throw Error('Session expired');
  const response = await fetch('/api/bucks-timing', {
    headers:{Authorization:'Bearer ' + data.session.access_token}, cache:'no-store', redirect:'error'
  });
  if (!response.ok) throw Error('Reports unavailable');
  return response.json();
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

export default function BucksTiming({experiment,expanded}:{experiment?:string;expanded?:boolean}) {
  const [tab,setTab]=useState(4);
  const query=useQuery({queryKey:['timing-reports',experiment],queryFn:loadReports,
    enabled:!!experiment,refetchInterval:300000,retry:1});
  const all=query.data?.records ?? [];
  const last=all.at(-1);
  const today=etDay();
  const sameStock=all.filter(r=>r.symbol===last?.symbol);
  const records=sameStock.filter(r=>r.day===today);
  const study=query.data?.swing;
  const sales=study?.rows.reduce((count,r)=>count+r.trades,0);
  const vote=study?.vote;
  return <>
    {study && vote && <section className="glass-card mt-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">Consensus Portfolio <span className="text-xs font-normal text-muted-foreground">· Simulation · {study.day}</span></h2>
        <span className="text-sm tabular-nums">{vote.value.toFixed(2)} Bucks · separate account</span>
      </div>
      <p className="mt-3 text-sm"><strong className="text-primary">{({BUY:'Buy queued',HOLD:'Holding',EXIT:'Sale queued',CASH:'In cash'})[vote.action]} {vote.symbol}</strong> · {vote.reason}</p>
      {vote.fill && <p className="mt-1 text-sm">{vote.fill.side} {vote.fill.symbol} at {dollars(vote.fill.price)} · {vote.fill.at} ET · {vote.fill.method}</p>}
      <p className="mt-2 text-sm text-muted-foreground">{vote.leader?
        <>Leading stock · <strong>{vote.leader}</strong> · {(100*vote.share).toFixed(1)}% support from {vote.selectors} of 11 selectors</>:
        'No stock has support.'} · {vote.sessions} sessions tracked</p>
      {vote.action!=='CASH' && <p className="mt-1 text-xs text-muted-foreground">{vote.chosen ?? 'Default rules'} · {vote.policy} · {vote.timing}</p>}
      {query.isError && <p role="alert">Refresh failed. Showing the last available report.</p>}
    </section>}
    <details open={expanded || undefined} className="glass-card mt-4 p-4 sm:p-5">
    <summary className="cursor-pointer text-sm font-semibold">
      Research details
      <span className="ml-2 text-xs font-normal text-muted-foreground">
        {query.isError?'Report unavailable':study?study.rows.length+' comparisons · '+study.day:'Separate from your balance'}
      </span>
    </summary>
    <p className="my-4 text-sm text-muted-foreground">The 11-Model Portfolio splits its funds across 11 strategies. The Consensus Portfolio counts each swing account’s buy or hold as support for a stock. Exit and cash count toward cash. The separate ARM replay and historical studies do not vote or affect either balance.
      {study && sales===0?' No swing sales have completed yet.':''}</p>
    {vote && <div className="mb-4 space-y-2 text-sm">
      <p>For entry, a stock needs 25% support from at least three selectors and a five percentage point lead. A cash majority blocks entry. Orders can fill from the next session. Support below 10% queues an exit.</p>
      <p>After 60 sessions, accounts with five completed sales can earn up to 50% extra voting weight. The highest positive return minus maximum drawdown among eligible supporters selects the holding and timing rules at entry. Otherwise the simulation uses Adaptive and Median ensemble. Rules stay fixed during the trade.</p>
      <p>Consensus Portfolio · {vote.trades} completed sales · {vote.sessions<60?'Equal voting during the first 60 sessions':'Performance weighting enabled'}</p>
    </div>}
    <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-muted p-1 sm:grid-cols-5">
      {[4,0,1,3,2].map(i=><button key={i} type="button" aria-pressed={tab===i} onClick={()=>setTab(i)}
        className={'rounded-lg px-2 py-2 text-xs font-medium sm:text-sm '+(tab===i?'bg-background shadow-sm':'text-muted-foreground')}>{i===0?'ARM replay':tabs[i]}</button>)}
    </div>
    {tab===2 ? <TimingStudy/> : <section className="glass-card p-4 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">{tab===4?'Swing study':(last?.symbol ?? 'Swing research')+' · '+tabs[tab]}</h2>
        {experiment && <button type="button" className="text-sm text-primary" disabled={query.isFetching}
          onClick={()=>query.refetch()}>{query.isFetching?'Updating…':'Refresh results'}</button>}
      </div>
      {tab===4 ? (query.isError ? <p role="alert">Private report unavailable. Try refreshing.</p> : !experiment ? <p>Set up Bucks first.</p> : query.isPending ? <p>Loading study…</p> : <Swing report={query.data?.swing ?? null}/>) : <>
      <p className="mb-4 mt-2 text-sm text-muted-foreground">Each strategy starts with its own virtual share held overnight. It can sell once. A later check can revise the replay without creating another sale. No portfolio orders.</p>
      {last && <p className="mb-4 rounded-xl bg-muted p-3 text-sm">Latest {last.final?'closing':'partial'} replay · {last.day} through {last.through} ET · IEX · {last.evaluated} checks · {last.sessions} training sessions</p>}
      {!experiment ? <p>Set up a Bucks experiment to view its checkpoints.</p> : query.isError ? <p role="alert">Unable to refresh private timing data. Try again or check GitHub Actions.</p>
        : query.isPending ? <p>Loading checkpoints…</p>
        : tab===0 && !records.length ? <p>No checkpoints received for {today} ET yet. The first weekday check is scheduled for 9:38 AM ET.</p>
        : !last ? <p>Waiting for the first checkpoint.</p>
        : tab===0 ? <Timeline records={records}/> : tab===1 ? <Comparison last={last}/> : <Performance records={sameStock}/>}
      <p className="mt-5 text-xs text-muted-foreground">Periodic five-minute bar replays · All times Eastern · 0.075% simulated cost. Recent results are cached and can expire. Historical research uses a separate sample.</p></>}
    </section>}
  </details></>;
}
