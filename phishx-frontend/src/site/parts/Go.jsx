'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { stage } from '../engine/stage';
import { ROUTES } from '../rooms';

/* A way to another room. Asking for the room you are in takes you to its top. */
export default function Go({ to, onClick, children, ...rest }) {
  const here = usePathname(); if (ROUTES[to] && ROUTES[to].out) return <a href={to} onClick={onClick} {...rest}>{children}</a>;
  return <Link href={to} scroll={false} {...rest} onClick={e => { onClick && onClick(e); if (e.defaultPrevented || here !== to || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); scrollTo({ top: 0, behavior: stage.still ? 'auto' : 'smooth' }); }}>{children}</Link>;
}
