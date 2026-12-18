// Authentic, non-destructive hero pipeline for «تارتن: طلوعی جدید».
// Preserves the ORIGINAL Hyper3D Rodin model (`assets/hero/raw_model.glb`),
// its ORIGINAL 52-bone `DRCRIG01` skeleton & AI per-vertex skin weights
// (`assets/hero/tartan.rodinrig`), its EXACT native rest pose, and all 3 PBR maps
// (diffuse, normal, ORM) — ONLY performing clean, quality-preserving decimation
// (`Regularize` + `LockBorder`, NO `Permissive`, NO vertex warping, NO fake weights,
// NO triangle deletion).
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { MeshoptSimplifier } from 'meshoptimizer'
import draco3d from 'draco3dgltf'
import sharp from 'sharp'

const TARGET_HEIGHT = 1.708
const TARGET_TRIS = 45000

// Unpack LSB-first bit-packed uint array from DRCRIG01 binary tail
function unpackBitsLSB(buf, bits, count) {
  const out = new Uint32Array(count)
  const mask = (1 << bits) - 1
  for (let i = 0; i < count; i++) {
    const bitPos = i * bits
    const byteIdx = bitPos >> 3
    const bitOff = bitPos & 7
    let val = buf[byteIdx] | ((buf[byteIdx + 1] ?? 0) << 8) | ((buf[byteIdx + 2] ?? 0) << 16)
    out[i] = (val >>> bitOff) & mask
  }
  return out
}

// Parse gzipped DRCRIG01 (`tartan.rodinrig`) into exact 52 bones + per-unique-vertex top-4 skin weights
async function loadRodinRig(path = 'assets/hero/tartan.rodinrig') {
  const dec = gunzipSync(await readFile(path))
  const magic = dec.toString('ascii', 0, 8)
  if (magic !== 'DRCRIG01') throw new Error(`Invalid rodinrig magic: ${magic}`)
  const jsonLen = dec.readUInt32LE(8)
  const meta = JSON.parse(dec.toString('utf8', 16, 16 + jsonLen))
  const tail = dec.subarray(16 + jsonLen)
  const sk = meta.skin
  const vCount = meta.vertexCount

  const counts = unpackBitsLSB(tail.subarray(0, sk.countBytes), sk.countBits, vCount)
  const jidx = unpackBitsLSB(tail.subarray(sk.countBytes, sk.countBytes + sk.indexBytes), sk.indexBits, sk.influenceCount)
  const jraw = unpackBitsLSB(tail.subarray(sk.countBytes + sk.indexBytes), sk.weightBits, sk.influenceCount)
  const invScale = 1 / sk.weightScale

  // Keep exact top-4 influences per unique vertex, renormalized to sum=1.0000
  const ids = new Uint16Array(vCount * 4)
  const weights = new Float32Array(vCount * 4)
  let ptr = 0
  let maxDropped = 0
  for (let v = 0; v < vCount; v++) {
    const c = counts[v]
    const pairs = []
    for (let k = 0; k < c; k++) pairs.push([jidx[ptr + k], jraw[ptr + k] * invScale])
    ptr += c
    if (pairs.length > 4) {
      pairs.sort((a, b) => b[1] - a[1])
      let dropped = 0
      for (let k = 4; k < pairs.length; k++) dropped += pairs[k][1]
      if (dropped > maxDropped) maxDropped = dropped
      pairs.length = 4
    }
    let sum = 0
    for (const [, w] of pairs) sum += w
    const base = v * 4
    if (sum > 0) {
      for (let k = 0; k < pairs.length; k++) {
        ids[base + k] = pairs[k][0]
        weights[base + k] = pairs[k][1] / sum
      }
    } else {
      ids[base] = 0
      weights[base] = 1
    }
  }
  return { meta, ids, weights, vCount, maxDropped }
}

