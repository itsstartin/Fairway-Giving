import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";

interface Charity {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  cover_image_url: string | null;
  category: string | null;
  country: string | null;
}

export default function Charities() {
  const [items, setItems] = useState<Charity[]>([]);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string>("All");

  useEffect(() => {
    supabase
      .from("charities")
      .select("id,slug,name,tagline,cover_image_url,category,country")
      .eq("is_active", true)
      .order("name")
      .then(({ data }) => setItems(data ?? []));
  }, []);

  const categories = useMemo(() => ["All", ...Array.from(new Set(items.map((i) => i.category).filter(Boolean) as string[]))], [items]);

  const filtered = items.filter((c) => {
    const matchesQ = !q || c.name.toLowerCase().includes(q.toLowerCase()) || c.tagline?.toLowerCase().includes(q.toLowerCase());
    const matchesCat = cat === "All" || c.category === cat;
    return matchesQ && matchesCat;
  });

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <section className="container py-16">
        <div className="text-sm uppercase tracking-widest text-accent">Charity directory</div>
        <h1 className="font-display text-5xl mt-3 leading-tight max-w-2xl">Every cause on the platform.</h1>

        <div className="mt-10 flex flex-wrap gap-3 items-center">
          <Input placeholder="Search charities…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-sm" />
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={`text-xs px-3 py-1.5 rounded-full border transition-base ${cat === c ? "bg-primary text-primary-foreground border-primary" : "border-border hover:border-primary/40"}`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((c) => (
            <Link key={c.id} to={`/charities/${c.slug}`} className="group block rounded-xl overflow-hidden bg-card border border-border/60 shadow-soft hover:shadow-lift transition-base">
              <div className="aspect-[4/3] overflow-hidden">
                {c.cover_image_url && <img src={c.cover_image_url} alt={c.name} className="h-full w-full object-cover group-hover:scale-105 transition-base" loading="lazy" />}
              </div>
              <div className="p-5">
                <div className="flex items-center justify-between text-xs text-muted-foreground uppercase tracking-wider">
                  <span>{c.category}</span><span>{c.country}</span>
                </div>
                <div className="mt-1 font-display text-xl">{c.name}</div>
                <div className="text-sm text-muted-foreground mt-1">{c.tagline}</div>
              </div>
            </Link>
          ))}
          {filtered.length === 0 && (
            <div className="text-muted-foreground">No charities match your search.</div>
          )}
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
