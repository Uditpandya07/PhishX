import { useEffect, useState } from "react";
import { useSession } from "../lib/session";
import { applyTheme, readTheme } from "../lib/hooks";
import { request } from "../lib/api";
import { Button, Choice } from "../components/ui";
import { Page } from "../components/Shell";

export default function Settings() {
  return (
    <Page title="Settings">
      <Account />
      <Appearance />
      <Sources />
    </Page>
  );
}

function Row({ title, note, children }) {
  return (
    <section className="setting">
      <div>
        <h2>{title}</h2>
        {note && <p className="quiet">{note}</p>}
      </div>
      <div>{children}</div>
    </section>
  );
}

function Account() {
  const { user, signOut } = useSession();
  return (
    <Row title="Account" note="Phyloc uses your PhishX account. Change your name, password or plan there.">
      <ul className="lines">
        <li>
          <span>
            <strong>{user.name}</strong>
            <span className="quiet">{user.email}</span>
          </span>
          <Button variant="quiet" onClick={signOut}>
            Sign out
          </Button>
        </li>
      </ul>
      <a className="button button-secondary" href="/account">
        Open PhishX
      </a>
    </Row>
  );
}

function Appearance() {
  const [theme, setTheme] = useState(readTheme);
  return (
    <Row title="Appearance" note="Saved in this browser">
      <Choice
        label="Theme"
        hideLabel
        options={[
          { value: "dark", label: "Dark" },
          { value: "light", label: "Light" },
          { value: "system", label: "Match system" },
        ]}
        value={theme}
        onChange={(value) => {
          applyTheme(value);
          setTheme(value);
        }}
      />
    </Row>
  );
}

function Sources() {
  const [sources, setSources] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => {
    request("/phyloc/providers")
      .then((answer) => setSources(answer.providers))
      .catch((failure) => setError(failure.message));
  }, []);
  return (
    <Row title="Sources" note="LeakCheck, XposedOrNot and EmailRep receive the address you check. StopForumSpam receives a fingerprint of it, and the rest see only its domain.">
      {error && <p className="quiet">{error}</p>}
      <ul className="lines">
        {sources.map((source) => (
          <li key={source.id}>
            <span>
              <strong>{source.name}</strong>
              <span className="quiet">{source.status === "active" ? "Connected" : "Not connected, left out of the score"}</span>
            </span>
          </li>
        ))}
      </ul>
    </Row>
  );
}
