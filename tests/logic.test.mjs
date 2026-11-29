// Emberfist Arena — Node logic tests for the fight simulation (world.js).
// Run: node tests/logic.test.mjs  (exit 0 = all pass)

import { createMatch, stepMatch, PHASE_FIGHT, PHASE_INTRO, PHASE_MATCH_END, PHASE_ROUND_END } from '../game/src/world.js';
import { MATCH } from '../game/src/config.js';

const EMPTY = { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
let passed = 0;
let failed = 0;
const failures = [];

function check(name, condition, detail = '') {
  if (condition) {
    passed += 1;
    console.log(`ok   ${name}`);
  } else {
    failed += 1;
    failures.push(name);
    console.log(`FAIL ${name} ${detail}`);
  }
}

function toFight(match) {
  for (let i = 0; i < MATCH.introFrames + 1; i += 1) stepMatch(match, { ...EMPTY }, { ...EMPTY });
  return match.phase === PHASE_FIGHT;
}

function place(match, x1, x2) {
  match.fighters[0].x = x1;
  match.fighters[1].x = x2;
  match.fighters[0].facing = 1;
  match.fighters[1].facing = -1;
}

function step(match, frames, p1 = EMPTY, p2 = EMPTY) {
  for (let i = 0; i < frames; i += 1) stepMatch(match, { ...p1 }, { ...p2 });
}

// 1. A punch in range hurts; out of range it whiffs.
{
  const match = createMatch('kip', 'bramble');
  toFight(match);
  place(match, 500, 570);
  step(match, 1, { ...EMPTY, punch: true });
  step(match, 20);
  check('punch in range deals 6 damage', match.fighters[1].hp === 94, `hp=${match.fighters[1].hp}`);

  const far = createMatch('kip', 'bramble');
  toFight(far);
  place(far, 300, 900);
  step(far, 1, { ...EMPTY, punch: true });
  step(far, 20);
  check('punch out of range whiffs', far.fighters[1].hp === 100, `hp=${far.fighters[1].hp}`);
}

// 2. Kick reaches further and hurts more than punch.
{
  const match = createMatch('bramble', 'kip');
  toFight(match);
  place(match, 500, 620); // gap 120: beyond punch 92, inside kick 134
  step(match, 1, { ...EMPTY, kick: true });
  step(match, 25);
  check('kick lands at 120px for 11 damage', match.fighters[1].hp === 89, `hp=${match.fighters[1].hp}`);
}

// 3. Blocking negates damage and causes blockstun, not hitstun.
{
  const match = createMatch('kip', 'bramble');
  toFight(match);
  place(match, 500, 570);
  step(match, 1, { ...EMPTY, punch: true }, { ...EMPTY, block: true });
  step(match, 20, EMPTY, { ...EMPTY, block: true });
  check('block takes no damage', match.fighters[1].hp === 100, `hp=${match.fighters[1].hp}`);
  check('block builds a little meter', match.fighters[1].meter > 0, `meter=${match.fighters[1].meter}`);
}

// 4. Special needs 50 meter, spends it, and fires.
{
  const poor = createMatch('kip', 'bramble');
  toFight(poor);
  poor.fighters[0].meter = 49;
  step(poor, 1, { ...EMPTY, special: true });
  check('special refused below 50 meter', poor.fighters[0].state !== 'special', `state=${poor.fighters[0].state}`);

  const rich = createMatch('kip', 'bramble');
  toFight(rich);
  place(rich, 500, 700);
  rich.fighters[0].meter = 100;
  step(rich, 1, { ...EMPTY, special: true });
  check('special spends 50 meter', Math.abs(rich.fighters[0].meter - 50) < 0.1, `meter=${rich.fighters[0].meter}`);
  step(rich, 40);
  check('Ember Bolt projectile hits for 17', rich.fighters[1].hp === 83, `hp=${rich.fighters[1].hp}`);
}

// 5. Bramble's Quake Slam shockwave travels along the ground and hits.
{
  const match = createMatch('bramble', 'kip');
  toFight(match);
  place(match, 500, 750);
  match.fighters[0].meter = 100;
  step(match, 1, { ...EMPTY, special: true });
  step(match, 60);
  check('Quake Slam hits for 18', match.fighters[1].hp === 82, `hp=${match.fighters[1].hp}`);
}

// 6. A KO ends the round; two round wins end the match.
{
  const match = createMatch('kip', 'bramble');
  toFight(match);
  place(match, 500, 570);
  match.fighters[1].hp = 6;
  step(match, 1, { ...EMPTY, punch: true });
  step(match, 20);
  check('KO ends the round', match.phase === PHASE_ROUND_END && match.winReason === 'KO', `phase=${match.phase}`);
  check('KO winner takes the round', match.fighters[0].roundsWon === 1, `rounds=${match.fighters[0].roundsWon}`);
  step(match, 100); // round end -> round 2 intro
  toFight(match);
  place(match, 500, 570);
  match.fighters[1].hp = 6;
  step(match, 1, { ...EMPTY, punch: true });
  step(match, 20);
  step(match, 100);
  check('two rounds win the match', match.phase === PHASE_MATCH_END && match.winnerIndex === 0, `phase=${match.phase} winner=${match.winnerIndex}`);
}

// 7. Timer expiry: the healthier fighter takes the round.
{
  const match = createMatch('kip', 'bramble');
  toFight(match);
  match.fighters[0].hp = 80;
  match.fighters[1].hp = 50;
  match.roundTimerFrames = 3;
  step(match, 10);
  check('time up awards the round to the healthier fighter', match.phase === PHASE_ROUND_END && match.winReason === 'TIME UP' && match.winnerIndex === 0, `phase=${match.phase} reason=${match.winReason}`);
}

// 8. Jump leaves the ground and lands again.
{
  const match = createMatch('kip', 'bramble');
  toFight(match);
  step(match, 1, { ...EMPTY, jump: true });
  step(match, 14);
  const peak = match.fighters[0].y;
  step(match, 60);
  check('jump rises then lands', peak > 50 && match.fighters[0].y === 0, `peak=${peak} y=${match.fighters[0].y}`);
}

// 9. Fighters turn to face each other.
{
  const match = createMatch('kip', 'bramble');
  toFight(match);
  place(match, 800, 500);
  step(match, 5);
  check('fighters face each other', match.fighters[0].facing === -1 && match.fighters[1].facing === 1, `f0=${match.fighters[0].facing} f1=${match.fighters[1].facing}`);
}

// 10. Landing two hits in a row builds a 2-hit combo; meter grows on hits.
{
  const match = createMatch('kip', 'bramble');
  toFight(match);
  place(match, 500, 570);
  step(match, 1, { ...EMPTY, punch: true });
  step(match, 25);
  place(match, 500, 570);
  step(match, 1, { ...EMPTY, punch: true });
  step(match, 25);
  check('second quick hit makes a 2-hit combo', match.fighters[0].combo === 2, `combo=${match.fighters[0].combo}`);
  check('dealing hits builds meter', match.fighters[0].meter > 10, `meter=${match.fighters[0].meter}`);
}

// 11. Bodies never overlap and never leave the stage.
{
  const match = createMatch('kip', 'bramble');
  toFight(match);
  place(match, 600, 610);
  step(match, 30, { ...EMPTY, right: true }, { ...EMPTY, left: true });
  const gap = Math.abs(match.fighters[1].x - match.fighters[0].x);
  check('fighters keep a minimum gap', gap >= 64, `gap=${gap}`);
  check('fighters stay in bounds', match.fighters[0].x >= 70 && match.fighters[1].x <= 1210, `x0=${match.fighters[0].x} x1=${match.fighters[1].x}`);
}

// 12. A flawless round is recorded as a feat.
{
  const match = createMatch('kip', 'bramble');
  toFight(match);
  place(match, 500, 570);
  match.fighters[1].hp = 6;
  step(match, 1, { ...EMPTY, punch: true });
  step(match, 20);
  check('flawless round feat recorded', match.feats[0].flawless === true, `feats=${JSON.stringify(match.feats[0])}`);
}

// 13. A drawn round (equal HP at time up) replays at the same round number.
{
  const match = createMatch('kip', 'bramble');
  toFight(match);
  match.fighters[0].hp = 50;
  match.fighters[1].hp = 50;
  match.roundTimerFrames = 3;
  step(match, 10);
  check('equal HP at time up is a draw', match.phase === PHASE_ROUND_END && match.winReason === 'DRAW', `phase=${match.phase} reason=${match.winReason}`);
  step(match, 100);
  check('drawn round replays without crashing', (match.phase === PHASE_FIGHT || match.phase === PHASE_INTRO) && match.round === 1, `phase=${match.phase} round=${match.round}`);
  check('draw awards no round', match.fighters[0].roundsWon === 0 && match.fighters[1].roundsWon === 0, `rounds=${match.fighters[0].roundsWon}-${match.fighters[1].roundsWon}`);
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) {
  console.log(`failures: ${failures.join(', ')}`);
  process.exit(1);
}
