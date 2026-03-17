import React, { createContext, useContext, useState } from "react";
import { useAuth } from "./AuthContext";

const ChatContext = createContext();

export const useChat = () => useContext(ChatContext);

export const ChatProvider = ({ children }) => {
  const [isChatOpen, setIsChatOpen] = useState(false);
  // activeChat will hold { rideId, recipient }
  const [activeChat, setActiveChat] = useState(null);
  const { user } = useAuth();

  const openChat = (chatDetails) => {
    let rideData = chatDetails.ride; // From SearchPage
    let recipientData = chatDetails.recipient; // From Inbox
    let rideId = chatDetails.rideId; // From Inbox

    if (rideData) {
      // Case 1: Clicked from SearchPage
      // We are the rider, recipient is the driver
      recipientData = rideData.driver;
      rideId = rideData._id;
    }

    // We now have the rideId and the person we're talking to
    setActiveChat({ rideId, recipient: recipientData });
    setIsChatOpen(true);
  };

  const closeChat = () => {
    setIsChatOpen(false);
    setActiveChat(null);
  };

  return (
    <ChatContext.Provider
      value={{ isChatOpen, activeChat, openChat, closeChat }}
    >
      {children}
    </ChatContext.Provider>
  );
};
