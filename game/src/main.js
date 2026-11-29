// Emberfist Arena — bootstrap and game loop. Owns the screen state machine
// (select → fight → winner), the fixed-timestep loop, hitstop shake, and the
// ?shot= / ?selftest= modes the screenshots and the headless checks use.

import { FIGHTER_IDS, MATCH, STAGE } from './config.js';
import { createMatch, matchWinner, stepMatch, PHASE_FIGHT, PHASE_INTRO, PHASE_MATCH_END, PHASE_ROUND_END } from './world.js';
import { drawBanner, drawFighter, drawHud, drawProjectile, drawStage, Effects } from './render.js';
import { drawSelectScreen, drawWinnerScreen, selectCardRect } from './screens.js';
import { stageShot } from './shots.js';
import { Input } from './input.js';
import { SoundEngine } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const selftest = params.get('selftest') === '1';

const sound = new SoundEngine();
const input = new Input(canvas);
const effects = new Effects();

const game = {
  screen: 'select',
  select: { p1Choice: null, p2Choice: null, hover: -1 },
  match: null,
  time: 0,
  shakeFrames: 0,
  shakePower: 0,
  winnerShown: false,
};

function setStatus(text) {
  statusEl.textContent = text;
}

function startMatch(p1Id, p2Id) {
  game.match = createMatch(p1Id, p2Id);
  game.screen = 'fight';
  game.winnerShown = false;
  sound.ensure();
  sound.startMusic();
  setStatus(`Fight: ${p1Id} versus ${p2Id}. Round 1.`);
}

/** Turn the simulation's event stream into sound and particles. */
function handleEvents(match) {
  for (const event of match.events) {
    if (event.type === 'hit') {
      sound.play(event.special ? 'special' : event.damage >= 9 ? 'kick' : 'punch');
      effects.burst(event.x, event.y, event.special ? '#ffd23f' : '#ffe9a8', event.special ? 26 : 16, event.special ? 7 : 5);
      effects.floater(event.x, event.y - 70, `-${event.damage}`, event.special ? '#ffd23f' : '#ffffff');
      game.shakeFrames = event.special ? 12 : 7;
      game.shakePower = event.special ? 9 : 5;
    } else if (event.type === 'block') {
      sound.play('block');
      effects.burst(event.x, event.y, '#9fd8ff', 8, 3);
      effects.floater(event.x, event.y - 70, 'BLOCK', '#9fd8ff');
    } else if (event.type === 'special') {
      sound.play('special');
    } else if (event.type === 'ko') {
      sound.play('ko');
      game.shakeFrames = 20;
      game.shakePower = 12;
    } else if (event.type === 'jump') {
      sound.play('jump');
    } else if (event.type === 'fight') {
      sound.play('round');
    } else if (event.type === 'roundStart') {
      setStatus(`Round ${event.round} — fight!`);
    }
  }
}

function stepFight() {
  const match = game.match;
  stepMatch(match, input.p1, input.p2);
  handleEvents(match);
  if (match.phase === PHASE_MATCH_END && !game.winnerShown) {
    game.screen = 'winner';
    game.winnerShown = true;
    sound.stopMusic();
    const winner = match.fighters[match.winnerIndex];
    setStatus(`${winner.def.fullName} wins the match ${winner.roundsWon} to ${match.fighters[1 - match.winnerIndex].roundsWon}.`);
  }
}

function updateSelect() {
  const state = game.select;
  // Hover: which card is under the mouse?
  state.hover = -1;
  for (let i = 0; i < FIGHTER_IDS.length; i += 1) {
    const rect = selectCardRect(i);
    if (input.mouse.x >= rect.x && input.mouse.x <= rect.x + rect.w && input.mouse.y >= rect.y && input.mouse.y <= rect.y + rect.h) {
      state.hover = i;
    }
  }
  if (input.mouse.clicked && state.hover >= 0) {
    const picked = FIGHTER_IDS[state.hover];
    sound.ensure();
    sound.play('select');
    if (state.p1Choice === null) {
      state.p1Choice = picked;
    } else if (state.p2Choice === null && picked !== state.p1Choice) {
      state.p2Choice = picked;
      startMatch(state.p1Choice, state.p2Choice);
      return;
    }
  }
  if (input.wasPressed('Enter')) {
    sound.ensure();
    const p1 = state.p1Choice ?? 'kip';
    const p2 = state.p2Choice ?? (p1 === 'kip' ? 'bramble' : 'kip');
    startMatch(p1, p2);
  }
}

function updateWinner() {
  if (input.wasPressed('KeyR')) {
    const match = game.match;
    startMatch(match.fighters[0].def.id, match.fighters[1].def.id);
  } else if (input.wasPressed('KeyC')) {
    game.select = { p1Choice: null, p2Choice: null, hover: -1 };
    game.screen = 'select';
    setStatus('Choose your fighters.');
  }
}

