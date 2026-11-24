import { Link } from "@tanstack/react-router";
import { navItems } from "./nav-items";

export function BottomNav() {
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 px-6 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
      <ul className="mx-auto flex h-12 max-w-xs items-center justify-around rounded-full border border-outline-strong bg-bottom-nav px-2 shadow-float">
        {navItems.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <Link
              to={to}
              aria-label={label}
              activeOptions={{ exact: to === "/" }}
              className="group relative flex size-10 items-center justify-center text-bottom-nav-icon transition-transform active:scale-90"
            >
              <Icon className="size-5 opacity-70 transition group-data-[status=active]:scale-110 group-data-[status=active]:opacity-100" />
              <span className="absolute bottom-0.5 size-1 rounded-full bg-bottom-nav-icon opacity-0 transition-opacity group-data-[status=active]:opacity-100" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
