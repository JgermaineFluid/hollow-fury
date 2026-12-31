// Poses, moves and the solver that bends the skeleton into them.
// Root space: +z toward the opponent, +y up, +x the fighter's left. Hands are offsets from the chest, feet are ankle positions.
const PK = ['px', 'py', 'pz', 'yaw', 'pit', 'rol', 'cyaw', 'cpit', 'crol', 'hyaw', 'hpit', 'hrol',
  'lx', 'ly', 'lz', 'le', 'lt', 'rx', 'ry', 'rz', 're', 'rt', 'ax', 'ay', 'az', 'ap', 'aw', 'bx', 'by', 'bz', 'bp', 'bw', 'wx', 'wy', 'wz', 'ww'];
const KI = Object.fromEntries(PK.map((k, i) => [k, i]));
const STANCE = {
  px: 0, py: .895, pz: -.02, yaw: -.62, pit: .05, rol: 0, cyaw: -.08, cpit: .13, crol: 0, hyaw: -.18, hpit: .14, hrol: 0,
  lx: .05, ly: .205, lz: .35, le: .05, lt: .5, rx: -.1, ry: .235, rz: .19, re: .05, rt: .3,
  ax: .07, ay: .085, az: .25, ap: 0, aw: -.25, bx: -.13, by: .1, bz: -.27, bp: .28, bw: -.85, wx: -.1, wy: .6, wz: .6, ww: 0
};
const pose = (o = {}, base = STANCE) => { const m = { ...base, ...o }; return PK.map(k => m[k]); };
const from = b => o => pose({ ...b, ...o });
const CROUCH = { py: .56, pz: -.06, pit: .22, cpit: .2, hpit: .1, az: .24, bz: -.25, bp: .75, by: .13, ly: .22, lz: .3, ry: .25, rz: .2 };
const cr = from(CROUCH);
const LIE = { py: .125, pz: 0, yaw: -.25, pit: -1.5, cyaw: 0, cpit: 0, hyaw: -.3, hpit: -1.42, lx: .4, ly: -.05, lz: .12, le: 1, lt: 1.4, rx: -.42, ry: -.05, rz: .02, re: 1, rt: 1.4, ax: .16, ay: .1, az: .78, ap: -.9, bx: -.14, by: .085, bz: .5, bp: 0, aw: .3, bw: -.4 };
const POSES = {
  stance: pose(), crouch: cr({}),
  block: pose({ py: .87, pz: -.06, cpit: .22, hpit: .34, lx: .05, ly: .29, lz: .235, le: .0, lt: .1, rx: -.09, ry: .3, rz: .215, re: 0, rt: .1, yaw: -.45, cyaw: .1 }),
  crouchBlock: cr({ hpit: .34, cpit: .32, lx: .05, ly: .24, lz: .26, rx: -.08, ry: .26, rz: .24, le: 0, re: 0, yaw: -.45 }),
  jump: pose({ py: 1.0, pit: .1, cpit: .2, ay: .38, az: .2, ap: .5, by: .3, bz: -.1, bp: .7 }),
  fall: pose({ py: .97, cpit: .16, ay: .16, az: .2, ap: .5, by: .13, bz: -.18, bp: .6 }),
  hitHigh: pose({ pz: -.1, pit: -.06, cpit: -.24, cyaw: .35, hpit: -.52, hyaw: .4, hrol: .2, lx: .16, ly: .08, lz: .3, rx: -.22, ry: .1, rz: .2, bz: -.34 }),
  hitHigh2: pose({ pz: -.08, cpit: -.12, cyaw: -.5, hpit: -.2, hyaw: -.95, hrol: -.28, lx: .1, ly: .05, lz: .3, rx: -.24, ry: .12, rz: .12, bz: -.34 }),
  hitBody: pose({ py: .84, pz: -.14, pit: .16, cpit: .58, hpit: .5, lx: .0, ly: -.02, lz: .26, rx: -.12, ry: -.06, rz: .2, bz: -.38 }),
  hitLow: cr({ cpit: .02, hpit: -.3, lx: .16, ly: .1, lz: .24, rx: -.2, ry: .12 }),
  stagger: pose({ py: .84, pz: -.12, pit: -.1, cpit: -.05, crol: .14, hpit: -.12, hrol: .28, lx: .2, ly: -.12, lz: .22, rx: -.24, ry: -.14, rz: .16, bz: -.4, le: .4, re: .4 }),
  stagger2: pose({ py: .82, pz: -.06, pit: .06, cpit: .2, crol: -.16, hpit: .32, hrol: -.3, lx: .18, ly: -.2, lz: .24, rx: -.22, ry: -.22, rz: .16, bz: -.32, le: .4, re: .4 }),
  launch: pose({ py: .95, pit: -.75, cpit: -.3, hpit: -1.35, yaw: -.35, cyaw: 0, lx: .34, ly: .22, lz: .2, le: .8, rx: -.36, ry: .26, rz: .12, re: .8, ax: .12, ay: .58, az: .52, ap: .5, bx: -.14, by: .34, bz: .42, bp: .5 }),
  tuck: pose({ py: .62, pit: -1.35, cpit: .12, hpit: -.95, yaw: -.3, cyaw: 0, lx: .36, ly: .1, lz: .3, le: .8, rx: -.4, ry: .1, rz: .2, re: .8, ax: .14, ay: .86, az: .55, bx: -.14, by: .6, bz: .56 }),
  // ways to go down: going up, coming down, and how they get off the floor
  spinA: pose({ py: .9, pit: .3, cpit: .1, crol: -.16, hpit: .1, hyaw: .5, lx: .44, ly: -.02, lz: -.06, le: .8, rx: -.46, ry: .1, rz: .06, re: .8, ax: .14, ay: .2, az: -.2, ap: .7, bx: -.16, by: .3, bz: -.42, bp: 1 }),
  spinB: pose({ py: .56, pit: 1.02, cpit: .08, hpit: .75, hyaw: .4, lx: .3, ly: -.1, lz: .4, le: .8, rx: -.34, ry: -.04, rz: .34, re: .8, ax: .14, ay: .36, az: -.66, ap: 1.2, bx: -.16, by: .5, bz: -.66, bp: 1.3 }),
  foldA: pose({ py: .88, pz: -.12, pit: .14, cpit: .62, hpit: .95, lx: .16, ly: -.12, lz: .46, le: .5, rx: -.18, ry: -.16, rz: .42, re: .5, ax: .13, ay: .34, az: .46, ap: -.3, bx: -.14, by: .24, bz: .36, bp: -.2 }),
  foldB: pose({ py: .4, pz: -.1, pit: -.5, cpit: .72, hpit: .5, lx: .3, ly: -.02, lz: .36, le: .7, rx: -.32, ry: -.06, rz: .3, re: .7, ax: .15, ay: .5, az: .62, ap: -.6, bx: -.15, by: .36, bz: .58, bp: -.5 }),
  tripA: pose({ py: .8, pz: -.06, pit: -.8, cpit: .34, hpit: -.2, lx: .46, ly: .02, lz: -.02, le: .8, rx: -.48, ry: .04, rz: -.06, re: .8, ax: .14, ay: .86, az: .6, ap: -.5, bx: -.18, by: .66, bz: .66, bp: -.4 }),
  tripB: pose({ py: .42, pit: -1.3, cpit: .2, hpit: -.75, lx: .46, ly: -.1, lz: -.06, le: .9, rx: -.48, ry: -.08, rz: -.08, re: .9, ax: .15, ay: .84, az: .5, ap: -.6, bx: -.2, by: .62, bz: .62, bp: -.5 }),
  push: pose({ py: .4, pz: -.06, pit: 1.0, cpit: .05, hpit: .75, lx: .22, ly: -.4, lz: .2, le: .5, rx: -.22, ry: -.4, rz: .16, re: .5, ax: .13, ay: .09, az: -.5, ap: 1.3, bx: -.14, by: .1, bz: -.28, bp: 1 }),
  heap: pose({ py: .34, pz: -.04, pit: .85, cpit: .62, hpit: 1.35, hyaw: .4, crol: .12, lx: .06, ly: -.28, lz: .18, rx: -.1, ry: -.3, rz: .18, ax: .14, ay: .08, az: -.4, ap: 1.4, bx: -.15, by: .08, bz: -.34, bp: 1.4 }),
  oneKnee: pose({ py: .5, pit: .18, cpit: .3, hpit: .5, crol: -.15, lx: .2, ly: -.36, lz: .26, le: .2, rx: -.24, ry: -.34, rz: .1, re: .2, ax: .16, ay: .085, az: .3, bx: -.14, by: .1, bz: -.42, bp: 1.4 }),
  lie: pose(LIE), sit: pose({ ...LIE, py: .16, pit: -.62, cpit: .45, hpit: .0, lx: .3, ly: -.16, lz: .1, rx: -.34, ry: -.32, rz: -.14, ax: .14, ay: .085, az: .52, ap: 0, bz: .4 }),
  rise: cr({ py: .45, pit: .35, lx: .12, ly: -.02, lz: .3, rx: -.2, ry: -.18, rz: .2, az: .24 }),
  kneel: pose({ py: .47, pz: -.02, pit: .05, cpit: .3, hpit: .55, hrol: .2, lx: .16, ly: -.3, lz: .2, le: .2, rx: -.2, ry: -.32, rz: .14, re: .2, ax: .1, ay: .1, az: -.42, ap: 1.4, bx: -.12, by: .1, bz: -.46, bp: 1.4 }),
  prone: pose({ py: .13, pz: .1, yaw: -.1, pit: 1.45, cyaw: 0, cpit: .04, hyaw: .9, hpit: 1.35, lx: .36, ly: -.05, lz: .1, le: 1, rx: -.32, ry: -.05, rz: .24, re: 1, ax: .13, ay: .08, az: -.74, ap: 1.4, bx: -.15, by: .08, bz: -.68, bp: 1.4 }),
  win: pose({ py: .955, yaw: -.8, cyaw: -.35, cpit: -.12, hpit: -.12, hyaw: -.85, lx: .16, ly: .02, lz: .2, rx: -.24, ry: .66, rz: .02, re: .5, az: .15, bz: -.16, by: .085, bp: 0 }),
  win2: pose({ py: .955, yaw: -.8, cyaw: -.35, cpit: -.04, hpit: -.2, hyaw: -.85, lx: .3, ly: .6, lz: .1, le: .5, rx: -.26, ry: .62, rz: .02, re: .5, az: .15, bz: -.16, by: .085, bp: 0 }),
};
/* Moves. s=startup, a=active frames, r=recovery. keys = [frame, pose, sharpness]. limb decides what reaches for the target. */
const mv = (o, keys) => { const T = o.s + o.a + o.r; return { hs: 17, push: 1.5, meter: 7, lv: 'mid', chain: {}, ...o, T, keys: [...keys, [T, null, 1]] }; };
const hi = { crouchReturn: 1 };
const MOVES = {
  jab: mv({ s: 6, a: 3, r: 10, dmg: 4, reach: 1.0, limb: 'l', aim: 'head', hs: 16, push: 1.1, snd: 0, chain: { p: 'cross', k: 'round' }, re: 'hitHigh', adv: 1.6 }, [
    [3, pose({ lx: .06, ly: .19, lz: .3, cyaw: .05, pz: -.03 }), 1], [6, pose({ pz: .08, yaw: -.85, cyaw: -.35, cpit: .1, lx: .02, ly: .2, lz: .62, le: .7, lt: 1.6, rx: -.08, ry: .25, rz: .2, az: .33 }), 2.4], [9, pose({ pz: .08, yaw: -.85, cyaw: -.3, lx: .02, ly: .2, lz: .6, le: .7, lt: 1.6, az: .33 }), 1]]),
  cross: mv({ s: 8, a: 3, r: 14, dmg: 6, reach: 1.06, limb: 'r', aim: 'head', hs: 19, push: 1.5, snd: 1, chain: { p: 'hook', k: 'high' }, re: 'hitHigh2', adv: 1.9 }, [
    [3, pose({ yaw: -.85, cyaw: -.2, rz: .12, pz: -.04 }), 1], [8, pose({ py: .87, pz: .13, yaw: -.05, cyaw: .62, cpit: .2, rx: .0, ry: .19, rz: .66, re: .75, rt: 1.6, lx: .06, ly: .24, lz: .22, az: .33, bp: .95, by: .15, bw: -.1, bz: -.24 }), 2.4], [12, pose({ py: .87, pz: .13, yaw: -.05, cyaw: .6, cpit: .22, rx: 0, ry: .18, rz: .62, re: .7, rt: 1.6, lx: .06, ly: .24, lz: .22, az: .33, bp: .95, by: .15, bw: -.1, bz: -.24 }), 1]]),
  hook: mv({ s: 10, a: 3, r: 19, dmg: 9, reach: 1.0, limb: 'l', aim: 'head', hs: 25, push: 2.8, snd: 2, chain: {}, re: 'hitHigh', adv: 1.5, heavy: 1 }, [
    [5, pose({ py: .84, yaw: -.1, cyaw: .5, lx: .34, ly: .1, lz: .22, le: 1, lt: 1, pz: .02 }), 1], [10, pose({ py: .89, pz: .12, yaw: -1.15, cyaw: -.65, crol: -.08, lx: -.12, ly: .24, lz: .46, le: 1.1, lt: 1.2, rx: -.12, ry: .25, rz: .2, az: .31, ap: .5, ay: .12, aw: -1 }), 2.2], [15, pose({ py: .88, pz: .1, yaw: -1.35, cyaw: -.8, lx: -.32, ly: .2, lz: .3, le: 1.1, lt: 1.2, az: .31, ap: .5, ay: .12, aw: -1 }), 1.4]]),
  power: mv({ s: 17, a: 4, r: 21, dmg: 13, reach: 1.16, limb: 'r', aim: 'head', hs: 32, push: 4.4, snd: 2, chain: {}, re: 'hitHigh2', adv: 3.0, heavy: 1, crush: 1 }, [
    [10, pose({ py: .84, pz: -.12, yaw: -1.2, cyaw: -.5, cpit: .02, rx: -.32, ry: .22, rz: -.14, re: 1, rt: .6, lx: .04, ly: .22, lz: .42, ay: .16, az: .28 }), 1], [17, pose({ py: .84, pz: .22, yaw: .15, cyaw: .75, cpit: .34, rx: .04, ry: .14, rz: .66, re: 1, rt: 1.6, lx: .16, ly: .12, lz: .1, az: .46, bp: 1.05, by: .17, bw: 0, bz: -.22 }), 2.6], [24, pose({ py: .83, pz: .22, yaw: .25, cyaw: .85, cpit: .42, rx: .14, ry: .02, rz: .56, re: .9, rt: 1.6, lx: .16, ly: .12, lz: .1, az: .46, bp: 1.05, by: .17, bw: 0, bz: -.22 }), 1.2]]),
  upper: mv({ s: 9, a: 4, r: 27, dmg: 12, reach: .98, limb: 'r', aim: 'chin', push: 2.0, snd: 2, launch: 4.5, heavy: 1, adv: 1.4 }, [
    [4, cr({ yaw: -.95, cyaw: -.3, rx: -.18, ry: -.14, rz: .12, rt: -.6 }), 1], [9, pose({ py: .97, pz: .13, yaw: .1, cyaw: .5, cpit: -.12, hpit: -.12, rx: -.02, ry: .46, rz: .38, re: .1, rt: -1.4, lx: .1, ly: .12, lz: .16, az: .3, ap: .3, ay: .1, bp: 1.1, by: .18, bz: -.18, bw: -.2 }), 2.2], [18, pose({ py: .98, pz: .1, yaw: .2, cyaw: .5, cpit: -.16, hpit: -.2, rx: .02, ry: .62, rz: .24, re: .1, rt: -1.4, lx: .1, ly: .1, lz: .14, az: .3, bp: 1.1, by: .18, bz: -.18, bw: -.2 }), 1.3]]),
  round: mv({ s: 13, a: 4, r: 18, dmg: 8, reach: 1.14, limb: 'b', aim: 'ribs', hs: 22, push: 2.2, snd: 1, chain: { k: 'side', p: 'cross' }, re: 'hitBody', adv: 1.2 }, [
    [7, pose({ py: .92, pz: .06, yaw: .25, cyaw: -.3, pit: -.05, bx: -.32, by: .72, bz: .12, bp: .4, aw: .5, lx: .1, ly: .2, lz: .26, rx: -.24, ry: .08, rz: .1 }), 1.2], [13, pose({ py: .95, pz: .12, yaw: 1.15, cyaw: -.65, pit: -.26, cpit: .1, rol: 0, bx: -.02, by: 1.12, bz: .86, aw: 1.2, ap: .3, ay: .11, lx: .12, ly: .22, lz: .24, rx: -.36, ry: -.1, rz: -.12, re: .5, az: .2 }), 2.2], [18, pose({ py: .95, pz: .12, yaw: 1.3, cyaw: -.7, pit: -.24, cpit: .1, bx: .2, by: 1.05, bz: .74, aw: 1.3, ap: .3, ay: .11, rx: -.36, ry: -.12, rz: -.14, re: .5, az: .2 }), 1]]),
  high: mv({ s: 14, a: 4, r: 22, dmg: 11, reach: 1.1, limb: 'b', aim: 'head', hs: 30, push: 3.6, snd: 2, re: 'hitHigh2', adv: 1.4, heavy: 1, lv: 'high' }, [
    [8, pose({ py: .94, pz: .06, yaw: .4, cyaw: -.3, pit: -.12, bx: -.3, by: .95, bz: .16, aw: .7, rx: -.24, ry: .06, rz: .06 }), 1.2], [14, pose({ py: .98, pz: .1, yaw: 1.3, cyaw: -.75, pit: -.62, cpit: .2, hpit: -.02, bx: 0, by: 1.56, bz: .68, aw: 1.4, ap: .55, ay: .14, lx: .12, ly: .22, lz: .24, rx: -.4, ry: -.18, rz: -.1, re: .4, az: .16 }), 2.3], [20, pose({ py: .97, pz: .1, yaw: 1.5, cyaw: -.8, pit: -.52, cpit: .2, bx: .34, by: 1.3, bz: .55, aw: 1.5, ap: .5, ay: .13, rx: -.4, ry: -.18, rz: -.1, re: .4, az: .16 }), 1]]),
  side: mv({ s: 12, a: 4, r: 20, dmg: 9, reach: 1.24, limb: 'a', aim: 'gut', hs: 24, push: 4.6, snd: 2, re: 'hitBody', adv: 2.2, heavy: 1 }, [
    [6, pose({ py: .92, pz: -.04, yaw: -1.3, cyaw: .1, pit: -.12, ax: .0, ay: .72, az: .3, bw: -1.4, bp: 0, by: .085, bz: -.16 }), 1.2], [12, pose({ py: .94, pz: .02, yaw: -1.72, cyaw: .35, pit: -.46, cpit: .16, hpit: .06, ax: 0, ay: 1.1, az: .9, bw: -2.0, bp: .1, by: .09, bz: -.12, lx: .06, ly: .1, lz: .24, rx: -.14, ry: .22, rz: .14 }), 2.4], [17, pose({ py: .94, pz: .02, yaw: -1.72, cyaw: .35, pit: -.44, cpit: .16, hpit: .06, ax: 0, ay: 1.08, az: .87, bw: -2.0, bp: .1, by: .09, bz: -.12, lx: .06, ly: .1, lz: .24, rx: -.14, ry: .22, rz: .14 }), 1]]),
  sweep: mv({ s: 11, a: 4, r: 24, dmg: 7, reach: 1.2, limb: 'b', aim: 'shin', push: 1.0, snd: 1, lv: 'low', trip: 1 }, [
    [5, cr({ py: .5, yaw: -.1, bx: -.36, by: .13, bz: .0, ap: .6, ay: .12 }), 1], [11, cr({ py: .44, pz: -.02, yaw: 1.2, cyaw: -.7, pit: -.12, bx: -.05, by: .1, bz: .84, ap: .8, ay: .14, aw: 1, az: .1, rx: -.34, ry: -.28, rz: -.26, re: .4, lx: .1, ly: .16, lz: .24 }), 2], [17, cr({ py: .44, pz: -.02, yaw: 1.6, cyaw: -.8, pit: -.12, bx: .36, by: .1, bz: .62, ap: .8, ay: .14, aw: 1.2, az: .1, rx: -.34, ry: -.28, rz: -.24, re: .4 }), 1]]),
  low: mv({ s: 6, a: 3, r: 11, dmg: 4, reach: .98, limb: 'l', aim: 'gut', hs: 16, push: 1.1, snd: 0, chain: { p: 'upper', k: 'sweep' }, re: 'hitBody' }, [
    [6, cr({ pz: .04, yaw: -.9, cyaw: -.3, lx: .02, ly: .12, lz: .6, le: .7, lt: 1.6 }), 2], [9, cr({ pz: .04, yaw: -.9, cyaw: -.3, lx: .02, ly: .12, lz: .58, le: .7, lt: 1.6 }), 1]]),
  airP: mv({ s: 6, a: 12, r: 12, dmg: 7, reach: 1.02, limb: 'r', aim: 'head', hs: 22, push: 2, snd: 1, re: 'hitHigh', air: 1, lv: 'over' }, [
    [3, pose({ py: 1, cyaw: -.4, rx: -.24, ry: .34, rz: -.1, ay: .36, by: .34 }), 1], [6, pose({ py: 1, pit: .3, yaw: 0, cyaw: .5, cpit: .3, rx: 0, ry: .02, rz: .6, rt: 1.6, ay: .42, az: .1, by: .32, bz: -.3, bp: 1 }), 2]]),
  airK: mv({ s: 7, a: 14, r: 12, dmg: 9, reach: 1.16, limb: 'b', aim: 'chest', hs: 26, push: 3.2, snd: 2, re: 'hitHigh2', air: 1, lv: 'over', heavy: 1 }, [
    [4, pose({ py: 1, yaw: -.2, by: .6, bz: .2, ay: .5, az: .1 }), 1], [7, pose({ py: 1.02, pit: -.3, yaw: .35, cyaw: -.6, cpit: .3, bx: -.02, by: .84, bz: .84, ax: .1, ay: .5, az: .08, ap: .8, rx: -.3, ry: -.06, rz: -.1, lx: .12, ly: .2, lz: .3 }), 2.2]]),
};
Object.keys(MOVES).forEach(k => MOVES[k].id = k);
const FURY = ['cross', 'hook', 'round', 'jab', 'cross', 'high', 'upper'];

