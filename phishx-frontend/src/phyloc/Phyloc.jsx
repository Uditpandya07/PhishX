"use client";
import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { SessionProvider, useSession } from "./lib/session";
import { useSlow } from "./lib/hooks";
import Shell from "./components/Shell";
import PublicShell from "./components/PublicShell";
import Toasts from "./components/Toasts";
import PhylocLogo from "./components/PhylocLogo";
import { Button } from "./components/ui";
import SignIn from "./pages/SignIn";
import Overview from "./pages/Overview";
import Lookup from "./pages/Lookup";
import History from "./pages/History";

const Bulk = lazy(() => import("./pages/Bulk"));
const BulkJob = lazy(() => import("./pages/BulkJob"));
const Export = lazy(() => import("./pages/Export"));
const Settings = lazy(() => import("./pages/Settings"));
const Pricing = lazy(() => import("./pages/Pricing"));
const Legal = lazy(() => import("./pages/Legal"));
const NotFound = lazy(() => import("./pages/NotFound"));

/** The Phyloc product. It has its own router, so every page lives under /phyloc. */
export default function Phyloc() {
  return (
    <BrowserRouter basename="/phyloc">
      <SessionProvider>
        <Pages />
      </SessionProvider>
    </BrowserRouter>
  );
}

function Pages() {
  const { status } = useSession();
  return (
    <>
      <Suspense fallback={null}>
        <Routes>
          {status === "signed-out" ? (
            <>
              <Route element={<PublicShell />}>
                <Route path="/lookups/new" element={<Lookup />} />
                <Route path="/pricing" element={<Pricing />} />
                <Route path="/legal" element={<Legal />} />
              </Route>
              <Route path="*" element={<SignIn />} />
            </>
          ) : status === "ready" ? (
            <Route element={<Shell />}>
              <Route path="/" element={<Overview />} />
              <Route path="/lookups/:id" element={<Lookup />} />
              <Route path="/history" element={<History />} />
              <Route path="/bulk" element={<Bulk />} />
              <Route path="/bulk/:id" element={<BulkJob />} />
              <Route path="/export" element={<Export />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/pricing" element={<Pricing />} />
              <Route path="/legal" element={<Legal />} />
              <Route path="/lookups" element={<Navigate to="/history" replace />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          ) : (
            <Route path="*" element={<Waiting />} />
          )}
        </Routes>
      </Suspense>
      <Toasts />
    </>
  );
}

function Waiting() {
  const { status, load, signOut } = useSession();
  const slow = useSlow();
  return (
    <div className="splash on-ground">
      <PhylocLogo size={96} showText={false} motion="loop" />
      {status === "unreachable" ? (
        <>
          <h1>Phyloc&apos;s server is not answering</h1>
          <p>You are still signed in. Check your connection, then try again.</p>
          <div className="actions">
            <Button onClick={load}>Try again</Button>
            <Button variant="quiet" onClick={signOut}>
              Sign out
            </Button>
          </div>
        </>
      ) : (
        <p role="status">{slow ? "The server was asleep and is waking up. This can take a minute." : "Opening your workspace"}</p>
      )}
    </div>
  );
}
