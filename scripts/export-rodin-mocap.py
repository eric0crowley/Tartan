#!/usr/bin/env python3
"""Export the user's exact 52 curated clips from `tartan-blender-93.html` (`TRMOCP01` bank).

Every clip index (#3..#91) was verified 1:1 against `tartan-blender-93.html` and sorted
`animations-public/human_*.fbx` order inside `assets/source/animations/tartan.zip` (override with `TARTAN_ANIMATION_ZIP`).
Includes 22 core bones (Int16) + 30 real finger bones (Int16) on expressive/combat clips,
automatic root-yaw alignment (`|drift| < 55°`), and a split `land_3pt` window from `#39`.
"""
import json
import math
import os
import struct
import zipfile
from pathlib import Path
from fbx7700_scan import parse_fbx, TICKS_PER_SEC

ZIP_PATH = Path(os.environ.get(
    'TARTAN_ANIMATION_ZIP',
    Path(__file__).resolve().parents[1] / 'assets/source/animations/tartan.zip',
))
OUT_PATH = Path('out/mocap.bin')

CORE_BONES = [
    'Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head',
    'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand',
    'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand',
    'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase',
    'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase',
]

FINGER_BONES = [
    'LeftHandThumb1', 'LeftHandThumb2', 'LeftHandThumb3',
    'LeftHandIndex1', 'LeftHandIndex2', 'LeftHandIndex3',
    'LeftHandMiddle1', 'LeftHandMiddle2', 'LeftHandMiddle3',
    'LeftHandRing1', 'LeftHandRing2', 'LeftHandRing3',
    'LeftHandPinky1', 'LeftHandPinky2', 'LeftHandPinky3',
    'RightHandThumb1', 'RightHandThumb2', 'RightHandThumb3',
    'RightHandIndex1', 'RightHandIndex2', 'RightHandIndex3',
    'RightHandMiddle1', 'RightHandMiddle2', 'RightHandMiddle3',
    'RightHandRing1', 'RightHandRing2', 'RightHandRing3',
    'RightHandPinky1', 'RightHandPinky2', 'RightHandPinky3',
]

ALL_BONES = CORE_BONES + FINGER_BONES

