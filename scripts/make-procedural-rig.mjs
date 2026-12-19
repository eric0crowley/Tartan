// Generate a clean-room, MIT-licensed procedural humanoid base mesh and
// skeleton (`out/scans/Carla.glb`) matching all joint names, A-pose
// geometry bounds, and animation expectations of `src/player/*` and
// `scripts/pack.mjs`. Zero external or proprietary assets required.
import { mkdirSync } from 'node:fs'
import * as T from 'three'
import { Document, NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import sharp from 'sharp'

const { sin, cos, exp, PI, max, min, sqrt } = Math
const smoothstep = (a, b, x) => { const u = max(0, min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u) }
const TAU = 2 * PI
const D = PI / 180
const qEuler = (rx, ry, rz) => {
  const q = new T.Quaternion().setFromEuler(new T.Euler(rx * D, ry * D, rz * D, 'YXZ'))
  return [q.x, q.y, q.z, q.w]
}
const qMul = (a, b) => {
  const qa = new T.Quaternion(...a), qb = new T.Quaternion(...b)
  qa.multiply(qb)
  return [qa.x, qa.y, qa.z, qa.w]
}
const qInv = a => {
  const q = new T.Quaternion(...a).invert()
  return [q.x, q.y, q.z, q.w]
}

// World-space bind joints (metres, Y-up, +Z forward) calibrated to the
// exact anatomical coordinates used by tailor.js, figure.js, hair.js,
// shoes.js, movement.js, acrobat.js, and climb.js.
const Q_ID = [0, 0, 0, 1]
const Q_ARM_L = qMul(qEuler(0, 0, -45), qEuler(180, 0, 0))
const Q_ARM_R = qEuler(0, 0, 45)
const Q_ELBOW_L = qMul(qEuler(0, 0, -45), qMul(qEuler(180, 0, 0), qEuler(0, 8, 0)))
const Q_ELBOW_R = qMul(qEuler(0, 0, 45), qEuler(0, -8, 0))

function buildSkeletonDef() {
  const joints = []
  const add = (name, parent, posMm, q = Q_ID) => {
    joints.push({ name, parent, pos: posMm.map(v => v * 0.001), q })
  }
  add('root', null, [0, 0, 0])
  add('hip', 'root', [0, 899, 0])
  add('spine_01', 'hip', [0, 1020, 0])
  add('spine_02', 'spine_01', [0, 1165, 0])
  add('spine_03', 'spine_02', [0, 1320, 0])
  add('neck', 'spine_03', [0, 1480, 0])
  add('head', 'neck', [0, 1565, 8])
  add('eye_l', 'head', [29, 1615, 92])
  add('eye_r', 'head', [-29, 1615, 92])
  add('jaw', 'head', [0, 1550, 26])
  add('mouth', 'jaw', [0, 1548, 72])

  for (const s of [1, -1]) {
    const k = s > 0 ? '_l' : '_r'
    const qArm = s > 0 ? Q_ARM_L : Q_ARM_R
    const qFore = s > 0 ? Q_ELBOW_L : Q_ELBOW_R
    add('shoulder' + k, 'spine_03', [s * 65, 1385, -8])
    add('upperarm' + k, 'shoulder' + k, [s * 175, 1380, -10], qArm)
    add('lowerarm' + k, 'upperarm' + k, [s * 346, 1209, -14], qFore)
    add('hand' + k, 'lowerarm' + k, [s * 545, 1010, 24], qFore)

    // Hand finger bases along the 45-degree A-pose forearm axis.
    const handOrigin = [s * 545, 1010, 24]
    const dir = new T.Vector3(s * 0.707, -0.707, 0.14).normalize()
    const lat = new T.Vector3(0, 0, 1)
    const fingerSpecs = [
      ['thumb', 22, 34, 18, 22, 18],
      ['index', 62, 24, 24, 20, 16],
      ['middle', 66, 4, 27, 22, 18],
      ['ring', 63, -15, 25, 20, 17],
      ['pinky', 58, -32, 20, 16, 14],
    ]
    for (const [fName, baseAlong, zOff, l1, l2, l3] of fingerSpecs) {
      const p0 = new T.Vector3(...handOrigin)
        .addScaledVector(dir, baseAlong)
        .addScaledVector(lat, zOff)
      if (fName === 'thumb') p0.y -= 10
      const p1 = p0.clone().addScaledVector(dir, l1)
      const p2 = p1.clone().addScaledVector(dir, l2)
      const p3 = p2.clone().addScaledVector(dir, l3)
      add(`${fName}_01${k}`, 'hand' + k, [p0.x, p0.y, p0.z], qFore)
      add(`${fName}_02${k}`, `${fName}_01${k}`, [p1.x, p1.y, p1.z], qFore)
      add(`${fName}_03${k}`, `${fName}_02${k}`, [p2.x, p2.y, p2.z], qFore)
      if (fName === 'middle') {
        add(`middle_end${k}`, `middle_03${k}`, [p3.x, p3.y, p3.z], qFore)
      }
    }

    add('upperleg' + k, 'hip', [s * 96, 899, 0])
    add('lowerleg' + k, 'upperleg' + k, [s * 96, 470, 12])
    add('lowerleg_twist' + k, 'lowerleg' + k, [s * 96, 280, 6])
    add('foot' + k, 'lowerleg_twist' + k, [s * 96, 96, 0])
    add('ball' + k, 'foot' + k, [s * 96, 31, 129])
    add('foot_end' + k, 'ball' + k, [s * 96, 12, 210])
  }
  return joints
}

// Build clean, smooth anatomical mesh regions matching figure.js spatial filters:
// 1. FACE: (y > 1490 && |x| < 100) || (y > 1452 && |x| < 62 && |z| < 65)
// 2. HAND: |x| > 451 && |x| - y + z*.5 > -515
// 3. DENIM: y > 270 && y < 952 && |x| < 220 && z < 148
function buildMesh(joints) {
  const indexOf = Object.fromEntries(joints.map((j, i) => [j.name, i]))
  const pos = []
  const uv = []
  const jIdx = []
  const jWt = []
  const tri = []

  const pushVertex = (xMm, yMm, zMm, u, v, weights) => {
    const id = pos.length / 3
    pos.push(xMm * 0.001, yMm * 0.001, zMm * 0.001)
    uv.push(u, v)
    const pairs = []
    for (let i = 0; i < weights.length; i += 2) {
      if (weights[i + 1] > 0) pairs.push([indexOf[weights[i]], weights[i + 1]])
    }
    pairs.sort((a, b) => b[1] - a[1])
    while (pairs.length < 4) pairs.push([0, 0])
    const sum = pairs.slice(0, 4).reduce((s, p) => s + p[1], 0) || 1
    for (let k = 0; k < 4; k++) {
      jIdx.push(pairs[k][0])
      jWt.push(pairs[k][1] / sum)
    }
    return id
  }

  const loftRingGrid = (cols, rows, sample, closed = true) => {
    const grid = []
    for (let j = 0; j <= rows; j++) {
      const row = []
      for (let i = 0; i <= cols; i++) {
        row.push(sample(i / cols, j / rows, i, j))
      }
      grid.push(row)
    }
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const a = grid[j][i]
        const b = grid[j][i + 1]
        const c = grid[j + 1][i + 1]
        const d = grid[j + 1][i]
        tri.push(a, b, d, b, c, d)
      }
    }
  }

  // 1. Head & Neck (sculpted for features.js portrait coordinates)
  // Eyes sit near (±29, 1615, 104), mouth near (0, 1550, 98), chin near (0, 1510, 82)
  const headRows = 36
  const headCols = 48
  loftRingGrid(headCols, headRows, (u, v) => {
    const a = (u - 0.5) * TAU // a=0 at front +Z
    const y = 1456 + v * 252 // 1456..1708 mm
    let rx, rzFront, rzBack, zOff = 0
    if (y < 1506) {
      // Tapered neck transitioning into jawline
      const t = (y - 1456) / 50
      rx = 48 + 4 * t
      rzFront = 46 + 12 * t
      rzBack = 48 + 4 * t
      zOff = 4 + 6 * t
    } else if (y < 1560) {
      // Jaw & chin rising smoothly into cheeks & lips
      const t = (y - 1506) / 54
      rx = 52 + 20 * sin(t * PI * 0.5)
      rzFront = 72 + 24 * sin(t * PI * 0.5)
      rzBack = 58 + 20 * t
      zOff = 8
    } else if (y < 1660) {
      // Face plane (cheeks, nose bridge, brow)
      const t = (y - 1560) / 100
      rx = 72 + 4 * sin(t * PI)
      rzFront = 98 + 4 * sin(t * PI)
      rzBack = 80 + 8 * sin(t * PI * 0.5)
      zOff = 6
    } else {
      // Forehead & crown closing smoothly into scalp
      const t = (y - 1660) / 48
      const cap = sqrt(max(0.02, 1 - t * t))
      rx = 74 * cap
      rzFront = 98 * cap
      rzBack = 88 * cap
      zOff = 4 - 8 * t
    }
    const sx = sin(a), cz = cos(a)
    let x = rx * sx
    let z = zOff + (cz >= 0 ? rzFront : rzBack) * cz
    // Subtle nose projection along midline y:1572..1622
    if (cz > 0.7 && y > 1568 && y < 1626 && Math.abs(x) < 16) {
      const ny = max(0, 1 - Math.abs(y - 1586) / 26)
      const nx = max(0, 1 - Math.abs(x) / 15)
      z += 11 * ny * ny * nx * nx
    }
    const neckBlend = max(0, min(1, (y - 1475) / 40))
    return pushVertex(x, y, z, 0.25 + 0.2 * u, 0.2 + 0.3 * v, ['neck', 1 - neckBlend, 'head', neckBlend])
  })

  // 2. Denim Trousers (y = 220..948 mm; bottom span 220->374 keeps centroid > 270
  // in figure.js while tucking cleanly inside shoes.js rolled cuff at y=213..226)
  const legY = [
    220, 374, 405, 438, 470, 505, 540, 580, 620, 660, 700, 740, 780, 820, 860, 900, 948
  ]
  for (const s of [1, -1]) {
    const legCols = 24
    const legRows = legY.length - 1
    const thigh = 'upperleg' + (s > 0 ? '_l' : '_r')
    const shin = 'lowerleg' + (s > 0 ? '_l' : '_r')
    const twist = 'lowerleg_twist' + (s > 0 ? '_l' : '_r')
    loftRingGrid(legCols, legRows, (u, v, i, j) => {
      const a = u * TAU
      const y = legY[j]
      const hipFlare = max(0, (y - 720) / 228)
      const calfCurve = exp(-(((y - 360) / 90) ** 2))
      const kneeD = (y - 470) / 105
      const knee = exp(-(kneeD * kneeD))
      const rX = 43 + 8 * calfCurve + 28 * hipFlare + 12 * max(0, (y - 480) / 380) + 4 * knee
      const rZ = 45 + 9 * calfCurve + 24 * hipFlare + 14 * max(0, (y - 480) / 380) + 4 * knee
      const cx = s * (96 - 18 * hipFlare * hipFlare + 5 * max(0, (300 - y) / 80))
      const cz = 8 * knee - 4 * max(0, (y - 680) / 268)
      const x = cx + rX * sin(a)
      const z = cz + rZ * cos(a)
      let weights
      if (y > 830) {
        const t = (y - 830) / 118
        weights = [thigh, 1 - t * 0.7, 'hip', t * 0.7]
      } else if (y > 470) {
        const t = max(0, min(1, (540 - y) / 120))
        weights = [thigh, 1 - t, shin, t]
      } else {
        const t = max(0, min(1, (440 - y) / 180))
        weights = [shin, 1 - t, twist, t]
      }
      return pushVertex(x, y, z, 0.65 + 0.25 * u, 0.1 + 0.75 * ((y - 220) / 728), weights)
    })
  }
  // Rounded pelvis/hip seat inside jacket waist (y = 835..948, tucked above crotch seam)
  loftRingGrid(28, 8, (u, v) => {
    const a = u * TAU
    const y = 835 + v * 113
    const dome = sqrt(max(0.15, sin(v * PI * 0.65)))
    const rx = (118 + 38 * dome)
    const rz = (72 + 26 * dome)
    const x = rx * sin(a)
    const z = rz * cos(a)
    const wHip = min(1, max(0.35, (y - 835) / 85))
    const legName = x >= 0 ? 'upperleg_l' : 'upperleg_r'
    return pushVertex(x, y, z, 0.65 + 0.25 * u, 0.82 + 0.14 * v, ['hip', wHip, legName, 1 - wHip])
  })

  // 3. Sculpted Hands & Articulated Fingers (inside figure.js HAND filter)
  for (const s of [1, -1]) {
    const k = s > 0 ? '_l' : '_r'
    const wrist = new T.Vector3(s * 545, 1010, 24)
    const dir = new T.Vector3(s * 0.707, -0.707, 0.14).normalize()
    const palmNorm = new T.Vector3(-s * 0.707, -0.707, 0).normalize()
    const lat = new T.Vector3().crossVectors(dir, palmNorm).normalize()

    // Palm block (extends proximally into knitted sleeve cuff for seamless join)
    loftRingGrid(16, 8, (u, v) => {
      const a = u * TAU
      const along = -14 + v * 80
      const taper = 0.85 + 0.22 * smoothstep(0, 0.35, v) - 0.08 * v
      const wLat = 37 * taper
      const wThick = 13.5 * (1 - 0.18 * v)
      const p = wrist.clone()
        .addScaledVector(dir, along)
        .addScaledVector(lat, wLat * sin(a))
        .addScaledVector(palmNorm, wThick * cos(a))
      return pushVertex(p.x, p.y, p.z, 0.12 + 0.06 * u, 0.65 + 0.06 * v, ['hand' + k, 1])
    })

    // 5 fingers with 3-joint skinning matching thumb..pinky bones
    const fConfigs = [
      ['thumb', 16, 30, 10, 62, 8.5],
      ['index', 62, 23, 0, 62, 7.2],
      ['middle', 66, 4, 0, 68, 7.4],
      ['ring', 63, -15, 0, 62, 7.0],
      ['pinky', 58, -31, 0, 50, 6.2],
    ]
    for (const [fName, baseAlong, zOff, yDip, len, rad] of fConfigs) {
      const fBase = wrist.clone()
        .addScaledVector(dir, baseAlong)
        .addScaledVector(lat, zOff)
        .addScaledVector(palmNorm, yDip)
      const fDir = fName === 'thumb'
        ? dir.clone().addScaledVector(lat, 0.45).addScaledVector(palmNorm, 0.25).normalize()
        : dir.clone()
      loftRingGrid(10, 9, (u, v) => {
        const a = u * TAU
        const d = v * len
        const tipCap = v > 0.85 ? sqrt(max(0.05, 1 - ((v - 0.85) / 0.15) ** 2)) : 1
        const r = rad * (1 - 0.25 * v) * tipCap
        const p = fBase.clone()
          .addScaledVector(fDir, d)
          .addScaledVector(lat, r * sin(a))
          .addScaledVector(palmNorm, r * 0.9 * cos(a))
        let w
        if (v < 0.35) {
          const t = v / 0.35
          w = [fName + '_01' + k, 1 - t * 0.4, fName + '_02' + k, t * 0.4]
        } else if (v < 0.7) {
          const t = (v - 0.35) / 0.35
          w = [fName + '_02' + k, 1 - t, fName + '_03' + k, t]
        } else {
          w = [fName + '_03' + k, 1]
        }
        return pushVertex(p.x, p.y, p.z, 0.15 + 0.04 * u, 0.72 + 0.05 * v, w)
      })
    }
  }

  // Compute smooth vertex normals
  const vCount = pos.length / 3
  const norm = new Float32Array(pos.length)
  const pA = new T.Vector3(), pB = new T.Vector3(), pC = new T.Vector3()
  const cb = new T.Vector3(), ab = new T.Vector3()
  for (let i = 0; i < tri.length; i += 3) {
    const i0 = tri[i], i1 = tri[i + 1], i2 = tri[i + 2]
    pA.fromArray(pos, i0 * 3)
    pB.fromArray(pos, i1 * 3)
    pC.fromArray(pos, i2 * 3)
    cb.subVectors(pC, pB)
    ab.subVectors(pA, pB)
    cb.cross(ab)
    for (const idx of [i0, i1, i2]) {
      norm[idx * 3] += cb.x
      norm[idx * 3 + 1] += cb.y
      norm[idx * 3 + 2] += cb.z
    }
  }
  for (let i = 0; i < vCount; i++) {
    pA.fromArray(norm, i * 3).normalize()
    norm[i * 3] = pA.x; norm[i * 3 + 1] = pA.y; norm[i * 3 + 2] = pA.z
  }

  return {
    positions: new Float32Array(pos),
    normals: norm,
    uvs: new Float32Array(uv),
    joints0: new Uint16Array(jIdx),
    weights0: new Float32Array(jWt),
    indices: new Uint16Array(tri),
  }
}

