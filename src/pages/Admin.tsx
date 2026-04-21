import { useEffect, useState } from "react";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";

interface Charity {
  id: string; name: string; slug: string; tagline: string | null; description: string | null;
  cover_image_url: string | null; category: string | null; country: string | null;
  is_featured: boolean; is_active: boolean;
}
interface Profile { id: string; full_name: string | null; country: string | null; }
interface SubRow { id: string; user_id: string; status: string; charity_percent: number; current_period_end: string; plans: { name: string } | null; }
interface DrawRow {
  id: string; period_label: string; draw_date: string; logic: string; numbers: number[];
  pool_total_cents: number; jackpot_carry_cents: number; status: string;
}
interface WinnerRow {
  id: string; user_id: string; draw_id: string; match_count: number; prize_cents: number;
  payout_status: string; proof_status: string; proof_url: string | null;
  draws: { period_label: string } | null;
}

export default function Admin() {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <section className="container py-10">
        <div className="text-sm uppercase tracking-widest text-accent">Admin</div>
        <h1 className="font-display text-4xl mt-2">Control room</h1>

        <Tabs defaultValue="analytics" className="mt-8">
          <TabsList className="bg-secondary">
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
            <TabsTrigger value="users">Users</TabsTrigger>
            <TabsTrigger value="charities">Charities</TabsTrigger>
            <TabsTrigger value="draws">Draws</TabsTrigger>
            <TabsTrigger value="winners">Winners</TabsTrigger>
          </TabsList>
          <TabsContent value="analytics"><AnalyticsTab /></TabsContent>
          <TabsContent value="users"><UsersTab /></TabsContent>
          <TabsContent value="charities"><CharitiesTab /></TabsContent>
          <TabsContent value="draws"><DrawsTab /></TabsContent>
          <TabsContent value="winners"><WinnersTab /></TabsContent>
        </Tabs>
      </section>
      <SiteFooter />
    </div>
  );
}

/* ---------------- Analytics ---------------- */
function AnalyticsTab() {
  const [stats, setStats] = useState({ users: 0, activeSubs: 0, poolCents: 0, charityCents: 0, draws: 0 });

  useEffect(() => {
    (async () => {
      const [users, subs, draws, donations] = await Promise.all([
        supabase.from("profiles").select("id", { count: "exact", head: true }),
        supabase.from("subscriptions").select("id, charity_percent, plans(price_cents)").eq("status", "active"),
        supabase.from("draws").select("pool_total_cents", { count: "exact" }),
        supabase.from("donations").select("amount_cents"),
      ]);
      const subRows = (subs.data ?? []) as any[];
      const poolCents = subRows.reduce((acc, s) => acc + Math.round((s.plans?.price_cents ?? 0) * (1 - s.charity_percent / 100)), 0);
      const charityFromSubs = subRows.reduce((acc, s) => acc + Math.round((s.plans?.price_cents ?? 0) * (s.charity_percent / 100)), 0);
      const donationsTotal = (donations.data ?? []).reduce((acc: number, d: any) => acc + d.amount_cents, 0);
      setStats({
        users: users.count ?? 0,
        activeSubs: subRows.length,
        poolCents,
        charityCents: charityFromSubs + donationsTotal,
        draws: draws.count ?? 0,
      });
    })();
  }, []);

  const cards = [
    { label: "Total users", value: stats.users.toLocaleString() },
    { label: "Active subscriptions", value: stats.activeSubs.toLocaleString() },
    { label: "Current period pool", value: `€${(stats.poolCents / 100).toLocaleString()}` },
    { label: "Charity contributions", value: `€${(stats.charityCents / 100).toLocaleString()}` },
    { label: "Draws on record", value: stats.draws.toLocaleString() },
  ];

  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
      {cards.map((c) => (
        <div key={c.label} className="rounded-xl bg-card border border-border/60 p-6 shadow-soft">
          <div className="text-xs uppercase tracking-widest text-muted-foreground">{c.label}</div>
          <div className="font-display text-3xl mt-2">{c.value}</div>
        </div>
      ))}
    </div>
  );
}

