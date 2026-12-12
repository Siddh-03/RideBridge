import React, { useEffect, useState } from "react";
import { MessageSquare } from "lucide-react";
import api from "@/lib/api";
import { useSocket } from "@/contexts/SocketContext";
import { useChat } from "@/contexts/ChatContext";
import { useAuth } from "@/contexts/AuthContext";
import EmptyState from "@/components/ui/EmptyState";
import { ListSkeleton } from "@/components/ui/Skeleton";
import UserAvatar from "@/components/ui/UserAvatar";

// "10:42 AM" for today, "Yesterday", otherwise "12 Mar"
const formatWhen = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const diffDays = Math.floor((startOfToday - new Date(date).setHours(0, 0, 0, 0)) / 86400000);
  if (diffDays <= 0) return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (diffDays === 1) return "Yesterday";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

const Inbox = () => {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const { openChat } = useChat();
  const { socket } = useSocket();
  const { user } = useAuth();

  const fetchConversations = async (showSpinner = true) => {
    try {
      if (showSpinner) setLoading(true);
      setError(false);
      const res = await api.get("/chat/conversations");
      setConversations(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConversations();
  }, []);

  useEffect(() => {
    if (!socket) return;
    const handleReceiveMessage = (newMessage) => {
      setConversations((prevConvos) => {
        const known = prevConvos.some((convo) => convo._id === newMessage.conversationId);
        if (!known) {
          // A brand new conversation: reload the list to pick it up
          fetchConversations(false);
          return prevConvos;
        }
        return prevConvos
          .map((convo) =>
            convo._id === newMessage.conversationId
              ? { ...convo, lastMessage: newMessage, updatedAt: newMessage.createdAt }
              : convo
          )
          .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
      });
    };
    socket.on("receiveMessage", handleReceiveMessage);
    return () => socket.off("receiveMessage", handleReceiveMessage);
  }, [socket]);

  if (loading) return <ListSkeleton rows={2} />;

  if (error) {
    return (
      <EmptyState
        tone="error"
        icon={MessageSquare}
        title="We couldn't load your messages"
        description="Check your connection and open the inbox again."
      />
    );
  }

  if (conversations.length === 0) {
    return (
      <EmptyState
        title="No messages yet"
        description="Once a booking is confirmed, you and the other person can chat here to agree on a pickup point."
      />
    );
  }

  return (
    <ul className="rows border-y border-line">
      {conversations.map((convo) => {
        const last = convo.lastMessage;
        const sentByMe = last && String(last.sender) === String(user?._id);
        return (
          <li key={convo._id}>
            <button
              type="button"
              onClick={() => openChat({ rideId: convo.rideId, recipient: convo.recipient })}
              className="flex w-full items-center gap-3 py-3.5 text-left hover:bg-surface"
            >
              <UserAvatar user={convo.recipient} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="truncate text-[15px] font-semibold text-ink">
                    {convo.recipient?.name || "Unknown"}
                    {convo.ride?.from && (
                      <span className="font-normal text-soft">
                        {" "}
                        · {convo.ride.from.split(",")[0]} to {convo.ride.to?.split(",")[0]}
                      </span>
                    )}
                  </h3>
                  <span className="tnum flex-shrink-0 text-[13px] text-soft">{formatWhen(convo.updatedAt)}</span>
                </div>
                <p className="mt-0.5 truncate text-[15px] text-soft">
                  {last ? `${sentByMe ? "You: " : ""}${last.body}` : "No messages yet"}
                </p>
              </div>
            </button>
          </li>
        );
      })}
    </ul>
  );
};

export default Inbox;
