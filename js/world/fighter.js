// A fighter: a walking character that holds a gun, looks where it shoots, crouches and hangs under a parachute.
// The character files have no "aim" movement, so arms and legs are bent here after the walking movement is applied.
import { Actor, Kit } from './kit.js';
const T = window.THREE, A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), D = new T.Vector3(), N = new T.Vector3(), Q = new T.Quaternion(), P = new T.Quaternion(), W = new T.Quaternion();
// turns a bone so that its child lies in the direction D (world)
function point(bone, child, d) { bone.getWorldPosition(A); child.getWorldPosition(B); B.sub(A).normalize(); Q.setFromUnitVectors(B, d); bone.getWorldQuaternion(W).premultiply(Q); bone.parent.getWorldQuaternion(P).invert(); bone.quaternion.copy(P.multiply(W)); bone.updateMatrixWorld(true); }
const S = new T.Vector3(), E = new T.Vector3(), G = new T.Vector3(), V = new T.Vector3();
// two bones reach for a place; the joint in the middle bends towards pole
function reach(a, b, c, goal, pole) {
  a.getWorldPosition(S); b.getWorldPosition(E); c.getWorldPosition(C); const l1 = S.distanceTo(E), l2 = E.distanceTo(C); G.copy(goal).sub(S); let d = G.length(); G.normalize(); d = Math.min(d, (l1 + l2) * .999); const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); N.copy(pole).addScaledVector(G, -pole.dot(G)).normalize();
  const goal2 = V.copy(S).addScaledVector(G, d).clone(); D.copy(G).multiplyScalar(x).addScaledVector(N, h).normalize(); point(a, b, D.clone()); b.getWorldPosition(E); D.copy(goal2).sub(E).normalize(); point(b, c, D.clone());
}
const dark = '#1b1e23', steel = '#3d434b', wood = '#7a4a26';
export const GUN = {
  pistol: () => new Kit().box('paint', .035, .05, .2, 0, .045, -.07, dark).box('matte', .034, .12, .05, 0, -.02, .01, '#2a2d33', .2),
  smg: () => new Kit().box('paint', .05, .08, .34, 0, .04, -.1, dark).cyl('paint', .014, .014, .14, 0, .05, -.33, steel, 8, Math.PI / 2).box('matte', .035, .2, .05, 0, -.09, -.12, '#23262b').box('matte', .036, .12, .05, 0, -.04, .03, '#23262b', .25).box('matte', .03, .05, .2, 0, .04, .17, '#23262b').box('paint', .02, .03, .1, 0, .1, -.1, steel),
  rifle: () => new Kit().box('paint', .055, .085, .42, 0, .04, -.12, dark).box('matte', .058, .06, .24, 0, .045, -.42, wood).cyl('paint', .013, .013, .3, 0, .06, -.67, steel, 8, Math.PI / 2).box('matte', .036, .2, .07, 0, -.09, -.2, dark, -.22).box('matte', .036, .12, .05, 0, -.04, .03, wood, .25).box('matte', .045, .11, .28, 0, .01, .23, wood, .06).box('paint', .012, .05, .012, 0, .11, -.72, dark).box('paint', .03, .035, .12, 0, .105, -.08, steel),
  shotgun: () => new Kit().box('paint', .055, .08, .3, 0, .04, -.06, steel).cyl('paint', .018, .018, .62, 0, .065, -.5, dark, 10, Math.PI / 2).cyl('paint', .015, .015, .5, 0, .03, -.45, dark, 10, Math.PI / 2).box('matte', .06, .055, .18, 0, .03, -.45, wood).box('matte', .045, .11, .3, 0, 0, .22, wood, .1),
  sniper: () => new Kit().box('matte', .055, .085, .62, 0, .03, -.12, '#41513a').cyl('paint', .015, .015, .62, 0, .06, -.72, dark, 8, Math.PI / 2).cyl('paint', .026, .026, .05, 0, .06, -1.03, dark, 8, Math.PI / 2).cyl('paint', .026, .03, .3, 0, .135, -.12, dark, 12, Math.PI / 2).box('matte', .036, .1, .06, 0, -.06, -.17, dark).box('matte', .036, .12, .05, 0, -.04, .04, '#41513a', .25).box('matte', .045, .12, .28, 0, .01, .28, '#41513a'),
};
const made = {}, kit = (n, f) => (made[n] ??= f()).group();
export const gunModel = n => kit('gun' + n, GUN[n]);
const TIP = { pistol: -.2, smg: -.42, rifle: -.84, shotgun: -.83, sniper: -1.07 }, FORE = { pistol: -.02, smg: -.24, rifle: -.42, shotgun: -.45, sniper: -.36 };
export class Fighter extends Actor {
  constructor(src, { gun = 'rifle', team = '#5b6b3c', helmet, big = 1, chute } = {}) {
    super(src); this.body = this.o.children[0]; this.o.scale.setScalar(big); this.hold = new T.Group(); this.o.add(this.hold); this.take(gun); this.play('idle', 1, 0); this.step(.01); this.o.updateMatrixWorld(true);
    const at = (bone, g, x, y, z) => { const b = this.bone[bone]; if (!b) return; b.getWorldPosition(A); this.o.worldToLocal(A); g.position.set(A.x + x, A.y + y, A.z + z); this.o.add(g); this.o.updateMatrixWorld(true); b.attach(g); };
    if (helmet) at('Cabeca', new Kit().ball('paint', .178, 0, .055, 0, helmet, 1.05, true).box('paint', .2, .025, .1, 0, .07, -.165, helmet).cyl('matte', .18, .17, .1, 0, .01, .012, '#22252a', 16).group(), 0, .03, .01);
    at('Peito', new Kit().box('matte', .38, .36, .07, 0, 0, -.155, team).box('matte', .38, .38, .07, 0, 0, .15, team).box('matte', .1, .12, .05, -.1, -.08, -.2, '#2b2f26').box('matte', .1, .12, .05, .04, -.08, -.2, '#2b2f26').box('matte', .3, .4, .17, 0, .02, .26, '#3b4032').box('matte', .24, .14, .06, 0, -.08, .36, '#2f3428').group(), 0, .02, 0);
    if (chute) { const k = new Kit(); for (let i = 0; i < 9; i++) { const a = (i - 4) * .27; k.box('matte', .98, .14, 2.3, Math.sin(a) * 3.6, 2.6 + Math.cos(a) * 3.1, 0, i % 3 === 1 ? '#ffffff' : i % 3 ? '#138808' : '#ff8a1f', 0, 0, -a); if (i % 2 === 0) for (const z of [-.8, .8]) { const x = Math.sin(a) * 3.6, y = 2.6 + Math.cos(a) * 3.1 - 1.6, l = Math.hypot(x, y); k.box('matte', .015, l, .015, x / 2, 1.6 + y / 2, z / 2, '#dfe3e8', z / l / 2, 0, -Math.atan2(x, y)); } } this.chute = k.group(); this.o.add(this.chute); }
    this.low = 0; this.kick = 0;
  }
  take(n) { if (this.gun === n) return; this.gun = n; this.hold.clear(); this.hold.add(gunModel(n)); this.tipZ = TIP[n]; this.flash ??= new T.Mesh(new T.SphereGeometry(.09, 8, 6), new T.MeshBasicMaterial({ color: 0xffd27a, toneMapped: false })); this.flash.visible = false; this.flash.position.set(0, .06, this.tipZ - .06); this.hold.add(this.flash); }
  tip(v) { return v.set(0, .06, this.tipZ).applyMatrix4(this.hold.matrixWorld); }
  // look: pitch in radians. low: 0..1 crouch. fly: under the parachute. load: 0..1 while reloading. ready: gun at the shoulder
  pose(dt, { pitch = 0, low = 0, fly = false, load = 0, ready = true, near = true } = {}) {
    this.step(dt); this.low += (low - this.low) * Math.min(1, dt * 11); this.kick = Math.max(0, this.kick - dt * 8); this.flash.visible = this.kick > .72; if (this.chute) this.chute.visible = fly; this.hold.visible = !fly; const drop = this.low * .52; this.body.position.y = 0; if (!near) { this.hold.position.set(.12, 1.25, -.3); this.hold.rotation.set(-.5, .5, 0); return; } this.o.updateMatrixWorld(true);
    const b = this.bone, side = ['E', 'D'];
    if (drop > .02) { const feet = side.map(s => b['Pe_' + s].getWorldPosition(new T.Vector3())); this.body.position.y = -drop / this.o.scale.y; this.o.updateMatrixWorld(true); const f = new T.Vector3(0, .1, -1).applyQuaternion(this.o.quaternion); side.forEach((s, i) => reach(b['Coxa_' + s], b['Canela_' + s], b['Pe_' + s], feet[i], f)); }
    const y = 1.36 - drop, aim = ready ? 1 : 0, reload = Math.sin(Math.PI * load); this.hold.position.set(.13, y - .02 + Math.sin(pitch) * .16 - (1 - aim) * .2, (this.gun === 'pistol' ? -.44 : -.27) + this.kick * .05); this.hold.rotation.set(pitch * aim - (1 - aim) * .55 + this.kick * .05 - reload * .5, (1 - aim) * .45, reload * .5); this.hold.updateMatrixWorld(true);
    const goal = new T.Vector3(), pole = new T.Vector3(); for (const s of side) { b['Braco_' + s].getWorldPosition(goal); this.o.worldToLocal(goal); const right = goal.x > 0; if (fly) { goal.set(right ? .3 : -.3, 1.98, -.12).applyMatrix4(this.o.matrixWorld); pole.set(right ? 1 : -1, 0, 0); } else { if (right) goal.set(.012, -.05, .05); else goal.set(-.02, -.02 - reload * .16, FORE[this.gun] + reload * .16); goal.applyMatrix4(this.hold.matrixWorld); pole.set(right ? .75 : -.55, -1, .1); } pole.applyQuaternion(this.o.quaternion); reach(b['Braco_' + s], b['Antebraco_' + s], b['Mao_' + s], goal, pole); }
  }
}
export function drone() { const k = new Kit().box('paint', .5, .16, .62, 0, 0, 0, '#23282f').ball('paint', .13, 0, -.09, -.24, '#0c0f13').box('glow', .1, .05, .03, 0, -.08, -.37, '#ff3b30').cyl('paint', .03, .03, .5, 0, -.16, -.2, '#3d434b', 8, Math.PI / 2); for (const x of [-1, 1]) for (const z of [-1, 1]) k.box('matte', .5, .035, .05, x * .32, .04, z * .3, '#454b54', 0, -x * z * .75).cyl('matte', .04, .05, .1, x * .5, .07, z * .46, '#15181c', 10).cyl('matte', .27, .27, .008, x * .5, .13, z * .46, '#8d98a5', 20); return (made.drone ??= k).group(); }
