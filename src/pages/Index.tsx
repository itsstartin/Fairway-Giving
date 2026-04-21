import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { supabase } from "@/integrations/supabase/client";

interface Charity {
  id: string;
  name: string;
  slug: string;
  tagline: string | null;
  cover_image_url: string | null;
  category: string | null;
  is_featured: boolean;
}

const EASE: [number, number, number, number] = [0.32, 0.72, 0, 1];
const fade = {
  hidden: { opacity: 0, y: 16 },
  show: (i: number = 0) => ({ opacity: 1, y: 0, transition: { duration: 0.6, delay: i * 0.08, ease: EASE } }),
};

export default function Index() {
  const [charities, setCharities] = useState<Charity[]>([]);

  useEffect(() => {
    supabase
      .from("charities")
      .select("id,name,slug,tagline,cover_image_url,category,is_featured")
      .eq("is_active", true)
      .order("is_featured", { ascending: false })
      .limit(6)
      .then(({ data }) => setCharities(data ?? []));
  }, []);

  const featured = charities.find((c) => c.is_featured) ?? charities[0];

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />

      {/* HERO */}
      <section className="relative bg-hero overflow-hidden">
        <div className="container relative pt-16 pb-24 md:pt-28 md:pb-36 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7">
            <motion.div initial="hidden" animate="show" variants={fade} className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-card/60 px-3 py-1.5 text-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
              Monthly draw closes in 11 days · Pool €18,420
            </motion.div>

            <motion.h1
              initial="hidden" animate="show" custom={1} variants={fade}
              className="mt-6 font-display text-5xl md:text-7xl leading-[0.95] tracking-tight"
            >
              Play your round.<br />
              <span className="italic text-primary">Fund a cause.</span><br />
              <span className="text-accent">Win a draw.</span>
            </motion.h1>

            <motion.p
              initial="hidden" animate="show" custom={2} variants={fade}
              className="mt-6 max-w-xl text-lg text-muted-foreground"
            >
              A subscription that turns your last five Stableford scores into entries
              for monthly prize pools — while a slice of every membership goes to the
              charity <em>you</em> choose.
            </motion.p>

            <motion.div
              initial="hidden" animate="show" custom={3} variants={fade}
              className="mt-9 flex flex-wrap items-center gap-3"
            >
              <Button asChild variant="hero" size="xl">
                <Link to="/auth?mode=signup">Start your subscription</Link>
              </Button>
              <Button asChild variant="outline" size="xl">
                <Link to="/how-it-works">How it works</Link>
              </Button>
            </motion.div>

            <motion.div
              initial="hidden" animate="show" custom={4} variants={fade}
              className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm text-muted-foreground"
            >
              <Stat value="€247k" label="Raised for charity" />
              <Stat value="2,118" label="Active subscribers" />
              <Stat value="€42k" label="Paid in winnings" />
            </motion.div>
          </div>

          {/* Featured charity card */}
          <div className="lg:col-span-5">
            {featured && (
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.2, ease: [0.32, 0.72, 0, 1] }}
                className="relative rounded-2xl overflow-hidden shadow-lift bg-card"
              >
                <div className="aspect-[4/5] relative">
                  {featured.cover_image_url && (
                    <img src={featured.cover_image_url} alt={featured.name} className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-primary/80 via-primary/10 to-transparent" />
                  <div className="absolute top-4 left-4 inline-flex items-center gap-2 rounded-full bg-accent text-accent-foreground px-3 py-1 text-xs font-medium">
                    Spotlight charity
                  </div>
                  <div className="absolute bottom-0 left-0 right-0 p-6 text-primary-foreground">
                    <div className="text-xs uppercase tracking-wider opacity-80">{featured.category}</div>
                    <h3 className="font-display text-3xl mt-1">{featured.name}</h3>
                    <p className="opacity-90 mt-2 text-sm">{featured.tagline}</p>
                    <Link to={`/charities/${featured.slug}`} className="mt-4 inline-flex items-center gap-1 text-sm border-b border-primary-foreground/40 hover:border-primary-foreground">
                      Read their story →
                    </Link>
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="container py-24" id="how-it-works">
        <div className="grid lg:grid-cols-12 gap-12 items-end mb-14">
          <div className="lg:col-span-7">
            <div className="text-sm uppercase tracking-widest text-accent">The mechanic</div>
            <h2 className="font-display text-4xl md:text-5xl mt-3 leading-tight">
              Four steps. One subscription.<br />
              <span className="italic">A real chance to win — and to give.</span>
            </h2>
          </div>
          <p className="lg:col-span-5 text-muted-foreground">
            We're not a traditional golf brand. We're a giving engine that happens to use your golf scores as the entry currency for a monthly prize pool.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            { n: "01", t: "Subscribe", d: "Pick monthly or yearly. Cancel anytime." },
            { n: "02", t: "Enter scores", d: "Your last 5 Stableford scores (1–45) become your entries." },
            { n: "03", t: "Pick a charity", d: "10–100% of your fee funds a cause you choose." },
            { n: "04", t: "Monthly draw", d: "Match 3, 4 or 5 numbers and win cash from the pool." },
          ].map((s, i) => (
            <motion.div
              key={s.n}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ delay: i * 0.06, duration: 0.5 }}
              className="rounded-xl bg-card border border-border/60 p-6 shadow-soft hover:shadow-lift transition-base"
            >
              <div className="font-display text-3xl text-accent">{s.n}</div>
              <div className="mt-4 font-medium text-lg">{s.t}</div>
              <div className="mt-1 text-sm text-muted-foreground">{s.d}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* PRIZE POOL */}
      <section className="bg-warm-grad border-y border-border/60 py-24">
        <div className="container grid lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5">
            <div className="text-sm uppercase tracking-widest text-accent">Prize pool</div>
            <h2 className="font-display text-4xl mt-3">Built from real subscriptions, split fairly.</h2>
            <p className="mt-4 text-muted-foreground">A fixed share of every membership funds the prize pool. Distribution is transparent and automatic — and the 5-match jackpot rolls over until it's claimed.</p>
            <Button asChild variant="default" className="mt-6">
              <Link to="/draws">View this month's draw</Link>
            </Button>
          </div>
          <div className="lg:col-span-7 grid sm:grid-cols-3 gap-4">
            {[
              { tier: "5-Number", share: "40%", note: "Jackpot — rolls over" },
              { tier: "4-Number", share: "35%", note: "Split equally" },
              { tier: "3-Number", share: "25%", note: "Split equally" },
            ].map((p) => (
              <div key={p.tier} className="rounded-xl bg-card p-6 border border-border/60 shadow-soft">
                <div className="text-xs uppercase tracking-widest text-muted-foreground">{p.tier} match</div>
                <div className="font-display text-5xl mt-3 text-primary">{p.share}</div>
                <div className="mt-2 text-sm text-muted-foreground">{p.note}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CHARITY GRID */}
      <section className="container py-24">
        <div className="flex items-end justify-between mb-10 gap-6 flex-wrap">
          <div>
            <div className="text-sm uppercase tracking-widest text-accent">Causes on the platform</div>
            <h2 className="font-display text-4xl mt-3">Choose where your subscription goes.</h2>
          </div>
          <Button asChild variant="outline"><Link to="/charities">Browse all charities</Link></Button>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {charities.slice(0, 6).map((c, i) => (
            <motion.div
              key={c.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ delay: i * 0.05 }}
            >
              <Link to={`/charities/${c.slug}`} className="group block rounded-xl overflow-hidden bg-card border border-border/60 shadow-soft hover:shadow-lift transition-base">
                <div className="aspect-[4/3] overflow-hidden">
                  {c.cover_image_url && (
                    <img src={c.cover_image_url} alt={c.name} className="h-full w-full object-cover group-hover:scale-105 transition-base" loading="lazy" />
                  )}
                </div>
                <div className="p-5">
                  <div className="text-xs text-muted-foreground uppercase tracking-wider">{c.category}</div>
                  <div className="mt-1 font-display text-xl">{c.name}</div>
                  <div className="text-sm text-muted-foreground mt-1">{c.tagline}</div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="container pb-24">
        <div className="rounded-3xl bg-emerald-grad text-primary-foreground p-10 md:p-16 relative overflow-hidden shadow-lift">
          <div className="absolute inset-0 grain opacity-30" />
          <div className="relative grid md:grid-cols-2 gap-8 items-center">
            <div>
              <h3 className="font-display text-4xl md:text-5xl leading-tight">
                Your next round is worth more than a scorecard.
              </h3>
              <p className="mt-4 opacity-90 max-w-md">Join the platform, pick your charity, enter your scores. Winners drawn the first Monday of every month.</p>
            </div>
            <div className="md:justify-self-end flex flex-wrap gap-3">
              <Button asChild variant="accent" size="xl"><Link to="/auth?mode=signup">Subscribe now</Link></Button>
              <Button asChild variant="outline" size="xl" className="border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"><Link to="/charities">Explore causes</Link></Button>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <div className="font-display text-2xl text-foreground">{value}</div>
      <div className="text-xs uppercase tracking-wider">{label}</div>
    </div>
  );
}
