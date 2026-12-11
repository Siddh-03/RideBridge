import React, { useState, useRef, useEffect } from "react";
import { X, Send, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { useSocket } from "@/contexts/SocketContext";
import api from "@/lib/api";
import { toast } from "@/components/ui/use-toast";

const ChatBox = ({ isOpen, onClose, rideId, recipient, currentUser }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [conversationId, setConversationId] = useState(null);

  const { socket } = useSocket();
  const messagesEndRef = useRef(null);
  const { user } = useAuth();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (!isOpen || !rideId) return;

    // Start clean so messages from a previously opened chat never leak in
    setMessages([]);
    setConversationId(null);

    const fetchMessages = async () => {
      setIsLoading(true);
      try {
        const res = await api.get(`/chat/ride/${rideId}`, {
          params: recipient?._id ? { with: recipient._id } : undefined,
        });
        setMessages(res.data);
        if (res.data.length > 0) {
          setConversationId(res.data[0].conversationId);
        }
      } catch (error) {
        toast({ title: "Error fetching messages", variant: "destructive" });
      } finally {
        setIsLoading(false);
      }
    };
    fetchMessages();
  }, [isOpen, rideId, recipient?._id]);

  useEffect(() => {
    if (!socket) return;

    const handleReceiveMessage = (newMessage) => {
      // Until the first message arrives we do not know the conversation id,
      // so match on the two people talking instead.
      const people = [String(newMessage.sender), String(newMessage.receiver)];
      const isThisChat = conversationId
        ? newMessage.conversationId === conversationId
        : people.includes(String(recipient?._id)) &&
          people.includes(String(user?._id));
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
  }, [socket, conversationId, recipient?._id, user?._id]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!input.trim() || !socket || !recipient || !rideId) return;

    socket.emit("sendMessage", {
      rideId: rideId,
      receiverId: recipient._id,
      body: input.trim(),
    });

    setInput("");
  };

  if (!isOpen) return null;

  return (
    <motion.div
      className="fixed bottom-6 right-6 z-50 w-[360px] max-w-[calc(100vw-2rem)] rounded-2xl overflow-hidden border border-white/8 shadow-2xl shadow-black/40"
      style={{ background: "rgba(10, 14, 23, 0.95)", backdropFilter: "blur(20px)" }}
      initial={{ opacity: 0, y: 40, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 40, scale: 0.95 }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-cyan-400/10 border border-cyan-400/20 rounded-full flex items-center justify-center">
            <span className="text-cyan-400 font-semibold text-sm">
              {recipient?.name?.charAt(0)?.toUpperCase() || "?"}
            </span>
          </div>
          <div>
            <h3 className="font-semibold text-sm text-white">
              {recipient?.name || "Chat"}
            </h3>
            <span className="text-[10px] text-slate-500">Ride conversation</span>
          </div>
        </div>
        <button
          onClick={onClose}
          className="text-slate-500 hover:text-red-400 p-1 rounded-lg hover:bg-white/5 transition-all"
        >
          <X size={18} />
        </button>
      </div>

      {/* Messages */}
      <div className="overflow-y-auto p-4 space-y-2.5 h-64">
        {isLoading ? (
          <div className="flex justify-center items-center h-full">
            <Loader2 className="w-5 h-5 text-cyan-400 animate-spin" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex justify-center items-center h-full">
            <p className="text-xs text-slate-500">
              Send a message to start the conversation
            </p>
          </div>
        ) : (
          messages.map((m, idx) => (
            <div
              key={m._id || idx}
              className={`flex ${
                m.sender === user?._id ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`px-3 py-2 rounded-xl max-w-[75%] ${
                  m.sender === user?._id
                    ? "bg-cyan-400/15 border border-cyan-400/10 text-white"
                    : "bg-white/5 border border-white/5 text-slate-200"
                }`}
              >
                <span className="text-sm">{m.body}</span>
                <span className="text-[10px] text-slate-500 block text-right mt-0.5">
                  {new Date(m.createdAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={handleSendMessage}
        className="flex items-center px-3 py-2.5 bg-white/[0.02] border-t border-white/5"
      >
        <input
          className="flex-1 bg-transparent outline-none text-sm text-white placeholder-slate-500 px-2"
          placeholder="Type a message..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button
          type="submit"
          className="p-2 text-cyan-400 hover:bg-cyan-400/10 rounded-lg transition-colors"
        >
          <Send size={16} />
        </button>
      </form>
    </motion.div>
  );
};

export default ChatBox;
