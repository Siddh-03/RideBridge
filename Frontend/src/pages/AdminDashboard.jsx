import React, { useEffect } from "react";
import { Helmet } from "react-helmet";
import { motion } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Loader2, LayoutDashboard, Users, Car, Shield, Siren } from "lucide-react";
import AdminSafety from "@/components/admin/AdminSafety";
import AdminOverview from "@/components/admin/AdminOverview";
import AdminUsers from "@/components/admin/AdminUsers";
import AdminRides from "@/components/admin/AdminRides";

const AdminDashboard = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get("tab");
  const activeTab = ["overview", "users", "rides", "safety"].includes(tabParam) ? tabParam : "overview";
  const setActiveTab = (tab) => setSearchParams(tab === "overview" ? {} : { tab }, { replace: true });

  useEffect(() => {
    if (!authLoading && (!user || user.userType !== "admin")) {
      navigate("/dashboard");
    }
  }, [user, authLoading, navigate]);

  if (authLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
      </div>
    );
  }

  if (user.userType !== "admin") return null;

  const tabs = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "users", label: "Users", icon: Users },
    { id: "rides", label: "Rides", icon: Car },
    { id: "safety", label: "Safety", icon: Siren },
  ];

  return (
    <>
      <Helmet>
        <title>Admin Panel - RideBridge</title>
        <meta name="description" content="RideBridge Admin Dashboard" />
      </Helmet>

      <div className="container mx-auto max-w-7xl px-4 py-8">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-cyan-400/10 border border-cyan-400/20 rounded-xl flex items-center justify-center">
              <Shield className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Admin Panel</h1>
              <p className="text-sm text-slate-400">RideBridge Platform Analytics & Management</p>
            </div>
          </div>
        </motion.div>

        {/* Tabs */}
        <div role="tablist" aria-label="Admin sections" className="no-scrollbar flex gap-1 bg-white/[0.03] border border-white/10 rounded-xl p-1 mb-6 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex min-h-[2.75rem] items-center gap-2 flex-shrink-0 px-5 rounded-lg text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? "bg-cyan-400 text-slate-950"
                  : "text-slate-300 hover:text-white hover:bg-white/5"
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          {activeTab === "overview" && <AdminOverview />}
          {activeTab === "users" && <AdminUsers />}
          {activeTab === "rides" && <AdminRides />}
          {activeTab === "safety" && <AdminSafety />}
        </motion.div>
      </div>
    </>
  );
};

export default AdminDashboard;