# Exact 52 user-selected clips from tartan-blender-93.html (53 curated slots + 2 gameplay alternatives)
# Tuple: (slotName, fbxFile, sampleFps, tStart, tEnd_or_None, loop, alignYaw, includeFingers, keepSway)
CLIP_SPECS = [
    # ─── Idles / AFK / Perch / Sit (7 clips) ───
    ('idle',               'human_000091.fbx',  6.0,  0.0,  None, True,  False, True,  True),   # #91 main hero idle
    ('idle_cool',          'human_000040.fbx',  3.5,  0.0,  None, True,  False, False, False),  # #41 cool AFK idle
    ('idle_fan',           'human_000013.fbx',  4.5,  0.0,  None, True,  False, True,  False),  # #14 warm/fanning-self AFK idle
    ('idle_watch',         'human_000063.fbx',  6.0,  0.0,  None, False, False, True,  False),  # #64 combat-ready check watch
    ('perch',              'human_000080.fbx',  8.0,  0.0,  None, True,  False, True,  False),  # #81 Deadpool ledge sit kicking feet
    ('sit',                'human_000056.fbx',  5.0,  0.0,  None, True,  False, True,  False),  # #57 casual sit
    ('sit_polite',         'human_000085.fbx',  3.5,  0.0,  None, True,  False, False, False),  # #85 polite sit

    # ─── Locomotion / Parkour / Wall / Swim / Dive / NPC (13 clips) ───
    ('walk',               'human_000053.fbx', 13.0,  0.0,  None, True,  True,  False, False),  # #54 steady walk (also enemy walk)
    ('run',                'human_000049.fbx', 14.0,  0.0,  None, True,  True,  False, False),  # #50 athletic carry-run
    ('sprint',             'human_000067.fbx', 27.0,  0.0,  None, True,  True,  True,  False),  # #68 serious power sprint
    ('sprint_ninja',       'human_000046.fbx', 28.0,  0.0,  None, True,  True,  True, False),  # #47 Naruto ninja boost sprint
    ('sneak',              'human_000073.fbx', 13.0,  0.0,  None, True,  True,  False, False),  # #74 stealth alert walk
    ('walk_hurt',          'human_000028.fbx', 14.0,  0.0,  None, True,  True,  False, False),  # #29 injured walk
    ('run_panic',          'human_000024.fbx', 14.0,  0.0,  None, True,  True,  False, False),  # #25 funny panic flee run (NPC)
    ('jump',               'human_000047.fbx', 22.0,  0.0,  None, False, True,  False, False),  # #48 running leap
    ('slide',              'human_000048.fbx', 20.0,  0.0,  None, False, True,  False, False),  # #49 fast power slide
    ('roll',               'human_000042.fbx', 22.0,  0.0,  None, False, True,  False, False),  # #43 front shoulder roll
    ('dive_maxpayne',      'human_000002.fbx', 14.0,  0.0,  None, False, True,  False, False),  # #3 Max Payne forward dive
    ('wall_crawl',         'human_000036.fbx', 19.0,  0.0,  None, True,  False, False, False),  # #37 Spider-Man wall crawl
    ('swim',               'human_000061.fbx', 17.0,  0.0,  None, True,  True,  False, False),  # #62 swimming

    # Gameplay gait alternatives; the hand-picked originals remain in the drawer.
    ('walk_city',          'human_000089.fbx',  26.0,  0.0,  None, True,  True,  True,  False),
    ('run_light',          'human_000044.fbx',  29.0,  0.0,  None, True,  True,  True,  False),

    # ─── Combat / Kicks / Punches / Guard / Signature (13 + 1 split = 14 clips) ───
    ('punch',              'human_000004.fbx', 12.0,  0.0,  None, False, False, True,  False),  # #5 punch
    ('punch_heavy',        'human_000021.fbx', 10.0,  0.0,  2.8,  False, True,  True,  False),  # #22 heavy punch / throw
    ('guard',              'human_000007.fbx',  8.0,  0.0,  None, True,  False, True,  False),  # #8 boxing footwork guard
    ('kick',               'human_000059.fbx', 13.0,  0.0,  None, False, False, True,  False),  # #60 crisp snap kick
    ('kick_push',          'human_000032.fbx', 11.0,  0.0,  None, False, False, False, False),  # #33 push kick
    ('kick_low',           'human_000076.fbx', 12.0,  0.0,  None, False, False, False, False),  # #77 sharp kick
    ('kick_hi',            'human_000084.fbx', 13.0,  0.0,  None, False, False, False, False),  # #84 high kick
    ('kick_run',           'human_000031.fbx', 14.0,  0.0,  None, False, True,  False, False),  # #32 running flying kick
    ('kick_jump',          'human_000018.fbx', 13.0,  0.0,  None, False, True,  False, False),  # #19 Mortal Kombat jump kick
    ('kick_spin',          'human_000035.fbx', 11.0,  0.0,  None, True,  False, False, False),  # #36 spinning leg sweep
    ('helicopter',         'human_000017.fbx', 15.0,  0.0,  None, True,  False, False, False),  # #18 helicopter crowd-clear
    ('hulk_smash',         'human_000038.fbx', 12.0,  0.0,  2.8,  False, True,  False, False),  # #39 Hulk jump & smash
    ('land_3pt',           'human_000038.fbx', 20.0,  1.35, 3.7,  False, False, False, False),  # #39 3-point heavy landing
    ('kipup',              'human_000034.fbx', 13.0,  0.0,  None, False, False, False, False),  # #35 Bruce Lee kip-up

    # ─── Hit Reactions & Knockouts / Deaths (12 clips) ───
    ('hit_body',           'human_000003.fbx', 11.0,  0.0,  None, False, False, False, False),  # #4 taking a hit
    ('hit_guard_head',     'human_000026.fbx', 12.0,  0.0,  None, False, False, True,  False),  # #27 guard head-shot recover
    ('hit_guard_shoulder', 'human_000033.fbx', 11.0,  0.0,  None, False, False, False, False),  # #34 guard shoulder hit
    ('hit_guard_back',     'human_000043.fbx', 11.0,  0.0,  None, False, False, False, False),  # #44 blocked recoil
    ('ko_gut',             'human_000005.fbx',  8.0,  0.0,  None, False, False, False, False),  # #6 gut hit fall
    ('ko_hit',             'human_000011.fbx',  9.0,  0.0,  None, False, False, False, False),  # #12 hit and die
    ('ko_fall',            'human_000014.fbx',  8.0,  0.0,  None, False, False, False, False),  # #15 hit and fall
    ('ko_back',            'human_000054.fbx',  9.0,  0.0,  None, False, False, False, False),  # #55 knocked back KO
    ('ko_faint',           'human_000060.fbx',  8.0,  0.0,  None, False, False, False, False),  # #61 faint / fall
    ('ko_heavy',           'human_000068.fbx',  9.0,  0.0,  None, False, False, False, False),  # #69 hit and die
    ('ko_cinema',          'human_000074.fbx',  8.0,  0.0,  None, False, True,  False, False),  # #75 cinematic death
    ('ko_head',            'human_000081.fbx',  9.0,  0.0,  None, False, False, False, False),  # #82 bonk on head fall

    # ─── Dances / Karaoke / Workout (7 clips) ───
    ('dance_joy',          'human_000027.fbx',  8.0,  0.0,  None, True,  False, True,  False),  # #28 happy dance
    ('mj_spin',            'human_000039.fbx', 10.0,  0.0,  None, False, False, False, False),  # #40 Michael Jackson spin
    ('dance_cool',         'human_000051.fbx',  4.5,  0.0,  None, True,  False, False, False),  # #52 cool dance
    ('karaoke',            'human_000055.fbx',  4.0,  0.0,  None, True,  False, False, False),  # #56 karaoke singing
    ('situps',             'human_000057.fbx',  8.0,  0.0,  None, True,  False, False, False),  # #58 sit-ups workout
    ('dance_foot',         'human_000062.fbx', 22.0,  0.0,  11.5, False, False, True,  False),  # #63 not a closed loop footwork dance (best 11.5s)
    ('dance_win',          'human_000066.fbx',  5.0,  0.0,  None, True,  False, False, False),  # #67 funny victory dance
]

