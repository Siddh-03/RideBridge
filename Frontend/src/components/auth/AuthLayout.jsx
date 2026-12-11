import React from "react";
import { IndianRupee, MessageCircle, ShieldCheck, UserCheck } from "lucide-react";

const points = [
  {
    icon: ShieldCheck,
    title: "ID-checked profiles",
    text: "Aadhaar and licence details are validated before a profile is marked verified.",
  },
  {
    icon: UserCheck,
    title: "Drivers approve every seat",
    text: "Nobody joins a ride without the driver's confirmation.",
  },
  {
    icon: MessageCircle,
    title: "Private in-app chat",
    text: "Plan the pickup in the app; numbers are shared only after a seat is confirmed.",
  },
  {
    icon: IndianRupee,
    title: "No platform fee",
    text: "Split the real cost of the journey — nothing on top.",
  },
];

// Two-column shell for the login and sign-up pages
const AuthLayout = ({ title, subtitle, children, footer }) => (
  <div className="container mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl items-center gap-12 px-4 py-10 lg:grid-cols-2 lg:py-16">
    <aside className="hidden lg:block" aria-label="Why RideBridge">
      <p className="eyebrow mb-4">Community ride sharing</p>
      <h2 className="mb-4 max-w-md text-4xl font-extrabold leading-tight text-white">
        Travel together. <span className="text-cyan-400">Trust the journey.</span>
      </h2>
      <p className="mb-10 max-w-md leading-relaxed text-slate-300">
        RideBridge connects people who already travel the same way, so empty
        seats become shared trips.
      </p>
      <ul className="max-w-md space-y-5">
        {points.map((point) => (
          <li key={point.title} className="flex items-start gap-4">
            <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-300">
              <point.icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-semibold text-white">{point.title}</p>
              <p className="text-sm leading-relaxed text-slate-400">{point.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </aside>

    <div className="mx-auto w-full max-w-md">
      <div className="glass-card p-6 shadow-2xl shadow-black/30 sm:p-8">
        <div className="mb-7 text-center">
          <h1 className="mb-1.5 text-2xl font-bold text-white">{title}</h1>
          {subtitle && <p className="text-sm text-slate-400">{subtitle}</p>}
        </div>
        {children}
        {footer && (
          <div className="mt-6 border-t border-white/10 pt-6 text-center text-sm text-slate-400">
            {footer}
          </div>
        )}
      </div>
    </div>
  </div>
);

export default AuthLayout;
