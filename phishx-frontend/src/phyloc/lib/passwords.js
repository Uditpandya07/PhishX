// What a breach did to the passwords in it.
const PASSWORDS = {
  plaintext: { key: "plain", label: "In plain text", tone: "critical" },
  easytocrack: { key: "weak", label: "Weakly protected", tone: "high" },
  hardtocrack: { key: "strong", label: "Well protected", tone: "safe" },
  unknown: { key: "unknown", label: "Not known", tone: "safe" },
};

export function passwordOf(breach) {
  if (breach.stolenByMalware) return { key: "malware", label: "Taken by malware", tone: "critical" };
  if (!breach.exposedData) return PASSWORDS.unknown;
  const leaked = breach.exposedData.some((kind) => kind.toLowerCase().includes("password"));
  return leaked ? PASSWORDS[breach.passwordRisk] || PASSWORDS.unknown : { key: "none", label: "Not exposed", tone: "safe" };
}

export const isReadable = (breach) => ["plain", "weak"].includes(passwordOf(breach).key);
