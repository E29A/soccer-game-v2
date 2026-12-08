// Neon Derby entry: human control, ball physics, goals, restarts, clock.
import { PITCH, GOAL_W, MATCH_SECONDS, clamp, dist } from './config.js';
import { state, resetPositions, banner, confetti, setupShot } from './world.js';
import { initInput, keys, mouse, takePress, clearPressed } from './input.js';
import { passBall, shootBall, slideTackle } from './actions.js';
import { updateAI } from './ai.js';
import { render } from './render.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
initInput(canvas);
resetPositions('home');
const shot = new URLSearchParams(location.search).get('shot');
if (shot) setupShot(shot);

function humanPlayer() {
  const b = state.ball;
  if (b.owner && b.owner.side === 'home') { state.selected = b.owner; return b.owner; }
  if (!state.selected || state.selected.role === 'GK') {
    state.selected = state.players.filter((p) => p.side === 'home' && p.role !== 'GK')
      .sort((a, c) => dist(a, b) - dist(c, b))[0];
  }
  return state.selected;
}

function switchPlayer() {
  const cands = state.players.filter((p) => p.side === 'home' && p.role !== 'GK')
    .sort((a, c) => dist(a, state.ball) - dist(c, state.ball));
  state.selected = cands.find((p) => p !== state.selected) || cands[0];
}

function restart(kind, side) {
  const b = state.ball;
  const taker = state.players.find((p) => p.side === side && p.role === 'MF');
  if (kind === 'corner') { b.x = side === 'home' ? PITCH.x + PITCH.w - 8 : PITCH.x + 8; b.y = b.y < 414 ? PITCH.y + 8 : PITCH.y + PITCH.h - 8; }
  if (kind === 'throw') { b.x = clamp(b.x, PITCH.x + 20, PITCH.x + PITCH.w - 20); b.y = b.y < 414 ? PITCH.y + 10 : PITCH.y + PITCH.h - 10; }
  if (kind === 'goalkick') { b.x = side === 'home' ? PITCH.x + 70 : PITCH.x + PITCH.w - 70; b.y = 414; }
  taker.x = b.x + (side === 'home' ? -24 : 24); taker.y = b.y;
  Object.assign(b, { vx: 0, vy: 0, z: 0, vz: 0, owner: taker, receiver: null });
  banner(kind.toUpperCase().replace('GOALKICK', 'GOAL KICK'), 1.4);
  sfx.whistle(1);
}

function goal(scoringSide) {
  state.score[scoringSide]++;
  banner(scoringSide === 'home' ? 'GOAL! SOLAR DISTRICT' : 'GOAL — VIOLET HEIGHTS', 2.6);
  confetti(scoringSide === 'home' ? 1120 : 160, 414,
    scoringSide === 'home' ? ['#ffd21f', '#ffffff', '#ff4d8d'] : ['#8b3dff', '#ffffff', '#39d0ff']);
  sfx.goal(); sfx.whistle(1);
  setTimeout(() => { if (state.phase === 'play') resetPositions(scoringSide === 'home' ? 'away' : 'home'); }, 1800);
  state.ball.owner = null; state.ball.vx *= 0.2; state.ball.vy *= 0.2;
}

