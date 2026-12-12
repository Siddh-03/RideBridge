import React, { useEffect } from "react";
import { Helmet } from "react-helmet";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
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
        <Loader2 className="w-8 h-8 text-brand animate-spin" />
      </div>
    );
  }

  if (user.userType !== "admin") return null;

  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "users", label: "Users" },
    { id: "rides", label: "Rides" },
    { id: "safety", label: "Safety" },
  ];

  return (
    <>
      <Helmet>
        <title>Admin - RideBridge</title>
        <meta name="description" content="RideBridge Admin Dashboard" />
      </Helmet>

      <div className="container mx-auto py-8">
        {/* Header */}
        <h1 className="page-title">Admin</h1>
        <p className="mt-1 text-soft">Users, rides and safety alerts across RideBridge.</p>

        {/* Tabs */}
        <div role="tablist" aria-label="Admin sections" className="tabbar mb-6 mt-5">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className="tab"
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div
          key={activeTab}
        >
          {activeTab === "overview" && <AdminOverview />}
          {activeTab === "users" && <AdminUsers />}
          {activeTab === "rides" && <AdminRides />}
          {activeTab === "safety" && <AdminSafety />}
        </div>
      </div>
    </>
  );
};

export default AdminDashboard;
