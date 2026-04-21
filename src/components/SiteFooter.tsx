import { Link } from "react-router-dom";

export default function SiteFooter() {
  return (
    <footer className="border-t border-border/60 mt-24">
      <div className="container py-12 grid gap-10 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="font-display text-2xl">Fairway<span className="text-accent">.</span>Giving</div>
          <p className="mt-3 text-muted-foreground max-w-md">
            Subscriptions that turn weekend rounds into real impact — for the players, the prize pool, and the causes you care about.
          </p>
        </div>
        <div>
          <div className="text-sm font-medium mb-3">Platform</div>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/how-it-works" className="hover:text-foreground">How it works</Link></li>
            <li><Link to="/draws" className="hover:text-foreground">Draws</Link></li>
            <li><Link to="/charities" className="hover:text-foreground">Charities</Link></li>
          </ul>
        </div>
        <div>
          <div className="text-sm font-medium mb-3">Account</div>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/auth" className="hover:text-foreground">Sign in</Link></li>
            <li><Link to="/auth?mode=signup" className="hover:text-foreground">Subscribe</Link></li>
          </ul>
        </div>
      </div>
      <div className="container border-t border-border/60 py-6 text-xs text-muted-foreground flex flex-wrap justify-between gap-3">
        <span>© {new Date().getFullYear()} Fairway Giving — sample project</span>
        <span>Play. Win. Give.</span>
      </div>
    </footer>
  );
}
