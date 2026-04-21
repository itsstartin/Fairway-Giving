import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";

export default function SiteHeader() {
  const { user, isAdmin, signOut } = useAuth();
  const nav = useNavigate();

  return (
    <header className="sticky top-0 z-40 backdrop-blur-md bg-background/75 border-b border-border/60">
      <div className="container flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group">
          <span className="h-8 w-8 rounded-full bg-emerald-grad shadow-soft grid place-items-center">
            <span className="h-2.5 w-2.5 rounded-full bg-accent" />
          </span>
          <span className="font-display text-xl tracking-tight">Fairway<span className="text-accent">.</span>Giving</span>
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm">
          <Link to="/charities" className="text-muted-foreground hover:text-foreground transition-base">Charities</Link>
          <Link to="/draws" className="text-muted-foreground hover:text-foreground transition-base">Draws</Link>
          <Link to="/how-it-works" className="text-muted-foreground hover:text-foreground transition-base">How it works</Link>
        </nav>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              {isAdmin && (
                <Button variant="ghost" size="sm" onClick={() => nav("/admin")}>Admin</Button>
              )}
              <Button variant="outline" size="sm" onClick={() => nav("/dashboard")}>Dashboard</Button>
              <Button variant="ghost" size="sm" onClick={async () => { await signOut(); nav("/"); }}>Sign out</Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" onClick={() => nav("/auth")}>Sign in</Button>
              <Button variant="hero" size="sm" onClick={() => nav("/auth?mode=signup")}>Subscribe</Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
