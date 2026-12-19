import { EXACT, WORDS } from './faDict.js'
export { EXACT, WORDS }
// Shared worker-safe Persian typography & signage localization helper for Tartan's city.
// Works seamlessly on both DOM Canvas2D and Web Worker OffscreenCanvas.

export const FA_FONT = "'Vazirmatn', 'DejaVu Sans', 'Noto Sans Arabic', Tahoma, sans-serif"

const PERSIAN_RE = /\p{Script=Arabic}/u
const LATIN = /\p{Script=Latin}+(?:['’]\p{Script=Latin}+)*/gu
const lookup = (dict,key) => Object.hasOwn(dict,key) ? dict[key] : null
const DIGIT_MAP = '۰۱۲۳۴۵۶۷۸۹'

export function isPersian(value) {
  return PERSIAN_RE.test(String(value ?? ''))
}

export function faDigits(value) {
  return String(value ?? '').replace(/[0-9٠-٩]/g, d => DIGIT_MAP[d.charCodeAt(0)&15])
}

// Collapse spaced display lettering anywhere in a string:
// "M A R K E T" -> "MARKET", "F R U I T   ·   I C E" -> "FRUIT · ICE", "W. S. F. R. T." -> "W.S.F.R.T."
function collapseSpaced(raw) {
  let s = String(raw ?? '').trim()
  if (!s) return s
  // First collapse dotted initials like "W. S.   F. R. T." -> "W.S. F.R.T."
  s = s.replace(/\b([A-Za-z]\.)\s+(?=[A-Za-z]\.)/g, '$1')
  // Collapse spaced single letters inside each separator-delimited chunk
  return s
    .split(/(\s*[·•|/—&*]\s*)/)
    .map(part => {
      if(!part.trim() || /^[·•|/—&*]$/.test(part.trim()))return part
      const chunks=part.trim().split(/\s{3,}/)
      const initials=t=>/^(?:\p{Script=Latin}\s+)+\p{Script=Latin}\.?$/u.test(t)
      if(chunks.length>1 && chunks.every(t=>/^\p{Script=Latin}$/u.test(t)))return chunks.join('')
      return chunks.map(t=>initials(t)?t.replace(/\s+/g,''):t).join(' ')
    })
    .join('')
    .replace(/\s*([·•|/—&*])\s*/g,' $1 ').replace(/\s{2,}/g, ' ')
    .trim()
}


const initial = { A:'آ', B:'ب', C:'س', D:'د', E:'هـ', F:'ف', G:'گ', H:'ه', I:'ی', J:'ج', K:'ک', L:'ل', M:'م', N:'ن', O:'و', P:'پ', Q:'ق', R:'ر', S:'س', T:'ت', U:'و', V:'و', W:'و', X:'کس', Y:'ی', Z:'ز' }
const diphthongs = { SH:'ش', CH:'چ', TH:'ت', PH:'ف', GH:'غ', KH:'خ', QU:'کو', WH:'و', EE:'ی', OO:'و', OU:'او', AU:'آ', AI:'ای', CK:'ک' }
const transliterate = raw => {
  const word=raw.normalize('NFKD').replace(/[^A-Z]/g,'')
  // Identifiers and acronyms are letter-by-letter; proper names keep their
  // sounds. City-specific names and copy are authored in EXACT/WORDS first.
  if (!/[AEIOU]/.test(word) || word.length<3) return [...word].map(c=>initial[c]).join('')
  return word.replace(/(?<=[A-Z])E$/,'').match(/SH|CH|TH|PH|GH|KH|QU|WH|EE|OO|OU|AU|AI|CK|[A-Z]/g)
    ?.map(c=>diphthongs[c] || initial[c]).join('') || ''
}

export function faText(raw) {
  const str = String(raw ?? '').trim()
  if (!str) return ''
  if (!/\p{Script=Latin}/u.test(str) && !/[$¢]/.test(str)) return faDigits(str)
  const fare = str.match(/^\$?\s*([\d۰-۹]+(?:\.[\d۰-۹]{1,2})?)\s*¢?$/)
  if (fare) return faDigits(fare[1].replace(/\.(00|۰۰)$/, ''))+' تومان'

  const key = collapseSpaced(str).toUpperCase().replace(/[۰-۹٠-٩]/g,c=>c.charCodeAt(0)&15)
  let v = lookup(EXACT,key)
  if (!v) {
    const norm=key.replace(/\s*&\s*/g,' & ').replace(/\s*[•·]\s*/g,' ').replace(/\s*\.\s*/g,' ').replace(/\s+/g,' ').trim()
    v=lookup(EXACT,norm)
  }
  if (v && !/\p{Script=Latin}/u.test(v)) return faDigits(v)
  if (/^BROOKLYN\s*•\s*N\.?Y\.?$/.test(key)) return 'شهر ری · تهران'
  const cafe=key.match(/^CAF[ÉE]\s+(\d+)\s+ENTRANCE$/)
  if(cafe)return 'ورودی کافهٔ '+faDigits(cafe[1])

  let m
  if ((m = key.match(/^(BAY|SLIP|PIER)\s*(\d+)(?:\s*\/\s*(RECEIVING))?$/))) {
    const label = { BAY:'سکوی', SLIP:'گذر', PIER:'اسکله' }[m[1]]
    return `${label} ${faDigits(m[2])}${m[3]?' · پذیرش بار':''}`
  }
  if ((m = key.match(/^B(\d+)$/))) return 'خ'+faDigits(m[1])
  if ((m = key.match(/^LIGHT\s*WT\s*([\d,]+)$/))) return 'وزن خالی '+faDigits(m[1])
  if ((m = key.match(/^LD\s*LIMIT\s*([\d,]+)$/))) return 'سقف بار '+faDigits(m[1])
  if ((m = key.match(/^MAX\s*GROSS\s*([\d,]+)\s*KG$/))) return 'وزن کل '+faDigits(m[1])+' کیلوگرم'
  if ((m = key.match(/^TARE\s*([\d,]+)\s*KG$/))) return 'وزن خالی '+faDigits(m[1])+' کیلوگرم'
  if ((m = key.match(/^([A-Z]{1,3})\s*-?(\d[\d\s-]*)$/))) return `${lookup(EXACT,m[1]) || transliterate(m[1])} ${faDigits(m[2])}`
  if (/^[A-Z]$/.test(key)) return ({K:'ک',V:'و',N:'شمال',S:'جنوب',E:'شرق',W:'غرب'})[key] || initial[key]
  const out=(v||key)
    .replace(/(\d+)\s*(AM|PM)\b/g,(_,d,part)=>d+(part==='PM'?' شب':' صبح'))
    .replace(/(\d)\s*(M|KG|KM|LB|LBS|T|V|K)\b/g,(_,d,unit)=>d+' '+({M:'متر',KG:'کیلوگرم',KM:'کیلومتر',LB:'پوند',LBS:'پوند',T:'تن',V:'ولت',K:'هزار'})[unit])
    .replace(/\$\s*(\d+(?:\.\d+)?)/g,'$1 تومان').replace(/(\d+(?:\.\d+)?)\s*¢/g,'$1 تومان')
    .replace(/(?:\bS W L\b)/g,'SWL').replace(/\bCO\./g,'شرکت')
    .replace(/\bNO\.?\s*(?=\d)/g,'شمارهٔ ')
    .replace(/&/g,' و ')
    .replace(/^THE\s+/, '')
    .replace(LATIN,word=>lookup(WORDS,word) || lookup(EXACT,word) || transliterate(word))
  return faDigits(out.replace(/\p{Script=Latin}+/gu,transliterate).replace(/\s{2,}/g,' ').trim())
}

export function faFont(fontStr = '700 20px sans-serif') {
  const m = String(fontStr).match(/(\d+(?:\.\d+)?)\s*px/i)
  const px = m ? m[1] : '20'
  const weightMatch = String(fontStr).match(/\b(100|200|300|400|500|600|700|800|900|bold|normal)\b/i)
  const weight = weightMatch ? weightMatch[1] : '700'
  return `${weight} ${px}px ${FA_FONT}`
}

export function faMeasure(ctx, raw) {
  const txt = faText(raw)
  if (!txt) return 0
  const prevFont=ctx.font
  ctx.font=faFont(prevFont)
  const width=ctx.measureText(txt).width
  ctx.font=prevFont
  return width
}

function drawText(ctx,method,raw,x,y,maxWidth) {
  const txt=faText(raw)
  if(!txt)return
  // Use the same physical left/right anchors as the source art. Resolve
  // start/end before switching the bidi paragraph direction to Persian.
  const font=ctx.font, dir=ctx.direction, align=ctx.textAlign
  ctx.font=faFont(font)
  if(align==='start'||align==='end') ctx.textAlign=(align==='start') !== (dir==='rtl')?'left':'right'
  if('direction' in ctx)ctx.direction='rtl'
  if(maxWidth==null)ctx[method](txt,x,y)
  else if(maxWidth>0)ctx[method](txt,x,y,maxWidth)
  if('direction' in ctx)ctx.direction=dir
  ctx.textAlign=align
  ctx.font=font
}
export function faFill(ctx,raw,x,y,maxWidth) { drawText(ctx,'fillText',raw,x,y,maxWidth) }
export function faStroke(ctx,raw,x,y,maxWidth) { drawText(ctx,'strokeText',raw,x,y,maxWidth) }

// A single shaped line in a canvas art slot, centered by actual ink bounds;
// punctuation and digits stay in the same run. Never split up Persian words
// to reuse old Latin character tiles. Coordinates are the top-left of the slot.
export function faBox(c,raw,x,y,w,h,{ink,stroke,line=1,weight=900,slant=0}={}) {
  const str=faText(raw)
  if(!str || !(w>0 && h>0))return
  c.save()
  c.font=`${weight} 64px ${FA_FONT}`
  c.direction='rtl'; c.textAlign='left'; c.textBaseline='alphabetic'
  const m=c.measureText(str)
  const a=m.actualBoundingBoxAscent,d=m.actualBoundingBoxDescent
  const left=m.actualBoundingBoxLeft,right=m.actualBoundingBoxRight
  const sy=h/Math.max(1,a+d)
  const sx=Math.min(sy*1.32,w/Math.max(1,left+right+(a+d)*Math.abs(slant)))
  const yScale=Math.min(sy,sx*1.25)
  c.translate(x+w/2,y+h/2)
  c.scale(sx,yScale)
  if(slant)c.transform(1,0,slant,1,0,0)
  const u=(left-right)/2,v=(a-d)/2
  if(stroke){c.strokeStyle=stroke;c.lineJoin='round';c.lineWidth=line/Math.max(.025,Math.min(sx,yScale));c.strokeText(str,u,v)}
  if(ink!==false){if(ink)c.fillStyle=ink;c.fillText(str,u,v)}
  c.restore()
}

// Render a crisp glowing 3D-inspired Persian neon/enamel panel for rooftop/blade signs.
export function faNeonCanvas(text, width, height, { bg = '#1e4265', ink = '#57dfdc', border = '#96537d', vertical = false } = {}) {
  if (typeof document === 'undefined') return null
  text = faText(text)
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  const g = c.getContext('2d')

  // Brushed enamel dark metallic backdrop gradient so neon tubes pop with depth
  const grad = g.createLinearGradient(0, 0, 0, height)
  grad.addColorStop(0, '#0a0f18')
  grad.addColorStop(0.5, bg)
  grad.addColorStop(1, '#080c14')
  g.fillStyle = grad
  g.fillRect(0, 0, width, height)

  // Subtle horizontal neon louver scanlines for authentic retro-modern Tehran fascia texture
  g.fillStyle = 'rgba(0,0,0,0.22)'
  for (let y = 0; y < height; y += 8) g.fillRect(0, y, width, 2)

  // Radial backlit sheen centered behind the calligraphy
  const rad = g.createRadialGradient(width * 0.5, height * 0.5, 4, width * 0.5, height * 0.5, Math.max(width, height) * 0.56)
  rad.addColorStop(0, ink + '33')
  rad.addColorStop(0.55, ink + '12')
  rad.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = rad
  g.fillRect(0, 0, width, height)

  // Double neon perimeter tube (outer colored glow + crisp bright inner core)
  const lw = Math.max(4, Math.min(width, height) * 0.042)
  g.save()
  g.strokeStyle = border
  g.lineWidth = lw
  g.shadowColor = border
  g.shadowBlur = lw * 2.4
  g.strokeRect(lw * 0.9, lw * 0.9, width - lw * 1.8, height - lw * 1.8)
  g.strokeStyle = 'rgba(255,255,255,0.68)'
  g.lineWidth = Math.max(1.5, lw * 0.28)
  g.shadowBlur = 0
  g.strokeRect(lw * 0.9, lw * 0.9, width - lw * 1.8, height - lw * 1.8)
  g.restore()

  // Corner mounting rivet studs
  g.fillStyle = 'rgba(255,235,200,0.35)'
  const rOff = lw * 2.1
  for (const [rx, ry] of [[rOff, rOff], [width - rOff, rOff], [rOff, height - rOff], [width - rOff, height - rOff]]) {
    g.beginPath()
    g.arc(rx, ry, Math.max(2, lw * 0.35), 0, Math.PI * 2)
    g.fill()
  }

  // Two-pass joined Persian neon lettering (wide colored glow + hot-white tube filament core)
  g.save()
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.direction = 'rtl'
  let maxW, size
  if (vertical) {
    g.translate(width / 2, height / 2)
    g.rotate(-Math.PI / 2)
    size = Math.round(Math.min(width * 0.62, height * 0.24))
    maxW = height * 0.84
  } else {
    g.translate(width / 2, height / 2 + 2)
    size = Math.round(Math.min(height * 0.60, width * 0.27))
    maxW = width * 0.85
  }
  g.font = `900 ${size}px ${FA_FONT}`
  g.fillStyle = ink
  g.shadowColor = ink
  g.shadowBlur = Math.max(16, Math.min(width, height) * 0.20)
  g.fillText(text, 0, 0, maxW)
  g.shadowBlur = Math.max(6, Math.min(width, height) * 0.08)
  g.fillText(text, 0, 0, maxW)
  g.shadowBlur = 0
  g.fillStyle = 'rgba(255,255,255,0.82)'
  g.globalAlpha = 0.55
  g.fillText(text, 0, 0, maxW)
  g.restore()
  return c
}

function faNeonHaloCanvas(ink) {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 64
  const g = c.getContext('2d')
  const grad = g.createRadialGradient(64, 32, 4, 64, 32, 62)
  grad.addColorStop(0, ink + '58')
  grad.addColorStop(0.45, ink + '26')
  grad.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 64)
  return c
}

// Cached Three.js 3D neon sign assemblies shared across rooftop & waterfront billboards.
const _neonMatCache = new Map()
const _neonHaloCache = new Map()
let _neonHousingMat = null
export function mountNeonSign(scene, { THREE, x, y, z, w, h, yaw = 0, text, bg = '#152e4a', ink = '#57dfdc', border = '#75f0ea', vertical = false }) {
  if (!scene || !THREE || typeof document === 'undefined') return
  const key = `${text}|${bg}|${ink}|${border}|${vertical ? 1 : 0}`
  let mat = _neonMatCache.get(key)
  if (!mat) {
    const canvas = faNeonCanvas(text, vertical ? 160 : 512, vertical ? 512 : 160, { bg, ink, border, vertical })
    if (!canvas) return
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 4
    mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.FrontSide, fog: true, toneMapped: false })
    _neonMatCache.set(key, mat)
  }
  let haloMat = _neonHaloCache.get(ink)
  if (!haloMat) {
    const hc = faNeonHaloCanvas(ink)
    if (hc) {
      const htex = new THREE.CanvasTexture(hc)
      htex.colorSpace = THREE.SRGBColorSpace
      haloMat = new THREE.MeshBasicMaterial({
        map: htex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: true,
        toneMapped: false,
      })
      _neonHaloCache.set(ink, haloMat)
    }
  }
  if (!_neonHousingMat) {
    _neonHousingMat = new THREE.MeshStandardMaterial({
      color: 0x161a24,
      metalness: 0.72,
      roughness: 0.36,
    })
  }
  const group = new THREE.Group()
  group.name = `Neon:${text}`
  group.position.set(x, y, z)
  group.rotation.y = yaw

  const depth = Math.max(0.14, Math.min(0.42, Math.min(w, h) * 0.12))
  // Anodized metal housing bezel gives every sign real 3D silhouette & parallax
  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(w * 1.03, h * 1.05, depth), _neonHousingMat)
  cabinet.position.z = -depth * 0.55
  group.add(cabinet)

  // Recessed glowing Persian neon front face
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat)
  face.position.z = 0.01
  group.add(face)

  // Subtle ambient additive neon halo spilling off the sign face
  if (haloMat) {
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.48, h * 1.72), haloMat)
    halo.position.z = 0.04
    group.add(halo)
  }

  scene.add(group)
}

// Await bundled Vazirmatn webfont before procedural city Canvas2D textures bake.
export async function ensurePersianFont() {
  if (typeof document === 'undefined' || !document.fonts) return
  try {
    await Promise.race([
      Promise.all([
        ...[400,600,700,800,900].map(w=>document.fonts.load(`${w} 32px Vazirmatn`,'تارتن تهران ۰۱۲۳۴۵۶۷۸۹')),
        document.fonts.ready,
      ]),
      new Promise(resolve => setTimeout(resolve, 1800)),
    ])
  } catch { /* Fallback font stack remains safe */ }
}
