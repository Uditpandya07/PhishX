import { useSession } from "../lib/session";
import { Page } from "../components/Shell";

const PLANS = [
  {
    id: "pro",
    name: "PhishX Pro",
    price: "See PhishX",
    per: "for pricing",
    features: ["Higher scan limits", "Full history and dashboard", "Bulk email scanning"],
    action: "Upgrade on PhishX",
    href: "/pricing/pro",
  },
  {
    id: "enterprise",
    name: "PhishX Enterprise",
    price: "Custom",
    per: "agreed with you",
    features: ["All Pro features", "Team access controls", "Custom webhook integrations", "Priority support"],
    action: "Contact sales",
    href: "/contact",
  },
];

export default function Pricing() {
  const { user } = useSession();
  return (
    <Page title="Pricing" heading="Phyloc is included with PhishX" intro="Upgrade your PhishX plan for higher scan limits and priority processing" quickCheck={Boolean(user)}>
      <div className="plans">
        {PLANS.map((plan) => {
          const yours = user?.subscription_tier === plan.id;
          return (
            <section key={plan.id} className={yours ? "plan is-yours" : "plan"}>
              <h2>{plan.name}</h2>
              <p className="plan-price">
                <strong>{plan.price}</strong> {plan.per}
              </p>
              <ul>
                {plan.features.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
              {yours ? (
                <p className="plan-yours">Your plan</p>
              ) : (
                <a className="button button-primary" href={plan.href}>
                  {plan.action}
                </a>
              )}
            </section>
          );
        })}
      </div>
    </Page>
  );
}
