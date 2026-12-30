import {blockInterval} from './readiness.ts';
import {heldExit,nextSession} from './calendar.ts';
export const MODELS=['BalancedRF','ExtraTrees','NeuralNet','ElasticNet','LightGBM','XGBoost','CatBoost','HistGB','Logistic','Ridge','Ensemble'] as const;
export const ARCHIVE_SHA='9ddf94ba39e0d75704b7e93a7eca414ddf695a0615af60e015bc8169995f8c19';
const SCALE=1000000000000n;
export const q=(x:number|string)=>BigInt(Number(x).toFixed(12).replace('.',''));
export const text=(x:bigint)=>`${x<0n?'-':''}${(x<0n?-x:x)/SCALE}.${((x<0n?-x:x)%SCALE).toString().padStart(12,'0')}`;
const mul=(a:string,b:number|string)=>text(q(a)*q(b)/SCALE);
const plus=(a:string,b:string)=>text(q(a)+q(b));
const FEE='0.00075';
// Below one cent or 0.1% of inception allocation is rounding dust, not a funded cycle.
const minimumBudget=(a:Account)=>q(a.initial)/1000n>q('0.01')?q(a.initial)/1000n:q('0.01');
export type Action={id:string,type:'split'|'dividend'|'unsupported',factor?:number,amount?:number,pay_date?:string};
export type Bar={ticker:string,session:string,open:number,close:number,adj_close:number,volume:number,retrieval_id:string,source:'alpaca_sip',actions_complete:boolean,actions:Action[]};
export type Forecast={ticker:string,value:number|null,failure?:string,output_type:string};
type Lot={ticker:string,shares:string,basis:string,entry:string,exit:string|null,legacy:boolean};
type Intent={session:string,type:'buy'|'sell',ticker:string,budget?:string};
export type Account={id:string,primary:boolean,model:string,cash:string,pending:{amount:string,available:string,kind?:'sale'|'dividend'}[],lots:Lot[],intents:Intent[],initial:string,legacy:string,conversion:string,fees:string,actions:string[],equity:string|null,peak:string,drawdown:number};
export type State={inception?:string,initial?:string,last_session?:string,accounts:Account[],level:number,primary_peak:string,history:{session:string,equity:string|null,drawdown:number}[],reports:unknown[],issues:string[],run_hash?:string,comparison_history?:{session:string,values:Record<string,string|null>}[]};
export const emptyState=():State=>({accounts:[],level:1,primary_peak:'0',history:[],reports:[],issues:[]});
export function simulate(previous:State,session:string,bars:Bar[],forecasts:Record<string,Forecast[]>,accepted:boolean,mailVeto:Record<string,string[]>={}){
 const s=structuredClone(previous);s.issues=[];const ledger:any[]=[];const reports:any[]=[];const map=new Map(bars.filter(b=>b.session===session).map(b=>[b.ticker,b]));
 const usable=(ticker:string)=>{const b=map.get(ticker);return b&&b.volume>0&&b.open>0&&b.close>0&&b.actions_complete&&!b.actions.some(a=>a.type==='unsupported')?b:null;};
 const event=(a:Account,type:string,details:any)=>ledger.push({key:`${session}:${a.id}:${type}:${ledger.length}`,account:a.id,primary:a.primary,type,...details});
 if(!s.inception){const arm=usable('ARM');if(!arm)throw Error('inception_missing_valid_ARM');s.inception=session;const total=q('1.718558');const shares=MODELS.map((_,i)=>text(i===10?total-(total/11n)*10n:total/11n));s.initial=mul('1.718558',arm.close);
 const make=(id:string,model:string,primary:boolean,sh:string):Account=>{const initial=mul(sh,arm.close);return {id,model,primary,cash:'0',pending:[],lots:[{ticker:'ARM',shares:sh,basis:initial,entry:session,exit:null,legacy:true}],intents:[],initial,legacy:'0',conversion:'0',fees:'0',actions:[],equity:initial,peak:initial,drawdown:0};};
 s.accounts=[...MODELS.map((m,i)=>make('primary:'+m,m,true,shares[i])),...MODELS.map(m=>make('comparison:'+m,m,false,'1.718558')),...['Hold ARM','SPY','Momentum'].map(m=>make('benchmark:'+m,m,false,'1.718558'))];s.primary_peak=s.initial;for(const a of s.accounts)event(a,'seed',{ticker:'ARM',shares:a.lots[0].shares,value:a.initial});
 }else if(s.last_session&&session<=s.last_session)throw Error('session_not_forward');
 // Skip no scheduled execution silently when a runner was absent.
 for(const a of s.accounts){for(const i of a.intents.filter(i=>i.session<session))s.issues.push(`${a.id}: missed ${i.type} ${i.ticker} on ${i.session}`);a.intents=a.intents.filter(i=>i.session>=session);}
 const primarySells=new Set<string>();for(const a of s.accounts.filter(a=>a.primary)){for(const lot of a.lots)if(lot.exit&&lot.exit<=session)primarySells.add(lot.ticker);for(const i of a.intents)if(i.type==='sell'&&i.session===session)primarySells.add(i.ticker);}
 for(const a of s.accounts){if(a.model==='SPY')for(const l of a.lots)if(!l.legacy)l.exit=null;for(const p of a.pending.filter(p=>p.available<=session))a.cash=plus(a.cash,p.amount);a.pending=a.pending.filter(p=>p.available>session);
 // Apply corporate actions only to overnight lots, once per account/action.
 for(const lot of a.lots){const actions=bars.filter(b=>b.ticker===lot.ticker&&b.session>lot.entry&&b.session<=session).flatMap(b=>b.actions);for(const act of actions){if(a.actions.includes(act.id))continue;if(act.type==='split'&&act.factor&&act.factor>0){lot.shares=mul(lot.shares,act.factor);event(a,'split',{ticker:lot.ticker,factor:act.factor});a.actions.push(act.id);}else if(act.type==='dividend'&&act.amount!==undefined&&act.pay_date){const amount=mul(lot.shares,act.amount);if(act.pay_date<=session)a.cash=plus(a.cash,amount);else a.pending.push({amount,available:act.pay_date,kind:'dividend'});if(lot.legacy)a.legacy=plus(a.legacy,amount);a.actions.push(act.id);event(a,'dividend',{ticker:lot.ticker,amount,pay_date:act.pay_date});}}}
 const today=a.intents.filter(i=>i.session===session);a.intents=a.intents.filter(i=>i.session!==session);
 const sells=[...today.filter(i=>i.type==='sell').map(i=>({ticker:i.ticker,atOpen:true})),...a.lots.filter(l=>l.exit&&l.exit<=session).map(l=>({ticker:l.ticker,atOpen:false}))];const sold=new Set<string>();
 for(const intent of sells){const lot=a.lots.find(l=>l.ticker===intent.ticker);if(!lot||(!lot.legacy&&lot.entry===session)||sold.has(lot.ticker))continue;if(lot.exit&&lot.exit<session)s.issues.push(`${a.id}: scheduled exit delayed from ${lot.exit} for ${lot.ticker}`);const b=usable(lot.ticker);if(!b){s.issues.push(`${a.id}: unresolved exit ${lot.ticker}`);if(intent.atOpen)a.intents.push({session:nextSession(session),type:'sell',ticker:lot.ticker});continue;}const price=intent.atOpen?b.open:b.close;const gross=mul(lot.shares,price),fee=mul(gross,FEE);a.pending.push({amount:text(q(gross)-q(fee)),available:nextSession(session),kind:'sale'});a.fees=plus(a.fees,fee);if(lot.legacy){a.legacy=plus(a.legacy,text(q(gross)-q(lot.basis)));a.conversion=plus(a.conversion,fee);}a.lots=a.lots.filter(l=>l!==lot);sold.add(lot.ticker);event(a,'sell',{ticker:lot.ticker,shares:lot.shares,price,gross,fee,available:nextSession(session)});}
 for(const i of today.filter(i=>i.type==='buy')){if(sold.has(i.ticker)||(a.primary&&primarySells.has(i.ticker))){event(a,'skip',{ticker:i.ticker,reason:'opposite_trade_same_session'});continue;}if(a.lots.some(l=>l.ticker===i.ticker)||a.pending.some(p=>p.kind!=='dividend')){event(a,'skip',{ticker:i.ticker,reason:'duplicate_or_unsettled'});continue;}const b=usable(i.ticker);if(!b){event(a,'skip',{ticker:i.ticker,reason:'missing_market_evidence'});continue;}const budget=q(i.budget!);if(budget>q(a.cash)||budget<=0n)throw Error('unfunded_intent');if(budget<minimumBudget(a)){event(a,'skip',{ticker:i.ticker,reason:'dust_budget'});continue;}const sh=budget*SCALE/(q(b.open)*(SCALE+q(FEE))/SCALE);if(sh<=0n){event(a,'skip',{ticker:i.ticker,reason:'zero_shares'});continue;}const gross=mul(text(sh),b.open),fee=mul(gross,FEE),cost=q(gross)+q(fee);if(cost>q(a.cash))throw Error('negative_cash');a.cash=text(q(a.cash)-cost);a.fees=plus(a.fees,fee);a.lots.push({ticker:i.ticker,shares:text(sh),basis:text(cost),entry:session,exit:a.model==='SPY'?null:heldExit(session),legacy:false});event(a,'buy',{ticker:i.ticker,shares:text(sh),price:b.open,gross,fee,exit:a.model==='SPY'?null:heldExit(session)});}
 // Mark the account with current evidence, never hide gaps behind last price.
 let val=q(a.cash)+a.pending.reduce((n,p)=>n+q(p.amount),0n),complete=true;for(const l of a.lots){const b=usable(l.ticker);if(!b){complete=false;s.issues.push(`${a.id}: missing valuation ${l.ticker}`);}else{val+=q(mul(l.shares,b.close));}}
 a.equity=complete?text(val):null;if(a.equity){if(val>q(a.peak))a.peak=text(val);a.drawdown=q(a.peak)>0n?Number(q(a.peak)-val)/Number(q(a.peak)):0;}
 if(a.model==='Hold ARM')continue;
 const rows=a.model==='SPY'?[{ticker:'SPY',value:1,output_type:'benchmark'}]:forecasts[a.model];
 if(!accepted||!rows?.some(r=>r.value!==null&&!r.failure))continue;
 if(a.lots.some(l=>l.legacy)){if(!a.intents.some(i=>i.type==='sell'))a.intents.push({session:nextSession(session),type:'sell',ticker:'ARM'});continue;}
 if(a.lots.length||a.intents.length||a.pending.some(p=>p.kind!=='dividend')||q(a.cash)<minimumBudget(a))continue;
 const picks=rows.filter((r,i,all)=>r.value!==null&&!r.failure&&all.findIndex(x=>x.ticker===r.ticker)===i).sort((x,y)=>y.value!-x.value!||x.ticker.localeCompare(y.ticker)).slice(0,a.model==='SPY'?1:3);if(!picks.length)continue;const budget=text(q(a.cash)/BigInt(picks.length));if(q(budget)<minimumBudget(a))continue;for(const r of picks){
   // Leave the vetoed allocation in cash. Preserve benchmark and comparison orders.
   if(a.primary && mailVeto[a.model]?.includes(r.ticker)){
     event(a,'skip',{ticker:r.ticker,reason:'validated_mail_filter'});continue;
   }
   a.intents.push({session:nextSession(session),type:'buy',ticker:r.ticker,budget});
 }
 }
 const primary=s.accounts.filter(a=>a.primary);const complete=primary.every(a=>a.equity!==null);const equity=complete?text(primary.reduce((n,a)=>n+q(a.equity!),0n)):null;
 let drawdown=0;if(equity){if(q(equity)>q(s.primary_peak))s.primary_peak=equity;drawdown=Number(q(s.primary_peak)-q(equity))/Number(q(s.primary_peak));}
 const attribution=primary.map(a=>{let legacy=q(a.legacy);for(const l of a.lots.filter(l=>l.legacy)){const b=usable(l.ticker);if(b)legacy+=q(mul(l.shares,b.close))-q(l.basis);}return {model:a.model,equity:a.equity,legacy:text(legacy),conversion:a.conversion,contribution:a.equity===null?null:text(q(a.equity)-q(a.initial)-legacy+q(a.conversion)),fees:a.fees,drawdown:a.drawdown};});
 const snapshot={session,equity,initial:s.initial,cash:text(primary.reduce((n,a)=>n+q(a.cash)+a.pending.reduce((m,p)=>m+q(p.amount),0n),0n)),settled_cash:text(primary.reduce((n,a)=>n+q(a.cash),0n)),drawdown,attribution,comparisons:s.accounts.filter(a=>!a.primary).map(a=>({model:a.model,equity:a.equity,initial:a.initial,fees:a.fees,drawdown:a.drawdown})),issues:s.issues};
 const history=s.comparison_history??=[];history.push({session,values:Object.fromEntries(s.accounts.map(a=>[a.id,a.equity]).concat([['primary',equity]]))});s.comparison_history=history.slice(-520);
 const uncertainty:any[]=[];for(const model of ['primary',...MODELS.map(m=>'primary:'+m)])for(const bench of ['Hold ARM','SPY','Momentum']){const diffs:number[]=[];for(let i=10;i<history.length;i++){const now=history[i].values,then=history[i-10].values;const b='benchmark:'+bench;if(now[model]&&then[model]&&now[b]&&then[b]&&Number(then[model])>0&&Number(then[b])>0)diffs.push(Number(now[model])/Number(then[model])-Number(now[b])/Number(then[b]));}uncertainty.push({model,benchmark:bench,...blockInterval(diffs)});}
 (snapshot as any).uncertainty=uncertainty;
 if(equity&&q(equity)>=q(1000)&&s.level===1){s.level=2;reports.push({level:1,target:1000,...snapshot});}
 if(equity&&q(equity)>=q(2500)&&!s.reports.some((r:any)=>r.level===2)){reports.push({level:2,target:2500,...snapshot});}
 s.reports.push(...reports);s.history.push({session,equity,drawdown});s.history=s.history.slice(-260);s.last_session=session;
 return {state:s,ledger,snapshot,reports};
}
export function grade(entry:Bar|undefined,exit:Bar|undefined,interior:Bar[],expectedSessions:string[]){if(!entry)return {status:'missing_entry'};if(!exit)return {status:'unresolved_exit'};if(entry.retrieval_id!==exit.retrieval_id)return {status:'adjustment_revision_mismatch'};if(expectedSessions.some(d=>!interior.some(b=>b.session===d&&b.volume>0)))return {status:'interior_gap'};if(entry.volume<=0||exit.volume<=0)return {status:'unresolved_exit'};const adjustedEntry=entry.open*entry.adj_close/entry.close;const gross=exit.adj_close/adjustedEntry-1;return {status:'scored',gross_fraction:gross,target_net_fraction:gross-0.0015,label:gross-0.0015>0,net_at_30bp:gross-0.003,net_at_50bp:gross-0.005,entry,exit};}
