import React, { useState, useRef, useEffect } from "react";
import { X, Send, Loader2, WifiOff } from "lucide-react";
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
    <section
      role="dialog"
      aria-label={`Chat with ${recipient?.name || "rider"}`}
      className="fixed inset-x-0 bottom-0 z-50 flex h-[min(34rem,85vh)] flex-col overflow-hidden rounded-t-lg border border-[#c3cbc6] bg-white shadow-float sm:inset-x-auto sm:bottom-6 sm:right-6 sm:h-[30rem] sm:w-[380px] sm:rounded-lg"
    >
      {/* Header */}
      <header className="flex items-center justify-between border-b border-line px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-3">
          <UserAvatar user={recipient} size="sm" />
          <div className="min-w-0">
            <h3 className="truncate text-[15px] font-bold text-ink">{recipient?.name || "Chat"}</h3>
            <p className="text-[13px] text-soft">{connected ? "Ride conversation" : "Connecting…"}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close chat"
          className="-mr-2 flex h-10 w-10 items-center justify-center rounded-md text-soft hover:bg-surface hover:text-ink"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>

      {/* Messages */}
      <div className="flex-1 space-y-2 overflow-y-auto bg-surface p-4" aria-live="polite">
        {isLoading ? (
          <div className="flex h-full items-center justify-center" role="status">
            <Loader2 className="h-5 w-5 animate-spin text-brand" aria-hidden="true" />
            <span className="sr-only">Loading messages…</span>
          </div>
        ) : messages.length === 0 ? (
          <div className="px-1 pt-2">
            <p className="text-[15px] font-semibold text-ink">No messages yet</p>
            <p className="mt-1 text-sm leading-relaxed text-soft">
              Agree on the pickup point and time here. For your safety, keep plans and payment details
              inside this chat.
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
                  <p className="py-1 text-center text-[13px] text-soft">{day}</p>
                )}
                <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[80%] rounded-lg px-3 py-2 ${
                      mine ? "bg-brand text-white" : "border border-line bg-white text-ink"
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words text-[15px] leading-snug">{m.body}</p>
                    <p className={`tnum mt-0.5 text-right text-[11px] ${mine ? "text-white/80" : "text-soft"}`}>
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
        <p className="flex items-center gap-2 border-t border-warn-line bg-warn-tint px-4 py-1.5 text-[13px] font-medium text-warn">
          <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
          Reconnecting. Messages can't be sent right now.
        </p>
      )}

      {/* Composer */}
      <form
        onSubmit={handleSendMessage}
        className="flex items-center gap-2 border-t border-line bg-white p-3"
      >
        <label htmlFor="chat-message" className="sr-only">
          Message
        </label>
        <input
          id="chat-message"
          ref={inputRef}
          className="input-field flex-1"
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
          className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-md bg-brand text-white hover:bg-brand-hover disabled:cursor-not-allowed disabled:bg-surface disabled:text-faint"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>
    </section>
  );
};

export default ChatBox;
