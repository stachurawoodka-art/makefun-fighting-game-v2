// Emberfist Arena — the fight simulation. Pure logic, no DOM and no random
// numbers, so the same inputs always play the same match: the Node tests,
// the screenshot scenes and the live game all step this one function.
//
// A fighter's `y` is height above the ground (0 = standing on it). `facing`
// is 1 (looking right) or -1 (looking left). Attacks are frame data: a
// startup, an active window where the hit lands once, then recovery.

import { FIGHTERS, MATCH, STAGE } from './config.js';

export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_MATCH_END = 'matchEnd';

const ATTACK_STATES = ['punch', 'kick', 'special'];

function makeFighter(def, x, facing) {
  return {
    def,
    x,
    y: 0,
    vx: 0,
    vy: 0,
    facing,
    hp: def.maxHp,
    meter: 0,
    state: 'idle',
    stateFrame: 0,
    stateTotal: 0,
    hasHit: false,
    combo: 0,
    comboTimer: 0,
    roundsWon: 0,
    damageTakenThisRound: 0,
    damageDealt: 0,
    lastHitBySpecial: false,
  };
}

export function createMatch(p1Id, p2Id) {
  const match = {
    phase: PHASE_INTRO,
    phaseFrame: 0,
    round: 1,
    roundTimerFrames: MATCH.roundTimeSeconds * MATCH.fps,
    hitstopFrames: 0,
    projectiles: [],
    events: [],
    winnerIndex: -1,
    winReason: '',
    feats: [{ flawless: false, comeback: false, specialFinish: false }, { flawless: false, comeback: false, specialFinish: false }],
    fighters: [
      makeFighter(FIGHTERS[p1Id], STAGE.width * 0.32, 1),
      makeFighter(FIGHTERS[p2Id], STAGE.width * 0.68, -1),
    ],
  };
  match.events.push({ type: 'roundStart', round: 1 });
  return match;
}

function resetRound(match) {
  // A decisive round advances the round number; a drawn round is replayed.
  if (match.winReason !== 'DRAW') match.round += 1;
  const [a, b] = match.fighters;
  a.x = STAGE.width * 0.32;
  b.x = STAGE.width * 0.68;
  a.y = 0;
  b.y = 0;
  a.vx = 0;
  b.vx = 0;
  a.vy = 0;
  b.vy = 0;
  a.facing = 1;
  b.facing = -1;
  a.hp = a.def.maxHp;
  b.hp = b.def.maxHp;
  a.meter = Math.min(a.meter, MATCH.maxMeter);
  b.meter = Math.min(b.meter, MATCH.maxMeter);
  a.state = 'idle';
  b.state = 'idle';
  a.stateFrame = 0;
  b.stateFrame = 0;
  a.hasHit = false;
  b.hasHit = false;
  a.combo = 0;
  b.combo = 0;
  a.damageTakenThisRound = 0;
  b.damageTakenThisRound = 0;
  a.lastHitBySpecial = false;
  b.lastHitBySpecial = false;
  match.projectiles = [];
  match.roundTimerFrames = MATCH.roundTimeSeconds * MATCH.fps;
  match.phase = PHASE_INTRO;
  match.phaseFrame = 0;
  match.winReason = '';
  match.events.push({ type: 'roundStart', round: match.round });
}

function startAttack(fighter, kind) {
  const move = fighter.def[kind];
  fighter.state = kind;
  fighter.stateFrame = 0;
  fighter.stateTotal = move.startup + move.active + move.recover;
  fighter.hasHit = false;
  if (kind === 'special') fighter.meter -= MATCH.specialCost;
}

function isAttacking(fighter) {
  return ATTACK_STATES.includes(fighter.state);
}

function isBusy(fighter) {
  return isAttacking(fighter) || fighter.state === 'hit' || fighter.state === 'blockstun' || fighter.state === 'ko' || fighter.state === 'win';
}

