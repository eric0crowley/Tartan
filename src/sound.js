import { createScene, durations, lengths, starts, song } from './sound/scene.js'
import { musicUrl, cityUrl } from './sound-urls.js'

const STEP_TABLE = [
  7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,
  107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,
  724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,
  3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,
  15289,16818,18500,20350,22385,24623,27086,29794,32767
]
const INDEX_TABLE = [-1,-1,-1,-1,2,4,6,8,-1,-1,-1,-1,2,4,6,8]
const BLOCK_SAMPLES = 4096

function decodeBase64(text) {
  const bin = atob(text.trim())
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return bytes
}

function decodeAdpcm(ctx, arrayBuffer) {
  const view = new DataView(arrayBuffer)
  const bytes = new Uint8Array(arrayBuffer)
  const sampleRate = view.getUint32(4, true)
  const channels = view.getUint32(8, true)
  const frameCount = view.getUint32(12, true)
  const blocksPerCh = Math.ceil(frameCount / BLOCK_SAMPLES)
  const blockBytes = 4 + BLOCK_SAMPLES / 2
  const buffer = ctx.createBuffer(channels, frameCount, sampleRate)
  let pos = 16
  for (let ch = 0; ch < channels; ch++) {
    const out = buffer.getChannelData(ch)
    for (let b = 0; b < blocksPerCh; b++) {
      let predictor = view.getInt16(pos, true)
      let index = view.getUint8(pos + 2)
      const start = b * BLOCK_SAMPLES
      const count = Math.min(BLOCK_SAMPLES, frameCount - start)
      const dataStart = pos + 4
      for (let i = 0; i < count; i++) {
        const byte = bytes[dataStart + (i >> 1)]
        const nibble = (i & 1) === 0 ? (byte & 15) : (byte >> 4)
        const step = STEP_TABLE[index]
        let delta = step >> 3
        if (nibble & 4) delta += step
        if (nibble & 2) delta += step >> 1
        if (nibble & 1) delta += step >> 2
        predictor = nibble & 8 ? predictor - delta : predictor + delta
        if (predictor > 32767) predictor = 32767
        else if (predictor < -32768) predictor = -32768
        index += INDEX_TABLE[nibble]
        if (index < 0) index = 0
        else if (index > 88) index = 88
        out[start + i] = predictor / 32768
      }
      pos += blockBytes
    }
  }
  return { buffer, delay: 0 }
}

async function decode(ctx,url,seconds) {
  if (typeof __OFFLINE__ !== 'undefined' && __OFFLINE__) {
    const el = document.getElementById(url)
    if (!el) throw new Error('Audio unavailable ('+url+')')
    const bytes = decodeBase64(el.textContent)
    el.textContent = ''
    el.remove()
    if (bytes.byteLength >= 4 && bytes[0] === 65 && bytes[1] === 68 && bytes[2] === 80 && bytes[3] === 67) {
      return decodeAdpcm(ctx, bytes.buffer)
    }
    const buffer = await ctx.decodeAudioData(bytes.buffer)
    const delay = buffer.duration-seconds>.022 ? 1105/48000 : 0
    return {buffer,delay}
  }
  const response = await fetch(url)
  if (!response.ok) throw new Error('Audio unavailable ('+response.status+')')
  const raw = await response.arrayBuffer()
  const head = raw.byteLength >= 4 ? new Uint8Array(raw, 0, 4) : null
  if (head && head[0] === 65 && head[1] === 68 && head[2] === 80 && head[3] === 67) {
    return decodeAdpcm(ctx, raw)
  }
  const buffer = await ctx.decodeAudioData(raw)
  const delay = buffer.duration-seconds>.022 ? 1105/48000 : 0
  return {buffer,delay}
}

async function load(ctx) {
  if (typeof __OFFLINE__ !== 'undefined' && __OFFLINE__) {
    const music = decode(ctx, 'swing-audio-music', lengths.music)
    const city = decode(ctx, 'swing-audio-city', lengths.city)
    return { music: await music, city: await city }
  }
  const [music,city] = await Promise.all([
    decode(ctx,musicUrl,lengths.music),
    decode(ctx,cityUrl,lengths.city),
  ])
  return {music,city}
}

// One Sound switch for the score and everything else, on unless turned off
// in this browser. A browser that turned either off when they were two
// switches ('swing-music') starts with it off.
const key = 'swing-sound', older = 'swing-music'
const score = new Set(['music','lift','drive'])
function stored(on) {
  try {
    if (on === undefined) return localStorage.getItem(key) !== 'off' && localStorage.getItem(older) !== 'off'
    localStorage.removeItem(older)
    if (on) localStorage.removeItem(key)
    else localStorage.setItem(key,'off')
  } catch { /* Storage unavailable. This page only. */ }
  return true
}

