// Where the dark ground meets the sheet: one long, shallow cut, like the lid of the crystal.
export default function FacetEdge({ vertical = false }) {
  return vertical ? (
    <svg className="edge edge-vertical" viewBox="0 0 72 900" preserveAspectRatio="none" aria-hidden="true">
      <polygon points="0,0 14,0 72,350 26,900 0,900" className="edge-face" />
      <polygon points="14,0 72,350 66,350 8,0" className="edge-lit" />
      <polygon points="72,350 26,900 20,900 66,350" className="edge-dim" />
    </svg>
  ) : (
    <svg className="edge" viewBox="0 0 1200 48" preserveAspectRatio="none" aria-hidden="true">
      <polygon points="0,0 1200,0 1200,8 780,48 0,14" className="edge-face" />
      <polygon points="0,14 780,48 780,43 0,9" className="edge-dim" />
      <polygon points="780,48 1200,8 1200,3 780,43" className="edge-lit" />
    </svg>
  );
}
