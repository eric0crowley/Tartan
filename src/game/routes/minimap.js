// A small map of the course in the top left corner during a race, and of
// the city alone in free roam, with no marks of the race on it. It turns
// with the camera, so the next checkpoint sits left or right of where you
// are looking, as the stick steers. A checkpoint beyond the edge waits on
// the rim, never hidden behind the player's marker. A 2D canvas, redrawn a
// dozen times a second; nothing is allocated per redraw.
const paper = '#ffedcf', ink = '#141126', cool = '#46e0d4'
const ground = '#1d1c30', river = '#1d4f82', arrow = '#ff7a4a'
// The roofs, in bands of height above the street: low navy-indigo, mid
// slate-teal, towers warm mauve-amber, the tallest gleaming gold.
const tiers = [30,80,150,250]
const roofs = ['#3a3c5c','#4f5b7d','#6e7499','#c88fa2','#ffd07b']
const baseReach = 380
// Metres to a pixel of the plan of the city drawn under the map.
const plan = 2
// The street, in metres: heights on the map count from here.
const street = -19.2

// Which band of the roofs a height above the street falls in.
export function band(height) {
  let i = 0
  while (i < tiers.length && height >= tiers[i]) i++
  return i
}

// The buildings' footprints, taken once from the collision shapes while the
// city still holds them: x, z, half width, half depth, the turn of each and
// its height above the street, lowest first, so a tower is painted over
// the podium it stands on.
export function footprints(shapes=[]) {
  const out = []
  for (const s of shapes) {
    if (s.player === false || s.dynamic || s.vx || s.vz) continue
    const h = s.h || 0, top = (s.y || 0)+h/2
    const w = s.w ?? 2*(s.r||0), d = s.d ?? 2*(s.r||0)
    // Solid blocks that stand up out of the street, not props, decks or trim.
    if (h < 6 || top < -12 || w*d < 60 || /^(trim|prop|sign|pier|rail|bridge|awning|canopy|pole|spar|ship)$/.test(s.tag||'')) continue
    out.push([s.x,s.z,w/2,d/2,s.yaw||0,top-street])
  }
  out.sort((a,b)=>a[5]-b[5])
  return new Float32Array(out.flat())
}

// Paint the water and the footprints once onto a canvas in world units,
// north up. Flat colour and no outlines: at the map's size the bands read
// as the shape of the city.
function paint(blocks,water) {
  if (!blocks?.length || typeof document === 'undefined') return null
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity
  for (let i = 0; i < blocks.length; i += 6) {
    const r = Math.hypot(blocks[i+2],blocks[i+3])
    x0 = Math.min(x0,blocks[i]-r); x1 = Math.max(x1,blocks[i]+r)
    z0 = Math.min(z0,blocks[i+1]-r); z1 = Math.max(z1,blocks[i+1]+r)
  }
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil((x1-x0)/plan)+2
  canvas.height = Math.ceil((z1-z0)/plan)+2
  const c = canvas.getContext('2d')
  if (!c) return null
  // The water, asked of the world itself in runs along each row of cells.
  if (water) {
    const cell = 2
    c.fillStyle = river
    for (let y = 0; y < canvas.height; y += cell) {
      const z = z0+(y+cell/2-1)*plan
      let from = -1
      for (let x = 0; x <= canvas.width; x += cell) {
        const wet = x < canvas.width && water(x0+(x+cell/2-1)*plan,z)
        if (wet && from < 0) from = x
        else if (!wet && from >= 0) { c.fillRect(from,y,x-from,cell); from = -1 }
      }
    }
  }
  for (let i = 0; i < blocks.length; i += 6) {
    const [x,z,w,d,yaw,height] = blocks.subarray(i,i+6)
    const cos = Math.cos(yaw), sin = Math.sin(yaw)
    c.fillStyle = roofs[band(height)]
    // Local +Z turns towards +X with positive yaw.
    c.setTransform(cos,-sin,sin,cos,(x-x0)/plan+1,(z-z0)/plan+1)
    c.fillRect(-w/plan,-d/plan,2*w/plan,2*d/plan)
  }
  return {canvas,x0:x0-plan,z0:z0-plan}
}

