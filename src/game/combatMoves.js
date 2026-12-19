// Contact and chain frames, in seconds of the actual TRMOCP01 clips. Wind-up
// and recovery overlap the next input; only contact can score a hit.
const light = (at, link, { lead = 0, height = 1.05, range = 2.45, damage = 28 } = {}) =>
  ({ at, link, lead, height, range, damage, rate: 1.55 })

const attacks = {
  punch: light(0.44, 0.62, { height: 0.94, range: 2.2 }),
  kick: light(0.57, 0.75, { height: 1.14 }),
  kick_push: light(0.86, 1.04, { lead: 0.18, height: 1.08, damage: 32 }),
  kick_low: light(0.62, 0.80, { lead: 0.10, height: 0.68 }),
  kick_hi: light(0.48, 0.68, { height: 1.42 }),
  kick_spin: { ...light(1.44, 1.71, { lead: 0.70, height: 0.82, range: 3.25, damage: 62 }), area: true, heavy: true, finisher: true },
  kick_run: { ...light(0.40, 0.66, { height: 1.10, range: 2.75, damage: 36 }), rise: 1.6 },
  kick_jump: { ...light(0.36, 0.65, { height: 1.40, range: 2.70, damage: 38 }), rise: 2.1 },
  helicopter: { at: 0.45, link: 0.78, rate: 1.4, height: 0.74, range: 3.15, damage: 57, area: true, heavy: true },
  hulk_smash: { at: 1.58, link: 1.94, lead: 0.38, rate: 1.65, height: 0.27, range: 3.6, damage: 75, area: true, heavy: true, ground: true },
  punch_heavy: { at: 0.72, link: 1.02, lead: 0.17, rate: 1.5, height: 1.20, range: 2.6, damage: 55, heavy: true },
  kipup: { at: 0.74, link: 1.03, rate: 1.45, height: 0.62, range: 2.1, damage: 34, heavy: true },
  dive_maxpayne: { at: 0.77, link: 1.17, lead: 0.24, rate: 1.48, height: 0.96, range: 2.7, damage: 43, rise: 2.1, dive: true },
  land_3pt: { at: 0, link: 0, height: 0, range: 3.0, damage: 52, area: true, heavy: true, ground: true },
}

// Drawer previews of a move use the uncut clip and do not change the match.
const liveKinds = new Set(['combo', 'heavy', 'run_kick', 'air_kick', 'dive', 'land'])
export const combatMove = (name, kind) => liveKinds.has(kind) ? attacks[name] ?? null : null
