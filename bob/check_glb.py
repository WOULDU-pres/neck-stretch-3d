"""coach.glb 검사. python3 bob/check_glb.py [파일]  (numpy, scipy 필요). 규격에 어긋나면 종료 코드 1."""
import json, os, struct, sys
import numpy as np
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation as Ro, Slerp

path = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../public/models/coach.glb')
raw = open(path, 'rb').read()
n = struct.unpack('<I', raw[12:16])[0]
J = json.loads(raw[20:20 + n]); BIN = raw[28 + n:]
fails = 0
def check(name, ok, note=''):
    global fails
    fails += not ok
    print(('통과  ' if ok else '실패  ') + name + ('  ' + str(note) if note != '' else ''))
CT = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}; NC = dict(SCALAR=1, VEC2=2, VEC3=3, VEC4=4, MAT4=16)
def acc(i):
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; c = NC[a['type']]; d = np.dtype(CT[a['componentType']])
    o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride', d.itemsize * c)
    x = np.stack([np.frombuffer(BIN, d, c, o + k * st) for k in range(a['count'])]) if st != d.itemsize * c else np.frombuffer(BIN, d, a['count'] * c, o).reshape(-1, c)
    x = x.astype(float)
    return x / np.iinfo(d).max if a.get('normalized') else x
nodes = J['nodes']; name = {x.get('name'): i for i, x in enumerate(nodes)}
par = {c: i for i, x in enumerate(nodes) for c in x.get('children', [])}
def trs(t, r, s):
    m = np.eye(4); m[:3, :3] = Ro.from_quat(r).as_matrix() * s; m[:3, 3] = t; return m
def pose(clip, t):
    L = {i: [x.get('translation', [0, 0, 0]), x.get('rotation', [0, 0, 0, 1]), x.get('scale', [1, 1, 1])] for i, x in enumerate(nodes)}
    for c in clip['channels'] if clip else []:
        s = clip['samplers'][c['sampler']]; T = acc(s['input'])[:, 0]; V = acc(s['output']); k = dict(translation=0, rotation=1, scale=2)[c['target']['path']]
        u = np.clip(t, T[0], T[-1])
        L[c['target']['node']][k] = Slerp(T, Ro.from_quat(V))(u).as_quat() if k == 1 and len(T) > 1 else np.array([np.interp(u, T, V[:, q]) for q in range(V.shape[1])])
    W = {}
    def w(i):
        if i not in W: W[i] = (w(par[i]) if i in par else np.eye(4)) @ (np.array(nodes[i]['matrix']).reshape(4, 4).T if 'matrix' in nodes[i] else trs(*L[i]))
        return W[i]
    for i in L: w(i)
    return W
def skinned(node, W):
    x = nodes[node]; sk = J['skins'][x['skin']]; ib = acc(sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)
    M = np.stack([W[j] for j in sk['joints']]) @ ib; P, F, o = [], [], 0
    for p in J['meshes'][x['mesh']]['primitives']:
        a = p['attributes']; v = np.c_[acc(a['POSITION']), np.ones(J['accessors'][a['POSITION']]['count'])]; ji = acc(a['JOINTS_0']).astype(int); we = acc(a['WEIGHTS_0'])
        P.append(np.einsum('vk,vkij,vj->vi', we, M[ji], v)[:, :3]); F.append(acc(p['indices']).astype(int).reshape(-1, 3) + o); o += len(v)
    return np.concatenate(P), np.concatenate(F)
def normals(P, F):
    N = np.zeros_like(P); f = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    for k in range(3): np.add.at(N, F[:, k], f)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)