/* ---------- skeleton solver ---------- */
const mirror = (() => { // swap sides so both fighters open toward the camera
  const neg = new Set(['px', 'yaw', 'rol', 'cyaw', 'crol', 'hyaw', 'hrol', 'lx', 'rx', 'ax', 'bx', 'aw', 'bw', 'wx']), sw = { l: 'r', r: 'l', a: 'b', b: 'a' };
  const map = PK.map(k => { const s = /^[lrab][xyzetpw]$/.test(k) ? sw[k[0]] + k[1] : k; return [KI[s], neg.has(k) ? -1 : 1]; });
  return p => map.map(([i, s]) => p[i] * s);
})();
const frameQ = (() => { const m = new THREE.Matrix4(), z = V(); return (ax, n, out) => { z.crossVectors(ax, n); m.makeBasis(ax, n, z); return out.setFromRotationMatrix(m); }; })();
const BINDQ = {}, LEN = {};
{
  const mk = (id, a, b, pole) => { const x = b.clone().sub(a); LEN[id] = x.length(); x.normalize(); const n = V().crossVectors(x, pole).normalize(); BINDQ[id] = frameQ(x, n, new THREE.Quaternion()).invert(); };
  for (const [s, c] of [[1, 'L'], [-1, 'R']]) {
    mk('ua' + c, JOINT.shoulder(s), JOINT.elbow(s), V(0, 0, -1)); mk('fa' + c, JOINT.elbow(s), JOINT.wrist(s), V(0, 0, -1));
    mk('th' + c, JOINT.hip(s), JOINT.knee(s), V(0, 0, 1)); mk('sh' + c, JOINT.knee(s), JOINT.ankle(s), V(0, 0, 1));
  }
}
const _ = { e: new THREE.Euler(), qP: new THREE.Quaternion(), qS: new THREE.Quaternion(), qC: new THREE.Quaternion(), qH: new THREE.Quaternion(), qN: new THREE.Quaternion(), q: new THREE.Quaternion(), q2: new THREE.Quaternion(), a: V(), b: V(), c: V(), d: V(), n: V(), t: V(), m: V(), p: V() };
const OFF = {
  spine: JOINT.spine.clone().sub(JOINT.pelvis), chest: JOINT.chest.clone().sub(JOINT.spine), neck: JOINT.neck.clone().sub(JOINT.chest), head: JOINT.head.clone().sub(JOINT.neck),
  sh: { L: JOINT.shoulder(1).sub(JOINT.chest), R: JOINT.shoulder(-1).sub(JOINT.chest) }, hip: { L: JOINT.hip(1).sub(JOINT.pelvis), R: JOINT.hip(-1).sub(JOINT.pelvis) }
};
OFF.neck.y -= .03; OFF.head.y -= .02; OFF.head.z += .012; // fighters carry the chin tucked and the neck short
const eul = (x, y, z, q) => q.setFromEuler(_.e.set(x, y, z, 'XZY'));
function bend(B, i, j, a, target, l1, l2, pole, kU, kL) {
  const { d, n, m, t } = _; d.copy(target).sub(a); let D = d.length(); const mx = l1 + l2 - .004, mn = Math.abs(l1 - l2) + .09;
  if (D < 1e-4) { d.set(0, -1, 0); D = 1e-4; } d.divideScalar(D); D = Math.min(Math.max(D, mn), mx); t.copy(a).addScaledVector(d, D);
  n.crossVectors(d, pole); if (n.lengthSq() < 1e-5) n.set(1, 0, 0); n.normalize();
  const x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(l1 * l1 - x * x, 0));
  m.crossVectors(n, d).multiplyScalar(h).addScaledVector(d, x).add(a);
  B[i].position.copy(a); frameQ(_.p.copy(m).sub(a).normalize(), n, B[i].quaternion).multiply(BINDQ[kU]);
  B[j].position.copy(m); frameQ(_.p.copy(t).sub(m).normalize(), n, B[j].quaternion).multiply(BINDQ[kL]);
  return t;
}
// p: pose vector. aim: {limb, v, w} pulls one limb onto a real contact point.
const WPN = { p: V(), q: new THREE.Quaternion(), on: false }, HBI = {}, _wm = new THREE.Matrix4(); for (const s of [1, -1]) { const X = V(s * A45, -A45, 0), Z = V(0, 0, 1); HBI[s] = new THREE.Quaternion().setFromRotationMatrix(_wm.makeBasis(X, V().crossVectors(Z, X), Z)).invert(); }
// arm: {hand, two} when a weapon is out. The hand turns to hold it along (wx, wy, wz) and the other hand takes the grip.
// A shoulder-led arm. The elbow hangs from the chest, lifts as the hand crosses or rises, stays out of the ribs, and turns smoothly from frame to frame.
const _A = { n: V(), n0: V(), p: V(), l: V(), e: V(), q: new THREE.Quaternion(), iq: new THREE.Quaternion(), ax: V() };
const TOR = { x: .172, z: .122, y0: -.36, y1: .15 };
function clearBody(l, pad) { // l: a point in the chest's frame, pushed out if it is inside the ribs
  if (l.y > TOR.y1 + .1 || l.y < TOR.y0 - .1) return; const fade = Math.min(1, (TOR.y1 + .1 - l.y) / .1, (l.y - TOR.y0 + .1) / .1), X = TOR.x + pad, Z = TOR.z + pad, r = Math.hypot(l.x / X, (l.z - .01) / Z); if (r >= 1) return;
  const k = 1 + (1 / Math.max(r, .25) - 1) * fade; l.x *= k; l.z = .01 + (l.z - .01) * k; if (r < .25) l.z += (Z - l.z) * fade * (1 - r * 4) * .8;
}
function elbowPlane(s, a, T, qC, chest, e, l1, l2, st, dt) {
  const { n, n0, p, l, q, iq, ax } = _A; ax.copy(T).sub(a); const D = Math.min(Math.max(ax.length(), Math.abs(l1 - l2) + .09), l1 + l2 - .004); ax.normalize(); iq.copy(qC).invert(); l.copy(ax).applyQuaternion(iq);
  const up = Math.max(0, l.y), dn = Math.max(0, -l.y), cross = Math.max(0, -l.x * s);
  p.set(s * (.16 + e * .8 + cross * .12 + up * .55), -1 + Math.min(e, 1.1) * .82 + dn * .5, -.22 - dn * .75 + up * up * 1.1 - Math.max(0, l.x * s) * e * 1.3).applyQuaternion(qC);
  n.crossVectors(ax, p); if (n.lengthSq() < 1e-5) n.set(s, 0, 0); n.normalize();
  const x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(l1 * l1 - x * x, 0)), at = () => l.crossVectors(n, ax).multiplyScalar(h).addScaledVector(ax, x).add(a).sub(chest).applyQuaternion(iq);
  if (h > .04) { at(); let x0 = l.x * s; const bad = () => l.y < .12 && l.y > -.4 && l.z < .2 && (l.x / .2) ** 2 + ((l.z - .01) / .138) ** 2 < 1 || l.x * s < .08; if (bad()) { n0.copy(n); q.setFromAxisAngle(ax, .12); n.applyQuaternion(q); at(); const dir = l.x * s > x0 ? 1 : -1; n.copy(n0); q.setFromAxisAngle(ax, .14 * dir); at(); for (let k = 0; k < 9 && bad(); k++) { n.applyQuaternion(q); at(); } } }
  if (st) { if (st.n && dt < .1) { n0.copy(st.n).addScaledVector(ax, -st.n.dot(ax)); if (n0.lengthSq() > .02) { n0.normalize(); const an = n0.angleTo(n); if (an > .001) { const step = Math.min(an * (1 - Math.exp(-dt * 24)), dt * 15); l.crossVectors(n0, n); const sg = l.dot(ax) < 0 ? -1 : 1; n.copy(n0).applyQuaternion(q.setFromAxisAngle(ax, sg * step)); } } } (st.n ||= V()).copy(n); }
  return n;
}
// a limb that was steered onto a target does not drop it in one frame: what is left of the steering keeps its speed and fades away under the next move
function steer(sw, k, aim, T, dt) {
  const on = aim && aim.limb === k, w = on ? aim.w : 0; if (!sw) { if (on) T.lerp(aim.v, w); return; }
  const R = (sw.R ||= {})[k] ||= { a: V(), v: V(), r: V(), rv: V(), n: V(), w: 0 }; R.n.set(0, 0, 0); if (on) R.n.copy(aim.v).sub(T).multiplyScalar(w);
  if (dt >= .004) {
    if (w < R.w - .2) { R.r.add(R.a).sub(R.n); R.rv.add(R.v).clampLength(0, 7); R.v.set(0, 0, 0); } else R.v.copy(R.n).sub(R.a).divideScalar(dt).clampLength(0, 7);
    const W = 25, q = 1 / (1 + W * dt) ** 2; R.rv.addScaledVector(R.r, -W * W * dt).multiplyScalar(q); R.r.addScaledVector(R.rv, dt); if (R.r.length() > .7) R.r.setLength(.7); R.a.copy(R.n); R.w = w;
  }
  T.add(R.n).add(R.r);
}
/* ---- a real shoulder ----
   The arm is held as three things a shoulder and elbow really have: where the upper arm points, how far it is rolled in or out, and how bent the elbow is.
   Where it points is a spot on a map laid flat around "forward and a little out". Behind the back is off the edge of that map, so an arm can never wind right round: it has to come back through the front. */
