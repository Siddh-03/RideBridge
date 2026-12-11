import React from "react";
import { motion } from "framer-motion";
import { Plus, Search, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import UserAvatar from "@/components/ui/UserAvatar";
import VerifiedBadge from "@/components/ui/VerifiedBadge";

const DashboardHeader = ({ user, onPrimaryAction }) => {
  if (!user || !user.name) return null;

  const isDriver = user.userType === "driver";
  const hasVerifiedId = user.aadharVerified || user.licenseVerified;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex min-w-0 items-center gap-4">
        <UserAvatar name={user.name} size="lg" className="rounded-2xl" />
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold text-white md:text-3xl">
            Hello, {user.name.split(" ")[0]}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <span className="badge badge-cyan capitalize">{user.userType}</span>
            {user.aadharVerified && <VerifiedBadge label="Aadhaar verified" />}
            {user.licenseVerified && <VerifiedBadge label="Licence verified" />}
            {!hasVerifiedId && user.userType !== "admin" && (
              <span className="badge badge-amber" title="Add your ID details in the Profile tab">
                <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                ID not verified
              </span>
            )}
            {user.mobile && <span className="text-xs text-slate-400">+91 {user.mobile}</span>}
          </div>
        </div>
      </div>

      {user.userType !== "admin" && (
        <Button variant="brand" className="h-11 flex-shrink-0 px-5" onClick={onPrimaryAction}>
          {isDriver ? (
            <>
              <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
              Post a ride
            </>
          ) : (
            <>
              <Search className="mr-2 h-4 w-4" aria-hidden="true" />
              Find a ride
            </>
          )}
        </Button>
      )}
    </motion.div>
  );
};

export default DashboardHeader;
