"use client";
import dynamic from "next/dynamic";
import PhylocLogo from "../../phyloc/components/PhylocLogo";

// Phyloc reads the browser's address and storage from the start, so it is not rendered on the server.
const Phyloc = dynamic(() => import("../../phyloc/Phyloc"), {
  ssr: false,
  loading: () => (
    <main className="splash on-ground">
      <PhylocLogo size={96} showText={false} />
      <h1>Phyloc by PhishX</h1>
      <p>Find out if an email address can be trusted</p>
    </main>
  ),
});

export default function PhylocPage() {
  return <Phyloc />;
}
