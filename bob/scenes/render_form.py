"""정지 그림용 메시: coach.pipe의 자세를 메시로 내보내고 천과 피부가 겹친 자리를 정리해 render_form/에 쓴다.
사용법: python3 render_form.py BOB실행파일. coach.pipe와 form/이 있는 폴더에서 돈다."""
import os, re, subprocess, sys
import numpy as np
from scipy.sparse import coo_matrix, diags
from scipy.spatial import cKDTree

BOB = os.path.abspath(sys.argv[1])
os.chdir(os.path.dirname(os.path.abspath(__file__)))
os.makedirs("render_form", exist_ok=True)
SHOTS = {"hero": (0, 0, None), "side_bend": (1, 4, "zone_neck_side_R"),
         "diagonal_nod": (2, 4, "zone_neck_back_R"), "chin_tuck": (3, 4, "zone_neck_deep")}
src = re.sub(r"(?m)^(clips|render)\(.*$", "", open("coach.pipe").read())


def export(tag, who, still, rest):
    s = re.sub(r"(?m)^who = .*$", f"who = {who}", src)
    s = re.sub(r"(?m)^still = .*$", f"still = {still}", s)
    if rest:
        s = s.replace("# ---- 형태와 재질", "p = pose(rig)\n# ---- 형태와 재질", 1)
    open("_render_tmp.pipe", "w").write(s)
    out = f"render_form/_{tag}.obj"
    subprocess.run([BOB, "eval", "-q", "--scene", "--out", out, "_render_tmp.pipe"], check=True)
    parts, name, base, n = {}, None, 0, 0
    for line in open(out):
        a = line.split()
        if not a:
            continue
        if a[0] == "o":
            name, base = a[1], n
            parts[name] = ([], [])
        elif a[0] == "v":
            parts[name][0].append([float(x) for x in a[1:4]])
            n += 1
        elif a[0] == "f":
            parts[name][1].append([int(x.split("/")[0]) - 1 - base for x in a[1:]])
    os.remove(out)
    os.remove("_render_tmp.pipe")
    return {k: (np.array(v), f) for k, (v, f) in parts.items()}


def write(path, v, f):
    with open(path, "w") as o:
        o.writelines("v %.6f %.6f %.6f\n" % tuple(p) for p in v)
        o.writelines("f " + " ".join(str(i + 1) for i in q) + "\n" for q in f)


def normals(v, f):
    n = np.zeros_like(v)
    for q in f:
        n[q] += sum(np.cross(v[q[i]] - v[q[0]], v[q[i + 1]] - v[q[0]]) for i in range(1, len(q) - 1))
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


def average(count, f):
    e = {(a, b) for q in f for x, y in zip(q, q[1:] + q[:1]) for a, b in ((x, y), (y, x))}
    i, j = np.array(list(e)).T
    m = coo_matrix((np.ones(len(i)), (i, j)), (count, count)).tocsr()
    return diags(1 / np.maximum(np.asarray(m.sum(1)).ravel(), 1)) @ m


def hems(v, f):
    """목둘레선과 소매 끝처럼 접힌 자리 둘레는 0, 나머지는 1"""
    n = normals(v, f)
    i, j = np.array([(a, b) for q in f for a, b in zip(q, q[1:] + q[:1])]).T
    sharp = np.zeros(len(v), bool)
    fold = (n[i] * n[j]).sum(1) < 0.75
    sharp[i[fold]] = sharp[j[fold]] = True
    d, _ = cKDTree(v[sharp]).query(v)
    return np.clip((d - 0.006) / 0.02, 0, 1)[:, None]


def fair(v, f, times, w):
    """부피를 지키며 잔주름을 편다"""
    m = average(len(v), f)
    for _ in range(times):
        for k in (0.5, -0.52):
            v = v + w * k * (m @ v - v)
    return v


rest = export("rest", 0, 0, True)
# 목둘레선: 방향마다 천의 가장 높은 점을 이어 얇은 테두리로 두른다
def crest(v, count=80):
    x, y = v[:, 0], v[:, 1] - 0.008
    slot = np.floor((np.arctan2(y, x) / (2 * np.pi) % 1) * count).astype(int)
    pts = np.array([v[slot == k][v[slot == k][:, 2].argmax()] for k in range(count)])
    g = np.linspace(0, count, 160, endpoint=False)
    return np.stack([np.interp(g, np.arange(count + 1), np.append(pts[:, c], pts[0, c])) for c in range(3)], 1)


ring0 = crest(rest["top"][0]) - [0, 0, 0.002]


