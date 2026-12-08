// Ball actions: leading passes, through balls, charged shots, slide tackles.
import { state, banner } from './world.js';
import { clamp, dist } from './config.js';
import { sfx } from './audio.js';

export function bestPassTarget(p, aim) {
  let best = null, bestScore = -1e9;
  for (const t of state.players) {
    if (t.side !== p.side || t === p || t.role === 'GK') continue;
    const ang = Math.atan2(t.y - p.y, t.x - p.x);
    const aimAng = Math.atan2(aim.y - p.y, aim.x - p.x);
    let diff = Math.abs(ang - aimAng); if (diff > Math.PI) diff = Math.PI * 2 - diff;
    const forward = p.side === 'home' ? t.x - p.x : p.x - t.x;
    const score = -diff * 420 + forward * 0.35 - dist(p, t) * 0.12;
    if (score > bestScore) { bestScore = score; best = t; }
  }
  return best;
}

export function passBall(p, aim, through = false) {
  const b = state.ball;
  if (b.owner !== p) return;
  const target = bestPassTarget(p, aim);
  if (!target) return;
  const lead = through ? 95 : 34;
  const dir = p.side === 'home' ? 1 : -1;
  const tx = target.x + dir * lead, ty = target.y + (target.y - p.y) * 0.08;
  const d = Math.hypot(tx - b.x, ty - b.y);
  const speed = clamp(330 + d * 1.15, 380, 760) * (p.stamina < 0.25 ? 0.82 : 1);
  b.vx = (tx - b.x) / d * speed; b.vy = (ty - b.y) / d * speed;
  b.owner = null; b.receiver = target; b.z = through ? 6 : 0; b.vz = through ? 55 : 0;
  p.kickCd = 0.35; state.stats.passes[p.side]++;
  state.message = through ? `Through ball for No.${target.num}` : `Pass to No.${target.num}`;
  sfx.kick(0.35);
}

export function shootBall(p, aim, power) {
  const b = state.ball;
  if (b.owner !== p) return;
  const goalX = p.side === 'home' ? 1196 : 84;
  const tx = aim ? aim.x : goalX, ty = aim ? aim.y : 414;
  const d = Math.max(30, Math.hypot(tx - b.x, ty - b.y));
  const speed = (560 + power * 620) * (p.stamina < 0.25 ? 0.85 : 1);
  b.vx = (tx - b.x) / d * speed; b.vy = (ty - b.y) / d * speed;
  b.vz = 90 + power * 190; b.z = 2; b.owner = null; b.receiver = null;
  p.kickCd = 0.5; state.stats.shots[p.side]++;
  state.message = power > 0.75 ? 'Rocket of a shot!' : 'Shot on goal';
  sfx.kick(0.4 + power * 0.6);
}

export function slideTackle(p) {
  const b = state.ball;
  p.vx += Math.cos(p.face) * 340; p.vy += Math.sin(p.face) * 340;
  p.stamina = clamp(p.stamina - 0.09, 0, 1);
  sfx.tackle();
  if (b.owner && b.owner.side !== p.side && dist(p, b.owner) < 52) {
    b.owner = p; b.receiver = null; b.vx = 0; b.vy = 0;
    state.message = `Won it back — No.${p.num} steals possession`;
    banner('TACKLE WON', 1.1);
  }
}
