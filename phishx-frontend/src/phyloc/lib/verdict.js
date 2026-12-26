// Every verdict the engine can return, from best to worst. Colours live in tokens.css as --v-<key>.
export const VERDICTS = [
  { key: "safe", name: "Safe", label: "Safe", from: 80, advice: "Nothing suggests this sender is fake or hostile." },
  { key: "low", name: "Low Risk", label: "Low risk", from: 55, advice: "Fine for everyday mail. Look at the weaker facets before sharing anything sensitive." },
  { key: "caution", name: "Caution", label: "Caution", from: 35, advice: "Confirm who is behind this address before you rely on it." },
  { key: "high", name: "High Risk", label: "High risk", from: 15, advice: "Do not pay, share or grant access from this address without checking by another channel." },
  { key: "critical", name: "Critical Risk", label: "Critical", from: 0, advice: "Treat this address as unsafe." },
];

const UNKNOWN = { key: "unknown", name: "Unknown", label: "Check failed", from: 0, advice: "The check did not finish. Run it again." };

const byName = new Map(VERDICTS.map((verdict) => [verdict.name, verdict]));

export const verdictByName = (name) => byName.get(name) || UNKNOWN;
export const verdictByScore = (score) => VERDICTS.find((verdict) => score >= verdict.from) || UNKNOWN;
export const isRisky = (record) => ["caution", "high", "critical"].includes(verdictByName(record.verdict).key);
export const isSevere = (record) => ["high", "critical"].includes(verdictByName(record.verdict).key);

// Signals the engine raises, the most telling first. `good` ones are reassuring and
// `neutral` ones say nothing either way, so neither counts as a reason for risk.
export const SIGNALS = {
  INVALID_SYNTAX: { label: "Not a valid address" },
  THREAT_LISTED: { label: "On a phishing or malware list" },
  MAILBOX_MISSING: { label: "Mailbox does not exist" },
  DISPOSABLE_EMAIL: { label: "Disposable provider" },
  LOOKALIKE: { label: "Imitates a well-known name" },
  NO_MX_RECORD: { label: "No mail server" },
  SPAM_REPORTED: { label: "Reported for spam" },
  NEW_DOMAIN: { label: "Domain under a month old" },
  DOMAIN_ON_HOLD: { label: "Domain switched off" },
  MALICIOUS_ACTIVITY: { label: "Linked to malicious activity" },
  SPAM_SOURCE: { label: "Sends spam" },
  SUSPICIOUS_REPUTATION: { label: "Suspicious reputation" },
  LOOKALIKE_POSSIBLE: { label: "Close to a well-known name" },
  YOUNG_DOMAIN: { label: "Domain under a year old" },
  ROLE_AT_FREE_MAIL: { label: "Company role at a free provider" },
  RANDOM_NAME: { label: "Random-looking name" },
  HIGH_RISK_PATTERN: { label: "Matches a throwaway pattern" },
  SUSPICIOUS_TLD: { label: "Often-abused domain ending" },
  DOTTED_GMAIL: { label: "Scattered dots" },
  EASY_TO_FORGE: { label: "Easy to forge" },
  NUMERIC_HEAVY: { label: "Mostly digits" },
  PLAINTEXT_PASSWORD_EXPOSED: { label: "Password exposed in plain text" },
  CREDENTIALS_LEAKED: { label: "Credentials leaked" },
  BREACH_CONFIRMED: { label: "In a breach (XposedOrNot)" },
  DATA_BREACH_DETECTED: { label: "In a breach (LeakCheck)" },
  PASTE_MENTIONED: { label: "Posted in a paste" },
  ANALYSIS_ERROR: { label: "Check failed" },
  ROLE_ACCOUNT: { label: "Shared role address", neutral: true },
  SMTP_UNVERIFIED: { label: "Mailbox not confirmed", neutral: true },
  HAS_MX_RECORD: { label: "Has a mail server", good: true },
  SMTP_VERIFIED: { label: "Mailbox confirmed", good: true },
};
const RANK = Object.keys(SIGNALS);

export const signalLabel = (code) =>
  SIGNALS[code]?.label || code.charAt(0) + code.slice(1).toLowerCase().replaceAll("_", " ");
export const isReasonForRisk = (code) => !SIGNALS[code]?.good && !SIGNALS[code]?.neutral;
export const reasonsOf = (record) => record.signals.filter(isReasonForRisk).sort((a, b) => RANK.indexOf(a) - RANK.indexOf(b));