REF_REST_FILE = 'animations-public/human_000090.fbx'


def qmul(a, b):
    ax, ay, az, aw = a; bx, by, bz, bw = b
    return (
        aw*bx + ax*bw + ay*bz - az*by,
        aw*by - ax*bz + ay*bw + az*bx,
        aw*bz + ax*by - ay*bx + az*bw,
        aw*bw - ax*bx - ay*by - az*bz,
    )


def qconj(q): return (-q[0], -q[1], -q[2], q[3])


def qnorm(q):
    l = math.sqrt(q[0]*q[0] + q[1]*q[1] + q[2]*q[2] + q[3]*q[3]) or 1.0
    return (q[0]/l, q[1]/l, q[2]/l, q[3]/l)


def qrot(q, v):
    x, y, z, w = q; vx, vy, vz = v
    tx = 2*(y*vz - z*vy); ty = 2*(z*vx - x*vz); tz = 2*(x*vy - y*vx)
    return (vx + w*tx + y*tz - z*ty, vy + w*ty + z*tx - x*tz, vz + w*tz + x*ty - y*tx)


def qyaw(rad):
    h = rad * 0.5
    return (0.0, math.sin(h), 0.0, math.cos(h))


def euler_xyz(rx, ry, rz):
    rx, ry, rz = math.radians(rx)*0.5, math.radians(ry)*0.5, math.radians(rz)*0.5
    cx, sx = math.cos(rx), math.sin(rx)
    cy, sy = math.cos(ry), math.sin(ry)
    cz, sz = math.cos(rz), math.sin(rz)
    return qmul(qmul((0, 0, sz, cz), (0, sy, 0, cy)), (sx, 0, 0, cx))


def get_p70(node):
    out = {}
    p70 = node.find('Properties70')
    if not p70:
        return out
    for p in p70.children:
        if p.name == 'P' and len(p.props) >= 7:
            out[p.props[0]] = (float(p.props[4]), float(p.props[5]), float(p.props[6]))
    return out


