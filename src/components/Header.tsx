import { Link } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth-context";
import { Bookmark, LogOut } from "lucide-react";

export function Header() {
  const { user, signOut } = useAuth();
  return (
    <header className="border-b border-border bg-background sticky top-0 z-30 backdrop-blur-sm bg-background/90">
      <div className="container-page flex items-center justify-between h-16">
        <Link to="/" className="flex items-center gap-2">
          <span className="font-display text-2xl">Quill</span>
          <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground hidden sm:inline">College Discovery</span>
        </Link>
        <nav className="hidden md:flex items-center gap-7 text-sm">
          <Link to="/colleges" className="hover:text-ember" activeProps={{ className: "text-ember" }}>Colleges</Link>
          <Link to="/compare" className="hover:text-ember" activeProps={{ className: "text-ember" }}>Compare</Link>
          <Link to="/predictor" className="hover:text-ember" activeProps={{ className: "text-ember" }}>Predictor</Link>
          <Link to="/discussions" className="hover:text-ember" activeProps={{ className: "text-ember" }}>Q&amp;A</Link>
        </nav>
        <div className="flex items-center gap-3">
          {user ? (
            <>
              <Link to="/saved" className="text-sm flex items-center gap-1.5 hover:text-ember">
                <Bookmark className="size-4" /> Saved
              </Link>
              <button onClick={signOut} aria-label="Sign out" className="text-sm flex items-center gap-1.5 hover:text-ember">
                <LogOut className="size-4" />
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-sm">Log in</Link>
              <Link to="/signup" className="text-sm bg-foreground text-primary-foreground px-3.5 py-1.5 rounded-md hover:bg-ember transition-colors">Sign up</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
