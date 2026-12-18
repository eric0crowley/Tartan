import '@fontsource/vazirmatn/arabic-400.css'
import '@fontsource/vazirmatn/arabic-600.css'
import '@fontsource/vazirmatn/arabic-700.css'
import '@fontsource/vazirmatn/arabic-800.css'
import '@fontsource/vazirmatn/arabic-900.css'
import '@fontsource/vazirmatn/latin-700.css'
import { Texture } from 'three'
import { load } from './load.js'
import { makeStage } from './render/index.js'
import { release } from './render/release.js'
import { city } from './world.js'
import { ensurePersianFont } from './world/faType.js'
import { play, beat } from './game/play.js'
import { controls } from './game/controls.js'
import { createSound } from './sound.js'
import { cameraAssist } from './game/input/assist.js'
import { cameraComfort } from './game/input/comfort.js'
import { haptics } from './game/input/haptics.js'
import { study } from './study.js'
import { playStats } from './game/stats.js'
import { raceAttempts } from './game/attempts.js'
import { savedBest } from './game/routes.js'
import { version as course, physics } from './game/routes/course.js'
import { perf } from './perf.js'
import { graphics } from './graphics.js'
import { vitals } from './vitals.js'
import {
  playThwip, playRelease, playTrickChime, playHeroLanding,
  playBoost, playAchievement, playWarp,
  playStrikeWhoosh, playHitImpact, playGuardClang, playBulletTimeDive, playSparringCue,
} from './sound/tartanAudio.js'
import { acrobatic } from './game/acrobatic.js'
import { storage } from './game/storage.js'
import { createFX } from './game/fx.js'
import { createCompass } from './game/compass.js'
import { createAchievements } from './game/achievements.js'
import { renderLocalRecords } from './game/recordsPanel.js'
import { LANDMARKS } from './game/landmarks.js'
import { saveManager } from './game/save.js'
import { createMainMenu } from './game/mainMenu.js'
import { getMission, getNextMission, recordMissionResult } from './game/missions.js'
import { createHudEditor } from './game/input/hudEditor.js'
import { applyHudLayout, extractHudLayout, getOrientation, setHudLayoutForOrientation } from './game/input/hudLayout.js'
import { createUpdrafts, playUpdraftSound } from './game/updrafts.js'
import { createGhostRunner } from './game/ghost.js'
import { createPhotoChallenges, playShutterSound } from './game/photoChallenges.js'
// Enemy sentry drone combat temporarily disabled per user request until redesigned.

const TARTAN_ACCENT = '#46e0d4'

const canvas = document.getElementById('scene')
const screen = document.getElementById('dawn')
const message = document.getElementById('dawn-message')
const params = new URLSearchParams(location.search)
const proof = __CAPTURE__ && params.has('proof')
const live = proof && params.has('live')
let lost = false
const later = () => new Promise(resolve => requestAnimationFrame(() => resolve()))
const gfx = graphics(params, proof), { low, quality } = gfx
const report = proof ? null : vitals()

// Pre-load user preferences so Loading & Main Menu work interactively before WebGL finishes!
let pendingSound = storage.get('preferSound') !== false
const comfort = cameraComfort()
let activeGame = null
let activeController = null
let hasEnteredGame = false

const mainMenu = !proof ? createMainMenu({
  getQuality: () => quality.mode,
  onCycleQuality() {
    gfx.cycle()
    activeController?.sync?.()
  },
  getTimeSummary: () => activeGame ? activeGame.time.summary : '۱۷:۳۹ · غروب · ۲۴ ساعته',
  getTimeModeLabel: () => activeGame ? activeGame.time.modeLabel : 'چرخه ۲۴ ساعته',
  onCycleTime() {
    if (activeGame) {
      activeGame.time.cycleMode()
      activeGame.state.night = activeGame.time.isNight
      activeGame.state.timeMode = activeGame.time.mode
      activeGame.state.timeHours = activeGame.time.hours
      activeController?.sync?.()
    }
  },
  getSound: () => activeController ? activeController.getSoundOn() : pendingSound,
  onToggleSound() {
    if (activeController) activeController.toggleSound()
    else {
      pendingSound = !pendingSound
      storage.set('preferSound', pendingSound)
    }
  },
  getAssist: () => activeController ? activeController.getAssistOn() : true,
  onToggleAssist() {
    activeController?.toggleAssist?.()
  },
  getComfort: () => comfort.on,
  onToggleComfort() {
    comfort.set(!comfort.on)
    activeController?.sync?.()
  },
    onOpenHudEditor() {
      if (activeController?.openHudEditor) {
        activeController.openHudEditor('menu')
      }
    },
  canSaveNow: () => !!activeGame && hasEnteredGame,
  onSaveNow(slotId) {
    activeController?.saveToSlot(slotId)
  },
  onResumeGame() {
    activeController?.resumeGame?.()
  },
  onNewGame({ wipeRecords } = {}) {
    activeController?.startNewGame({ wipeRecords })
  },
  onContinue(slotId) {
    activeController?.loadAndEnter(slotId)
  },
  onLoadSlot(slotId) {
    activeController?.loadAndEnter(slotId)
  },
  onStartMission(missionId) {
    activeController?.startMission(missionId)
  },
  onStartRace() {
    activeController?.startRace()
  },
}) : null

