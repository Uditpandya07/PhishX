// The terms Phyloc has had on PhishX since its launch.
export const LEGAL_DOCS = [
  {
    title: "1. Terms of Service & Acceptable Use Policy",
    subtitle: "Effective January 1, 2025. Legally Binding Agreement.",
    points: [
      "1.1. Service Provision: Phyloc Email Intelligence is an email threat intelligence product by PhishX.",
      "1.2. Lawful Basis for Use: You represent and warrant that you possess the explicit, documented, and lawful authority to process and query the specific email addresses submitted to the Phyloc engine, pursuant to applicable cybersecurity or internal IT policies.",
      "1.3. Prohibited Conduct (Abuse): Automated abuse, unauthorized mass scraping, reverse-engineering of the trust scoring algorithm, and the utilization of scan results for unsolicited marketing (spam) or harassment are strictly prohibited and will result in immediate termination of the PhishX account.",
      "1.4. Disclaimers of Warranties: The Phyloc engine provides heuristic and OSINT-based intelligence 'AS IS' and 'AS AVAILABLE'. PhishX expressly disclaims all implied warranties of accuracy, merchantability, and fitness for a particular purpose.",
      "1.5. Limitation of Liability: Under no circumstances shall PhishX be liable for any direct, indirect, incidental, consequential, or punitive damages arising from false positives, false negatives, or any automated cybersecurity decisions made based on Phyloc verdicts.",
      "1.6. Indemnification: You agree to indemnify, defend, and hold harmless PhishX from any claims, damages, liabilities, or expenses (including legal fees) arising from your unlawful use of the Phyloc API or violation of these Terms."
    ]
  },
  {
    title: "2. Privacy Policy & Data Processing Agreement (DPA)",
    subtitle: "GDPR, CCPA, and Global Privacy Compliance",
    points: [
      "2.1. Data Collection: When utilizing the Phyloc engine, the specific email address queried, the resulting intelligence verdict, and associated metadata (e.g., timestamps) are securely stored in your PhishX account's encrypted scan history.",
      "2.2. Third-Party Sub-processors: Phyloc dynamically queries external OSINT databases (e.g., EmailRep, LeakCheck, XposedOrNot). By using this service, you acknowledge that queried email addresses may be transmitted securely to these authorized sub-processors. We do not sell your data.",
      "2.3. Server-Side Verification: DNS, MX, and OSINT checks are executed from the PhishX backend server rather than directly from your browser.",
      "2.4. Data Subject Rights (GDPR/CCPA): As the data controller, you are responsible for handling data subject access requests (DSARs). PhishX, acting as the data processor, provides API endpoints and dashboard controls to manually delete specific records from your scan history to comply with the 'Right to Be Forgotten'.",
      "2.5. Security Measures: Data in transit is encrypted over HTTPS/TLS, and account history is scoped to the authenticated user."
    ]
  },
  {
    title: "3. Data Retention & Incident Response",
    subtitle: "Enterprise Data Governance",
    points: [
      "3.1. Standard Retention: Scan results and intelligence logs are retained within your PhishX dashboard for the lifetime of your active subscription unless manually purged.",
      "3.2. Account Termination: Upon deletion of your PhishX account, associated scan history and PII are scheduled for permanent removal within thirty (30) days.",
      "3.3. Aggregate Analytics: PhishX reserves the right to retain anonymized, aggregate metrics (e.g., global malicious domain trends, average trust scores) indefinitely for the purpose of training the autonomous threat engine.",
      "3.4. Incident Notification: In the event of a confirmed data breach compromising Phyloc scan histories, PhishX will notify the primary account administrator within 72 hours, detailing the scope of the incident and mitigation steps."
    ]
  },
  {
    title: "4. API Usage, Compliance, & Rate Limiting",
    subtitle: "Technical Guidelines and Constraints",
    points: [
      "4.1. Access & Authentication: API access is granted exclusively through secure bearer tokens generated within the PhishX platform. You are solely responsible for the rotation and security of your API keys.",
      "4.2. Rate Limiting: The Phyloc API is subject to dynamic rate limiting based on your PhishX subscription tier. Excessive polling or denial-of-service attempts against our infrastructure will trigger automated IP bans.",
      "4.3. Continuous Auditing: PhishX actively monitors API usage patterns for signs of credential stuffing or unauthorized bulk extraction. We reserve the right to temporarily suspend API access pending a security review if anomalous behavior is detected.",
      "4.4. Legal Compliance: You agree to comply with all applicable local, state, national, and international laws, including export control laws, when using the Phyloc engine."
    ]
  }
];
