import React from "react";
import { Link } from "react-router-dom";
import { Mail, ShieldCheck, MessageCircle, IndianRupee } from "lucide-react";
import Logo from "@/components/Logo";

const columns = [
  {
    title: "Ride",
    links: [
      { to: "/search", label: "Find a ride" },
      { to: "/dashboard", label: "Offer a ride" },
      { to: "/fare-estimate", label: "Fare estimator" },
      { to: "/dashboard", label: "My bookings" },
    ],
  },
  {
    title: "Company",
    links: [
      { to: "/about", label: "About RideBridge" },
      { to: "/about#how-we-are-different", label: "How we're different" },
      { to: "/contact", label: "Contact us" },
    ],
  },
  {
    title: "Support",
    links: [
      { to: "/contact#faq", label: "FAQ" },
      { to: "/dashboard?tab=safety", label: "Safety centre" },
      { to: "/contact#emergency", label: "Emergency help" },
      { to: "/contact", label: "Report a problem" },
    ],
  },
];

const promises = [
  { icon: ShieldCheck, text: "ID-checked profiles" },
  { icon: MessageCircle, text: "In-app chat and SOS on every trip" },
  { icon: IndianRupee, text: "Zero platform fee" },
];

const Footer = () => {
  return (
    <footer className="border-t border-white/10 bg-[#080c15]">
      <div className="container mx-auto px-4 py-12 md:px-6">
        <div className="grid grid-cols-2 gap-10 lg:grid-cols-5">
          <div className="col-span-2">
            <Link to="/" aria-label="RideBridge home" className="inline-flex rounded-lg">
              <Logo markClassName="h-8 w-8" textClassName="text-lg" />
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">
              A community platform connecting commuters who travel the same routes.
              Not a taxi service — a bridge between people.
            </p>
            <ul className="mt-5 space-y-2">
              {promises.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-2 text-sm text-slate-300">
                  <Icon className="h-4 w-4 flex-shrink-0 text-cyan-400" aria-hidden="true" />
                  {text}
                </li>
              ))}
            </ul>
          </div>

          {columns.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-white">
                {column.title}
              </p>
              <ul className="space-y-3">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.to}
                      className="text-sm text-slate-400 transition-colors hover:text-cyan-300"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 sm:flex-row">
          <p className="text-xs text-slate-400">
            &copy; {new Date().getFullYear()} RideBridge. Community-driven ride sharing.
          </p>
          <a
            href="mailto:support@ridebridge.com"
            className="inline-flex items-center gap-2 text-xs text-slate-400 transition-colors hover:text-cyan-300"
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            support@ridebridge.com
          </a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
