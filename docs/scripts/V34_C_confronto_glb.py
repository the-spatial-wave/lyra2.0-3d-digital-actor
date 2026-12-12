"""V34-C: confronto numerico GLB desktop v33 vs v34 (skin, topologia, base, delta dei morph). Python puro + numpy."""
import json, struct, sys, numpy as np
CT = {5126: np.float32, 5123: np.uint16, 5121: np.uint8, 5125: np.uint32}; NC = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}
def load(p):
    b = open(p, "rb").read(); l = struct.unpack("<I", b[12:16])[0]; j = json.loads(b[20:20+l]); o = 20 + l; bl = struct.unpack("<I", b[o:o+4])[0]; return j, b[o+8:o+8+bl]
def acc(j, bin_, i):
    a = j["accessors"][i]; n = NC[a["type"]]; dt = CT[a["componentType"]]
    out = np.zeros((a["count"], n), dt)
    if "bufferView" in a:
        bv = j["bufferViews"][a["bufferView"]]; st = bv.get("byteStride", 0); o = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
        if st and st != n * np.dtype(dt).itemsize:
            raw = np.frombuffer(bin_, np.uint8, a["count"] * st, o).reshape(-1, st)[:, :n*np.dtype(dt).itemsize]; out = raw.copy().view(dt).reshape(-1, n)
        else: out = np.frombuffer(bin_, dt, a["count"] * n, o).reshape(-1, n).copy()
    if "sparse" in a:
        s = a["sparse"]; c = s["count"]; iv = j["bufferViews"][s["indices"]["bufferView"]]; vv = j["bufferViews"][s["values"]["bufferView"]]
        idx = np.frombuffer(bin_, CT[s["indices"]["componentType"]], c, iv.get("byteOffset", 0) + s["indices"].get("byteOffset", 0))
        val = np.frombuffer(bin_, dt, c * n, vv.get("byteOffset", 0) + s["values"].get("byteOffset", 0)).reshape(-1, n); out[idx] = val
    return out
def prims(p):
    j, b = load(p); R = {}
    for m in j["meshes"]:
        names = m.get("extras", {}).get("targetNames", [])
        for k, pr in enumerate(m["primitives"]):
            A = pr["attributes"]; d = {"POS": acc(j, b, A["POSITION"]), "IDX": acc(j, b, pr["indices"]) if "indices" in pr else None,
                "J": acc(j, b, A["JOINTS_0"]) if "JOINTS_0" in A else None, "W": acc(j, b, A["WEIGHTS_0"]) if "WEIGHTS_0" in A else None,
                "T": {names[t]: acc(j, b, tg["POSITION"]) for t, tg in enumerate(pr.get("targets", []))}}
            R[f"{m['name']}#{k}"] = d
    return R
A = prims(sys.argv[1]); B = prims(sys.argv[2]); rep = {}
for key in A:
    a, b = A[key], B.get(key)
    if b is None: rep[key] = "MANCANTE in v34"; continue
    r = {"verts": len(a["POS"]), "same_verts": len(a["POS"]) == len(b["POS"])}
    if r["same_verts"]:
        r["same_indices"] = bool(a["IDX"] is None or np.array_equal(a["IDX"], b["IDX"]))
        r["same_joints"] = bool(a["J"] is None or np.array_equal(a["J"], b["J"])); r["weights_maxdiff"] = 0.0 if a["W"] is None else float(np.abs(a["W"].astype(np.float64) - b["W"]).max())
        r["base_shift_max_mm"] = round(float(np.linalg.norm(b["POS"] - a["POS"], axis=1).max()) * 1000, 3)
        common = [t for t in a["T"] if t in b["T"]]
        diffs = {t: float(np.abs(b["T"][t] - a["T"][t]).max()) * 1000 for t in common}
        r["targets"] = f"{len(a['T'])}->{len(b['T'])}"; r["new_targets"] = [t for t in b["T"] if t not in a["T"]]; r["lost_targets"] = [t for t in a["T"] if t not in b["T"]]
        r["common_delta_maxdiff_mm"] = round(max(diffs.values(), default=0), 6)
        r["worst"] = sorted(((round(v, 4), t) for t, v in diffs.items() if v > 1e-3), reverse=True)[:5]
    rep[key] = r
print(json.dumps(rep, indent=1)); json.dump(rep, open(sys.argv[3], "w"), indent=1)
