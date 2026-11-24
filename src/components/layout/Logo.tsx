import { Link } from "@tanstack/react-router";
import logo from "@/assets/save-more-logo.png.asset.json";

export function Logo() {
  return (
    <Link to="/" aria-label="Save More — home" className="flex shrink-0 items-center">
      <img src={logo.url} alt="Save More" width={120} height={53} className="h-9 w-auto drop-shadow md:h-10" />
    </Link>
  );
}
