import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { googleURL, startGoogle } from "../../googleLogin";
import { useSession } from "../lib/session";
import { useSlow, useTitle } from "../lib/hooks";
import { crystalsOfChecks, sampleRecords } from "../lib/crystal";
import ByPhishX from "../components/ByPhishX";
import CheckForm from "../components/CheckForm";
import FacetEdge from "../components/FacetEdge";
import Lattice from "../components/Lattice";
import PhylocLogo from "../components/PhylocLogo";
import { Button, Field } from "../components/ui";

const EMPTY = { name: "", email: "", password: "", accepted: false };
const PASSWORD_RULE = "At least 8 characters, with a capital letter, a number and a symbol";

// The rules PhishX has for new accounts.
const isStrong = (password) => password.length >= 8 && [/[A-Z]/, /[0-9]/, /[!@#$%^&*(),.?":{}|<>]/].every((rule) => rule.test(password));

export default function SignIn() {
  const { signIn, canCheck } = useSession();
  const [params, setParams] = useSearchParams();
  const register = params.get("mode") === "register";
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [gemSize] = useState(() => Math.min(88, Math.max(48, (window.innerHeight - 540) / 6)));
  const sample = useMemo(() => crystalsOfChecks(sampleRecords(121)), []);
  useTitle(register ? "Create an account" : "Sign in");

  const change = (key) => (event) => {
    setError("");
    setForm({ ...form, [key]: event.target.value });
  };

  const switchMode = () => {
    setError("");
    setForm(EMPTY);
    setParams(register ? {} : { mode: "register" }, { replace: true });
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    if (register && !isStrong(form.password)) {
      setError(`Choose a stronger password. ${PASSWORD_RULE}.`);
      return;
    }
    setBusy(true);
    try {
      await signIn({ register, name: form.name.trim(), email: form.email.trim(), password: form.password });
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  };

  return (
    <main className="door">
      <section className="door-print on-ground">
        <div className="door-words">
          <div className="lockup">
            <PhylocLogo size={44} motion="loop" />
            <ByPhishX />
          </div>
          <h1>Find out if an email address can be trusted</h1>
          <p>
            Phyloc checks the domain, its mail servers, threat and spam lists and every known breach, then scores the address
            from 0 to 100.
          </p>
          {canCheck && (
            <>
              <CheckForm large />
              <p className="door-sources">Your first check is free, no account needed.</p>
            </>
          )}
        </div>
        <Lattice crystals={sample} largest={gemSize} decorative />
        <FacetEdge vertical />
      </section>
      <section className="door-form">
        <form onSubmit={onSubmit}>
          <h2>{register ? "Create a PhishX account" : "Sign in with your PhishX account"}</h2>
          {register && (
            <Field label="Name">
              {(props) => <input {...props} className="input" type="text" autoComplete="name" required value={form.name} onChange={change("name")} />}
            </Field>
          )}
          <Field label="Email">
            {(props) => <input {...props} className="input" type="email" autoComplete="username" required value={form.email} onChange={change("email")} />}
          </Field>
          <Field label="Password" hint={register ? PASSWORD_RULE : undefined} error={error}>
            {(props) => (
              <input
                {...props}
                className="input"
                type="password"
                autoComplete={register ? "new-password" : "current-password"}
                required
                value={form.password}
                onChange={change("password")}
              />
            )}
          </Field>
          {register && (
            <label className="tick">
              <input type="checkbox" required checked={form.accepted} onChange={(event) => setForm({ ...form, accepted: event.target.checked })} />
              <span>
                I have read and agree to the PhishX <a href="/terms">Terms of Service</a> and <a href="/privacy">Privacy Policy</a>.
              </span>
            </label>
          )}
          <Button type="submit" busy={busy} className="button-wide">
            {register ? "Create account" : "Sign in"}
          </Button>
          {busy && <WakingUp />}
          <a className="button button-secondary button-wide" href={googleURL()} onClick={startGoogle}>
            Continue with Google
          </a>
          <p className="door-switch">
            {register ? "Already have an account?" : "New to PhishX?"}{" "}
            <button type="button" className="link" onClick={switchMode}>
              {register ? "Sign in" : "Create an account"}
            </button>
          </p>
        </form>
        <p className="door-foot">
          <Link to="/pricing">Pricing</Link>
          <Link to="/legal">Legal</Link>
        </p>
      </section>
    </main>
  );
}

function WakingUp() {
  return (
    <p className="quiet" role="status">
      {useSlow() && "The server was asleep and is waking up. This can take a minute."}
    </p>
  );
}
