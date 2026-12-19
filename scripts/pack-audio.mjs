// Synthesize rooftops (stereo score) and crossings (mono foley + overdubs)
// at the engine's exact 48 kHz rate and encode as gapless VBR MP3 (.mp3) via
// Python soundfile/libsndfile (libmp3lame) without requiring ffmpeg.
// Pass --adpcm to emit legacy 24 kHz 4-bit IMA ADPCM (.adpcm) instead.
import { spawnSync } from 'node:child_process'
import { mkdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { guard, durations, lengths, starts } from '../src/sound/scene.js'

const wantAdpcm = process.argv.includes('--adpcm')
const srcRate = 48000
const outRate = 24000
const toSamples = t => Math.round(t * srcRate)
const outDir = fileURLToPath(new URL('../out/sound/', import.meta.url))
mkdirSync(outDir, { recursive: true })

// Exact guard-band wrapping from scripts/sound/record.mjs
function pad(dest, channels, start) {
  const length = channels[0].length
  const offset = toSamples(start)
  const size = toSamples(guard)
  for (const [ch, samples] of channels.entries()) {
    for (let i = -size; i < length + size; i++) {
      const fade = Math.min(1, (i + size) / 480, (length + size - i - 1) / 480)
      dest[ch][offset + i] = samples[(i + length) % length] * fade
    }
  }
}

function padInterleaved(dest, channels, start) {
  const length = channels[0].length
  const offset = toSamples(start)
  const size = toSamples(guard)
  for (const [ch, samples] of channels.entries()) {
    for (let i = -size; i < length + size; i++) {
      const fade = Math.min(1, (i + size) / 480, (length + size - i - 1) / 480)
      dest[(offset + i) * channels.length + ch] = samples[(i + length) % length] * fade
    }
  }
}

// 7-tap linear-phase low-pass filter + 2:1 decimation (48 kHz -> 24 kHz)
function downsample2x(f32) {
  const n = Math.floor(f32.length / 2)
  const out = new Float32Array(n)
  const w0 = -0.03125, w2 = 0.28125, w3 = 0.5
  for (let i = 0; i < n; i++) {
    const k = i * 2
    const s = k >= 3 && k + 3 < f32.length
      ? w0 * (f32[k - 3] + f32[k + 3]) + w2 * (f32[k - 1] + f32[k + 1]) + w3 * f32[k]
      : f32[k]
    out[i] = Math.max(-1, Math.min(1, s))
  }
  return out
}

const STEP_TABLE = [
  7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31,
  34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143,
  157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658,
  724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024,
  3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899,
  15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767
]
const INDEX_TABLE = [-1, -1, -1, -1, 2, 4, 6, 8, -1, -1, -1, -1, 2, 4, 6, 8]
const BLOCK_SAMPLES = 4096

function encodeAdpcm(channelsFloat) {
  const chCount = channelsFloat.length
  const frameCount = channelsFloat[0].length
  const blocksPerCh = Math.ceil(frameCount / BLOCK_SAMPLES)
  const blockBytes = 4 + BLOCK_SAMPLES / 2
  const out = Buffer.alloc(16 + chCount * blocksPerCh * blockBytes)
  out.write('ADPC', 0, 'ascii')
  out.writeUInt32LE(outRate, 4)
  out.writeUInt32LE(chCount, 8)
  out.writeUInt32LE(frameCount, 12)

  let pos = 16
  for (let ch = 0; ch < chCount; ch++) {
    const src = channelsFloat[ch]
    let index = 0
    for (let b = 0; b < blocksPerCh; b++) {
      const start = b * BLOCK_SAMPLES
      const count = Math.min(BLOCK_SAMPLES, frameCount - start)
      let predictor = Math.max(-32768, Math.min(32767, Math.round(src[start] * 32767)))
      out.writeInt16LE(predictor, pos)
      out.writeUInt8(index, pos + 2)
      out.writeUInt8(0, pos + 3)

      let bytePos = pos + 4
      let curByte = 0
      for (let i = 0; i < BLOCK_SAMPLES; i++) {
        const sample = i < count
          ? Math.max(-32768, Math.min(32767, Math.round(src[start + i] * 32767)))
          : 0
        const step = STEP_TABLE[index]
        let diff = sample - predictor
        let nibble = 0
        if (diff < 0) {
          nibble = 8
          diff = -diff
        }
        if (diff >= step) {
          nibble |= 4
          diff -= step
        }
        if (diff >= step >> 1) {
          nibble |= 2
          diff -= step >> 1
        }
        if (diff >= step >> 2) {
          nibble |= 1
        }
        let delta = step >> 3
        if (nibble & 4) delta += step
        if (nibble & 2) delta += step >> 1
        if (nibble & 1) delta += step >> 2
        predictor = nibble & 8 ? predictor - delta : predictor + delta
        predictor = Math.max(-32768, Math.min(32767, predictor))
        index = Math.max(0, Math.min(88, index + INDEX_TABLE[nibble]))

        if ((i & 1) === 0) curByte = nibble
        else out[bytePos++] = curByte | (nibble << 4)
      }
      pos += blockBytes
    }
  }
  return out
}

function encodeMp3(interleavedFloat, channels, outPath, compressionLevel) {
  const tmpRaw = outPath + '.tmp.f32'
  writeFileSync(tmpRaw, Buffer.from(interleavedFloat.buffer, interleavedFloat.byteOffset, interleavedFloat.byteLength))
  try {
    const py = [
      'import sys, os, numpy as np, soundfile as sf',
      'raw_path, out_path, sr, ch, cl = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), float(sys.argv[5])',
      'arr = np.fromfile(raw_path, dtype=np.float32)',
      'if ch > 1: arr = arr.reshape(-1, ch)',
      'sf.write(out_path, arr, sr, format="MP3", subtype="MPEG_LAYER_III", bitrate_mode="VARIABLE", compression_level=cl)',
      'sz = os.path.getsize(out_path)',
      'dur = len(arr) / sr',
      'print(f"{out_path}: {sz/1024/1024:.2f} MiB ({sz*8/dur/1000:.1f} kbps, {dur:.3f}s)")',
    ].join('\n')
    const r = spawnSync('python3', ['-c', py, tmpRaw, outPath, String(srcRate), String(channels), String(compressionLevel)], {
      stdio: 'inherit',
    })
    if (r.status !== 0) throw new Error(`MP3 encode failed for ${outPath} (status ${r.status})`)
  } finally {
    try { unlinkSync(tmpRaw) } catch {}
  }
}

const t0 = performance.now()
const { score, lift, drive } = await import('./sound/score.mjs')
const { foley } = await import('./sound/foley.mjs')

const musicLen = toSamples(lengths.music)
const cityLen = toSamples(lengths.city)
const sounds = { ...foley(), lift: lift(), drive: drive() }

if (wantAdpcm) {
  const musicRaw = [new Float32Array(musicLen), new Float32Array(musicLen)]
  pad(musicRaw, score(), guard)
  const musicAdpcm = encodeAdpcm(musicRaw.map(downsample2x))
  writeFileSync(outDir + 'rooftops.adpcm', musicAdpcm)
  console.log('rooftops.adpcm', (musicAdpcm.length / 1024 / 1024).toFixed(2), 'MiB')

  const cityRaw = [new Float32Array(cityLen)]
  for (const [name, length] of Object.entries(durations)) {
    if (sounds[name]?.length !== toSamples(length)) throw new Error('Bad clip duration for ' + name)
    pad(cityRaw, [sounds[name]], starts[name])
  }
  const cityAdpcm = encodeAdpcm(cityRaw.map(downsample2x))
  writeFileSync(outDir + 'crossings.adpcm', cityAdpcm)
  console.log('crossings.adpcm', (cityAdpcm.length / 1024 / 1024).toFixed(2), 'MiB in', Math.round(performance.now() - t0), 'ms')
} else {
  const musicInterleaved = new Float32Array(musicLen * 2)
  padInterleaved(musicInterleaved, score(), guard)
  encodeMp3(musicInterleaved, 2, outDir + 'rooftops.mp3', 0.6)

  const cityInterleaved = new Float32Array(cityLen)
  for (const [name, length] of Object.entries(durations)) {
    if (sounds[name]?.length !== toSamples(length)) throw new Error('Bad clip duration for ' + name)
    padInterleaved(cityInterleaved, [sounds[name]], starts[name])
  }
  encodeMp3(cityInterleaved, 1, outDir + 'crossings.mp3', 0.65)
  console.log('Encoded 48kHz VBR MP3 audio bank in', Math.round(performance.now() - t0), 'ms')
}
