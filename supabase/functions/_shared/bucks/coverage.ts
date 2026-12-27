import {MODELS,type Forecast,type Bar} from './engine.ts';
// Coverage gates are setup evidence, never a claim of trading readiness.
export function coverageChecks(universe:string[],eligible:string[],models:Record<string,Forecast[]>,bars:Bar[],session:string){
 const set=new Set(eligible);const universeSet=new Set(universe);
 if(set.size!==eligible.length||eligible.some(t=>!universeSet.has(t)))throw Error('invalid_feature_eligibility');
 const market=new Set(bars.filter(b=>b.session===session&&b.volume>0&&b.actions_complete&&!b.actions.some(a=>a.type==='unsupported')).map(b=>b.ticker));
 const inference=Object.fromEntries(MODELS.map(m=>[m,eligible.length?models[m].filter(r=>set.has(r.ticker)&&r.value!==null&&!r.failure).length/eligible.length:0]));
 const marketCoverage=universe.length?universe.filter(t=>market.has(t)).length/universe.length:0;
 const featureCoverage=universe.length?eligible.length/universe.length:0;
 return {verified:universe.length>=400&&featureCoverage>=0.8&&marketCoverage>=0.95&&MODELS.every(m=>inference[m]>=0.95),universe_count:universe.length,feature_eligible:eligible.length,feature_coverage:featureCoverage,market_coverage:marketCoverage,inference,minimums:{universe:400,features:0.8,market:0.95,inference:0.95}};
}
