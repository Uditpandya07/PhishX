import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { request, streamLookup, tokenStore } from "./api";
import { verdictByName } from "./verdict";

const SessionContext = createContext(null);
export const useSession = () => useContext(SessionContext);

const POLL_MS = 1500;
// Google sign-in leaves only a cookie that scripts cannot read, so remember that there is one.
const SIGNED_IN = "phyloc_signed_in";
const CHECKS_USED = "freeEmailScansUsed";
const FREE_CHECKS = 1;

const wasSignedIn = () => Boolean(tokenStore.get() || localStorage.getItem(SIGNED_IN));
const readChecksUsed = () => Number(localStorage.getItem(CHECKS_USED)) || 0;

export function SessionProvider({ children }) {
  const [status, setStatus] = useState(() => (wasSignedIn() ? "loading" : "signed-out"));
  const [user, setUser] = useState(null);
  const [dashboard, setDashboard] = useState(null);
  const [scan, setScan] = useState(null);
  const [checksUsed, setChecksUsed] = useState(readChecksUsed);
  const [toasts, setToasts] = useState([]);
  const toastId = useRef(0);
  // A new object for every sign-in, null while signed out. Late answers from an earlier session are told apart by it.
  const session = useRef(status === "signed-out" ? null : {});

  const dismiss = useCallback((id) => setToasts((list) => list.filter((toast) => toast.id !== id)), []);
  const notify = useCallback((message, options = {}) => {
    toastId.current += 1;
    const id = toastId.current;
    setToasts((list) => [...list.slice(-2), { id, message, tone: "info", ...options }]);
  }, []);

  const forget = useCallback(() => {
    tokenStore.clear();
    localStorage.removeItem(SIGNED_IN);
    session.current = null;
    setUser(null);
    setDashboard(null);
    setStatus("signed-out");
  }, []);

  // Every signed-in call goes through here, so an expired session is handled in one place.
  const guard = useCallback(
    async (work) => {
      const mine = session.current;
      try {
        return await work();
      } catch (error) {
        if (error.signedOut && mine && mine === session.current) {
          forget();
          notify("Your session ended. Sign in again.");
        }
        throw error;
      }
    },
    [forget, notify],
  );
  const api = useCallback((path, options) => guard(() => request(path, options)), [guard]);

  const refresh = useCallback(async () => {
    const [me, data] = await Promise.all([api("/users/me"), api("/phyloc/dashboard")]);
    session.current ||= {};
    localStorage.setItem(SIGNED_IN, "1");
    setUser(me);
    setDashboard(data);
    setStatus("ready");
  }, [api]);

  const load = useCallback(() => {
    // Signed out, this only finds out whether a cookie from PhishX is still good.
    if (session.current) setStatus("loading");
    refresh().catch((error) => {
      if (session.current && !error.signedOut) setStatus("unreachable");
    });
  }, [refresh]);

  useEffect(load, [load]);

  const signIn = useCallback(
    async ({ register, name, email, password }) => {
      if (register) await request("/auth/register", { method: "POST", body: { name, email, password } });
      const answer = await request("/auth/login", { method: "POST", body: new URLSearchParams({ username: email, password }) });
      tokenStore.set(answer.access_token);
      session.current = {};
      load();
    },
    [load],
  );

  const signOut = useCallback(() => {
    // Remove the cookie too. The browser forgets the rest either way.
    request("/auth/logout", { method: "POST" }).catch(() => {});
    forget();
    setScan(null);
  }, [forget]);

  const startCheck = useCallback(
    async (email, { fresh = false } = {}) => {
      const key = Date.now();
      const mine = session.current;
      const update = (change) => setScan((current) => (current?.key === key ? { ...current, ...change(current) } : current));
      setScan({ key, email, components: {}, status: "running", startedAt: key, lookup: null, error: null });
      try {
        const lookup = await guard(() =>
          streamLookup({
            email,
            fresh,
            onSource: (component) =>
              update((current) => ({ components: { ...current.components, [component.id]: component } })),
          }),
        );
        update(() => ({ status: "done", lookup }));
        // Only a check that was saved to an account has an id.
        if (lookup.id) {
          refresh().catch(() => {});
          if (!window.location.pathname.includes("/lookups/")) {
            notify(`${lookup.email} scored ${lookup.trustScore}, ${verdictByName(lookup.verdict).label.toLowerCase()}`, {
              action: { label: "Open report", to: `/lookups/${lookup.id}` },
            });
          }
        } else if (mine && mine === session.current) {
          forget();
          notify("Your session ended, so this check was not saved. Sign in to keep the next one.");
        } else if (!mine) {
          localStorage.setItem(CHECKS_USED, String(readChecksUsed() + 1));
          setChecksUsed(readChecksUsed());
        }
      } catch (error) {
        update(() => ({ status: "failed", error: error.message }));
      }
    },
    [guard, notify, refresh, forget],
  );

  // Follow running bulk jobs from any page, and say so when one ends.
  const runningIds = (dashboard?.bulkJobs || []).filter((job) => job.status === "processing").map((job) => job.id).join(",");
  useEffect(() => {
    if (!runningIds) return undefined;
    let stopped = false;
    const timer = window.setInterval(async () => {
      try {
        const answers = await Promise.all(runningIds.split(",").map((id) => api(`/phyloc/bulk-jobs/${id}`)));
        if (stopped) return;
        const fresh = new Map(answers.map(({ job }) => [job.id, job]));
        setDashboard((current) =>
          current ? { ...current, bulkJobs: current.bulkJobs.map((job) => fresh.get(job.id) || job) } : current,
        );
        answers
          .filter(({ job }) => job.status !== "processing")
          .forEach(({ job }) => {
            notify(job.status === "completed" ? `Bulk check finished: ${job.summary}` : job.summary, {
              tone: job.status === "completed" ? "info" : "error",
              action: { label: "See results", to: `/bulk/${job.id}` },
            });
          });
      } catch {
        // A missed poll is harmless: the next one catches up.
      }
    }, POLL_MS);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [runningIds, api, notify]);

  const canCheck = status === "ready" || checksUsed < FREE_CHECKS;
  const value = useMemo(
    () => ({ status, user, dashboard, scan, toasts, canCheck, api, load, signIn, signOut, startCheck, notify, dismiss, setDashboard }),
    [status, user, dashboard, scan, toasts, canCheck, api, load, signIn, signOut, startCheck, notify, dismiss],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
