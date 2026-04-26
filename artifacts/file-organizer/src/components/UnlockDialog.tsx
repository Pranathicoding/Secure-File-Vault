import { useState } from "react";
import { useUnlockFile, type FileItem } from "@workspace/api-client-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "./ui/dialog";
import { Lock, Loader2 } from "lucide-react";
import { toast } from "sonner";

export function UnlockDialog({ 
  file, 
  open, 
  onOpenChange 
}: { 
  file: FileItem | null, 
  open: boolean, 
  onOpenChange: (o: boolean) => void 
}) {
  const [password, setPassword] = useState("");

  const unlockMutation = useUnlockFile({
    mutation: {
      onSuccess: (data) => {
        toast.success("File unlocked");
        window.open(data.downloadUrl, "_blank");
        setPassword("");
        onOpenChange(false);
      },
      onError: (err) => {
        toast.error(err.data?.error || "Incorrect password");
      }
    }
  });

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !password) return;
    
    unlockMutation.mutate({
      id: file.id,
      data: { password }
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <form onSubmit={handleUnlock}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5 text-primary" />
              Unlock File
            </DialogTitle>
            <DialogDescription>
              "{file?.name}" is secured. Enter the password to download it.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="unlock-password">Password</Label>
              <Input 
                id="unlock-password" 
                type="password" 
                autoFocus
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={!password || unlockMutation.isPending}>
              {unlockMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Unlock & Download
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
