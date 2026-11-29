// Emberfist Arena — everything the fight looks like: the dusk dojo stage,
// the two code-drawn fighters, hit sparks, floating damage numbers, the HUD
// and the round banners. No images anywhere; every pixel is drawn here.

import { FIGHTERS, MATCH, STAGE } from './config.js';
import { makeRng, rangeFloat } from './rng.js';

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 800;

/** Short-lived hit sparks and floating damage numbers. */
export class Effects {
  constructor() {
    this.sparks = [];
    this.floaters = [];
    this.embers = [];
    const rng = makeRng(20261129);
    for (let i = 0; i < 42; i += 1) {
      this.embers.push({
        x: rangeFloat(rng, 0, STAGE.width),
        y: rangeFloat(rng, 80, STAGE.groundY),
        size: rangeFloat(rng, 1.5, 4),
        speed: rangeFloat(rng, 0.2, 0.7),
        drift: rangeFloat(rng, -0.25, 0.25),
        phase: rangeFloat(rng, 0, Math.PI * 2),
      });
    }
  }

  burst(x, y, color, count, power) {
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const speed = power * (0.5 + Math.random() * 0.8);
      this.sparks.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1,
        life: 14 + Math.floor(Math.random() * 10),
        age: 0,
        color,
        size: 3 + Math.random() * 3,
      });
    }
  }

  floater(x, y, text, color) {
    this.floaters.push({ x, y, text, color, age: 0, life: 50 });
  }

  update() {
    for (const spark of this.sparks) {
      spark.x += spark.vx;
      spark.y += spark.vy;
      spark.vy += 0.25;
      spark.age += 1;
    }
    this.sparks = this.sparks.filter((s) => s.age < s.life);
    for (const floater of this.floaters) {
      floater.y -= 1.1;
      floater.age += 1;
    }
    this.floaters = this.floaters.filter((f) => f.age < f.life);
    for (const ember of this.embers) {
      ember.y -= ember.speed;
      ember.x += ember.drift + Math.sin(ember.phase + ember.y * 0.02) * 0.3;
      if (ember.y < 60) {
        ember.y = STAGE.groundY - 10;
        ember.x = Math.random() * STAGE.width;
      }
    }
  }

  drawSparks(ctx) {
    for (const spark of this.sparks) {
      ctx.globalAlpha = 1 - spark.age / spark.life;
      ctx.fillStyle = spark.color;
      ctx.beginPath();
      ctx.arc(spark.x, spark.y, spark.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawFloaters(ctx) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const floater of this.floaters) {
      const fade = floater.age < 8 ? floater.age / 8 : 1 - (floater.age - 8) / (floater.life - 8);
      ctx.globalAlpha = Math.max(0, fade);
      ctx.font = 'bold 34px "Trebuchet MS", Verdana, sans-serif';
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#1a0d08';
      ctx.strokeText(floater.text, floater.x, floater.y);
      ctx.fillStyle = floater.color;
      ctx.fillText(floater.text, floater.x, floater.y);
    }
    ctx.globalAlpha = 1;
  }
}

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