function drawFight() {
  const match = game.match;
  ctx.save();
  if (game.shakeFrames > 0) {
    game.shakeFrames -= 1;
    const power = game.shakePower * (game.shakeFrames / 12);
    ctx.translate((Math.random() - 0.5) * power * 2, (Math.random() - 0.5) * power * 2);
  }
  drawStage(ctx, effects, game.time);
  for (const projectile of match.projectiles) drawProjectile(ctx, projectile);
  for (const fighter of match.fighters) drawFighter(ctx, fighter, game.time);
  effects.drawSparks(ctx);
  effects.drawFloaters(ctx);
  ctx.restore();
  drawHud(ctx, match, game.time);

  if (match.phase === PHASE_INTRO) {
    if (match.phaseFrame < 45) drawBanner(ctx, `ROUND ${match.round}`, 'First to 2 rounds takes the shrine', '#ffd23f');
    else drawBanner(ctx, 'FIGHT!', '', '#ff5a3c');
  } else if (match.phase === PHASE_ROUND_END) {
    if (match.winReason === 'KO') {
      const winner = match.fighters[match.winnerIndex];
      drawBanner(ctx, 'K.O.!', `${winner.def.name} takes round ${match.round}`, '#ff5a3c');
    } else if (match.winReason === 'TIME UP') {
      const winner = match.fighters[match.winnerIndex];
      drawBanner(ctx, 'TIME UP', winner ? `${winner.def.name} takes the round on health` : '', '#ffd23f');
    } else if (match.winReason === 'DRAW') {
      drawBanner(ctx, 'DRAW', 'The round is fought again', '#9fd8ff');
    }
  }
}

function draw() {
  ctx.clearRect(0, 0, STAGE.width, STAGE.height);
  if (game.screen === 'select') {
    drawSelectScreen(ctx, game.select, game.time, effects);
  } else if (game.screen === 'fight') {
    drawFight();
  } else if (game.screen === 'winner') {
    drawWinnerScreen(ctx, game.match, game.time, effects);
  }
}

function frame() {
  game.time += 1;
  effects.update();
  if (input.wasPressed('KeyM')) {
    sound.ensure();
    const muted = sound.toggleMute();
    setStatus(muted ? 'Sound muted.' : 'Sound on.');
  }
  if (game.screen === 'select') updateSelect();
  else if (game.screen === 'fight') stepFight();
  else if (game.screen === 'winner') updateWinner();
  draw();
  input.endFrame();
  requestAnimationFrame(frame);
}

/** Headless check (?selftest=1): play a whole match with scripted bots and report. */
function runSelftest() {
  const empty = { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
  const match = createMatch('kip', 'bramble');
  const problems = [];
  let frames = 0;
  let hits = 0;
  let blocks = 0;
  let specials = 0;
  const maxFrames = 60 * 60 * 4;
  for (frames = 0; frames < maxFrames; frames += 1) {
    const gap = Math.abs(match.fighters[1].x - match.fighters[0].x);
    const makeBot = (index) => {
      const bot = { ...empty };
      const me = match.fighters[index];
      const foe = match.fighters[1 - index];
      if (me.state === 'hit' || me.state === 'blockstun') return bot;
      if (me.meter >= MATCH.specialCost && gap < 380 && frames % 3 === 0) {
        bot.special = true;
        return bot;
      }
      if (gap <= me.def.kick.range) {
        if (Math.floor(frames / 45) % 2 === 0) bot.punch = true;
        else bot.kick = true;
        return bot;
      }
      bot[foe.x > me.x ? 'right' : 'left'] = true;
      return bot;
    };
    stepMatch(match, makeBot(0), makeBot(1));
    for (const event of match.events) {
      if (event.type === 'hit') hits += 1;
      if (event.type === 'block') blocks += 1;
      if (event.type === 'special') specials += 1;
    }
    for (const fighter of match.fighters) {
      if (fighter.hp < 0 || fighter.hp > fighter.def.maxHp) problems.push(`hp out of range: ${fighter.hp}`);
      if (fighter.meter < 0 || fighter.meter > MATCH.maxMeter) problems.push(`meter out of range: ${fighter.meter}`);
      if (fighter.x < STAGE.leftBound - 1 || fighter.x > STAGE.rightBound + 1) problems.push(`x out of bounds: ${fighter.x}`);
    }
    if (match.phase === PHASE_MATCH_END) break;
  }
  const winner = matchWinner(match);
  const result = {
    selftest: problems.length === 0 && winner >= 0 ? 'PASS' : 'FAIL',
    frames,
    phase: match.phase,
    winner,
    winnerName: winner >= 0 ? match.fighters[winner].def.fullName : null,
    score: `${match.fighters[0].roundsWon}-${match.fighters[1].roundsWon}`,
    hits,
    blocks,
    specials,
    problems: problems.slice(0, 5),
  };
  document.title = `selftest ${result.selftest}`;
  setStatus(`SELFTEST ${JSON.stringify(result)}`);
  // Paint one fight frame so the canvas is not blank in the dump.
  game.match = match;
  game.screen = 'fight';
  draw();
  window.__selftest = result;
}

if (selftest) {
  runSelftest();
} else if (shotName) {
  const staged = stageShot(shotName);
  game.screen = staged.screen;
  game.match = staged.match;
  game.select = staged.select ?? { p1Choice: null, p2Choice: null, hover: -1 };
  // Drain the staged match's events into effects once, so sparks show, then
  // age the effects to mid-life: floaters fade in over their first 8 frames,
  // and the repaint loop below only redraws, so the frame stays frozen.
  if (staged.match) handleEvents(staged.match);
  for (let i = 0; i < 8; i += 1) effects.update();
  draw();
  window.__shotReady = true;
  document.title = `shot ${shotName}`;
  setStatus(`Screenshot scene: ${shotName}.`);
  // Keep repainting the same frame so a late screenshot still catches it.
  const repaint = () => {
    draw();
    requestAnimationFrame(repaint);
  };
  requestAnimationFrame(repaint);
} else {
  setStatus('Emberfist Arena — choose your fighters.');
  requestAnimationFrame(frame);
}
