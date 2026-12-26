CREATE TABLE public.email_quiz_claims (quiz_id uuid PRIMARY KEY, user_id uuid NOT NULL, claimed_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.email_quiz_claims TO service_role;
ALTER TABLE public.email_quiz_claims ENABLE ROW LEVEL SECURITY;
CREATE INDEX email_quiz_claims_user_idx ON public.email_quiz_claims(user_id, claimed_at DESC);
REVOKE INSERT, UPDATE, DELETE ON public.user_rewards FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.quiz_responses FROM anon, authenticated;
GRANT ALL ON public.user_rewards, public.quiz_responses TO service_role;
DROP POLICY IF EXISTS "Users can insert their own rewards" ON public.user_rewards;
DROP POLICY IF EXISTS "Users can update their own rewards" ON public.user_rewards;
DROP POLICY IF EXISTS "Users can insert their own quiz responses" ON public.quiz_responses;
CREATE OR REPLACE FUNCTION public.record_verified_email_quiz(p_user_id uuid, p_topic_id uuid, p_quiz_id uuid, p_question text, p_selected text, p_correct text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.user_rewards%ROWTYPE; t date := (now() AT TIME ZONE 'UTC')::date; pts integer; streak integer; new_rank text;
BEGIN
 IF length(p_question) NOT BETWEEN 1 AND 2000 OR length(p_selected) NOT BETWEEN 1 AND 1000 OR length(p_correct) NOT BETWEEN 1 AND 1000 THEN RAISE EXCEPTION 'Invalid quiz'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(p_user_id::text, 0));
 IF NOT EXISTS(SELECT 1 FROM public.learned_topics WHERE id=p_topic_id AND user_id=p_user_id AND deleted_at IS NULL) THEN RETURN jsonb_build_object('ok',false); END IF;
 IF EXISTS(SELECT 1 FROM public.email_quiz_claims WHERE quiz_id=p_quiz_id) OR EXISTS(SELECT 1 FROM public.quiz_responses WHERE user_id=p_user_id AND topic_id=p_topic_id AND question=p_question AND answered_at >= t::timestamptz AND answered_at < (t+1)::timestamptz) THEN RETURN jsonb_build_object('ok',true,'already_answered',true); END IF;
 INSERT INTO public.email_quiz_claims(quiz_id,user_id) VALUES(p_quiz_id,p_user_id);
 INSERT INTO public.quiz_responses(user_id,topic_id,question,selected_answer,correct_answer,is_correct) VALUES(p_user_id,p_topic_id,p_question,p_selected,p_correct,p_selected=p_correct);
 INSERT INTO public.user_rewards(user_id) VALUES(p_user_id) ON CONFLICT(user_id) DO NOTHING;
 SELECT * INTO r FROM public.user_rewards WHERE user_id=p_user_id FOR UPDATE;
 pts := CASE WHEN p_selected=p_correct THEN 10 ELSE 2 END;
 streak := CASE WHEN r.last_quiz_date=t THEN r.current_streak WHEN r.last_quiz_date=t-1 THEN r.current_streak+1 ELSE 1 END;
 new_rank := CASE WHEN r.total_points+pts>=2000 THEN 'Conqueror' WHEN r.total_points+pts>=1200 THEN 'Ace' WHEN r.total_points+pts>=800 THEN 'Crown' WHEN r.total_points+pts>=500 THEN 'Diamond' WHEN r.total_points+pts>=300 THEN 'Platinum' WHEN r.total_points+pts>=150 THEN 'Gold' WHEN r.total_points+pts>=50 THEN 'Silver' ELSE 'Bronze' END;
 UPDATE public.user_rewards SET total_points=total_points+pts,current_streak=streak,longest_streak=greatest(longest_streak,streak),correct_answers=correct_answers+CASE WHEN p_selected=p_correct THEN 1 ELSE 0 END,wrong_answers=wrong_answers+CASE WHEN p_selected=p_correct THEN 0 ELSE 1 END,total_quizzes=total_quizzes+1,rank=new_rank,last_quiz_date=t,updated_at=now() WHERE user_id=p_user_id RETURNING * INTO r;
 RETURN jsonb_build_object('ok',true,'points',pts,'rewards',jsonb_build_object('total_points',r.total_points,'current_streak',r.current_streak,'rank',r.rank));
END $$;
REVOKE ALL ON FUNCTION public.record_verified_email_quiz(uuid,uuid,uuid,text,text,text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_verified_email_quiz(uuid,uuid,uuid,text,text,text) TO service_role;
CREATE OR REPLACE FUNCTION public.award_topic_streak() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE t date := (now() AT TIME ZONE 'UTC')::date; s integer;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended(NEW.user_id::text,0));
 INSERT INTO public.user_rewards(user_id) VALUES(NEW.user_id) ON CONFLICT(user_id) DO NOTHING;
 SELECT CASE WHEN last_topic_date=t THEN topic_streak WHEN last_topic_date=t-1 THEN topic_streak+1 ELSE 1 END INTO s FROM public.user_rewards WHERE user_id=NEW.user_id FOR UPDATE;
 UPDATE public.user_rewards SET topic_streak=s,longest_topic_streak=greatest(longest_topic_streak,s),last_topic_date=t,updated_at=now() WHERE user_id=NEW.user_id;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.award_topic_streak() FROM public, anon, authenticated;
CREATE TRIGGER award_topic_streak_after_insert AFTER INSERT ON public.learned_topics FOR EACH ROW EXECUTE FUNCTION public.award_topic_streak();
DO $$ DECLARE p record; BEGIN
 FOR p IN SELECT tablename,policyname FROM pg_policies WHERE schemaname='public' AND cmd='SELECT' AND qual='true' AND roles=ARRAY['authenticated']::name[] AND tablename IN ('backtest_runs','backtest_equity_curve','rl_experiences','swing_feature_store','prediction_history','model_versions','trained_models','model_metrics','ml_feature_statistics','ml_data_drift','ml_data_quality_log','historical_replay_chunk_scores','historical_training_runs','historical_replay_day_logs','ml_universe_russell1000','market_regimes') LOOP
 EXECUTE format('ALTER POLICY %I ON public.%I USING (EXISTS (SELECT 1 FROM public.portfolio_feature_access a WHERE a.user_id=(select auth.uid()) AND a.enabled))',p.policyname,p.tablename);
 END LOOP;
END $$;
DROP POLICY IF EXISTS "read model versions" ON public.model_versions;
DROP POLICY IF EXISTS "read trained models" ON public.trained_models;
DROP POLICY IF EXISTS "read model metrics" ON public.model_metrics;
CREATE OR REPLACE FUNCTION public.validate_opportunity_action_owner() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.opportunity_ideas WHERE id=NEW.idea_id AND user_id=NEW.user_id AND deleted_at IS NULL) THEN RAISE EXCEPTION 'Idea is not available to this account' USING ERRCODE='42501'; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.validate_opportunity_action_owner() FROM public,anon,authenticated;
CREATE TRIGGER validate_opportunity_action_owner BEFORE INSERT OR UPDATE OF user_id,idea_id ON public.opportunity_actions FOR EACH ROW EXECUTE FUNCTION public.validate_opportunity_action_owner();