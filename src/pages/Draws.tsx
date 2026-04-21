import { useEffect, useState } from "react";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { supabase } from "@/integrations/supabase/client";

interface Draw {
  id: string;
  period_label: string;
  draw_date: string;
  numbers: number[];
  pool_total_cents: number;
  jackpot_carry_cents: number;
  status: string;
  published_at: string | null;
}

export default function Draws() {
  const [draws, setDraws] = useState<Draw[]>([]);
  useEffect(() => {
    supabase.from("draws").select("*").eq("status", "published").order("draw_date", { ascending: false })
      .then(({ data }) => setDraws((data ?? []) as Draw[]));
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <section className="container py-16">
        <div className="text-sm uppercase tracking-widest text-accent">Monthly draws</div>
        <h1 className="font-display text-5xl mt-3">Published results.</h1>
        <p className="mt-4 text-muted-foreground max-w-xl">Each month we draw 5 winning numbers between 1 and 45. Match 3, 4 or 5 of your latest scores to win a share of the pool.</p>

        <div className="mt-10 grid gap-4">
          {draws.length === 0 && (
            <div className="rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">
              No draws have been published yet. Check back after the first Monday of next month.
            </div>
          )}
          {draws.map((d) => (
            <div key={d.id} className="rounded-xl bg-card border border-border/60 shadow-soft p-6 flex flex-wrap items-center justify-between gap-6">
              <div>
                <div className="text-xs uppercase tracking-widest text-muted-foreground">{d.period_label}</div>
                <div className="font-display text-2xl mt-1">{new Date(d.draw_date).toLocaleDateString(undefined, { month: "long", year: "numeric" })}</div>
                <div className="text-sm text-muted-foreground mt-1">Pool €{(d.pool_total_cents / 100).toLocaleString()} · Jackpot carry €{(d.jackpot_carry_cents / 100).toLocaleString()}</div>
              </div>
              <div className="flex flex-wrap gap-2">
                {d.numbers.map((n) => (
                  <span key={n} className="h-12 w-12 grid place-items-center rounded-full bg-emerald-grad text-primary-foreground font-display text-lg shadow-soft">
                    {n}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
