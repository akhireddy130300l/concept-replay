import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, ExternalLink, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface Trade {
  id: string; ticker: string; date: string | null; predictedAt: string;
  probability: number | null; label: string | null; returnPct: number | null;
  scoredAt: string | null; mode: string | null; sessionsElapsed: number | null;
  entryPrice: number | null; exitPrice: number | null;
}
interface TradePage { picks: Trade[]; total: number }
export interface InspectorModel { modelVersionId: string; algorithm: string; rank: number; testRocAuc: number | null; status: string }

// Market dates are date-only labels; instants are rendered in the viewer's timezone.
export const marketDate = (date: string | null) => date ? new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "Not recorded";
const price = (value: number | null) => value === null ? "Not recorded" : `$${value.toFixed(2)}`;

export function ModelTradeDrawer({ model, onClose }: { model: InspectorModel; onClose: () => void }) {
  const [status, setStatus] = useState("all");
  const [offset, setOffset] = useState(0);
  const query = useQuery({
    queryKey: ["model-trades", model.modelVersionId, status, offset],
    queryFn: async (): Promise<TradePage> => {
      const { data, error } = await supabase.functions.invoke("automation-control", { body: { action: "model-predictions-detail", modelVersionId: model.modelVersionId, status, offset, limit: 50 } });
      if (error || data?.error) throw new Error(data?.error ?? "Picks unavailable");
      return data;
    },
    staleTime: 60000,
  });
  return <Sheet open onOpenChange={open => { if (!open) onClose(); }}>
    <SheetContent className="flex w-full flex-col gap-5 p-5 sm:max-w-2xl">
      <SheetHeader className="pr-7 text-left">
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">#{model.rank} · {model.status}</p>
        <SheetTitle className="capitalize">{model.algorithm.replace(/_/g, " ")}</SheetTitle>
        <SheetDescription>10-session model predictions · Test ROC AUC {model.testRocAuc?.toFixed(3) ?? "not recorded"}</SheetDescription>
      </SheetHeader>
      <Tabs value={status} onValueChange={value => { setStatus(value); setOffset(0); }}>
        <TabsList className="grid w-full grid-cols-3"><TabsTrigger value="all">All picks</TabsTrigger><TabsTrigger value="pending">Pending</TabsTrigger><TabsTrigger value="scored">Scored</TabsTrigger></TabsList>
      </Tabs>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {query.isPending ? <p className="py-8 text-sm text-muted-foreground">Loading picks…</p> : query.isError ? <div role="alert" className="space-y-3 py-8"><p className="text-sm text-destructive">Picks are unavailable right now.</p><Button variant="outline" onClick={() => query.refetch()}><RefreshCw className="mr-2 h-4 w-4" />Retry</Button></div> : !query.data?.picks.length ? <p className="py-8 text-sm text-muted-foreground">No {status === "all" ? "" : status} picks yet.</p> : <ul className="divide-y divide-border">
          {query.data.picks.map(trade => <li key={trade.id} className="py-4 first:pt-0">
            <div className="flex items-start justify-between gap-3">
              <div><Button asChild variant="link" className="h-auto p-0 text-base font-semibold"><Link to={`/stock-insight?ticker=${encodeURIComponent(trade.ticker)}`}>{trade.ticker}<ExternalLink className="ml-1.5 h-3 w-3" /></Link></Button><p className="mt-1 text-xs text-muted-foreground">{marketDate(trade.date)} · {trade.mode ?? "shadow"}</p></div>
              <div className="text-right"><p className={`text-sm font-semibold ${trade.returnPct === null ? "text-muted-foreground" : trade.returnPct >= 0 ? "text-success" : "text-destructive"}`}>{trade.returnPct === null ? "Pending" : `${trade.returnPct >= 0 ? "+" : ""}${trade.returnPct.toFixed(2)}%`}</p><p className="mt-1 text-xs capitalize text-muted-foreground">{trade.label ?? "Awaiting outcome"}</p></div>
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
              <div><dt className="text-muted-foreground">Model probability</dt><dd className="mt-1 font-medium">{trade.probability === null ? "Not recorded" : `${(trade.probability * 100).toFixed(1)}%`}</dd></div>
              <div><dt className="text-muted-foreground">10-session horizon</dt><dd className="mt-1 font-medium">{trade.label !== null ? "Completed · 10 / 10" : "Awaiting market grading"}</dd></div>
              <div><dt className="text-muted-foreground">Entry close</dt><dd className="mt-1 font-medium">{price(trade.entryPrice)}</dd></div>
              <div><dt className="text-muted-foreground">Exit close</dt><dd className="mt-1 font-medium">{price(trade.exitPrice)}</dd></div>
            </dl>
            {trade.scoredAt && <p className="mt-2 text-[11px] text-muted-foreground">Scored {new Date(trade.scoredAt).toLocaleString()}</p>}
          </li>)}
        </ul>}
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-border pt-4">
        <p className="text-xs text-muted-foreground">{query.data?.total ? `${offset + 1}–${Math.min(offset + 50, query.data.total)} of ${query.data.total}` : "0 picks"}</p>
        <div className="flex gap-1"><Button variant="outline" size="icon" aria-label="Previous picks" disabled={offset === 0 || query.isFetching} onClick={() => setOffset(value => Math.max(0, value - 50))}><ArrowLeft className="h-4 w-4" /></Button><Button variant="outline" size="icon" aria-label="Next picks" disabled={!query.data || offset + 50 >= query.data.total || query.isFetching} onClick={() => setOffset(value => value + 50)}><ArrowRight className="h-4 w-4" /></Button></div>
      </div>
    </SheetContent>
  </Sheet>;
}