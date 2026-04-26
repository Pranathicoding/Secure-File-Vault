import { useState, useRef } from "react";
import { useUploadFile, getListFilesQueryKey, getGetDashboardQueryKey, getListCategoriesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Switch } from "./ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "./ui/dialog";
import { UploadCloud, Lock, Loader2 } from "lucide-react";
import { toast } from "sonner";

export function UploadDialog({ open, onOpenChange }: { open: boolean, onOpenChange: (o: boolean) => void }) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [locked, setLocked] = useState(false);
  const [password, setPassword] = useState("");

  const uploadMutation = useUploadFile({
    mutation: {
      onSuccess: () => {
        toast.success("File uploaded successfully");
        queryClient.invalidateQueries({ queryKey: getListFilesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListCategoriesQueryKey() });
        setFile(null);
        setLocked(false);
        setPassword("");
        onOpenChange(false);
      },
      onError: (err) => {
        toast.error(err.data?.error || "Failed to upload file");
      }
    }
  });

  const handleUpload = () => {
    if (!file) return;
    if (locked && !password) {
      toast.error("Password is required to lock the file");
      return;
    }
    
    uploadMutation.mutate({
      data: {
        file,
        lock: locked ? "true" : "false",
        password: locked ? password : undefined
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Upload File</DialogTitle>
          <DialogDescription>
            Add a new file to your vault. It will be automatically categorized.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div 
            className="border-2 border-dashed border-muted rounded-xl p-8 flex flex-col items-center justify-center gap-4 cursor-pointer hover:bg-muted/30 transition-colors"
            onClick={() => fileInputRef.current?.click()}
          >
            <div className="bg-primary/10 p-4 rounded-full text-primary">
              <UploadCloud className="h-8 w-8" />
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-foreground">
                {file ? file.name : "Click to select a file"}
              </p>
              {file && (
                <p className="text-xs text-muted-foreground mt-1">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </p>
              )}
            </div>
            <input 
              type="file" 
              className="hidden" 
              ref={fileInputRef}
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </div>

          <div className="flex flex-col gap-4 bg-muted/30 p-4 rounded-lg border border-border">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-primary" />
                  Lock with password
                </Label>
                <p className="text-xs text-muted-foreground">Require a password to download</p>
              </div>
              <Switch checked={locked} onCheckedChange={setLocked} />
            </div>

            {locked && (
              <div className="space-y-2 animate-in slide-in-from-top-2">
                <Label htmlFor="password">Password</Label>
                <Input 
                  id="password" 
                  type="password" 
                  placeholder="Enter a strong password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleUpload} disabled={!file || uploadMutation.isPending}>
            {uploadMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Upload to Vault
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
