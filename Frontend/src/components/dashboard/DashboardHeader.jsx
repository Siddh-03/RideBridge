import React from "react";
import { motion } from "framer-motion";
import { MapPin } from "lucide-react";

const DashboardHeader = ({ user }) => {
  if (!user || !user.name) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-6"
    >
      <div className="flex items-center gap-4">
        <div className="w-14 h-14 bg-cyan-400/10 border border-cyan-400/20 rounded-2xl flex items-center justify-center">
          <span className="text-cyan-400 font-bold text-xl">
            {user.name.charAt(0).toUpperCase()}
          </span>
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white">
            Hello, {user.name.split(" ")[0]}
          </h1>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="badge badge-cyan capitalize text-xs">
              {user.userType}
            </span>
            {user.mobile && (
              <span className="text-xs text-slate-500">+91 {user.mobile}</span>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default DashboardHeader;
