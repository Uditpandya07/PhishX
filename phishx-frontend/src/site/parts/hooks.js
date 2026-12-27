'use client';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { stage, motion } from '../engine/stage';
import { toast } from '../lib/ui';

const first = { still: false, ready: false, failed: false, turning: false };
/* What the 3D stage is doing: still or moving, ready, not available, or between two pages. */
export const useStage = () => useSyncExternalStore(stage.watch, stage.facts, () => first);
export function setMotion(on) { motion(on); toast(on ? 'Motion is on.' : 'Motion is off.'); }
/* True once the page runs in a browser. Server and first render must agree, so things only a browser knows wait for this.
   Pages opened later are drawn in the browser alone and know it from the start. */
let awake = false;
export function useHere() { const [on, set] = useState(awake); useEffect(() => { awake = true; set(true); }, []); return on; }
/* One view per mounted page, made only once. */
export function useOnce(make) { return useState(make)[0]; }
