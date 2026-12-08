// Rendering: floodlit rooftop stadium, big readable kits, broadcast HUD.
import { W, H, PITCH, GOAL_W, HOME, AWAY, clamp } from './config.js';
import { state } from './world.js';
import { bestPassTarget } from './actions.js';
import { mouse } from './input.js';

const crowdColors = ['#ffd21f', '#ff4d8d', '#39d0ff', '#ffffff', '#8b3dff', '#ffb86b'];
function seeded(i) { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); }

function drawStands(ctx) {
  ctx.fillStyle = '#0b1026'; ctx.fillRect(0, 0, W, H);
  // Crowd banks top and bottom with bouncing dots.
  for (let i = 0; i < 900; i++) {
    const top = i < 450;
    const x = seeded(i) * W;
    const y = top ? 34 + seeded(i + 99) * 62 : 706 + seeded(i + 99) * 58;
    const bounce = Math.sin(state.clock * 6 + i) * 1.6;
    ctx.fillStyle = crowdColors[i % crowdColors.length];
    ctx.globalAlpha = 0.55 + seeded(i + 7) * 0.45;
    ctx.beginPath(); ctx.arc(x, y + bounce, 3.1, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Floodlight glows.
  for (const [x, y] of [[70, 60], [1210, 60], [70, 740], [1210, 740]]) {
    const g = ctx.createRadialGradient(x, y, 4, x, y, 240);
    g.addColorStop(0, 'rgba(255,250,200,0.5)'); g.addColorStop(1, 'rgba(255,250,200,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 240, y - 240, 480, 480);
    ctx.fillStyle = '#fffbe8'; ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill();
  }
  // Ad boards.
  ctx.fillStyle = '#141b3d'; ctx.fillRect(60, 98, 1160, 26); ctx.fillRect(60, 704, 1160, 26);
  ctx.font = 'bold 17px Arial'; ctx.textAlign = 'center';
  const ads = ['NEON DERBY', 'ROOFTOP CUP', 'SOLAR vs VIOLET', 'NEON DERBY', 'ROOFTOP CUP'];
  ads.forEach((t, i) => {
    ctx.fillStyle = i % 2 ? '#39d0ff' : '#ffd21f';
    ctx.fillText(t, 190 + i * 225, 117);
    ctx.fillStyle = i % 2 ? '#ff4d8d' : '#ffffff';
    ctx.fillText(t, 190 + i * 225, 723);
  });
}

function drawPitch(ctx) {
  const { x, y, w, h } = PITCH;
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 ? '#159947' : '#1db954';
    ctx.fillRect(x + i * w / 12, y, w / 12 + 1, h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 4;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath(); ctx.moveTo(640, y); ctx.lineTo(640, y + h); ctx.stroke();
  ctx.beginPath(); ctx.arc(640, 414, 86, 0, 7); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(640, 414, 6, 0, 7); ctx.fill();
  for (const side of [0, 1]) {
    const gx = side ? x + w : x, dir = side ? -1 : 1;
    ctx.strokeRect(side ? gx - 150 : gx, 414 - 150, 150, 300);
    ctx.strokeRect(side ? gx - 62 : gx, 414 - 78, 62, 156);
    ctx.beginPath(); ctx.arc(gx + dir * 108, 414, 5, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(gx + dir * 150, 414, 62, side ? Math.PI * 0.62 : -Math.PI * 0.38, side ? Math.PI * 1.38 : Math.PI * 0.38); ctx.stroke();
    // Goal frame + net.
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(side ? gx : gx - 30, 414 - GOAL_W / 2, 30, GOAL_W);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6;
    ctx.strokeRect(side ? gx : gx - 30, 414 - GOAL_W / 2, 30, GOAL_W);
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    for (let i = 1; i < 5; i++) {
      ctx.beginPath(); ctx.moveTo(side ? gx : gx - 30, 414 - GOAL_W / 2 + i * GOAL_W / 5);
      ctx.lineTo(side ? gx + 30 : gx, 414 - GOAL_W / 2 + i * GOAL_W / 5); ctx.stroke();
    }
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  }
}

function drawPlayer(ctx, p) {
  const kit = p.side === 'home' ? HOME : AWAY;
  const speed = Math.hypot(p.vx, p.vy);
  p.runPhase += speed * 0.0009;
  // Shadow + selection ring + stamina arc.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(p.x + 4, p.y + 16, 19, 7, 0, 0, 7); ctx.fill();
  if (p === state.selected) {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y, 27, 0, 7); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 42); ctx.lineTo(p.x - 8, p.y - 54); ctx.lineTo(p.x + 8, p.y - 54);
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = p.stamina > 0.3 ? '#7CFC00' : '#ff5252'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(p.x, p.y, 23, Math.PI * 0.75, Math.PI * 0.75 + p.stamina * Math.PI * 1.5); ctx.stroke();
  // Legs in stride.
  const stride = Math.sin(p.runPhase * 6) * clamp(speed / 300, 0, 1) * 10;
  ctx.strokeStyle = '#1f2937'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p.x, p.y + 8); ctx.lineTo(p.x + Math.cos(p.face) * stride - 7, p.y + 24);
  ctx.moveTo(p.x, p.y + 8); ctx.lineTo(p.x - Math.cos(p.face) * stride + 7, p.y + 24);
  ctx.stroke();
  // Shirt with sash, arms, head, number.
  ctx.fillStyle = kit.shirt;
  ctx.beginPath(); ctx.arc(p.x, p.y, 18, 0, 7); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(p.x, p.y, 18, 0, 7); ctx.clip();
  ctx.strokeStyle = kit.trim; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(p.x - 18, p.y + 12); ctx.lineTo(p.x + 18, p.y - 12); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = kit.skin; ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(p.x - 14, p.y + 2); ctx.lineTo(p.x - 22, p.y + 13);
  ctx.moveTo(p.x + 14, p.y + 2); ctx.lineTo(p.x + 22, p.y + 13);
  ctx.stroke();
  ctx.fillStyle = kit.skin; ctx.beginPath(); ctx.arc(p.x, p.y - 15, 9, 0, 7); ctx.fill();
  ctx.fillStyle = '#20140c'; ctx.beginPath(); ctx.arc(p.x, p.y - 19, 8, Math.PI, 7); ctx.fill();
  ctx.font = 'bold 15px Arial'; ctx.textAlign = 'center';
  ctx.lineWidth = 4; ctx.strokeStyle = kit.trim;
  ctx.strokeText(String(p.num), p.x, p.y + 6);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(p.num), p.x, p.y + 6);
  if (p.role === 'GK') {
    ctx.fillStyle = '#39d0ff'; ctx.font = 'bold 11px Arial';
    ctx.fillText('GK', p.x, p.y - 38);
  }
}

function drawBall(ctx) {
  const b = state.ball;
  b.trail.forEach((t, i) => {
    ctx.fillStyle = `rgba(255,255,255,${i / b.trail.length * 0.35})`;
    ctx.beginPath(); ctx.arc(t.x, t.y - t.z, 7, 0, 7); ctx.fill();
  });
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(b.x + 3, b.y + 8, 11, 4, 0, 0, 7); ctx.fill();
  const r = 11 + b.z * 0.05;
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(b.x, b.y - b.z, r, 0, 7); ctx.fill();
  ctx.fillStyle = '#ff4d8d';
  ctx.beginPath(); ctx.arc(b.x, b.y - b.z, r * 0.42, 0, 7); ctx.fill();
  ctx.fillStyle = '#111827';
  for (const a of [0.4, 2.5, 4.6]) {
    ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * r * 0.72, b.y - b.z + Math.sin(a) * r * 0.72, r * 0.24, 0, 7); ctx.fill();
  }
}

function drawHUD(ctx) {
  const mins = Math.min(90, Math.floor(state.clock / 2));
  // Broadcast score bug.
  ctx.fillStyle = 'rgba(7,11,29,0.92)';
  ctx.beginPath(); ctx.roundRect(356, 8, 568, 54, 12); ctx.fill();
  ctx.fillStyle = HOME.shirt; ctx.fillRect(372, 20, 34, 30);
  ctx.fillStyle = AWAY.shirt; ctx.fillRect(874, 20, 34, 30);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 30px Arial'; ctx.textAlign = 'center';
  ctx.fillText(`SOL  ${state.score.home} – ${state.score.away}  VIO`, 640, 45);
  ctx.font = 'bold 24px Arial'; ctx.fillStyle = '#39d0ff';
  ctx.fillText(`${mins}'`, 846, 46);
  // Momentum bar from possession share.
  const total = Math.max(1, state.stats.possession.home + state.stats.possession.away);
  const share = state.stats.possession.home / total;
  ctx.fillStyle = 'rgba(7,11,29,0.92)'; ctx.fillRect(430, 64, 420, 24);
  ctx.fillStyle = AWAY.shirt; ctx.fillRect(440, 76, 400, 8);
  ctx.fillStyle = HOME.shirt; ctx.fillRect(440, 76, 400 * share, 8);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 11px Arial';
  ctx.fillText('MOMENTUM', 640, 74);
  // Message + controls.
  ctx.font = 'bold 19px Arial'; ctx.fillStyle = '#ffffff';
  ctx.fillText(state.message, 640, 762);
  ctx.font = '15px Arial'; ctx.fillStyle = '#c7d2fe';
  ctx.fillText('WASD move · Click pass · E through ball · Hold Space/right-click shoot · Shift sprint · F tackle · Q switch · P pause', 640, 788);
  // Shot power.
  if (state.charging) {
    ctx.fillStyle = 'rgba(0,0,0,0.8)'; ctx.fillRect(490, 734, 300, 16);
    const g = ctx.createLinearGradient(490, 0, 790, 0);
    g.addColorStop(0, '#7CFC00'); g.addColorStop(0.65, '#ffd21f'); g.addColorStop(1, '#ff3131');
    ctx.fillStyle = g; ctx.fillRect(493, 737, 294 * state.power, 10);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px Arial'; ctx.fillText('SHOT', 462, 747);
  }
  if (state.bannerT > 0 && state.banner) {
    ctx.fillStyle = 'rgba(7,11,29,0.78)'; ctx.fillRect(240, 330, 800, 92);
    ctx.fillStyle = '#ffd21f'; ctx.font = 'bold 52px Arial';
    ctx.fillText(state.banner, 640, 392);
  }
  if (state.paused) {
    ctx.fillStyle = 'rgba(7,11,29,0.72)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 56px Arial'; ctx.fillText('PAUSED', 640, 400);
  }
}

function drawEnd(ctx) {
  ctx.fillStyle = 'rgba(7,11,29,0.86)'; ctx.fillRect(290, 180, 700, 430);
  ctx.strokeStyle = '#ffd21f'; ctx.lineWidth = 4; ctx.strokeRect(290, 180, 700, 430);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd21f';
  ctx.font = 'bold 54px Arial'; ctx.fillText('FULL TIME', 640, 262);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 44px Arial';
  ctx.fillText(`SOLAR ${state.score.home} – ${state.score.away} VIOLET`, 640, 330);
  const s = state.stats;
  const total = Math.max(1, s.possession.home + s.possession.away);
  ctx.font = '24px Arial';
  ctx.fillText(`Shots        ${s.shots.home} – ${s.shots.away}`, 640, 398);
  ctx.fillText(`Passes       ${s.passes.home} – ${s.passes.away}`, 640, 442);
  ctx.fillText(`Possession   ${Math.round(s.possession.home / total * 100)}% – ${Math.round(s.possession.away / total * 100)}%`, 640, 486);
  ctx.fillStyle = '#39d0ff'; ctx.font = 'bold 24px Arial';
  ctx.fillText('Press R for a rematch', 640, 556);
}

export function render(ctx) {
  drawStands(ctx);
  drawPitch(ctx);
  // Passing lane preview for the human carrier.
  const b = state.ball;
  if (b.owner && b.owner.side === 'home' && state.phase === 'play') {
    const target = bestPassTarget(b.owner, mouse);
    if (target) {
      ctx.strokeStyle = 'rgba(255,210,31,0.85)'; ctx.lineWidth = 4; ctx.setLineDash([12, 10]);
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(target.x + 30, target.y); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = '#ffd21f'; ctx.beginPath(); ctx.arc(target.x, target.y, 30, 0, 7); ctx.stroke();
    }
  }
  [...state.players].sort((a, c) => a.y - c.y).forEach((p) => drawPlayer(ctx, p));
  drawBall(ctx);
  for (const pt of state.particles) {
    ctx.save(); ctx.translate(pt.x, pt.y); ctx.rotate(pt.rot);
    ctx.fillStyle = pt.color; ctx.fillRect(-pt.size / 2, -pt.size / 2, pt.size, pt.size * 0.6);
    ctx.restore();
  }
  drawHUD(ctx);
  if (state.phase === 'end') drawEnd(ctx);
}
