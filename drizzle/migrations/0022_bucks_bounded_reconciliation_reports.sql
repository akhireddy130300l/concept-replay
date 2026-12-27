CREATE TABLE public.bucks_runner_reports (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),experiment_id uuid NOT NULL REFERENCES public.bucks_experiments(id),user_id uuid NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),report jsonb NOT NULL);
GRANT SELECT ON public.bucks_runner_reports TO authenticated;
GRANT ALL ON public.bucks_runner_reports TO service_role;
ALTER TABLE public.bucks_runner_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY owner_read ON public.bucks_runner_reports FOR SELECT TO authenticated USING(user_id=(select auth.uid()) AND EXISTS(SELECT 1 FROM public.portfolio_feature_access a WHERE a.user_id=(select auth.uid()) AND a.enabled));
CREATE INDEX ON public.bucks_runner_reports(experiment_id,created_at DESC);
CREATE INDEX ON public.bucks_runner_reports(user_id);
CREATE INDEX ON public.bucks_outcomes(prediction_id,created_at DESC);
CREATE OR REPLACE FUNCTION public.bucks_reconciliation_work(p_experiment uuid,p_session date,p_start date,p_recent boolean) RETURNS TABLE(id uuid,ticker text,entry_session date,exit_session date,attempt integer) LANGUAGE sql STABLE SET search_path=public AS $$
 SELECT p.id,p.ticker,p.entry_session,p.exit_session,(coalesce(o.attempts,0)+1)::integer
 FROM public.bucks_predictions p JOIN public.bucks_daily_batches b ON b.id=p.batch_id
 LEFT JOIN LATERAL(SELECT count(*) AS attempts,bool_or(result->>'status'='scored') AS scored,max(result->>'checked_session') AS checked FROM public.bucks_outcomes WHERE prediction_id=p.id) o ON true
 WHERE p.experiment_id=p_experiment AND b.accepted AND p.value IS NOT NULL AND p.exit_session<=p_session
 AND ((p_recent AND p.entry_session>=p_start) OR (NOT p_recent AND p.entry_session<p_start))
 AND NOT coalesce(o.scored,false) AND coalesce(o.attempts,0)<5 AND coalesce(o.checked,'')<p_session::text
 ORDER BY coalesce(o.attempts,0),p.exit_session,p.id LIMIT CASE WHEN p_recent THEN 10000 ELSE 200 END
$$;
REVOKE EXECUTE ON FUNCTION public.bucks_reconciliation_work(uuid,date,date,boolean) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.bucks_reconciliation_work(uuid,date,date,boolean) TO service_role;
COMMENT ON FUNCTION public.bucks_pending_start(uuid) IS 'DEPRECATED: unbounded minimum replaced by bounded bucks_reconciliation_work';
