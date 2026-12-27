'use client';
import { useEffect } from 'react';
import { useNews, loadNews } from '../lib/news';
import { Lede, Sides, Oops, Wait, ago, useEvery } from '../parts/Bits';
import Room from '../parts/Room';

export default function News({ newest }) {
  const { list, error } = useNews(), id = newest ? '/cyberpulse/new' : '/cyberpulse', rows = list ? [...list].sort((a, b) => newest ? b.at - a.at : b.points - a.points) : [], most = Math.max(1, ...rows.map(r => r.points));
  useEffect(() => { loadNews(); }, []); useEvery(3e5, () => loadNews(true));
  return <Room id={id} h={.4}>
    <div className="wrap"><Lede h={newest ? 'Just in.' : 'What security people are reading.'}><p>{newest ? 'Newest first.' : 'The bigger the headline, the more points it has.'} Security and technology stories from Hacker News, refreshed while you are here.</p><Sides list={[['/cyberpulse', 'Top'], ['/cyberpulse/new', 'New']]} here={id} label="Order" /></Lede>
      {!list && !error && <Wait>Fetching the stories.</Wait>}{error && !rows.length && <Oops text={error} again={() => loadNews(true)} />}
      {rows.length > 0 && <ol className={'news ' + (newest ? 'new' : 'best')}>{rows.map(r => <li key={r.id}><p className="when">{newest ? <b>{ago(r.at)}</b> : <><b className="num">{r.points}</b> {r.points === 1 ? 'point' : 'points'}</>}</p><div><a className="hl" href={r.url} target="_blank" rel="noopener noreferrer" style={{ '--z': newest ? .3 : (.16 + .84 * Math.pow(r.points / most, .8)).toFixed(3) }}>{r.title}</a><p className="meta">{r.site}{r.by && `, by ${r.by}`}{newest ? `, ${r.points} points` : `, ${ago(r.at)}`}. {r.tags.join(', ')}</p></div></li>)}</ol>}
      {list && !rows.length && <p className="wait1">No security stories right now. Come back a little later.</p>}
    </div><div className="band" />
  </Room>;
}