function updateBall(dt) {
  const b = state.ball;
  b.trail.push({ x: b.x, y: b.y, z: b.z });
  if (b.trail.length > 9) b.trail.shift();
  if (b.owner) {
    const o = b.owner;
    b.x = o.x + Math.cos(o.face) * 27;
    b.y = o.y + Math.sin(o.face) * 27;
    b.z = 0; b.vx = 0; b.vy = 0;
    state.stats.possession[o.side] += dt;
    return;
  }
  b.x += b.vx * dt; b.y += b.vy * dt;
  b.z = Math.max(0, b.z + b.vz * dt); b.vz -= 520 * dt;
  const friction = Math.pow(0.42, dt);
  b.vx *= friction; b.vy *= friction;
  // Posts.
  for (const px of [PITCH.x, PITCH.x + PITCH.w]) {
    for (const py of [414 - GOAL_W / 2, 414 + GOAL_W / 2]) {
      if (Math.hypot(b.x - px, b.y - py) < 13 && Math.abs(b.vx) > 80) {
        b.vx *= -0.55; b.vy += (b.y < py ? -90 : 90); sfx.post();
        state.message = 'Off the post!';
      }
    }
  }
  // Goalkeeper save: a diving GK in the shot path deflects it.
  for (const gk of state.players.filter((p) => p.role === 'GK')) {
    if (dist(gk, b) < 40 && Math.hypot(b.vx, b.vy) > 260 && b.z < 46) {
      gk.dive = 1;
      b.vx = (gk.side === 'home' ? 1 : -1) * 330;
      b.vy = (b.y < 414 ? -1 : 1) * 260;
      b.receiver = null;
      banner('SAVED!', 1.2);
      return;
    }
  }
  // Reception / interception when the ball slows near a player.
  const speed = Math.hypot(b.vx, b.vy);
  const near = state.players.filter((p) => p.kickCd <= 0 && dist(p, b) < 30 && b.z < 30)
    .sort((a, c) => dist(a, b) - dist(c, b))[0];
  if (near && (speed < 620 || near === b.receiver)) {
    b.owner = near; b.receiver = null; b.vx = 0; b.vy = 0; b.z = 0;
    if (near.side === 'home') state.selected = near;
    return;
  }
  // Goals and out of bounds.
  const inGoalMouth = Math.abs(b.y - 414) < GOAL_W / 2;
  if (b.x > PITCH.x + PITCH.w + 18 && inGoalMouth) return goal('home');
  if (b.x < PITCH.x - 18 && inGoalMouth) return goal('away');
  if (b.y < PITCH.y - 14 || b.y > PITCH.y + PITCH.h + 14) {
    return restart('throw', Math.random() < 0.5 ? 'home' : 'away');
  }
  if (b.x > PITCH.x + PITCH.w + 14) return restart(Math.random() < 0.55 ? 'corner' : 'goalkick', Math.random() < 0.55 ? 'home' : 'away');
  if (b.x < PITCH.x - 14) return restart(Math.random() < 0.55 ? 'corner' : 'goalkick', Math.random() < 0.55 ? 'away' : 'home');
}

function update(dt) {
  state.bannerT = Math.max(0, state.bannerT - dt);
  state.particles = state.particles.filter((pt) => (pt.life -= dt) > 0);
  for (const pt of state.particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 420 * dt; pt.rot += dt * 7; }
  if (takePress('p')) state.paused = !state.paused;
  if (state.paused) { clearPressed(); return; }
  if (state.phase === 'end') {
    if (takePress('r')) {
      state.score = { home: 0, away: 0 }; state.clock = 0; state.phase = 'play';
      state.stats = { shots: { home: 0, away: 0 }, passes: { home: 0, away: 0 }, possession: { home: 0, away: 0 } };
      resetPositions('home'); banner('REMATCH — KICK OFF', 1.6);
    }
    clearPressed(); return;
  }
  state.clock += dt;
  if (state.clock >= MATCH_SECONDS) {
    state.phase = 'end'; banner('FULL TIME', 3); sfx.whistle(3);
  }
  const me = humanPlayer();
  // Human movement.
  let mx = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
  let my = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
  const ml = Math.hypot(mx, my) || 1;
  const sprint = keys.has('shift') && me.stamina > 0.05;
  const speed = (sprint ? 385 : 272) * (0.7 + me.stamina * 0.4);
  if (mx || my) {
    me.vx = mx / ml * speed; me.vy = my / ml * speed;
    me.face = Math.atan2(my, mx);
    if (sprint) me.stamina = clamp(me.stamina - dt * 0.11, 0, 1);
  } else {
    me.vx *= 0.78; me.vy *= 0.78;
    if (state.ball.owner === me) me.face = Math.atan2(mouse.y - me.y, mouse.x - me.x);
    me.stamina = clamp(me.stamina + dt * 0.025, 0, 1);
  }
  me.kickCd = Math.max(0, me.kickCd - dt);
  // Human actions.
  if (takePress('click') && state.ball.owner === me) passBall(me, mouse, false);
  if (takePress('e') && state.ball.owner === me) passBall(me, mouse, true);
  if (takePress('f')) slideTackle(me);
  if (takePress('q') || takePress('tab')) switchPlayer();
  const wantCharge = (keys.has(' ') || mouse.rightDown) && state.ball.owner === me;
  if (wantCharge) {
    state.charging = true;
    state.power = clamp(state.power + dt * 1.25, 0, 1);
  } else if (state.charging) {
    shootBall(me, mouse, Math.max(0.25, state.power));
    state.charging = false; state.power = 0;
  }
  updateAI(dt, me);
  for (const p of state.players) {
    p.x = clamp(p.x + p.vx * dt, 46, 1234);
    p.y = clamp(p.y + p.vy * dt, 92, 736);
    p.dive = Math.max(0, p.dive - dt);
  }
  updateBall(dt);
  clearPressed();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (!shot) update(dt);
  render(ctx);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
