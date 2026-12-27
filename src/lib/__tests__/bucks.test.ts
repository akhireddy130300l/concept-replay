import {describe,it,expect} from 'vitest';
import {simulate,emptyState,MODELS,q,grade,type Bar,type State} from '../../../supabase/functions/_shared/bucks/engine';
import {isSession,nextSession,heldExit,deadline,nyTime} from '../../../supabase/functions/_shared/bucks/calendar';
import {researchChecks,blockInterval} from '../../../supabase/functions/_shared/bucks/readiness';
const market=(session:string,ticker='ARM',price=200):Bar=>({session,ticker,open:price,close:price,adj_close:price,volume:10000,retrieval_id:'a'.repeat(64),source:'alpaca_sip',actions_complete:true,actions:[]});
const signals=(ticker='AAPL')=>Object.fromEntries(MODELS.map(m=>[m,[{ticker,value:m==='Ridge'?0.1:0.6,output_type:m==='Ridge'?'expected_net_fraction':'probability_net_positive'}]]));
const start=()=>simulate(emptyState(),'2026-12-28',[market('2026-12-28')],signals(),true);
describe('Bucks research policy',()=>{
 it('seeds exactly 1.718558 ARM shares once in primary, zero cash',()=>{const r=start();expect(r.state.accounts.filter(a=>a.primary).reduce((s,a)=>s+q(a.lots[0].shares),0n)).toBe(q('1.718558'));expect(r.state.accounts.filter(a=>a.primary).every(a=>q(a.cash)===0n)).toBe(true);expect(Number(r.snapshot.equity)).toBeCloseTo(343.7116,8);});
 it('does not count comparison accounts in gauge equity',()=>{expect(start().state.accounts.length).toBe(25);expect(Number(start().snapshot.equity)).toBeCloseTo(343.7116);});
 it('will not seed using missing or zero-volume evidence',()=>{expect(()=>simulate(emptyState(),'2026-12-28',[],{},true)).toThrow('inception');const b=market('2026-12-28');b.volume=0;expect(()=>simulate(emptyState(),'2026-12-28',[b],{},true)).toThrow('inception');});
 it('precommits ARM sale at next open, never sells on inception session',()=>{const r=start();expect(r.ledger.filter(x=>x.type==='sell')).toHaveLength(0);expect(r.state.accounts[0].intents).toEqual([{session:'2026-12-29',type:'sell',ticker:'ARM'}]);});
 it('waits one session for ARM proceeds and never borrows',()=>{const r=start();const r2=simulate(r.state,'2026-12-29',[market('2026-12-29'),market('2026-12-29','AAPL')],signals(),true);const a=r2.state.accounts[0];expect(q(a.cash)).toBe(0n);expect(a.pending.length).toBe(1);expect(a.intents.length).toBe(0);const r3=simulate(r2.state,'2026-12-30',[market('2026-12-30'),market('2026-12-30','AAPL')],signals(),true);expect(q(r3.state.accounts[0].cash)).toBeGreaterThan(0n);expect(r3.state.accounts[0].intents[0].session).toBe('2026-12-31');});
 it('charges 0.00075 per sale and reconciles conversion',()=>{const r=simulate(start().state,'2026-12-29',[market('2026-12-29')],signals(),true);const a=r.state.accounts[0];expect(Number(a.fees)).toBeCloseTo(Number(a.initial)*0.00075,8);expect(a.conversion).toBe(a.fees);expect(Number(r.snapshot.attribution[0].contribution)).toBeCloseTo(0,8);});
 it('reserves costs and exits a purchased lot on tenth held session',()=>{let r=start();r=simulate(r.state,'2026-12-29',[market('2026-12-29')],signals(),true);r=simulate(r.state,'2026-12-30',[market('2026-12-30')],signals(),true);r=simulate(r.state,'2026-12-31',[market('2026-12-31'),market('2026-12-31','AAPL',100)],signals(),true);const a=r.state.accounts[0];expect(q(a.cash)).toBeGreaterThanOrEqual(0n);expect(a.lots[0].entry).toBe('2026-12-31');expect(a.lots[0].exit).toBe(heldExit('2026-12-31'));expect(r.ledger.filter(x=>x.type==='sell'&&x.ticker==='AAPL')).toHaveLength(0);});
 it('skips same-symbol opposite trades anywhere in primary',()=>{let s=start().state;const a=s.accounts[0];a.cash='100';a.lots=[];a.intents=[{session:'2026-12-29',type:'buy',ticker:'ARM',budget:'100'}];const r=simulate(s,'2026-12-29',[market('2026-12-29')],signals(),true);expect(r.ledger.some(x=>x.account===a.id&&x.type==='skip'&&x.reason==='opposite_trade_same_session')).toBe(true);expect(r.state.accounts[0].lots).toHaveLength(0);});
 it('missing signals do not erase an already scheduled exit',()=>{const r=simulate(start().state,'2026-12-29',[market('2026-12-29')],{},false);expect(r.ledger.some(x=>x.type==='sell')).toBe(true);});
 it('shows missing valuations and does not unlock goals',()=>{const r=simulate(start().state,'2026-12-29',[],{},false);expect(r.snapshot.equity).toBeNull();expect(r.state.level).toBe(1);expect(r.reports).toHaveLength(0);});
 it('unlocks Level 2 permanently at first verified 1000 close, no bonus funds',()=>{const s=start().state;for(const a of s.accounts)a.intents=[];const r=simulate(s,'2026-12-29',[market('2026-12-29','ARM',600)],{},false);expect(r.state.level).toBe(2);expect(r.reports[0].target).toBe(1000);expect(r.state.accounts.every(a=>q(a.cash)===0n)).toBe(true);const down=simulate(r.state,'2026-12-30',[market('2026-12-30','ARM',200)],{},false);expect(down.state.level).toBe(2);expect(down.reports).toHaveLength(0);expect(down.snapshot.drawdown).toBeCloseTo(2/3);});
 it('reconciles contributions to equity change',()=>{const r=simulate(start().state,'2026-12-29',[market('2026-12-29','ARM',210)],signals(),true);const change=Number(r.snapshot.equity)-Number(r.state.initial);const parts=r.snapshot.attribution.reduce((n,a)=>n+Number(a.legacy)-Number(a.conversion)+Number(a.contribution),0);expect(parts).toBeCloseTo(change,8);});
 it('blocks duplicate and backward sessions',()=>{expect(()=>simulate(start().state,'2026-12-28',[market('2026-12-28')],{},false)).toThrow('session_not_forward');});
 it('applies splits once without fabricating profit',()=>{const s=start().state;for(const a of s.accounts)a.intents=[];const b=market('2026-12-29','ARM',100);b.actions=[{id:'split1',type:'split',factor:2}];const r=simulate(s,'2026-12-29',[b],{},false);expect(Number(r.snapshot.equity)).toBeCloseTo(Number(s.initial));expect(q(r.state.accounts[0].lots[0].shares)).toBe(2n*q(s.accounts[0].lots[0].shares));});
});
describe('Bucks session/target contract',()=>{
 it('skips weekends and New Year holiday',()=>{expect(nextSession('2026-12-31')).toBe('2027-01-04');expect(isSession('2026-12-25')).toBe(false);});
 it('counts entry as first held session',()=>{let s='2026-12-28';for(let i=1;i<10;i++)s=nextSession(s);expect(heldExit('2026-12-28')).toBe(s);});
 it('uses 9:15 New York deadline in winter and summer',()=>{expect(new Date(deadline('2026-12-28')).toISOString()).toBe('2026-12-29T14:15:00.000Z');expect(new Date(nyTime('2027-06-01',9,15)).toISOString()).toBe('2027-06-01T13:15:00.000Z');});
 it('stores decimals, adjusted next open to tenth close, not percentage points',()=>{const entry=market('2026-12-28','ARM',100),exit=market('2027-01-11','ARM',110);const r=grade(entry,exit,[entry,exit],[entry.session,exit.session]);expect(r.status).toBe('scored');expect(r.gross_fraction).toBeCloseTo(0.1);expect(r.target_net_fraction).toBeCloseTo(0.0985);});
 it('does not compress an interior missing trading session',()=>{const a=market('2026-12-28'),b=market('2027-01-11');expect(grade(a,b,[a,b],['2026-12-28','2026-12-29','2027-01-11']).status).toBe('interior_gap');});
});

