import { Compass, House, LayoutDashboard, UsersRound } from "lucide-react";
import { Link, useLocation } from "wouter";
import "./community-social-connect.css";

const sidebarDestinations = [
  { href: "/community", label: "Home", Icon: House, testId: "link-community-home" },
  { href: "/community/discover", label: "Discover", Icon: Compass, testId: "link-community-discover" },
  { href: "/community/communities", label: "Satsangs", Icon: UsersRound, testId: "link-community-communities" },
] as const;

const topbarDestinations = [
  { href: "/community", label: "Feed", Icon: null, testId: "link-community-home" },
  { href: "/dashboard", label: "Dashboard", Icon: LayoutDashboard, testId: "link-community-dashboard" },
] as const;

export default function CommunitySectionNavigation({
  variant = "sidebar",
}: {
  variant?: "sidebar" | "topbar";
}) {
  const [path] = useLocation();
  const destinations = variant === "topbar" ? topbarDestinations : sidebarDestinations;

  return (
    <nav
      className={`community-hub__nav community-section-nav${variant === "topbar" ? " community-section-nav--topbar" : ""}`}
      aria-label={variant === "topbar" ? "Satsang top navigation" : "Satsang sections"}
      data-testid={variant === "topbar" ? "nav-community-topbar" : "nav-community-sections"}
    >
      {destinations.map(({ href, label, Icon, testId }) => {
        const active = path === href || (href !== "/community" && path.startsWith(`${href}/`));
        return (
          <Link
            key={href}
            href={href}
            className="community-hub__tab community-section-nav__link"
            aria-current={active ? "page" : undefined}
            data-testid={testId}
          >
            {Icon && <Icon size={16} aria-hidden="true" />}
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
