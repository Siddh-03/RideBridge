import React from "react";
import { Helmet } from "react-helmet";
import { motion } from "framer-motion";
import { Car, Users, Leaf, Shield, Target, Heart, Globe, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";

const AboutPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const values = [
    { icon: Shield, title: "Safety First", description: "ID-checked profiles, driver-approved seats and ratings after every trip." },
    { icon: Leaf, title: "Green Impact", description: "Every shared ride means fewer vehicles on the road." },
    { icon: Users, title: "Community", description: "Built by commuters, for commuters. Not a business — a bridge." },
    { icon: Heart, title: "Affordable", description: "Zero platform fees. Share the actual cost of travel, nothing more." },
  ];

  const stats = [
    { icon: Users, number: "₹0", label: "Platform Fee" },
    { icon: Car, number: "100%", label: "Community Driven" },
    { icon: Globe, number: "Open", label: "For Everyone" },
    { icon: Leaf, number: "∞", label: "Impact Potential" },
  ];

  return (
    <>
      <Helmet>
        <title>About Us - RideBridge</title>
        <meta name="description" content="Learn about RideBridge's mission to transform commuting through community ride-sharing." />
      </Helmet>

      <div className="container mx-auto max-w-6xl px-4 py-12 md:py-16">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-16"
        >
          <p className="eyebrow mb-3">Our story</p>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            About <span className="text-cyan-400">RideBridge</span>
          </h1>
          <p className="text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
            We're not a taxi service. We're a community platform connecting people who travel the same routes, so they can share rides and reduce commuting costs together.
          </p>
        </motion.div>

        {/* Mission */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="glass-card p-6 md:p-10 mb-16 text-center max-w-3xl mx-auto"
        >
          <Target className="w-10 h-10 text-cyan-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-white mb-4">Our Mission</h2>
          <p className="text-slate-300 leading-relaxed">
            Every day, millions of people travel alone in personal vehicles while others struggle with expensive private transport or overcrowded public transit. RideBridge works as a bridge — drivers list their routes and available seats, riders find matching rides. Both connect and mutually decide the details. Simple, honest, community-driven.
          </p>
        </motion.div>

        {/* Values */}
        <div className="mb-16">
          <h2 className="text-2xl font-bold text-white text-center mb-10">
            Our Values
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {values.map((value, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                viewport={{ once: true }}
                className="glass-card p-6 text-center"
              >
                <div className="w-12 h-12 bg-cyan-400/10 border border-cyan-400/20 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <value.icon className="w-6 h-6 text-cyan-400" />
                </div>
                <h3 className="text-white font-semibold mb-2">{value.title}</h3>
                <p className="text-sm text-slate-400">{value.description}</p>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-16"
        >
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {stats.map((stat, i) => (
              <div key={i} className="stat-card text-center">
                <stat.icon className="w-6 h-6 text-cyan-400 mx-auto mb-2" />
                <div className="text-2xl font-bold text-white">{stat.number}</div>
                <div className="text-xs text-slate-400 mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* What makes us different */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          id="how-we-are-different"
          className="glass-card p-6 md:p-10 mb-16 max-w-3xl mx-auto scroll-mt-24"
        >
          <h2 className="text-2xl font-bold text-white mb-6 text-center">
            How We're Different
          </h2>
          <ul className="space-y-4 text-slate-300">
            {[
              { ok: false, text: "We don't operate commercial rides or charge commissions." },
              { ok: false, text: "We don't have surge pricing or hidden fees." },
              { ok: true, text: "We simply provide a platform where commuters connect and share rides at cost." },
              { ok: true, text: "We check IDs, enable real-time chat, and let people decide ride details together." },
            ].map((item) => (
              <li key={item.text} className="flex items-start gap-4">
                <span
                  className={`mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full ${
                    item.ok ? "bg-emerald-400/15 text-emerald-300" : "bg-red-400/15 text-red-300"
                  }`}
                >
                  {item.ok ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <X className="h-3.5 w-3.5" aria-hidden="true" />}
                  <span className="sr-only">{item.ok ? "We do:" : "We don't:"}</span>
                </span>
                <p>{item.text}</p>
              </li>
            ))}
          </ul>
        </motion.div>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="glass-card p-6 md:p-10 text-center max-w-2xl mx-auto"
        >
          <h2 className="text-2xl font-bold text-white mb-3">
            Ready to Share the Road?
          </h2>
          <p className="text-slate-400 mb-6">
            Join a community that believes in smarter, cheaper, greener commuting.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button
              onClick={() => navigate(user ? "/search" : "/signup")}
              variant="brand"
              className="h-11 px-8"
            >
              {user ? "Find a Ride" : "Join RideBridge"}
            </Button>
            <Button
              onClick={() => navigate("/contact")}
              variant="quiet"
              className="h-11 px-8"
            >
              Contact Us
            </Button>
          </div>
        </motion.div>
      </div>
    </>
  );
};

export default AboutPage;