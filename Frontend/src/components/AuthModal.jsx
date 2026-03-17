
import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from '@/components/ui/button';
import { useToast } from "@/components/ui/use-toast";

const AuthModal = ({ isOpen, onOpenChange }) => {
    const { toast } = useToast();

    const handleFeatureClick = () => {
        toast({
            title: "🚧 Feature in Progress",
            description: "This feature isn't implemented yet—but don't worry! You can request it in your next prompt! 🚀",
        });
    };

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="bg-slate-900 border-cyan-400/50 text-white">
                <DialogHeader>
                    <DialogTitle className="text-cyan-400 text-2xl text-center">Welcome to RideBridge</DialogTitle>
                    <DialogDescription className="text-slate-400 text-center">
                        Sign in or create an account to start sharing rides.
                    </DialogDescription>
                </DialogHeader>
                <div className="py-4">
                    <p className="text-center text-slate-300">
                        Authentication is currently under construction.
                    </p>
                </div>
                 <Button onClick={handleFeatureClick} className="w-full bg-cyan-400 text-black hover:bg-cyan-300">
                    Proceed (Coming Soon)
                </Button>
            </DialogContent>
        </Dialog>
    );
};

export default AuthModal;
  