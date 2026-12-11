import React, { useState, useRef, useEffect } from "react";
import { X, Send, Loader2, WifiOff } from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { useSocket } from "@/contexts/SocketContext";
import api from "@/lib/api";
import { toast } from "@/components/ui/use-toast";
import UserAvatar from "@/components/ui/UserAvatar";

const MAX_LENGTH = 2000;

const dayLabel = (value) => {
  const date = new Date(value);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
};

const ChatBox = ({ isOpen, onClose, rideId, recipient }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [conversationId, setConversationId] = useState(null);
  const [connected, setConnected] = useState(false);

  const { socket } = useSocket();
  const { user } = useAuth();
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const recipientId = recipient?._id;

  useEffect(() => {
    if (!isOpen || !rideId) return;

    // Start clean so messages from a previously opened chat never leak in
    setMessages([]);
    setConversationId(null);
    setInput("");

    let cancelled = false;
    const fetchMessages = async () => {
      setIsLoading(true);
      try {
        const res = await api.get(`/chat/ride/${rideId}`, {
          params: recipientId ? { with: recipientId } : undefined,
        });
        if (cancelled) return;
        const list = Array.isArray(res.data) ? res.data : [];
        setMessages(list);
        if (list.length > 0) setConversationId(list[0].conversationId);
      } catch (error) {
        if (!cancelled) toast({ title: "Could not load messages", variant: "destructive" });
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    fetchMessages();
    inputRef.current?.focus();
    return () => {
      cancelled = true;
    };
  }, [isOpen, rideId, recipientId]);

  // Track the live connection so we can tell the user when sending won't work
  useEffect(() => {
    if (!socket) {
      setConnected(false);
      return;
    }
    setConnected(socket.connected);
    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
    };
  }, [socket]);

  useEffect(() => {
    if (!socket) return;

    const handleReceiveMessage = (newMessage) => {
      // Until the first message arrives we do not know the conversation id,
      // so match on the two people talking instead.
      const people = [String(newMessage.sender), String(newMessage.receiver)];
      const isThisChat = conversationId
        ? newMessage.conversationId === conversationId
        : people.includes(String(recipientId)) && people.includes(String(user?._id));
      if (!isThisChat) return;

      if (!conversationId) setConversationId(newMessage.conversationId);
      setMessages((prev) =>
        prev.some((m) => m._id === newMessage._id) ? prev : [...prev, newMessage]
      );
    };

    const handleChatError = (error) => {
      toast({ title: error.message, variant: "destructive" });
    };

    socket.on("receiveMessage", handleReceiveMessage);
    socket.on("chatError", handleChatError);

    return () => {
      socket.off("receiveMessage", handleReceiveMessage);
      socket.off("chatError", handleChatError);
    };
  }, [socket, conversationId, recipientId, user?._id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isLoading]);

  // Escape closes the chat
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const canSend = Boolean(input.trim()) && connected && Boolean(recipientId) && Boolean(rideId);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!canSend) return;

    socket.emit("sendMessage", {
      rideId,
      receiverId: recipientId,
      body: input.trim(),
    });
    setInput("");
    inputRef.current?.focus();
  };

  if (!isOpen) return null;

  let lastDay = null;

  return (
    <motion.section
      role="dialog"
      aria-label={`Chat with ${recipient?.name || "rider"}`}
      className="fixed inset-x-0 bottom-0 z-50 flex h-[min(34rem,85vh)] flex-col overflow-hidden rounded-t-2xl border border-white/10 bg-[#0c111d] shadow-2xl shadow-black/50 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:h-[30rem] sm:w-[380px] sm:rounded-2xl"
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
    >
      {/* Header */}
      <header className="flex items-center justify-between border-b border-white/10 bg-[#101827] px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <UserAvatar name={recipient?.name} size="sm" />
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-white">{recipient?.name || "Chat"}</h3>
            <p className="flex items-center gap-1.5 text-xs text-slate-400">
              <span
                className={`h-1.5 w-1.5 rounded-full ${connected ? "bg-emerald-400" : "bg-slate-500"}`}
                aria-hidden="true"
              />
              {connected ? "Ride conversation" : "Connecting…"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close chat"
          className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-white/5 hover:text-white"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>

      {/* Messages */}
      <div className="flex-1 space-y-2 overflow-y-auto p-4" aria-live="polite">
        {isLoading ? (
          <div className="flex h-full items-center justify-center" role="status">
            <Loader2 className="h-5 w-5 animate-spin text-cyan-400" aria-hidden="true" />
            <span className="sr-only">Loading messages…</span>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <p className="text-sm font-medium text-white">Say hello 👋</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Agree on the pickup point and time. For your safety, keep payment and plans inside this chat.
            </p>
          </div>
        ) : (
          messages.map((m, idx) => {
            const mine = String(m.sender) === String(user?._id);
            const day = dayLabel(m.createdAt);
            const showDay = day !== lastDay;
            lastDay = day;
            return (
              <React.Fragment key={m._id || idx}>
                {showDay && (
                  <p className="py-1 text-center text-[11px] font-medium uppercase tracking-wide text-slate-400">
                    {day}
                  </p>
                )}
                <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[80%] rounded-2xl px-3.5 py-2 ${
                      mine
                        ? "rounded-br-md bg-cyan-400 text-slate-950"
                        : "rounded-bl-md border border-white/10 bg-white/[0.06] text-slate-100"
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words text-sm">{m.body}</p>
                    <p className={`mt-0.5 text-right text-[10px] ${mine ? "text-slate-800" : "text-slate-400"}`}>
                      {new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                </div>
              </React.Fragment>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {!connected && !isLoading && (
        <p className="flex items-center justify-center gap-2 border-t border-white/10 bg-amber-400/10 px-3 py-1.5 text-xs text-amber-200">
          <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
          Reconnecting — messages can't be sent right now.
        </p>
      )}

      {/* Composer */}
      <form
        onSubmit={handleSendMessage}
        className="flex items-center gap-2 border-t border-white/10 bg-[#101827] p-3"
      >
        <label htmlFor="chat-message" className="sr-only">
          Message
        </label>
        <input
          id="chat-message"
          ref={inputRef}
          className="input-field !min-h-[2.75rem] flex-1 !rounded-full !py-2"
          placeholder="Type a message…"
          value={input}
          maxLength={MAX_LENGTH}
          autoComplete="off"
          onChange={(e) => setInput(e.target.value)}
        />
        <button
          type="submit"
          disabled={!canSend}
          aria-label="Send message"
          className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-cyan-400 text-slate-950 transition-colors hover:bg-cyan-300 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-slate-500"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>
    </motion.section>
  );
};

export default ChatBox;
