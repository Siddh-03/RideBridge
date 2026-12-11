// src/App.jsx
import React, { Suspense, lazy, useEffect } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider } from "@/contexts/AuthContext";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import HomePage from "@/pages/HomePage";
import SearchPage from "@/pages/SearchPage";
import NotFoundPage from "@/pages/NotFoundPage";
import ChatBox from "@/components/chat/ChatBox";
import ActiveTripBar from "@/components/rides/ActiveTripBar";
import { NotificationProvider } from "./contexts/NotificationContext";
import { SocketProvider } from "./contexts/SocketContext";
import { ChatProvider, useChat } from "./contexts/ChatContext";

// Pages beyond the landing and search screens load on demand
const Dashboard = lazy(() => import("@/pages/Dashboard"));
const ContactPage = lazy(() => import("@/pages/ContactPage"));
const AboutPage = lazy(() => import("@/pages/AboutPage"));
const LoginForm = lazy(() => import("@/components/auth/LoginForm"));
const SignupForm = lazy(() => import("@/components/auth/SignupForm"));
const AdminDashboard = lazy(() => import("@/pages/AdminDashboard"));
const TripPage = lazy(() => import("@/pages/TripPage"));
const FareEstimatePage = lazy(() => import("@/pages/FareEstimatePage"));

const PageLoader = () => (
  <div className="flex min-h-[60vh] items-center justify-center" role="status">
    <div className="h-8 w-8 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent" />
    <span className="sr-only">Loading…</span>
  </div>
);

// Start every page at the top (or at the linked section) instead of keeping
// the previous page's scroll position
function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView();
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

// ------------------ AppContent ------------------
function AppContent() {
  const { isChatOpen, activeChat, closeChat } = useChat();

  return (
    <div className="wave-pattern flex min-h-screen flex-col">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <ScrollToTop />
      <Header />

      <main id="main" className="flex-1">
        <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/login" element={<LoginForm />} />
          <Route path="/signup" element={<SignupForm />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/rides/:id" element={<TripPage />} />
          <Route path="/fare-estimate" element={<FareEstimatePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        </Suspense>
      </main>

      {/* Global chat window, opened from anywhere through ChatContext */}
      <ChatBox
        isOpen={isChatOpen}
        onClose={closeChat}
        rideId={activeChat?.rideId}
        recipient={activeChat?.recipient}
      />

      <ActiveTripBar />

      <Footer />
      <Toaster />
    </div>
  );
}

// ------------------ App Wrapper ------------------
function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <NotificationProvider>
          <ChatProvider>
            <AppContent />
          </ChatProvider>
        </NotificationProvider>
      </SocketProvider>
    </AuthProvider>
  );
}

export default App;
