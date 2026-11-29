import { Euler, Quaternion, Vector3 } from '../vendor/three.module.js';

// Place locally modelled parts into the scene's shared geometry/material batches.
function partsAt(item, spot, base, scale, yaw) {
  const facing = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw);
  const rotation = new Quaternion();
  const euler = new Euler();
  const c = Math.cos(yaw), s = Math.sin(yaw);

  function part(kind, color, x, y, z, width, height, depth, rx = 0, ry = 0, rz = 0) {
    rotation.setFromEuler(euler.set(rx, ry, rz)).premultiply(facing);
    item(kind, color,
      [spot.x + scale * (x * c + z * s), base + y * scale, spot.z + scale * (z * c - x * s)],
      [width * scale, height * scale, depth * scale], [0, 0, 0], null, rotation);
  }
  return { oval: part.bind(null, 'crown'), point: part.bind(null, 'cone') };
}

function bulbasaur({ oval, point }) {
  const skin = '#4ca99c', patch = '#286e68', eye = '#a73d4b', claw = '#f1e6c8';
  // Broad, low stance. The rear bulb and the forward snout separate in silhouette.
  oval(skin, 0, .48, -.12, 1.04, .77, 1.32);
  for (const side of [-1, 1]) {
    for (const z of [-.46, .30]) {
      oval(skin, side * .36, .27, z, .39, .51, .42);
      for (const toe of [-.09, .07]) {
        oval(claw, side * .36 + toe, .11, z + .145, .094, .095, .15);
      }
    }
    oval(patch, side * .484, .52, -.20, .076, .16, .30, -.28);
  }
  oval(skin, 0, .78, .44, 1.16, .80, .88);
  oval(skin, 0, .64, .75, .92, .43, .48);
  for (const side of [-1, 1]) {
    point(skin, side * .40, 1.10, .32, .39, .44, .33, -.13, 0, -side * .23);
    oval(patch, side * .22, 1.119, .59, .20, .072, .17, .20);
    oval(claw, side * .365, .847, .744, .278, .26, .12, -.03, side * .40, -side * .13);
    oval(eye, side * .365, .842, .787, .159, .209, .076, 0, side * .40);
    oval('#fff8eb', side * .354, .880, .817, .048, .060, .033);
    oval(patch, side * .17, .740, .963, .052, .046, .043);
    point(claw, side * .31, .543, .898, .097, .13, .092, Math.PI, 0, 0);
  }
  for (const side of [-1, 1]) {
    oval('#529455', side * .15, .985, -.48, .68, .71, .81, -.14, 0, -side * .14);
    point('#50884c', side * .12, 1.312, -.49, .51, .54, .50, -.12, 0, side * .22);
  }
  point('#73a85d', 0, 1.38, -.56, .45, .65, .46, -.34);
}

function psyduck({ oval, point }) {
  const gold = '#edbd39', bill = '#e8d4a0', pupil = '#30343a';
  // The belly meets the waterline; three crest feathers and the broad bill stay visible.
  oval(gold, 0, .27, 0, 1.01, 1.04, .91);
  oval(gold, 0, .39, -.49, .41, .34, .55, -.45);
  oval(gold, 0, 1.00, .08, 1.18, 1.00, 1.02);
  oval(bill, 0, .775, .52, .78, .23, .69, -.04);
  oval('#c5b17e', 0, .72, .56, .66, .12, .55);
  for (const side of [-1, 1]) {
    oval('#fff9e6', side * .317, 1.085, .476, .278, .292, .148, 0, side * .39);
    oval(pupil, side * .313, 1.077, .543, .082, .098, .052);
    oval('#ac9569', side * .137, .866, .653, .043, .026, .045);
    oval(gold, side * .492, .727, .004, .326, .602, .313, -.02, 0, -side * .44);
    oval(gold, side * .559, .977, .067, .275, .302, .292);
    for (const finger of [-.075, .03]) {
      oval('#f5c947', side * .552, 1.072, .052 + finger, .126, .206, .115, 0, 0, side * .28);
    }
  }
  for (const [x, z, tilt] of [[-.14, -.02, .49], [0, -.055, .03], [.135, -.08, -.36]]) {
    point(pupil, x, 1.57, z, .115, .38, .122, -.50, 0, tilt);
  }
}

function eevee({ oval, point }) {
  const fur = '#a46942', chocolate = '#563a31', cream = '#f0d6a2', eye = '#312e32';
  oval(fur, .04, .502, -.09, .77, .89, .94);
  // A bushy, cream-tipped tail rises behind the seated haunch.
  oval(fur, .29, .53, -.52, .54, .52, .74, .44, -.34);
  oval(fur, .46, .76, -.69, .55, .75, .59, -.21, 0, -.53);
  point(cream, .62, 1.025, -.76, .42, .52, .48, -.23, 0, -.55);
  for (const side of [-1, 1]) {
    oval(fur, side * .31, .307, -.20, .36, .48, .55);
    oval(fur, side * .224, .290, .29, .224, .48, .27);
    oval(fur, side * .225, .127, .35, .25, .17, .35);
  }
  // Overlapping tufts form the pale ruff around the neck.
  oval(cream, 0, .826, .155, .94, .43, .77);
  for (const [x, y, z, tilt] of [[-.30,.735,.35,-.46], [0,.686,.445,.06], [.31,.74,.33,.43]]) {
    point(cream, x, y, z, .32, .37, .33, Math.PI, 0, tilt);
  }
  oval(fur, 0, 1.14, .20, 1.02, .80, .81);
  oval(fur, 0, 1.015, .498, .57, .37, .46);
  for (const side of [-1, 1]) {
    const tilt = -side * .42;
    oval(fur, side * .348, 1.57, .12, .325, .70, .245, -.09, 0, tilt);
    point(fur, side * .486, 1.863, .094, .247, .38, .200, -.09, 0, tilt);
    oval(chocolate, side * .392, 1.665, .209, .172, .50, .095, -.09, 0, tilt);
    oval(eye, side * .249, 1.17, .545, .167, .219, .094, 0, side * .32);
    oval('#fff5db', side * .236, 1.208, .581, .052, .061, .036);
  }
  oval(eye, 0, 1.075, .704, .116, .078, .080);
}

export function addCoastalVisitors(item) {
  bulbasaur(partsAt(item, { x: -2.3, z: -2.8 }, .084, 1.39, 1.07));
  psyduck(partsAt(item, { x: 12.0, z: 5.6 }, -.92, 1.42, .62));
  eevee(partsAt(item, { x: 31.0, z: -1.5 }, .08, 1.24, -.54));
}
