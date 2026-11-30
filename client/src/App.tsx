import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch, useLocation } from "wouter";
import { useEffect, useLayoutEffect } from "react";
import { retainVisitorQuoteForPath } from "./lib/visitor-quote-context";
import { retainVisitorFlowHandoffForPath } from "./lib/visitor-flow-context";
import { installExternalLinkGuard } from "./lib/external-link-guard";
import { installHeaderRenewRedirect } from "./lib/header-renew";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import InnerPage from "./pages/InnerPage";

function Router() {
  const [path, navigate] = useLocation();
  useEffect(() => installExternalLinkGuard(navigate), [navigate]);
  useEffect(() => installHeaderRenewRedirect(navigate), [navigate]);
  useLayoutEffect(() => {
    retainVisitorQuoteForPath(path);
    retainVisitorFlowHandoffForPath(path);
  }, [path]);
  return (
    <Switch>
      <Route path={"/"}>
        <Home />
      </Route>
      <Route path={"/en"}>
        <Home />
      </Route>
      <Route path={"/ar"}>
        <Home />
      </Route>
      <Route path={/^\/(?:ar|en)\/.+/} component={InnerPage} />
      <Route path={"/404"} component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

// NOTE: About Theme
// - First choose a default theme according to your design style (dark or light bg), than change color palette in index.css
//   to keep consistent foreground/background color across components
// - If you want to make theme switchable, pass `switchable` ThemeProvider and use `useTheme` hook

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider
        defaultTheme="light"
        // switchable
      >
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
