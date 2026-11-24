import { DiscountIcon, HomeIcon, SunglassesIcon, UserIcon } from "@/components/icons/NavIcons";

export const navItems = [
  { to: "/", label: "Home", icon: HomeIcon },
  { to: "/discover", label: "Discover", icon: DiscountIcon },
  { to: "/experts", label: "Experts", icon: SunglassesIcon },
  { to: "/account", label: "Account", icon: UserIcon },
] as const;
