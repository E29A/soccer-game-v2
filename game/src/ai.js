// Team AI: formation shift, two-man press, goalkeeper angle play, CPU attacks.
import { state } from './world.js';
import { clamp, dist } from './config.js';
import { passBall, shootBall } from './actions.js';

function steer(p, tx, ty, speed, dt) {
  const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
  if (d < 4) { p.vx *= 0.8; p.vy *= 0.8; return; }
  const s = Math.min(speed, d * 4);
  p.vx += (dx / d * s - p.vx) * Math.min(1, dt * 7);
  p.vy += (dy / d * s - p.vy) * Math.min(1, dt * 7);
  p.face = Math.atan2(p.vy, p.vx);
}

export function updateAI(dt, humanControlled) {
  const b = state.ball;
  const ownerSide = b.owner ? b.owner.side : null;
  // Nearest two chasers per side press the ball; everyone else holds shape.
  const chasers = new Set();
  for (const side of ['home', 'away']) {
    if (ownerSide === side) continue;
    state.players.filter((p) => p.side === side && p.role !== 'GK')
      .sort((a, c) => dist(a, b) - dist(c, b)).slice(0, 2)
      .forEach((p) => chasers.add(p));
  }
  for (const p of state.players) {
    if (p === humanControlled) continue;
    p.kickCd = Math.max(0, p.kickCd - dt);
    const shiftX = (b.x - 640) * 0.22, shiftY = (b.y - 414) * 0.16;
    if (p.role === 'GK') {
      const gx = p.side === 'home' ? 128 : 1152;
      const gy = clamp(414 + (b.y - 414) * 0.55, 352, 476);
      steer(p, gx, gy, 260, dt);
      continue;
    }
    if (b.owner === p) {
      // CPU carrier: drive at goal, pass under pressure, shoot in range.
      const goalX = p.side === 'home' ? 1184 : 96;
      const goalDist = Math.abs(goalX - p.x);
      const pressure = Math.min(...state.players.filter((q) => q.side !== p.side).map((q) => dist(q, p)));
      steer(p, goalX, 414 + Math.sin(state.clock * 0.7 + p.num) * 90, 205, dt);
      if (p.kickCd <= 0 && goalDist < 300 && Math.random() < dt * 1.6) {
        shootBall(p, { x: goalX, y: 414 + (Math.random() - 0.5) * 130 }, 0.45 + Math.random() * 0.4);
      } else if (p.kickCd <= 0 && pressure < 78 && Math.random() < dt * 2.4) {
        passBall(p, { x: goalX, y: p.y + (Math.random() - 0.5) * 260 });
      }
      continue;
    }
    if (b.receiver === p) { steer(p, b.x, b.y, 300, dt); continue; }
    if (chasers.has(p)) {
      steer(p, b.x, b.y, 285 * (0.65 + p.stamina * 0.45), dt);
      p.stamina = clamp(p.stamina - dt * 0.028, 0, 1);
      // CPU tackle: close chasers can nick the ball.
      if (b.owner && b.owner.side !== p.side && dist(p, b.owner) < 34 && Math.random() < dt * 1.5) {
        b.owner = p; state.message = `${p.side === 'home' ? 'Solar' : 'Violet'} No.${p.num} wins it back`;
      }
      continue;
    }
    steer(p, p.homeX + shiftX, p.homeY + shiftY, 215, dt);
    p.stamina = clamp(p.stamina + dt * 0.02, 0, 1);
  }
}
