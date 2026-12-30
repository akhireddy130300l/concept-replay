import {assess,checkSession,due,pins,proof,recover,seller,type Run,type Slot} from './policy.ts';

function env(key:string){
  const value=Deno.env.get(key);
  if(!value) throw Error('configuration');
  return value;
}
async function authenticated(req:Request){
  const digest=async (x:string)=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(x)));
  const token=env('BUCKS_WATCH_SECRET');
  if(token.length<32) return false;
  const a=await digest(token), b=await digest(req.headers.get('x-bucks-watch')??'');
  return a.reduce((v,x,i)=>v|(x^b[i]),0)===0;
}
async function request(url:string,headers:Record<string,string>,body?:unknown){
  return await fetch(url,{method:body===undefined?'GET':'POST',redirect:'error',
    signal:AbortSignal.timeout(6000),headers:{...headers,'Content-Type':'application/json'},
    body:body===undefined?undefined:JSON.stringify(body)});
}
async function read(r:Response){
  if(!r.ok) throw Error('dependency');
  return await r.json();
}
function gh(path:string,body?:unknown){
  const repo=env('BUCKS_WATCH_REPO');
  if(!/^[\w.-]+\/bucks-private-runner$/.test(repo)||repo.startsWith('.')) throw Error('repo');
  return request('https://api.github.com/repos/'+repo+path,{
    Authorization:'Bearer '+env('BUCKS_WATCH_GITHUB_TOKEN'),Accept:'application/vnd.github+json',
    'X-GitHub-Api-Version':'2022-11-28','User-Agent':'Bucks-Watchdog'},body);
}
async function api(path:string){return read(await gh(path))}
async function variable(name:string){
  const r=await gh('/actions/variables/'+name);
  if(r.status===404 && name!=='BUCKS_ENABLED') return '';
  const v=await read(r);
  if(v.name!==name||typeof v.value!=='string') throw Error('variable');
  return v.value;
}
function db(path:string,body?:unknown){
  const key=env('SUPABASE_SERVICE_ROLE_KEY');
  return request(env('SUPABASE_URL')+'/rest/v1/'+path,{apikey:key,Authorization:'Bearer '+key},body);
}
async function inspect(s:Slot){
  const id=env('BUCKS_WATCH_EXPERIMENT');
  if(!/^[a-f0-9-]{36}$/i.test(id)) throw Error('experiment');
  const rows=await read(await db('bucks_experiments?select=active,last_session,artifact_verified&id=eq.'+id+'&deleted_at=is.null'));
  if(rows.length!==1||rows[0].active!==true||rows[0].artifact_verified!==true) return 'inactive';
  const control=await read(await request(env('SUPABASE_URL')+'/functions/v1/bucks-control',
    {Authorization:'Bearer '+env('BUCKS_RUNNER_TOKEN')},{action:'artifact'}));
  if(control.active!==true||control.experiment_id!==id||control.last_session!==rows[0].last_session)
    return 'scope-mismatch';
  const session=checkSession(s,control.last_session);
  if(session==='session-uncertain') return session;
  const path='/actions/workflows/'+s.file;
  const [repo,wf,source,enabled]=await Promise.all([api(''),api(path),
    api('/contents/.github/workflows/'+s.file+'?ref=main'),variable('BUCKS_ENABLED')]);
  if(repo.private!==true||repo.default_branch!=='main'||repo.full_name!==env('BUCKS_WATCH_REPO')
    ||repo.archived!==false||wf.state!=='active'||enabled!=='true') return 'disabled';
  if(source.sha!==pins[s.file]||wf.path!=='.github/workflows/'+s.file) return 'workflow-changed';
  if(s.file===seller && (!['','true'].includes(await variable('SELLER_CHECKPOINTS'))
    || !['','ARM'].includes(await variable('SELLER_SYMBOL')))) return 'disabled';
  const since=encodeURIComponent('>='+new Date(s.since-48*3600000).toISOString());
  const data=await api(path+'/runs?branch=main&per_page=100&created='+since);
  const runs:Run[]=data.workflow_runs;
  if(!Array.isArray(runs)||data.total_count!==runs.length ||
    runs.some(r=>!Number.isFinite(Date.parse(r.created_at)))) return 'history-incomplete';
  if(runs.some(r=>r.status!=='completed'))return 'busy';
  const recent=runs.filter(r=>r.event!=='push'&&!(Date.parse(r.updated_at)<s.since))
    .sort((a,b)=>Date.parse(b.updated_at)-Date.parse(a.updated_at));
  const result=assess(s,recent,Date.now());
  // A recorded primary balance alone says nothing about the independent ledger.
  if(session==='primary-recorded-check-swing'){
    for(const run of recent.slice(0,5)){
      if(run.head_branch!=='main'||!['schedule','workflow_dispatch'].includes(run.event)
        ||run.conclusion!=='success'||!(Date.parse(run.run_started_at)>=s.since)
        ||!Number.isSafeInteger(run.id)) continue;
      const jobs=await api('/actions/runs/'+run.id+'/jobs?filter=latest');
      if(jobs.total_count===1 && jobs.jobs[0].steps.some((x:{name:string;conclusion:string})=>
        x.name==='Publish private swing summary' && x.conclusion==='success'))
        return 'primary-recorded-swing-published';
    }
    return session;
  }
  if(result==='inspect-replay'){
    const jobs=await api('/actions/runs/'+recent[0].id+'/jobs?filter=latest');
    return jobs.total_count===1 && proof(s,jobs.jobs[0].steps)?'delivered':'coverage-uncertain';
  }
  return result;
}
export async function handler(req:Request){
  if(req.method!=='POST'||!await authenticated(req)) return new Response(null,{status:403});
  const mode=Deno.env.get('BUCKS_WATCH_MODE');
  const s=due(Date.now());
  if(!s||!['observe','enabled'].includes(mode??'')) return new Response(null,{status:204});
  const record=async (state:string)=>read(await db('rpc/bucks_watch_record',{slot:s.key,outcome:state}));
  let claimed=false;
  try{
    const result=await recover(s,mode==='enabled',()=>inspect(s),
      async()=>{claimed=(await record('claimed'))===true;return claimed},
      async()=>(await gh('/actions/workflows/'+s.file+'/dispatches',{ref:'main',inputs:s.inputs})).status);
    if(result!=='claimed') await record(result);
    console.info('bucks-watch',s.key,result);
    return Response.json({result});
  }catch{
    const result=claimed?'dispatch-uncertain':'verification-unavailable';
    try{await record(result)}catch{/* Do not expose credentials or response bodies. */}
    console.error('bucks-watch',s.key,result);
    return Response.json({result},{status:503});
  }
}
Deno.serve(handler);