/** The dusk dojo: gradient sky, low sun, torii gate, paper lanterns, planks. */
export function drawStage(ctx, effects, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, STAGE.groundY);
  sky.addColorStop(0, '#241536');
  sky.addColorStop(0.45, '#6b2d4d');
  sky.addColorStop(0.75, '#c65a3a');
  sky.addColorStop(1, '#f08a3c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, STAGE.width, STAGE.groundY + 2);

  // Low sun with a warm halo.
  const sunX = 640;
  const sunY = 430;
  const halo = ctx.createRadialGradient(sunX, sunY, 20, sunX, sunY, 190);
  halo.addColorStop(0, 'rgba(255, 214, 130, 0.9)');
  halo.addColorStop(0.4, 'rgba(255, 150, 80, 0.35)');
  halo.addColorStop(1, 'rgba(255, 150, 80, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 62, 0, Math.PI * 2);
  ctx.fill();

  // Distant hills.
  ctx.fillStyle = '#4a2547';
  ctx.beginPath();
  ctx.moveTo(0, 560);
  ctx.quadraticCurveTo(220, 470, 460, 545);
  ctx.quadraticCurveTo(700, 610, 940, 540);
  ctx.quadraticCurveTo(1120, 490, 1280, 555);
  ctx.lineTo(1280, STAGE.groundY);
  ctx.lineTo(0, STAGE.groundY);
  ctx.closePath();
  ctx.fill();

  drawTorii(ctx, 640, 560, 1.0);
  drawTorii(ctx, 150, 585, 0.55);
  drawTorii(ctx, 1130, 585, 0.55);

  // Paper lanterns hanging from the gate beams.
  drawLantern(ctx, 520, 470, time, 0);
  drawLantern(ctx, 760, 470, time, 1.3);

  // Wooden floor with perspective planks.
  const floor = ctx.createLinearGradient(0, STAGE.groundY, 0, STAGE.height);
  floor.addColorStop(0, '#7a4a28');
  floor.addColorStop(1, '#3d2412');
  ctx.fillStyle = floor;
  ctx.fillRect(0, STAGE.groundY, STAGE.width, STAGE.height - STAGE.groundY);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i += 1) {
    const y = STAGE.groundY + 8 + i * 25;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(STAGE.width, y);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255, 200, 120, 0.12)';
  ctx.beginPath();
  ctx.moveTo(0, STAGE.groundY + 2);
  ctx.lineTo(STAGE.width, STAGE.groundY + 2);
  ctx.stroke();

  // Drifting embers.
  for (const ember of effects.embers) {
    const twinkle = 0.5 + 0.5 * Math.sin(time * 0.05 + ember.phase);
    ctx.globalAlpha = 0.35 + 0.55 * twinkle;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(ember.x, ember.y, ember.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawTorii(ctx, x, baseY, scale) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#2a1420';
  // Pillars.
  ctx.fillRect(-150, -190, 22, 190);
  ctx.fillRect(128, -190, 22, 190);
  // Top beam (kasagi) with upturned ends.
  ctx.beginPath();
  ctx.moveTo(-185, -215);
  ctx.quadraticCurveTo(0, -245, 185, -215);
  ctx.lineTo(175, -188);
  ctx.quadraticCurveTo(0, -212, -175, -188);
  ctx.closePath();
  ctx.fill();
  // Second beam.
  ctx.fillRect(-150, -168, 300, 16);
  // Centre plaque.
  ctx.fillRect(-16, -168, 32, 58);
  ctx.restore();
}

function drawLantern(ctx, x, y, time, phase) {
  const sway = Math.sin(time * 0.03 + phase) * 4;
  ctx.save();
  ctx.translate(x + sway, y);
  ctx.strokeStyle = '#1a0d08';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -42);
  ctx.lineTo(0, -18);
  ctx.stroke();
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
  glow.addColorStop(0, 'rgba(255, 190, 90, 0.55)');
  glow.addColorStop(1, 'rgba(255, 190, 90, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-48, -48, 96, 96);
  ctx.fillStyle = '#ff5a3c';
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a0d08';
  ctx.fillRect(-14, -30, 28, 6);
  ctx.fillRect(-14, 24, 28, 6);
  ctx.restore();
}

function drawShadow(ctx, x, y, width) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(x, STAGE.groundY + 6, width, 12, 0, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * One fighter, drawn procedurally. The pose comes from the simulation state,
 * so the picture on screen is always exactly what the rules say is happening.
 */
export function drawFighter(ctx, fighter, time) {
  const def = fighter.def;
  const x = fighter.x;
  const feetY = STAGE.groundY - fighter.y;
  const bob = fighter.state === 'idle' ? Math.sin(time * 0.06 + fighter.x) * 3 : 0;
  const isKip = def.id === 'kip';

  ctx.save();
  ctx.translate(x, feetY);
  if (fighter.state === 'ko') {
    // Lying flat on the floor, stars circling, shadow grounding the body.
    drawShadow(ctx, 0, 6, isKip ? 110 : 120);
    ctx.translate(0, -18);
    ctx.rotate(fighter.facing * -Math.PI / 2 * 0.92);
    ctx.translate(0, -6);
    drawBody(ctx, fighter, def, time, bob, true);
    ctx.restore();
    ctx.save();
    ctx.translate(x, feetY - 130);
    ctx.fillStyle = '#ffd23f';
    for (let i = 0; i < 3; i += 1) {
      const angle = time * 0.08 + (i * Math.PI * 2) / 3;
      const sx = Math.cos(angle) * 34;
      const sy = Math.sin(angle) * 12 - 10;
      ctx.beginPath();
      ctx.arc(sx, sy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  drawShadow(ctx, 0, 6, isKip ? 62 : 78);
  ctx.scale(fighter.facing, 1);
  drawBody(ctx, fighter, def, time, bob, false);
  ctx.restore();
}

function drawBody(ctx, fighter, def, time, bob, lying) {
  const isKip = def.id === 'kip';
  const lean = fighter.state === 'hit' ? -0.22 : fighter.state === 'punch' || fighter.state === 'kick' ? 0.16 : fighter.state === 'block' ? 0.08 : 0;
  const crouch = fighter.state === 'block' ? 14 : fighter.state === 'special' ? -4 : 0;
  const stateFrame = fighter.stateFrame;

  ctx.save();
  ctx.translate(0, -bob + crouch);
  ctx.rotate(lean);

  // Tail (behind the body).
  ctx.strokeStyle = def.dark;
  ctx.lineWidth = isKip ? 16 : 12;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (isKip) {
    const wag = Math.sin(time * 0.09) * 10;
    ctx.moveTo(-18, -95);
    ctx.quadraticCurveTo(-62, -110 + wag, -72, -70 + wag);
    ctx.stroke();
    ctx.strokeStyle = def.accent;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-58, -82 + wag);
    ctx.quadraticCurveTo(-68, -78 + wag, -72, -70 + wag);
    ctx.stroke();
  } else {
    ctx.moveTo(-20, -100);
    ctx.quadraticCurveTo(-44, -96, -40, -72);
    ctx.stroke();
  }

  // Legs.
  ctx.strokeStyle = def.dark;
  ctx.lineWidth = isKip ? 15 : 20;
  ctx.lineCap = 'round';
  const walkSwing = fighter.state === 'walk' ? Math.sin(time * 0.35) * 22 : 0;
  const jumpPose = fighter.state === 'jump';
  if (fighter.state === 'kick') {
    // Front leg extended, back leg planted.
    ctx.beginPath();
    ctx.moveTo(-8, -78);
    ctx.lineTo(-16, 0);
    ctx.stroke();
    ctx.strokeStyle = def.body;
    ctx.lineWidth = isKip ? 13 : 18;
    ctx.beginPath();
    ctx.moveTo(8, -78);
    const reach = Math.min(1, stateFrame / 4) * 78;
    ctx.lineTo(8 + reach, -58 - Math.min(1, stateFrame / 4) * 22);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-10, -78);
    ctx.lineTo(-16 + walkSwing, jumpPose ? -34 : 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(10, -78);
    ctx.lineTo(16 - walkSwing, jumpPose ? -30 : 0);
    ctx.stroke();
  }

  // Torso.
  ctx.fillStyle = def.body;
  roundRectPath(ctx, isKip ? -30 : -38, -168, isKip ? 60 : 76, 96, 22);
  ctx.fill();
  ctx.fillStyle = def.light;
  ctx.beginPath();
  ctx.ellipse(8, -118, isKip ? 18 : 24, 34, 0, 0, Math.PI * 2);
  ctx.fill();

  // Arms.
  const armColor = def.body;
  ctx.strokeStyle = armColor;
  ctx.lineWidth = isKip ? 13 : 17;
  ctx.lineCap = 'round';
  if (fighter.state === 'punch') {
    const reach = Math.min(1, stateFrame / 3) * 66;
    ctx.beginPath();
    ctx.moveTo(14, -150);
    ctx.lineTo(14 + reach, -148);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-12, -148);
    ctx.lineTo(-26, -118);
    ctx.stroke();
    // Fist.
    ctx.fillStyle = def.trim;
    ctx.beginPath();
    ctx.arc(14 + reach, -148, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (fighter.state === 'block') {
    ctx.beginPath();
    ctx.moveTo(12, -152);
    ctx.lineTo(34, -128);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-10, -152);
    ctx.lineTo(30, -112);
    ctx.stroke();
  } else if (fighter.state === 'special') {
    const glowPulse = 0.6 + 0.4 * Math.sin(time * 0.3);
    ctx.globalAlpha = glowPulse;
    ctx.strokeStyle = def.accent;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(24, -140, 26 + glowPulse * 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = armColor;
    ctx.lineWidth = isKip ? 13 : 17;
    ctx.beginPath();
    ctx.moveTo(14, -150);
    ctx.lineTo(46, -142);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-12, -150);
    ctx.lineTo(40, -126);
    ctx.stroke();
  } else if (fighter.state === 'win') {
    const wave = Math.sin(time * 0.18) * 10;
    ctx.beginPath();
    ctx.moveTo(14, -150);
    ctx.lineTo(34, -205 + wave);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-12, -150);
    ctx.lineTo(-32, -205 - wave);
    ctx.stroke();
  } else if (fighter.state === 'hit') {
    ctx.beginPath();
    ctx.moveTo(14, -150);
    ctx.lineTo(40, -190);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-12, -150);
    ctx.lineTo(-36, -186);
    ctx.stroke();
  } else {
    const guardBob = Math.sin(time * 0.07) * 3;
    ctx.beginPath();
    ctx.moveTo(14, -150);
    ctx.lineTo(34, -128 + guardBob);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-12, -150);
    ctx.lineTo(28, -112 + guardBob);
    ctx.stroke();
  }

  // Head.
  const headY = -196;
  ctx.fillStyle = def.body;
  ctx.beginPath();
  ctx.arc(6, headY, isKip ? 34 : 38, 0, Math.PI * 2);
  ctx.fill();

  if (isKip) {
    // Fox ears.
    ctx.fillStyle = def.body;
    ctx.beginPath();
    ctx.moveTo(-16, -218);
    ctx.lineTo(-26, -258);
    ctx.lineTo(2, -232);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(16, -222);
    ctx.lineTo(32, -256);
    ctx.lineTo(38, -224);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.moveTo(-18, -224);
    ctx.lineTo(-23, -246);
    ctx.lineTo(-4, -230);
    ctx.closePath();
    ctx.fill();
    // Snout.
    ctx.fillStyle = def.light;
    ctx.beginPath();
    ctx.ellipse(32, -188, 16, 10, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2a1420';
    ctx.beginPath();
    ctx.arc(46, -190, 4, 0, Math.PI * 2);
    ctx.fill();
    // Eyes: amber with a star glint.
    drawEye(ctx, 16, -202, '#ffb020');
    drawEye(ctx, 34, -202, '#ffb020');
    // Hair tuft.
    ctx.strokeStyle = def.accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -228);
    ctx.quadraticCurveTo(10, -244, 24, -236);
    ctx.stroke();
  } else {
    // Boar ears and mane.
    ctx.fillStyle = def.dark;
    ctx.beginPath();
    ctx.moveTo(-24, -214);
    ctx.lineTo(-34, -238);
    ctx.lineTo(-8, -226);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(22, -220);
    ctx.lineTo(36, -240);
    ctx.lineTo(38, -218);
    ctx.closePath();
    ctx.fill();
    // Mane spikes down the back.
    ctx.fillStyle = def.dark;
    for (let i = 0; i < 4; i += 1) {
      const my = -226 + i * 18;
      ctx.beginPath();
      ctx.moveTo(-28, my);
      ctx.lineTo(-48, my + 8);
      ctx.lineTo(-28, my + 16);
      ctx.closePath();
      ctx.fill();
    }
    // Big snout.
    ctx.fillStyle = def.light;
    ctx.beginPath();
    ctx.ellipse(30, -184, 20, 14, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2a1420';
    ctx.beginPath();
    ctx.arc(28, -186, 2.5, 0, Math.PI * 2);
    ctx.arc(38, -184, 2.5, 0, Math.PI * 2);
    ctx.fill();
    // Tusks.
    ctx.strokeStyle = '#fff8e6';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(18, -172);
    ctx.quadraticCurveTo(28, -156, 42, -162);
    ctx.stroke();
    // Eyes: small, determined.
    drawEye(ctx, 8, -204, '#cfe8a8');
    drawEye(ctx, 28, -204, '#cfe8a8');
  }

  // Special-ready aura.
  if (fighter.meter >= MATCH.specialCost && fighter.state !== 'ko') {
    ctx.globalAlpha = 0.25 + 0.15 * Math.sin(time * 0.12);
    ctx.strokeStyle = def.accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(6, -120, 108, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  void lying;
  ctx.restore();
}

function drawEye(ctx, x, y, color) {
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x, y, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x + 1, y, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a0d08';
  ctx.beginPath();
  ctx.arc(x + 1, y, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x - 1, y - 2, 1.6, 0, Math.PI * 2);
  ctx.fill();
}

export function drawProjectile(ctx, projectile) {
  ctx.save();
  if (projectile.kind === 'projectile') {
    // Fireball with a trailing flame, drawn big and dark-outlined so it
    // reads even against the bright sun.
    const direction = Math.sign(projectile.vx) || 1;
    for (let i = 3; i >= 1; i -= 1) {
      ctx.fillStyle = `rgba(255, ${110 - i * 15}, 20, ${0.55 - i * 0.1})`;
      ctx.beginPath();
      ctx.arc(projectile.x - direction * i * 24, projectile.y + i * 4, 18 - i * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    const glow = ctx.createRadialGradient(projectile.x, projectile.y, 6, projectile.x, projectile.y, 74);
    glow.addColorStop(0, 'rgba(255, 230, 140, 0.95)');
    glow.addColorStop(0.35, 'rgba(255, 120, 30, 0.75)');
    glow.addColorStop(1, 'rgba(255, 80, 20, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(projectile.x, projectile.y, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff7cc';
    ctx.beginPath();
    ctx.arc(projectile.x, projectile.y, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff4d00';
    ctx.beginPath();
    ctx.arc(projectile.x, projectile.y, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7a1e00';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(projectile.x, projectile.y, 20, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Quake shockwave: cracked earth ring racing along the floor.
    ctx.strokeStyle = projectile.color;
    ctx.lineWidth = 10;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(projectile.x, STAGE.groundY + 4, 34, Math.PI, 0);
    ctx.stroke();
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(projectile.x, STAGE.groundY + 4, 52, Math.PI, 0);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#5d5044';
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(projectile.x + i * 14, STAGE.groundY + 2);
      ctx.lineTo(projectile.x + i * 14 + 6, STAGE.groundY - 16 - Math.abs(i) * -4);
      ctx.lineTo(projectile.x + i * 14 + 12, STAGE.groundY + 2);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function healthBarPath(ctx, x, y, w, h, flip) {
  const slant = 14;
  ctx.beginPath();
  if (flip) {
    ctx.moveTo(x + slant, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w - slant, y + h);
    ctx.lineTo(x, y + h);
  } else {
    ctx.moveTo(x, y);
    ctx.lineTo(x + w - slant, y);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x + slant, y + h);
  }
  ctx.closePath();
}

function drawHealthBar(ctx, x, y, w, h, ratio, flip, color) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 6, 12, 0.75)';
  healthBarPath(ctx, x, y, w, h, flip);
  ctx.fill();
  if (ratio > 0) {
    const fillW = Math.max(0, (w - 8) * ratio);
    const fx = flip ? x + w - 4 - fillW : x + 4;
    const grad = ctx.createLinearGradient(fx, y, fx + fillW, y);
    grad.addColorStop(0, color);
    grad.addColorStop(1, '#ffe9a8');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.rect(fx, y + 4, fillW, h - 8);
    ctx.fill();
  }
  ctx.strokeStyle = '#fff3d6';
  ctx.lineWidth = 2;
  healthBarPath(ctx, x, y, w, h, flip);
  ctx.stroke();
  ctx.restore();
}

function drawMeterBar(ctx, x, y, w, h, ratio, flip, color) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 6, 12, 0.75)';
  roundRectPath(ctx, x, y, w, h, 6);
  ctx.fill();
  if (ratio > 0) {
    const fillW = (w - 4) * ratio;
    const fx = flip ? x + w - 2 - fillW : x + 2;
    ctx.fillStyle = color;
    roundRectPath(ctx, fx, y + 2, fillW, h - 4, 4);
    ctx.fill();
  }
  if (ratio >= MATCH.specialCost / MATCH.maxMeter) {
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(Date.now() * 0.008);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    roundRectPath(ctx, x, y, w, h, 6);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawRoundPips(ctx, cx, y, won, color) {
  for (let i = 0; i < MATCH.roundsToWin; i += 1) {
    ctx.beginPath();
    ctx.arc(cx + i * 26, y, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < won ? color : 'rgba(255, 255, 255, 0.18)';
    ctx.fill();
    ctx.strokeStyle = '#fff3d6';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

/** The full HUD: names, health, meter, timer, round pips, combo, move list. */
export function drawHud(ctx, match, time) {
  const [p1, p2] = match.fighters;
  ctx.textBaseline = 'alphabetic';

  // Names.
  ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff3d6';
  ctx.fillText(`P1 · ${p1.def.fullName}`, 48, 44);
  ctx.textAlign = 'right';
  ctx.fillText(`${p2.def.fullName} · P2`, 1232, 44);

  // Health bars.
  drawHealthBar(ctx, 48, 56, 480, 26, p1.hp / p1.def.maxHp, false, '#ff5a3c');
  drawHealthBar(ctx, 752, 56, 480, 26, p2.hp / p2.def.maxHp, true, '#ff5a3c');

  // Meter bars with labels.
  ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = p1.meter >= MATCH.specialCost ? '#ffd23f' : '#d8c8b8';
  ctx.fillText(p1.meter >= MATCH.specialCost ? '★ SPECIAL READY — H' : `SPECIAL ${Math.floor(p1.meter)}/50`, 48, 104);
  ctx.textAlign = 'right';
  ctx.fillStyle = p2.meter >= MATCH.specialCost ? '#ffd23f' : '#d8c8b8';
  ctx.fillText(p2.meter >= MATCH.specialCost ? '★ SPECIAL READY — /' : `SPECIAL ${Math.floor(p2.meter)}/50`, 1232, 104);
  drawMeterBar(ctx, 48, 110, 240, 12, p1.meter / MATCH.maxMeter, false, p1.def.accent);
  drawMeterBar(ctx, 992, 110, 240, 12, p2.meter / MATCH.maxMeter, true, p2.def.accent);

  // Timer.
  const seconds = Math.max(0, Math.ceil(match.roundTimerFrames / MATCH.fps));
  ctx.fillStyle = seconds <= 10 ? '#ff5a3c' : '#1a0d08';
  ctx.beginPath();
  ctx.arc(640, 76, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.font = 'bold 34px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = seconds <= 10 ? '#fff' : '#ffd23f';
  ctx.fillText(String(seconds), 640, 88);

  // Round pips and round label.
  drawRoundPips(ctx, 566, 132, p1.roundsWon, p1.def.accent);
  drawRoundPips(ctx, 688, 132, p2.roundsWon, p2.def.accent);
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#fff3d6';
  ctx.fillText(`ROUND ${match.round}  ·  BEST OF 3`, 640, 164);

  // Combo counters.
  ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
  if (p1.combo >= 2) {
    ctx.textAlign = 'left';
    ctx.fillStyle = p1.def.accent;
    ctx.fillText(`${p1.combo} HITS!`, 48, 190);
  }
  if (p2.combo >= 2) {
    ctx.textAlign = 'right';
    ctx.fillStyle = p2.def.accent;
    ctx.fillText(`${p2.combo} HITS!`, 1232, 190);
  }

  // Footer: move list with ranges, and the stage name.
  ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255, 243, 214, 0.85)';
  const p1Moves = `${p1.def.punch.name} ${p1.def.punch.range}px · ${p1.def.kick.name} ${p1.def.kick.range}px · ${p1.def.special.name} ${p1.def.special.range}px`;
  ctx.fillText(`P1  ${p1Moves}`, 48, 772);
  ctx.textAlign = 'right';
  const p2Moves = `${p2.def.punch.name} ${p2.def.punch.range}px · ${p2.def.kick.name} ${p2.def.kick.range}px · ${p2.def.special.name} ${p2.def.special.range}px`;
  ctx.fillText(`${p2Moves}  P2`, 1232, 772);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255, 243, 214, 0.6)';
  ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('EMBER SHRINE · DUSK DOJO', 640, 772);
  void time;
}

/** Big centre banner for ROUND / FIGHT / K.O. / TIME UP / DRAW. */
export function drawBanner(ctx, text, subtext, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 96px "Trebuchet MS", Verdana, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#1a0d08';
  ctx.strokeText(text, 640, 330);
  const grad = ctx.createLinearGradient(0, 280, 0, 380);
  grad.addColorStop(0, '#fff3d6');
  grad.addColorStop(1, color);
  ctx.fillStyle = grad;
  ctx.fillText(text, 640, 330);
  if (subtext) {
    ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(subtext, 640, 410);
    ctx.fillStyle = '#fff3d6';
    ctx.fillText(subtext, 640, 410);
  }
  ctx.restore();
}

export function fighterById(id) {
  return FIGHTERS[id];
}
