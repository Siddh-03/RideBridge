import React, { createContext, useContext, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { useAuth } from "./AuthContext"; // Your existing AuthContext

const SocketContext = createContext();

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const { user } = useAuth(); // Get the logged-in user

  useEffect(() => {
    if (user) {
      // User is logged in, create the socket connection
      const socketUrl = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";
      const newSocket = io(socketUrl, {
        auth: {
          token: localStorage.getItem("token"),
        },
      });

      setSocket(newSocket);

      // Clean up on logout or component unmount
      return () => {
        newSocket.disconnect();
      };
    } else {
      // User is not logged in, disconnect any existing socket
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
    }
  }, [user]); // Re-run this effect when the user state changes

  return (
    <SocketContext.Provider value={{ socket }}>
      {children}
    </SocketContext.Provider>
  );
};