function applyHit(match, attackerIndex, move, isSpecial) {
  const attacker = match.fighters[attackerIndex];
  const target = match.fighters[1 - attackerIndex];
  const forward = (target.x - attacker.x) * attacker.facing;
  const verticalGap = Math.abs(attacker.y - target.y);
  if (forward <= 0 || forward > move.range || verticalGap > 70) return false;

  const hitX = attacker.x + attacker.facing * Math.min(forward, move.range);
  const hitY = STAGE.groundY - 150 - target.y;
  const blocking = target.state === 'block' && target.facing === -attacker.facing && target.y === 0;
  if (blocking) {
    target.state = 'blockstun';
    target.stateFrame = 0;
    target.stateTotal = 8;
    target.vx = attacker.facing * 3;
    attacker.meter = Math.min(MATCH.maxMeter, attacker.meter + 2);
    target.meter = Math.min(MATCH.maxMeter, target.meter + 3);
    match.events.push({ type: 'block', x: hitX, y: hitY, attacker: attackerIndex });
    return true;
  }

  target.hp = Math.max(0, target.hp - move.damage);
  target.damageTakenThisRound += move.damage;
  attacker.damageDealt += move.damage;
  attacker.lastHitBySpecial = isSpecial;
  target.state = 'hit';
  target.stateFrame = 0;
  target.stateTotal = move.hitstun;
  target.vx = attacker.facing * move.knockback;
  target.combo = 0;
  if (attacker.comboTimer > 0) attacker.combo += 1;
  else attacker.combo = 1;
  attacker.comboTimer = 90;
  attacker.meter = Math.min(MATCH.maxMeter, attacker.meter + 6);
  target.meter = Math.min(MATCH.maxMeter, target.meter + 4);
  match.hitstopFrames = isSpecial ? MATCH.hitstopSpecial : move.damage >= 9 ? MATCH.hitstopKick : MATCH.hitstopPunch;
  match.events.push({ type: 'hit', x: hitX, y: hitY, damage: move.damage, attacker: attackerIndex, special: isSpecial });
  if (target.hp <= 0) {
    target.state = 'ko';
    target.stateFrame = 0;
    target.stateTotal = 0;
    endRound(match, attackerIndex, 'KO');
  }
  return true;
}

function spawnSpecial(match, fighterIndex) {
  const fighter = match.fighters[fighterIndex];
  const move = fighter.def.special;
  if (move.kind === 'projectile') {
    match.projectiles.push({
      owner: fighterIndex,
      kind: 'projectile',
      x: fighter.x + fighter.facing * 60,
      y: STAGE.groundY - 170,
      vx: fighter.facing * move.projectileSpeed,
      damage: move.damage,
      hitstun: move.hitstun,
      knockback: move.knockback,
      travel: 0,
      maxTravel: move.range,
      color: fighter.def.accent,
    });
  } else {
    match.projectiles.push({
      owner: fighterIndex,
      kind: 'shockwave',
      x: fighter.x + fighter.facing * 60,
      y: STAGE.groundY - 30,
      vx: fighter.facing * move.projectileSpeed,
      damage: move.damage,
      hitstun: move.hitstun,
      knockback: move.knockback,
      travel: 0,
      maxTravel: move.range,
      color: fighter.def.accent,
    });
  }
  match.events.push({ type: 'special', x: fighter.x, y: STAGE.groundY - 170, fighter: fighterIndex });
}

function stepProjectiles(match) {
  for (const projectile of match.projectiles) {
    projectile.x += projectile.vx;
    projectile.travel += Math.abs(projectile.vx);
    const target = match.fighters[1 - projectile.owner];
    const attacker = match.fighters[projectile.owner];
    const dx = Math.abs(target.x - projectile.x);
    // A fireball must meet the target's chest; a ground shockwave is jumped over.
    const hit = target.state !== 'ko' && dx < 46
      && (projectile.kind === 'shockwave' ? target.y < 60 : Math.abs((STAGE.groundY - target.y - 130) - projectile.y) < 90);
    if (hit) {
      const blocking = target.state === 'block' && target.facing === -attacker.facing && target.y === 0;
      if (blocking) {
        target.state = 'blockstun';
        target.stateFrame = 0;
        target.stateTotal = 8;
        target.vx = Math.sign(projectile.vx) * 3;
        match.events.push({ type: 'block', x: projectile.x, y: projectile.y, attacker: projectile.owner });
      } else {
        target.hp = Math.max(0, target.hp - projectile.damage);
        target.damageTakenThisRound += projectile.damage;
        attacker.damageDealt += projectile.damage;
        attacker.lastHitBySpecial = true;
        target.state = 'hit';
        target.stateFrame = 0;
        target.stateTotal = projectile.hitstun;
        target.vx = Math.sign(projectile.vx) * projectile.knockback;
        attacker.meter = Math.min(MATCH.maxMeter, attacker.meter + 6);
        target.meter = Math.min(MATCH.maxMeter, target.meter + 4);
        match.hitstopFrames = MATCH.hitstopSpecial;
        match.events.push({ type: 'hit', x: projectile.x, y: projectile.y, damage: projectile.damage, attacker: projectile.owner, special: true });
        if (target.hp <= 0) {
          target.state = 'ko';
          endRound(match, projectile.owner, 'KO');
        }
      }
      projectile.travel = projectile.maxTravel + 1;
    }
    if (projectile.travel >= projectile.maxTravel || projectile.x < 0 || projectile.x > STAGE.width) {
      projectile.done = true;
    }
  }
  match.projectiles = match.projectiles.filter((p) => !p.done);
}