function progress(value, stage) {
  mainMenu?.setProgress(value, stage)
}

function failed(reason, error) {
  if (error) report?.error(error)
  report?.stage('failed')
  mainMenu?.failHide?.()
  screen.hidden = false
  screen.classList.remove('ready')
  screen.classList.add('error')
  message.textContent = reason
  screen.querySelector('button').hidden = false
}

canvas.addEventListener('webglcontextlost', e => {
  e.preventDefault()
  if (lost) return
  lost = true
  report?.lost()
  gfx.lost()
  failed('ارتباط گرافیکی قطع شد. لطفاً با گرافیک «سبک» دوباره تلاش کنید.')
})
canvas.addEventListener('webglcontextrestored', () => { if (!gfx.recovering) location.reload() })
screen.querySelector('button').onclick = () => location.reload()

function realtime(ctx, game) {
  activeGame = game
  const sound = createSound()
  if (!pendingSound && sound.on) sound.toggle()
  const assist = cameraAssist(), pulse = haptics()
  for (const type of ['keydown', 'pointerdown', 'pointerup', 'touchend']) {
    addEventListener(type, () => { sound.start() }, { capture: true })
  }
  const stats = playStats()
  const { state, race } = game
  const attempts = raceAttempts(stats, race, () => ({
    course, physics, input: ui.device,
    assist: assist.on && ui.device === 'touch',
    tier: low ? 'low' : 'high', veteran: !!savedBest(),
  }))

  const fx = createFX()
  ctx.onCombatSound = (kind, info = {}) => {
    if (!sound.enabled) return
    if (kind === 'whoosh') sound.effect((audio, out) => playStrikeWhoosh(audio, out, !!info.heavy))
    else if (kind === 'hit') sound.effect((audio, out) => playHitImpact(audio, out, !!info.heavy, !!info.ko))
    else if (kind === 'guard') sound.effect((audio, out) => playGuardClang(audio, out))
    else if (kind === 'dive') sound.effect((audio, out) => playBulletTimeDive(audio, out))
    else if (kind === 'warning' || kind === 'parry') sound.effect((audio, out) => playSparringCue(audio, out, kind === 'parry'))
  }
  ctx.onCombatFx = kind => {
    if (kind === 'parry') fx.parryPulse()
    else if (kind === 'damage') fx.damagePulse()
    else if (kind === 'ko') fx.killFlash()
    else if (kind === 'impact') fx.shockwave('#ffd166', 0.46)
  }
  const compass = createCompass()
  const updrafts = createUpdrafts(ctx.scene, {
    onTrigger() {
      if (sound.enabled) sound.effect((audio, out) => playUpdraftSound(audio, out))
      fx.shockwave('#46e0d4', 0.6)
      aerial.refill(0.45)
      achievements.noteUpdraft()
      ui.rumble?.(0.25, 0.55, 80)
    },
  })
  const ghost = createGhostRunner(ctx.scene)
  const photoChallenges = createPhotoChallenges({
    onCapture(spot, isNew) {
      if (sound.enabled) sound.effect((audio, out) => playShutterSound(audio, out))
      if (isNew && spot) {
        fx.shockwave('#ffd166', 0.85)
        achievements.notePhoto(photoChallenges.capturedCount, photoChallenges.totalCount)
        autoSaveNow()
      }
    },
  })
  const achievements = createAchievements({
    onUnlock() {
      if (sound.enabled) sound.effect((audio, out) => playAchievement(audio, out))
      fx.shockwave('#ffd166', 0.95)
      autoSaveNow()
    },
  })

  let menuOpen = !proof
  let photoMode = false
  let photoPill = null
  state.paused = menuOpen
  if (menuOpen) game.enterMenuOrbit()
  else state.titleOrbit = false
  let card = 0, tabbed = false, lastAutoSave = performance.now(), lastClockPush = 0

  function autoSaveNow() {
    if (proof) return
    saveManager.autoSave(game.getSnapshot())
  }

  function exitPhotoMode() {
    if (!photoMode) return
    photoMode = state.photoMode = false
    photoPill?.remove()
    photoPill = null
    photoChallenges.exit()
    aerial.setPhotoMode(false)
    const padEl = document.querySelector('.ink-controls .pad')
    if (padEl) padEl.style.visibility = ''
    const pBtn = document.querySelector('.ink-controls .pause')
    if (pBtn) pBtn.style.visibility = ''
    sync()
  }

  function warpToLandmark(id) {
    const lm = LANDMARKS.find(l => l.id === id)
    if (!lm?.warp) return
    game.warpTo(lm.warp, lm.warpYaw, lm.warpPitch)
    aerial.refill(1.0)
    achievements.noteDistrict(id)
    if (sound.enabled) sound.effect((audio, out) => playWarp(audio, out))
    fx.boostPulse(lm.color)
    autoSaveNow()
    resume()
  }

  const actions = {
    sound,
    comfort,
    toggleNight() {
      game.time.cycleMode()
      state.night = game.time.isNight
      state.timeMode = game.time.mode
      state.timeHours = game.time.hours
      sync()
    },
    togglePause() {
      if (menuOpen) return
      if (photoMode) { exitPhotoMode(); return }
      state.paused = !state.paused
      if (state.paused) {
        stats?.idle()
        autoSaveNow()
      } else {
        tabbed = false
        if (race.finished) race.roam()
      }
      sync()
    },
    quality() { gfx.cycle(); sync() },
    toggleSound() {
      sound.toggle()
      storage.set('preferSound', sound.on)
      sync()
    },
    assist,
    haptics: pulse,
    toggleAssist() { assist.set(!assist.on); sync() },
    toggleComfort() { comfort.set(!comfort.on); sync() },
    toggleHaptics() { pulse.set(!pulse.on); sync() },
    warpWest() { warpToLandmark('west') },
    warpHeart() { warpToLandmark('heart') },
    warpMidtown() { warpToLandmark('midtown') },
    warpFarbank() { warpToLandmark('farbank') },
    hudEditor() { activeController?.openHudEditor?.('pause') },
    saveMenu() {
      autoSaveNow()
      state.paused = true
      menuOpen = true
      game.enterMenuOrbit()
      sync()
      mainMenu?.show('slots')
    },
    missionsMenu() {
      autoSaveNow()
      state.paused = true
      menuOpen = true
      game.enterMenuOrbit()
      sync()
      mainMenu?.show('missions')
    },
    mainMenu() {
      autoSaveNow()
      state.paused = true
      menuOpen = true
      game.enterMenuOrbit()
      sync()
      mainMenu?.show('home')
    },
    photoMode() {
      photoMode = state.photoMode = true
      state.paused = false
      sync()
      aerial.setPhotoMode(true)
      const padEl = document.querySelector('.ink-controls .pad')
      if (padEl) padEl.style.visibility = 'hidden'
      const pBtn = document.querySelector('.ink-controls .pause')
      if (pBtn) pBtn.style.visibility = 'hidden'
      photoChallenges.enter(() => ctx.camera, exitPhotoMode)
    },
    board() {
      ui.menu.view('panel')
      renderLocalRecords(ui.menu.panel, achievements, () => ui.menu.view('menu'))
    },
    leaderboard() {
      if (menuOpen || photoMode) return
      if (state.paused) { ui.menu.view('menu'); return }
      tabbed = true
      state.paused = true
      autoSaveNow()
      sync()
      actions.board()
    },
    face() { if (!state.paused && !menuOpen) game.lens.face() },
    reset() {
      if (menuOpen) return
      heard()
      attempts?.restart()
      stats?.reset()
      game.summit()
      aerial.refill(1.0)
      autoSaveNow()
      resume()
    },
  }

  const ui = controls(canvas, actions)
  const aerial = acrobatic(game, {
    onTrick(combo) {
      if (sound.enabled) sound.effect((audio, out) => playTrickChime(audio, out, combo))
    },
    onRelease(speed) {
      if (sound.enabled) sound.effect((audio, out) => playRelease(audio, out, speed))
    },
    onLanding(intensity) {
      if (sound.enabled) sound.effect((audio, out) => playHeroLanding(audio, out, intensity))
      fx.landingPulse(intensity)
      ui.rumble?.(0.35 * intensity, 0.7 * intensity, 90)
    },
    onBoost() {
      if (sound.enabled) sound.effect((audio, out) => playBoost(audio, out))
      fx.boostPulse(TARTAN_ACCENT)
      achievements.noteBoost()
      ui.rumble?.(0.6, 0.9, 120)
    },
    onStats(s) {
      if (s?.comboPoints && s.comboPoints > missionBestCombo) missionBestCombo = s.comboPoints
      achievements.noteStats(s)
    },
  })
  let missionBestCombo = 0
  let hudEditorReturn = 'pause'
  let hudEditing = false
  const hudEditor = createHudEditor({
    getLayout: ori => extractHudLayout(storage.get('hudLayout'), ori || getOrientation()),
    onSave(layout, ori) {
      const merged = setHudLayoutForOrientation(storage.get('hudLayout'), ori || getOrientation(), layout)
      storage.set('hudLayout', merged)
      fx.shockwave('#46e0d4', 0.45)
    },
    onClose() {
      hudEditing = false
      if (hudEditorReturn === 'menu') {
        menuOpen = true
        state.paused = true
        sync()
        mainMenu?.show('settings')
      } else {
        state.paused = true
        sync()
        ui.menu.view('menu')
      }
    },
  })
  // Restore custom mobile HUD layout for current orientation immediately and on rotate
  let lastHudOri = getOrientation()
  applyHudLayout(extractHudLayout(storage.get('hudLayout'), lastHudOri))
  window.addEventListener('resize', () => {
    const ori = getOrientation()
    if (ori !== lastHudOri && !hudEditing) {
      lastHudOri = ori
      applyHudLayout(extractHudLayout(storage.get('hudLayout'), ori))
    }
  })

  // Expose live hooks to Main Menu Hub (Save/Load, Settings, New Game, Continue, Race)
  activeController = {
    sync: () => sync(),
    openHudEditor(source = 'pause') {
      hudEditorReturn = source
      hudEditing = true
      if (source === 'menu') {
        menuOpen = false
        mainMenu?.hide()
      }
      state.paused = true
      sync()
      hudEditor.open()
    },
    getSoundOn: () => sound.on,
    toggleSound: () => actions.toggleSound(),
    getAssistOn: () => assist.on,
    toggleAssist: () => actions.toggleAssist(),
    saveToSlot(slotId) {
      saveManager.saveToSlot(slotId, game.getSnapshot())
      fx.shockwave('#46e0d4', 0.65)
    },
    resumeGame() {
      if (race.finished) race.roam()
      menuOpen = false
      game.exitMenuOrbit()
      sound.start()
      aerial.setHidden(false)
      resume()
    },
    startNewGame({ wipeRecords } = {}) {
      if (wipeRecords) achievements.reload()
      hasEnteredGame = true
      menuOpen = false
      sound.start()
      game.summit()
      race.roam()
      game.exitMenuOrbit()
      aerial.syncBest()
      aerial.refill(1.0)
      aerial.setHidden(false)
      saveManager.autoSave(game.getSnapshot())
      resume()
    },
    loadAndEnter(slotId) {
      const snap = saveManager.loadSlot(slotId)
      achievements.reload()
      hasEnteredGame = true
      menuOpen = false
      sound.start()
      if (snap) {
        game.applySnapshot(snap)
        achievements.noteDistrict(snap.districtId)
      } else {
        game.summit()
      }
      race.roam()
      game.exitMenuOrbit()
      aerial.syncBest()
      aerial.refill(1.0)
      aerial.setHidden(false)
      resume()
    },
    startMission(missionId) {
      const m = getMission(missionId)
      missionBestCombo = 0
      hasEnteredGame = true
      menuOpen = false
      sound.start()
      game.startMission(m)
      game.exitMenuOrbit()
      aerial.syncBest()
      aerial.refill(1.0)
      aerial.setHidden(false)
      saveManager.autoSave(game.getSnapshot())
      resume()
    },
    startRace() {
      this.startMission('dawn_trial')
    },
  }

  let prev = performance.now(), lastStep = prev, pending = 0, refresh = true, resize = false, moved = false
  const pace = gfx.pace(ctx.renderer, () => { resize = true })

  function fit() {
    const { clientWidth: w, clientHeight: h } = canvas
    ctx.resize(...pace.size(w, h))
    resize = refresh = false
  }

  function heard() {
    for (let news; (news = race.poll());) {
      attempts?.heard(news)
      if (news.type === 'start') card = 0
      else if (news.type === 'pass') {
        sound.effect((bell, out) => chime(bell, out, news.index, news.last))
        aerial.refill(0.35)
        fx.shockwave('#ffd166', news.last ? 1.2 : 0.72)
        ui.rumble?.(news.last ? 0.55 : 0.2, news.last ? 0.85 : 0.5, news.last ? 140 : 65)
      } else if (news.type === 'finish') {
        const res = race.result
        if (res?.time && !res.failed) ghost.commitFinish(race, res.time)
        if (res?.missionId && !res.failed) {
          const m = getMission(res.missionId)
          const metCombo = !m.minCombo || missionBestCombo >= m.minCombo
          const rec = recordMissionResult(m, {
            elapsed: res.time,
            remaining: res.remaining,
            metCombo,
            completedNight: game.time.isNight,
          })
          if (res.missionId === 'dawn_trial') storage.recordRun(res.time)
          achievements.noteMissionComplete({ completedNight: game.time.isNight, medal: rec?.medal })
          autoSaveNow()
          card = 0
          state.paused = true
          menuOpen = true
          game.enterMenuOrbit()
          sync()
          mainMenu?.showResult({
            mission: m,
            kind: m.kind,
            failed: false,
            time: res.time,
            remaining: res.remaining,
            bestCombo: missionBestCombo,
            medal: rec.medal,
            record: rec.record,
            nextMission: getNextMission(m.id),
          })
          return
        } else if (res?.missionId && res.failed) {
          const m = getMission(res.missionId)
          card = 0
          state.paused = true
          menuOpen = true
          game.enterMenuOrbit()
          sync()
          mainMenu?.showResult({
            mission: m,
            kind: m.kind,
            failed: true,
            time: res.time,
            remaining: 0,
            bestCombo: missionBestCombo,
            medal: null,
            record: false,
            nextMission: null,
          })
          return
        }
        if (res?.time) storage.recordRun(res.time)
        achievements.noteStats({ raceDone: true, completedNight: game.time.isNight })
        autoSaveNow()
        card = game.t + 0.2
      }
    }
  }

  function resume() {
    tabbed = false
    ui.reset()
    state.paused = false
    sync()
  }

  function sync() {
    ui.sync({
      ...state,
      timeLabel: game.time.mode === 'auto' ? `${game.time.clock} · ۲۴س` : game.time.modeLabel,
      paused: state.paused && !menuOpen && !hudEditing,
      hide: menuOpen || photoMode,
      sound: sound.on,
      assist: assist.on,
      comfort: comfort.on,
      haptics: pulse.on,
      boundary: game.motor.action.boundary,
      quality: quality.mode,
      board: true,
    })
    mainMenu?.updateClock(game.time.summary, game.time.modeLabel)
    aerial.setHidden(menuOpen || photoMode)
    compass.update(game, menuOpen || photoMode, true)
    sound.update(game.listen())
    pending = 0
    lastStep = prev = performance.now()
    refresh = true
  }

  addEventListener('resize', () => { resize = true })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !menuOpen && !proof) autoSaveNow()
    lastStep = prev = performance.now()
    pending = 0
    pace.reset()
  })
  addEventListener('pagehide', () => { if (!proof) autoSaveNow() })
  fit()
  sync()
  mainMenu?.markReady()

  function paint(now) {
    if (lost) return
    requestAnimationFrame(paint)
    if (document.hidden) return
    now = Math.max(now, prev)
    const elapsed = (now - prev) * 0.001
    prev = now
    if (menuOpen) {
      if (resize) fit()
      refresh = false
      const menuDt = Math.min(0.05, Math.max(beat, elapsed || beat))
      game.render(menuDt, true)
      fx.draw(0, { hide: true })
      if (now - lastClockPush > 500) {
        lastClockPush = now
        mainMenu?.updateClock(game.time.summary, game.time.modeLabel)
      }
      return
    }
    if ((state.paused || !elapsed) && !refresh && !resize) return
    const timeScale = game.timeScale
    if (!state.paused) pending += Math.min(elapsed, 12 * beat) * timeScale
    const span = (now - lastStep) * 0.001
    const expected = Math.max(1, Math.round(elapsed / beat))
    const regular = Math.abs(span - beat) <= 0.001 || Math.abs(elapsed - expected * beat) <= 0.001
    const slack = regular ? 0.001 : 0
    const clock = Math.max(beat, Math.min(elapsed, 3) / 12)
    let n = 0
    const began = perf.now()
    while (game.timeScale > 0 && pending + 1e-8 + (n < expected ? slack : -slack) >= beat && n < 12) {
      game.lens.assist = assist.on && ui.device === 'touch'
      const input = ui.read()
      if (!moved && (input.x || input.y || input.jump || input.grip || input.dive)) {
        moved = true
        report?.stage('input')
      }
      game.step(input, ui.look(beat))
      updrafts.step(game.t, beat, game.motor, state.paused || menuOpen || photoMode)
      ghost.step(game.t, race, game.motor, menuOpen || photoMode)
      aerial.step(input)
      ui.feel?.(game.motor.action)
      stats?.step(input, ui.device, game.motor.action, game.challengeOn, game.finished, beat, clock)
      attempts?.step(!!(input.x || input.y || input.jump || input.grip || input.dive), beat)
      pending -= beat
      n++
      if (sound.enabled) sound.update(game.listen())
      if (input.gripDown && sound.enabled) sound.effect((audio, out) => playThwip(audio, out, input.whip))
    }
    const { frame } = perf
    frame.step = perf.now() - began
    if (n) { stats?.painted(); lastStep = now }
    // Periodic auto-save every 25s during active play
    if (!state.paused && !menuOpen && now - lastAutoSave > 25000) {
      lastAutoSave = now
      autoSaveNow()
    }
    heard()
    if (card && !state.paused && game.t >= card) {
      card = 0
      if (race.finished) {
        state.paused = true
        stats?.idle()
        ui.menu.view('panel')
        renderLocalRecords(ui.menu.panel, achievements, () => {
          state.paused = false
          race.roam()
          sync()
        })
        sync()
      }
    }
    if (!n && !refresh && !resize && timeScale === 1) return
    if (resize) fit()
    refresh = false
    ui.sync({
      sound: sound.on,
      night: game.time.isNight,
      timeLabel: game.time.mode === 'auto' ? `${game.time.clock} · ۲۴س` : game.time.modeLabel,
      boundary: game.motor.action.boundary,
    })

    const drawing = perf.now()
    race.setBlips?.(null)
    game.render(n ? n * beat : elapsed, menuOpen || photoMode || ui.hide, elapsed)
    if (photoMode) photoChallenges.update(ctx.camera)
    ui.menu.setAttached?.(!!game.motor.action.anchor)
    compass.update(game, menuOpen || photoMode || ui.hide)
    fx.draw(Math.min(0.05, elapsed || beat), {
      speedKmh: aerial.speedKmh,
      boost: game.boostGlow,
      bulletTime: game.bulletTimeActive,
      night: state.night ? 1 : 0,
      accent: TARTAN_ACCENT,
      hide: state.paused || menuOpen || photoMode || ui.hide,
    })
    frame.render = perf.now() - drawing
    if (n) pace.frame(span, frame.step + frame.render, now)
  }
  requestAnimationFrame(paint)
}

