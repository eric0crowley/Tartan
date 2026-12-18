#!/usr/bin/env python3
"""Pure-Python binary FBX 7700 parser & mocap clip classifier for tartan.zip."""
import json
import math
import struct
import zipfile
import zlib
from collections import defaultdict

TICKS_PER_SEC = 46186158000.0


class FBXNode:
    __slots__ = ('name', 'props', 'children')

    def __init__(self, name, props, children):
        self.name = name
        self.props = props
        self.children = children

    def find(self, name):
        for c in self.children:
            if c.name == name:
                return c
        return None


def parse_prop(buf, pos):
    tc = chr(buf[pos])
    pos += 1
    if tc == 'Y':
        return struct.unpack_from('<h', buf, pos)[0], pos + 2
    if tc == 'C':
        return bool(buf[pos]), pos + 1
    if tc == 'I':
        return struct.unpack_from('<i', buf, pos)[0], pos + 4
    if tc == 'F':
        return struct.unpack_from('<f', buf, pos)[0], pos + 4
    if tc == 'D':
        return struct.unpack_from('<d', buf, pos)[0], pos + 8
    if tc == 'L':
        return struct.unpack_from('<q', buf, pos)[0], pos + 8
    if tc in ('S', 'R'):
        ln = struct.unpack_from('<I', buf, pos)[0]
        pos += 4
        raw = buf[pos:pos + ln]
        pos += ln
        return (raw.decode('utf-8', 'replace') if tc == 'S' else raw), pos
    if tc in ('f', 'd', 'l', 'i', 'b', 'c'):
        arr_len, enc, comp_len = struct.unpack_from('<III', buf, pos)
        pos += 12
        raw = buf[pos:pos + comp_len]
        pos += comp_len
        if enc == 1:
            raw = zlib.decompress(raw)
        fmt_ch = {'f': 'f', 'd': 'd', 'l': 'q', 'i': 'i', 'b': 'b', 'c': 'B'}[tc]
        return list(struct.unpack_from(f'<{arr_len}{fmt_ch}', raw, 0)), pos
    raise ValueError(f'Unknown FBX prop type {tc!r} at {pos - 1}')


def parse_fbx(buf):
    ver = struct.unpack_from('<I', buf, 23)[0]
    hdr_fmt = '<QQQB' if ver >= 7500 else '<IIIB'
    hdr_sz = struct.calcsize(hdr_fmt)
    null_sz = 25 if ver >= 7500 else 13
    pos = 27

    def read_node():
        nonlocal pos
        end_off, num_props, _prop_len, name_len = struct.unpack_from(hdr_fmt, buf, pos)
        pos += hdr_sz
        if end_off == 0:
            return None
        name = buf[pos:pos + name_len].decode('utf-8', 'replace')
        pos += name_len
        props = []
        for _ in range(num_props):
            v, pos = parse_prop(buf, pos)
            props.append(v)
        children = []
        while pos < end_off - null_sz:
            ch = read_node()
            if ch is None:
                break
            children.append(ch)
        pos = end_off
        return FBXNode(name, props, children)

    roots = []
    while pos < len(buf) - 160:
        n = read_node()
        if n is None:
            break
        roots.append(n)
    return ver, roots


def extract_clip(buf):
    _ver, roots = parse_fbx(buf)
    objs = next(r for r in roots if r.name == 'Objects')
    conns = next(r for r in roots if r.name == 'Connections')

    id_to_model = {}
    id_to_cnode = {}
    id_to_curve = {}
    for c in objs.children:
        if c.name == 'Model':
            id_to_model[c.props[0]] = c.props[1].split('\x00')[0]
        elif c.name == 'AnimationCurveNode':
            id_to_cnode[c.props[0]] = c.props[1].split('\x00')[0]
        elif c.name == 'AnimationCurve':
            kt = c.find('KeyTime')
            kv = c.find('KeyValueFloat')
            if kt and kv:
                id_to_curve[c.props[0]] = (kt.props[0], kv.props[0])

    # Connections: curve -> curveNode (OP d|X/Y/Z), curveNode -> model (OP Lcl Rotation/Translation)
    cnode_to_model = {}
    curve_links = []
    for c in conns.children:
        if c.name != 'C':
            continue
        kind = c.props[0]
        src, dst = c.props[1], c.props[2]
        prop = c.props[3] if len(c.props) > 3 else ''
        if kind == 'OP' and src in id_to_cnode and dst in id_to_model:
            cnode_to_model[src] = (id_to_model[dst], prop)
        elif kind == 'OP' and src in id_to_curve and dst in id_to_cnode:
            curve_links.append((src, dst, prop))

    channels = {}
    times = None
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

    return times or [], channels


def rng(arr):
    return (max(arr) - min(arr)) if arr else 0.0


def std(arr):
    if not arr:
        return 0.0
    m = sum(arr) / len(arr)
    return math.sqrt(sum((x - m) ** 2 for x in arr) / len(arr))


