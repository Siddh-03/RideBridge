import React from "react";
import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import UserAvatar from "@/components/ui/UserAvatar";
import VerifiedBadge from "@/components/ui/VerifiedBadge";

const DashboardHeader = ({ user, onPrimaryAction }) => {
  if (!user || !user.name) return null;

  const isDriver = user.userType === "driver";
  const hasVerifiedId = user.aadharVerified || user.licenseVerified;

  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3.5">
        <UserAvatar user={user} size="lg" />
        <div className="min-w-0">
          <h1 className="page-title truncate">Hello, {user.name.split(" ")[0]}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-soft">
            <span className="capitalize">{user.userType}</span>
            {user.mobile && <span className="tnum">+91 {user.mobile}</span>}
            {user.aadharVerified && <VerifiedBadge label="Aadhaar verified" />}
            {user.licenseVerified && <VerifiedBadge label="Licence verified" />}
            {!hasVerifiedId && user.userType !== "admin" && (
              <span className="badge badge-amber" title="Add your ID details in the Profile tab">
                ID not verified
              </span>
            )}
          </div>
        </div>
      </div>

      {user.userType !== "admin" && (
        <Button variant="brand" className="flex-shrink-0 px-5" onClick={onPrimaryAction}>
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
    </div>
  );
};

export default DashboardHeader;