describe('research evidence gates',()=>{it('retains 0.55 classifier AUC requirement and leaves independent checks pending',()=>{const c=researchChecks('Logistic',{auc:.54,matured_dates:70,matured:600,forecasts:600,on_time_outputs:600,brier:.2,ece:.03});expect(c.find(x=>x.name==='Classifier AUC ≥ 0.55')?.status).toBe('Not met');expect(c.find(x=>x.name==='Independent identity/universe review')?.status).toBe('Pending');});it('does not treat Ridge ranking AUC as classifier readiness',()=>{expect(researchChecks('Ridge',{auc:.6}).some(x=>x.name.includes('Classifier AUC'))).toBe(false);});});

describe('time-block uncertainty',()=>{it('does not invent confidence bounds from short forward history',()=>{expect(blockInterval([.01,.02]).status).toBe('Pending');});it('preserves constant paired excess returns in block confidence bounds',()=>{const r=blockInterval(Array(70).fill(.02));expect(r.status).toBe('Measured');expect(r.lower).toBeCloseTo(.02);expect(r.upper).toBeCloseTo(.02);});});

describe('funded reinvestment regression',()=>{
 it('reinvests meaningful capital through five full cycles; settles fees, preserves cash, never duplicates',()=>{
  let result=start(),session='2026-12-28',cycles=0;const tickers=['AAA','BBB','CCC'];
  const forecasts=Object.fromEntries(MODELS.map(m=>[m,tickers.map(ticker=>({ticker,value:m==='Ridge'?.1:.6,output_type:m==='Ridge'?'expected_net_fraction':'probability_net_positive'}))]));
  let spent=0n,sold=0n,fees=0n;
  for(let n=0;n<80&&cycles<5;n++){
   session=nextSession(session);result=simulate(result.state,session,[market(session),market(session,'SPY',100),...tickers.map(t=>market(session,t,100))],forecasts,true);
   const a=result.state.accounts[0],events=result.ledger.filter(x=>x.account===a.id);
   for(const e of events){if(e.type==='buy'){expect(Number(e.gross)).toBeGreaterThan(5);expect(Number(e.shares)).toBeGreaterThan(0);spent+=q(e.gross)+q(e.fee);fees+=q(e.fee);}if(e.type==='sell'){sold+=q(e.gross)-q(e.fee);fees+=q(e.fee);expect(e.available).toBe(nextSession(session));}}
   if(events.some(e=>e.type==='buy')){cycles++;expect(events.filter(e=>e.type==='buy')).toHaveLength(3);expect(Number(a.cash)).toBeLessThan(1e-8);}
   if(a.pending.length)expect(a.intents.filter(i=>i.type==='buy')).toHaveLength(0);
   expect(new Set(a.lots.map(l=>l.ticker)).size).toBe(a.lots.length);expect(q(a.cash)).toBeGreaterThanOrEqual(0n);
   expect(q(a.cash)+a.pending.reduce((s,p)=>s+q(p.amount),0n)).toBe(sold-spent);
   expect(q(a.fees)).toBe(fees);
  }
  expect(cycles).toBe(5);
 });
 it('does not spend residual dust while previous proceeds settle',()=>{
  const s=start().state,a=s.accounts[0];a.lots=[];a.intents=[];a.cash='0.0000000001';a.pending=[{amount:'30',available:'2026-12-30'}];
  const r=simulate(s,'2026-12-29',[market('2026-12-29')],signals(),true);expect(r.state.accounts[0].intents).toHaveLength(0);
  const funded=simulate(r.state,'2026-12-30',[market('2026-12-30')],signals(),true);expect(Number(funded.state.accounts[0].intents[0].budget)).toBeCloseTo(30);
 });
 it('skips duplicate intents and zero/dust-sized lots',()=>{
  const s=start().state,a=s.accounts[0];a.lots=[];a.cash='10';a.intents=[{type:'buy',session:'2026-12-29',ticker:'AAA',budget:'5'},{type:'buy',session:'2026-12-29',ticker:'AAA',budget:'5'},{type:'buy',session:'2026-12-29',ticker:'BBB',budget:'0.000001'}];
  const r=simulate(s,'2026-12-29',[market('2026-12-29'),market('2026-12-29','AAA'),market('2026-12-29','BBB')],signals(),true);expect(r.state.accounts[0].lots).toHaveLength(1);expect(r.ledger.filter(e=>e.account===a.id&&e.type==='buy')).toHaveLength(1);
 });
 it('buys SPY once and holds beyond ten sessions with splits and dividends',()=>{
  let r=start(),session='2026-12-28';const ledger:any[]=[];
  for(let n=0;n<35;n++){session=nextSession(session);const spy=market(session,'SPY',n>=10?50:100);if(n===10)spy.actions=[{id:'spy-split',type:'split',factor:2}];if(n===12)spy.actions=[{id:'spy-div',type:'dividend',amount:1,pay_date:session}];r=simulate(r.state,session,[market(session),spy,market(session,'AAPL')],signals(),true);ledger.push(...r.ledger);}
  const a=r.state.accounts.find(a=>a.model==='SPY')!;const trades=ledger.filter(e=>e.account===a.id);expect(trades.filter(e=>e.type==='buy')).toHaveLength(1);expect(trades.filter(e=>e.type==='sell')).toHaveLength(1);expect(a.lots[0].exit).toBeNull();expect(trades.filter(e=>e.type==='dividend')).toHaveLength(1);expect(Number(a.cash)).toBeGreaterThan(1);expect(Number(a.equity)).toBeCloseTo(Number(a.initial)-Number(a.fees)+Number(a.cash),7);
 });
});

