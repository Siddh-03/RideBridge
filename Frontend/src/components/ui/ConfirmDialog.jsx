import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

// Replaces window.confirm with an accessible, on-brand dialog
const ConfirmDialog = ({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Keep it",
  destructive = false,
  loading = false,
  onConfirm,
}) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="w-[calc(100%-2rem)] max-w-md rounded-2xl border-white/10 bg-[#0f1729] text-white">
      <DialogHeader>
        <DialogTitle className="text-left text-lg text-white">{title}</DialogTitle>
        {description && (
          <DialogDescription className="text-left text-sm leading-relaxed text-slate-400">
            {description}
          </DialogDescription>
        )}
      </DialogHeader>
      <DialogFooter className="gap-2 sm:space-x-0">
        <Button type="button" variant="quiet" onClick={() => onOpenChange(false)} disabled={loading}>
          {cancelLabel}
        </Button>
        <Button
          type="button"
          variant={destructive ? "destructive" : "brand"}
          onClick={onConfirm}
          disabled={loading}
        >
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
          {confirmLabel}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);

export default ConfirmDialog;