const SHO = (() => {
  const c = V(.48, -.27, .84).normalize(), e1 = V(1, 0, 0).addScaledVector(c, -c.x).normalize(), e2 = V().crossVectors(c, e1); if (e2.y < 0) e2.negate();
  const edge = [[.85, 0, -.5], [.6, .65, -.42], [.1, .98, -.15], [-.45, .88, .15], [-.72, .4, .55], [-.76, -.1, .62], [-.62, -.72, .3], [-.3, -.94, -.15], [.08, -.8, -.6], [.5, -.55, -.66]].map(v => { const u = V(...v).normalize(), t = Math.acos(u.dot(c)); return [Math.atan2(u.dot(e2), u.dot(e1)), t]; }).sort((a, b) => a[0] - b[0]);
  const lim = al => { const n = edge.length; let j = edge.findIndex(e => e[0] > al); if (j < 0) j = 0; const b = edge[j], a = edge[(j + n - 1) % n]; let w = b[0] - a[0], u = al - a[0]; if (w < 0) w += 2 * Math.PI; if (u < 0) u += 2 * Math.PI; return a[1] + (b[1] - a[1]) * Math.min(1, u / w); };
  return { c, e1, e2, lim, DN: V(0, -1, 0), U: V(), F: V(), E: V(), W: V(), H: V(), p: V(), d: V(), o: V(), q: new THREE.Quaternion(), n: V(), iq: new THREE.Quaternion() };
})();
const soft = (x, m, k) => x <= m - k ? x : m - k * Math.exp(-(x - m + k) / k);
function shoulder(B, i, s, a, n, qC, l1, l2, st, dt, w, two, armed) {
  const { c, e1, e2, U, F, E, W, H, p, d, o, q, iq } = SHO, C = B[2].position, big = 1 + ((B.wide || 1) - 1) * .7; iq.copy(qC).invert(); const loc = (v, out) => { out.copy(v).sub(C).applyQuaternion(iq); out.x *= s; return out; };
  const A = loc(a, H).clone(); loc(B[i + 1].position, E); loc(B[i + 2].position, W); U.copy(E).sub(A).normalize(); F.copy(W).sub(E).normalize();
  // where it points, how bent, how rolled
  let th = Math.acos(Math.max(-1, Math.min(1, U.dot(c)))), al = Math.atan2(U.dot(e2), U.dot(e1)); let bd = Math.acos(Math.max(-1, Math.min(1, U.dot(F)))); q.setFromUnitVectors(SHO.DN, U).invert(); p.copy(F).applyQuaternion(q); let ro = Math.atan2(-p.x, p.z);
  if (ro < -2.4) ro += 2 * Math.PI; // rolled all the way out and all the way in are the same place: read it as in
  const th1 = soft(th, SHO.lim(al), .16), ro1 = ro > 0 ? soft(ro, 1.85, .3) : -soft(-ro, 1.35, .25); let x = th1 * Math.cos(al), y = th1 * Math.sin(al), r = U.y > .8 ? ro + (ro1 - ro) * Math.max(0, (.95 - U.y) / .15) : ro1;
  if (st) { // no faster than a trained arm really goes
    const S = st.s ||= { x, y, r, b: bd, bx: x, by: y, br: r, bb: bd, dt: 1 / 60, on: 0, wd: [0, 0, 0], h: V(), k: 1 }; if (dt >= .004) { S.bx = S.x; S.by = S.y; S.br = S.r; S.bb = S.b; S.dt = Math.min(dt, 1 / 24);
      let m = 0; for (let j = 0; j < 3; j++) m = Math.max(m, Math.abs(S.wd[j])); const k = Math.min(1, Math.max(.16, 1 - (m - 1.8) / 1.1)); S.k = armed ? 1 : k + (1 - k) * Math.min(1, w * 1.5); } // an arm that has already swung a third of a circle cuts the corner, it does not finish the loop
    if (S.on && dt < .1 && S.k < 1) { x = S.bx + (x - S.bx) * S.k; y = S.by + (y - S.by) * S.k; r = S.br + (r - S.br) * S.k; bd = S.bb + (bd - S.bb) * S.k; } S.b = bd;
    const sb = Math.min(1, Math.max(0, (Math.sin(bd) - .08) / .25)); r = S.br + (r - S.br) * sb; if (S.on && dt < .1) { const mx = (23 + 10 * w) * S.dt, dx = x - S.bx, dy = y - S.by, g = Math.hypot(dx, dy); if (g > mx) { x = S.bx + dx * mx / g; y = S.by + dy * mx / g; } const mr = (22 + 16 * w) * S.dt; r = S.br + Math.max(-mr, Math.min(mr, r - S.br)); } S.on = 1; S.x = x; S.y = y; S.r = r; }
  th = Math.hypot(x, y); const k = th > 1e-5 ? Math.sin(th) / th : 1; U.copy(c).multiplyScalar(Math.cos(th)).addScaledVector(e1, x * k).addScaledVector(e2, y * k).normalize();
  q.setFromUnitVectors(SHO.DN, U); F.set(-Math.sin(r) * Math.sin(bd), -Math.cos(bd), Math.cos(r) * Math.sin(bd)).applyQuaternion(q); E.copy(A).addScaledVector(U, l1); W.copy(E).addScaledVector(F, l2);
  // chest, belly, head and the other arm are solid
  const E0 = _s0.copy(E), W0 = _s1.copy(W), X = .172 * big, Z = .13 * big, hd = loc(d.set(0, .09, .015).applyQuaternion(B[4].quaternion).add(B[4].position), o).clone(), oth = two ? null : i === 5 ? [B[9], B[10]] : [B[6], B[7]], first = B.first === i, oa = oth && !first ? loc(oth[0].position, V()) : null, ob = oa ? loc(oth[1].position, V()) : null;
  const ribs = (v, pad, out) => { if (v.y > .16 || v.y < -.42) return 0; const f = Math.min(1, (.16 - v.y) / .06, (v.y + .42) / .06), xx = X + pad, zz = Z + pad, R = Math.hypot(v.x / xx, (v.z - .01) / zz); if (R >= 1) return 0; const x = Math.min(1, Math.abs(v.x) / xx), sd = v.x > 0 ? Math.min(1, Math.max(0, (x - .55) / .35)) : 0, fz = .01 + zz * Math.sqrt(1 - x * x) - v.z; out.set((xx * Math.sqrt(Math.max(0, 1 - ((v.z - .01) / zz) ** 2)) - v.x) * sd * f, 0, fz * (1 - sd) * f); return 1; }; // out to the side only from the side, otherwise always to the front
  for (let t = 0; t < 3; t++) {
    let hit = 0; p.lerpVectors(A, E, .9); if (ribs(p, .0, d)) { E.add(d).sub(A).setLength(l1).add(A); hit = 1; W.sub(E).setLength(l2).add(E); }
    let bx = 0, by = 0, bz = 0; for (const u of [.2, .45, .7, .95, 1.2]) {
      p.lerpVectors(E, W, u); const push = (g) => { const f = Math.min(1.6, 1 / Math.max(u, .45)); if (Math.abs(d.x) * f > Math.abs(bx)) bx = d.x * f; if (Math.abs(d.y) * f > Math.abs(by)) by = d.y * f; if (Math.abs(d.z) * f > Math.abs(bz)) bz = d.z * f; hit = 1; };
      if (ribs(p, .012, d)) push(); d.copy(p).sub(hd); let l = d.length(); if (l < .115) { d.z += .03; d.multiplyScalar((.115 - l) / Math.max(d.length(), .01)); push(); }
      if (oa) { o.copy(ob).sub(oa); const g = Math.min(1.15, Math.max(0, d.copy(p).sub(oa).dot(o) / o.lengthSq())); d.sub(o.multiplyScalar(g)); l = d.length(); if (l < .1 && l > 1e-4) { d.multiplyScalar((.1 - l) / l); push(); } } }
    if (!hit) break; W.x += bx; W.y += by; W.z += bz; W.sub(E).setLength(l2).add(E);
  }
  if (st) { const S = st.s, fresh = !S.e; S.e ||= V(); S.w ||= V(); S.e0 ||= V(); S.w0 ||= V(); if (dt >= .004) { S.e0.copy(S.e); S.w0.copy(S.w); } const u = fresh || dt >= .1 ? 1 : 1 - Math.exp(-S.dt * 42); S.e.copy(S.e0).lerp(E.sub(E0), u); S.w.copy(S.w0).lerp(W.sub(W0), u); E.copy(E0).add(S.e).sub(A).setLength(l1).add(A); W.copy(W0).add(S.w).sub(E).setLength(l2).add(E); }
  if (st && dt >= .004) { const S = st.s, h = d.copy(W).sub(A), g = S.h, f = Math.exp(-S.dt / .3), tw = (j, a0, a1, b0, b1) => { const P = Math.hypot(a0, a1), Q = Math.hypot(b0, b1); let v = 0; if (P > .15 && Q > .15) { v = Math.atan2(b1, b0) - Math.atan2(a1, a0); if (v > Math.PI) v -= 2 * Math.PI; else if (v < -Math.PI) v += 2 * Math.PI; } S.wd[j] = S.wd[j] * f + v; }; tw(0, g.y, g.z, h.y, h.z); tw(1, g.z, g.x, h.z, h.x); tw(2, g.x, g.y, h.x, h.y); g.copy(h); }
  const back = v => { v.x *= s; return v.applyQuaternion(qC).add(C); }; back(E); back(W); U.copy(E).sub(a).normalize(); F.copy(W).sub(E).normalize(); SHO.n.crossVectors(F, U); if (SHO.n.length() > .06) n.copy(SHO.n).normalize(); else n.addScaledVector(U, -n.dot(U)).normalize();
  const KU = s > 0 ? 'uaL' : 'uaR', KF = s > 0 ? 'faL' : 'faR'; frameQ(U, n, B[i].quaternion).multiply(BINDQ[KU]); B[i + 1].position.copy(E); frameQ(F, d.copy(n).addScaledVector(F, -n.dot(F)).normalize(), B[i + 1].quaternion).multiply(BINDQ[KF]); return W;
}
const _s0 = V(), _s1 = V(), _rq = new THREE.Quaternion(), _id = new THREE.Quaternion(); // a spine and a neck only turn so far
function within(par, q, mx) { _rq.copy(par).invert().multiply(q); if (_rq.w < 0) _rq.set(-_rq.x, -_rq.y, -_rq.z, -_rq.w); const an = 2 * Math.acos(Math.min(1, _rq.w)); if (an > mx - .12) { q.copy(_id).slerp(_rq, soft(an, mx, .12) / an); q.premultiply(par); } return q; }
function applyPose(B, p, aim, air, arm, sw, dt = 1 / 60) {
  const g = k => p[KI[k]], P = B[0].position.set(g('px'), g('py'), g('pz'));
  eul(g('pit'), g('yaw'), g('rol'), _.qP); eul(g('pit') + g('cpit'), g('yaw') + g('cyaw'), g('rol') + g('crol'), _.qC); eul(g('hpit'), g('hyaw'), g('hrol'), _.qH);
  { let ct = 0; if (aim && (aim.limb === 'l' || aim.limb === 'r')) { // the chest gives before the arm does: it stops turning when the striking arm would be dragged across it or left behind it
    const s = aim.limb === 'l' ? 1 : -1, l = _.d.copy(aim.v).sub(_.a.copy(OFF.chest).applyQuaternion(_.qP).add(OFF.spine).add(P)).sub(_.b.copy(OFF.sh[aim.limb === 'l' ? 'L' : 'R']).applyQuaternion(_.qC)).applyQuaternion(_.q.copy(_.qC).invert()), az = Math.atan2(l.x * s, l.z), near = Math.min(1, (l.x * l.x + l.z * l.z) / .04); ct = s * aim.w * near * (az < -.5 ? Math.max(az + .5, -.9) : az > .95 ? Math.min(az - .95, .9) : 0); }
    if (sw) { const c0 = sw.ct || 0; if (dt >= .004) { sw.c0 = c0; sw.cd = dt; } ct = sw.ct = (sw.c0 || 0) + (ct - (sw.c0 || 0)) * (1 - Math.exp(-(sw.cd || dt) * 26)); } if (Math.abs(ct) > .001) _.qC.premultiply(_.q.setFromAxisAngle(_.n.set(0, 1, 0), ct)); }
  within(_.qP, _.qC, .98); within(_.qC, _.qH, 1.2);
  _.qS.slerpQuaternions(_.qP, _.qC, .5); _.qN.slerpQuaternions(_.qC, _.qH, .5);
  B[0].quaternion.copy(_.qP);
  B[1].position.copy(OFF.spine).applyQuaternion(_.qP).add(P); B[1].quaternion.copy(_.qS);
  B[2].position.copy(OFF.chest).applyQuaternion(_.qS).add(B[1].position); B[2].quaternion.copy(_.qC);
  B[3].position.copy(OFF.neck).applyQuaternion(_.qC).add(B[2].position); B[3].quaternion.copy(_.qN);
  B[4].position.copy(OFF.head).applyQuaternion(_.qN).add(B[3].position); B[4].quaternion.copy(_.qH);
  const LA = [1, 'L', 'l', 5], RA = [-1, 'R', 'r', 8]; WPN.on = false; let gripT = null, first = arm && arm.hand === 'l' ? 5 : 8;
  for (const [s, c, k, i] of arm && arm.hand === 'l' ? [LA, RA] : [RA, LA]) {
    const a = _.a.copy((B.sh || OFF.sh)[c]).applyQuaternion(_.qC).add(B[2].position), T = _.b.set(g(k + 'x'), g(k + 'y'), g(k + 'z')).add(B[2].position);
    steer(sw, k, aim, T, dt);
    if (gripT) T.lerp(gripT, arm.tw);
    T.y = Math.max(T.y, .05);
    const l1 = LEN['ua' + c], l2 = LEN['fa' + c], L = l1 + l2; _A.iq.copy(_.qC).invert();
    { const l = _.c.copy(T).sub(B[2].position).applyQuaternion(_A.iq); clearBody(l, .055 + ((B.wide || 1) - 1) * .16); const S = sw && (sw[i] ||= {}); if (S) { (S.c ||= new Carry()).run(l, dt, aim && aim.limb === k ? 700 : 480); clearBody(l, -.03 + ((B.wide || 1) - 1) * .16); } T.copy(l.applyQuaternion(_.qC)).add(B[2].position); }
    const r = _.c.copy(T).sub(a), D0 = r.length(), ex = Math.min(Math.max((D0 - .4) / .18, 0), 1); r.normalize(); // the shoulder blade goes with the arm
    const up = Math.min(1, Math.max(0, _A.l.copy(r).applyQuaternion(_A.iq).y + .15)); a.addScaledVector(r, ex * ex * (3 - 2 * ex) * .06); a.addScaledVector(_A.e.set(-s * .25, 1, 0).applyQuaternion(_.qC), up * .034);
    { const D = _.c.copy(T).sub(a).length(), S = .035; if (D > L - S) T.copy(a).addScaledVector(_.c.divideScalar(D), L - S * Math.exp(-(D - L + S) / S) - .003); } // arms ease into full stretch, they never lock
    const e = g(k + 'e') + (aim && aim.limb === k && aim.over ? aim.over * aim.w : 0), st = sw && (sw[i] ||= {}), nn = elbowPlane(s, a, T, _.qC, B[2].position, e, l1, l2, st, dt), pole = _.c.crossVectors(nn, _A.p.copy(T).sub(a).normalize());
    let W = bend(B, i, i + 1, a, T, l1, l2, pole, 'ua' + c, 'fa' + c); B[i + 2].position.copy(W); if (!B.free) { B.first = first; W = shoulder(B, i, s, a, _.n, _.qC, l1, l2, st, dt, aim && aim.limb === k ? aim.w : 0, arm && arm.two && arm.tw > 0, arm && (arm.hand === k || arm.two && arm.tw > 0)); } first = 0;
    const ax = _.p.copy(W).sub(B[i + 1].position).normalize(), tw = g(k + 't') * -s;
    B[i + 2].position.copy(W); B[i + 2].quaternion.copy(_.q.setFromAxisAngle(ax, tw)).multiply(B[i + 1].quaternion);
    B[i + 1].quaternion.premultiply(_.q.setFromAxisAngle(ax, tw * .45));
    if (st) { const h = st.h ||= ax.clone(); if (dt < .1) h.lerp(ax, 1 - Math.exp(-dt * 34)).normalize(); else h.copy(ax); const an = h.angleTo(ax), fr = (aim && aim.limb === k ? 1 - aim.w : 1); if (an > .01 && fr > 0) B[i + 2].quaternion.premultiply(_.q.setFromAxisAngle(_A.e.crossVectors(ax, h).normalize(), Math.min(an * .7, .5) * fr)); } // wrists trail the forearm
    if (arm && arm.hand === k && g('ww') > .02) {
      const d = V(g('wx'), g('wy'), g('wz')).normalize(), h = V().copy(ax); if (Math.abs(h.dot(d)) > .94) h.set(0, -.9, .3); aimQ(d, h, WPN.q); const hq = WPN.q.clone().multiply(HBI[s]), cur = B[i + 2].quaternion, an = cur.angleTo(hq), ww = Math.min(1, g('ww')), k0 = B[i + 1].quaternion.angleTo(hq); cur.slerp(hq, ww); const lim = B[i + 1].quaternion.angleTo(cur); if (lim > 1.25) cur.copy(_.q.slerpQuaternions(B[i + 1].quaternion, cur, 1.25 / lim));
      WPN.p.set(s * A45 * .048, -A45 * .092, 0).applyQuaternion(cur).add(B[i + 2].position); WPN.w = ww; WPN.on = true;
      if (arm.two && arm.tw > 0) gripT = WPN.p.clone().addScaledVector(d, arm.two).add(V(0, .015, -.05));
    }
  }
  const fw = _.m.set(0, 0, 1).applyQuaternion(_.qP).clone();
  const LL = [1, 'L', 'a', 11], RL = [-1, 'R', 'b', 14], up1 = g('ay') > g('by') ? LL : RL;
  for (const [s, c, k, i] of up1 === LL ? [RL, LL] : [LL, RL]) {
    const a = _.a.copy(OFF.hip[c]).applyQuaternion(_.qP).add(P), T = _.b.set(g(k + 'x'), g(k + 'y'), g(k + 'z'));
    steer(sw, k, aim, T, dt);
    const w = g(k + 'w'), lift = air ? 1 : Math.min(Math.max((T.y - .2) / .25, 0), 1);
    const pole = _.c.set(Math.sin(w) * .8 + s * .12, .12, Math.cos(w) * .8 + .2).lerp(fw, lift); if (g('pit') < -1) pole.set(s * .15, 1, .2);
    const T0 = _s0.copy(T); let F = bend(B, i, i + 1, a, T, LEN['th' + c], LEN['sh' + c], pole, 'th' + c, 'sh' + c);
    B[i + 2].position.copy(F);
    if (!B.free) { // the raised leg goes round the standing one, easing out of its way and back
      const L = (B.legs ||= {})[k] ||= { v: V(), v0: V(), w: V(), d: V(), p: V() }, o = i === 11 ? 14 : 11, one = !sw || dt >= .1, pl = L.pl ||= V(); pl.copy(pole); if (dt >= .004) { L.v0.copy(L.v); L.dt = Math.min(dt, 1 / 30); } L.w.set(0, 0, 0);
      if (k === up1[2]) for (let t = 0; t < 3; t++) { let mx = 0; L.d.set(0, 0, 0); for (const [j, u0] of [[i, .45], [i, .75], [i + 1, 0], [i + 1, .35], [i + 1, .7], [i + 1, 1]]) { L.p.lerpVectors(B[j].position, B[j + 1].position, u0); for (const h of [o, o + 1]) { _.d.copy(B[h + 1].position).sub(B[h].position); const u = Math.min(1, Math.max(h === o ? .35 : 0, _.m.copy(L.p).sub(B[h].position).dot(_.d) / _.d.lengthSq())); _.m.sub(_.d.multiplyScalar(u)); const l = _.m.length(), R = j === i ? .115 : .1; if (l < R && R - l > mx) { mx = R - l; L.d.copy(_.m).addScaledVector(_.t.set(s, 0, 0).applyQuaternion(_.qP), .05).setLength(mx * 1.25); } } }
        if (!mx) break; L.w.add(L.d).clampLength(0, .17); bend(B, i, i + 1, a, _.b.copy(T0).add(L.w), LEN['th' + c], LEN['sh' + c], pole.copy(pl).addScaledVector(L.w, 3), 'th' + c, 'sh' + c); B[i + 2].position.copy(_.t); }
      if (one) L.v.copy(L.w); else { const h = L.dt || 1 / 60; _.d.copy(L.w).sub(L.v0).multiplyScalar(1 - Math.exp(-h * 26)).clampLength(0, 1.9 * h); L.v.copy(L.v0).add(_.d); }
      if (L.w.lengthSq() > 1e-7 || L.v.lengthSq() > 1e-7) { F = bend(B, i, i + 1, a, _.b.copy(T0).add(L.v), LEN['th' + c], LEN['sh' + c], pole.copy(pl).addScaledVector(L.v, 3), 'th' + c, 'sh' + c); B[i + 2].position.copy(F); } }
    _.q.setFromAxisAngle(_.n.set(0, 1, 0), w).multiply(_.q2.setFromAxisAngle(_.n.set(1, 0, 0), g(k + 'p')));
    _.q2.setFromAxisAngle(_.n.set(1, 0, 0), .55); B[i + 2].quaternion.copy(B[i + 1].quaternion).multiply(_.q2);
    const l2 = g('pit') < -1 || g('pit') > 1 ? .8 : lift; B[i + 2].quaternion.slerp(_.q, 1 - l2);
  }
}
function sampleKeys(keys, t, start, end, out) {
  let pt = 0, pp = start;
  for (const [kt, kp, sh] of keys) {
    const q = kp || end;
    if (t <= kt) { let u = kt > pt ? (t - pt) / (kt - pt) : 1; u = sh > 1.5 ? Math.pow(u, sh * .75) : u * u * (3 - 2 * u); for (let i = 0; i < out.length; i++) out[i] = pp[i] + (q[i] - pp[i]) * u; return out; }
    pt = kt; pp = q;
  }
  for (let i = 0; i < out.length; i++) out[i] = end[i]; return out;
}
