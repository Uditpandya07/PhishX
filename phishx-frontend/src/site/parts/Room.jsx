'use client';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { ROUTES, inkOf } from '../rooms';
import { page, enter, leave } from '../engine/stage';
import Go from './Go';
import Foot from './Foot';
import Word from './Word';

const useLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect;
/* One page. It is painted on a wall of the building; the stage swings it in and out. */
export default function Room({ id, view, className = '', bare, h, children }) {
  const el = useRef(null), mine = useRef(null), r = ROUTES[id];
  useLayout(() => { const root = el.current, turner = root.firstElementChild, c = mine.current || (mine.current = page(id, { root, turner, inner: turner.firstElementChild, view })); enter(c); return () => leave(c); }, []);
  return <main id="content" ref={el} className={'room live ' + className} data-room={r.room} style={{ '--back': r.color, '--fg': inkOf(r.color) }}><div className="turner"><div className="in">
    {!bare && <div className="wrap top"><Word word={r.word} tint={r.tint} h={h} /></div>}
    {children}
    {r.next && <section className="next"><Go className="nx" to={r.next}><div className="to"><span>Next room</span><b>{ROUTES[r.next].name}</b></div></Go></section>}
    <Foot />
  </div></div></main>;
}