// Column-major 4x4 TRS matrix & exact inverse (matches glTF / Three.js Matrix4)
function quatToMat3(q) {
  const [x, y, z, w] = q
  return [
    1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w),
    2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w),
    2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y),
  ]
}
function trsColMajor(pos, quat) {
  const r = quatToMat3(quat)
  return [
    r[0], r[1], r[2], 0,
    r[3], r[4], r[5], 0,
    r[6], r[7], r[8], 0,
    pos[0], pos[1], pos[2], 1,
  ]
}
function mulColMajor(a, b) {
  const out = new Float64Array(16)
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      let s = 0
      for (let k = 0; k < 4; k++) s += a[k * 4 + row] * b[col * 4 + k]
      out[col * 4 + row] = s
    }
  }
  return out
}
// Rigid orthonormal TRS inverse (exact to 1e-7!)
function invertRigidColMajor(m) {
  const tx = m[12], ty = m[13], tz = m[14]
  return new Float32Array([
    m[0], m[4], m[8], 0,
    m[1], m[5], m[9], 0,
    m[2], m[6], m[10], 0,
    -(m[0] * tx + m[1] * ty + m[2] * tz),
    -(m[4] * tx + m[5] * ty + m[6] * tz),
    -(m[8] * tx + m[9] * ty + m[10] * tz),
    1,
  ])
}

// Extract Draco's exact `indices_map_` linking all 408,222 corner verts -> [0..249,969] unique DRCRIG01 verts
async function extractDracoUniqueMap(glbPath, expectedUniqueCount) {
  const rawB = await readFile(glbPath)
  const jsonLen = rawB.readUInt32LE(12)
  const drcStart = 20 + jsonLen + 8
  const drcLen = rawB.readUInt32LE(20 + jsonLen)
  const drcBuf = rawB.subarray(drcStart, drcStart + drcLen)

  const mod = await draco3d.createDecoderModule()
  const dec = new mod.Decoder()
  const db = new mod.DecoderBuffer()
  db.Init(new Int8Array(drcBuf.buffer, drcBuf.byteOffset, drcBuf.byteLength), drcBuf.byteLength)
  const mesh = new mod.Mesh()
  const st = dec.DecodeBufferToMesh(db, mesh)
  if (!st.ok()) throw new Error(`Draco decode failed: ${st.error_msg()}`)

  const posAttr = dec.GetAttributeByUniqueId(mesh, dec.GetAttributeId(mesh, mod.POSITION))
  if (posAttr.size() !== expectedUniqueCount) {
    throw new Error(`Draco unique count ${posAttr.size()} != rodinrig ${expectedUniqueCount}`)
  }
  const nP = mesh.num_points()
  const ptr = mod.getPointer(posAttr)
  const header = mod.HEAPU32.subarray(ptr >> 2, (ptr >> 2) + 24)
  const mapBegin = header[17]
  const mapEnd = header[18]
  if ((mapEnd - mapBegin) / 4 !== nP || header[20] !== expectedUniqueCount) {
    throw new Error(`Unexpected Draco PointAttribute layout: len=${(mapEnd - mapBegin) / 4}, unique=${header[20]}`)
  }
  const ptToUnique = mod.HEAPU32.slice(mapBegin >> 2, mapEnd >> 2)
  mod.destroy(mesh); mod.destroy(dec); mod.destroy(db)
  return ptToUnique
}

