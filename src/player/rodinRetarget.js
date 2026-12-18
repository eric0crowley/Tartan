// Non-destructive canonical-pose retarget bridge for the original 52-bone
// DRCRIG01 Tartan skeleton (`r_Hips` .. `r_RightToeBase`).
// Keeps BOTH the original Tartan mesh/weights untouched AND the game's
// existing CarlaSkin physics/procedural driver 100% compatible.
import * as T from 'three'

// Ordered parent-before-child mapping: [rodinName, carlaDriverName]
export const RODIN_TO_CARLA = [
  ['Hips', 'hip'],
  ['Spine', 'spine_01'],
  ['Spine1', 'spine_02'],
  ['Spine2', 'spine_03'],
  ['Neck', 'neck'],
  ['Head', 'head'],
  ['LeftShoulder', 'shoulder_l'],
  ['LeftArm', 'upperarm_l'],
  ['LeftForeArm', 'lowerarm_l'],
  ['LeftHand', 'hand_l'],
  ['LeftHandThumb1', 'thumb_01_l'], ['LeftHandThumb2', 'thumb_02_l'], ['LeftHandThumb3', 'thumb_03_l'],
  ['LeftHandIndex1', 'index_01_l'], ['LeftHandIndex2', 'index_02_l'], ['LeftHandIndex3', 'index_03_l'],
  ['LeftHandMiddle1', 'middle_01_l'], ['LeftHandMiddle2', 'middle_02_l'], ['LeftHandMiddle3', 'middle_03_l'],
  ['LeftHandRing1', 'ring_01_l'], ['LeftHandRing2', 'ring_02_l'], ['LeftHandRing3', 'ring_03_l'],
  ['LeftHandPinky1', 'pinky_01_l'], ['LeftHandPinky2', 'pinky_02_l'], ['LeftHandPinky3', 'pinky_03_l'],
  ['RightShoulder', 'shoulder_r'],
  ['RightArm', 'upperarm_r'],
  ['RightForeArm', 'lowerarm_r'],
  ['RightHand', 'hand_r'],
  ['RightHandThumb1', 'thumb_01_r'], ['RightHandThumb2', 'thumb_02_r'], ['RightHandThumb3', 'thumb_03_r'],
  ['RightHandIndex1', 'index_01_r'], ['RightHandIndex2', 'index_02_r'], ['RightHandIndex3', 'index_03_r'],
  ['RightHandMiddle1', 'middle_01_r'], ['RightHandMiddle2', 'middle_02_r'], ['RightHandMiddle3', 'middle_03_r'],
  ['RightHandRing1', 'ring_01_r'], ['RightHandRing2', 'ring_02_r'], ['RightHandRing3', 'ring_03_r'],
  ['RightHandPinky1', 'pinky_01_r'], ['RightHandPinky2', 'pinky_02_r'], ['RightHandPinky3', 'pinky_03_r'],
  ['LeftUpLeg', 'upperleg_l'],
  ['LeftLeg', 'lowerleg_l'],
  ['LeftFoot', 'foot_l'],
  ['LeftToeBase', 'ball_l'],
  ['RightUpLeg', 'upperleg_r'],
  ['RightLeg', 'lowerleg_r'],
  ['RightFoot', 'foot_r'],
  ['RightToeBase', 'ball_r'],
]

const CANONICAL_DIRS = {
  LeftArm: [1, 0, 0], LeftForeArm: [1, 0, 0], LeftHand: [1, 0, 0],
  RightArm: [-1, 0, 0], RightForeArm: [-1, 0, 0], RightHand: [-1, 0, 0],
}

const CHILD_TIP = {
  LeftArm: 'LeftForeArm', LeftForeArm: 'LeftHand', LeftHand: 'LeftHandMiddle1',
  RightArm: 'RightForeArm', RightForeArm: 'RightHand', RightHand: 'RightHandMiddle1',
}

function chainDir(posMap, a, b) {
  if (!posMap[a] || !posMap[b]) return null
  const v = posMap[b].clone().sub(posMap[a])
  return v.lengthSq() > 1e-8 ? v.normalize() : null
}

// Compute canonical T-pose alignment rotation aligning a rig's rest limb vectors to exact ±X
function computeTposeAlign(posMap, pairs) {
  const align = {}
  const ident = new T.Quaternion()
  for (const [rName] of pairs) {
    const targetArr = CANONICAL_DIRS[rName]
    const child = CHILD_TIP[rName]
    if (!targetArr || !child) { align[rName] = ident; continue }
    const dir = chainDir(posMap, rName, child)
    if (!dir) { align[rName] = ident; continue }
    align[rName] = new T.Quaternion().setFromUnitVectors(dir, new T.Vector3(...targetArr))
  }
  return align
}