def main():
    zp = zipfile.ZipFile('/home/user/google_drive/tartan.zip')
    fbx_files = sorted(n for n in zp.namelist() if n.startswith('animations-public/') and n.endswith('.fbx'))
    rows = []
    for path in fbx_files:
        times, ch = extract_clip(zp.read(path))
        if len(times) < 2:
            continue
        dur = times[-1] - times[0]
        hx = ch.get('Hips.T.X', [])
        hy = ch.get('Hips.T.Y', [])
        hz = ch.get('Hips.T.Z', [])
        horiz = math.hypot((hx[-1] - hx[0]) if hx else 0, (hz[-1] - hz[0]) if hz else 0)
        # Path length for locomotion detection (catches circles/in-place too)
        path_len = 0.0
        for i in range(1, min(len(hx), len(hz))):
            path_len += math.hypot(hx[i] - hx[i - 1], hz[i] - hz[i - 1])
        speed = path_len / max(dur, 0.01)
        leg_amp = (rng(ch.get('LeftUpLeg.R.X', [])) + rng(ch.get('RightUpLeg.R.X', []))) * 0.5
        knee_amp = (rng(ch.get('LeftLeg.R.X', [])) + rng(ch.get('RightLeg.R.X', []))) * 0.5
        arm_amp = (rng(ch.get('LeftArm.R.Z', [])) + rng(ch.get('RightArm.R.Z', [])) +
                   rng(ch.get('LeftArm.R.X', [])) + rng(ch.get('RightArm.R.X', []))) * 0.25
        spine_amp = rng(ch.get('Spine.R.X', [])) + rng(ch.get('Spine1.R.X', []))
        hip_yaw_rng = rng(ch.get('Hips.R.Y', []))
        hip_pitch_rng = rng(ch.get('Hips.R.X', []))
        y_rng = rng(hy)
        y_min = min(hy) if hy else 0
        y_max = max(hy) if hy else 0
        rows.append({
            'file': path.split('/')[-1],
            'frames': len(times),
            'dur': round(dur, 2),
            'speed': round(speed, 1),
            'horiz': round(horiz, 1),
            'yRng': round(y_rng, 2),
            'yMin': round(y_min, 2),
            'yMax': round(y_max, 2),
            'legAmp': round(leg_amp, 1),
            'kneeAmp': round(knee_amp, 1),
            'armAmp': round(arm_amp, 1),
            'spineAmp': round(spine_amp, 1),
            'hipYaw': round(hip_yaw_rng, 1),
            'hipPitch': round(hip_pitch_rng, 1),
        })

    print(f'Parsed {len(rows)} clips cleanly!')
    print('\n--- CALM / IDLE CANDIDATES (lowest total motion) ---')
    for r in sorted(rows, key=lambda x: x['legAmp'] + x['armAmp'] + x['yRng'])[:10]:
        print(f"  {r['file']} dur={r['dur']:4.1f}s fr={r['frames']:3d} spd={r['speed']:5.1f} yRng={r['yRng']:5.2f} leg={r['legAmp']:5.1f} arm={r['armAmp']:5.1f} spn={r['spineAmp']:5.1f}")

    print('\n--- FAST LOCOMOTION / RUN / SPRINT ---')
    for r in sorted(rows, key=lambda x: -(x['legAmp'] * 0.6 + x['kneeAmp'] * 0.4 + x['speed'] * 0.1))[:10]:
        print(f"  {r['file']} dur={r['dur']:4.1f}s fr={r['frames']:3d} spd={r['speed']:5.1f} yRng={r['yRng']:5.2f} leg={r['legAmp']:5.1f} kn={r['kneeAmp']:5.1f} arm={r['armAmp']:5.1f}")

    print('\n--- HIGH JUMP / AIR / FLIP CANDIDATES (highest yRng + pitch/yaw) ---')
    for r in sorted(rows, key=lambda x: -(x['yRng'] * 1.0 + x['hipPitch'] * 0.25))[:12]:
        print(f"  {r['file']} dur={r['dur']:4.1f}s fr={r['frames']:3d} yRng={r['yRng']:5.2f} ({r['yMin']:5.1f}..{r['yMax']:5.1f}) pitch={r['hipPitch']:5.1f} yaw={r['hipYaw']:5.1f} arm={r['armAmp']:5.1f}")

    print('\n--- WIDE ARM REACH / SWING / HANG CANDIDATES ---')
    for r in sorted(rows, key=lambda x: -x['armAmp'])[:10]:
        print(f"  {r['file']} dur={r['dur']:4.1f}s fr={r['frames']:3d} yRng={r['yRng']:5.2f} arm={r['armAmp']:5.1f} leg={r['legAmp']:5.1f} spn={r['spineAmp']:5.1f}")

    with open('/tmp/fbx_catalog.json', 'w') as f:
        json.dump(rows, f, indent=2)
    print('\nSaved /tmp/fbx_catalog.json')


if __name__ == '__main__':
    main()
