// Emberfist Arena — the deterministic screenshot scenes behind ?shot=.
// Each scene plays the real rules forward from a fresh match with a simple
// scripted autopilot, so the frame is what a real game looks like and the
// same seed always gives the same frame. No randomness: the autopilot decides
// from the distance and the frame count alone.

import { MATCH } from './config.js';
import { createMatch, stepMatch } from './world.js';

const EMPTY_INPUT = { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };

/** A simple, deterministic autopilot: close in, strike in range, block sometimes. */
function botInput(match, index, frame) {
  const me = match.fighters[index];
  const foe = match.fighters[1 - index];
  const input = { ...EMPTY_INPUT };
  const gap = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x ? 'right' : 'left';
  if (me.state === 'hit' || me.state === 'blockstun' || me.state === 'ko') return input;
  if (me.meter >= MATCH.specialCost && gap < 380 && frame % 3 === 0) {
    input.special = true;
    return input;
  }
  if (gap <= me.def.kick.range && frame % 2 === 0) {
    // Alternate punch and kick by the frame count, so both moves show.
    if (Math.floor(frame / 45) % 2 === 0) input.punch = true;
    else input.kick = true;
    return input;
  }
  if (gap <= me.def.punch.range) {
    input.punch = true;
    return input;
  }
  if (frame % 97 === 0 && me.y === 0) input.jump = true;
  if (frame % 53 === 0) {
    input.block = true;
    return input;
  }
  input[toward] = true;
  return input;
}

/**
 * Build the named scene and return what main.js should draw:
 * { screen: 'select' | 'fight' | 'winner', match, select }.
 */
export function stageShot(name) {
  if (name === 'select') {
    return {
      screen: 'select',
      match: null,
      select: { p1Choice: 'kip', p2Choice: null, hover: 1 },
    };
  }
  if (name === 'special') {
    const match = createMatch('kip', 'bramble');
    // Fight until Kip's Ember Bolt is just out of his hands, then freeze:
    // the fireball must still be clearly in the air, close to Kip.
    for (let frame = 0; frame < 60 * 120; frame += 1) {
      stepMatch(match, botInput(match, 0, frame), botInput(match, 1, frame));
      const bolt = match.projectiles.find((p) => p.owner === 0 && p.kind === 'projectile');
      if (bolt && bolt.travel > 30) {
        for (let extra = 0; extra < 3; extra += 1) {
          stepMatch(match, { ...EMPTY_INPUT }, { ...EMPTY_INPUT });
        }
        break;
      }
      if (match.phase === 'matchEnd') break;
    }
    return { screen: 'fight', match, select: null };
  }
  if (name === 'ko') {
    const match = createMatch('kip', 'bramble');
    // Play a whole match out; the bots finish it with a KO.
    for (let frame = 0; frame < 60 * 60 * 4; frame += 1) {
      stepMatch(match, botInput(match, 0, frame), botInput(match, 1, frame));
      if (match.phase === 'matchEnd') break;
    }
    return { screen: 'winner', match, select: null };
  }
  // Default: 'fight' — the third landed hit of an exchange: both fighters
  // are already hurt, the hit sparks and damage number from that hit are in
  // the frame, and the round is still young.
  const match = createMatch('kip', 'bramble');
  let hits = 0;
  for (let frame = 0; frame < 60 * 90; frame += 1) {
    stepMatch(match, botInput(match, 0, frame), botInput(match, 1, frame));
    hits += match.events.filter((event) => event.type === 'hit').length;
    const midExchange = hits >= 3 && match.fighters[0].hp > 0 && match.fighters[1].hp > 0;
    if (midExchange) break;
    if (match.phase === 'matchEnd') break;
  }
  return { screen: 'fight', match, select: null };
}
