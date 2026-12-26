import { useEffect, useId, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import { checkSyntax, readAddress } from "../lib/address";
import { useSession } from "../lib/session";
import { Button } from "./ui";

export default function CheckForm({ large = false }) {
  const { scan, startCheck, canCheck } = useSession();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const errorId = useId();
  const input = useRef(null);
  const navigate = useNavigate();
  const running = scan?.status === "running";

  useEffect(() => {
    const onKey = (event) => {
      const typing = event.target.closest?.("input, textarea, select, [contenteditable]");
      if (event.key === "/" && !typing && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const onSubmit = (event) => {
    event.preventDefault();
    const value = readAddress(email);
    const syntax = checkSyntax(value);
    if (!syntax.valid) {
      setError(value ? syntax.error : "");
      input.current?.focus();
      return;
    }
    startCheck(value);
    setEmail("");
    navigate("/lookups/new");
  };

  if (!canCheck) {
    return (
      <Link className="button button-secondary" to="/">
        Sign in to check more
      </Link>
    );
  }
  return (
    <form className={large ? "check check-large" : "check"} onSubmit={onSubmit} role="search">
      <div className="check-field">
        <Search size={large ? 20 : 17} strokeWidth={1.9} aria-hidden="true" />
        <input
          ref={input}
          type="text"
          inputMode="email"
          autoCapitalize="none"
          autoComplete="off"
          spellCheck="false"
          aria-label="Email address to check"
          placeholder={large ? "name@company.com" : "Check another address"}
          value={email}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) => {
            setEmail(event.target.value);
            setError("");
          }}
        />
        <kbd aria-hidden="true">/</kbd>
      </div>
      {error && (
        <p id={errorId} className="check-error" role="alert">
          {error}
        </p>
      )}
      {large && (
        <Button type="submit" busy={running}>
          {running ? "Checking" : "Check address"}
        </Button>
      )}
    </form>
  );
}