mb = len(raw) / 1e6; check('용량 4 MB 이하', mb <= 4, f'{mb:.2f} MB')
zones = ['zone_neck_side_L', 'zone_neck_side_R', 'zone_neck_back_L', 'zone_neck_back_R', 'zone_neck_deep']
check('노드 stool과 zone', all(z in name for z in zones + ['stool']), [x['name'] for x in nodes if 'mesh' in x])
mats = [m.get('name') for m in J['materials']]; check('zone 재질 이름', all(z in mats for z in zones), mats)
check('zone이 같은 뼈대에 묶임', all('skin' in nodes[name[z]] for z in zones) and len({nodes[name[z]].get('skin') for z in zones}) == 1)
clips = {a['name']: a for a in J['animations']}
want = dict(idle=4, side_bend_L=8, side_bend_R=8, diagonal_nod_L=8, diagonal_nod_R=8, chin_tuck=8)
dur = {k: round(max(J['accessors'][s['input']]['max'][0] for s in a['samplers']), 4) for k, a in clips.items()}
check('클립 이름과 길이', dur == want, dur)
joints = J['skins'][0]['joints']
pts = lambda W: np.stack([W[j][:3, 3] for j in joints] + [(W[j] @ [0, .1, 0, 1])[:3] for j in joints])
base = pts(pose(clips['idle'], 0)); gap = lambda a, b: np.abs(a - b).max() * 1000
for k in want:
    a, b = pts(pose(clips[k], 0)), pts(pose(clips[k], want[k])); check(f'{k}: 처음 = 끝 = idle 0초', max(gap(a, base), gap(b, base)) < .5, f'{max(gap(a, base), gap(b, base)):.3f} mm')
    if want[k] == 8:
        d = gap(pts(pose(clips[k], 2)), pts(pose(clips[k], 6))); check(f'{k}: 2초 = 6초', d < .5, f'{d:.3f} mm')
feet = [name[x] for x in ('feet',)]; W0 = pose(clips['idle'], 0)
P0 = {x: skinned(name[x], W0)[0] for x in ('feet', 'body', 'stool', 'top')}
check('바닥 y=0', abs(P0['feet'][:, 1].min()) < .002 and abs(P0['stool'][:, 1].min()) < .003, f"발 {P0['feet'][:, 1].min():.4f}, 스툴 {P0['stool'][:, 1].min():.4f} m")
face = P0['body'][P0['body'][:, 1] > 1.18]; nose = face[np.argmax(face[:, 2])]
check('위 +y, 얼굴 +z', P0['body'][:, 1].max() > 1.3 and abs(nose[0]) < .01 and nose[2] > .1, f"머리 끝 y {P0['body'][:, 1].max():.3f}, 코끝 {nose.round(3)}")
check('왼손이 +x', W0[name['hand_l']][0, 3] > 0 > W0[name['hand_r']][0, 3])
for k, sg in (('side_bend_R', 1), ('side_bend_L', -1)):
    x = pose(clips[k], 2)[name['head']] @ np.r_[0, .15, 0, 1]; check(f"{k}: 머리가 {'+x' if sg > 0 else '-x'}로 기욺", x[0] * sg > .05, f'{x[0]:.3f} m')
dz = (pose(clips['chin_tuck'], 2)[name['head']][2, 3] - W0[name['head']][2, 3]) * 1000; check('chin_tuck: 머리가 뒤로 이동', dz < -15, f'{dz:.1f} mm')
moved = max(np.abs(skinned(name['feet'], pose(clips[k], t))[0] - P0['feet']).max() for k in want for t in (1, 2, 4)); check('발이 움직이지 않음', moved < 1e-4, f'{moved * 1000:.3f} mm')
# 손과 머리: 음수는 파고든 깊이
for k, side in (('side_bend_R', 1), ('side_bend_L', -1), ('diagonal_nod_R', 1), ('diagonal_nod_L', -1)):
    r = []
    for t in (.6, .8, 1, 1.2, 1.4, 1.6, 1.8, 2, 3, 4, 5, 6):
        W = pose(clips[k], t); B, F = skinned(name['body'], W); N = normals(B, F); H, _ = skinned(name['arms'], W); H = H[H[:, 0] * side > -.3]
        wr = W[name['hand_l' if side > 0 else 'hand_r']][:3, 3]; H = H[np.linalg.norm(H - wr, axis=1) < .22]
        d, i = cKDTree(B).query(H); s = np.einsum('ij,ij->i', H - B[i], N[i]); s = np.where(d < .05, s, d); 
        if os.environ.get('DEEP') and t == 2: q = np.linalg.inv(W[name['hand_l' if side > 0 else 'hand_r']]); [print('   ', (q @ np.r_[H[z], 1])[:3].round(3), round(s[z] * 1000, 1)) for z in np.argsort(s)[::60][:12]]
        r.append((t, round(float(s.min()) * 1000, 1), int((np.abs(s) < .004).sum())))
    hold = [x for x in r if x[0] >= 2]; deep = min(x[1] for x in r)
    check(f'{k}: 손이 머리에 닿고 4 mm 넘게 파고들지 않음', max(x[1] for x in hold) < 3 and deep > -4, r)
print('모두 통과' if not fails else f'실패 {fails}개'); sys.exit(bool(fails))
