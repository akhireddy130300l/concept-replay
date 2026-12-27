export const RESEARCH_GATES={version:'forward_research_v1',min_matured_dates:60,min_scored:500,classifier_auc:0.55,max_brier:0.25,max_ece:0.05,min_on_time_coverage:0.95} as const;
export function researchChecks(model:string,m:any){const check=(name:string,value:number|undefined,test:(n:number)=>boolean)=>({name,status:value==null?'Pending':test(Number(value))?'Met':'Not met'});return [
 check('Distinct matured dates',m?.matured_dates,n=>n>=RESEARCH_GATES.min_matured_dates),
 check('Scored forecasts',m?.matured,n=>n>=RESEARCH_GATES.min_scored),
 check('On-time output coverage',m?.forecasts?m.on_time_outputs/m.forecasts:undefined,n=>n>=RESEARCH_GATES.min_on_time_coverage),
 ...(model==='Ridge'?[]:[check('Classifier AUC ≥ 0.55',m?.auc,n=>n>=RESEARCH_GATES.classifier_auc),check('Probability calibration',m?.brier==null||m?.ece==null?undefined:Math.max(m.brier/RESEARCH_GATES.max_brier,m.ece/RESEARCH_GATES.max_ece),n=>n<=1)]),
 {name:'Funded benchmark-relative uncertainty',status:'Pending'},
 {name:'Independent identity/universe review',status:'Pending'},
 ];}
/** Deterministic moving-block uncertainty; overlapping returns are not independent rows. */
export function blockInterval(differences:number[],block=10){if(differences.length<60)return {status:'Pending',dates:differences.length};let seed=42;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296;};const means=[];for(let run=0;run<400;run++){let sum=0,n=0;while(n<differences.length){const start=Math.floor(random()*Math.max(1,differences.length-block+1));for(let j=0;j<block&&n<differences.length;j++,n++)sum+=differences[start+j];}means.push(sum/n);}means.sort((a,b)=>a-b);return {status:'Measured',dates:differences.length,mean:differences.reduce((a,b)=>a+b,0)/differences.length,lower:means[10],upper:means[389],block_sessions:block};}
