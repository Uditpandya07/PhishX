"use client";
import { motion } from "framer-motion";
import { FaEye, FaHandshake, FaGlobeAmericas, FaShieldAlt } from "react-icons/fa";
import "./Legal.css";

export default function VisionPage() {
  return (
    <motion.div 
      className="legal-container"
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
    >
      <div className="section-header">
        <h1 className="hero-title" style={{ fontSize: '3.5rem' }}>The PhishX Vision</h1>
        <p>Practical phishing defense built for everyday users and security teams.</p>
      </div>

      <div className="glass-section legal-content">
        <section>
          <h3><FaEye /> Transparency & Trust</h3>
          <p>
            Deceptive links are often hard to spot at a glance. PhishX is built to inspect URLs and email addresses 
            and surface the underlying risk signals clearly before you click.
          </p>
        </section>

        <section>
          <h3><FaHandshake /> Community First</h3>
          <p>
            PhishX improves with community feedback. Reporting missed threats and false positives helps refine 
            our detection rules and dataset over time.
          </p>
        </section>

        <section>
          <h3><FaGlobeAmericas /> A Safer Web</h3>
          <p>
            By combining an accessible web scanner, Phyloc email verification, and a browser extension, 
            our goal is to make link and email verification straightforward for everyone.
          </p>
        </section>

        <section style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '30px', marginTop: '30px', textAlign: 'center' }}>
          <FaShieldAlt style={{ fontSize: '3rem', color: '#3b82f6', marginBottom: '15px', opacity: 0.5 }} />
          <p style={{ fontSize: '1.2rem', fontWeight: 700, color: '#fff' }}>
            Clearer threat signals for everyone online.
          </p>
        </section>
      </div>
    </motion.div>
  );
}