export function minimap(parent,blocks,water,landmarks=[]) {
  let city = null, painted = false, zoomReach = baseReach
  const canvas = document.createElement('canvas')
  canvas.className = 'map'
  canvas.setAttribute('aria-hidden','true')
  parent.append(canvas)
  const c = canvas.getContext('2d')
  let size = 0, scale = 1, last = -1, kept = true

  function fit() {
    const css = canvas.clientWidth
    const ratio = Math.min(2,devicePixelRatio||1)
    if (!css || Math.round(css*ratio) === size) return
    size = Math.round(css*ratio)
    canvas.width = canvas.height = size
    scale = ratio
  }

  // Without marks, show the city plan, landmarks, camera cone, player and north.
  function draw(run,camera,now,marks=true) {
    // A dozen times a second, and at once when the marks come or go.
    if (now-last < .08 && now >= last && marks === kept) return
    last = now
    kept = marks
    fit()
    if (!size) return
    const {course,mark,state} = run
    const e = camera.matrixWorld.elements
    // Forward on the ground, from the camera's own axes.
    let fx = -e[8], fz = -e[10]
    const fl = Math.hypot(fx,fz) || 1
    fx /= fl; fz /= fl
    const p = run.motor?.position || camera.position
    const mv = run.motor?.velocity
    const spd = mv ? Math.hypot(mv.x||0,mv.z||0) : 0
    // Smoothly widen radar view at high swing speeds so upcoming blocks read early.
    const wantReach = baseReach + Math.min(180, Math.max(0, spd - 14) * 4.5)
    zoomReach += (wantReach - zoomReach) * 0.16
    const r = size/2, edge = r-5*scale, k = edge/zoomReach
    // Ground offsets to the canvas: forward is up, right is right.
    const sx = (x,z)=>r+((x-p.x)*-fz+(z-p.z)*fx)*k
    const sy = (x,z)=>r-((x-p.x)*fx+(z-p.z)*fz)*k
    c.clearRect(0,0,size,size)
    c.save()
    c.beginPath()
    c.arc(r,r,r-1.5*scale,0,2*Math.PI)
    c.fillStyle = ground
    c.fill()
    c.save()
    c.clip()
    if (!painted) { painted = true; city = paint(blocks,water) }
    if (city) {
      // The plan under the map, turned with the view: world to canvas is
      // the same turn and scale as the dots below.
      const m = k*plan, ox = city.x0-p.x, oz = city.z0-p.z
      c.setTransform(-fz*m,-fx*m,fx*m,-fz*m,r+k*(-fz*ox+fx*oz),r-k*(fx*ox+fz*oz))
      c.drawImage(city.canvas,0,0)
      c.setTransform(1,0,0,1,0,0)
    }
    // Subtle inner distance ring (50% radar reach) for instant scale reading
    c.strokeStyle = 'rgba(70,224,212,0.16)'
    c.lineWidth = Math.max(1,scale*0.85)
    c.beginPath()
    c.arc(r,r,edge*0.5,0,2*Math.PI)
    c.stroke()
    // Translucent camera FOV sight cone pointing forward
    const cone = c.createRadialGradient?.(r,r,2*scale,r,r,edge*0.72)
    if (cone?.addColorStop) {
      cone.addColorStop(0,'rgba(70,224,212,0.28)')
      cone.addColorStop(1,'rgba(70,224,212,0)')
      c.fillStyle = cone
    } else {
      c.fillStyle = 'rgba(70,224,212,0.16)'
    }
    c.beginPath()
    c.moveTo(r,r)
    c.arc(r,r,edge*0.72,-Math.PI/2-0.46,-Math.PI/2+0.46)
    c.closePath()
    c.fill()
    // Subtle rotating sonar sweep arc so the radar feels alive
    const sweepAng = ((run.t || 0) * 1.45) % (Math.PI * 2) - Math.PI / 2
    c.save()
    c.strokeStyle = 'rgba(70,224,212,0.22)'
    c.lineWidth = Math.max(1, 1.4 * scale)
    c.beginPath()
    c.moveTo(r, r)
    c.lineTo(r + Math.cos(sweepAng) * edge, r + Math.sin(sweepAng) * edge)
    c.stroke()
    c.restore()
    c.restore()
    // Crisp dark+teal radar bezel + subtle 30° compass rim ticks
    c.lineWidth = 3*scale
    c.strokeStyle = ink
    c.beginPath()
    c.arc(r,r,r-1.5*scale,0,2*Math.PI)
    c.stroke()
    c.lineWidth = 1.4*scale
    c.strokeStyle = 'rgba(70,224,212,0.68)'
    c.beginPath()
    c.arc(r,r,r-1.8*scale,0,2*Math.PI)
    c.stroke()
    c.strokeStyle = 'rgba(255,237,207,0.34)'
    c.lineWidth = Math.max(1, 0.9 * scale)
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2
      const inR = edge - (i % 3 === 0 ? 4.2 : 2.5) * scale
      c.beginPath()
      c.moveTo(r + Math.cos(a) * inR, r + Math.sin(a) * inR)
      c.lineTo(r + Math.cos(a) * edge, r + Math.sin(a) * edge)
      c.stroke()
    }
    c.restore()
    // District landmarks (always visible in free roam & race for easy orientation!)
    for (const lm of landmarks) {
      if (!lm?.compass || !lm.pos) continue
      let lx = sx(lm.pos[0],lm.pos[2])-r, ly = sy(lm.pos[0],lm.pos[2])-r
      const ld = Math.hypot(lx,ly), lim = edge-4.5*scale
      const out = ld > lim
      if (out) { lx *= lim/ld; ly *= lim/ld }
      const dSize = (out ? 2.4 : 3.2)*scale
      c.save()
      c.translate(r+lx,r+ly)
      c.rotate(Math.PI/4)
      c.fillStyle = lm.color || '#ffd166'
      c.strokeStyle = ink
      c.lineWidth = 1.4*scale
      c.fillRect(-dSize/2,-dSize/2,dSize,dSize)
      c.strokeRect(-dSize/2,-dSize/2,dSize,dSize)
      c.restore()
    }
    // Enemy sentry drone blips helper (pulsing crimson diamonds; gold when charging EMP!)
    const drawDroneBlip = (b, forceClear = false) => {
      const pulse = 0.78 + 0.22 * Math.sin((run.t || 0) * 9)
      let bx = sx(b.x, b.z) - r, by = sy(b.x, b.z) - r
      const bd = Math.hypot(bx, by), lim = edge - 4 * scale
      const out = bd > lim
      if (out) { bx *= lim / bd; by *= lim / bd }
      // Push very-close (<16px) drone markers slightly out from center when drawn on top of arrow
      if (forceClear && bd < 15 * scale) {
        const ang = bd > 0.5 ? Math.atan2(by, bx) : -Math.PI / 2
        bx = Math.cos(ang) * 15 * scale
        by = Math.sin(ang) * 15 * scale
      }
      if (!out && (b.hot || bd < 24 * scale)) {
        const ringR = (b.hot ? 7.2 : 5.8) * scale * (0.88 + 0.22 * pulse)
        c.beginPath()
        c.arc(r + bx, r + by, ringR, 0, Math.PI * 2)
        c.strokeStyle = b.hot ? 'rgba(255,209,102,0.75)' : 'rgba(255,71,87,0.68)'
        c.lineWidth = 1.4 * scale
        c.stroke()
      }
      const bs = (b.hot ? 4.8 : out ? 3.2 : 4.2) * scale * (b.hot ? pulse : 1)
      c.save()
      c.translate(r + bx, r + by)
      c.rotate(Math.PI / 4)
      c.fillStyle = b.hot ? '#ffd166' : '#ff4757'
      c.strokeStyle = ink
      c.lineWidth = 1.5 * scale
      c.fillRect(-bs / 2, -bs / 2, bs, bs)
      c.strokeRect(-bs / 2, -bs / 2, bs, bs)
      c.restore()
    }
    const nearBlips = []
    if (run.blips?.length) {
      for (const b of run.blips) {
        const bd = Math.hypot(sx(b.x, b.z) - r, sy(b.x, b.z) - r)
        if (bd < 20 * scale || b.hot) nearBlips.push(b)
        else drawDroneBlip(b, false)
      }
    }
    // The checkpoint to reach, bright, and once one is passed the one after
    // it, small and faint. Held on the rim when far. No line of the course.
    if (marks && state !== 'idle') for (let j=mark>0?1:0;j>=0;j--) {
      const ring = course[mark+j]
      if (!ring) continue
      const dot = j ? 3 : 5.5
      let x = sx(ring.x,ring.z)-r, y = sy(ring.x,ring.z)-r
      const d = Math.hypot(x,y), out = d > edge-dot*scale
      if (out) { x *= (edge-dot*scale)/d; y *= (edge-dot*scale)/d }
      c.globalAlpha = j ? .45 : 1
      c.beginPath()
      if (out) {
        // A wedge pointing on, out past the rim.
        const a = Math.atan2(y,x), w = dot*1.5*scale
        c.moveTo(r+x+Math.cos(a)*w,r+y+Math.sin(a)*w)
        c.lineTo(r+x+Math.cos(a+2.3)*w,r+y+Math.sin(a+2.3)*w)
        c.lineTo(r+x+Math.cos(a-2.3)*w,r+y+Math.sin(a-2.3)*w)
        c.closePath()
      } else c.arc(r+x,r+y,Math.max(dot,ring.r*k/scale)*scale,0,2*Math.PI)
      c.fillStyle = j ? cool : '#ffd166'
      c.fill()
      // A dark ring keeps it apart from the gold towers and the water.
      c.globalAlpha = j ? .8 : 1
      c.lineWidth = 2*scale
      c.strokeStyle = ink
      c.stroke()
      c.globalAlpha = 1
    }
    // You, always pointing up.
    const s = 6*scale
    c.beginPath()
    c.moveTo(r,r-s*1.3)
    c.lineTo(r+s*.85,r+s)
    c.lineTo(r,r+s*.45)
    c.lineTo(r-s*.85,r+s)
    c.closePath()
    c.fillStyle = arrow
    c.fill()
    c.lineJoin = 'round'
    c.lineWidth = 2*scale
    c.strokeStyle = ink
    c.stroke()
    // Render close-range (<~80m) & EMP-hot enemy drones ABOVE the arrow rim so they are never hidden!
    for (const b of nearBlips) drawDroneBlip(b, true)
    // North, on the rim.
    const nx = sx(p.x,p.z+1)-r, ny = sy(p.x,p.z+1)-r, nl = Math.hypot(nx,ny) || 1
    c.font = `800 ${9*scale}px Vazirmatn,sans-serif`
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.lineWidth = 3*scale
    c.strokeStyle = ink
    c.strokeText('ش',r+nx/nl*(edge-3*scale),r+ny/nl*(edge-3*scale))
    c.fillStyle = paper
    c.fillText('ش',r+nx/nl*(edge-3*scale),r+ny/nl*(edge-3*scale))
  }
  return {draw,canvas}
}