async function start() {
  progress(0.03, 'بارگذاری مدل و بافت‌های قهرمان…')
  const sky = new Texture(), art = { east: new Texture(), flight: new Texture() }
  let downloaded = 0, built = 0, loadError
  const loading = load(n => {
    downloaded = 0.22 * n
    progress(built + downloaded, 'بارگذاری مدل و بافت‌های قهرمان…')
  }, low, { sundown: sky, ...art }).then(scene => {
    report?.stage('scene')
    return scene
  }).catch(error => { loadError = error })
  async function checkpoint() {
    await later()
    if (loadError) throw loadError
  }
  await checkpoint()
  let mark = perf.span('boot')
  let ctx
  try {
    ctx = makeStage(canvas, { sky, art, low, quality })
  } finally {
    report?.gpu(ctx?.renderer.getContext())
    report?.stage('page')
  }
  const w = canvas.clientWidth, h = canvas.clientHeight
  const factor = proof ? 1 : Math.min(gfx.nominal(w, h), window.innerWidth <= 900 ? 1.5 : 2.0)
  ctx.resize(w * factor, h * factor)
  built = 0.08
  progress(built + downloaded, 'بارگذاری فونت فارسی و ساخت برج‌ها…')
  await ensurePersianFont()
  mark = perf.span('stage', mark)
  await checkpoint()
  await city(ctx, async (n, label) => {
    built = 0.08 + n * 0.62
    progress(built + downloaded, label || (n < 0.7 ? 'ساخت برج‌ها و خیابان‌ها…' : 'آماده‌سازی رودخانه و پل بزرگ…'))
    if (n === 1) await loading
    await checkpoint()
  })
  mark = perf.span('city', mark)
  report?.stage('world')
  const { asset } = await loading
  progress(0.88, 'راه‌اندازی نورپردازی و قهرمان…')
  await later()
  mark = perf.now()
  ctx.cameraComfort = comfort
  const game = play(ctx, asset)
  let playerMark = perf.span('player construction', mark)
  ctx.shapes.length = 0
  if (!proof) game.summit()
  playerMark = perf.span('summit setup', playerMark)
  ctx.prime()
  playerMark = perf.span('player shader requests', playerMark)
  release(ctx, game.actor.root)
  perf.span('player resource registration', playerMark)
  mark = perf.span('player', mark)
  if (!proof && !low) {
    const isPhone = window.innerWidth <= 900 || (navigator.deviceMemory || 8) <= 4
    const { camera } = ctx, q = camera.quaternion.clone()
    const spot = camera.position.clone(), pivot = game.motor.position
    const yAxis = pivot.clone().set(0, 1, 0)
    const scale = Math.min(factor, (isPhone ? 220 : 320) / Math.max(1, w, h))
    ctx.resize(w * scale, h * scale)
    const turns = isPhone ? [2] : [1, 2, 3]
    for (const turn of turns) {
      const yaw = turn * Math.PI / 2
      camera.position.copy(spot).sub(pivot).applyAxisAngle(yAxis, yaw).add(pivot)
      camera.quaternion.copy(q)
      camera.rotateOnWorldAxis(yAxis, yaw)
      game.render(0, true)
      progress(0.92 + 0.02 * turn, 'آماده‌سازی سایه‌ها و شیدرها…')
      await later()
    }
    camera.position.copy(spot)
    camera.quaternion.copy(q)
    ctx.resize(w * factor, h * factor)
    ctx.cut?.()
  }
  progress(0.985, 'آزمون نهایی صحنه…')
  await later()
  game.render(0, proof)
  if (lost) return
  perf.span('first frames', mark)
  perf.span('ready')
  report?.stage('frame')
  progress(1, 'شهر آماده پرواز است')
  await later()
  if (proof) {
    screen.hidden = true
    window.study = study(ctx, game)
    if (live) {
      game.summit()
      realtime(ctx, game)
    }
  } else {
    screen.hidden = true
    realtime(ctx, game)
  }
}

