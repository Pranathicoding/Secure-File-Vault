import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Shell } from "@/components/Shell";

import Login from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import Files from "@/pages/files";
import Categories from "@/pages/categories";

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Switch>
            <Route path="/login" component={Login} />
            <Route path="/">
              <ProtectedRoute>
                <Shell>
                  <Dashboard />
                </Shell>
              </ProtectedRoute>
            </Route>
            <Route path="/files">
              <ProtectedRoute>
                <Shell>
                  <Files />
                </Shell>
              </ProtectedRoute>
            </Route>
            <Route path="/categories">
              <ProtectedRoute>
                <Shell>
                  <Categories />
                </Shell>
              </ProtectedRoute>
            </Route>
            <Route component={NotFound} />
          </Switch>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