async function makeTexture() {
  // Neutral painted 1024x1024 texture with subtle skin/denim warmth so
  // layers.js luma(texture2D(scan, tex)) shades smoothly everywhere.
  const size = 512
  const buf = Buffer.alloc(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const k = (y * size + x) * 4
      const v = Math.round(196 + 18 * sin(x * 0.05) * cos(y * 0.05))
      buf[k] = v; buf[k + 1] = Math.round(v * 0.96); buf[k + 2] = Math.round(v * 0.94); buf[k + 3] = 255
    }
  }
  return sharp(buf, { raw: { width: size, height: size, channels: 4 } })
    .resize(2048, 2048)
    .jpeg({ quality: 92 })
    .toBuffer()
}

async function main() {
  const jointsDef = buildSkeletonDef()
  const meshData = buildMesh(jointsDef)
  const texBytes = await makeTexture()

  const doc = new Document()
  const buf = doc.createBuffer()
  const scene = doc.createScene('Scene')

  // Compute local translations, local rotations, and inverseBindMatrices
  const indexOf = Object.fromEntries(jointsDef.map((j, i) => [j.name, i]))
  const nodes = jointsDef.map(j => doc.createNode(j.name))
  const ibmData = new Float32Array(jointsDef.length * 16)

  for (let i = 0; i < jointsDef.length; i++) {
    const j = jointsDef[i]
    const worldMat = new T.Matrix4().compose(
      new T.Vector3(...j.pos),
      new T.Quaternion(...j.q),
      new T.Vector3(1, 1, 1)
    )
    const invMat = worldMat.clone().invert()
    ibmData.set(invMat.elements, i * 16)

    if (j.parent) {
      const p = jointsDef[indexOf[j.parent]]
      nodes[indexOf[j.parent]].addChild(nodes[i])
      const pInvQ = new T.Quaternion(...p.q).invert()
      const localPos = new T.Vector3(...j.pos).sub(new T.Vector3(...p.pos)).applyQuaternion(pInvQ)
      const localQ = pInvQ.multiply(new T.Quaternion(...j.q))
      nodes[i].setTranslation([localPos.x, localPos.y, localPos.z])
      nodes[i].setRotation([localQ.x, localQ.y, localQ.z, localQ.w])
    } else {
      nodes[i].setTranslation(j.pos)
      nodes[i].setRotation(j.q)
    }
  }

  const tex = doc.createTexture('Scan').setImage(texBytes).setMimeType('image/jpeg')
  const mat = doc.createMaterial('CarlaMat')
    .setBaseColorTexture(tex)
    .setRoughnessFactor(0.71)
    .setMetallicFactor(0)

  const prim = doc.createPrimitive()
    .setMaterial(mat)
    .setIndices(doc.createAccessor().setBuffer(buf).setType('SCALAR').setArray(meshData.indices))
    .setAttribute('POSITION', doc.createAccessor().setBuffer(buf).setType('VEC3').setArray(meshData.positions))
    .setAttribute('NORMAL', doc.createAccessor().setBuffer(buf).setType('VEC3').setArray(meshData.normals))
    .setAttribute('TEXCOORD_0', doc.createAccessor().setBuffer(buf).setType('VEC2').setArray(meshData.uvs))
    .setAttribute('JOINTS_0', doc.createAccessor().setBuffer(buf).setType('VEC4').setArray(meshData.joints0))
    .setAttribute('WEIGHTS_0', doc.createAccessor().setBuffer(buf).setType('VEC4').setArray(meshData.weights0))

  const mesh = doc.createMesh('CarlaMesh').addPrimitive(prim)
  const skin = doc.createSkin('CarlaSkin')
    .setSkeleton(nodes[0])
    .setInverseBindMatrices(doc.createAccessor().setBuffer(buf).setType('MAT4').setArray(ibmData))
  for (const n of nodes) skin.addJoint(n)

  const carlaNode = doc.createNode('Carla').setMesh(mesh).setSkin(skin)
  scene.addChild(carlaNode)
  scene.addChild(nodes[0])

  // Procedural 68-frame Walk clip (30 FPS) for pack.mjs compatibility
  const frames = 68, fps = 30
  const times = new Float32Array(frames + 1)
  const hipBase = jointsDef[indexOf.hip]
  const hipPos = new Float32Array((frames + 1) * 3)
  for (let i = 0; i <= frames; i++) {
    const t = (i % frames) / frames
    times[i] = i / fps
    hipPos[i * 3] = 0
    hipPos[i * 3 + 1] = hipBase.pos[1] - nodes[0].getTranslation()[1] + 0.015 * sin(t * 2 * TAU)
    hipPos[i * 3 + 2] = 0
  }
  const timeAcc = doc.createAccessor().setBuffer(buf).setType('SCALAR').setArray(times)
  const hipAcc = doc.createAccessor().setBuffer(buf).setType('VEC3').setArray(hipPos)
  const walk = doc.createAnimation('Walk')
  const sampler = doc.createAnimationSampler().setInput(timeAcc).setOutput(hipAcc).setInterpolation('LINEAR')
  const channel = doc.createAnimationChannel().setTargetNode(nodes[indexOf.hip]).setTargetPath('translation').setSampler(sampler)
  walk.addSampler(sampler).addChannel(channel)

  mkdirSync('out/scans', { recursive: true })
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  await io.write('out/scans/Carla.glb', doc)
  console.log('Generated procedural out/scans/Carla.glb (verts:', meshData.positions.length / 3, 'tris:', meshData.indices.length / 3, ')')
}

await main()
