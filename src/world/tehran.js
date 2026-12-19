// Distant Alborz/Damavand sunrise horizon & quiet summit rooftop coolers for «تارتن: طلوعی جدید».
// Custom bay landmarks (Milad Tower, Azadi Tower, Tabiat/Salamat Bridge) were cleanly removed
// so the river channel and skyline stay open for a future proper map redesign.
import { Batch } from './batch.js'

const gold = { color: 0xf2b55c, kind: 'zinc', glow: 0.34 }

// Sweeping layered Alborz mountain range + snow-capped stratovolcano Damavand (-Z horizon!)
function alborzHorizon(b) {
  const farRidge = { color: 0x5c4a6b, kind: 'stone' }
  const foothill = { color: 0x6f5a78, kind: 'stone' }
  const ridge = { color: 0x866d8c, kind: 'stone' }
  const peakSnow = { color: 0xf4e4dc, kind: 'plain' }

  const backWall = [
    [-2800, -2950, 340, 760], [-2150, -2900, 420, 720], [-1520, -2980, 360, 740],
    [-920, -2920, 460, 780], [-360, -2960, 380, 710], [120, -2920, 430, 720],
    [820, -2950, 460, 760], [1480, -2910, 410, 740], [2180, -2960, 390, 760],
    [2820, -2920, 330, 720],
  ]
  for (const [x, z, h, r] of backWall) {
    b.rod([x, -40, z], [x, h, z], r, farRidge, 9, 28)
  }

  const midPeaks = [
    [-2450, -2580, 290, 620, 0.72],
    [-1900, -2640, 395, 580, 0.68],
    [-1340, -2540, 310, 560, 0.74],
    [-810, -2660, 440, 620, 0.66],
    [-220, -2590, 335, 540, 0.72],
    [1080, -2610, 405, 580, 0.68],
    [1640, -2560, 355, 570, 0.72],
    [2260, -2620, 320, 600, 0.75],
  ]
  for (const [x, z, h, r, snowFrac] of midPeaks) {
    b.rod([x, -40, z], [x, h, z], r, foothill, 9, 22)
    const snowY = h * snowFrac
    const snowR = r * (1 - snowFrac) + 2
    b.rod([x, snowY, z], [x, h + 4, z], snowR, peakSnow, 9, 14)
    b.rod([x + r * 0.34, -40, z + 55], [x + r * 0.24, h * 0.72, z + 40], r * 0.58, farRidge, 7, 18)
  }

  const dx = 420, dz = -2820, dh = 760, dr = 840
  b.rod([dx, -40, dz], [dx, dh * 0.48, dz], dr, ridge, 12, dr * 0.48)
  b.rod([dx, dh * 0.42, dz], [dx, dh * 0.74, dz], dr * 0.56, ridge, 12, dr * 0.25)
  b.rod([dx, dh * 0.52, dz], [dx, dh, dz], dr * 0.46, peakSnow, 12, 46)
  b.rod([dx - 340, -40, dz + 60], [dx - 230, dh * 0.58, dz + 40], 480, foothill, 9, 44)
  b.rod([dx + 320, -40, dz + 70], [dx + 220, dh * 0.54, dz + 45], 450, foothill, 9, 40)
  b.rod([dx, dh - 6, dz], [dx, dh + 14, dz], 46, gold, 12, 34)
}

function rooftopDetails(b, x, y, z) {
  const coolerBody = { color: 0x6ea3a8, kind: 'iron' }
  const vent = { color: 0x263844, kind: 'iron' }
  b.box(x, y + 1.15, z, 2.6, 2.3, 2.2, coolerBody)
  for (let i = 0; i < 4; i++) {
    b.box(x - 0.8 + i * 0.53, y + 1.18, z + 1.14, 0.08, 1.3, 0.08, vent)
  }
  b.rod([x + 3.1, y, z], [x + 3.1, y + 2.4, z], 1.15, { color: 0x5c8b94, kind: 'zinc' }, 10, 1.15)
}

export function tehran(ctx) {
  const b = new Batch()
  // Quiet authentic Iranian rooftop coolers seated solidly on summit tower cap roof (y=406)
  rooftopDetails(b, 100.5, 406.0, 301.2)
  rooftopDetails(b, 85.8, 406.0, 286.6)
  b.build(ctx, { name: 'Tartan · Summit Rooftop Details', shadow: true })

  // Keep distant Alborz/Damavand horizon out of solar shadow passes
  const horizon = new Batch()
  alborzHorizon(horizon)
  horizon.build(ctx, { name: 'Tartan · Alborz & Damavand Horizon', shadow: false })
}
