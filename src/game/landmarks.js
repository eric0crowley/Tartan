// Verified ON-LAND city viewpoints for compass markers, quick travel & Save/Load labels.
// Every coordinate sits strictly outside the river channel (z ∈ [-662, -135]).
export const LANDMARKS = [
  {
    id: 'summit',
    label: 'قله شروع',
    short: 'قله',
    icon: '◈',
    color: '#ffe3b0',
    compass: false,
    pos: [94, 460, 294],
    warp: [94, 460, 294],
    warpYaw: 0,
    warpPitch: 0.85,
  },
  {
    id: 'west',
    label: 'بام‌های غرب',
    short: 'غرب',
    icon: '▲',
    color: '#46e0d4',
    compass: true,
    pos: [-193, 98, 109],
    warp: [-193, 98, 109],
    warpYaw: -0.6,
    warpPitch: 0.25,
  },
  {
    id: 'heart',
    label: 'قلب کلان‌شهر',
    short: 'مرکز',
    icon: '◆',
    color: '#ffd166',
    compass: true,
    pos: [463, 78, 132],
    warp: [463, 78, 132],
    warpYaw: 0.55,
    warpPitch: 0.25,
  },
  {
    id: 'midtown',
    label: 'بلوار مرتفع',
    short: 'مرتفع',
    icon: '═',
    color: '#7ef2c8',
    compass: true,
    pos: [299, 98, 405],
    warp: [299, 98, 405],
    warpYaw: 0.25,
    warpPitch: 0.22,
  },
  {
    id: 'farbank',
    label: 'آن‌سوی پل',
    short: 'پل',
    icon: '∩',
    color: '#ffb088',
    compass: true,
    pos: [444, 62, -685],
    warp: [444, 62, -685],
    warpYaw: Math.PI,
    warpPitch: 0.22,
  },
]

export function nearestDistrict(x, z) {
  let best = LANDMARKS[0]
  let bestD = Infinity
  for (const lm of LANDMARKS) {
    const d = Math.hypot(lm.pos[0] - x, lm.pos[2] - z)
    if (d < bestD) { bestD = d; best = lm }
  }
  return best
}
