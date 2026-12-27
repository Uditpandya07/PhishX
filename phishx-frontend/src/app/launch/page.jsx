"use client";
import Link from "next/link";
import { FaDownload, FaArrowLeft, FaShieldAlt, FaEnvelopeOpenText } from "react-icons/fa";

const BEATS = [
  { time: "0:00 – 0:04", title: "Hook: Everyday Phishing Gaps", desc: "Free-hosting kits, compromised paths, and disposable emails." },
  { time: "0:04 – 0:09.5", title: "Live URL Detection + AI Analyst", desc: "3D-tilted scanner UI, click ripple, vertical scan wipe, and Gemini Live AI." },
  { time: "0:09.5 – 0:15", title: "Three-Layer Architecture Proof", desc: "22-feature Random Forest (6.34 MB), Phyloc 4-API check, and Threat Intel." },
  { time: "0:15 – 0:20.5", title: "Before vs. After Split", desc: "Static domain blocklists compared against PhishX + Phyloc structural checks." },
  { time: "0:20.5 – 0:25.5", title: "Ecosystem & Workflow", desc: "Web Dashboard, Phyloc (/phyloc), Chromium Extension, and SecOps Webhooks." },
  { time: "0:25.5 – 0:30", title: "Brand Lockup & CTA", desc: "1 free guest URL scan and 1 free guest Phyloc email lookup." },
];

export default function LaunchVideoPage() {
  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#020617",
        color: "#f8fafc",
        padding: "48px 24px 80px",
        fontFamily: "'Inter', system-ui, sans-serif",
      }}
    >
      <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px", marginBottom: "32px" }}>
          <Link
            href="/"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              color: "#94a3b8",
              textDecoration: "none",
              fontSize: "0.95rem",
              fontWeight: 600,
            }}
          >
            <FaArrowLeft /> Back to PhishX
          </Link>

          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
            <Link
              href="/phyloc"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "10px 18px",
                borderRadius: "10px",
                border: "1px solid rgba(56, 189, 248, 0.4)",
                background: "rgba(56, 189, 248, 0.1)",
                color: "#38bdf8",
                textDecoration: "none",
                fontWeight: 600,
                fontSize: "0.9rem",
              }}
            >
              <FaEnvelopeOpenText /> Open Phyloc
            </Link>
            <a
              href="/phishx-launch.mp4"
              download="phishx-launch-1080p60.mp4"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "10px 20px",
                borderRadius: "10px",
                background: "linear-gradient(135deg, #16a34a, #4ade80)",
                color: "#020617",
                textDecoration: "none",
                fontWeight: 700,
                fontSize: "0.9rem",
              }}
            >
              <FaDownload /> Download 1080p60 MP4
            </a>
          </div>
        </div>

        <header style={{ marginBottom: "28px" }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: "8px", color: "#4ade80", fontSize: "0.85rem", fontWeight: 700, letterSpacing: "0.06em", marginBottom: "10px" }}>
            <FaShieldAlt /> PHISHX + PHYLOC LAUNCH FILM (1920×1080 · 60 FPS)
          </div>
          <h1 style={{ margin: "0 0 10px 0", fontSize: "clamp(1.8rem, 4vw, 2.75rem)", fontWeight: 800, letterSpacing: "-0.02em" }}>
            Product Launch Preview
          </h1>
          <p style={{ margin: 0, color: "#94a3b8", fontSize: "1.05rem", maxWidth: "740px", lineHeight: 1.6 }}>
            30-second product walkthrough rendered with Remotion, showing URL lexical classification, Phyloc multi-API email verification, and Gemini Live AI explanations.
          </p>
        </header>

        <div
          style={{
            borderRadius: "20px",
            overflow: "hidden",
            border: "1px solid rgba(148, 163, 184, 0.22)",
            background: "#0b1224",
            boxShadow: "0 24px 60px rgba(0, 0, 0, 0.55)",
            marginBottom: "40px",
          }}
        >
          <video
            controls
            playsInline
            poster="/launch-poster.png"
            src="/phishx-launch.mp4"
            style={{ width: "100%", display: "block", aspectRatio: "16 / 9", background: "#020617" }}
          />
        </div>

        <section>
          <h2 style={{ fontSize: "1.3rem", fontWeight: 700, marginBottom: "16px", color: "#f8fafc" }}>
            6-Beat Timeline
          </h2>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: "16px",
            }}
          >
            {BEATS.map((beat) => (
              <div
                key={beat.time}
                style={{
                  background: "rgba(15, 23, 42, 0.75)",
                  border: "1px solid rgba(148, 163, 184, 0.16)",
                  borderRadius: "14px",
                  padding: "18px 20px",
                }}
              >
                <div style={{ fontSize: "0.8rem", fontFamily: "monospace", color: "#38bdf8", fontWeight: 700, marginBottom: "6px" }}>
                  {beat.time}
                </div>
                <div style={{ fontSize: "1.02rem", fontWeight: 700, color: "#f8fafc", marginBottom: "6px" }}>
                  {beat.title}
                </div>
                <div style={{ fontSize: "0.9rem", color: "#94a3b8", lineHeight: 1.5 }}>
                  {beat.desc}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
