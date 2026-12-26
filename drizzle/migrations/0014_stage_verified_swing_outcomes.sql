CREATE TABLE public.swing_verified_outcome_backfill (
 example_id uuid PRIMARY KEY, ticker text NOT NULL, decision_date date NOT NULL,
 entry_price numeric NOT NULL, exit_price numeric NOT NULL, return_pct numeric NOT NULL,
 max_gain_pct numeric NOT NULL, max_drawdown_pct numeric NOT NULL, label text NOT NULL,
 outcomes jsonb NOT NULL
);
GRANT ALL ON public.swing_verified_outcome_backfill TO service_role;
REVOKE ALL ON public.swing_verified_outcome_backfill FROM anon,authenticated;
ALTER TABLE public.swing_verified_outcome_backfill ENABLE ROW LEVEL SECURITY;
CREATE INDEX swing_verified_outcome_backfill_key_idx ON public.swing_verified_outcome_backfill(ticker,decision_date);