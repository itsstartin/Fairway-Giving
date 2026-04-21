import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

export default function HowItWorks() {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <section className="container py-20">
        <div className="max-w-3xl">
          <div className="text-sm uppercase tracking-widest text-accent">How it works</div>
          <h1 className="font-display text-5xl mt-4 leading-tight">A subscription with three sides: <em>play</em>, <em>give</em>, <em>win</em>.</h1>
        </div>

        <div className="mt-16 grid lg:grid-cols-3 gap-6">
          {[
            { t: "Play", d: "Each month enter your last 5 Stableford scores (1–45). Only one entry per date. Newer scores replace your oldest automatically." },
            { t: "Give", d: "Choose any active charity. A minimum of 10% of your fee — up to 100% — is allocated to them every billing period." },
            { t: "Win", d: "Your scores form your entry numbers. The first Monday of each month we draw the winning numbers; match 3, 4 or 5 to win." },
          ].map((b) => (
            <div key={t(b)} className="rounded-xl bg-card border border-border/60 p-7 shadow-soft">
              <div className="font-display text-3xl">{b.t}</div>
              <p className="mt-3 text-muted-foreground">{b.d}</p>
            </div>
          ))}
        </div>

        <div className="mt-20 grid lg:grid-cols-2 gap-10 items-center">
          <div>
            <h2 className="font-display text-3xl">The pool, in plain English.</h2>
            <ul className="mt-6 space-y-3 text-muted-foreground">
              <li><b className="text-foreground">40%</b> goes to the 5-match jackpot. Unclaimed jackpots roll over.</li>
              <li><b className="text-foreground">35%</b> goes to the 4-match tier, split equally.</li>
              <li><b className="text-foreground">25%</b> goes to the 3-match tier, split equally.</li>
              <li>Subscription minus charity allocation funds the pool.</li>
            </ul>
            <Button asChild variant="hero" size="lg" className="mt-8"><Link to="/auth?mode=signup">Start your subscription</Link></Button>
          </div>
          <div className="rounded-2xl bg-warm-grad p-10 border border-border/60">
            <div className="text-xs uppercase tracking-widest text-accent">Example</div>
            <div className="font-display text-2xl mt-2">€9.99/mo · 20% to your charity</div>
            <div className="mt-4 text-sm text-muted-foreground space-y-1">
              <div>Charity contribution: <b className="text-foreground">€2.00</b></div>
              <div>Prize pool contribution: <b className="text-foreground">€7.99</b></div>
              <div>Plus monthly draw entry × 5 score numbers</div>
            </div>
          </div>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
function t(b: { t: string }) { return b.t; }
