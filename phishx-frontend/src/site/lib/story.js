/* The words of the pages you walk through. */
import { ROOMS, INK, WHITE } from '../rooms';

const LOOK = [['blue', WHITE], ['red', INK], ['pale', ROOMS.blue], ['night', WHITE]];
export const JOURNEY = [
  ['NOV', 'November 2025', 'It started with a question', 'How do you stop a phishing link before it reaches someone? Most tools were too complex or too expensive for one person. The first plan for PhishX was drawn up that month.'],
  ['DEC', 'December 2025', 'Learning what fakes look like', 'Large sets of real and fake links were collected, and the first measurements were mapped out: randomness, characters, the reputation of the site.'],
  ['JAN', 'January 2026', 'Choosing the tools', 'React for the front, FastAPI for the back, and a month spent on how it should look and feel.'],
  ['FEB', 'February 2026', 'First lines of code', 'The backend met the first model. A dashboard and a landing page went up, and a link was scored from start to finish for the first time.'],
  ['MAR', 'March 2026', 'Accounts and history', 'Sign-in, stricter link checks, and a history so people could look back at what they had scanned.'],
  ['APR', 'April 2026', 'The big rebuild', 'The model grew to 15 signals and more than 500 trusted sites went on a list. Safer cookies, Docker, admin pages and the legal pages came the same month.'],
  ['MAY', 'May 2026', 'Making it steady', 'Bugs fixed in the link parser, faster answers, and an animation that stays in step with the result.'],
  ['JUN', 'June 2026', 'Polish', 'Updated dependencies, one consistent brand, and a lighter interface.'],
  ['JUL', 'July 2026', 'Ready to open', 'Last security checks, safer database changes with Alembic, and the first tests for a film.'],
  ['AUG', 'August 2026', 'Version three, and Phyloc', 'Phyloc arrived to check email addresses, one at a time or in bulk. So did a live analyst you can talk to, a rebuilt browser extension with a 15-day trial, and subscriptions through Razorpay.'],
  ['NOV', 'November 2026', 'Back to the drawing board', 'PhishX had learned a lot in a year, but it did not look like it yet. November went into planning a new frontend from the ground up: what someone should see first, and how a page can show that every link has another side.'],
  ['DEC', 'December 2026', 'The final version', 'Plans turned into designs, and designs into the place you are walking through now. Every page was drawn again around one idea: walk around a link before you trust it. In December the new PhishX was released.']
].map(([word, date, h, p], i) => ({ word, date, h, p, tag: `${word} ’${date.slice(-2)}`, room: LOOK[i % 4][0], tint: LOOK[i % 4][1] }));
export const VISION = [
  { word: 'SEE', room: 'night', tint: WHITE, h: 'Phishing defense for everyday people and security teams.', p: 'Most fakes work because nobody shows you what to look at. PhishX does.' },
  { word: 'KNOW', room: 'red', tint: INK, h: 'Show the evidence.', p: 'Deceptive links are hard to spot at a glance. PhishX inspects the address and puts the risk signals in front of you before you click.' },
  { word: 'SHARE', room: 'pale', tint: ROOMS.blue, h: 'Learn from everyone.', p: 'Each report of a missed threat or a false alarm helps refine the rules and the data behind them.' },
  { word: 'SAFE', room: 'green', tint: INK, h: 'Clearer signals for everyone online.', p: 'A web scanner and a browser extension, so that checking a link is something anyone can do.' }
];
