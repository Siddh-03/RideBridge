import React, { useState, useEffect } from "react";
import { Link, NavLink } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Car, LogIn, Menu, X, Bell, User, Shield } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";

const baseNavLinks = [
  { to: "/", label: "Home" },
  { to: "/search", label: "Find Rides" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
  { to: "/dashboard", label: "Dashboard" },
];

const Header = () => {
  const { isAuthenticated, user, logout, loading } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Add Admin link for admin users
  const navLinks = user?.userType === "admin"
    ? [...baseNavLinks, { to: "/admin", label: "Admin" }]
    : baseNavLinks;

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navLinkClasses = ({ isActive }) =>
    `relative text-sm font-medium transition-all duration-200 px-1 py-1 ${
      isActive
        ? "text-cyan-400"
        : "text-slate-300 hover:text-white"
    }`;

  return (
    <>
      <motion.header
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ type: "spring", stiffness: 80, damping: 20 }}
        className={`sticky top-0 z-40 w-full transition-all duration-300 ${
          scrolled
            ? "bg-[#0a0e17]/90 backdrop-blur-xl border-b border-white/5 shadow-lg shadow-black/20"
            : "bg-transparent"
        }`}
      >
        <div className="container mx-auto flex h-16 items-center justify-between px-4 cut:px-6">
          {/* Logo */}
          <Link
            to="/"
            className="flex items-center gap-2.5 group"
          >
            <div className="w-9 h-9 bg-cyan-400 rounded-lg flex items-center justify-center group-hover:scale-105 transition-transform">
              <Car className="h-5 w-5 text-slate-950" />
            </div>
            <span className="text-xl font-bold text-white tracking-tight">
              Ride<span className="text-cyan-400">Bridge</span>
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden cut:flex items-center gap-6">
            {navLinks.map(({ to, label }) => (
              <NavLink to={to} key={to} className={navLinkClasses}>
                {({ isActive }) => (
                  <>
                    {label}
                    {isActive && (
                      <motion.div
                        layoutId="nav-indicator"
                        className="absolute -bottom-1 left-0 right-0 h-0.5 bg-cyan-400 rounded-full"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Desktop Auth */}
          <div className="hidden cut:flex items-center gap-3">
            {!loading && isAuthenticated ? (
              <div className="flex items-center gap-3">
                <Link
                  to="/dashboard"
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-white/5 transition-colors"
                >
                  <div className="w-8 h-8 bg-cyan-400/15 border border-cyan-400/30 rounded-full flex items-center justify-center">
                    <span className="text-cyan-400 font-semibold text-sm">
                      {user?.name?.charAt(0)?.toUpperCase()}
                    </span>
                  </div>
                  <span className="text-sm text-slate-300 font-medium">
                    {user?.name?.split(" ")[0]}
                  </span>
                </Link>
                <Button
                  onClick={logout}
                  variant="ghost"
                  size="sm"
                  className="text-slate-400 hover:text-red-400 hover:bg-red-400/10 text-sm"
                >
                  Logout
                </Button>
              </div>
            ) : (
              !loading && (
                <div className="flex items-center gap-2">
                  <Link to="/login">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-slate-300 hover:text-white hover:bg-white/5 text-sm"
                    >
                      Log in
                    </Button>
                  </Link>
                  <Link to="/signup">
                    <Button
                      size="sm"
                      className="bg-cyan-400 text-slate-950 hover:bg-cyan-300 text-sm font-semibold px-4"
                    >
                      Sign Up
                    </Button>
                  </Link>
                </div>
              )
            )}
          </div>

          {/* Mobile Hamburger */}
          <button
            className="flex cut:hidden items-center justify-center text-slate-300 p-2 rounded-lg hover:bg-white/5 transition-colors"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open Menu"
          >
            <Menu className="w-6 h-6" />
          </button>
        </div>
      </motion.header>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.nav
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 35 }}
              className="fixed top-0 right-0 h-full w-72 bg-[#0f1729] border-l border-white/5 z-50 flex flex-col"
            >
              <div className="flex justify-between items-center px-5 py-4 border-b border-white/5">
                <span className="flex items-center gap-2 text-lg font-bold text-white">
                  <div className="w-8 h-8 bg-cyan-400 rounded-lg flex items-center justify-center">
                    <Car className="h-4 w-4 text-slate-950" />
                  </div>
                  RideBridge
                </span>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-slate-400 p-1.5 rounded-lg hover:bg-white/5"
                  aria-label="Close Menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex flex-col gap-1 px-3 py-4">
                {navLinks.map(({ to, label }) => (
                  <NavLink
                    key={to}
                    to={to}
                    className={({ isActive }) =>
                      `px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-cyan-400/10 text-cyan-400"
                          : "text-slate-300 hover:bg-white/5 hover:text-white"
                      }`
                    }
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {label}
                  </NavLink>
                ))}
              </div>

              <div className="mt-auto px-3 py-4 border-t border-white/5">
                {!loading && isAuthenticated ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-3 px-3 py-2">
                      <div className="w-10 h-10 bg-cyan-400/15 border border-cyan-400/30 rounded-full flex items-center justify-center">
                        <span className="text-cyan-400 font-semibold">
                          {user?.name?.charAt(0)?.toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <p className="text-white text-sm font-medium">{user?.name}</p>
                        <p className="text-slate-400 text-xs capitalize">{user?.userType}</p>
                      </div>
                    </div>
                    <Button
                      onClick={() => {
                        setMobileMenuOpen(false);
                        logout();
                      }}
                      variant="ghost"
                      size="sm"
                      className="w-full text-red-400 hover:bg-red-400/10 hover:text-red-300 text-sm"
                    >
                      Logout
                    </Button>
                  </div>
                ) : (
                  !loading && (
                    <div className="space-y-2">
                      <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="w-full text-slate-300 hover:text-white hover:bg-white/5 text-sm"
                        >
                          Log in
                        </Button>
                      </Link>
                      <Link to="/signup" onClick={() => setMobileMenuOpen(false)}>
                        <Button
                          size="sm"
                          className="w-full bg-cyan-400 text-slate-950 hover:bg-cyan-300 text-sm font-semibold"
                        >
                          Sign Up Free
                        </Button>
                      </Link>
                    </div>
                  )
                )}
              </div>
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

export default Header;