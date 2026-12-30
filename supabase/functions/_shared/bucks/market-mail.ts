// Allowlisted research context only. Never pass email HTML, prose or recipients to a runner.
type Input = {ticker:string; oneDayPct?:number; sevenDayPct?:number; volumeRatio?:number; watchlistScore?:number;
  price?:number; twentyDayPct?:number; lowerWatch?:number; upperWatch?:number; riskRewardRaw?:number;
  analystLabel?:string; riskFlags?:string[]};
type Check = {ticker:string; status:string; newsScore:number; riskScore:number};
const valid = /^[A-Z][A-Z0-9.-]{0,9}$/;
const states = ['selected','passed_not_selected','watch_only','needs_confirmation','rejected',
  'news_unavailable','deep_check_failed','skipped_due_to_exa_limit'];
const flags = ['Big one-day move','Very large 7D move','Weak volume','No analyst coverage','Small cap',
  'Since-listing data','Near resistance','Far above support','High volatility','Very overbought',
  'Overbought','Extended above trend','Fading from high','Heavy selling'];
const ratings = ['Strong Buy','Buy','Hold','Underperform','Sell','Strong Sell'];
const fields = ['price','twentyDayPct','lowerWatch','upperWatch','riskRewardRaw','oneDayPct','sevenDayPct','volumeRatio','watchlistScore','newsScore','riskScore'] as const;
export function periods(g:{periodLabel?:string;percentGainRaw:number;todayChangeRaw?:number}) {
  return {oneDayPct:g.periodLabel ? g.todayChangeRaw : g.percentGainRaw,
    sevenDayPct:g.periodLabel==='7-day' ? g.percentGainRaw : undefined};
}
function clean(row:Record<string,unknown>) {
  if (typeof row?.ticker!=='string' || !valid.test(row.ticker) ||
      typeof row.status!=='string' || !states.includes(row.status)) return [];
  const numeric = Object.fromEntries(fields.filter(k=>Number.isFinite(row[k])).map(k=>[k,row[k]]));
  const riskFlags=Array.isArray(row.riskFlags) ? flags.filter(f=>(row.riskFlags as unknown[]).includes(f)) : [];
  if(riskFlags.includes('Since-listing data')) delete numeric.sevenDayPct;
  const analystLabel=ratings.find(r=>r===row.analystLabel);
  return [{ticker:row.ticker,status:row.status,...numeric,analystLabel,riskFlags}];
}
export function encodeMail(inputs:Input[], checks:Check[]) {
  const rows=checks.slice(0,100).flatMap(c=>{
    const matches=inputs.filter(i=>i.ticker===c.ticker);
    const row:Record<string,unknown>={};
    for(const m of matches) {
      for(const k of fields) if(k!=='riskScore' && k!=='newsScore' && Number.isFinite(m[k])) row[k]=m[k];
      if(m.analystLabel && ratings.includes(m.analystLabel)) row.analystLabel=m.analystLabel;
      if(m.riskFlags) row.riskFlags=m.riskFlags;
    }
    return clean({...row,ticker:c.ticker,status:c.status,newsScore:c.newsScore,riskScore:c.riskScore});
  });
  return '<!--bucks-v1:'+btoa(JSON.stringify(rows))+'-->';
}
export function decodeMail(html:string) {
  const matches=[...html.matchAll(/<!--bucks-v1:([A-Za-z0-9+/=]{1,100000})-->/g)];
  if(matches.length!==1) return [];
  try {
    const rows=JSON.parse(atob(matches[0][1]));
    return Array.isArray(rows) && rows.length<=100 ? rows.flatMap(clean) : [];
  } catch { return []; }
}