/* ---------------- Users ---------------- */
function UsersTab() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [subs, setSubs] = useState<SubRow[]>([]);
  const { toast } = useToast();

  async function load() {
    const [{ data: p }, { data: s }] = await Promise.all([
      supabase.from("profiles").select("*").order("created_at", { ascending: false }),
      supabase.from("subscriptions").select("id,user_id,status,charity_percent,current_period_end,plans(name)").order("created_at", { ascending: false }),
    ]);
    setProfiles((p ?? []) as Profile[]);
    setSubs((s ?? []) as any);
  }
  useEffect(() => { load(); }, []);

  async function setStatus(id: string, status: string) {
    const { error } = await supabase.from("subscriptions").update({ status }).eq("id", id);
    if (error) toast({ variant: "destructive", title: "Error", description: error.message });
    else { toast({ title: `Subscription ${status}` }); load(); }
  }

  return (
    <div className="mt-6 rounded-xl bg-card border border-border/60 shadow-soft overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-secondary text-left">
          <tr><th className="p-3">User</th><th className="p-3">Country</th><th className="p-3">Subscription</th><th className="p-3">Renews</th><th className="p-3">Actions</th></tr>
        </thead>
        <tbody>
          {profiles.map((p) => {
            const sub = subs.find((s) => s.user_id === p.id);
            return (
              <tr key={p.id} className="border-t border-border/60">
                <td className="p-3">{p.full_name ?? "—"}<div className="text-xs text-muted-foreground">{p.id.slice(0, 8)}…</div></td>
                <td className="p-3">{p.country ?? "—"}</td>
                <td className="p-3">{sub ? `${sub.plans?.name} · ${sub.status}` : "—"}</td>
                <td className="p-3">{sub ? new Date(sub.current_period_end).toLocaleDateString() : "—"}</td>
                <td className="p-3">
                  {sub && (
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => setStatus(sub.id, sub.status === "active" ? "lapsed" : "active")}>
                        {sub.status === "active" ? "Mark lapsed" : "Reactivate"}
                      </Button>
                    </div>
                  )}
                </td>
              </tr>
            );
          })}
          {profiles.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-muted-foreground">No users yet.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

/* ---------------- Charities ---------------- */
function CharitiesTab() {
  const [items, setItems] = useState<Charity[]>([]);
  const [editing, setEditing] = useState<Charity | null>(null);
  const { toast } = useToast();

  async function load() {
    const { data } = await supabase.from("charities").select("*").order("name");
    setItems((data ?? []) as Charity[]);
  }
  useEffect(() => { load(); }, []);

  async function save(c: Partial<Charity>) {
    const slug = (c.slug ?? c.name ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    const payload: any = { ...c, slug };
    const op = c.id
      ? supabase.from("charities").update(payload).eq("id", c.id)
      : supabase.from("charities").insert(payload);
    const { error } = await op;
    if (error) toast({ variant: "destructive", title: "Error", description: error.message });
    else { toast({ title: "Saved" }); setEditing(null); load(); }
  }

  async function remove(id: string) {
    if (!confirm("Delete this charity?")) return;
    const { error } = await supabase.from("charities").delete().eq("id", id);
    if (error) toast({ variant: "destructive", title: "Error", description: error.message });
    else load();
  }

  return (
    <div className="mt-6 grid lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 rounded-xl bg-card border border-border/60 shadow-soft overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-secondary text-left">
            <tr><th className="p-3">Name</th><th className="p-3">Category</th><th className="p-3">Featured</th><th className="p-3">Active</th><th className="p-3"></th></tr>
          </thead>
          <tbody>
            {items.map((c) => (
              <tr key={c.id} className="border-t border-border/60">
                <td className="p-3 font-medium">{c.name}</td>
                <td className="p-3">{c.category}</td>
                <td className="p-3">{c.is_featured ? "★" : "—"}</td>
                <td className="p-3">{c.is_active ? "Yes" : "No"}</td>
                <td className="p-3 text-right">
                  <Button size="sm" variant="outline" onClick={() => setEditing(c)}>Edit</Button>
                  <Button size="sm" variant="ghost" onClick={() => remove(c.id)}>Delete</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <CharityForm key={editing?.id ?? "new"} initial={editing} onSave={save} onCancel={() => setEditing(null)} />
    </div>
  );
}

function CharityForm({ initial, onSave, onCancel }: { initial: Charity | null; onSave: (c: Partial<Charity>) => void; onCancel: () => void }) {
  const [c, setC] = useState<Partial<Charity>>(initial ?? { is_active: true, is_featured: false });
  return (
    <form
      onSubmit={(e) => { e.preventDefault(); onSave(c); }}
      className="rounded-xl bg-card border border-border/60 shadow-soft p-5 space-y-3 h-fit"
    >
      <div className="font-display text-lg">{initial ? "Edit charity" : "New charity"}</div>
      <div><Label className="text-xs">Name</Label><Input value={c.name ?? ""} onChange={(e) => setC({ ...c, name: e.target.value })} required /></div>
      <div><Label className="text-xs">Tagline</Label><Input value={c.tagline ?? ""} onChange={(e) => setC({ ...c, tagline: e.target.value })} /></div>
      <div><Label className="text-xs">Cover image URL</Label><Input value={c.cover_image_url ?? ""} onChange={(e) => setC({ ...c, cover_image_url: e.target.value })} /></div>
      <div className="grid grid-cols-2 gap-2">
        <div><Label className="text-xs">Category</Label><Input value={c.category ?? ""} onChange={(e) => setC({ ...c, category: e.target.value })} /></div>
        <div><Label className="text-xs">Country</Label><Input value={c.country ?? ""} onChange={(e) => setC({ ...c, country: e.target.value })} /></div>
      </div>
      <div><Label className="text-xs">Description</Label><Textarea rows={4} value={c.description ?? ""} onChange={(e) => setC({ ...c, description: e.target.value })} /></div>
      <div className="flex gap-4 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" checked={!!c.is_featured} onChange={(e) => setC({ ...c, is_featured: e.target.checked })} /> Featured</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={c.is_active !== false} onChange={(e) => setC({ ...c, is_active: e.target.checked })} /> Active</label>
      </div>
      <div className="flex gap-2 pt-2">
        <Button type="submit" variant="hero" size="sm">Save</Button>
        {initial && <Button type="button" variant="ghost" size="sm" onClick={onCancel}>Cancel</Button>}
      </div>
    </form>
  );
}

/* ---------------- Draws ---------------- */
function DrawsTab() {
  const [draws, setDraws] = useState<DrawRow[]>([]);
  const [logic, setLogic] = useState<"random" | "algorithmic">("random");
  const [period, setPeriod] = useState(() => new Date().toISOString().slice(0, 7));
  const [preview, setPreview] = useState<{ numbers: number[]; pool_cents: number; carry_cents: number; tiers: any } | null>(null);
  const { toast } = useToast();

  async function load() {
    const { data } = await supabase.from("draws").select("*").order("draw_date", { ascending: false });
    setDraws((data ?? []) as DrawRow[]);
  }
  useEffect(() => { load(); }, []);

  async function simulate() {
    // Compute pool from active subs
    const { data: subs } = await supabase.from("subscriptions").select("charity_percent, plans(price_cents)").eq("status", "active");
    const poolCents = (subs ?? []).reduce((acc: number, s: any) => acc + Math.round((s.plans?.price_cents ?? 0) * (1 - s.charity_percent / 100)), 0);

    // Carry from last unclaimed jackpot
    const { data: lastDraws } = await supabase.from("draws").select("id,jackpot_carry_cents,pool_total_cents").eq("status", "published").order("draw_date", { ascending: false }).limit(1);
    let carry = 0;
    if (lastDraws && lastDraws.length) {
      const last = lastDraws[0];
      const { count } = await supabase.from("draw_winners").select("id", { count: "exact", head: true }).eq("draw_id", last.id).eq("match_count", 5);
      if ((count ?? 0) === 0) carry = Math.round(last.pool_total_cents * 0.4) + (last.jackpot_carry_cents ?? 0);
    }

    let numbers: number[];
    if (logic === "random") {
      numbers = pickRandom(5, 1, 45);
    } else {
      // Algorithmic: weighted by most+least frequent scores (favor extremes)
      const { data: scores } = await supabase.from("scores").select("score");
      const freq: Record<number, number> = {};
      (scores ?? []).forEach((s: any) => { freq[s.score] = (freq[s.score] ?? 0) + 1; });
      const all = Array.from({ length: 45 }, (_, i) => i + 1);
      const weights = all.map((n) => 1 + (freq[n] ?? 0));
      numbers = weightedPick(all, weights, 5);
    }

    const tiers = { five: Math.round(poolCents * 0.4) + carry, four: Math.round(poolCents * 0.35), three: Math.round(poolCents * 0.25) };
    setPreview({ numbers, pool_cents: poolCents, carry_cents: carry, tiers });
  }

  async function publish() {
    if (!preview) return;
    // Insert draw
    const { data: draw, error } = await supabase.from("draws").insert({
      period_label: period,
      draw_date: new Date().toISOString().slice(0, 10),
      logic,
      numbers: preview.numbers,
      pool_total_cents: preview.pool_cents,
      jackpot_carry_cents: preview.carry_cents,
      status: "published",
      published_at: new Date().toISOString(),
    }).select("id").single();
    if (error || !draw) { toast({ variant: "destructive", title: "Error", description: error?.message }); return; }

    // Determine winners: count unique matching numbers per user across their last-5 scores
    const { data: scoresAll } = await supabase.from("scores").select("user_id, score");
    const perUser: Record<string, Set<number>> = {};
    (scoresAll ?? []).forEach((s: any) => {
      perUser[s.user_id] = perUser[s.user_id] ?? new Set();
      perUser[s.user_id].add(s.score);
    });
    const winSet = new Set(preview.numbers);
    const buckets: Record<3 | 4 | 5, string[]> = { 3: [], 4: [], 5: [] };
    for (const [userId, scoreSet] of Object.entries(perUser)) {
      let matches = 0;
      scoreSet.forEach((n) => { if (winSet.has(n)) matches++; });
      if (matches >= 3 && matches <= 5) buckets[matches as 3 | 4 | 5].push(userId);
    }
    const inserts: any[] = [];
    (Object.keys(buckets) as unknown as (3 | 4 | 5)[]).forEach((k) => {
      const arr = buckets[k]; if (!arr.length) return;
      const tierTotal = k === 5 ? preview.tiers.five : k === 4 ? preview.tiers.four : preview.tiers.three;
      const share = Math.floor(tierTotal / arr.length);
      arr.forEach((uid) => inserts.push({ draw_id: draw.id, user_id: uid, match_count: k, prize_cents: share }));
    });
    if (inserts.length) await supabase.from("draw_winners").insert(inserts);

    toast({ title: "Draw published", description: `${inserts.length} winner(s) recorded.` });
    setPreview(null);
    load();
  }

  return (
    <div className="mt-6 grid lg:grid-cols-2 gap-6">
      <div className="rounded-xl bg-card border border-border/60 shadow-soft p-6 space-y-4">
        <div className="font-display text-xl">Configure & simulate</div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-xs">Period</Label>
            <Input type="month" value={period} onChange={(e) => setPeriod(e.target.value)} />
          </div>
          <div>
            <Label className="text-xs">Logic</Label>
            <select value={logic} onChange={(e) => setLogic(e.target.value as any)} className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm">
              <option value="random">Random</option>
              <option value="algorithmic">Algorithmic (weighted)</option>
            </select>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="default" onClick={simulate}>Run simulation</Button>
          {preview && <Button variant="hero" onClick={publish}>Publish draw</Button>}
        </div>

        {preview && (
          <div className="mt-4 space-y-3">
            <div className="flex gap-2 flex-wrap">
              {preview.numbers.map((n) => (
                <span key={n} className="h-10 w-10 rounded-full bg-emerald-grad text-primary-foreground grid place-items-center font-display">{n}</span>
              ))}
            </div>
            <div className="text-sm text-muted-foreground">
              Pool €{(preview.pool_cents / 100).toFixed(2)} · Carry €{(preview.carry_cents / 100).toFixed(2)}<br />
              5-tier €{(preview.tiers.five / 100).toFixed(2)} · 4-tier €{(preview.tiers.four / 100).toFixed(2)} · 3-tier €{(preview.tiers.three / 100).toFixed(2)}
            </div>
          </div>
        )}
      </div>

      <div className="rounded-xl bg-card border border-border/60 shadow-soft overflow-hidden">
        <div className="font-display text-xl p-6 pb-2">Past draws</div>
        <table className="w-full text-sm">
          <thead className="bg-secondary text-left">
            <tr><th className="p-3">Period</th><th className="p-3">Numbers</th><th className="p-3">Pool</th><th className="p-3">Status</th></tr>
          </thead>
          <tbody>
            {draws.map((d) => (
              <tr key={d.id} className="border-t border-border/60">
                <td className="p-3">{d.period_label}</td>
                <td className="p-3 font-mono">{d.numbers.join(" · ")}</td>
                <td className="p-3">€{(d.pool_total_cents / 100).toFixed(0)}</td>
                <td className="p-3">{d.status}</td>
              </tr>
            ))}
            {draws.length === 0 && <tr><td colSpan={4} className="p-6 text-center text-muted-foreground">No draws yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function pickRandom(n: number, min: number, max: number): number[] {
  const set = new Set<number>();
  while (set.size < n) set.add(Math.floor(Math.random() * (max - min + 1)) + min);
  return Array.from(set).sort((a, b) => a - b);
}
function weightedPick(items: number[], weights: number[], n: number): number[] {
  const picked: number[] = [];
  const w = weights.slice();
  const it = items.slice();
  for (let i = 0; i < n && it.length; i++) {
    const total = w.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    let idx = 0;
    for (; idx < w.length; idx++) { r -= w[idx]; if (r <= 0) break; }
    picked.push(it[idx]);
    it.splice(idx, 1); w.splice(idx, 1);
  }
  return picked.sort((a, b) => a - b);
}

/* ---------------- Winners ---------------- */
function WinnersTab() {
  const [rows, setRows] = useState<WinnerRow[]>([]);
  const { toast } = useToast();

  async function load() {
    const { data } = await supabase.from("draw_winners")
      .select("id,user_id,draw_id,match_count,prize_cents,payout_status,proof_status,proof_url,draws(period_label)")
      .order("created_at", { ascending: false });
    setRows((data ?? []) as any);
  }
  useEffect(() => { load(); }, []);

  async function update(id: string, patch: { proof_status?: string; payout_status?: string }) {
    const { error } = await supabase.from("draw_winners").update(patch).eq("id", id);
    if (error) toast({ variant: "destructive", title: "Error", description: error.message });
    else load();
  }

  return (
    <div className="mt-6 rounded-xl bg-card border border-border/60 shadow-soft overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-secondary text-left">
          <tr><th className="p-3">Period</th><th className="p-3">User</th><th className="p-3">Match</th><th className="p-3">Prize</th><th className="p-3">Proof</th><th className="p-3">Payout</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-t border-border/60">
              <td className="p-3">{r.draws?.period_label}</td>
              <td className="p-3">{r.user_id.slice(0, 8)}…</td>
              <td className="p-3">{r.match_count}</td>
              <td className="p-3">€{(r.prize_cents / 100).toLocaleString()}</td>
              <td className="p-3">
                <select value={r.proof_status} onChange={(e) => update(r.id, { proof_status: e.target.value })} className="border border-input rounded px-2 py-1 bg-background">
                  {["none", "submitted", "approved", "rejected"].map((s) => <option key={s}>{s}</option>)}
                </select>
              </td>
              <td className="p-3">
                <select value={r.payout_status} onChange={(e) => update(r.id, { payout_status: e.target.value })} className="border border-input rounded px-2 py-1 bg-background">
                  {["pending", "paid"].map((s) => <option key={s}>{s}</option>)}
                </select>
              </td>
            </tr>
          ))}
          {rows.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">No winners on record yet.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
