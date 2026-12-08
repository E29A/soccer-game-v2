// World state: players, ball, clock, stats, banners, particles.
import { PITCH, FORMATION, clamp } from './config.js';

export const pitchX = (f) => PITCH.x + f * PITCH.w;
export const pitchY = (f) => PITCH.y + f * PITCH.h;

function makeTeam(side) {
  return FORMATION.map((spot, i) => ({
    side, role: spot.role, num: spot.num, idx: i,
    homeX: pitchX(side === 'home' ? spot.x : 1 - spot.x),
    homeY: pitchY(spot.y),
    x: 0, y: 0, vx: 0, vy: 0, face: side === 'home' ? 0 : Math.PI,
    stamina: 1, kickCd: 0, dive: 0, runPhase: Math.random() * 6,
  }));
}

export const state = {
  players: [...makeTeam('home'), ...makeTeam('away')],
  ball: { x: 640, y: 414, vx: 0, vy: 0, z: 0, vz: 0, owner: null, receiver: null, trail: [] },
  selected: null, score: { home: 0, away: 0 }, clock: 0, phase: 'play',
  banner: '', bannerT: 0, power: 0, charging: false, paused: false,
  stats: { shots: { home: 0, away: 0 }, passes: { home: 0, away: 0 }, possession: { home: 0, away: 0 } },
  particles: [], message: 'Kick off — Solar District to play',
};
state.selected = state.players[5];

export function resetPositions(kickoffSide = 'home') {
  for (const p of state.players) {
    p.x = p.homeX; p.y = p.homeY; p.vx = 0; p.vy = 0; p.dive = 0;
    p.face = p.side === 'home' ? 0 : Math.PI;
  }
  const fw = state.players.find((p) => p.side === kickoffSide && p.role === 'FW');
  fw.x = 640 + (kickoffSide === 'home' ? -26 : 26); fw.y = 414;
  Object.assign(state.ball, { x: 640, y: 414, vx: 0, vy: 0, z: 0, vz: 0, owner: fw, receiver: null, trail: [] });
  state.selected = state.players[5];
}

export function banner(text, seconds = 2.2) {
  state.banner = text; state.bannerT = seconds; state.message = text;
}

export function confetti(x, y, colors) {
  for (let i = 0; i < 130; i++) {
    const a = Math.random() * Math.PI * 2, s = 60 + Math.random() * 300;
    state.particles.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 160,
      life: 1.4 + Math.random(), color: colors[i % colors.length],
      size: 3 + Math.random() * 5, rot: Math.random() * 6,
    });
  }
}

// Deterministic scenes for screenshots (?shot=cover|play|goal|end).
export function setupShot(name) {
  resetPositions('home');
  const P = (side, role) => state.players.find((p) => p.side === side && p.role === role);
  const home = state.players.filter((p) => p.side === 'home');
  const away = state.players.filter((p) => p.side === 'away');
  if (name === 'cover') {
    state.score = { home: 2, away: 1 }; state.clock = 63 * 2;
    const spots = [[150,414],[360,250],[360,580],[560,320],[770,555],[820,400]];
    home.forEach((p, i) => { p.x = spots[i][0]; p.y = spots[i][1]; });
    const aspots = [[1130,414],[930,260],[930,570],[760,300],[790,540],[520,414]];
    away.forEach((p, i) => { p.x = aspots[i][0]; p.y = aspots[i][1]; p.face = Math.PI; });
    const fw = P('home', 'FW');
    Object.assign(state.ball, { x: fw.x + 30, y: fw.y + 8, owner: fw, vx: 0, vy: 0 });
    state.selected = fw; state.power = 0.55; state.charging = true;
    state.stats = { shots: { home: 7, away: 5 }, passes: { home: 84, away: 71 }, possession: { home: 54, away: 46 } };
    state.message = 'No.9 drives at the Violet defence — shot charging';
  } else if (name === 'play') {
    state.score = { home: 1, away: 1 }; state.clock = 38 * 2;
    const mf = state.players[4]; mf.x = 640; mf.y = 470;
    Object.assign(state.ball, { x: 668, y: 478, owner: mf, vx: 0, vy: 0 });
    state.selected = mf;
    state.stats.possession = { home: 51, away: 49 };
    state.message = 'Midfield press — find the yellow passing lane';
  } else if (name === 'goal') {
    state.score = { home: 3, away: 1 }; state.clock = 78 * 2;
    Object.assign(state.ball, { x: 1172, y: 392, owner: null, vx: 0, vy: 0 });
    state.players[11].x = 1110; state.players[11].y = 470; state.players[11].dive = 1;
    state.players[5].x = 1010; state.players[5].y = 380;
    state.stats.possession = { home: 54, away: 46 };
    banner('GOAL! SOLAR DISTRICT 3–1', 99);
    confetti(1120, 414, ['#ffd21f', '#ffffff', '#ff4d8d', '#39d0ff']);
    state.message = 'Top corner — the rooftop crowd erupts';
  } else if (name === 'end') {
    state.score = { home: 3, away: 2 }; state.clock = 180; state.phase = 'end';
    state.stats = { shots: { home: 11, away: 9 }, passes: { home: 128, away: 117 }, possession: { home: 53, away: 47 } };
    banner('FULL TIME', 99);
  }
  for (const p of state.players) p.stamina = clamp(0.55 + ((p.num * 7) % 40) / 100, 0.4, 1);
}
