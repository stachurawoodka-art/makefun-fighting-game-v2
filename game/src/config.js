// Emberfist Arena — shared constants, fighter definitions and the move table.
// Every number here is the single source of truth for both the simulation
// (world.js) and the renderer (render.js), so a balance tweak lands in one place.

export const STAGE = {
  width: 1280,
  height: 800,
  groundY: 648,
  leftBound: 70,
  rightBound: 1210,
  // Fighters may never stand closer than this; they push each other apart.
  minGap: 64,
};

export const MATCH = {
  fps: 60,
  roundTimeSeconds: 60,
  roundsToWin: 2,
  maxMeter: 100,
  specialCost: 50,
  // Passive meter gain per second, so a patient player still earns a special.
  meterTrickle: 1.5,
  hitstopPunch: 4,
  hitstopKick: 6,
  hitstopSpecial: 10,
  introFrames: 70,
  roundEndFrames: 90,
  gravity: 0.9,
  jumpVelocity: 16.5,
};

export const FIGHTER_IDS = ['kip', 'bramble'];

/**
 * Fighter roster. Each fighter has one punch, one kick and one special, all
 * with a distinct reach, damage and recovery, so the match-up plays
 * differently in each direction. Speed is walk speed in px/frame.
 */
export const FIGHTERS = {
  kip: {
    id: 'kip',
    name: 'Kip',
    title: 'the Ember Fox',
    fullName: 'Kip the Ember Fox',
    tagline: 'Fast paws, faster fire.',
    body: '#ff7a2f',
    dark: '#c94f12',
    light: '#ffb347',
    accent: '#ffd23f',
    trim: '#fff3d6',
    speed: 5.4,
    maxHp: 100,
    stats: { speed: 9, power: 6, health: 6 },
    punch: { name: 'Ember Jab', range: 84, damage: 6, startup: 4, active: 4, recover: 9, hitstun: 10, knockback: 3.5 },
    kick: { name: 'Fox Tail Sweep', range: 118, damage: 9, startup: 7, active: 4, recover: 15, hitstun: 14, knockback: 5 },
    special: {
      name: 'Ember Bolt',
      kind: 'projectile',
      range: 430,
      damage: 17,
      startup: 10,
      active: 2,
      recover: 22,
      hitstun: 18,
      knockback: 7,
      projectileSpeed: 10,
    },
  },
  bramble: {
    id: 'bramble',
    name: 'Bramble',
    title: 'the Stone Boar',
    fullName: 'Bramble the Stone Boar',
    tagline: 'Slow hooves, heavy earth.',
    body: '#8d7d6b',
    dark: '#5d5044',
    light: '#b8a88f',
    accent: '#9fe08a',
    trim: '#eef7e6',
    speed: 3.5,
    maxHp: 100,
    stats: { speed: 5, power: 9, health: 8 },
    punch: { name: 'Tusk Hook', range: 92, damage: 8, startup: 5, active: 4, recover: 11, hitstun: 11, knockback: 4.5 },
    kick: { name: 'Boar Charge Kick', range: 134, damage: 11, startup: 8, active: 5, recover: 17, hitstun: 16, knockback: 6.5 },
    special: {
      name: 'Quake Slam',
      kind: 'shockwave',
      range: 300,
      damage: 18,
      startup: 12,
      active: 2,
      recover: 26,
      hitstun: 20,
      knockback: 8,
      projectileSpeed: 7,
    },
  },
};

/** Human-readable move list, shown on the select screen and the HUD footer. */
export function moveList(fighterId) {
  const def = FIGHTERS[fighterId];
  return [
    { key: 'Punch', name: def.punch.name, range: def.punch.range, damage: def.punch.damage },
    { key: 'Kick', name: def.kick.name, range: def.kick.range, damage: def.kick.damage },
    { key: 'Special', name: def.special.name, range: def.special.range, damage: def.special.damage, cost: MATCH.specialCost },
  ];
}

/** The six keyboard bindings, one row per player, shown on every screen. */
export const CONTROLS = {
  p1: [
    { action: 'Move', keys: 'A / D' },
    { action: 'Jump', keys: 'W' },
    { action: 'Block', keys: 'S' },
    { action: 'Punch', keys: 'F' },
    { action: 'Kick', keys: 'G' },
    { action: 'Special', keys: 'H' },
  ],
  p2: [
    { action: 'Move', keys: '← / →' },
    { action: 'Jump', keys: '↑' },
    { action: 'Block', keys: '↓' },
    { action: 'Punch', keys: ',' },
    { action: 'Kick', keys: '.' },
    { action: 'Special', keys: '/' },
  ],
};