def parse_full(buf):
    _ver, roots = parse_fbx(buf)
    objs = next(r for r in roots if r.name == 'Objects')
    conns = next(r for r in roots if r.name == 'Connections')
    models = {}; id_to_cnode = {}; id_to_curve = {}
    for c in objs.children:
        if c.name == 'Model':
            mid = c.props[0]; nm = c.props[1].split('\x00')[0]
            p = get_p70(c)
            models[mid] = {
                'name': nm,
                'lcl_t': p.get('Lcl Translation', (0.0, 0.0, 0.0)),
                'lcl_r': p.get('Lcl Rotation', (0.0, 0.0, 0.0)),
                'pre_r': p.get('PreRotation', (0.0, 0.0, 0.0)),
            }
        elif c.name == 'AnimationCurveNode':
            id_to_cnode[c.props[0]] = c.props[1].split('\x00')[0]
        elif c.name == 'AnimationCurve':
            kt = c.find('KeyTime'); kv = c.find('KeyValueFloat')
            if kt and kv:
                id_to_curve[c.props[0]] = (kt.props[0], kv.props[0])
    parent = {}; cnode_to_model = {}; curve_links = []
    for c in conns.children:
        if c.name != 'C':
            continue
        kind, src, dst = c.props[0], c.props[1], c.props[2]
        prop = c.props[3] if len(c.props) > 3 else ''
        if kind == 'OO' and src in models and dst in models:
            parent[models[src]['name']] = models[dst]['name']
        elif kind == 'OP' and src in id_to_cnode and dst in models:
            cnode_to_model[src] = (models[dst]['name'], prop)
        elif kind == 'OP' and src in id_to_curve and dst in id_to_cnode:
            curve_links.append((src, dst, prop))
    by_name = {m['name']: m for m in models.values()}
    channels = {}; times = None
    for cid, cnid, axis_prop in curve_links:
        if cnid not in cnode_to_model:
            continue
        bone, lcl_prop = cnode_to_model[cnid]
        axis = axis_prop.split('|')[-1] if '|' in axis_prop else axis_prop
        kt, kv = id_to_curve[cid]
        if times is None and len(kt) >= 2:
            times = [t / TICKS_PER_SEC for t in kt]
        key = f'{bone}.{"T" if "Translation" in lcl_prop else "R"}.{axis}'
        channels[key] = kv
    return times or [], by_name, parent, channels


def sample_lin(arr, f, default):
    if not arr:
        return default
    if f <= 0:
        return arr[0]
    if f >= len(arr) - 1:
        return arr[-1]
    i0 = int(f)
    frac = f - i0
    return arr[i0] * (1.0 - frac) + arr[i0 + 1] * frac


def eval_fk(by_name, parent, ch, frame_f, use_rest=False):
    wpos = {}; wrot = {}
    def solve(nm):
        if nm in wpos:
            return wpos[nm], wrot[nm]
        m = by_name[nm]
        if use_rest:
            lt = m['lcl_t']
            lr = euler_xyz(*m['lcl_r'])
        else:
            lt = (
                sample_lin(ch.get(f'{nm}.T.X'), frame_f, m['lcl_t'][0]),
                sample_lin(ch.get(f'{nm}.T.Y'), frame_f, m['lcl_t'][1]),
                sample_lin(ch.get(f'{nm}.T.Z'), frame_f, m['lcl_t'][2]),
            )
            lr = euler_xyz(
                sample_lin(ch.get(f'{nm}.R.X'), frame_f, m['lcl_r'][0]),
                sample_lin(ch.get(f'{nm}.R.Y'), frame_f, m['lcl_r'][1]),
                sample_lin(ch.get(f'{nm}.R.Z'), frame_f, m['lcl_r'][2]),
            )
        pr = euler_xyz(*m['pre_r'])
        lq = qnorm(qmul(pr, lr))
        pnm = parent.get(nm)
        if pnm and pnm in by_name:
            pp, pq = solve(pnm)
            rp = qrot(pq, lt)
            wpos[nm] = (pp[0] + rp[0], pp[1] + rp[1], pp[2] + rp[2])
            wrot[nm] = qnorm(qmul(pq, lq))
        else:
            wpos[nm] = lt
            wrot[nm] = lq
        return wpos[nm], wrot[nm]
    for b in ALL_BONES:
        if b in by_name:
            solve(b)
    return wpos, wrot


