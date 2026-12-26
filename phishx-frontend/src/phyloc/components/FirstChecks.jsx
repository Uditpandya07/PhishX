import { ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useSession } from "../lib/session";

const EXAMPLES = [
  { email: "support@github.com", why: "A real company, and a well-known one" },
  { email: "billing@paypa1-secure.com", why: "PayPal's name, with a 1 where the l belongs" },
  { email: "test@mailinator.com", why: "An inbox anyone can open and throw away" },
];

/** Real checks to run with one click, for people who have none of their own yet. */
export default function FirstChecks() {
  const { scan, startCheck } = useSession();
  const navigate = useNavigate();
  const check = (email) => {
    startCheck(email);
    navigate("/lookups/new");
  };
  return (
    <section>
      <h2>See how these three score</h2>
      <ul className="examples">
        {EXAMPLES.map(({ email, why }) => (
          <li key={email}>
            <button type="button" onClick={() => check(email)} disabled={scan?.status === "running"}>
              <strong>{email}</strong>
              <span className="example-why">{why}</span>
              <span className="example-go">
                Check it <ArrowRight size={17} strokeWidth={1.9} aria-hidden="true" />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
