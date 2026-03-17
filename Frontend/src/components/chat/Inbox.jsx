import React, { useEffect, useState } from "react";
import { Loader2, MessageSquare } from "lucide-react";
import api from "@/lib/api";
import { useSocket } from "@/contexts/SocketContext";
import { useChat } from "@/contexts/ChatContext";

const Inbox = () => {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const { openChat } = useChat();
  const { socket } = useSocket();

  useEffect(() => {
    const fetchConversations = async () => {
      try {
        setLoading(true);
        const res = await api.get("/chat/conversations");
        setConversations(res.data);
      } catch (error) {
        console.error("Failed to fetch conversations", error);
      } finally {
        setLoading(false);
      }
    };
    fetchConversations();
  }, []);

  useEffect(() => {
    if (!socket) return;
    const handleReceiveMessage = (newMessage) => {
      setConversations((prevConvos) =>
        prevConvos
          .map((convo) =>
            convo._id === newMessage.conversationId
              ? { ...convo, lastMessage: newMessage, updatedAt: newMessage.createdAt }
              : convo
          )
          .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
      );
    };
    socket.on("receiveMessage", handleReceiveMessage);
    return () => socket.off("receiveMessage", handleReceiveMessage);
  }, [socket]);

  const handleOpenChat = (convo) => {
    openChat({
      rideId: convo.rideId,
      recipient: convo.recipient,
    });
  };

  if (loading) {
    return (
      <div className="glass-card p-16 flex justify-center">
        <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {conversations.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <MessageSquare className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <h3 className="text-lg font-semibold text-white mb-1">No messages yet</h3>
          <p className="text-sm text-slate-400">
            Your conversations will appear here when you connect with riders or drivers.
          </p>
        </div>
      ) : (
        conversations.map((convo) => (
          <div
            key={convo._id}
            onClick={() => handleOpenChat(convo)}
            className="glass-card p-4 cursor-pointer hover:border-cyan-400/15 flex items-center gap-3"
          >
            <div className="w-10 h-10 bg-cyan-400/10 border border-cyan-400/20 rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-cyan-400 font-semibold text-sm">
                {convo.recipient?.name?.charAt(0)?.toUpperCase() || "?"}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex justify-between items-baseline">
                <h3 className="text-sm font-semibold text-white truncate">
                  {convo.recipient?.name || "Unknown"}
                </h3>
                <span className="text-[10px] text-slate-500 flex-shrink-0 ml-2">
                  {new Date(convo.updatedAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
              <p className="text-xs text-slate-400 truncate mt-0.5">
                {convo.lastMessage ? convo.lastMessage.body : "No messages yet"}
              </p>
            </div>
          </div>
        ))
      )}
    </div>
  );
};

export default Inbox;