def q_to_i16_xyz(q):
    q = qnorm(q)
    if q[3] < 0:
        q = (-q[0], -q[1], -q[2], -q[3])
    return (
        max(-32767, min(32767, round(q[0] * 32767.0))),
        max(-32767, min(32767, round(q[1] * 32767.0))),
        max(-32767, min(32767, round(q[2] * 32767.0))),
    )


def q_dequant_err_deg(orig, packed):
    x, y, z = packed[0] / 32767.0, packed[1] / 32767.0, packed[2] / 32767.0
    w = math.sqrt(max(0.0, 1.0 - x*x - y*y - z*z))
    o = qnorm(orig)
    d = abs(o[0]*x + o[1]*y + o[2]*z + o[3]*w)
    return math.degrees(2.0 * math.acos(min(1.0, max(-1.0, d))))


def main():
    zf = zipfile.ZipFile(ZIP_PATH)
    _rt, r_models, r_parent, _rch = parse_full(zf.read(REF_REST_FILE))
    r_wpos, r_wrot = eval_fk(r_models, r_parent, {}, 0.0, use_rest=True)
    mixamo_hip_y = r_wpos['Hips'][1]
    if mixamo_hip_y > 10.0:
        mixamo_hip_y *= 0.01
    rest_conj = {b: qconj(r_wrot[b]) for b in ALL_BONES}

    all_fbx = sorted(n.split('/')[-1] for n in zf.namelist() if n.startswith('animations-public/human_') and n.endswith('.fbx'))
    idx_map = {fn: i + 1 for i, fn in enumerate(all_fbx)}

    cache = {}
    chunks = []
    meta_clips = []
    unique_files = set()
    offset = 0
    max_core_err = 0.0
    max_fing_err = 0.0

    for name, fn, sample_fps, t0, t1, loop, align_yaw, inc_fingers, keep_sway in CLIP_SPECS:
        unique_files.add(fn)
        if fn not in cache:
            cache[fn] = parse_full(zf.read(f'animations-public/{fn}'))
        times, by_name, parent, ch = cache[fn]
        raw_dur = times[-1] - times[0]
        raw_fps = (len(times) - 1) / max(raw_dur, 1e-6)
        t_start = max(0.0, t0)
        t_end = raw_dur if t1 is None else min(raw_dur, t1)
        dur = max(0.1, t_end - t_start)
        n = max(6, round(dur * sample_fps) + 1)

        wp0, wr0 = eval_fk(by_name, parent, ch, t_start * raw_fps)
        wp1, _ = eval_fk(by_name, parent, ch, t_end * raw_fps)
        sc = 0.01 if wp0['Hips'][1] > 10.0 else 1.0
        f0 = qrot(wr0['Hips'], (0.0, 0.0, 1.0))
        face_yaw0 = math.atan2(f0[0], f0[2])
        dx = (wp1['Hips'][0] - wp0['Hips'][0]) * sc
        dz = (wp1['Hips'][2] - wp0['Hips'][2]) * sc
        disp = math.hypot(dx, dz)

        yaw_fix = -face_yaw0
        if align_yaw and disp > 0.4:
            travel_yaw = math.atan2(dx, dz)
            rel_drift = (travel_yaw - face_yaw0 + math.pi) % (2.0 * math.pi) - math.pi
            if abs(rel_drift) < math.radians(55.0):
                yaw_fix = -travel_yaw
        q_fix = qyaw(yaw_fix)
        yaw_align_deg = math.degrees(yaw_fix + face_yaw0)

        h0 = qrot(q_fix, tuple(c * sc for c in wp0['Hips']))
        h1 = qrot(q_fix, tuple(c * sc for c in wp1['Hips']))
        # Pelvic sway relative to the mean stride. The motor still owns travel.
        stride_motion = name in ('walk_city', 'run_light', 'sprint')
        stride = 6 + len(CORE_BONES) * 6 + (len(FINGER_BONES) * 6 if inc_fingers else 0)
        buf = bytearray(n * stride)
        ptr = 0

        for fi in range(n):
            t_cur = t_start + dur * (fi / (n - 1))
            frame_f = min(len(times) - 1, max(0.0, t_cur * raw_fps))
            wp, wr = eval_fk(by_name, parent, ch, frame_f)
            hp = qrot(q_fix, tuple(c * sc for c in wp['Hips']))
            hx = max(-0.18, min(0.18, hp[0] - h0[0])) if keep_sway else 0.0
            hz = max(-0.18, min(0.18, hp[2] - h0[2])) if keep_sway else 0.0
            if stride_motion:
                u = fi / (n - 1)
                hx = max(-0.12, min(0.12, hp[0] - (h0[0] + (h1[0] - h0[0]) * u)))
                hz = max(-0.12, min(0.12, hp[2] - (h0[2] + (h1[2] - h0[2]) * u)))
            hy = hp[1]
            struct.pack_into(
                '<hhh', buf, ptr,
                max(-32767, min(32767, round(hx * 4000.0))),
                max(-32767, min(32767, round(hy * 4000.0))),
                max(-32767, min(32767, round(hz * 4000.0))),
            )
            ptr += 6
            for b in CORE_BONES:
                dq = qnorm(qmul(q_fix, qmul(wr[b], rest_conj[b])))
                ix, iy, iz = q_to_i16_xyz(dq)
                err = q_dequant_err_deg(dq, (ix, iy, iz))
                if err > max_core_err:
                    max_core_err = err
                struct.pack_into('<hhh', buf, ptr, ix, iy, iz)
                ptr += 6
            if inc_fingers:
                for b in FINGER_BONES:
                    dq = qnorm(qmul(q_fix, qmul(wr[b], rest_conj[b])))
                    ix, iy, iz = q_to_i16_xyz(dq)
                    err = q_dequant_err_deg(dq, (ix, iy, iz))
                    if err > max_fing_err:
                        max_fing_err = err
                    struct.pack_into('<hhh', buf, ptr, ix, iy, iz)
                    ptr += 6

        chunks.append(bytes(buf))
        meta_clips.append({
            'name': name,
            'src': fn,
            'idx': idx_map[fn],
            'dur': round(dur, 3),
            'n': n,
            'fps': round((n - 1) / dur, 2),
            'loop': loop,
            'yawAlign': round(yaw_align_deg, 1),
            'hasFingers': inc_fingers,
            **({'travel': round(disp, 4)} if stride_motion else {}),
            'offset': offset,
            'stride': stride,
        })
        offset += len(buf)
        print(
            f"  {name:<19} #{idx_map[fn]:>2} ({fn}) {dur:5.2f}s {n:>3}fr "
            f"fing={int(inc_fingers)} yawFix={yaw_align_deg:+6.1f}°  {len(buf)/1024:5.1f} KiB"
        )

    header_json = json.dumps({
        'version': 2,
        'bones': CORE_BONES,
        'fingers': FINGER_BONES,
        'mixamoHipY': round(mixamo_hip_y, 5),
        'clips': meta_clips,
    }, separators=(',', ':')).encode('utf-8')
    pad = (4 - ((12 + len(header_json)) % 4)) % 4
    header_json += b' ' * pad
    out_bytes = b'TRMOCP01' + struct.pack('<I', len(header_json)) + header_json + b''.join(chunks)

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_bytes(out_bytes)
    print(
        f"\nWROTE {OUT_PATH}: {len(out_bytes)/1024:.1f} KiB ({len(meta_clips)} clips from {len(unique_files)} unique FBX files, "
        f"header={len(header_json)}B, maxCoreErr={max_core_err:.4f}°, maxFingErr={max_fing_err:.4f}°, "
        f"mixamoHipY={mixamo_hip_y:.4f}m)"
    )


if __name__ == '__main__':
    main()