describe('future dividend receivables',()=>{
 it('reinvests settled ten-session exit proceeds weeks before dividend payment; counts and pays dividend once',()=>{
  const s=start().state;const a=s.accounts[0];a.cash='0';a.intents=[];a.lots=[{ticker:'AAA',shares:'1',basis:'100',entry:'2026-12-28',exit:heldExit('2026-12-28'),legacy:false}];
  const payable='2027-02-15';let session='2026-12-28',state=s,dividends=0,saleNet=0;let boughtBeforePay=false;
  for(let n=0;n<40;n++){
   session=nextSession(session);const aaa=market(session,'AAA',100);if(n===0)aaa.actions=[{id:'future-dividend',type:'dividend',amount:2,pay_date:payable}];
   const r=simulate(state,session,[market(session),aaa,market(session,'BBB',100)],signals('BBB'),session<payable);state=r.state;const account=state.accounts[0];
   for(const e of r.ledger.filter(e=>e.account===a.id)){if(e.type==='dividend')dividends++;if(e.type==='sell'&&e.ticker==='AAA')saleNet=Number(e.gross)-Number(e.fee);if(e.type==='buy'&&e.ticker==='BBB'&&session<payable&&!boughtBeforePay){boughtBeforePay=true;expect(Number(e.gross)+Number(e.fee)).toBeCloseTo(saleNet,8);}}
   if(session<payable){expect(account.pending.filter(p=>p.kind==='dividend')).toHaveLength(1);expect(Number(account.pending.find(p=>p.kind==='dividend')!.amount)).toBe(2);}
   const assets=Number(account.cash)+account.pending.reduce((v,p)=>v+Number(p.amount),0)+account.lots.reduce((v,l)=>v+Number(l.shares)*100,0);expect(Number(account.equity)).toBeCloseTo(assets,9);
   if(session>=payable){expect(account.pending.filter(p=>p.kind==='dividend')).toHaveLength(0);expect(Number(account.cash)).toBeGreaterThanOrEqual(2);break;}
  }
  expect(boughtBeforePay).toBe(true);expect(dividends).toBe(1);
 });
});
