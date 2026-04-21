import { useEffect, useState } from "react";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { useToast } from "@/hooks/use-toast";

interface Plan { id: string; code: string; name: string; price_cents: number; interval: string; }
interface Subscription {
  id: string; plan_id: string; status: string; charity_id: string | null;
  charity_percent: number; current_period_start: string; current_period_end: string;
}
interface Score { id: string; score: number; played_on: string; }
interface Charity { id: string; name: string; tagline: string | null; }
interface Winner {
  id: string; draw_id: string; match_count: number; prize_cents: number;
  payout_status: string; proof_status: string;
  draws: { period_label: string; draw_date: string } | null;
}

export default function Dashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [sub, setSub] = useState<Subscription | null>(null);
  const [scores, setScores] = useState<Score[]>([]);
  const [charities, setCharities] = useState<Charity[]>([]);
  const [winnings, setWinnings] = useState<Winner[]>([]);
  const [profile, setProfile] = useState<{ full_name: string | null } | null>(null);

  // Score entry form
  const [scoreVal, setScoreVal] = useState("");
  const [playedOn, setPlayedOn] = useState<string>(() => new Date().toISOString().slice(0, 10));

  async function refresh() {
    if (!user) return;
    const [{ data: planData }, { data: subData }, { data: scoreData }, { data: charityData }, { data: winData }, { data: profData }] = await Promise.all([
      supabase.from("plans").select("*").order("price_cents"),
      supabase.from("subscriptions").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
      supabase.from("scores").select("*").eq("user_id", user.id).order("played_on", { ascending: false }).limit(5),
      supabase.from("charities").select("id,name,tagline").eq("is_active", true).order("name"),
      supabase.from("draw_winners").select("id,draw_id,match_count,prize_cents,payout_status,proof_status,draws(period_label,draw_date)").eq("user_id", user.id),
      supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    ]);
    setPlans((planData ?? []) as Plan[]);
    setSub(subData as Subscription | null);
    setScores((scoreData ?? []) as Score[]);
    setCharities((charityData ?? []) as Charity[]);
    setWinnings((winData ?? []) as any);
    setProfile(profData as any);
  }

  useEffect(() => { refresh(); /* eslint-disable-next-line */ }, [user]);

  async function subscribe(plan: Plan) {
    if (!user) return;
    const start = new Date();
    const end = new Date(start);
    if (plan.interval === "year") end.setFullYear(end.getFullYear() + 1); else end.setMonth(end.getMonth() + 1);
    const { error } = await supabase.from("subscriptions").insert({
      user_id: user.id,
      plan_id: plan.id,
      status: "active",
      charity_percent: 10,
      current_period_start: start.toISOString(),
      current_period_end: end.toISOString(),
    });
    if (error) toast({ variant: "destructive", title: "Could not subscribe", description: error.message });
    else { toast({ title: "Subscribed!", description: `${plan.name} plan is active.` }); refresh(); }
  }

  async function cancel() {
    if (!sub) return;
    const { error } = await supabase.from("subscriptions").update({ status: "cancelled" }).eq("id", sub.id);
    if (error) toast({ variant: "destructive", title: "Error", description: error.message });
    else { toast({ title: "Subscription cancelled" }); refresh(); }
  }

  async function updateCharity(charityId: string | null, percent: number) {
    if (!sub) return;
    const { error } = await supabase.from("subscriptions").update({ charity_id: charityId, charity_percent: percent }).eq("id", sub.id);
    if (error) toast({ variant: "destructive", title: "Error", description: error.message });
    else { toast({ title: "Saved" }); refresh(); }
  }

  async function addScore(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    const val = parseInt(scoreVal, 10);
    if (Number.isNaN(val) || val < 1 || val > 45) {
      toast({ variant: "destructive", title: "Invalid score", description: "Score must be 1–45 (Stableford)." });
      return;
    }
    const { error } = await supabase.from("scores").insert({ user_id: user.id, score: val, played_on: playedOn });
    if (error) {
      if (error.code === "23505") toast({ variant: "destructive", title: "Date taken", description: "You've already entered a score for that date. Edit or delete it instead." });
      else toast({ variant: "destructive", title: "Error", description: error.message });
    } else {
      toast({ title: "Score saved", description: "Older scores rolled off automatically if needed." });
      setScoreVal("");
      refresh();
    }
  }

  async function deleteScore(id: string) {
    const { error } = await supabase.from("scores").delete().eq("id", id);
    if (error) toast({ variant: "destructive", title: "Error", description: error.message });
    else refresh();
  }

  const isActive = sub?.status === "active" && new Date(sub.current_period_end) > new Date();
  const totalWon = winnings.reduce((acc, w) => acc + w.prize_cents, 0);

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <section className="container py-12 grid lg:grid-cols-3 gap-6">
        {/* HEADER CARD */}
        <div className="lg:col-span-3 rounded-2xl bg-emerald-grad text-primary-foreground p-8 md:p-10 shadow-lift relative overflow-hidden">
          <div className="absolute inset-0 grain opacity-30" />
          <div className="relative flex flex-wrap justify-between gap-6">
            <div>
              <div className="text-xs uppercase tracking-widest opacity-80">Member dashboard</div>
              <h1 className="font-display text-4xl mt-2">Welcome back{profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}.</h1>
            </div>
            <div className="text-right">
              <div className="text-xs uppercase tracking-widest opacity-80">Subscription</div>
              <div className="font-display text-2xl mt-1">
                {isActive ? "Active" : sub ? "Inactive" : "Not subscribed"}
              </div>
              {sub && <div className="text-sm opacity-80">Renews {new Date(sub.current_period_end).toLocaleDateString()}</div>}
            </div>
          </div>
        </div>

        {/* SUBSCRIPTION */}
        <Card title="Plan & charity">
          {!sub || sub.status !== "active" ? (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">Pick a plan to start participating in draws.</p>
              {plans.map((p) => (
                <div key={p.id} className="flex items-center justify-between border border-border/60 rounded-lg p-3">
                  <div>
                    <div className="font-medium">{p.name}</div>
                    <div className="text-xs text-muted-foreground">€{(p.price_cents / 100).toFixed(2)} / {p.interval}</div>
                  </div>
                  <Button variant="hero" size="sm" onClick={() => subscribe(p)}>Subscribe</Button>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="text-sm text-muted-foreground">Charity recipient</div>
              <select
                value={sub.charity_id ?? ""}
                onChange={(e) => updateCharity(e.target.value || null, sub.charity_percent)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="">— Select a charity —</option>
                {charities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>

              <div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Contribution</span>
                  <span className="font-medium">{sub.charity_percent}%</span>
                </div>
                <Slider
                  min={10} max={100} step={5}
                  value={[sub.charity_percent]}
                  onValueChange={(v) => setSub({ ...sub, charity_percent: v[0] })}
                  onValueCommit={(v) => updateCharity(sub.charity_id, v[0])}
                  className="mt-2"
                />
                <div className="text-xs text-muted-foreground mt-1">Minimum 10% goes to charity. The rest funds the prize pool.</div>
              </div>

              <Button variant="ghost" size="sm" onClick={cancel}>Cancel subscription</Button>
            </div>
          )}
        </Card>

        {/* SCORE ENTRY */}
        <Card title="Latest 5 scores">
          <form onSubmit={addScore} className="grid grid-cols-[1fr_1fr_auto] gap-2 items-end">
            <div>
              <Label htmlFor="played_on" className="text-xs">Date played</Label>
              <Input id="played_on" type="date" value={playedOn} onChange={(e) => setPlayedOn(e.target.value)} max={new Date().toISOString().slice(0, 10)} required />
            </div>
            <div>
              <Label htmlFor="score" className="text-xs">Stableford (1–45)</Label>
              <Input id="score" type="number" min={1} max={45} value={scoreVal} onChange={(e) => setScoreVal(e.target.value)} required />
            </div>
            <Button type="submit" variant="default" size="sm">Add</Button>
          </form>
          <div className="mt-4 space-y-2">
            {scores.length === 0 && <p className="text-sm text-muted-foreground">No scores yet — add your first.</p>}
            {scores.map((s) => (
              <div key={s.id} className="flex items-center justify-between rounded-md bg-secondary px-3 py-2 text-sm">
                <span>{new Date(s.played_on).toLocaleDateString()}</span>
                <span className="font-display text-xl">{s.score}</span>
                <button onClick={() => deleteScore(s.id)} className="text-xs text-muted-foreground hover:text-destructive">Delete</button>
              </div>
            ))}
            <p className="text-xs text-muted-foreground mt-2">Adding a 6th score automatically removes the oldest.</p>
          </div>
        </Card>

        {/* PARTICIPATION */}
        <Card title="Participation & winnings">
          <div className="grid grid-cols-2 gap-3 mb-4">
            <Stat label="Scores entered" value={String(scores.length)} />
            <Stat label="Total won" value={`€${(totalWon / 100).toLocaleString()}`} />
          </div>
          <div className="space-y-2">
            {winnings.length === 0 && <p className="text-sm text-muted-foreground">No wins yet — keep playing!</p>}
            {winnings.map((w) => (
              <div key={w.id} className="rounded-md border border-border/60 p-3 text-sm">
                <div className="flex justify-between">
                  <span className="font-medium">{w.match_count}-match · {w.draws?.period_label}</span>
                  <span className="font-display">€{(w.prize_cents / 100).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-xs text-muted-foreground mt-1">
                  <span>Proof: {w.proof_status}</span>
                  <span>Payout: {w.payout_status}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </section>
      <SiteFooter />
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-card border border-border/60 shadow-soft p-6">
      <h2 className="font-display text-xl mb-4">{title}</h2>
      {children}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-secondary p-3">
      <div className="text-xs text-muted-foreground uppercase tracking-wider">{label}</div>
      <div className="font-display text-2xl mt-1">{value}</div>
    </div>
  );
}