def binding(now_top, r=0.0062, seg=14):
    d, k = cKDTree(rest["top"][0]).query(ring0, k=6)
    w = 1 / (d + 1e-4)
    w /= w.sum(1, keepdims=True)
    c = ring0 + ((now_top - rest["top"][0])[k] * w[..., None]).sum(1)
    for _ in range(12):
        c = c + 0.5 * ((np.roll(c, 1, 0) + np.roll(c, -1, 0)) / 2 - c)
    t = np.roll(c, -1, 0) - np.roll(c, 1, 0)
    t /= np.linalg.norm(t, axis=1, keepdims=True)
    a = c - c.mean(0)
    a -= (a * t).sum(1, keepdims=True) * t
    a /= np.linalg.norm(a, axis=1, keepdims=True)
    b = np.cross(t, a)
    g = 2 * np.pi * np.arange(seg) / seg
    v = (c[:, None] + r * (np.cos(g)[None, :, None] * a[:, None] + np.sin(g)[None, :, None] * b[:, None])).reshape(-1, 3)
    m = len(c)
    f = [[i * seg + j, ((i + 1) % m) * seg + j, ((i + 1) % m) * seg + (j + 1) % seg, i * seg + (j + 1) % seg] for i in range(m) for j in range(seg)]
    return v, f


# 목둘레에서 피부 속으로 접혀 들어간 천은 겹침 계산에서 뺀다
_b, _f = rest["body"]
_, _k = cKDTree(_b).query(rest["top"][0])
flap = (((rest["top"][0] - _b[_k]) * normals(_b, _f)[_k]).sum(1) < 0.0035) & (cKDTree(ring0).query(rest["top"][0])[0] < 0.03)
hem = hems(*rest["top"])
print("접힌 자리", int((hem == 0).sum()), "/", len(hem))
for shot, (who, still, zone) in SHOTS.items():
    now = export(shot, who, still, False)
    assert all(len(now[k][0]) == len(rest[k][0]) for k in now), "기본 자세와 점 수가 다르다"
    top, topf = now["top"]
    top = fair(top, topf, 30, hem)
    now["top"] = (top, topf)
    now["collar"] = binding(top)
    body0, f = rest["body"]
    body = now["body"][0]
    n0 = normals(body0, f)
    outer = np.flatnonzero(~flap)
    d, i = cKDTree(rest["top"][0][outer]).query(body0)
    i = outer[i]
    under = (d < 0.016) & (((rest["top"][0][i] - body0) * n0).sum(1) > 0.0005) & (body0[:, 2] < 1.12)
    under |= body0[:, 2] < 0.99
    away, r = cKDTree(ring0).query(body0)
    under &= body0[:, 2] < ring0[r][:, 2] - 0.002  # 목둘레선 위로 보이는 피부는 건드리지 않는다
    e, _ = cKDTree(body0[~under]).query(body0)
    # 옷 속 피부를 옷 안쪽 4mm 아래로 옮기고 이웃으로 부드럽게 퍼지게 한다
    tn = normals(top, topf)
    bn = normals(body, f)
    dist, near = cKDTree(top[outer]).query(body, k=24)
    near = outer[near]
    ok = (tn[near] * bn[:, None]).sum(2) > 0.3
    pick = np.where(ok, dist, 9).argmin(1)
    j = near[np.arange(len(body)), pick]
    depth = ((body - top[j]) * tn[j]).sum(1)
    ease = np.clip((away - 0.003) / 0.012, 0, 1)
    move = -bn * (np.clip(depth + 0.004, 0, 0.022) * (under & ok.any(1)) * ease)[:, None]
    m = average(len(body), f)
    soft = move
    for _ in range(10):
        soft = 0.5 * soft + 0.5 * (m @ soft)
    soft = np.where(ease[:, None] > 0.99, np.where(np.linalg.norm(move, axis=1, keepdims=True) > np.linalg.norm(soft, axis=1, keepdims=True), move, soft), soft)
    body = body + soft
    now["body"] = (body, [q for q in f if not (under & (e > 0.05))[q].all()])
    if zone:
        z0, zf = rest[zone]
        dz, k = cKDTree(body0).query(z0, k=8)
        w = 1 / (dz + 1e-4) ** 2
        w /= w.sum(1, keepdims=True)
        z = z0 + ((body - body0 + 0.0012 * bn)[k] * w[..., None]).sum(1)
        hide = under[k[:, 0]] & (e[k[:, 0]] > 0.015)
        now[zone] = (z, [q for q in zf if not hide[q].any()])
    for k, (v, f) in now.items():
        if not k.startswith("zone_") or k == zone:
            write(f"render_form/{shot}_{'zone' if k == zone else k}.obj", v, f)
    print(shot, sorted(now), "옷 속", int(under.sum()), "최대 이동(mm)", round(1000 * np.linalg.norm(soft, axis=1).max(), 1))
