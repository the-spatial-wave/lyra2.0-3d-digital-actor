// L3c — "vita" di Lyra sulle ossa del GLB (nessuna shape key): sguardo verso l'utente con
// micro-saccadi, testa e collo che seguono un poco, leggero ondeggiare e respiro.
// Ogni effetto è una rotazione in spazio mondo applicata sopra la posa di riposo dell'osso,
// quindi non dipende dagli assi locali delle ossa di Genesis 9.
import * as THREE from 'three';

const FWD = new THREE.Vector3(0, 0, 1);        // Lyra esportata guarda verso +Z
const SIDE = new THREE.Vector3(1, 0, 0);        // asse laterale (inclinazione avanti/indietro)
const _v = new THREE.Vector3(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(),
  _qw = new THREE.Quaternion(), _qp = new THREE.Quaternion(), _qd = new THREE.Quaternion();
// rotazione corrente di Lyra nella scena: gli effetti sono calcolati nel suo spazio e poi riportati nel mondo
const _R = new THREE.Quaternion(), _Ri = new THREE.Quaternion();

export const aliveFlags = { gaze: true, head: true, breath: true };

function makeBone(scene, name) {
  const b = scene.getObjectByName(name);
  return b ? { b, rest: b.quaternion.clone() } : null;
}

// ruota l'osso di qDelta (spazio mondo) partendo dalla posa di riposo
function applyWorld(o, qDelta) {
  o.b.quaternion.copy(o.rest);
  o.b.updateMatrixWorld(true);
  o.b.getWorldQuaternion(_qw);
  o.b.parent.getWorldQuaternion(_qp);
  _q.copy(_R).multiply(qDelta).multiply(_Ri).multiply(_qw);   // delta nello spazio di Lyra → mondo
  o.b.quaternion.copy(_qp.invert().multiply(_q));
  o.b.updateMatrixWorld(true);
}

// rotazione mondo che porta FWD verso dir, limitata a maxYaw/maxPitch (radianti)
function aimQuat(dir, maxYaw, maxPitch, k = 1, out = new THREE.Quaternion()) {
  const yaw = THREE.MathUtils.clamp(Math.atan2(dir.x, dir.z), -maxYaw, maxYaw) * k;
  const pitch = THREE.MathUtils.clamp(Math.atan2(dir.y, Math.hypot(dir.x, dir.z)), -maxPitch, maxPitch) * k;
  return out.setFromEuler(new THREE.Euler(-pitch, yaw, 0, 'YXZ'));
}

export function createAlive(scene) {
  const B = Object.fromEntries(['spine3', 'spine4', 'l_shoulder', 'r_shoulder', 'neck1', 'neck2', 'head', 'l_eye', 'r_eye']
    .map((n) => [n, makeBone(scene, n)]));
  if (!B.head || !B.l_eye || !B.r_eye) { console.warn('[alive] ossa mancanti'); return () => {}; }
  const st = { t: 0, sacc: new THREE.Vector2(), saccNext: 1, headQ: new THREE.Quaternion(), eyeQ: [new THREE.Quaternion(), new THREE.Quaternion()] };

  return function update(dt, camera) {
    scene.getWorldQuaternion(_R); _Ri.copy(_R).invert();
    st.t += dt;
    const t = st.t;

    // --- respiro: ~15 atti al minuto, torace che si alza e spalle che salgono appena
    if (aliveFlags.breath) {
      const br = Math.sin(t * 2 * Math.PI / 4.2);                 // ciclo di 4,2 s
      const a = THREE.MathUtils.degToRad(0.8) * br;
      _qd.setFromAxisAngle(SIDE, -a);
      if (B.spine3) applyWorld(B.spine3, _qd);
      _qd.setFromAxisAngle(SIDE, -a * 0.8);
      if (B.spine4) applyWorld(B.spine4, _qd);
      for (const s of [B.l_shoulder, B.r_shoulder]) {
        if (!s) continue;
        _qd.setFromAxisAngle(FWD, (s === B.l_shoulder ? 1 : -1) * THREE.MathUtils.degToRad(0.6) * Math.max(0, br));
        applyWorld(s, _qd);
      }
    } else {
      for (const k of ['spine3', 'spine4', 'l_shoulder', 'r_shoulder']) if (B[k]) B[k].b.quaternion.copy(B[k].rest);
    }

    // posizione della camera (in VR: la testa dell'utente)
    camera.getWorldPosition(_p);

    // --- testa e collo: seguono lo sguardo al 35 % + piccolo ondeggiare
    if (aliveFlags.head) {
      B.head.b.getWorldPosition(_v);
      const dir = _p.clone().sub(_v).normalize().applyQuaternion(_Ri);
      const target = aimQuat(dir, THREE.MathUtils.degToRad(35), THREE.MathUtils.degToRad(20), 0.35);
      const sway = new THREE.Quaternion().setFromEuler(new THREE.Euler(
        THREE.MathUtils.degToRad(0.8) * Math.sin(t * 0.37), THREE.MathUtils.degToRad(1.2) * Math.sin(t * 0.23 + 1),
        THREE.MathUtils.degToRad(1.0) * Math.sin(t * 0.29 + 2)));
      target.multiply(sway);
      st.headQ.slerp(target, Math.min(1, dt * 3));
      const part = new THREE.Quaternion();
      for (const [k, w] of [['neck1', 0.25], ['neck2', 0.25], ['head', 0.5]]) {
        if (!B[k]) continue;
        part.identity().slerp(st.headQ, w); applyWorld(B[k], part);
      }
    } else {
      for (const k of ['neck1', 'neck2', 'head']) if (B[k]) B[k].b.quaternion.copy(B[k].rest);
    }

    // --- occhi: guardano la camera, con micro-saccadi ogni 0,8–2,5 s
    if (aliveFlags.gaze) {
      st.saccNext -= dt;
      if (st.saccNext <= 0) {
        st.sacc.set((Math.random() - 0.5) * 0.035, (Math.random() - 0.5) * 0.025);
        st.saccNext = 0.8 + Math.random() * 1.7;
      }
      [B.l_eye, B.r_eye].forEach((e, i) => {
        e.b.getWorldPosition(_v);
        const dir = _p.clone().sub(_v).normalize().applyQuaternion(_Ri);
        const sk = window.__scene?.SCENE?.on ? window.__scene.SCENE.data?.saccadi ?? 1 : 1;   // 26/12: «saccadi» nella scena (0–1) = sguardo più fermo; assente = come prima
        dir.x += st.sacc.x * sk; dir.y += st.sacc.y * sk; dir.normalize();
        // l'occhio parte dalla rotazione già data dalla testa: si compensa togliendo quella della testa
        const target = aimQuat(dir, THREE.MathUtils.degToRad(30), THREE.MathUtils.degToRad(20));
        const headOnly = new THREE.Quaternion().identity().slerp(st.headQ, aliveFlags.head ? 1 : 0);
        target.multiply(headOnly.invert());   // delta = mira × testa⁻¹ (la testa ha già ruotato l'occhio)
        st.eyeQ[i].slerp(target, Math.min(1, dt * 18));        // gli occhi sono veloci
        applyWorld(e, st.eyeQ[i]);
      });
    } else {
      for (const e of [B.l_eye, B.r_eye]) e.b.quaternion.copy(e.rest);
    }
  };
}
