import React, { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import api from "@/lib/api";

const sizes = {
  xs: "w-6 h-6 text-[11px]",
  sm: "w-8 h-8 text-sm",
  md: "w-10 h-10 text-sm",
  lg: "w-14 h-14 text-xl",
  xl: "w-20 h-20 text-3xl",
};

export const avatarUrl = (user) =>
  user?._id && user.avatarVersion > 0
    ? `${api.defaults.baseURL}/users/${user._id}/avatar?v=${user.avatarVersion}`
    : null;

// A person's photo when they have uploaded one, otherwise their initial.
// Pass `user` ({ _id, name, avatarVersion }) or just a `name`.
const UserAvatar = ({ user, name, size = "md", className }) => {
  const displayName = user?.name || name;
  const src = avatarUrl(user);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex flex-shrink-0 items-center justify-center overflow-hidden rounded-full border border-cyan-400/30 bg-cyan-400/15 font-semibold text-cyan-300",
        sizes[size] || sizes.md,
        className
      )}
    >
      {src && !failed ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        displayName?.trim()?.charAt(0)?.toUpperCase() || "?"
      )}
    </span>
  );
};

export default UserAvatar;