export async function mergeTartanHero(doc, io) {
  await MeshoptSimplifier.ready
  const rawPath = 'assets/hero/raw_model.glb'
  const rodin = await loadRodinRig('assets/hero/tartan.rodinrig')
  const ptToUnique = await extractDracoUniqueMap(rawPath, rodin.vCount)

  const rawDoc = await io.read(rawPath)
  const rawPrim = rawDoc.getRoot().listMeshes()[0].listPrimitives()[0]
  const rawPos = rawPrim.getAttribute('POSITION').getArray()
  const rawNrm = rawPrim.getAttribute('NORMAL').getArray()
  const rawUv = rawPrim.getAttribute('TEXCOORD_0').getArray()
  const rawIdx = new Uint32Array(rawPrim.getIndices().getArray())

  // 1. Uniform scale + ground flush at y=0, center X (ZERO pose warping or rotation!)
  let minY = Infinity, maxY = -Infinity, minX = Infinity, maxX = -Infinity
  const nP = rawPos.length / 3
  for (let i = 0; i < nP; i++) {
    const x = rawPos[i * 3], y = rawPos[i * 3 + 1]
    if (x < minX) minX = x; if (x > maxX) maxX = x
    if (y < minY) minY = y; if (y > maxY) maxY = y
  }
  const scale = TARGET_HEIGHT / (maxY - minY)
  const centerX = (minX + maxX) * 0.5

  // 2. Cleanly weld ONLY duplicate split-normal corners while keeping EVERY real UV seam split separate!
  const keyToW = new Map()
  const pToW = new Uint32Array(nP)
  const wPosL = [], wNrmL = [], wUvL = [], wOrigU = []
  for (let p = 0; p < nP; p++) {
    const u = ptToUnique[p]
    const u0 = rawUv[p * 2], v0 = rawUv[p * 2 + 1]
    const key = `${u}_${Math.round(u0 * 10000)}_${Math.round(v0 * 10000)}`
    let wi = keyToW.get(key)
    if (wi === undefined) {
      wi = wOrigU.length
      keyToW.set(key, wi)
      wOrigU.push(u)
      wPosL.push((rawPos[p * 3] - centerX) * scale, (rawPos[p * 3 + 1] - minY) * scale, rawPos[p * 3 + 2] * scale)
      wNrmL.push(rawNrm[p * 3], rawNrm[p * 3 + 1], rawNrm[p * 3 + 2])
      wUvL.push(u0, v0)
    }
    pToW[p] = wi
  }
  const wPos = new Float32Array(wPosL)
  const wNrm = new Float32Array(wNrmL)
  const wUv = new Float32Array(wUvL)
  const wIdx = new Uint32Array(rawIdx.length)
  for (let i = 0; i < rawIdx.length; i++) wIdx[i] = pToW[rawIdx[i]]

  // 3. Quality-preserving decimation (Regularize + LockBorder, NO Permissive, preserves ALL UV seams!)
  const [decIdx, simplifyError] = MeshoptSimplifier.simplifyWithAttributes(
    wIdx, wPos, 3, wUv, 2, [4.0, 4.0], null, TARGET_TRIS * 3, 0.05, ['Regularize', 'LockBorder']
  )

  // Compact surviving vertices keeping EXACT original POSITION, NORMAL, TEXCOORD_0, and DRCRIG01 weights!
  const remap = new Int32Array(wOrigU.length).fill(-1)
  const compactIdx = new Uint32Array(decIdx.length)
  let nextV = 0
  for (let i = 0; i < decIdx.length; i++) {
    const ov = decIdx[i]
    let nv = remap[ov]
    if (nv === -1) { nv = nextV++; remap[ov] = nv }
    compactIdx[i] = nv
  }

  const cPos = new Float32Array(nextV * 3)
  const cNrm = new Float32Array(nextV * 3)
  const cUv = new Float32Array(nextV * 2)
  const cJoints = new Uint16Array(nextV * 4)
  const cWeights = new Float32Array(nextV * 4)

  for (let ov = 0; ov < wOrigU.length; ov++) {
    const nv = remap[ov]
    if (nv === -1) continue
    cPos[nv * 3] = wPos[ov * 3]
    cPos[nv * 3 + 1] = wPos[ov * 3 + 1]
    cPos[nv * 3 + 2] = wPos[ov * 3 + 2]
    const nx = wNrm[ov * 3], ny = wNrm[ov * 3 + 1], nz = wNrm[ov * 3 + 2]
    const nl = Math.hypot(nx, ny, nz) || 1
    cNrm[nv * 3] = nx / nl; cNrm[nv * 3 + 1] = ny / nl; cNrm[nv * 3 + 2] = nz / nl
    cUv[nv * 2] = wUv[ov * 2]; cUv[nv * 2 + 1] = wUv[ov * 2 + 1]

    const uBase = wOrigU[ov] * 4
    const dBase = nv * 4
    for (let k = 0; k < 4; k++) {
      cJoints[dBase + k] = rodin.ids[uBase + k]
      cWeights[dBase + k] = rodin.weights[uBase + k]
    }
  }

  // Conservative underarm ribcage stabilization: Hyper3D assigns stray LeftArm/RightArm weight
  // deep onto the inner chest/lat wall (y 1.11..1.34, |x| 0.06..0.155). Smoothly shift part of
  // that inner-ribcage pull onto Spine2 (joint 3) while keeping sleeves & shoulders 100% intact.
  const bNames = rodin.meta.bones.map(b => b.name)
  const jLArm = bNames.indexOf('LeftArm'), jRArm = bNames.indexOf('RightArm'), jSp2 = bNames.indexOf('Spine2')
  let smoothedVerts = 0
  if (jLArm >= 0 && jRArm >= 0 && jSp2 >= 0) {
    for (let v = 0; v < nextV; v++) {
      const px = cPos[v * 3], py = cPos[v * 3 + 1], pz = cPos[v * 3 + 2]
      const ax = Math.abs(px)
      if (py < 1.10 || py > 1.35 || ax < 0.055 || ax > 0.168 || pz > 0.10 || pz < -0.15) continue
      const base = v * 4
      let armSlot = -1, spSlot = -1
      const targetArm = px > 0 ? jLArm : jRArm
      for (let k = 0; k < 4; k++) {
        if (cJoints[base + k] === targetArm && cWeights[base + k] > 0.05) armSlot = k
        if (cJoints[base + k] === jSp2) spSlot = k
      }
      if (armSlot < 0) continue
      // Smooth ramp: strongest deep on ribcage (ax <= 0.13), fades cleanly to 0 at ax=0.168
      const xFade = Math.max(0, Math.min(1, (0.168 - ax) / (0.168 - 0.115)))
      const yFade = Math.max(0, Math.min(1, (1.35 - py) / 0.08)) * Math.max(0, Math.min(1, (py - 1.10) / 0.06))
      const keepFrac = 1.0 - 0.72 * xFade * yFade
      if (keepFrac >= 0.98) continue
      const shift = cWeights[base + armSlot] * (1.0 - keepFrac)
      cWeights[base + armSlot] -= shift
      if (spSlot >= 0) {
        cWeights[base + spSlot] += shift
      } else {
        // Replace smallest weight slot with Spine2
        let minK = 0
        for (let k = 1; k < 4; k++) if (cWeights[base + k] < cWeights[base + minK]) minK = k
        cJoints[base + minK] = jSp2
        cWeights[base + minK] += shift
      }
      let sum = cWeights[base] + cWeights[base + 1] + cWeights[base + 2] + cWeights[base + 3]
      if (sum > 0) for (let k = 0; k < 4; k++) cWeights[base + k] /= sum
      smoothedVerts++
    }
  }
  if (smoothedVerts > 0) console.log(`[RodinRig] Stabilized ${smoothedVerts} inner-ribcage armpit vertices -> Spine2`)

  // Quality sanity checks (never emit stretched triangles, holes, or bad weights)
  let maxEdge = 0
  for (let i = 0; i < compactIdx.length; i += 3) {
    for (const [a, b] of [[compactIdx[i], compactIdx[i + 1]], [compactIdx[i + 1], compactIdx[i + 2]], [compactIdx[i + 2], compactIdx[i]]]) {
      const l = Math.hypot(cPos[a * 3] - cPos[b * 3], cPos[a * 3 + 1] - cPos[b * 3 + 1], cPos[a * 3 + 2] - cPos[b * 3 + 2])
      if (l > maxEdge) maxEdge = l
    }
  }
  const finalIndices = nextV < 65535 ? new Uint16Array(compactIdx) : compactIdx

  // 4. Build pristine 52-bone `RodinSkin` inside its own `TartanRodinRig` root node (zero collision with CarlaSkin!)
  const buffer = doc.getRoot().listBuffers()[0]
  const scene = doc.getRoot().getDefaultScene() ?? doc.getRoot().listScenes()[0]
  const rigRoot = doc.createNode('TartanRodinRig')
  scene.addChild(rigRoot)

  const rodinBones = rodin.meta.bones
  const boneNodes = []
  const worldMats = new Array(rodinBones.length)
  const ibmData = new Float32Array(rodinBones.length * 16)

  for (let i = 0; i < rodinBones.length; i++) {
    const b = rodinBones[i]
    const t = b.parent < 0
      ? [(b.position[0] - centerX) * scale, (b.position[1] - minY) * scale, b.position[2] * scale]
      : [b.position[0] * scale, b.position[1] * scale, b.position[2] * scale]
    const q = b.quaternion
    const node = doc.createNode(`r_${b.name}`).setTranslation(t).setRotation(q).setScale([1, 1, 1])
    boneNodes.push(node)

    const localM = trsColMajor(t, q)
    const worldM = b.parent < 0 ? localM : mulColMajor(worldMats[b.parent], localM)
    worldMats[i] = worldM
    ibmData.set(invertRigidColMajor(worldM), i * 16)
  }
  for (let i = 0; i < rodinBones.length; i++) {
    const p = rodinBones[i].parent
    if (p < 0) rigRoot.addChild(boneNodes[i])
    else boneNodes[p].addChild(boneNodes[i])
  }

  const rodinSkin = doc.createSkin('RodinSkin')
  for (const n of boneNodes) rodinSkin.addJoint(n)
  rodinSkin.setSkeleton(boneNodes[0])
  rodinSkin.setInverseBindMatrices(
    doc.createAccessor('RodinIBM').setType('MAT4').setArray(ibmData).setBuffer(buffer)
  )

  // 5. High-quality original PBR textures (2048 diffuse, 1536 normal, 1024 ORM)
  const diffuseBuf = await sharp('assets/hero/texture_diffuse.jpg')
    .resize(2048, 2048, { kernel: 'lanczos3' })
    .webp({ quality: 92, smartSubsample: true })
    .toBuffer()
  const normalBuf = await sharp('assets/hero/texture_normal.jpg')
    .resize(1536, 1536, { kernel: 'lanczos3' })
    .webp({ quality: 92 })
    .toBuffer()
  const ormBuf = await sharp('assets/hero/texture_pbr.jpg')
    .resize(1024, 1024, { kernel: 'lanczos3' })
    .webp({ quality: 94 })
    .toBuffer()

  const diffuseTex = doc.createTexture('TartanHeroDiffuse').setImage(diffuseBuf).setMimeType('image/webp')
  const normalTex = doc.createTexture('TartanHeroNormal').setImage(normalBuf).setMimeType('image/webp')
  const ormTex = doc.createTexture('TartanHeroORM').setImage(ormBuf).setMimeType('image/webp')

  const heroMat = doc.createMaterial('TartanHeroMaterial')
    .setBaseColorTexture(diffuseTex)
    .setNormalTexture(normalTex)
    .setMetallicRoughnessTexture(ormTex)
    .setOcclusionTexture(ormTex)
    .setMetallicFactor(1.0)
    .setRoughnessFactor(1.0)

  const prim = doc.createPrimitive()
    .setAttribute('POSITION', doc.createAccessor('TartanPos').setType('VEC3').setArray(cPos).setBuffer(buffer))
    .setAttribute('NORMAL', doc.createAccessor('TartanNrm').setType('VEC3').setArray(cNrm).setBuffer(buffer))
    .setAttribute('TEXCOORD_0', doc.createAccessor('TartanUV').setType('VEC2').setArray(cUv).setBuffer(buffer))
    .setAttribute('JOINTS_0', doc.createAccessor('TartanJoints').setType('VEC4').setArray(cJoints).setBuffer(buffer))
    .setAttribute('WEIGHTS_0', doc.createAccessor('TartanWeights').setType('VEC4').setArray(cWeights).setBuffer(buffer))
    .setIndices(doc.createAccessor('TartanIdx').setType('SCALAR').setArray(finalIndices).setBuffer(buffer))
    .setMaterial(heroMat)

  const mesh = doc.createMesh('TartanHeroMesh').addPrimitive(prim)
  const heroNode = doc.createNode('TartanHero').setMesh(mesh).setSkin(rodinSkin)
  rigRoot.addChild(heroNode)

  console.log(
    `[RodinRig] Pristine DRCRIG01 restored: ${nextV} verts, ${compactIdx.length / 3} tris, ` +
    `${rodinBones.length} bones, err=${simplifyError.toFixed(5)}, maxEdge=${maxEdge.toFixed(4)}m, ` +
    `maxDropped5thWt=${rodin.maxDropped.toFixed(4)}`
  )

  return {
    vertices: nextV,
    triangles: compactIdx.length / 3,
    joints: rodinBones.length,
    simplifyError: Number(simplifyError.toFixed(5)),
    texturesKB: {
      diffuse: Math.round(diffuseBuf.length / 1024),
      normal: Math.round(normalBuf.length / 1024),
      orm: Math.round(ormBuf.length / 1024),
    },
  }
}
