import {PGlite} from '@electric-sql/pglite';
import {beforeAll,afterAll,describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
const db=new PGlite();
const owner='11111111-1111-4111-8111-111111111111',other='22222222-2222-4222-8222-222222222222',eid='33333333-3333-4333-8333-333333333333';
beforeAll(async()=>{await db.exec(`CREATE ROLE anon;CREATE ROLE authenticated;CREATE ROLE service_role BYPASSRLS;CREATE SCHEMA auth;GRANT USAGE ON SCHEMA auth TO authenticated;CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;CREATE TABLE portfolio_feature_access(user_id uuid PRIMARY KEY,enabled boolean);GRANT SELECT ON portfolio_feature_access TO authenticated;CREATE SCHEMA storage;GRANT USAGE ON SCHEMA storage TO authenticated;CREATE TABLE storage.objects(id uuid DEFAULT gen_random_uuid(),bucket_id text,name text);ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;GRANT SELECT,INSERT ON storage.objects TO authenticated;CREATE FUNCTION storage.foldername(name text) RETURNS text[] LANGUAGE sql IMMUTABLE AS $$SELECT (string_to_array(name,'/'))[1:array_length(string_to_array(name,'/'),1)-1]$$;`);
 for(const path of ['docs/sql/bucks.sql','drizzle/migrations/0016_bucks_private_artifact_access.sql','drizzle/migrations/0017_bucks_setup_and_metrics.sql','drizzle/migrations/0018_bucks_artifact_path_qualification.sql','drizzle/migrations/0019_bucks_forward_evaluation_metrics.sql','drizzle/migrations/0020_bucks_atomic_experiment_setup.sql','docs/sql/bucks-reconciliation.sql'])await db.exec(readFileSync(path,'utf8'));
 await db.query('INSERT INTO portfolio_feature_access VALUES($1,true),($2,true)',[owner,other]);await db.query('INSERT INTO bucks_experiments(id,user_id) VALUES($1,$2)',[eid,owner]);await db.query('INSERT INTO bucks_experiments(user_id) VALUES($1)',[other]);
},30000);
afterAll(()=>db.close());
async function asOwner(fn:()=>Promise<any>){await db.exec(`SET ROLE authenticated;SET request.jwt.claim.sub='${owner}';`);try{return await fn();}finally{await db.exec('RESET ROLE');}}
const commit=(revision:number,batches:any[]=[])=>db.query(`SELECT bucks_commit($1,$2,$3,'{}','2026-12-28',$4::jsonb,'[]','[]','[]',null,'[]') AS revision`,[eid,owner,revision,JSON.stringify(batches)]);
describe('Bucks database safeguards',()=>{
 it('reads only own experiment with enabled access',async()=>{const r=await asOwner(()=>db.query('SELECT user_id FROM bucks_experiments'));expect(r.rows).toEqual([{user_id:owner}]);});
 it('cannot read credential hashes or write financial state as browser',async()=>{await asOwner(async()=>{await expect(db.query('SELECT * FROM bucks_runner_credentials')).rejects.toThrow('permission denied');await expect(db.query("UPDATE bucks_experiments SET state='{}'")).rejects.toThrow('permission denied');});});
 it('denies browser access to atomic write RPCs',async()=>{const r=await db.query<any>(`SELECT has_function_privilege('authenticated','bucks_commit(uuid,uuid,integer,jsonb,date,jsonb,jsonb,jsonb,jsonb,jsonb,jsonb)','EXECUTE') AS allowed`);expect(r.rows[0].allowed).toBe(false);});
 it('matches private upload ownership using the storage path, not display name',async()=>{await asOwner(()=>db.query('INSERT INTO storage.objects(bucket_id,name) VALUES($1,$2)',['bucks-artifacts',`${owner}/${eid}/SwingResults.zip`]));await asOwner(async()=>{await expect(db.query('INSERT INTO storage.objects(bucket_id,name) VALUES($1,$2)',['bucks-artifacts',`${other}/${eid}/foreign.zip`])).rejects.toThrow('row-level security');});});
 it('commits once and rejects a concurrent stale revision',async()=>{expect((await commit(0)).rows[0]).toEqual({revision:1});await expect(commit(0)).rejects.toThrow('concurrent_update');});
 it('rolls back revision and batches on invalid row writes',async()=>{const batch={algorithm:'Ridge',signal_session:'2026-12-28',batch_hash:'a'.repeat(64),deadline:'2026-12-29T14:15:00Z',accepted:true,expected_count:1,metadata:{},entry_session:'2026-12-29',exit_session:'invalid-date',rows:[{ticker:'ARM',output_type:'expected_net_fraction',value:.1}]};await expect(commit(1,[batch])).rejects.toThrow();expect((await db.query('SELECT revision FROM bucks_experiments WHERE id=$1',[eid])).rows[0]).toEqual({revision:1});expect((await db.query('SELECT count(*)::int AS count FROM bucks_daily_batches')).rows[0]).toEqual({count:0});});
 it('creates or repairs complete registry atomically without replacing versions',async()=>{const metadata=[{algorithm:'Ridge',version:'v1',metadata:{target:'independent'}}];await db.query('SELECT bucks_create_experiment($1,$2::jsonb)',[owner,JSON.stringify(metadata)]);await db.query('SELECT bucks_create_experiment($1,$2::jsonb)',[owner,JSON.stringify(metadata)]);expect((await db.query('SELECT count(*)::int AS count FROM bucks_model_versions WHERE experiment_id=$1',[eid])).rows[0]).toEqual({count:1});});
});

describe('bounded durable reconciliation',()=>{
 it('reports remain owner-only and cannot be written by browser',async()=>{await db.query('INSERT INTO bucks_runner_reports(experiment_id,user_id,report) VALUES($1,$2,$3)',[eid,owner,{phase:'test',status:'failed'}]);expect((await asOwner(()=>db.query('SELECT report FROM bucks_runner_reports'))).rows).toHaveLength(1);await asOwner(async()=>{await expect(db.query("INSERT INTO bucks_runner_reports(experiment_id,user_id,report) VALUES($1,$2,'{}')",[eid,owner])).rejects.toThrow('permission denied');});});
 it('bounds old work and stops retrying after five explicit failures without deleting evidence',async()=>{
  const batch=(await db.query<any>("INSERT INTO bucks_daily_batches(experiment_id,user_id,algorithm,signal_session,batch_hash,deadline,accepted,expected_count,metadata) VALUES($1,$2,'Logistic','2026-01-05','hash',now(),true,500,'{}') RETURNING id",[eid,owner])).rows[0].id;
  await db.query("INSERT INTO bucks_predictions(batch_id,experiment_id,user_id,ticker,output_type,value,entry_session,exit_session) SELECT $1,$2,$3,'T'||i,'probability_net_positive',0.6,'2026-01-06','2026-01-20' FROM generate_series(1,220) i",[batch,eid,owner]);
  const work=()=>db.query<any>("SELECT * FROM bucks_reconciliation_work($1,'2026-12-28','2026-11-01',false)",[eid]);const first=await work();expect(first.rows).toHaveLength(200);const id=first.rows[0].id;
  for(let n=1;n<=5;n++)await db.query('INSERT INTO bucks_outcomes(prediction_id,experiment_id,user_id,result) VALUES($1,$2,$3,$4)',[id,eid,owner,{status:'unresolved_exit',attempt:n,checked_session:'2026-12-27'}]);
  expect((await work()).rows.some(p=>p.id===id)).toBe(false);expect((await db.query('SELECT count(*)::int AS n FROM bucks_outcomes WHERE prediction_id=$1',[id])).rows[0]).toEqual({n:5});
  const next=(await work()).rows[0].id;await db.query('INSERT INTO bucks_outcomes(prediction_id,experiment_id,user_id,result) VALUES($1,$2,$3,$4)',[next,eid,owner,{status:'missing_entry',attempt:1,checked_session:'2026-12-28'}]);expect((await work()).rows.some(p=>p.id===next)).toBe(false);
 });
});

describe('persisted eleven-strategy execution lifecycle',()=>{
 it('atomically records forecasts, settles five funded cycles and scores exact ten-session outcomes',async()=>{
  const {simulate,emptyState,MODELS,grade}=await import('../../../supabase/functions/_shared/bucks/engine');
  const {nextSession,heldExit}=await import('../../../supabase/functions/_shared/bucks/calendar');
  const uid='44444444-4444-4444-8444-444444444444';const id=(await db.query<any>('INSERT INTO bucks_experiments(user_id) VALUES($1) RETURNING id',[uid])).rows[0].id;
  const tickers=['AAA','BBB','CCC'];const forecasts=Object.fromEntries(MODELS.map(m=>[m,tickers.map(ticker=>({ticker,value:m==='Ridge'?.1:.6,output_type:m==='Ridge'?'expected_net_fraction':'probability_net_positive'}))]));
  const bar=(session:string,ticker:string)=>({session,ticker,open:100,close:100,adj_close:100,volume:10000,retrieval_id:'a'.repeat(64),source:'alpaca_sip' as const,actions_complete:true,actions:[]});
  let state=emptyState(),session='2026-01-05',cycles=0,revision=0;const evidence:any[]=[];
  for(let n=0;n<80&&cycles<5;n++){
   const bars=['ARM','SPY',...tickers].map(t=>bar(session,t));evidence.push(...bars);const r=simulate(state,session,bars,forecasts,true);state=r.state;
   if(r.ledger.some(e=>e.account==='primary:BalancedRF'&&e.type==='buy'))cycles++;
   const work=(await db.query<any>("SELECT * FROM bucks_reconciliation_work($1,$2,'2026-01-01',true)",[id,session])).rows;
   const outcomes=work.map(p=>{p.entry_session=new Date(p.entry_session).toISOString().slice(0,10);p.exit_session=new Date(p.exit_session).toISOString().slice(0,10);const dates=[p.entry_session];while(dates[dates.length-1]!==p.exit_session)dates.push(nextSession(dates[dates.length-1]!));const history=evidence.filter(b=>b.ticker===p.ticker);return {prediction_id:p.id,...grade(history.find(b=>b.session===p.entry_session),history.find(b=>b.session===p.exit_session),history,dates),attempt:p.attempt,checked_session:session};});
   const batches=MODELS.map(algorithm=>({algorithm,signal_session:session,batch_hash:'fixture-'+session,deadline:session+'T23:59:00Z',accepted:true,expected_count:3,metadata:{fixture:true},entry_session:nextSession(session),exit_session:heldExit(nextSession(session)),rows:forecasts[algorithm]}));
   const result=await db.query<any>('SELECT bucks_commit($1,$2,$3,$4::jsonb,$5,$6::jsonb,$7::jsonb,$8::jsonb,$9::jsonb,$10::jsonb,$11::jsonb) AS revision',[id,uid,revision,JSON.stringify(state),session,JSON.stringify(batches),JSON.stringify(bars),JSON.stringify(outcomes),JSON.stringify(r.ledger),JSON.stringify(r.snapshot),JSON.stringify(r.reports)]);revision=result.rows[0].revision;session=nextSession(session);
  }
  expect(cycles).toBe(5);const metrics=(await db.query<any>('SELECT bucks_metrics($1) AS data',[id])).rows[0].data;expect(metrics).toHaveLength(11);expect(metrics.every(m=>m.matured>0)).toBe(true);
  expect((await db.query<any>("SELECT count(*)::int AS n FROM bucks_outcomes WHERE experiment_id=$1 AND result->>'status'!='scored'",[id])).rows[0].n).toBe(0);
  expect((await db.query<any>('SELECT count(*)::int AS n FROM bucks_daily_batches WHERE experiment_id=$1',[id])).rows[0].n).toBe(revision*11);
 },30000);
});
