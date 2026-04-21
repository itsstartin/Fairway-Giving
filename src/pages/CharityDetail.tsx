import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

interface CharityRow {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  description: string | null;
  cover_image_url: string | null;
  category: string | null;
  country: string | null;
  upcoming_events: any;
}

export default function CharityDetail() {
  const { slug } = useParams<{ slug: string }>();
  const [c, setC] = useState<CharityRow | null>(null);

  useEffect(() => {
    if (!slug) return;
    supabase.from("charities").select("*").eq("slug", slug).maybeSingle()
      .then(({ data }) => setC(data as CharityRow | null));
  }, [slug]);

  if (!c) {
    return (
      <div className="min-h-screen flex flex-col">
        <SiteHeader />
        <div className="container py-24 text-muted-foreground">Loading…</div>
        <SiteFooter />
      </div>
    );
  }

  const events: { title: string; date: string; location: string }[] = Array.isArray(c.upcoming_events) ? c.upcoming_events : [];

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <section className="relative">
        <div className="aspect-[16/7] w-full overflow-hidden">
          {c.cover_image_url && <img src={c.cover_image_url} alt={c.name} className="w-full h-full object-cover" />}
        </div>
        <div className="container -mt-24 relative">
          <div className="bg-card rounded-2xl shadow-lift p-8 md:p-12 max-w-4xl">
            <div className="text-xs uppercase tracking-widest text-accent">{c.category} · {c.country}</div>
            <h1 className="font-display text-4xl md:text-5xl mt-2">{c.name}</h1>
            <p className="text-lg text-muted-foreground mt-3">{c.tagline}</p>
            {c.description && <p className="mt-6 leading-relaxed">{c.description}</p>}

            {events.length > 0 && (
              <div className="mt-10">
                <h2 className="font-display text-2xl">Upcoming</h2>
                <div className="mt-4 space-y-3">
                  {events.map((e, i) => (
                    <div key={i} className="flex items-center justify-between rounded-lg border border-border/60 p-4">
                      <div>
                        <div className="font-medium">{e.title}</div>
                        <div className="text-sm text-muted-foreground">{e.location}</div>
                      </div>
                      <div className="text-sm">{new Date(e.date).toLocaleDateString()}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-10 flex gap-3">
              <Button asChild variant="hero" size="lg"><Link to="/auth?mode=signup">Subscribe & support</Link></Button>
              <Button asChild variant="outline" size="lg"><Link to="/charities">All charities</Link></Button>
            </div>
          </div>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
