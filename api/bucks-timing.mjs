import { getCache } from '@vercel/functions';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { z } from 'zod';

const issuer = 'https://token.actions.githubusercontent.com';
const keys = createRemoteJWKSet(new URL(issuer + '/.well-known/jwks'));
const audience = 'https://reminder-app-learn-simple-xglp.vercel.app/api/bucks-timing';
const workflow = 'akhireddy130300l/bucks-private-runner/.github/workflows/seller-checkpoints.yml@refs/heads/main';
const clock = z.string().regex(/^\d\d:\d\d$/);
const row = z.object({
  name: z.enum(['Open','Close','Technical','Forest + news']),
  at: clock, status: z.enum(['waiting','scheduled','sold','missing']),
  price: z.number().positive().nullable(), net: z.number().positive().nullable(),
  reason: z.string().max(120)
}).strict().refine(r => (r.price !== null) === (r.status === 'sold') &&
  (r.net !== null) === (r.status === 'sold'));
const packet = z.object({
  experiment: z.string().uuid(), symbol: z.string().regex(/^[A-Z]{1,5}$/),
  day: z.string().date(), through: clock, final: z.boolean(),
  evaluated: z.number().int().min(0).max(78), sessions: z.number().int().positive(),
  rows: z.array(row).length(4).refine(rs => new Set(rs.map(r=>r.name)).size === 4)
}).strict();

const swingWorkflow = workflow.replace('seller-checkpoints.yml','bucks-forward.yml');
const symbol = z.string().regex(/^[A-Z][A-Z0-9.-]{0,9}$/);
const timings = ["Random forest", "Forest + news", "Extra trees", "Ridge", "Elastic net", "Gradient boosting", "Histogram boosting", "Decision tree", "Neighbors", "Neural network", "Median ensemble"];
const votePacket=z.object({
  leader:symbol.nullable(),share:z.number().min(0).max(1),selectors:z.number().int().min(0).max(11),
  sessions:z.number().int().nonnegative(),trades:z.number().int().nonnegative(),
  action:z.enum(['BUY','HOLD','EXIT','CASH']),symbol:symbol.nullable(),reason:z.string().max(120),
  value:z.number().nonnegative(),chosen:z.string().min(1).max(60).nullable(),
  policy:z.enum(['5 sessions','10 sessions','20 sessions','Adaptive','Adaptive + news']),
  timing:z.enum(timings),
  fill:z.object({side:z.enum(['Bought','Sold']),symbol,price:z.number().positive(),
    at:clock,method:z.enum(['Time fallback','Intraday forecast','Insufficient data'])}).strict().nullable()
}).strict().refine(v=>(v.action==='CASH')===(v.symbol===null) &&
  (!v.chosen || v.sessions>=60) && (v.action!=='BUY' || (v.leader===v.symbol && v.selectors>=3 && v.share>=.25)));
const swingPacket = z.object({
  experiment:z.string().uuid(), kind:z.literal('swing'), through:z.literal('evening'),
  day:z.string().date(),
  vote:votePacket.optional(),
  arm:z.object({inception:z.string().date(),shares:z.literal(1.718558),
    initial:z.number().positive(),movement:z.number(),fee:z.number().positive(),
    net:z.number().positive()}).strict().refine(a=>Math.abs(a.initial+a.movement-a.fee-a.net)<1e-7).optional(),
  rows:z.array(z.object({
    timing:z.enum(timings).optional(),
    model:z.string().min(1).max(60),
    policy:z.enum(['5 sessions','10 sessions','20 sessions','Adaptive','Adaptive + news']),
    symbol:symbol.nullable(), age:z.number().int().nonnegative(),
    action:z.enum(['BUY','HOLD','EXIT','CASH']), reason:z.string().max(120),
    value:z.number().nonnegative(), trades:z.number().int().nonnegative(),
    news:z.number().int().min(-1).max(1).nullable(), outlook:z.number().nullable(),
    allocation:z.number().min(0).max(1),
    fill:z.object({side:z.enum(['Bought','Sold']),symbol,price:z.number().positive(),
      at:clock,method:z.enum(['Time fallback','Intraday forecast','Insufficient data'])}).strict().nullable()
  }).strict()).max(605).refine(rs=>{
    const legacy=rs.length===55;
    return (legacy || rs.length===605) && rs.every(r=>legacy === (r.timing===undefined)) &&
      new Set(rs.map(r=>r.model)).size===11 &&
      new Set(rs.map(r=>JSON.stringify([r.model,r.policy,r.timing]))).size===rs.length;
  })
}).strict();

