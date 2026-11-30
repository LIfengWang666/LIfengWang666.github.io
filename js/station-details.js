import * as THREE from '../vendor/three.module.js';

const tau = 2 * Math.PI;
const enamel = '#295463';
const mint = '#aed5c8';
const brass = '#bf9363';
const cream = '#f1dfb7';

// A single coloured mesh per station keeps the fittings out of the draw-call
// budget. Geometry is baked once, including normals for the curved metalwork.
function stationMesh(scene, name) {
  const positions = [], normals = [], colours = [];
  const transform = new THREE.Object3D();
  const normalMatrix = new THREE.Matrix3();
  const vector = new THREE.Vector3();
  const pigment = new THREE.Color();
  const cube = new THREE.BoxGeometry();

  function place(geometry, colour, position, rotation = [0,0,0], scale = [1,1,1]) {
    pigment.set(colour);
    transform.position.set(...position);
    transform.rotation.set(...rotation);
    transform.scale.set(...scale);
    transform.updateMatrix();
    normalMatrix.getNormalMatrix(transform.matrix);
    const vertices = geometry.attributes.position, shades = geometry.attributes.normal;
    const count = geometry.index ? geometry.index.count : vertices.count;
    for (let i=0; i<count; i++) {
      const j = geometry.index ? geometry.index.getX(i) : i;
      vector.fromBufferAttribute(vertices,j).applyMatrix4(transform.matrix);
      positions.push(vector.x,vector.y,vector.z);
      vector.fromBufferAttribute(shades,j).applyNormalMatrix(normalMatrix);
      normals.push(vector.x,vector.y,vector.z);
      colours.push(pigment.r,pigment.g,pigment.b);
    }
    if (geometry !== cube) geometry.dispose();
  }

  function box(x,y,z,w,h,d,colour,rotation) {
    place(cube,colour,[x,y,z],rotation,[w,h,d]);
  }

  function segment(a,b,width,depth,colour) {
    const dx=b[0]-a[0], dy=b[1]-a[1];
    box((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,
      Math.hypot(dx,dy),width,depth,colour,[0,0,Math.atan2(dy,dx)]);
  }

  function finish() {
    cube.dispose();
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
    geometry.computeBoundingSphere();
    const material = new THREE.MeshStandardMaterial({vertexColors:true,roughness:.68,metalness:.09});
    const mesh = new THREE.Mesh(geometry,material);
    mesh.name=name;
    mesh.castShadow=true;
    mesh.receiveShadow=true;
    scene.add(mesh);
  }
  return {place, box, segment, finish};
}

function ferryShelter(scene, rod) {
  const m = stationMesh(scene,'Ferry terminal fittings');
  const centre = 15.06, half = 2.40, front = -3.99, back = -6.30, spring = 2.89;
  const rise = x => spring + .78 * (1 - ((x-centre)/half)**2);
  const intervals=16;
  for (let i=0; i<intervals; i++) {
    const x0=centre-half+2*half*i/intervals, x1=centre-half+2*half*(i+1)/intervals;
    const mid=(x0+x1)/2, roof=(rise(x0)+rise(x1))/2, angle=Math.atan2(rise(x1)-rise(x0),x1-x0);
    m.box(mid,roof,(front+back)/2,Math.hypot(x1-x0,rise(x1)-rise(x0))+.005,.068,front-back,
      i%4===0?'#779d9d':'#71999b',[0,0,angle]);
    for (const z of [front, back]) {
      m.segment([x0,rise(x0),z],[x1,rise(x1),z],.080,.084,cream);
    }
  }
  // The fanlight sits behind the curved edge. Every boundary meets the same
  // parabolic profile, so the gable follows the roof even at oblique angles.
  const fanlight = new THREE.Shape();
  fanlight.moveTo(-half,0);
  fanlight.quadraticCurveTo(0,1.56,half,0);
  fanlight.lineTo(-half,0);
  m.place(new THREE.ShapeGeometry(fanlight,24),'#60878b',[centre,spring,front-.023]);
  for (const ratio of [-.80,-.52,0,.52,.80]) {
    const x=centre+half*ratio;
    m.segment([centre,spring+.035,front+.003],[x,rise(x)-.052,front+.003],.035,.035,mint);
  }
  m.box(centre,spring,front+.012,2*half+.05,.073,.10,cream);
  // Recessed channels and bench backs remain visible below the station sign.
  for (const x of [14.1,16.12]) {
    for (const y of [.99,1.15]) m.box(x,y,-5.63,1.32,.125,.070,'#b28455');
    for (const offset of [-.44,.44]) m.box(x+offset,.94,-5.67,.045,.55,.055,enamel);
  }
  for (const x of [13.13,17.0]) {
    m.box(x,.61,-4.4,.185,.31,.185,mint);
    m.box(x,1.88,-4.4,.188,.09,.188,cream);
  }

  // Suspended enamel clock. Its face and hands are in the street-facing plane.
  const clock=[13.57,1.73,-4.29];
  m.box(clock[0],2.015,clock[2]-.045,.037,.28,.045,enamel);
  m.place(new THREE.CylinderGeometry(.256,.256,.060,28),enamel,clock,[Math.PI/2,0,0]);
  m.place(new THREE.CircleGeometry(.217,28),cream,[clock[0],clock[1],clock[2]+.035]);
  for (let i=0; i<12; i++) {
    const a=tau*i/12, length=i%3===0?.045:.021;
    m.box(clock[0]+Math.sin(a)*.176,clock[1]+Math.cos(a)*.176,clock[2]+.039,.014,length,.006,enamel,[0,0,-a]);
  }
  m.segment([clock[0]-.094,clock[1]+.077,clock[2]+.047],[clock[0],clock[1],clock[2]+.047],.022,.009,enamel);
  m.segment([clock[0],clock[1],clock[2]+.052],[clock[0]+.126,clock[1]+.054,clock[2]+.052],.016,.009,enamel);

  const ring=[17.01,1.21,-4.245];
  m.place(new THREE.TorusGeometry(.236,.068,9,36),'#d36d45',ring);
  for (let i=0; i<4; i++) {
    m.place(new THREE.TorusGeometry(.236,.070,9,7,.43),cream,ring,[0,0,.52+i*Math.PI/2]);
  }
  for (const [x,z,s] of [[11.15,-5.43,.67],[11.88,-5.50,.72],[11.60,-4.78,.56]]) {
    m.segment([x-s*.28,.25+s*.13,z+s*.52],[x+s*.28,.25+s*.85,z+s*.52],.055,.026,'#bd9a70');
  }
  const rope='#a8875e';
  for (const [x,r] of [[14.69,.197],[16.96,.162]]) {
    for (let i=0; i<3; i++) {
      m.place(new THREE.TorusGeometry(r-.038*i,.019,6,24),rope,[x,.22,2.00],[Math.PI/2,0,.12],[1.15,1,1]);
    }
  }
  // Short, sagging dock line on the outer landing; leave the gangway open.
  rod([14.45,.77,2.21],[14.92,.54,2.23],.042,rope);
  rod([14.92,.54,2.23],[15.54,.42,2.20],.042,rope);
  rod([15.54,.42,2.20],[16.20,.41,2.20],.042,rope);
  rod([16.20,.41,2.20],[16.89,.54,2.22],.042,rope);
  rod([16.89,.54,2.22],[17.42,.77,2.21],.042,rope);
  m.finish();
}

function tradingPavilion(scene) {
  const m=stationMesh(scene,'Trading studio facade fittings');
  // The road approaches the blank west elevation first. Recessed sea-green
  // glazing and projecting bronze fins articulate its four structural bays.
  for (let i=0; i<4; i++) {
    const z=-9.62-i*.86;
    m.box(27.387,1.69,z,.055,1.96,.76,i%2?'#567d7e':'#628885');
    m.box(27.339,1.04,z,.055,.060,.74,'#9ba895');
    m.box(27.286,1.71,z-.42,.24,2.31,.062,brass,[0,-.23,0]);
  }
  for (const y of [.59,2.83]) m.box(27.294,y,-10.94,.19,.082,3.66,'#ccb993');

  // The high western panel is a fixed relief of a price series crossing a
  // smoother value estimate. It carries no quotes, dates or trading signals.
  m.box(30.196,4.30,-11.48,.045,1.59,2.69,'#406064');
  for (const y of [3.49,5.11]) m.box(30.156,y,-11.48,.086,.052,2.81,brass);
  for (const z of [-12.855,-10.105]) m.box(30.156,4.30,z,.086,1.65,.052,brass);
  const values=[.33,.31,.49,.41,.65,.48,.43,.55,.56,.75,.68,.79];
  const trace=(z0,y0,z1,y1,width,colour) => {
    const dz=z1-z0, dy=y1-y0;
    m.box(30.139,(y0+y1)/2,(z0+z1)/2,.043,width,Math.hypot(dz,dy)+.015,colour,[-Math.atan2(dy,dz),0,0]);
  };
  for (let i=0; i<values.length-1; i++) {
    const z=-12.63+i*.21;
    trace(z,3.54+values[i]*1.48,z+.21,3.54+values[i+1]*1.48,.039,'#e1c68e');
    const level=t=>3.91+.51*t+.08*Math.sin(t*Math.PI);
    trace(z,level(i/11),z+.21,level((i+1)/11),.027,'#85b9af');
  }
  // Recessed graph-paper rules sit behind the physical candlesticks.
  for (const y of [3.81,4.18,4.55,4.92]) m.box(32.71,y,-9.655,4.31,.015,.007,'#486168');
  for (const x of [31.23,32.00,32.76,33.52,34.29]) m.box(x,4.41,-9.654,.014,1.31,.006,'#40595e');
  for (const y of [3.59,5.17]) m.box(32.73,y,-9.676,4.77,.075,.12,brass);
  for (const x of [30.38,35.08]) m.box(x,4.38,-9.676,.074,1.61,.12,brass);
  // A fine balcony rail wraps the small west roof terrace and stops short of
  // the existing upper screen, preserving its outline in the driving view.
  for (const z of [-12.88,-11.95,-11.02,-10.09,-9.44]) {
    m.box(27.58,3.65,z,.040,.63,.048,'#7e715c');
  }
  for (const x of [27.58,28.39,29.20,30.02]) m.box(x,3.65,-9.44,.045,.63,.045,'#7e715c');
  for (const y of [3.60,3.98]) {
    m.box(27.58,y,-11.16,.072,y>3.9?.055:.030,3.49,brass);
    m.box(28.80,y,-9.44,2.51,y>3.9?.055:.030,.066,brass);
  }
  // A reading table and an open folio give the viewing terrace a human scale.
  for (const x of [28.26,29.25]) {
    m.box(x,3.71,-11.10,.40,.065,.39,'#936e4d');
    for (const side of [-1,1]) {
      m.box(x+side*.16,3.55,-10.96,.034,.28,.041,enamel);
      m.box(x+side*.16,3.76,-11.28,.034,.69,.042,enamel,[-.12,0,0]);
    }
    for (const y of [3.90,4.03]) {
      m.box(x,y,-11.30-(y-3.90)*.12,.40,.093,.048,'#a3805a',[-.12,0,0]);
    }
  }
  m.box(28.75,3.84,-10.73,1.45,.075,.58,'#927552');
  for (const dx of [-.55,.55]) m.box(28.75+dx,3.60,-10.73,.095,.42,.34,enamel);
  m.box(28.64,3.904,-10.70,.21,.025,.29,cream,[0,-.20,.09]);
  m.box(28.84,3.904,-10.66,.21,.025,.29,'#f8efd5',[0,-.20,-.09]);
  // Dark sill and head rails bind the rooftop bronze vanes into a louvred
  // lantern. From the road, the air gap underneath each vane is still visible.
  for (const z of [-10.71,-12.69]) {
    m.box(33.56,5.95,z,2.79,.075,.072,'#5b6860');
    m.box(33.56,6.37,z,2.79,.056,.071,'#b3936f');
  }
  for (const x of [28.74,31.22]) {
    m.box(x,2.35,-8.83,.045,.44,.049,'#8d795d',[-.73,0,0]);
    m.box(x,2.46,-8.68,.06,.075,.51,'#caa77e');
  }
  for (const x of [29.56,30.24]) m.box(x,.69,-8.854,.42,.061,.051,'#ba9766');
  m.finish();
}

export function addStationDetails(scene,{rod}) {
  ferryShelter(scene,rod);
  tradingPavilion(scene);
}
