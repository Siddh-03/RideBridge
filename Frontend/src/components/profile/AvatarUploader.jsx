import React, { useRef, useState } from "react";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import UserAvatar from "@/components/ui/UserAvatar";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";

const SIZE = 256;

// Crop to a centred square and shrink, so uploads stay small
const resizeImage = (file) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const side = Math.min(image.width, image.height);
      const canvas = document.createElement("canvas");
      canvas.width = SIZE;
      canvas.height = SIZE;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(
        image,
        (image.width - side) / 2,
        (image.height - side) / 2,
        side,
        side,
        0,
        0,
        SIZE,
        SIZE
      );
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("unreadable"));
    };
    image.src = url;
  });

const AvatarUploader = () => {
  const { user, patchUser } = useAuth();
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast({ title: "Please choose an image file", variant: "destructive" });
      return;
    }

    setBusy(true);
    try {
      const image = await resizeImage(file);
      const res = await api.put("/users/avatar", { image });
      patchUser({ avatarVersion: res.data.avatarVersion });
      toast({ title: "Profile photo updated" });
    } catch (error) {
      toast({
        title: "Could not update photo",
        description:
          error.response?.data?.message || "Try a different image (JPEG or PNG works best).",
        variant: "destructive",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async () => {
    setBusy(true);
    try {
      const res = await api.delete("/users/avatar");
      patchUser({ avatarVersion: res.data.avatarVersion });
      toast({ title: "Profile photo removed" });
    } catch (error) {
      toast({ title: "Could not remove photo", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const hasPhoto = user?.avatarVersion > 0;

  return (
    <div className="flex items-center gap-4">
      <UserAvatar user={user} size="xl" />
      <div>
        <div className="flex flex-wrap gap-2">
          <input
            ref={inputRef}
            id="avatar-file"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            onChange={handleFile}
          />
          <Button
            type="button"
            size="sm"
            variant="soft"
            className="h-10"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
          >
            {busy ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Camera className="mr-2 h-4 w-4" aria-hidden="true" />
            )}
            {hasPhoto ? "Change photo" : "Add a photo"}
          </Button>
          {hasPhoto && (
            <Button
              type="button"
              size="sm"
              variant="quiet"
              className="h-10"
              disabled={busy}
              onClick={handleRemove}
            >
              <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
              Remove
            </Button>
          )}
        </div>
        <p className="field-hint">A clear photo of your face helps people recognise you at pickup.</p>
      </div>
    </div>
  );
};

export default AvatarUploader;
