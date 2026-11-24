import { Link } from "@tanstack/react-router";
import { Logo } from "./Logo";
import { navItems } from "./nav-items";
import { useAuth } from "@/hooks/use-auth";

export function SiteHeader() {
  const { user, ready } = useAuth();
  return (
    <header className="sticky top-0 z-40 bg-header text-header-foreground">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-6 px-5 md:h-16 md:px-8">
        <Logo />

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {navItems.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: to === "/" }}
              className="group flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-header-muted transition-colors hover:text-header-foreground data-[status=active]:bg-header-foreground/10 data-[status=active]:text-header-foreground"
            >
              <Icon className="size-5 text-accent" />
              {label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-4">
        {ready && !user && (
          <Link to="/auth" className="rounded-full bg-accent px-3 py-1.5 text-xs font-bold text-accent-foreground md:text-sm">
            Sign in
          </Link>
        )}
        <Link
          to="/about"
          className="text-xs font-medium tracking-wide text-header-foreground/90 transition-colors hover:text-accent md:text-sm"
          activeProps={{ className: "text-accent" }}
        >
          About Us
        </Link>
        </div>
      </div>
    </header>
  );
}