function endRound(match, winnerIndex, reason) {
  const winner = match.fighters[winnerIndex];
  const loser = match.fighters[1 - winnerIndex];
  winner.roundsWon += 1;
  winner.state = 'win';
  winner.stateFrame = 0;
  winner.stateTotal = 0;
  winner.vx = 0;
  match.phase = PHASE_ROUND_END;
  match.phaseFrame = 0;
  match.winReason = reason;
  match.winnerIndex = winnerIndex;
  if (reason === 'TIME UP') {
    match.events.push({ type: 'timeUp', winner: winnerIndex });
  } else {
    match.events.push({ type: 'ko', winner: winnerIndex });
  }
  const feats = match.feats[winnerIndex];
  if (winner.damageTakenThisRound === 0) feats.flawless = true;
  if (winner.hp <= 25) feats.comeback = true;
  if (winner.lastHitBySpecial) feats.specialFinish = true;
  if (winner.roundsWon >= MATCH.roundsToWin) {
    match.events.push({ type: 'matchEnd', winner: winnerIndex });
  }
  void loser;
}

function stepFighter(match, fighterIndex, input) {
  const fighter = match.fighters[fighterIndex];
  const other = match.fighters[1 - fighterIndex];
  if (fighter.state === 'ko' || fighter.state === 'win') return;

  // Timed states advance on their own.
  if (isAttacking(fighter)) {
    fighter.stateFrame += 1;
    const move = fighter.def[fighter.state];
    if (!fighter.hasHit && fighter.stateFrame >= move.startup && fighter.stateFrame < move.startup + move.active) {
      if (fighter.state === 'special') {
        spawnSpecial(match, fighterIndex);
        fighter.hasHit = true;
      } else {
        fighter.hasHit = applyHit(match, fighterIndex, move, false);
      }
    }
    if (fighter.stateFrame >= fighter.stateTotal) {
      fighter.state = 'idle';
      fighter.stateFrame = 0;
    }
    return;
  }
  if (fighter.state === 'hit' || fighter.state === 'blockstun') {
    fighter.stateFrame += 1;
    if (fighter.stateFrame >= fighter.stateTotal) {
      fighter.state = 'idle';
      fighter.stateFrame = 0;
    }
  }

  // Grounded control.
  if (fighter.y === 0 && !isBusy(fighter)) {
    if (input.jump) {
      fighter.vy = MATCH.jumpVelocity;
      fighter.y = 1;
      fighter.state = 'jump';
      match.events.push({ type: 'jump', fighter: fighterIndex });
      return;
    }
    if (input.punch) {
      startAttack(fighter, 'punch');
      return;
    }
    if (input.kick) {
      startAttack(fighter, 'kick');
      return;
    }
    if (input.special && fighter.meter >= MATCH.specialCost) {
      startAttack(fighter, 'special');
      return;
    }
    if (input.block) {
      fighter.state = 'block';
      fighter.vx = 0;
      return;
    }
    if (input.left && !input.right) {
      fighter.vx = -fighter.def.speed;
      fighter.state = 'walk';
    } else if (input.right && !input.left) {
      fighter.vx = fighter.def.speed;
      fighter.state = 'walk';
    } else {
      fighter.vx = 0;
      fighter.state = 'idle';
    }
  } else if (fighter.y > 0) {
    // Air control: only steering, no attacks.
    if (input.left && !input.right) fighter.vx = -fighter.def.speed * 0.7;
    else if (input.right && !input.left) fighter.vx = fighter.def.speed * 0.7;
    fighter.state = 'jump';
  }

  // Face the opponent whenever free to turn.
  if (!isAttacking(fighter)) {
    fighter.facing = other.x >= fighter.x ? 1 : -1;
  }
}

