// node --experimental-strip-types --test tests/bucks-watchdog.test.mjs (Node 22.18+)
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {due,forward,seller,checkSession,assess,proof,recover,pins} from '../supabase/functions/bucks-watchdog/policy.ts';
const at=x=>Date.parse('2026-12-30T'+x+':00-05:00');
const slot=due(at('09:53')), pm=due(at('16:46'));
const run={id:1,head_branch:'main',event:'schedule',status:'completed',conclusion:'success',run_attempt:1,
  created_at:'2026-12-30T14:38:00Z',run_started_at:'2026-12-30T14:38:10Z',updated_at:'2026-12-30T14:39:00Z'};
const steps=[{name:'Evaluate virtual sellers',started_at:run.run_started_at,conclusion:'success'},
  {name:'Send the scoped summary to Bucks Timing',completed_at:run.updated_at,conclusion:'success'}];
test('clock and SQL cover all nine slots with grace and follow-up',()=>{
  const sql=readFileSync(new URL('../supabase/migrations/20261230235950_bucks_watchdog.sql',import.meta.url),'utf8');
  const times=[...sql.matchAll(/'(\d\d:\d\d)'/g)].map(x=>x[1]);
  assert.equal(times.length,18);
  assert.equal(new Set(times.map(x=>due(at(x)).key)).size,9);
  for(const x of times)assert.ok([15,20].includes((at(x)-due(at(x)).t)/60000));
  assert.equal(due(at('09:52')),undefined);
  assert.equal(due(at('16:45')),undefined);
  assert.equal(due(at('23:51')),undefined);
  assert.equal(slot.file,seller);
  assert.equal(slot.cutoff,at('09:35'));
  assert.equal(pm.file,forward);
  assert.deepEqual(pm.inputs,{expected_session:'2026-12-30',dry_run:false,portfolio:'both'});
});
test('DST, weekend, holiday and early close',()=>{
  assert.equal(due(Date.parse('2026-07-06T13:53Z')).file,seller);
  for(const x of ['2026-12-25T14:53Z','2026-12-26T14:53Z','2026-12-24T19:32Z'])assert.equal(due(Date.parse(x)),undefined);
  assert.equal(due(Date.parse('2026-12-24T21:22Z')).cutoff,Date.parse('2026-12-24T18:00Z'));
});
test('evening checks prior session and prevents repeat',()=>{
  assert.equal(checkSession(pm,'2026-12-29'),'continue');
  for(const d of [null,pm.day,'2026-12-28','2026-12-31'])assert.notEqual(checkSession(pm,d),'continue');
  assert.equal(assess(pm,[{...run,run_started_at:'2026-12-30T21:31Z',updated_at:'2026-12-30T21:33Z'}],at('16:46')),'evening-attempt-exists');
});
test('replay proof requires both steps and sufficient cutoff',()=>{
  assert.ok(proof(slot,steps));
  assert.ok(!proof(due(at('10:32')),steps));
  assert.ok(!proof(slot,[steps[0]]));
  assert.ok(!proof(slot,[steps[0],{...steps[1],conclusion:'skipped'}]));
  assert.equal(assess(slot,[run],at('09:53')),'inspect-replay');
  assert.equal(assess(due(at('10:32')),[run],at('10:32')),'missing');
});
test('active, failed, manual retry, skipped, malformed and wrong branch block dispatch',()=>{
  for(const patch of [{status:'queued'},{conclusion:'failure'},{event:'workflow_dispatch',run_attempt:2},
    {conclusion:'skipped'},{updated_at:'?'},{head_branch:'test'}])
    assert.notEqual(assess(slot,[{...run,...patch}],at('09:53')),'missing');
});
test('concurrent claims, ambiguous POST, late arrival and expired slot',async()=>{
  let calls=0,locked=false;
  const claim=async()=>locked?false:(locked=true);
  const send=async()=>{calls++;throw Error('timeout')};
  const go=()=>recover(slot,true,async()=>'missing',claim,send,()=>at('09:53'));
  await Promise.allSettled([go(),go(),go()]);
  assert.equal(await go(),'claimed');
  let count=0;
  assert.equal(await recover(slot,true,async()=>++count===1?'missing':'busy',async()=>true,send),'busy');
  assert.equal(await recover(slot,true,async()=>'missing',async()=>true,send,()=>at('11:00')),'expired');
  assert.equal(calls,1);
});
test('mock Edge Function checks health, mode, switches, workflow pins and exact dispatch body',async()=>{
  const id='11111111-1111-1111-1111-111111111111',secret='a'.repeat(40);
  const env={BUCKS_WATCH_SECRET:secret,BUCKS_WATCH_MODE:'observe',BUCKS_WATCH_EXPERIMENT:id,
    SUPABASE_URL:'https://example.invalid',SUPABASE_SERVICE_ROLE_KEY:'fake',BUCKS_RUNNER_TOKEN:'fake',
    BUCKS_WATCH_GITHUB_TOKEN:'fake',BUCKS_WATCH_REPO:'example/bucks-private-runner'};
  globalThis.Deno={env:{get:k=>env[k]},serve:()=>{}};
  const {handler}=await import('../supabase/functions/bucks-watchdog/index.ts');
  let last='2026-12-29',jobSteps=steps;
  let file=seller,enabled='true',sha=pins[file],online=true,runs=[],sent=[];
  const original=globalThis.fetch,clock=Date.now;
  Date.now=()=>at(file===seller?'09:53':'16:46');
  globalThis.fetch=async(url,opts)=>{
    const path=new URL(url).pathname.replace('/repos/'+env.BUCKS_WATCH_REPO,'');
    const exp={active:true,last_session:last,artifact_verified:true};
    const json=x=>Response.json(x);
    if(path.endsWith('/bucks_experiments'))return json([exp]);
    if(path.endsWith('/bucks-control')){if(!online)throw Error('unavailable');return json({...exp,experiment_id:id})}
    if(path.endsWith('/bucks_watch_record'))return json(true);
    if(!path)return json({private:true,archived:false,default_branch:'main',full_name:env.BUCKS_WATCH_REPO});
    if(path.includes('/contents/'))return json({sha});
    if(path.includes('/variables/')){const name=path.split('/').pop();return json({name,value:name==='SELLER_CHECKPOINTS'?enabled:name==='SELLER_SYMBOL'?'ARM':'true'})}
    if(path.endsWith('/runs'))return json({total_count:runs.length,workflow_runs:runs});
    if(path.endsWith('/jobs'))return json({total_count:1,jobs:[{steps:jobSteps}]});
    if(path.endsWith('/dispatches')){sent.push(JSON.parse(opts.body));return new Response(null,{status:204})}
    if(path.endsWith(file))return json({state:'active',path:'.github/workflows/'+file});
    throw Error('unexpected');
  };
  const call=async()=> (await (await handler(new Request('https://example.invalid',{method:'POST',headers:{'x-bucks-watch':secret}}))).json()).result;
  try{
    assert.equal((await handler(new Request('https://example.invalid',{method:'POST'}))).status,403);
    assert.equal(await call(),'observe-missing');
    env.BUCKS_WATCH_MODE='enabled';
    online=false;assert.equal(await call(),'verification-unavailable');online=true;
    enabled='false';assert.equal(await call(),'disabled');enabled='true';
    sha='other';assert.equal(await call(),'workflow-changed');sha=pins[file];
    runs=[run];assert.equal(await call(),'delivered');runs=[];
    assert.equal(sent.length,0);
    assert.equal(await call(),'requested');
    file=forward;sha=pins[file];assert.equal(await call(),'requested');
    last=pm.day;
    assert.equal(await call(),'primary-recorded-check-swing');
    runs=[{...run,run_started_at:'2026-12-30T21:31:00Z',updated_at:'2026-12-30T21:41:00Z'}];
    jobSteps=[{name:'Publish private swing summary',conclusion:'success'}];
    assert.equal(await call(),'primary-recorded-swing-published');
    assert.deepEqual(sent,[{ref:'main'},{ref:'main',inputs:pm.inputs}]);
  }finally{globalThis.fetch=original;Date.now=clock}
});
