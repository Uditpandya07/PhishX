import { Suspense, useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { Download, History, ListChecks, LogOut, Menu, Network, Settings, X } from "lucide-react";
import { useSession } from "../lib/session";
import { useTitle } from "../lib/hooks";
import { request } from "../lib/api";
import CheckForm from "./CheckForm";
import ByPhishX from "./ByPhishX";
import FacetEdge from "./FacetEdge";
import PhylocLogo from "./PhylocLogo";

const NAV = [
  { to: "/", label: "Overview", icon: Network, end: true },
  { to: "/bulk", label: "Bulk check", icon: ListChecks },
  { to: "/history", label: "History", icon: History },
  { to: "/export", label: "Export", icon: Download },
  { to: "/settings", label: "Settings", icon: Settings },
];

function ServerStatus() {
  const [up, setUp] = useState(null);
  useEffect(() => {
    const ask = () =>
      request("/phyloc/health")
        .then(() => setUp(true))
        .catch(() => setUp(false));
    ask();
    const timer = window.setInterval(ask, 60000);
    return () => window.clearInterval(timer);
  }, []);
  if (up === null) return null;
  return <p className={up ? "server" : "server is-down"}>{up ? "Server connected" : "Server not answering"}</p>;
}

export default function Shell() {
  const { user, signOut } = useSession();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const main = useRef(null);
  const first = useRef(true);

  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
    // Move focus with the page, so keyboard and screen-reader users land on the new content.
    if (first.current) first.current = false;
    else if (!document.activeElement || document.activeElement === document.body || document.activeElement.closest(".rail")) main.current?.focus({ preventScroll: true });
  }, [pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="shell on-ground">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="topbar">
        <Link to="/" aria-label="Phyloc, overview">
          <PhylocLogo size={32} />
        </Link>
        <button type="button" className="icon-button" aria-expanded={open} aria-controls="rail" onClick={() => setOpen(!open)}>
          {open ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
        </button>
      </header>
      <aside id="rail" className={open ? "rail is-open" : "rail"}>
        <Link to="/" className="rail-brand" aria-label="Phyloc, overview">
          <PhylocLogo size={34} motion="once" />
        </Link>
        <nav aria-label="Main">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end}>
              <Icon size={18} strokeWidth={1.7} aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="rail-foot">
          <ServerStatus />
          <ByPhishX />
          <p className="rail-links">
            <Link to="/pricing">Pricing</Link>
            <Link to="/legal">Legal</Link>
          </p>
          <div className="account">
            <span>
              <strong>{user.name}</strong>
              <span>{user.email}</span>
            </span>
            <button type="button" className="icon-button" onClick={signOut} title="Sign out">
              <LogOut size={18} strokeWidth={1.7} aria-hidden="true" />
              <span className="sr-only">Sign out</span>
            </button>
          </div>
        </div>
      </aside>
      <main id="main" ref={main} tabIndex={-1}>
        <Suspense fallback={<div className="page-wait" />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}

// A page: a heading on the dark ground, then its content on the white sheet below the cut edge.
export function Page({ title, heading, intro, hero, quickCheck = true, children }) {
  useTitle(title);
  return (
    <>
      <div className={hero ? "ground ground-hero" : "ground"}>
        {hero || (
          <div className="page-head">
            <div>
              <h1>{heading || title}</h1>
              {intro && <p>{intro}</p>}
            </div>
            {quickCheck && <CheckForm />}
          </div>
        )}
      </div>
      <div className="sheet off-ground">
        <FacetEdge />
        <div className="sheet-body">{children}</div>
      </div>
    </>
  );
}
