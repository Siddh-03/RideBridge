import React, { useState, useEffect } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, LogOut, Search, LayoutDashboard } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import Logo from "@/components/Logo";
import UserAvatar from "@/components/ui/UserAvatar";
import NotificationBell from "@/components/notifications/NotificationBell";

const publicLinks = [
  { to: "/", label: "Home" },
  { to: "/search", label: "Find Rides" },
  { to: "/fare-estimate", label: "Fare Estimator" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Help" },
];

const Header = () => {
  const { isAuthenticated, user, logout, loading } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  const navLinks = [
    ...publicLinks,
    ...(isAuthenticated ? [{ to: "/dashboard", label: "Dashboard" }] : []),
    ...(user?.userType === "admin" ? [{ to: "/admin", label: "Admin" }] : []),
  ];

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 12);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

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
    `relative rounded-md px-1 py-1.5 text-sm font-medium transition-colors duration-200 ${
      isActive ? "text-cyan-300" : "text-slate-300 hover:text-white"
    }`;

  return (
    <>
      <header
        className={`sticky top-0 z-40 w-full border-b transition-colors duration-300 ${
          scrolled
            ? "border-white/10 bg-[#0a0e17]/90 shadow-lg shadow-black/20 backdrop-blur-xl"
            : "border-transparent bg-[#0a0e17]/40 backdrop-blur-sm"
        }`}
      >
        <div className="container mx-auto flex h-16 items-center justify-between px-4 cut:px-6">
          <Link to="/" aria-label="RideBridge home" className="rounded-lg">
            <Logo />
          </Link>

          {/* Desktop navigation */}
          <nav aria-label="Main" className="hidden items-center gap-6 cut:flex">
            {navLinks.map(({ to, label }) => (
              <NavLink to={to} key={to} end={to === "/"} className={navLinkClasses}>
                {({ isActive }) => (
                  <>
                    {label}
                    {isActive && (
                      <motion.span
                        layoutId="nav-indicator"
                        className="absolute -bottom-0.5 left-0 right-0 h-0.5 rounded-full bg-cyan-400"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Desktop account area */}
          <div className="hidden min-w-[150px] items-center justify-end gap-2 cut:flex">
            {loading ? (
              <div className="skeleton h-9 w-36" aria-hidden="true" />
            ) : isAuthenticated ? (
              <>
                <NotificationBell />
                <Link
                  to="/dashboard"
                  className="flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-white/5"
                >
                  <UserAvatar user={user} size="sm" />
                  <span className="max-w-[120px] truncate text-sm font-medium text-slate-200">
                    {user?.name?.split(" ")[0]}
                  </span>
                </Link>
                <Button
                  onClick={logout}
                  variant="ghost"
                  size="sm"
                  className="text-slate-300 hover:bg-red-400/10 hover:text-red-300"
                >
                  <LogOut className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  Log out
                </Button>
              </>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm" className="text-slate-200 hover:bg-white/5 hover:text-white">
                  <Link to="/login">Log in</Link>
                </Button>
                <Button asChild variant="brand" size="sm" className="px-4">
                  <Link to="/signup">Sign up</Link>
                </Button>
              </>
            )}
          </div>

          {/* Mobile: notifications and menu button */}
          <div className="flex items-center gap-1 cut:hidden">
            {!loading && isAuthenticated && <NotificationBell />}
            <button
              type="button"
              className="flex h-11 w-11 items-center justify-center rounded-lg text-slate-200 transition-colors hover:bg-white/5"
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
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <motion.div
              id="mobile-menu"
              role="dialog"
              aria-modal="true"
              aria-label="Menu"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 35 }}
              className="fixed right-0 top-0 z-50 flex h-full w-[min(20rem,88vw)] flex-col border-l border-white/10 bg-[#0f1729]"
            >
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
                <Logo markClassName="h-8 w-8" textClassName="text-lg" />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-300 hover:bg-white/5"
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <nav aria-label="Mobile" className="flex flex-col gap-1 px-3 py-4">
                {navLinks.map(({ to, label }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === "/"}
                    className={({ isActive }) =>
                      `rounded-lg px-3 py-3 text-base font-medium transition-colors ${
                        isActive
                          ? "bg-cyan-400/10 text-cyan-300"
                          : "text-slate-200 hover:bg-white/5 hover:text-white"
                      }`
                    }
                  >
                    {label}
                  </NavLink>
                ))}
              </nav>

              <div className="mt-auto space-y-3 border-t border-white/10 px-4 py-5">
                {loading ? null : isAuthenticated ? (
                  <>
                    <div className="flex items-center gap-3 px-1">
                      <UserAvatar user={user} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-white">{user?.name}</p>
                        <p className="text-xs capitalize text-slate-400">{user?.userType}</p>
                      </div>
                    </div>
                    <Button asChild variant="brand" className="h-11 w-full">
                      <Link to={user?.userType === "driver" ? "/dashboard" : "/search"}>
                        {user?.userType === "driver" ? (
                          <>
                            <LayoutDashboard className="mr-2 h-4 w-4" aria-hidden="true" />
                            My rides
                          </>
                        ) : (
                          <>
                            <Search className="mr-2 h-4 w-4" aria-hidden="true" />
                            Find a ride
                          </>
                        )}
                      </Link>
                    </Button>
                    <Button onClick={logout} variant="danger" className="h-11 w-full">
                      <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
                      Log out
                    </Button>
                  </>
                ) : (
                  <>
                    <Button asChild variant="brand" className="h-11 w-full">
                      <Link to="/signup">Sign up free</Link>
                    </Button>
                    <Button asChild variant="quiet" className="h-11 w-full">
                      <Link to="/login">Log in</Link>
                    </Button>
                  </>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

export default Header;
