'use client';
import Room from '../parts/Room';
import Scanner from '../parts/Scanner';
import Runs from '../parts/Runs';
import { useOnce } from '../parts/hooks';
import { makeWalk } from '../engine/walk';
import { look } from '../lib/scan';

export default function Check() { const view = useOnce(() => makeWalk(false, { face: look })); return <Room id="/scanner" view={view} bare><Scanner head="h1" full /><Runs /></Room>; }
