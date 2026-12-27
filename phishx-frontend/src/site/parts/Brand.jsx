/* The PhishX logo: the hook in the X and the name, standing straight on the wall. The shapes never change.
   Where a wall has nearly the same colour as a part of the logo, that part gets a shade that can be seen (see .brand in site.css). */
export const Mark = () => <span className="mark"><img src="/logo-icon.png" alt="" /><i /><i /></span>;
export default function Brand({ size = 28 }) {
  return <span className="brand" style={{ '--b': size + 'px' }} aria-hidden="true"><Mark /><span className="bname"><i /><i /></span></span>;
}
