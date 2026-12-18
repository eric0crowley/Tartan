import * as T from 'three'
import { cuttingTable } from './atelier.js'
import { movement } from './movement.js'
import { figure } from './figure.js'
import { tailor, spool } from './tailor.js'
import { hair, hairSpring } from './hair.js'
import { shoes } from './shoes.js'
import { print } from './print.js'
import { denim } from './denim.js'
import { layers, depth } from './layers.js'
import { cavities } from './occlusion.js'
import { droplets } from './wet.js'
import { wallContacts } from './climb.js'
import { cadence, poseHold } from './cadence.js'
import { director } from './phases.js'
import { tartanMaterial, tartanDepthMaterial } from './tartanSuit.js'
import { createRodinBridge } from './rodinRetarget.js'
import { createRodinMocap } from './rodinMocap.js'

const u = value => ({value})

// Release the temporary cutting patterns and scan geometry before play.
function assemble(asset, uniforms) {
  const table = cuttingTable(asset)
  uniforms.scan = u(table.source.material.map)
  figure(table)
  tailor(table)
  hair(table)
  shoes(table)
  const actor = table.finish(layers(uniforms))
  cavities(actor.geometry)
  actor.castShadow = true
  actor.customDepthMaterial = depth(uniforms)

  // Track each outlet with the same two weights as the tailored cuff.
  const exits = [1,-1].map(side => {
    const {p,w} = spool(table,side)
    const sockets = []
    for(let i=0; i<w.length; i+=2){
      const index = table.index[w[i]]
      const point = p.clone().multiplyScalar(.001).applyMatrix4(actor.skeleton.boneInverses[index])
      sockets.push({point,bone:table.bones[index],weight:w[i+1]})
    }
    return sockets
  })
  return { bones:table.bones, bind:table.bind, exits }
}

// The original scan skeleton still drives swing retargeting. When the Rodin
// hero is present, the tailored Rook mesh would be hidden from the outset;
// keep its exact bind space and wrist outlets without constructing or shading
// eighty thousand invisible costume vertices.
function swingDriver(asset) {
  const table = cuttingTable(asset)
  const exits = [1,-1].map(side => {
    const {p,w} = spool(table,side), sockets = []
    for(let i=0; i<w.length; i+=2){
      const index = table.index[w[i]]
      const point = p.clone().multiplyScalar(.001).applyMatrix4(table.bind[index].clone().invert())
      sockets.push({point,bone:table.bones[index],weight:w[i+1]})
    }
    return sockets
  })
  table.source.removeFromParent()
  return {bones:table.bones,bind:table.bind,exits}
}

