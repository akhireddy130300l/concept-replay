ALTER POLICY "Authorized users can read insight cache" ON public.stock_ticker_insight_cache USING (EXISTS(SELECT 1 FROM public.portfolio_feature_access a WHERE a.user_id=(select auth.uid()) AND a.enabled));
REVOKE INSERT,UPDATE,DELETE ON public.speaking_sessions FROM anon,authenticated;
REVOKE INSERT,UPDATE,DELETE ON public.speaking_user_state FROM anon,authenticated;
GRANT INSERT(user_id,preferred_mode,speaking_gate_started_at,require_speaking_for_stock) ON public.speaking_user_state TO authenticated;
GRANT UPDATE(preferred_mode,speaking_gate_started_at,require_speaking_for_stock) ON public.speaking_user_state TO authenticated;
GRANT ALL ON public.speaking_sessions,public.speaking_user_state TO service_role;
CREATE OR REPLACE FUNCTION public.pin_speaking_gate_start() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
 IF (select auth.role()) = 'authenticated' THEN
  IF TG_OP='INSERT' THEN NEW.speaking_gate_started_at=now(); ELSE NEW.speaking_gate_started_at=coalesce(OLD.speaking_gate_started_at,now()); END IF;
 END IF; RETURN NEW; END $$;
CREATE TRIGGER pin_speaking_gate_start BEFORE INSERT OR UPDATE OF speaking_gate_started_at ON public.speaking_user_state FOR EACH ROW EXECUTE FUNCTION public.pin_speaking_gate_start();
CREATE OR REPLACE FUNCTION public.record_verified_speaking_session(p_user_id uuid,p_session jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE t date := (p_session->>'session_date')::date; r public.speaking_user_state%ROWTYPE; s integer;
BEGIN
 IF coalesce((p_session->'feedback'->>'meaningful_attempt')::boolean,false) IS NOT TRUE OR length(p_session->'rounds'->>'opening')<40 OR length(p_session->'rounds'->>'pressure')<40 OR length(p_session->'rounds'->>'close')<40 THEN RAISE EXCEPTION 'Incomplete speaking practice'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(p_user_id::text,1));
 INSERT INTO public.speaking_user_state(user_id,speaking_gate_started_at) VALUES(p_user_id,now()) ON CONFLICT(user_id) DO NOTHING;
 SELECT * INTO r FROM public.speaking_user_state WHERE user_id=p_user_id FOR UPDATE;
 IF EXISTS(SELECT 1 FROM public.speaking_sessions WHERE user_id=p_user_id AND session_date=t) THEN RETURN to_jsonb(r); END IF;
 INSERT INTO public.speaking_sessions(user_id,session_date,mode,scenario_title,scenario_prompt,transcript,feedback,rounds,improvement_target,improvement_target_met,main_weakness,is_recovery) VALUES(p_user_id,t,p_session->>'mode',p_session->>'scenario_title',p_session->>'scenario_prompt',p_session->>'transcript',p_session->'feedback',p_session->'rounds',p_session->>'improvement_target',p_session->'feedback'->>'improvement_target_met',p_session->'feedback'->>'main_weakness',false);
 s := CASE WHEN r.last_completed_date=t THEN r.current_streak WHEN r.last_completed_date=t-1 THEN r.current_streak+1 ELSE 1 END;
 UPDATE public.speaking_user_state SET current_streak=s,longest_streak=greatest(longest_streak,s),missed_count=0,paused=false,last_completed_date=t,next_improvement_target=p_session->'feedback'->>'tomorrows_drill',last_main_weakness=p_session->'feedback'->>'main_weakness',updated_at=now() WHERE user_id=p_user_id RETURNING * INTO r;
 RETURN to_jsonb(r);
END $$;
REVOKE ALL ON FUNCTION public.record_verified_speaking_session(uuid,jsonb) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.record_verified_speaking_session(uuid,jsonb) TO service_role;
REVOKE UPDATE ON public.learned_topics FROM authenticated;
GRANT UPDATE(title,description,next_revision_date,revision_count,deleted_at,is_daily) ON public.learned_topics TO authenticated;
REVOKE INSERT ON public.opportunity_ideas FROM anon,authenticated;