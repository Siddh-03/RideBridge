// src/App.jsx
import React, { useEffect } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import HomePage from "@/pages/HomePage";
import SearchPage from "@/pages/SearchPage";
import Dashboard from "@/pages/Dashboard";
import ContactPage from "@/pages/ContactPage";
import AboutPage from "@/pages/AboutPage";
import LoginForm from "@/components/auth/LoginForm";
import SignupForm from "@/components/auth/SignupForm";
import ChatBox from "@/components/chat/ChatBox";
import AdminDashboard from "@/pages/AdminDashboard";
import { SocketProvider } from "./contexts/SocketContext";
import { ChatProvider, useChat } from "./contexts/ChatContext";

// Start every page at the top instead of keeping the previous scroll position
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

// ------------------ AppContent ------------------
function AppContent() {
  // ✅ Priority to first file: using ChatContext state
  const { isChatOpen, activeChat, closeChat } = useChat();
  const { user } = useAuth();

  return (
    <div className="min-h-screen flex flex-col wave-pattern">
      <ScrollToTop />
      <Header />

      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/about" element={<AboutPage />} />

          {/* Optional direct auth routes */}
          <Route path="/login" element={<LoginForm />} />
          <Route path="/signup" element={<SignupForm />} />
          <Route path="/admin" element={<AdminDashboard />} />

          {/* Fallback route */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {/* ✅ Global ChatBox controlled via ChatContext */}
      <ChatBox
        isOpen={isChatOpen}
        onClose={closeChat}
        rideId={activeChat?.rideId}
        recipient={activeChat?.recipient}
        currentUser={user}
      />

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
        <ChatProvider>
          <AppContent />
        </ChatProvider>
      </SocketProvider>
    </AuthProvider>
  );
}

export default App;