// Work in local space with the feet on the floor and forward along +Z.
export function makePlayer(asset, shared = {}) {
  const root = new T.Group()
  root.name = 'Tartan'
  root.add(asset.scene)
  const heroMesh = asset.scene.getObjectByName('TartanHero')
  const hasHero = !!heroMesh?.isSkinnedMesh
  const uniforms = {
    sun:u(new T.Vector3(.26,.225,-.94).normalize()), paint:u(1), wind:u(.65),
    night:u(0), lit:u(1), time:u(0), ...shared,
    art:u(hasHero ? null : print()), twill:u(hasHero ? null : denim()), heroBoost:u(0),
    look:u(new T.Vector4()), motion:u(new T.Vector4()), recognition:u(new T.Vector3()),
    flow:u(new T.Vector3()), curlLag:u(new T.Vector3()), damp:u(new T.Vector2(-1e4,0))
  }
  const {bones,bind,exits} = hasHero ? swingDriver(asset) : assemble(asset,uniforms)
  // Bind our cleanly decimated, ORIGINAL 52-bone DRCRIG01 TartanHero skinned mesh
  // with full-body TRMOCP01 mocap (55 clips + 30 finger bones).
  let rodin = null
  let rodinMocap = null
  if (hasHero) {
    const oldRook = asset.scene.getObjectByName('Rook')
    if (oldRook) { oldRook.visible = false; oldRook.castShadow = false }
    const carlaNode = asset.scene.getObjectByName('Carla')
    if (carlaNode) { carlaNode.visible = false; carlaNode.castShadow = false }
    const carlaMap = Object.fromEntries(bones.map(b => [b.name, b]))
    rodinMocap = asset.mocap ? createRodinMocap(asset.scene, asset.mocap) : null
    // Keep the original CarlaSkin procedural bridge ONLY for aerial web-shooting/swinging
    // (every ground/combat/parkour/emote/wall/swim/dive/idle pose uses the TRMOCP01 bank).
    rodin = createRodinBridge(asset.scene, carlaMap)
    heroMesh.material = tartanMaterial(heroMesh.material, uniforms)
    heroMesh.customDepthMaterial = tartanDepthMaterial()
    heroMesh.castShadow = true
    heroMesh.receiveShadow = true
    heroMesh.frustumCulled = false
  }
  const feet = [new T.Vector3(), new T.Vector3()]
  const eyes = new T.Vector3()
  const table = {bones,bind}
  const animate = movement({table,root,uniforms,feet,eyes})
  const follow = hairSpring(table,root)
  const hold = poseHold(bones)
  const direct = director()
  const wrists = [new T.Vector3(), new T.Vector3()]
  const where = new T.Vector3()
  const draft = new T.Vector3()
  const up = new T.Vector3(0,1,0)
  let spray
  const player={root,update,feet,eyes,wrists,action:null,wallContacts:wallContacts(table),cadence,pace:hold.pace,
    rodin: rodinMocap || rodin, mocap: rodinMocap,
    setBoost(amount){uniforms.heroBoost.value=Math.max(0,Math.min(1,amount))},
    triggerStrike(heavy){return rodinMocap?.triggerStrike?.(heavy) ?? null},
    triggerDodge(dive){return rodinMocap?.triggerDodge?.(dive) ?? null},
    triggerEmote(name){return rodinMocap?.triggerEmote?.(name) ?? null},
    toggleCrouch(){return rodinMocap?.toggleCrouch?.() ?? false},
    previewClip(name,tSec){return rodinMocap?.previewClip?.(name,tSec) ?? false}}
  // The offline capture build can measure the rig between replayed ticks.
  if(typeof __CAPTURE__!=='undefined' && __CAPTURE__) {
    player.bones=bones
    globalThis.rook=player
  }
  const _eyeFwd = new T.Vector3()
  const _headQ = new T.Quaternion()
  let wasAerialSwing = false
  const _swingPrevQ = {}
  const _swingPrevHip = new T.Vector3()
  const _swingCurQ = new T.Quaternion()
  let swingBlend = 1
  function syncHeroAnchors() {
    const rb = rodinMocap?.bones || rodin?.bones
    if (!rb) return
    if (rb.LeftFoot && rb.RightFoot) {
      rb.LeftFoot.getWorldPosition(feet[0])
      rb.RightFoot.getWorldPosition(feet[1])
      feet.contact = Math.min(feet[0].y, feet[1].y) - root.position.y < 0.16
      feet.act = wasAerialSwing ? 'swing' : (rodinMocap?.clip || 'swing')
      feet.stunt = wasAerialSwing || player.action?.mode === 'air' || player.action?.mode === 'vault'
    }
    if (rb.Head) {
      rb.Head.getWorldPosition(eyes)
      rb.Head.getWorldQuaternion(_headQ)
      eyes.addScaledVector(_eyeFwd.set(0, 0.06, 0.12).applyQuaternion(_headQ), 1)
    }
    if (rb.LeftHand && rb.RightHand) {
      rb.RightHand.getWorldPosition(wrists[0])
      rb.LeftHand.getWorldPosition(wrists[1])
    }
  }
  function update(t,dt,speed,reset,action) {
    player.action=action
    // The solvers read the motor's state through one place: see phases.js.
    action=direct(action,dt,reset)
    // Use the original game animation ONLY while swinging/shooting webs in mid-air.
    // All other movement, combat, parkour, wall-crawl, dive, swim, sit, idle & dance
    // animations use the TRMOCP01 bank (curated takes and supplemental gaits).
    const useAerialSwing = Boolean(rodin && ['swing', 'air', 'jump'].includes(action?.mode) && !rodinMocap?.previewing && !rodinMocap?.airAttacking)
    if (rodinMocap && !useAerialSwing) {
      if (wasAerialSwing && !reset) rodinMocap.captureExternalPose(root)
      wasAerialSwing = false
      rodinMocap.update(root,t,dt,speed,reset,action)
      root.updateMatrixWorld(true)
      syncHeroAnchors()
    } else {
      if (rodinMocap && useAerialSwing && !wasAerialSwing) {
        // Snapshot the outgoing TRMOCP01 pose for a pop-free 0.12s crossfade into the web-swing!
        for (const [k, b] of Object.entries(rodin.bones)) {
          (_swingPrevQ[k] ??= new T.Quaternion()).copy(b.quaternion)
        }
        if (rodin.bones.Hips) _swingPrevHip.copy(rodin.bones.Hips.position)
        swingBlend = 0
      }
      wasAerialSwing = useAerialSwing
      hold.restore()
      animate(t,dt,speed,reset,action)
      follow(dt,reset,uniforms.curlLag.value)
      if(hold.apply(t,dt,reset,action,feet.stunt)) root.updateMatrixWorld(true)
      if(rodin) {
        root.updateMatrixWorld(true)
        rodin.sync(root)
        if (swingBlend < 1 && !reset) {
          swingBlend = Math.min(1, swingBlend + Math.max(0, Math.min(0.08, dt)) / 0.12)
          const k = swingBlend * swingBlend * (3 - 2 * swingBlend)
          for (const [name, b] of Object.entries(rodin.bones)) {
            if (_swingPrevQ[name]) {
              _swingCurQ.copy(b.quaternion)
              b.quaternion.copy(_swingPrevQ[name]).slerp(_swingCurQ, k).normalize()
            }
          }
          if (rodin.bones.Hips) rodin.bones.Hips.position.lerpVectors(_swingPrevHip, rodin.bones.Hips.position, k)
        }
        root.updateMatrixWorld(true)
        syncHeroAnchors()
      } else {
        for(let i=0; i<2; i++) {
          wrists[i].setScalar(0)
          for(const {point,bone,weight} of exits[i]){
            wrists[i].addScaledVector(where.copy(point).applyMatrix4(bone.matrixWorld),weight)
          }
        }
      }
    }
    const velocity = action?.velocity || where.set(0,0,speed).applyAxisAngle(up,root.rotation.y)
    draft.lerp(velocity,reset ? 1 : 1-Math.exp(-dt*13))
    uniforms.flow.value.copy(draft).applyAxisAngle(up,-root.rotation.y)
    feet.stroke=0
    if(action?.mode==='swim' || spray?.active || (reset && spray)) {
      spray ??= droplets(root,bones,feet,uniforms)
      spray.update(t,dt,reset,action)
    }
  }
  return player
}
