import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Evidence = { date: string | null; stale: boolean; sameTrainingBatch?: boolean;
  models: { algorithm: string; probability: number | null; calibrated: boolean; ready: boolean }[] };
export function StockModelEvidence({ ticker }: { ticker: string }) {
  const query = useQuery({ queryKey: ["ticker-model-evidence", ticker],
    queryFn: async (): Promise<Evidence> => {
      const { data, error } = await supabase.functions.invoke("automation-control", {
        body: { action: "ticker-model-evidence", ticker },
      });
      if (error || data?.error) throw new Error("Model evidence unavailable");
      return data;
    }, staleTime: 60000 });
  return <Card className="mb-4 border-border/70 bg-card/80">
    <CardHeader><CardTitle className="text-base">Stored model evidence · {ticker}</CardTitle></CardHeader>
    <CardContent className="space-y-3 text-sm">
      {query.isPending ? <p className="text-muted-foreground">Loading stored predictions…</p>
        : query.isError ? <p role="alert" className="text-muted-foreground">Stored predictions are unavailable. News research is separate.</p>
        : <>
          <p className="text-muted-foreground">{query.data.date ? `Prediction date: ${new Date(`${query.data.date}T12:00:00`).toLocaleDateString()}` : "No prediction batch recorded."}
            {query.data.stale && " · Not a current trading signal."}</p>
          {query.data.sameTrainingBatch === false && <p className="text-destructive">Models use different training batches; their scores should not be combined.</p>}
          <ul className="divide-y divide-border">
            {query.data.models.map(model => <li key={model.algorithm} className="flex justify-between gap-3 py-2">
              <span className="capitalize">{model.algorithm.replace(/_/g, " ")}</span>
              <span className="text-right text-muted-foreground">{model.probability === null ? "No saved prediction" : `${(model.probability * 100).toFixed(1)}% · ${model.calibrated ? "calibrated estimate" : "uncalibrated score"}`}</span>
            </li>)}
          </ul>
          <p className="text-xs text-muted-foreground">These are the same saved model predictions used by model results and stock emails. They are research estimates, not buy instructions or guaranteed profits.</p>
        </>}
    </CardContent>
  </Card>;
}