start().catch(error => {
  console.error(error)
  if (lost) return
  failed(
    String(error).includes('WebGL')
      ? 'برای اجرای «تارتن: طلوعی جدید» باید WebGL 2 در مرورگر فعال باشد.'
      : 'بارگذاری صحنه ناموفق بود. لطفاً دوباره تلاش کنید.',
    error
  )
})

const step = index => 12 * Math.floor(index / 5) + [0, 2, 4, 7, 9][index % 5]
function chime(bell, out, index, last) {
  const at = bell.currentTime, root = 293.66, loud = last ? 0.55 : 1
  const notes = last
    ? [0, 4, 7, 12].map((n, i) => [root * 2 ** ((step(index) + n - 12) / 12), i * 0.07, 0.9])
    : [[root * 2 ** (step(index) / 12), 0, 0.5]]
  for (const [pitch, delay, length] of notes) {
    for (const [type, ratio, level] of [['triangle', 1, 0.2], ['sine', 2, 0.09], ['sine', 3.01, 0.04]]) {
      const tone = bell.createOscillator(), gain = bell.createGain()
      tone.type = type
      tone.frequency.value = pitch * ratio
      gain.gain.setValueAtTime(0, at + delay)
      gain.gain.linearRampToValueAtTime(level * loud, at + delay + 0.006)
      gain.gain.exponentialRampToValueAtTime(0.0001, at + delay + length)
      tone.connect(gain).connect(out)
      tone.start(at + delay)
      tone.stop(at + delay + length + 0.05)
    }
  }
}
