import { useState } from "react";
import { useLocation } from "wouter";
import { useLogin, getGetSessionQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Shield, Lock, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function Login() {
  const [_, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const loginMutation = useLogin({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetSessionQueryKey() });
        setLocation("/");
        toast.success("Welcome to your Vault");
      },
      onError: (err) => {
        toast.error(err.data?.error || "Login failed");
      }
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loginMutation.mutate({ data: { email, password } });
  };

  return (
    <div className="min-h-[100dvh] w-full flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="text-center space-y-2">
          <div className="inline-flex bg-primary/10 p-3 rounded-2xl text-primary mb-4 ring-1 ring-primary/20">
            <Shield className="h-10 w-10" />
          </div>
          <h1 className="text-3xl font-serif text-primary">FileVault</h1>
          <p className="text-muted-foreground">Secure, automated organization.</p>
        </div>

        <div className="bg-card border border-card-border rounded-2xl shadow-xl shadow-primary/5 p-6 md:p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input 
                id="email" 
                type="email" 
                placeholder="admin@example.com" 
                required 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-background"
              />
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input 
                  id="password" 
                  type="password" 
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-9 bg-background"
                />
              </div>
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={loginMutation.isPending}>
              {loginMutation.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : "Unlock Vault"}
            </Button>
          </form>
        </div>

        <p className="text-center text-xs text-muted-foreground max-w-xs mx-auto">
          Default credentials are admin@example.com / admin. Change these via APP_USERNAME and APP_PASSWORD.
        </p>
      </div>
    </div>
  );
}
