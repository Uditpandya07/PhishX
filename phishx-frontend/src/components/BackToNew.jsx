"use client";
import { useEffect, useState } from "react";
import { newer, onOlder } from "../site/lib/version";

/* Shown only to people who chose the older version of the site. */
export default function BackToNew() {
  const [on, setOn] = useState(false);
  useEffect(() => { setOn(onOlder()); }, []);
  if (!on) return null;
  return (
    <a href="/" onClick={newer} style={{ position: "fixed", left: 16, bottom: 16, zIndex: 9000, background: "rgba(15, 23, 42, 0.94)", color: "#fff", border: "1px solid #334155", borderRadius: 8, padding: "10px 14px", fontSize: 14, fontWeight: 600, textDecoration: "none", fontFamily: "Inter, system-ui, sans-serif" }}>
      Back to the new version
    </a>
  );
}
