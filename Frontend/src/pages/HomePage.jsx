import React from "react";
import { motion } from "framer-motion";
import {
  Car,
  Users,
  ShieldCheck,
  Search,
  MapPin,
  ArrowRight,
  Leaf,
  Heart,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet";

const HomePage = () => {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.15, delayChildren: 0.2 },
    },
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1, transition: { duration: 0.5 } },
  };

  const steps = [
    {
      num: "01",
      icon: Search,
      title: "Search a Ride",
      description:
        "Enter your route and date. Instantly find commuters heading your way.",
    },
    {
      num: "02",
      icon: Users,
      title: "Connect & Chat",
      description:
        "Chat with the driver or rider directly. Decide on timing, pickup points, and cost together.",
    },
    {
      num: "03",
      icon: Car,
      title: "Share the Journey",
      description:
        "Travel together, split costs, reduce traffic. It's that simple.",
    },
  ];

  const features = [
    {
      icon: ShieldCheck,
      title: "Verified Profiles",
      description:
        "Every user goes through verification. Travel with peace of mind knowing who you're sharing a ride with.",
    },
    {
      icon: Leaf,
      title: "Reduce Your Footprint",
      description:
        "Every shared ride means one less car. Together we reduce emissions and make our cities cleaner.",
    },
    {
      icon: Heart,
      title: "Community First",
      description:
        "RideBridge isn't a taxi. It's a community of commuters helping each other travel smarter and cheaper.",
    },
    {
      icon: Zap,
      title: "Real-Time Chat",
      description:
        "Coordinate instantly with built-in messaging. No need for external apps or sharing phone numbers.",
    },
  ];

  const stats = [
    { value: "0₹", label: "Platform Fee" },
    { value: "100%", label: "Community Driven" },
    { value: "24/7", label: "Available" },
    { value: "Safe", label: "Verified Users" },
  ];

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
        {/* ===== HERO SECTION ===== */}
        <section className="container mx-auto px-4 pt-20 pb-24 md:pt-28 md:pb-32">
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="flex flex-col items-center text-center max-w-4xl mx-auto"
          >
            <motion.div variants={itemVariants} className="mb-6">
              <span className="badge badge-cyan text-xs tracking-wider uppercase">
                Community Ride-Sharing Platform
              </span>
            </motion.div>

            <motion.h1
              variants={itemVariants}
              className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-tight text-white leading-[1.1] mb-6"
            >
              Turn Empty Seats into{" "}
              <span className="text-cyan-400">Shared Journeys</span>
            </motion.h1>

            <motion.p
              variants={itemVariants}
              className="text-lg md:text-xl text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed"
            >
              RideBridge is not a taxi service. It's a bridge between people who
              travel the same routes. List your ride, find a match, share the
              journey — and the cost.
            </motion.p>

            <motion.div
              variants={itemVariants}
              className="flex flex-col sm:flex-row gap-3 justify-center"
            >
              <Link to="/search">
                <Button
                  size="lg"
                  className="bg-cyan-400 text-slate-950 hover:bg-cyan-300 font-semibold px-8 h-12 text-base"
                >
                  <Search className="w-4 h-4 mr-2" />
                  Find a Ride
                </Button>
              </Link>
              <Link to="/dashboard">
                <Button
                  size="lg"
                  variant="outline"
                  className="border-slate-600 text-slate-300 hover:bg-white/5 hover:text-white hover:border-slate-500 px-8 h-12 text-base"
                >
                  Offer a Ride
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </motion.div>
          </motion.div>
        </section>

        {/* ===== STATS BAR ===== */}
        <section className="border-y border-white/5 bg-white/[0.02]">
          <div className="container mx-auto px-4 py-10">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
              {stats.map((stat, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  viewport={{ once: true }}
                  className="text-center"
                >
                  <div className="text-2xl md:text-3xl font-bold text-white mb-1">
                    {stat.value}
                  </div>
                  <div className="text-sm text-slate-400">{stat.label}</div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ===== HOW IT WORKS ===== */}
        <section className="container mx-auto px-4 py-20 md:py-28">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              How It Works
            </h2>
            <p className="text-slate-400 max-w-xl mx-auto">
              Three simple steps to start sharing rides with your community.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {steps.map((step, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.15 }}
                viewport={{ once: true }}
                className="glass-card p-8 text-center relative"
              >
                <div className="text-5xl font-black text-white/[0.04] absolute top-4 right-6">
                  {step.num}
                </div>
                <div className="w-14 h-14 bg-cyan-400/10 border border-cyan-400/20 rounded-2xl flex items-center justify-center mx-auto mb-5">
                  <step.icon className="w-7 h-7 text-cyan-400" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-3">
                  {step.title}
                </h3>
                <p className="text-slate-400 text-sm leading-relaxed">
                  {step.description}
                </p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* ===== FEATURES ===== */}
        <section className="bg-white/[0.01] border-y border-white/5">
          <div className="container mx-auto px-4 py-20 md:py-28">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center mb-16"
            >
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
                Why <span className="text-cyan-400">RideBridge</span>?
              </h2>
              <p className="text-slate-400 max-w-xl mx-auto">
                Built by commuters, for commuters. No surge pricing, no
                commissions — just people helping people.
              </p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl mx-auto">
              {features.map((feature, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  viewport={{ once: true }}
                  className="glass-card p-7 flex gap-5"
                >
                  <div className="w-12 h-12 bg-cyan-400/10 border border-cyan-400/20 rounded-xl flex items-center justify-center flex-shrink-0">
                    <feature.icon className="w-6 h-6 text-cyan-400" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-white mb-2">
                      {feature.title}
                    </h3>
                    <p className="text-sm text-slate-400 leading-relaxed">
                      {feature.description}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ===== CTA SECTION ===== */}
        <section className="container mx-auto px-4 py-20 md:py-28">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="glass-card p-10 md:p-16 text-center max-w-3xl mx-auto"
          >
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Ready to Share the Road?
            </h2>
            <p className="text-slate-400 mb-8 max-w-lg mx-auto">
              Join RideBridge today. Whether you drive or ride, you're making
              commuting better for everyone.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link to="/signup">
                <Button
                  size="lg"
                  className="bg-cyan-400 text-slate-950 hover:bg-cyan-300 font-semibold px-8 h-12"
                >
                  Get Started — It's Free
                </Button>
              </Link>
              <Link to="/about">
                <Button
                  size="lg"
                  variant="outline"
                  className="border-slate-600 text-slate-300 hover:bg-white/5 hover:border-slate-500 px-8 h-12"
                >
                  Learn More
                </Button>
              </Link>
            </div>
          </motion.div>
        </section>
      </div>
    </>
  );
};

export default HomePage;