function stepPhysics(match) {
  const [a, b] = match.fighters;
  for (const fighter of match.fighters) {
    fighter.x += fighter.vx;
    if (fighter.y > 0 || fighter.vy !== 0) {
      fighter.y += fighter.vy;
      fighter.vy -= MATCH.gravity;
      if (fighter.y <= 0) {
        fighter.y = 0;
        fighter.vy = 0;
        if (fighter.state === 'jump') fighter.state = 'idle';
      }
    }
    // Knockback decays on the ground.
    if (fighter.state === 'hit' || fighter.state === 'blockstun') {
      fighter.vx *= 0.8;
      if (Math.abs(fighter.vx) < 0.2) fighter.vx = 0;
    }
    fighter.x = Math.max(STAGE.leftBound, Math.min(STAGE.rightBound, fighter.x));
    if (fighter.comboTimer > 0) {
      fighter.comboTimer -= 1;
      if (fighter.comboTimer === 0) fighter.combo = 0;
    }
    fighter.meter = Math.min(MATCH.maxMeter, fighter.meter + MATCH.meterTrickle / MATCH.fps);
  }
  // Bodies never overlap: push apart, attacker keeps the ground gained.
  const gap = b.x - a.x;
  if (Math.abs(gap) < STAGE.minGap) {
    const push = (STAGE.minGap - Math.abs(gap)) / 2;
    const direction = gap >= 0 ? 1 : -1;
    a.x = Math.max(STAGE.leftBound, a.x - push * direction);
    b.x = Math.min(STAGE.rightBound, b.x + push * direction);
  }
}

export function stepMatch(match, input1, input2) {
  match.events = [];
  if (match.hitstopFrames > 0) {
    match.hitstopFrames -= 1;
    return match;
  }
  match.phaseFrame += 1;
  if (match.phase === PHASE_INTRO) {
    if (match.phaseFrame >= MATCH.introFrames) {
      match.phase = PHASE_FIGHT;
      match.phaseFrame = 0;
      match.events.push({ type: 'fight' });
    }
    return match;
  }
  if (match.phase === PHASE_ROUND_END) {
    if (match.phaseFrame >= MATCH.roundEndFrames) {
      const winnerIndex = match.winnerIndex;
      if (winnerIndex >= 0 && match.fighters[winnerIndex].roundsWon >= MATCH.roundsToWin) {
        match.phase = PHASE_MATCH_END;
        match.phaseFrame = 0;
      } else {
        // A drawn round (winnerIndex -1) is replayed at the same round number.
        resetRound(match);
      }
    }
    return match;
  }
  if (match.phase === PHASE_MATCH_END) return match;

  // PHASE_FIGHT
  match.roundTimerFrames -= 1;
  stepFighter(match, 0, input1);
  stepFighter(match, 1, input2);
  stepProjectiles(match);
  stepPhysics(match);
  if (match.phase === PHASE_FIGHT && match.roundTimerFrames <= 0) {
    const [a, b] = match.fighters;
    if (a.hp === b.hp) {
      // A drawn round is replayed: no one takes the round.
      match.phase = PHASE_ROUND_END;
      match.phaseFrame = 0;
      match.winReason = 'DRAW';
      match.winnerIndex = -1;
      match.events.push({ type: 'timeUp', winner: -1 });
    } else {
      endRound(match, a.hp > b.hp ? 0 : 1, 'TIME UP');
    }
  }
  return match;
}

/** The match is over and a winner stands. */
export function matchWinner(match) {
  if (match.phase !== PHASE_MATCH_END) return -1;
  return match.winnerIndex;
}
