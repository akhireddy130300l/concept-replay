import {isSession,nyTime,closeTime,addDays} from '../_shared/bucks/calendar.ts';

export const seller='seller-checkpoints.yml', forward='bucks-forward.yml';
export const pins: Record<string,string> = {
  [seller]:'0bdc9256e188b048d20eb073c4d45892d56040ac',
  [forward]:'5b30a456c6a0e3682d9c38333c2bd31796f550d1'
};
const minute=60000;
export function due(now:number) {
  const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York'}).format(now);
  if(!isSession(day)) return;
  const close=closeTime(day);
  const times=[nyTime(day,9,38),...[10,11,12,13,14,15].map(h=>nyTime(day,h,17)),
    nyTime(day,16,7)].filter(t=>t<close || t===nyTime(day,16,7));
  const evening=nyTime(day,16,31);
  // Only the first two checks after the grace period can launch a job.
  for(const t of [...times,evening]){
    if(now<t+15*minute || now>=t+25*minute) continue;
    const file=t===evening?forward:seller;
    const cutoff=Math.min(close,Math.floor(t/(5*minute))*5*minute);
    return {day,file,t,cutoff,key:day+'/'+file+'/'+t,
      since:file===forward?close:nyTime(day,9,30),
      inputs:file===forward?{expected_session:day,portfolio:'both',dry_run:false}:undefined};
  }
}
export type Slot=NonNullable<ReturnType<typeof due>>;
export function checkSession(s:Slot,last:string|null){
  if(s.file===seller) return 'continue';
  if(last===s.day) return 'primary-recorded-check-swing';
  let prior=addDays(s.day,-1);
  while(!isSession(prior)) prior=addDays(prior,-1);
  return last===prior?'continue':'session-uncertain';
}
export type Run={id:number;head_branch:string;event:string;status:string;conclusion:string|null;
  run_attempt:number;created_at:string;updated_at:string;run_started_at:string};
export type Step={name:string;conclusion:string;started_at:string;completed_at:string};
export function assess(s:Slot,runs:Run[],now:number){
  for(const r of runs){
    if(r.head_branch!=='main'||!Number.isSafeInteger(r.id)) return 'uncertain';
    if(r.status!=='completed') return 'busy';
    if(r.event==='push') continue;
    if(!['schedule','workflow_dispatch'].includes(r.event)) return 'uncertain';
    const start=Date.parse(r.run_started_at),end=Date.parse(r.updated_at);
    if(!Number.isFinite(start+end)||end<start||end>now+minute) return 'uncertain';
    if(end<s.since) continue;
    if(s.file===forward) return 'evening-attempt-exists';
    // A completed replay from before this bar cannot cover this checkpoint.
    if(end<s.cutoff+30000) continue;
    if(r.run_attempt!==1||r.conclusion!=='success') return 'attempt-needs-review';
    return 'inspect-replay';
  }
  return 'missing';
}
export function proof(s:Slot,steps:Step[]){
  const replay=steps.find(x=>x.name==='Evaluate virtual sellers');
  const publish=steps.find(x=>x.name==='Send the scoped summary to Bucks Timing');
  // checkpoint.py rounds down to a completed five-minute bar after 30s.
  // Never assume coverage from a workflow completion timestamp.
  return replay?.conclusion==='success' && publish?.conclusion==='success'
    && Date.parse(replay.started_at)>=s.cutoff+30000
    && Date.parse(publish.completed_at)>=Date.parse(replay.started_at);
}
export async function recover(s:Slot,live:boolean,inspect:()=>Promise<string>,
  claim:()=>Promise<boolean>,send:()=>Promise<number>,clock=Date.now){
  const state=await inspect();
  if(state!=='missing') return state;
  if(!live) return 'observe-missing';
  if(!await claim()) return 'claimed';
  const fresh=await inspect();
  if(fresh!=='missing') return fresh;
  if(due(clock())?.key!==s.key) return 'expired';
  const status=await send(); // Never repeat an ambiguous POST.
  return [200,201,204].includes(status)?'requested':'dispatch-rejected';
}
