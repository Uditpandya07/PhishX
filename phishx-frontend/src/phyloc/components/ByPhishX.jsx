import mark from "../assets/phishx-mark.png";

export default function ByPhishX() {
  return (
    <a className="by-phishx" href="/">
      <img src={mark.src} alt="" width="22" height="22" />
      <span>
        A <strong>Phish<b>X</b></strong> product
      </span>
    </a>
  );
}
