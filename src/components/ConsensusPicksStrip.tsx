import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Users, ArrowUpRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { marketDate } from "@/components/ModelTradeDrawer";

interface Consensus { date: string | null; picks: { ticker: string; agreeingModels: number; totalModels: number; avgProbability: number; algorithms: string[] }[] }

export function ConsensusPicksStrip() {
  const query = useQuery({ queryKey: ["model-consensus"], queryFn: async (): Promise<Consensus> => {
    const { data, error } = await supabase.functions.invoke("automation-control", { body: { action: "model-consensus" } });
    if (error || data?.error) throw new Error(data?.error ?? "Consensus unavailable");
    return data;
  }, refetchInterval: 300000 });
  return <div className="mb-5 border-y border-border/60 py-4">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h3 className="flex items-center gap-2 text-sm font-semibold"><Users className="h-4 w-4 text-primary" />Model agreement</h3><p className="text-xs text-muted-foreground">{query.data?.date ? `Snapshot · ${marketDate(query.data.date)}` : "Latest snapshot"}</p></div>
    {query.isPending ? <p className="text-xs text-muted-foreground">Checking model agreement…</p> : query.isError ? <p role="alert" className="text-xs text-muted-foreground">Model agreement unavailable. Stock picks are unchanged.</p> : !query.data?.picks.length ? <p className="text-xs text-muted-foreground">No stock has three independent models above 65% on this snapshot.</p> : <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{query.data.picks.map(pick => <div key={pick.ticker} className="rounded-lg border border-border bg-muted/30 p-3">
      <div className="flex items-center justify-between"><Button asChild variant="link" className="h-auto p-0 font-semibold"><Link to={`/stock-insight?ticker=${encodeURIComponent(pick.ticker)}`}>{pick.ticker}<ArrowUpRight className="ml-1 h-3.5 w-3.5" /></Link></Button><span className="text-xs font-medium text-primary">{(pick.avgProbability * 100).toFixed(1)}%</span></div>
      <p className="mt-2 text-xs text-foreground">{pick.agreeingModels} of {pick.totalModels} independent models</p><p className="mt-1 text-[11px] capitalize text-muted-foreground">{pick.algorithms.map(a => a.replace(/_/g, " ")).join(" · ")}</p>
    </div>)}</div>}
    <p className="mt-3 text-[11px] text-muted-foreground">Model agreement is not a guaranteed return or a trade recommendation.</p>
  </div>;
}