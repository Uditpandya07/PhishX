import { Suspense } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import ByPhishX from "./ByPhishX";
import PhylocLogo from "./PhylocLogo";

export default function PublicShell() {
  return (
    <div className="public on-ground">
      <header className="public-bar">
        <div className="lockup">
          <Link to="/" aria-label="Phyloc, sign in">
            <PhylocLogo size={34} motion="once" />
          </Link>
          <ByPhishX />
        </div>
        <nav aria-label="Main">
          <NavLink to="/pricing">Pricing</NavLink>
          <NavLink to="/legal">Legal</NavLink>
          <NavLink to="/">Sign in</NavLink>
        </nav>
      </header>
      <main>
        <Suspense fallback={<div className="page-wait" />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}
