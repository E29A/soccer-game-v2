// Neon Derby tuning: one screen, full pitch, readable at thumbnail size.
export const W = 1280, H = 800;
export const PITCH = { x: 96, y: 128, w: 1088, h: 572 };
export const GOAL_W = 118;
export const MATCH_SECONDS = 180; // 90 match minutes in three real minutes
export const HOME = { name: 'SOL', full: 'Solar District', shirt: '#ffd21f', trim: '#111827', skin: '#f2b183' };
export const AWAY = { name: 'VIO', full: 'Violet Heights', shirt: '#8b3dff', trim: '#ffffff', skin: '#8d5524' };
// Formation spots as fractions of pitch width/height, home attacking right.
export const FORMATION = [
  { role: 'GK', x: 0.035, y: 0.50, num: 1 },
  { role: 'DF', x: 0.20, y: 0.24, num: 4 },
  { role: 'DF', x: 0.20, y: 0.76, num: 5 },
  { role: 'MF', x: 0.42, y: 0.34, num: 8 },
  { role: 'MF', x: 0.42, y: 0.66, num: 10 },
  { role: 'FW', x: 0.64, y: 0.50, num: 9 },
];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const lerp = (a, b, t) => a + (b - a) * t;
