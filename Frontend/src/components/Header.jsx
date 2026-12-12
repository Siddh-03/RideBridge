import React, { useState, useEffect } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import Logo from "@/components/Logo";
import UserAvatar from "@/components/ui/UserAvatar";
import NotificationBell from "@/components/notifications/NotificationBell";

const publicLinks = [
  { to: "/search", label: "Find a ride" },
  { to: "/fare-estimate", label: "Fare estimator" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Help" },
];

const Header = () => {
  const { isAuthenticated, user, logout, loading } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const navLinks = [
    ...publicLinks,
    ...(isAuthenticated ? [{ to: "/dashboard", label: "Dashboard" }] : []),
    ...(user?.userType === "admin" ? [{ to: "/admin", label: "Admin" }] : []),
  ];

  // Close the drawer when the route changes
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Lock page scroll and allow Escape to close while the drawer is open
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileMenuOpen]);

  const navLinkClasses = ({ isActive }) =>
    `flex h-16 items-center border-b-2 text-[15px] ${
      isActive
        ? "border-brand font-semibold text-ink"
        : "border-transparent font-medium text-soft hover:text-ink"
    }`;

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-line bg-white">
        <div className="container mx-auto flex h-16 items-center justify-between gap-6">
          <div className="flex items-center gap-8">
            <Link to="/" aria-label="RideBridge home" className="rounded-md">
              <Logo />
            </Link>

            {/* Desktop navigation */}
            <nav aria-label="Main" className="hidden items-center gap-6 cut:flex">
              {navLinks.map(({ to, label }) => (
                <NavLink to={to} key={to} className={navLinkClasses}>
                  {label}
                </NavLink>
              ))}
            </nav>
          </div>

          {/* Desktop account area */}
          <div className="hidden items-center justify-end gap-2 cut:flex">
            {loading ? (
              <div className="skeleton h-9 w-36" aria-hidden="true" />
            ) : isAuthenticated ? (
              <>
                <NotificationBell />
                <Link
                  to="/dashboard"
                  className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-surface"
                >
                  <UserAvatar user={user} size="sm" />
                  <span className="max-w-[120px] truncate text-sm font-semibold text-ink">
                    {user?.name?.split(" ")[0]}
                  </span>
                </Link>
                <Button onClick={logout} variant="ghost" size="sm" className="font-medium text-soft hover:text-ink">
                  Log out
                </Button>
              </>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/login">Log in</Link>
                </Button>
                <Button asChild variant="brand" size="sm" className="px-4">
                  <Link to="/signup">Offer a ride</Link>
                </Button>
              </>
            )}
          </div>

          {/* Mobile: notifications and menu button */}
          <div className="flex items-center gap-1 cut:hidden">
            {!loading && isAuthenticated && <NotificationBell />}
            <button
              type="button"
              className="-mr-2 flex h-11 w-11 items-center justify-center rounded-md text-ink hover:bg-surface"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-menu"
            >
              <Menu className="h-6 w-6" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile drawer */}
      {mobileMenuOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-ink/45"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div
            id="mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="fixed right-0 top-0 z-50 flex h-full w-[min(20rem,88vw)] flex-col border-l border-line bg-white shadow-float animate-in slide-in-from-right duration-150"
          >
            <div className="flex h-16 items-center justify-between border-b border-line px-5">
              <Logo />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="-mr-2 flex h-11 w-11 items-center justify-center rounded-md text-ink hover:bg-surface"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="Mobile" className="rows flex flex-col px-5">
              {navLinks.map(({ to, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `py-3.5 text-base ${isActive ? "font-bold text-brand" : "font-medium text-ink"}`
                  }
                >
                  {label}
                </NavLink>
              ))}
            </nav>

            <div className="mt-auto space-y-3 border-t border-line px-5 py-5">
              {loading ? null : isAuthenticated ? (
                <>
                  <div className="flex items-center gap-3">
                    <UserAvatar user={user} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{user?.name}</p>
                      <p className="text-sm capitalize text-soft">{user?.userType}</p>
                    </div>
                  </div>
                  <Button asChild variant="brand" className="w-full">
                    <Link to={user?.userType === "driver" ? "/dashboard" : "/search"}>
                      {user?.userType === "driver" ? "My rides" : "Find a ride"}
                    </Link>
                  </Button>
                  <Button onClick={logout} variant="quiet" className="w-full">
                    Log out
                  </Button>
                </>
              ) : (
                <>
                  <Button asChild variant="brand" className="w-full">
                    <Link to="/signup">Sign up</Link>
                  </Button>
                  <Button asChild variant="quiet" className="w-full">
                    <Link to="/login">Log in</Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
};

export default Header;
