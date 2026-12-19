import { MathUtils } from 'three'
const { clamp, lerp, smoothstep } = MathUtils
const wrap = u => u - Math.floor(u)

// Retargeted toe strike / toe-off windows in normalized source time. The
// clock counts alternating steps, including both cycles in the power run.
export const GAITS = {
  walk_city:    { hits:[.320,.815],          stance:[.456,.442],           metres:1.68 },
  run_light:    { hits:[.776,1.286],         stance:[.249,.254],           metres:1.82 },
  sprint:       { hits:[.137,.383,.644,.887],stance:[.161,.151,.165,.153], metres:6.17 },
  sprint_ninja: { hits:[.231,.756],          stance:[.434,.430],           metres:3.35 },
  sneak:        { hits:[.234,.730],          stance:[.474,.456],           metres:1.42 },
}

function interval(g,k) {
  return g.hits[(k+1)%g.hits.length] + (k+1===g.hits.length ? 1 : 0) - g.hits[k]
}
export function stanceFraction(name,n) {
  const g=GAITS[name], k=n%g.hits.length
  return clamp(g.stance[k]/interval(g,k),.25,.97)
}
export function gaitSample(name,steps,duty,out) {
  const g=GAITS[name], i=Math.floor(steps), k=i%g.hits.length
  const f=wrap(steps), d=interval(g,k), lift=g.stance[k]
  // Match toe-off as well as strike. A simple phase lerp blurs a lifted
  // foot with a planted one at transition speeds and paints a sliding step.
  out.u=wrap(g.hits[k]+(f<duty ? lift*f/duty : lerp(lift,d,(f-duty)/(1-duty))))
  const on=smoothstep(f,0,.075)*(1-smoothstep(f,duty*.86,duty))
  out[k&1]=on
  out[1-(k&1)]=0
  return out
}

export const strideMetres=(name,clip,scale)=>(clip.travel ? clip.travel*scale : GAITS[name].metres)/GAITS[name].hits.length

export function groundBlend(speed,out) {
  if (speed<4.55) {
    out.a='walk_city'; out.b='run_light'; out.mix=smoothstep(speed,2.7,4.55)
  } else if (speed<10.8) {
    out.a='run_light'; out.b='sprint'; out.mix=smoothstep(speed,4.55,7.15)
  } else {
    out.a='sprint'; out.b='sprint_ninja'; out.mix=smoothstep(speed,10.8,16.5)
  }
  return out
}

export function stepRate(speed,metres,turn=0) {
  return clamp(Math.max(0,speed)/metres + (.12+.26*(1-smoothstep(speed,1,3)))*Math.abs(turn),0,lerp(5.85,7.45,smoothstep(speed,11,17.4)))
}
