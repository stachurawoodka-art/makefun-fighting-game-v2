// Emberfist Arena — the character-select screen and the winner screen.
// Both are drawn on the same canvas as the fight, with the same fighters.

import { CONTROLS, FIGHTERS, FIGHTER_IDS, MATCH, moveList } from './config.js';
import { drawFighter, drawStage, Effects } from './render.js';

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

function statBar(ctx, x, y, w, label, value, color) {
  ctx.font = 'bold 14px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff3d6';
  ctx.fillText(label, x, y + 12);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  roundRectPath(ctx, x + 52, y, w - 52, 14, 7);
  ctx.fill();
  ctx.fillStyle = color;
  roundRectPath(ctx, x + 52, y, (w - 52) * (value / 10), 14, 7);
  ctx.fill();
  ctx.textAlign = 'right';
  ctx.fillText(`${value}/10`, x + w + 34, y + 12);
}

/**
 * One fighter card on the select screen. Returns nothing; the card rect is
 * exported separately so main.js can hit-test mouse clicks.
 */
export function selectCardRect(index) {
  return { x: 90 + index * 560, y: 218, w: 460, h: 380 };
}

function drawFighterCard(ctx, fighterId, index, state, time, effects) {
  const def = FIGHTERS[fighterId];
  const rect = selectCardRect(index);
  const hovered = state.hover === index;
  const pickedByP1 = state.p1Choice === fighterId;
  const pickedByP2 = state.p2Choice === fighterId;
  const picked = pickedByP1 || pickedByP2;

  ctx.save();
  if (hovered && !picked) {
    ctx.shadowColor = def.accent;
    ctx.shadowBlur = 28;
  }
  ctx.fillStyle = picked ? 'rgba(20, 10, 16, 0.92)' : 'rgba(20, 10, 16, 0.78)';
  roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 18);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = picked ? def.accent : hovered ? '#fff3d6' : 'rgba(255, 243, 214, 0.35)';
  ctx.lineWidth = picked ? 4 : 2;
  roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 18);
  ctx.stroke();

  // Portrait: the fighter drawn large, idling on a mini floor. drawFighter
  // places feet at STAGE.groundY, so translate so the card floor sits there,
  // and scale to 0.9 so the ears stay inside the card.
  const fakeFighter = {
    def,
    x: rect.x + rect.w / 2 - 6,
    y: 0,
    state: 'idle',
    stateFrame: 0,
    facing: index === 0 ? 1 : -1,
    meter: 0,
  };
  ctx.save();
  ctx.beginPath();
  ctx.rect(rect.x, rect.y, rect.w, 252);
  ctx.clip();
  const feetX = fakeFighter.x;
  const feetY = rect.y + 246;
  ctx.translate(0, feetY - 648);
  ctx.translate(feetX, feetY);
  ctx.scale(0.9, 0.9);
  ctx.translate(-feetX, -feetY);
  drawFighter(ctx, fakeFighter, time);
  ctx.restore();

  // Name, title, tagline.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 34px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(def.fullName, rect.x + 26, rect.y + 284);
  ctx.font = 'italic 17px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = def.accent;
  ctx.fillText(`“${def.tagline}”`, rect.x + 26, rect.y + 308);

  // Stat bars.
  statBar(ctx, rect.x + 26, rect.y + 322, 300, 'SPEED', def.stats.speed, '#ffd23f');
  statBar(ctx, rect.x + 26, rect.y + 342, 300, 'POWER', def.stats.power, '#ff5a3c');
  statBar(ctx, rect.x + 26, rect.y + 362, 300, 'HEALTH', def.stats.health, '#9fe08a');

  // Pick badges.
  if (pickedByP1) {
    ctx.fillStyle = '#ff5a3c';
    roundRectPath(ctx, rect.x + rect.w - 108, rect.y + 14, 94, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★ P1 PICK', rect.x + rect.w - 61, rect.y + 35);
  }
  if (pickedByP2) {
    ctx.fillStyle = '#3f8cff';
    roundRectPath(ctx, rect.x + 14, rect.y + 14, 94, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★ P2 PICK', rect.x + 61, rect.y + 35);
  }
  ctx.restore();
  void effects;
}

export function drawSelectScreen(ctx, state, time, effects) {
  drawStage(ctx, effects, time);

  // Title block with the named-content counts.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px "Trebuchet MS", Verdana, sans-serif';
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#1a0d08';
  ctx.strokeText('EMBERFIST ARENA', 640, 92);
  const titleGrad = ctx.createLinearGradient(0, 40, 0, 100);
  titleGrad.addColorStop(0, '#fff3d6');
  titleGrad.addColorStop(1, '#ff9a3c');
  ctx.fillStyle = titleGrad;
  ctx.fillText('EMBERFIST ARENA', 640, 92);
  ctx.font = 'bold 19px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('2 FIGHTERS  ·  6 MOVES EACH  ·  2 ULTIMATES  ·  BEST OF 3 ROUNDS  ·  60-SECOND TIMER', 640, 128);
  ctx.font = '17px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#fff3d6';
  const instruction = state.p1Choice === null
    ? 'PLAYER 1 — CLICK YOUR FIGHTER'
    : state.p2Choice === null
      ? 'PLAYER 2 — CLICK YOUR FIGHTER'
      : 'BOTH FIGHTERS CHOSEN — CLICK FIGHT, OR PRESS ENTER';
  ctx.fillText(instruction, 640, 168);
  ctx.restore();

  for (let i = 0; i < FIGHTER_IDS.length; i += 1) {
    drawFighterCard(ctx, FIGHTER_IDS[i], i, state, time, effects);
  }

  // Move lists under the cards.
  ctx.save();
  ctx.textAlign = 'left';
  for (let i = 0; i < FIGHTER_IDS.length; i += 1) {
    const rect = selectCardRect(i);
    const moves = moveList(FIGHTER_IDS[i]);
    ctx.font = 'bold 14px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffd23f';
    ctx.fillText('MOVES', rect.x, rect.y + rect.h + 26);
    ctx.font = '14px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = 'rgba(255, 243, 214, 0.9)';
    moves.forEach((move, j) => {
      const cost = move.cost ? `  ·  ${move.cost} meter` : '';
      ctx.fillText(`${move.key}: ${move.name} — ${move.range}px, ${move.damage} dmg${cost}`, rect.x, rect.y + rect.h + 48 + j * 20);
    });
  }
  ctx.restore();

  // Controls footer.
  ctx.save();
  ctx.fillStyle = 'rgba(20, 10, 16, 0.72)';
  roundRectPath(ctx, 90, 716, 1100, 62, 12);
  ctx.fill();
  ctx.font = 'bold 14px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#fff3d6';
  ctx.textAlign = 'left';
  ctx.fillText('P1 — A/D move · W jump · S block · F punch · G kick · H special', 110, 742);
  ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ block · , punch · . kick · / special', 110, 766);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('ENTER — quick start    M — mute', 1170, 754);
  ctx.restore();
  void CONTROLS;
}

const FEAT_LABELS = {
  flawless: 'FLAWLESS ROUND — took no damage',
  comeback: 'COMEBACK — won the round under 25 HP',
  specialFinish: 'ULTIMATE FINISH — KO with a special',
};

/** The winner screen: who won, the score, feats earned, and what to press. */
export function drawWinnerScreen(ctx, match, time, effects) {
  const winner = match.fighters[match.winnerIndex];
  const loser = match.fighters[1 - match.winnerIndex];
  drawStage(ctx, effects, time);
  ctx.fillStyle = 'rgba(10, 5, 10, 0.55)';
  ctx.fillRect(0, 0, 1280, 800);

  // Winner fighter celebrating on the left, loser KO'd on the right.
  const winPose = { ...winner, state: 'win', stateFrame: 0, x: 380, y: 0 };
  const koPose = { ...loser, state: 'ko', stateFrame: 0, x: 940, y: 0 };
  drawFighter(ctx, winPose, time);
  drawFighter(ctx, koPose, time);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 72px "Trebuchet MS", Verdana, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#1a0d08';
  ctx.strokeText(`${winner.def.name.toUpperCase()} WINS!`, 640, 150);
  const grad = ctx.createLinearGradient(0, 90, 0, 160);
  grad.addColorStop(0, '#fff3d6');
  grad.addColorStop(1, winner.def.accent);
  ctx.fillStyle = grad;
  ctx.fillText(`${winner.def.name.toUpperCase()} WINS!`, 640, 150);

  ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#fff3d6';
  ctx.fillText(`${winner.roundsWon} — ${loser.roundsWon}`, 640, 205);
  ctx.font = '17px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = 'rgba(255, 243, 214, 0.85)';
  ctx.fillText(`${winner.def.fullName} takes the Ember Shrine — ${winner.damageDealt} damage dealt`, 640, 238);

  // Feats panel.
  const feats = match.feats[match.winnerIndex];
  const earned = Object.keys(FEAT_LABELS).filter((key) => feats[key]);
  ctx.fillStyle = 'rgba(20, 10, 16, 0.8)';
  roundRectPath(ctx, 390, 300, 500, 66 + earned.length * 30, 14);
  ctx.fill();
  ctx.strokeStyle = winner.def.accent;
  ctx.lineWidth = 2;
  roundRectPath(ctx, 390, 300, 500, 66 + earned.length * 30, 14);
  ctx.stroke();
  ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('★ FEATS EARNED', 640, 334);
  ctx.font = '17px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  earned.forEach((key, i) => {
    ctx.fillStyle = '#fff3d6';
    ctx.fillText(`✓  ${FEAT_LABELS[key]}`, 420, 366 + i * 30);
  });
  if (earned.length === 0) {
    ctx.fillStyle = 'rgba(255, 243, 214, 0.7)';
    ctx.fillText('No feats this match — win a round flawless,', 420, 366);
    ctx.fillText('from under 25 HP, or with an ultimate to earn one.', 420, 394);
  }

  ctx.textAlign = 'center';
  ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#fff3d6';
  ctx.fillText('R — REMATCH      C — CHANGE FIGHTERS', 640, 706);
  ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = 'rgba(255, 243, 214, 0.7)';
  ctx.fillText('2 fighters · 6 moves each · 2 ultimates · best of 3 · 60-second rounds', 640, 738);
  ctx.restore();
  void MATCH;
}
