// Reduce the camera's speed-driven FOV and bank for players who prefer a
// steadier view. Follow the OS preference until the player makes a choice.
const key = 'swing-camera-comfort'

export function cameraComfort({storage=()=>localStorage, prefers=()=>matchMedia('(prefers-reduced-motion: reduce)').matches}={}) {
  let on = !!prefers(), chosen = false
  try {
    const saved = storage().getItem(key)
    if (saved === 'on' || saved === 'off') { on = saved === 'on'; chosen = true }
  } catch { /* Keep the system preference for this page. */ }
  return {
    get on() { return on },
    get chosen() { return chosen },
    set(value) {
      on = !!value
      chosen = true
      try { storage().setItem(key,on ? 'on' : 'off') } catch { /* This page only. */ }
    },
  }
}