// Build a reusable zero-allocation bridge driving Tartan's pristine DRCRIG01 skeleton
// from CarlaSkin's live procedural pose (with canonical T-pose limb alignment so
// relaxed 18° arms NEVER clip into hips when driven by Carla's 45° A-pose!).
export function createRodinBridge(assetScene, carlaBones) {
  const rigRoot = assetScene.getObjectByName('TartanRodinRig')
  if (!rigRoot) return null

  const rBones = {}
  rigRoot.traverse(o => {
    if (o.isBone && o.name?.startsWith('r_')) rBones[o.name.slice(2)] = o
  })
  if (!rBones.Hips) return null

  // Capture exact pristine bind poses for both skeletons BEFORE animation starts
  assetScene.updateMatrixWorld(true)
  const cBindWorldQ = {}, cBindWorldPos = {}, cMapPos = {}
  const rBindWorldQ = {}, rBindWorldPos = {}, rBindLocalPos = {}, rBindLocalQ = {}

  for (const [rName, cName] of RODIN_TO_CARLA) {
    const rb = rBones[rName]
    const cb = carlaBones[cName]
    if (rb) {
      rBindLocalPos[rName] = rb.position.clone()
      rBindLocalQ[rName] = rb.quaternion.clone()
      rBindWorldQ[rName] = new T.Quaternion()
      rBindWorldPos[rName] = new T.Vector3()
      rb.getWorldQuaternion(rBindWorldQ[rName])
      rb.getWorldPosition(rBindWorldPos[rName])
    }
    if (cb) {
      cBindWorldQ[rName] = new T.Quaternion()
      cBindWorldPos[rName] = new T.Vector3()
      cb.getWorldQuaternion(cBindWorldQ[rName])
      cb.getWorldPosition(cBindWorldPos[rName])
      cMapPos[rName] = cBindWorldPos[rName]
    }
  }

  // Canonical T-pose alignment eliminates arm-angle mismatch (18° relaxed <-> 45° A-pose)
  const cAlign = computeTposeAlign(cMapPos, RODIN_TO_CARLA)
  const rAlign = computeTposeAlign(rBindWorldPos, RODIN_TO_CARLA)

  // Precompute per-bone retarget constants:
  //   q_r_world = (q_c_world * q_c_bind^-1 * cAlign^-1) * (rAlign * q_r_bind)
  //             = q_c_world * postQ[rName]
  const postQ = {}
  const isFinger = name => /(Thumb|Index|Middle|Ring|Pinky)/.test(name)
  for (const [rName] of RODIN_TO_CARLA) {
    if (!rBones[rName] || !cBindWorldQ[rName]) continue
    const ca = cAlign[rName] || new T.Quaternion()
    const ra = rAlign[rName] || new T.Quaternion()
    postQ[rName] = cBindWorldQ[rName].clone().invert()
      .multiply(ca.clone().invert())
      .multiply(ra)
      .multiply(rBindWorldQ[rName])
      .normalize()
  }

  const carlaHipY = cBindWorldPos.Hips?.y || 0.90
  const rodinHipY = rBindWorldPos.Hips?.y || 0.95
  const hipScale = rodinHipY / carlaHipY
  const _qC = new T.Quaternion()
  const _qR = new T.Quaternion()
  const _qInvPar = new T.Quaternion()
  const _worldOut = {}
  for (const [rName] of RODIN_TO_CARLA) _worldOut[rName] = new T.Quaternion()
  const _vHip = new T.Vector3()
  const _vDelta = new T.Vector3()
  const _rootInv = new T.Quaternion()

  // Sync live CarlaSkin pose onto pristine DRCRIG01 skeleton
  function sync(playerRoot) {
    playerRoot.getWorldQuaternion(_rootInv).invert()
    const rParentInv = _rootInv
    for (const [rName, cName] of RODIN_TO_CARLA) {
      const rb = rBones[rName]
      const cb = carlaBones[cName]
      if (!rb || !cb) continue
      if (isFinger(rName)) {
        // Fingers keep their natural pristine pose (only slight organic relaxation from bind)
        rb.quaternion.copy(rBindLocalQ[rName])
        const parName = rb.parent?.name?.startsWith('r_') ? rb.parent.name.slice(2) : null
        if (parName && _worldOut[parName]) _worldOut[rName].copy(_worldOut[parName]).multiply(rb.quaternion)
        continue
      }
      cb.getWorldQuaternion(_qC)
      // Convert driver world rotation into character-local frame so turning/flipping stays exact!
      _qC.premultiply(rParentInv)
      _qR.copy(_qC).multiply(postQ[rName]).normalize()
      _worldOut[rName].copy(_qR)

      const parName = rb.parent?.name?.startsWith('r_') ? rb.parent.name.slice(2) : null
      if (parName && _worldOut[parName]) {
        _qInvPar.copy(_worldOut[parName]).invert()
        rb.quaternion.copy(_qInvPar).multiply(_qR).normalize()
      } else {
        rb.quaternion.copy(_qR)
      }
    }
    // Scale Hips displacement cleanly (matches crouch/land/flip/dive/breathing height)
    if (carlaBones.hip && rBones.Hips) {
      carlaBones.hip.getWorldPosition(_vHip)
      playerRoot.worldToLocal(_vHip)
      _vDelta.copy(_vHip).sub(cBindWorldPos.Hips)
      rBones.Hips.position.set(
        rBindLocalPos.Hips.x + _vDelta.x * hipScale,
        rBindLocalPos.Hips.y + _vDelta.y * hipScale,
        rBindLocalPos.Hips.z + _vDelta.z * hipScale,
      )
    }
  }

  return { bones: rBones, bindLocalPos: rBindLocalPos, bindLocalQ: rBindLocalQ, bindWorldQ: rBindWorldQ, hipY: rodinHipY, sync }
}
