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
      return res.status(200).json({records: await cache.get(id) ?? []});
    }
    if (req.method !== 'POST') return res.status(405).end();
    const verified = await jwtVerify(auth.slice(7),keys,{
      issuer,audience,algorithms:['RS256'],maxTokenAge:'5m',requiredClaims:['exp'],
    }).catch(()=>null);
    const p = verified?.payload;
    if (!p || p.repository_id !== '1513457220' || p.workflow_ref !== workflow ||
        p.ref !== 'refs/heads/main' || !['push','schedule','workflow_dispatch'].includes(p.event_name))
      return res.status(403).end();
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
