import { useEffect } from "react";
import { useLocation } from "wouter";
import { useGetSession, getGetSessionQueryKey } from "@workspace/api-client-react";
import { Loader2 } from "lucide-react";

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const [_, setLocation] = useLocation();
  const { data: session, isLoading, error } = useGetSession({
    query: {
      retry: false,
      queryKey: getGetSessionQueryKey(),
    }
  });

  useEffect(() => {
    if (!isLoading && (error || session?.authenticated === false)) {
      setLocation("/login");
    }
  }, [isLoading, error, session, setLocation]);

  if (isLoading) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4 text-muted-foreground animate-pulse">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p>Unlocking your vault...</p>
        </div>
      </div>
    );
  }

  if (error || session?.authenticated === false) {
    return null;
  }

  return <>{children}</>;
}