// Call start, toggle or set synchronously inside a user gesture. Before then
// there is no AudioContext, sound download or per-frame audio work.
export function createSound() {
  const cue = createScene()
  const playing = new Map()
  const heard = stored()
  // Two levels, the score and the rest, always switched together.
  const on = { music:heard, effects:heard }
  let ctx, master, mix, bank, loading, last, generation=0
  let enabled = false, audible = false
  function stop() {
    if (!audible) return
    audible = false
    const end = ctx.currentTime+.075
    master.gain.setTargetAtTime(0,ctx.currentTime,.011)
    for (const {source} of playing.values()) source.stop(end)
    playing.clear()
    const fading = master
    setTimeout(()=>fading.disconnect(),130)
  }
  function start() {
    if (!on.music && !on.effects) {
      if (enabled) {
        enabled = false
        stop()
        setTimeout(()=>{ if (!enabled) ctx.suspend() },160)
      }
      return enabled
    }
    if (!globalThis.AudioContext || enabled && ctx.state === 'running') return enabled
    ctx ??= new AudioContext({latencyHint:'interactive'})
    enabled = true
    // Without a user gesture the context stays suspended until the next one.
    ctx.resume().catch(() => {})
    loading ??= load(ctx).then(data=>{
      bank = data
    }).catch(error=>{
      loading = null
      enabled = false
      ctx.suspend()
      console.warn('Could not load sound',error)
    })
    return enabled
  }
  // The Sound switch: everything on or off.
  function set(value) {
    on.music = on.effects = value
    stored(value)
    if (audible) for (const part in mix) mix[part].level.gain.setTargetAtTime(+value,ctx.currentTime,.011)
    return start()
  }
  function toggle() {
    return set(!on.effects)
  }
  // A sound made on the spot, such as the checkpoint bell: play(context, output).
  function effect(play) {
    if (audible && on.effects && ctx.state === 'running') play(ctx,mix.effects.level)
  }

  function submit(id,name,at,rate,loop,left,right) {
    const now = ctx.currentTime
    let voice = playing.get(id)
    if (!voice) {
      const music = name==='music', {level,pair} = mix[score.has(name)?'music':'effects']
      const {buffer,delay} = music?bank.music:bank.city
      const start = starts[name]+delay
      const duration = music?song:durations[name]
      // An overdub joins the score where the audio clock has it: the game's
      // clock falls behind whenever frames are dropped. Eight bars divide the song.
      const lead = playing.get('music')
      if (lead && (name==='lift' || name==='drive')) at = (lead.at+now-lead.began)%duration
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.playbackRate.value = rate
      const gain = ctx.createGain()
      gain.gain.value = left
      source.connect(gain)
      let other
      if (music) gain.connect(level)
      else {
        other = ctx.createGain()
        other.gain.value = right
        gain.connect(pair,0,0)
        source.connect(other).connect(pair,0,1)
      }
      if (loop) {
        source.loopStart = start
        source.loopEnd = start+duration
        source.loop = true
        source.start(now,start+at)
      } else {
        if (at<.05) at=0
        source.start(now,start+at)
        source.stop(now+(duration-at)/rate)
      }
      voice = {source,gain,other,left,right,rate,at,began:now}
      playing.set(id,voice)
    } else {
      if (Math.abs(voice.left-left)>.0004) {
        voice.gain.gain.setTargetAtTime(left,now,.016)
        voice.left = left
      }
      if (voice.other && Math.abs(voice.right-right)>.0004) {
        voice.other.gain.setTargetAtTime(right,now,.016)
        voice.right = right
      }
      if (Math.abs(voice.rate-rate)>.0002) {
        voice.source.playbackRate.setTargetAtTime(rate,now,.026)
        voice.rate = rate
      }
    }
    voice.tick = generation
  }

  function update(state) {
    if (!enabled || !bank) return
    if (state.paused || document.hidden) { stop(); return }
    const now = ctx.currentTime
    if (audible && (state.t<last || state.t-last>.55)) stop()
    if (!audible) {
      master = ctx.createGain()
      master.gain.value = 0
      master.gain.setTargetAtTime(1,now,.068)
      master.connect(ctx.destination)
      mix = {}
      for (const part in on) {
        const level = ctx.createGain(), pair = ctx.createChannelMerger(2)
        level.gain.value = +on[part]
        level.connect(master)
        pair.connect(level)
        mix[part] = {level,pair}
      }
      audible = true
    }
    last = state.t
    generation++
    cue(state,submit)
    for (const [id,voice] of playing) {
      if (voice.tick!==generation) {
        if (voice.source.loop) voice.source.stop()
        playing.delete(id)
      }
    }
  }
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) stop() })
  return { start, toggle, set, effect, update, get enabled(){return enabled},
    get on(){return on.effects} }
}
