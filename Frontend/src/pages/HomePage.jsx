import React from "react";
import { motion } from "framer-motion";
import {
  Car,
  Users,
  ShieldCheck,
  Search,
  ArrowRight,
  Leaf,
  MessageCircle,
  IndianRupee,
  Star,
  Check,
  Phone,
  Clock,
  UserCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet";
import HeroSearch from "@/components/home/HeroSearch";
import { useAuth } from "@/contexts/AuthContext";

const fadeUp = {
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-60px" },
};

const steps = [
  {
    icon: Search,
    title: "Search your route",
    description: "Enter where you're leaving from and going to. See every commuter heading the same way.",
  },
  {
    icon: UserCheck,
    title: "Request a seat",
    description: "Check the driver's rating and vehicle, then send a request. The driver confirms who rides along.",
  },
  {
    icon: MessageCircle,
    title: "Chat and travel",
    description: "Agree on the pickup point in the built-in chat, share the journey and split the cost.",
  },
];

const trustPoints = [
  { icon: IndianRupee, title: "₹0 platform fee", text: "You only share the real cost of the trip." },
  { icon: ShieldCheck, title: "ID-checked profiles", text: "Aadhaar and licence numbers are validated at sign-up." },
  { icon: MessageCircle, title: "Private chat", text: "Plan in the app; numbers are shared only once a seat is confirmed." },
  { icon: Star, title: "Ratings that matter", text: "Riders review drivers after every shared trip, and profiles are public." },
];

const riderBenefits = [
  "See price, time, vehicle and free seats before you ask",
  "Drivers approve every request, so you know your seat is real",
  "Track all your requests and bookings in one dashboard",
];

const driverBenefits = [
  "Post a one-off or daily ride in under a minute",
  "You choose who rides with you",
  "Recover fuel costs on a trip you were making anyway",
];

const safetyPoints = [
  {
    icon: ShieldCheck,
    title: "Checked identities",
    text: "Aadhaar numbers pass a checksum test and driving licences a format test before they are marked verified.",
  },
  {
    icon: UserCheck,
    title: "Drivers approve riders",
    text: "Nobody joins a ride automatically. Every seat is confirmed by the person driving.",
  },
  {
    icon: MessageCircle,
    title: "Talk before you travel",
    text: "Confirmed riders and drivers get a private chat to settle the pickup point and timing.",
  },
  {
    icon: Phone,
    title: "Help when you need it",
    text: "Every trip page has an SOS button for 112, your trusted contacts and our safety team.",
  },
];

// Decorative preview of what a ride listing looks like
const RidePreview = () => (
  <div className="relative mx-auto w-full max-w-sm" aria-hidden="true">
    <div className="absolute -inset-6 rounded-[2rem] bg-cyan-400/10 blur-3xl" />
    <div className="relative rotate-1 rounded-3xl border border-white/10 bg-[#101827] p-6 shadow-2xl shadow-black/50">
      <div className="mb-5 flex items-center justify-between">
        <span className="badge badge-cyan">Example ride</span>
        <span className="text-xs text-slate-400">Tomorrow</span>
      </div>

      <div className="flex gap-4">
        <div className="flex flex-col items-center py-1">
          <span className="route-dot" />
          <span className="route-track" />
          <span className="route-dot destination" />
        </div>
        <div className="flex-1 space-y-5">
          <div>
            <p className="text-xs text-slate-400">8:30 AM</p>
            <p className="font-semibold text-white">Ahmedabad</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">9:15 AM</p>
            <p className="font-semibold text-white">Gandhinagar</p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-display text-2xl font-bold text-white">₹80</p>
          <p className="text-xs text-slate-400">per seat</p>
        </div>
      </div>

      <div className="my-5 border-t border-dashed border-slate-400/30" />

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-cyan-400/30 bg-cyan-400/15 font-semibold text-cyan-300">
            A
          </span>
          <div>
            <p className="text-sm font-medium text-white">Aarav</p>
            <p className="flex items-center gap-1 text-xs text-slate-400">
              <Star className="h-3 w-3 fill-current text-amber-400" /> 4.8 · Car
            </p>
          </div>
        </div>
        <span className="badge badge-green">
          <ShieldCheck className="h-3 w-3" /> Verified
        </span>
      </div>

      <div className="mt-5 flex items-center justify-between rounded-xl bg-cyan-400 px-4 py-3 text-sm font-semibold text-slate-950">
        Request a seat
        <span className="flex items-center gap-1.5 text-xs font-medium">
          <Users className="h-3.5 w-3.5" /> 2 seats left
        </span>
      </div>
    </div>

    <div className="absolute -bottom-6 -left-4 flex -rotate-2 items-center gap-3 rounded-2xl border border-white/10 bg-[#131d30] px-4 py-3 shadow-xl shadow-black/40">
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300">
        <Check className="h-4 w-4" />
      </span>
      <div>
        <p className="text-sm font-medium text-white">Seat confirmed</p>
        <p className="text-xs text-slate-400">Chat with your driver is open</p>
      </div>
    </div>
  </div>
);

const HomePage = () => {
  const { isAuthenticated, user } = useAuth();
  const offerRideTarget = isAuthenticated ? "/dashboard" : "/signup";

  return (
    <>
      <Helmet>
        <title>RideBridge – Share Rides, Build Community</title>
        <meta
          name="description"
          content="RideBridge connects commuters traveling the same routes. Share rides, reduce costs, and build community. Not a taxi service – a movement."
        />
      </Helmet>

      <div className="relative">
        {/* ===== HERO ===== */}
        <section className="container mx-auto px-4 pb-20 pt-10 md:pb-24 md:pt-16">
          <div className="grid items-center gap-14 lg:grid-cols-[1.1fr_0.9fr]">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <span className="badge badge-cyan mb-5 uppercase tracking-wider">
                Community ride sharing
              </span>
              <h1 className="mb-5 text-4xl font-extrabold leading-[1.08] text-white sm:text-5xl lg:text-6xl">
                Turn empty seats into{" "}
                <span className="text-cyan-400">shared journeys</span>
              </h1>
              <p className="mb-8 max-w-xl text-base leading-relaxed text-slate-300 md:text-lg">
                RideBridge is not a taxi service. It's a bridge between people who
                travel the same route — find a match, share the journey and split
                the cost.
              </p>

              <HeroSearch />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.15 }}
              className="hidden pb-8 lg:block"
            >
              <RidePreview />
            </motion.div>
          </div>
        </section>

        {/* ===== TRUST STRIP ===== */}
        <section aria-label="Why people trust RideBridge" className="border-y border-white/10 bg-white/[0.02]">
          <div className="container mx-auto px-4 py-10">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {trustPoints.map((point, i) => (
                <motion.div
                  key={point.title}
                  {...fadeUp}
                  transition={{ delay: i * 0.08 }}
                  className="flex items-start gap-3.5"
                >
                  <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-300">
                    <point.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="font-semibold text-white">{point.title}</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-slate-400">{point.text}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ===== HOW IT WORKS ===== */}
        <section className="container mx-auto px-4 py-20 md:py-24">
          <motion.div {...fadeUp} className="mb-14 text-center">
            <p className="eyebrow mb-3">How it works</p>
            <h2 className="mb-4 text-3xl font-bold text-white md:text-4xl">
              From search to seat in three steps
            </h2>
            <p className="mx-auto max-w-xl text-slate-400">
              No bidding, no surge pricing. Just people going the same way.
            </p>
          </motion.div>

          <ol className="relative mx-auto grid max-w-5xl grid-cols-1 gap-6 md:grid-cols-3">
            {steps.map((step, i) => (
              <motion.li
                key={step.title}
                {...fadeUp}
                transition={{ delay: i * 0.12 }}
                className="glass-card relative p-7"
              >
                <div className="mb-5 flex items-center justify-between">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-300">
                    <step.icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <span className="font-display text-4xl font-extrabold text-white/10" aria-hidden="true">
                    0{i + 1}
                  </span>
                </div>
                <h3 className="mb-2 text-lg font-semibold text-white">{step.title}</h3>
                <p className="text-sm leading-relaxed text-slate-400">{step.description}</p>
              </motion.li>
            ))}
          </ol>
        </section>

        {/* ===== RIDERS & DRIVERS ===== */}
        <section className="border-y border-white/10 bg-white/[0.015]">
          <div className="container mx-auto px-4 py-20 md:py-24">
            <motion.div {...fadeUp} className="mb-12 text-center">
              <p className="eyebrow mb-3">Two sides, one journey</p>
              <h2 className="text-3xl font-bold text-white md:text-4xl">
                Whether you ride or drive
              </h2>
            </motion.div>

            <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 md:grid-cols-2">
              <motion.article {...fadeUp} className="glass-card flex flex-col p-7 md:p-8">
                <span className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-300">
                  <Users className="h-6 w-6" aria-hidden="true" />
                </span>
                <h3 className="mb-2 text-xl font-semibold text-white">For riders</h3>
                <p className="mb-5 text-sm text-slate-400">
                  A comfortable seat on a route you already take, at a fraction of a cab fare.
                </p>
                <ul className="mb-7 space-y-3">
                  {riderBenefits.map((item) => (
                    <li key={item} className="flex items-start gap-3 text-sm text-slate-200">
                      <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-cyan-400" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
                <Button asChild variant="brand" className="mt-auto h-11 w-full sm:w-auto sm:self-start sm:px-6">
                  <Link to="/search">
                    <Search className="mr-2 h-4 w-4" aria-hidden="true" />
                    Find a ride
                  </Link>
                </Button>
              </motion.article>

              <motion.article
                {...fadeUp}
                transition={{ delay: 0.1 }}
                className="glass-card flex flex-col p-7 md:p-8"
              >
                <span className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-400/20 bg-amber-400/10 text-amber-300">
                  <Car className="h-6 w-6" aria-hidden="true" />
                </span>
                <h3 className="mb-2 text-xl font-semibold text-white">For drivers</h3>
                <p className="mb-5 text-sm text-slate-400">
                  Fill the seats you'd otherwise drive empty and bring your travel cost down.
                </p>
                <ul className="mb-7 space-y-3">
                  {driverBenefits.map((item) => (
                    <li key={item} className="flex items-start gap-3 text-sm text-slate-200">
                      <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-400" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto flex flex-col gap-2 sm:flex-row">
                  <Button asChild variant="quiet" className="h-11 sm:px-6">
                    <Link to={offerRideTarget}>
                      Offer a ride
                      <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                  <Button asChild variant="ghost" className="h-11 text-amber-200 hover:bg-amber-400/10 hover:text-amber-100">
                    <Link to="/fare-estimate">Estimate a fair price</Link>
                  </Button>
                </div>
              </motion.article>
            </div>
          </div>
        </section>

        {/* ===== SAFETY ===== */}
        <section className="container mx-auto px-4 py-20 md:py-24">
          <div className="mx-auto grid max-w-5xl gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
            <motion.div {...fadeUp}>
              <p className="eyebrow mb-3">Safety</p>
              <h2 className="mb-4 text-3xl font-bold text-white md:text-4xl">
                Know who you're travelling with
              </h2>
              <p className="mb-6 leading-relaxed text-slate-400">
                Sharing a car only works when people trust each other. These
                checks are part of every ride on RideBridge.
              </p>
              <div className="flex flex-wrap gap-2">
                <span className="badge badge-teal">
                  <Leaf className="h-3 w-3" aria-hidden="true" /> Fewer cars on the road
                </span>
                <span className="badge badge-teal">
                  <Clock className="h-3 w-3" aria-hidden="true" /> Daily and one-off rides
                </span>
              </div>
            </motion.div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {safetyPoints.map((point, i) => (
                <motion.div
                  key={point.title}
                  {...fadeUp}
                  transition={{ delay: i * 0.08 }}
                  className="glass-card p-5"
                >
                  <point.icon className="mb-3 h-5 w-5 text-cyan-300" aria-hidden="true" />
                  <h3 className="mb-1.5 text-base font-semibold text-white">{point.title}</h3>
                  <p className="text-sm leading-relaxed text-slate-400">{point.text}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ===== CTA ===== */}
        <section className="container mx-auto px-4 pb-20 md:pb-28">
          <motion.div
            {...fadeUp}
            className="mx-auto max-w-4xl overflow-hidden rounded-3xl border border-cyan-400/20 bg-gradient-to-br from-cyan-400/15 via-[#101827] to-[#101827] p-8 text-center md:p-14"
          >
            <h2 className="mb-4 text-3xl font-bold text-white md:text-4xl">
              {isAuthenticated
                ? `Where to next, ${user?.name?.split(" ")[0] || "traveller"}?`
                : "Ready to share the road?"}
            </h2>
            <p className="mx-auto mb-8 max-w-lg text-slate-300">
              {isAuthenticated
                ? "Search for a ride on your route or manage your trips from the dashboard."
                : "Join RideBridge today. Whether you drive or ride, you're making commuting better for everyone."}
            </p>
            <div className="flex flex-col justify-center gap-3 sm:flex-row">
              <Button asChild variant="brand" size="lg" className="h-12 px-8 text-base">
                <Link to={isAuthenticated ? "/search" : "/signup"}>
                  {isAuthenticated ? "Find a ride" : "Get started — it's free"}
                </Link>
              </Button>
              <Button asChild variant="quiet" size="lg" className="h-12 px-8 text-base">
                <Link to={isAuthenticated ? "/dashboard" : "/about"}>
                  {isAuthenticated ? "Open dashboard" : "Learn more"}
                </Link>
              </Button>
            </div>
          </motion.div>
        </section>
      </div>
    </>
  );
};

export default HomePage;
