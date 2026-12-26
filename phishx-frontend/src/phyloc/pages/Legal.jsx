import { useSession } from "../lib/session";
import { LEGAL_DOCS } from "../lib/legal";
import { Page } from "../components/Shell";

const slug = (title) => title.toLowerCase().replace(/[^a-z]+/g, "-");
// The list numbers itself: "1.2. Lawful Basis for Use: You represent..." -> ["Lawful Basis for Use", "You represent..."]
const readPoint = (point) => point.match(/^[\d.]+ ([^:]+): (.*)$/).slice(1);

export default function Legal() {
  const { user } = useSession();
  const documents = LEGAL_DOCS.map((document) => ({ ...document, title: document.title.replace(/^\d+\. /, "") }));
  return (
    <Page title="Legal" intro="Operational boundaries and transparent data policies" quickCheck={Boolean(user)}>
      <div className="legal">
        <nav aria-label="Documents">
          {documents.map(({ title }) => (
            <a key={title} href={`#${slug(title)}`}>
              {title}
            </a>
          ))}
        </nav>
        <div>
          {documents.map(({ title, subtitle, points }) => (
            <article key={title} id={slug(title)}>
              <h2>{title}</h2>
              <p className="quiet">{subtitle}</p>
              <ol>
                {points.map(readPoint).map(([heading, body]) => (
                  <li key={heading}>
                    <h3>{heading}</h3>
                    <p>{body}</p>
                  </li>
                ))}
              </ol>
            </article>
          ))}
        </div>
      </div>
    </Page>
  );
}
