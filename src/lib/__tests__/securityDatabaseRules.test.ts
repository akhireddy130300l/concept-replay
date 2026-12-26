import { PGlite } from '@electric-sql/pglite';
import { beforeAll,afterAll,describe,it,expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const uid='11111111-1111-4111-8111-111111111111';
const other='22222222-2222-4222-8222-222222222222';
const tid='33333333-3333-4333-8333-333333333333';
const db=new PGlite();
beforeAll(async()=> {
 await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
 CREATE SCHEMA auth; CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$SELECT null::uuid$$;
 CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql AS $$SELECT 'service_role'::text$$;
 CREATE TABLE learned_topics(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL,title text,description text,learned_date timestamptz DEFAULT now(),next_revision_date timestamptz,revision_count int DEFAULT 0,deleted_at timestamptz,is_daily boolean DEFAULT false);
 CREATE TABLE quiz_responses(id uuid DEFAULT gen_random_uuid(),user_id uuid NOT NULL,topic_id uuid NOT NULL REFERENCES learned_topics(id),question text,selected_answer text,correct_answer text,is_correct boolean,answered_at timestamptz DEFAULT now());
 CREATE TABLE user_rewards(id uuid DEFAULT gen_random_uuid(),user_id uuid UNIQUE,total_points int NOT NULL DEFAULT 0,current_streak int DEFAULT 0,longest_streak int DEFAULT 0,correct_answers int DEFAULT 0,wrong_answers int DEFAULT 0,total_quizzes int DEFAULT 0,rank text DEFAULT 'Bronze',last_quiz_date date,updated_at timestamptz DEFAULT now(),topic_streak int DEFAULT 0,longest_topic_streak int DEFAULT 0,last_topic_date date);
 CREATE TABLE portfolio_feature_access(user_id uuid PRIMARY KEY,enabled boolean);
 CREATE TABLE model_versions(id uuid); CREATE TABLE trained_models(id uuid); CREATE TABLE model_metrics(id uuid);
 ALTER TABLE model_versions ENABLE ROW LEVEL SECURITY; ALTER TABLE trained_models ENABLE ROW LEVEL SECURITY; ALTER TABLE model_metrics ENABLE ROW LEVEL SECURITY;
 CREATE POLICY "read model versions" ON model_versions FOR SELECT TO authenticated USING(true);
 CREATE POLICY "read trained models" ON trained_models FOR SELECT TO authenticated USING(true);
 CREATE POLICY "read model metrics" ON model_metrics FOR SELECT TO authenticated USING(true);
 CREATE POLICY "Owners can read model versions" ON model_versions FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM portfolio_feature_access WHERE user_id=auth.uid() AND enabled));
 CREATE POLICY "Owners can read trained models" ON trained_models FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM portfolio_feature_access WHERE user_id=auth.uid() AND enabled));
 CREATE POLICY "Owners can read model metrics" ON model_metrics FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM portfolio_feature_access WHERE user_id=auth.uid() AND enabled));
 CREATE TABLE opportunity_ideas(id uuid PRIMARY KEY,user_id uuid NOT NULL,deleted_at timestamptz);
 CREATE TABLE opportunity_actions(id uuid DEFAULT gen_random_uuid(),user_id uuid NOT NULL,idea_id uuid NOT NULL);
 CREATE TABLE stock_ticker_insight_cache(ticker text); ALTER TABLE stock_ticker_insight_cache ENABLE ROW LEVEL SECURITY;
 CREATE POLICY "Authorized users can read insight cache" ON stock_ticker_insight_cache FOR SELECT TO authenticated USING(true);
 CREATE TABLE speaking_sessions(id uuid DEFAULT gen_random_uuid(),user_id uuid,session_date date,mode text,scenario_title text,scenario_prompt text,transcript text,feedback jsonb,rounds jsonb,improvement_target text,improvement_target_met text,main_weakness text,is_recovery boolean);
 CREATE TABLE speaking_user_state(user_id uuid PRIMARY KEY,preferred_mode text,current_streak int DEFAULT 0,longest_streak int DEFAULT 0,missed_count int DEFAULT 0,last_completed_date date,paused boolean DEFAULT false,speaking_gate_started_at timestamptz,require_speaking_for_stock boolean DEFAULT true,next_improvement_target text,last_main_weakness text,updated_at timestamptz DEFAULT now());
 GRANT ALL ON user_rewards,quiz_responses,speaking_sessions,speaking_user_state,learned_topics,opportunity_ideas TO authenticated;
 `);
 for (const file of ['0010_secure_quiz_rewards_and_research_access.sql','0011_secure_speaking_completion_and_disabled_access.sql'])
  await db.exec(readFileSync(resolve('drizzle/migrations',file),'utf8'));
 await db.query('INSERT INTO learned_topics(id,user_id,title) VALUES($1,$2,$3)',[tid,uid,'Test topic']);
},30000);
afterAll(async()=>{await db.close();});
async function quiz(qid:string,question:string,selected:string,correct:string,user=uid) {
 const r=await db.query<{result:any}>('SELECT record_verified_email_quiz($1,$2,$3,$4,$5,$6) AS result',[user,tid,qid,question,selected,correct]);
 return r.rows[0].result;
}
describe('actual database security rules',()=> {
 it('awards exactly 10 correct points and 2 attempt points',async()=> {
  const correct=await quiz('44444444-4444-4444-8444-444444444444','Question A','right','right');
  expect(correct.points).toBe(10);expect(correct.rewards.total_points).toBe(10);
  const wrong=await quiz('55555555-5555-4555-8555-555555555555','Question B','wrong','right');
  expect(wrong.points).toBe(2);expect(wrong.rewards.total_points).toBe(12);
 });
 it('does not award twice for replayed links or another option for the same quiz',async()=> {
  const a=await quiz('44444444-4444-4444-8444-444444444444','Question A','right','right');
  expect(a.already_answered).toBe(true);
  const b=await quiz('66666666-6666-4666-8666-666666666666','Question A','wrong','right');
  expect(b.already_answered).toBe(true);
  const r=await db.query<{total_points:number}>('SELECT total_points FROM user_rewards WHERE user_id=$1',[uid]);
  expect(r.rows[0].total_points).toBe(12);
 });
 it('rejects quizzes for foreign topics and actions for foreign ideas',async()=> {
  expect((await quiz('77777777-7777-4777-8777-777777777777','Foreign','yes','yes',other)).ok).toBe(false);
  await db.query('INSERT INTO opportunity_ideas(id,user_id) VALUES($1,$2)',[tid,uid]);
  await expect(db.query('INSERT INTO opportunity_actions(user_id,idea_id) VALUES($1,$2)',[other,tid])).rejects.toThrow('Idea is not available');
 });
 it('counts adding multiple topics today as only one streak day',async()=> {
  await db.query('INSERT INTO learned_topics(user_id,title) VALUES($1,$2)',[uid,'Second topic']);
  const r=await db.query<{topic_streak:number}>('SELECT topic_streak FROM user_rewards WHERE user_id=$1',[uid]);
  expect(r.rows[0].topic_streak).toBe(1);
 });
 it('blocks direct reward/session writes and direct calls to privileged recorders',async()=> {
  const r=await db.query<{reward:boolean;session:boolean;quiz:boolean;speaking:boolean}>(`SELECT
   has_table_privilege('authenticated','user_rewards','UPDATE') AS reward,
   has_table_privilege('authenticated','speaking_sessions','INSERT') AS session,
   has_function_privilege('authenticated','record_verified_email_quiz(uuid,uuid,uuid,text,text,text)','EXECUTE') AS quiz,
   has_function_privilege('authenticated','record_verified_speaking_session(uuid,jsonb)','EXECUTE') AS speaking`);
  expect(r.rows[0]).toEqual({reward:false,session:false,quiz:false,speaking:false});
 });
 it('records verified speaking once and keeps streaks unchanged on retry',async()=> {
  const day=new Date().toISOString().slice(0,10);
  const session={session_date:day,mode:'Sales Mode',scenario_title:'Test scenario',scenario_prompt:'Test prompt',transcript:'A meaningful practice transcript',rounds:{opening:'a'.repeat(40),pressure:'b'.repeat(40),close:'c'.repeat(40)},feedback:{meaningful_attempt:true,tomorrows_drill:'Practice clarity'}};
  const run=()=>db.query<{state:any}>('SELECT record_verified_speaking_session($1,$2::jsonb) AS state',[uid,JSON.stringify(session)]);
  expect((await run()).rows[0].state.current_streak).toBe(1);
  expect((await run()).rows[0].state.current_streak).toBe(1);
  const count=await db.query<{count:number}>('SELECT count(*)::int AS count FROM speaking_sessions WHERE user_id=$1',[uid]);
  expect(count.rows[0].count).toBe(1);
 });
});