async function owner(auth) {
  const url = new URL('/functions/v1/bucks-control', process.env.VITE_SUPABASE_URL);
  const response = await fetch(url, {
    method:'POST', redirect:'error', signal:AbortSignal.timeout(12000),
    headers:{authorization:auth, apikey:process.env.VITE_SUPABASE_PUBLISHABLE_KEY,
      'content-type':'application/json'}, body:JSON.stringify({action:'status'})
  });
  if (!response.ok) return null;
  return (await response.json()).experiment?.id;
}

export default async function handler(req,res) {
  res.setHeader('Cache-Control','private, no-store');
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Bearer ')) return res.status(401).end();
  const cache = getCache({namespace:'concept-replay-bucks-timing-v1'});
  try {
    if (req.method === 'GET') {
      const id = await owner(auth);
      if (!id) return res.status(403).end();
      return res.status(200).json({records: await cache.get(id) ?? [], swing: await cache.get('swing:'+id) ?? null});
    }
    if (req.method !== 'POST') return res.status(405).end();
    const verified = await jwtVerify(auth.slice(7),keys,{
      issuer,audience,algorithms:['RS256'],maxTokenAge:'5m',requiredClaims:['exp'],
    }).catch(()=>null);
    const p = verified?.payload;
    if (!p || p.repository_id !== '1513457220' || ![workflow,swingWorkflow].includes(p.workflow_ref) ||
        p.ref !== 'refs/heads/main' || !['push','schedule','workflow_dispatch'].includes(p.event_name))
      return res.status(403).end();
    if (p.workflow_ref===swingWorkflow) {
      const result=swingPacket.safeParse(req.body);
      if (!result.success) return res.status(400).end();
      const {experiment,day,rows,arm,vote}=result.data;
      if (vote && (!arm || rows.length!==605 || (vote.chosen && !rows.some(r=>r.model===vote.chosen))))
        return res.status(400).end();
      const key='swing:'+experiment;
      const prior=await cache.get(key);
      if ((prior?.vote && !vote) || (prior?.arm && !arm) || prior?.day>day || (prior?.rows?.length===605 && rows.length!==605)) return res.status(409).end();
      await cache.set(key,{day,rows,arm,vote},{ttl:60*60*24*30});
      const storedSwing=await cache.get(key);
      if (storedSwing?.day!==day || storedSwing.rows?.length!==rows.length || storedSwing.arm?.net!==arm?.net || storedSwing.vote?.sessions!==vote?.sessions) return res.status(503).end();
      return res.status(200).json({saved:true});
    }
    const parsed = packet.safeParse(req.body);
    if (!parsed.success) return res.status(400).end();
    const {experiment,...entry} = parsed.data;
    const records = await cache.get(experiment) ?? [];
    const filtered = records.filter(r => !(r.day===entry.day && r.symbol===entry.symbol && r.through===entry.through));
    filtered.push({...entry, received:new Date().toISOString()});
    filtered.sort((a,b)=>(a.day+a.through).localeCompare(b.day+b.through));
    const recent = filtered.filter(r=>r.final || r.day===filtered.at(-1).day).slice(-40);
    await cache.set(experiment,recent,{ttl:60*60*24*30});
    const stored = await cache.get(experiment);
    if (!stored?.some(r=>r.day===entry.day && r.symbol===entry.symbol && r.through===entry.through))
      return res.status(503).end();
    return res.status(200).json({saved:true});
  } catch {
    return res.status(503).json({error:'Timing data unavailable'});
  }
}
