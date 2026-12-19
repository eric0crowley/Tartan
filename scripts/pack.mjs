// Assemble the mobile-optimized scene pack for «تارتن: طلوعی جدید»:
// dawn sky paintings + 63-bone rig + ~16K-tri pose-matched TartanHero mesh + PBR maps.
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { NodeIO, Logger } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, meshopt, prune, resample, unpartition } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'
import draco3d from 'draco3dgltf'
import sharp from 'sharp'
import { mergeTartanHero } from './hero-rig.mjs'

await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready])
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.encoder': MeshoptEncoder,
  'meshopt.decoder': MeshoptDecoder,
  'draco3d.decoder': await draco3d.createDecoderModule(),
})

async function encode(doc) {
  doc.setLogger(new Logger(Logger.Verbosity.ERROR))
  await doc.transform(prune(), dedup(), resample())
  const fitted = await mergeTartanHero(doc, io)
  await doc.transform(
    unpartition(),
    meshopt({
      encoder: MeshoptEncoder,
      level: 'high',
      quantizePosition: 16,
      quantizeNormal: 12,
      quantizeTexcoord: 16,
    })
  )
  return { bytes: Buffer.from(await io.writeBinary(doc)), fitted }
}

function split(bytes) {
  const end = 20 + bytes.readUInt32LE(12)
  const descriptor = JSON.parse(bytes.subarray(20, end))
  if (
    bytes.toString('ascii', end + 4, end + 7) !== 'BIN' ||
    bytes.readUInt32LE(end) + end + 8 !== bytes.length ||
    [...descriptor.buffers, ...descriptor.images].some(x => x.uri)
  ) throw Error('Invalid scene block')
  return { descriptor, bytes: bytes.subarray(end + 8) }
}

async function pack() {
  const doc = await io.read('out/scans/Carla.glb').catch(() => {
    throw Error('Missing out/scans/Carla.glb — run `npm run rig` first.')
  })
  // Shrink hidden reference rig texture to save megabytes on mobile while keeping rig intact
  const [material] = doc.getRoot().listMaterials()
  material.setNormalTexture(null)
  const color = material.getBaseColorTexture()
  if (color) {
    const tiny = await sharp(color.getImage()).resize(128, 128).webp({ quality: 70 }).toBuffer()
    color.setImage(tiny).setMimeType('image/webp')
  }

  const { bytes: packedPlayer, fitted } = await encode(doc)
  console.log(
    `TartanHero: ${fitted.vertices.toLocaleString()} verts, ${fitted.triangles.toLocaleString()} tris, ` +
    `${fitted.joints} joints, err=${fitted.simplifyError}, textures=${JSON.stringify(fitted.texturesKB)} KiB`
  )
  const { descriptor, bytes } = split(packedPlayer)

  const heroNode = descriptor.nodes.find(n => n.name === 'TartanHero')
  const heroSkin = heroNode && descriptor.skins[heroNode.skin]
  const heroPrim = descriptor.meshes[heroNode?.mesh]?.primitives?.[0]
  if (
    !heroNode || !heroSkin ||
    !heroPrim?.attributes?.JOINTS_0 || !heroPrim?.attributes?.WEIGHTS_0 ||
    !descriptor.animations.some(a => a.name === 'Walk') ||
    !descriptor.extensionsRequired.includes('EXT_meshopt_compression')
  ) {
    throw Error('Invalid packed TartanHero GLB structure')
  }

  const paintings = [], images = []
  async function add(name, path, quality = 86) {
    const image = await sharp(path).webp({ quality, alphaQuality: 95, smartSubsample: true }).toBuffer()
    paintings.push([name, image.length])
    images.push(image)
    console.log(`painting ${name}: ${Math.round(image.length / 1024)} KiB`)
  }
  await add('sundown', 'art/sundown.webp', 88)
  await add('east', 'art/east.webp', 84)
  await add('flight', 'art/flight.webp', 84)

  const mocapBuf = await readFile('out/mocap.bin').catch(() => null)
  if (!mocapBuf || mocapBuf.subarray(0, 8).toString('ascii') !== 'TRMOCP01') {
    throw Error('Missing or invalid out/mocap.bin — run `python3 scripts/export-rodin-mocap.py` first.')
  }
  console.log(`mocap TRMOCP01: ${Math.round(mocapBuf.length / 1024)} KiB`)

  const index = Buffer.from(JSON.stringify({ paintings, mocapBytes: mocapBuf.length, descriptor }))
  const header = Buffer.alloc(4)
  header.writeUInt32LE(index.length)
  const outPack = Buffer.concat([header, index, ...images, mocapBuf, bytes])
  await mkdir('out', { recursive: true })
  await writeFile('out/pack.bin', outPack)
  console.log(`Total out/pack.bin: ${(outPack.length / 1024 / 1024).toFixed(2)} MiB (hero GLB payload: ${Math.round(bytes.length / 1024)} KiB, mocap: ${Math.round(mocapBuf.length / 1024)} KiB)`)
}

await pack()
