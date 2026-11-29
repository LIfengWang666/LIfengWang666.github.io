import * as THREE from '../vendor/three.module.js';
import { addCoastalVisitors } from './wildlife-models.js?v=coast-6';
import { addCoastalEnvironment, surfaceGrain } from './coastal-environment.js';
import { createSurveyRover } from './survey-rover.js';

export const ROAD = [[-18, 1], [-5, 1], [2, 4], [7, 4], [12, -2], [18, -2], [23, -4.8], [27, -6], [34, -6]];
export const ROAD_HALF_WIDTH = 2.5;
export const SPAWN = { x: -13, z: 1, heading: 0 };
export const LAB = { x: -13, z: 1 };
export const DOCK = { x: 14, z: -2 };
export const INVEST = { x: 31, z: -6 };

const TAU = Math.PI * 2;
const ink = '#243b45';
const blue = '#265996';
const ivory = '#fff5d6';
const orange = '#ec6531';
const metal = '#80949b';
const boardUrl = new URL('../assets/research-whiteboard.webp', import.meta.url);
const land = [[-21,-7.6],[-18,-10],[-9,-9.9],[-5.7,-8.7],[-1.5,-9.2],[4.8,-9.8],[8.5,-8.3],[10.1,-6.1],[10.4,-2.4],[10.1,0.8],[11.6,3.8],[10.4,6.4],[7,8.1],[3,7.6],[-.9,8.5],[-5.8,7],[-9.7,7.6],[-13.6,6.4],[-17.7,6.1],[-20.5,4.0],[-21.6,-1.2]];
const studioIsland = [[23.4,-10.5],[25.3,-13.7],[29.2,-15.4],[33.3,-15.2],[36.8,-13.7],[38,-10.4],[37.4,-5.1],[36.9,-2.7],[34.2,-.7],[30.1,.3],[26.1,-.8],[23.9,-2.6],[23,-4.9],[22.8,-7.8]];
const sea = [[-23,-8],[-19,-12],[-8,-12.2],[4,-13.1],[11,-12.9],[17,-14.3],[23.5,-16.4],[30,-18],[36.2,-17.6],[40.3,-14.4],[41.6,-9.8],[41.4,-4.2],[39.2,.9],[34.4,3.2],[27.1,4.4],[21,6.4],[16.4,9.1],[8.2,11.3],[1.4,11.2],[-6.7,10.5],[-16,9.7],[-22,6.7],[-24.2,1]];

export function createWorld(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0xc6ded7, 1);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xc5dcd7, .011);
  const mapCamera = new THREE.OrthographicCamera(-25, 25, 12, -12, .1, 355);
  const driveCamera = new THREE.PerspectiveCamera(48, 1, .18, 345);
  scene.add(new THREE.HemisphereLight(0xe6f2ff, 0x95b1be, 1.25));
  const sun = new THREE.DirectionalLight(0xffeccd, 2.65);
  sun.position.set(-13,29,16);
  sun.target.position.set(6,0,-2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera, { left:-41, right:41, top:32, bottom:-32, near:1, far:94 });
  sun.shadow.normalBias = .045;
  sun.shadow.bias = -.00025;
  scene.add(sun,sun.target);

  const materials = new Map();
  const batches = new Map();
  const geo = {
    box: new THREE.BoxGeometry(1,1,1),
    round: new THREE.CylinderGeometry(.5,.5,1,16),
    hex: new THREE.CylinderGeometry(.5,.5,1,6),
    cone: new THREE.ConeGeometry(.5,1,8),
    rock: new THREE.IcosahedronGeometry(.5,0),
    crown: new THREE.IcosahedronGeometry(.5,1)
  };
  const stamp = new THREE.Object3D();
  const up = new THREE.Vector3(0,1,0);
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  function mat(color) {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, roughness:.88, flatShading:true }));
    return materials.get(color);
  }
  function item(kind, color, pos, size, rot=[0,0,0], parent=null, quaternion=null) {
    stamp.position.set(...pos);
    stamp.scale.set(...size);
    stamp.rotation.set(...rot);
    if (quaternion) stamp.quaternion.copy(quaternion);
    stamp.updateMatrix();
    if (parent) {
      const mesh = new THREE.Mesh(geo[kind],mat(color));
      mesh.position.copy(stamp.position);
      mesh.quaternion.copy(stamp.quaternion);
      mesh.scale.copy(stamp.scale);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    }
    const key = kind + color;
    if (!batches.has(key)) batches.set(key,{ geometry:geo[kind], material:mat(color), matrices:[] });
    batches.get(key).matrices.push(stamp.matrix.clone());
  }
  function box(x,y,z,w,h,d,color,rot=[0,0,0],group=null) {
    return item('box',color,[x,y,z],[w,h,d],rot,group);
  }
  function post(x,y,z,r,h,color,kind='round',group=null) {
    return item(kind,color,[x,y,z],[2*r,h,2*r],[0,0,0],group);
  }
  function rod(a,b,width,color,group=null) {
    const start=V(...a), end=V(...b), delta=end.clone().sub(start);
    const rotation = new THREE.Quaternion().setFromUnitVectors(up,delta.clone().normalize());
    return item('hex',color,start.lerp(end,.5).toArray(),[width,delta.length(),width],[0,0,0],group,rotation);
  }
  function flush() {
    for (const batch of batches.values()) {
      const mesh=new THREE.InstancedMesh(batch.geometry,batch.material,batch.matrices.length);
      batch.matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));
      mesh.castShadow=true; mesh.receiveShadow=true;
      scene.add(mesh);
    }
    batches.clear();
  }
  function slab(points,top,bottom,topColor,sideColor,parent=scene) {
    const shape = new THREE.Shape();
    points.forEach(([x,z],i) => i ? shape.lineTo(x,-z) : shape.moveTo(x,-z));
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape,{ depth:top-bottom, bevelEnabled:false });
    g.rotateX(-Math.PI/2);
    const mesh = new THREE.Mesh(g,[mat(topColor),mat(sideColor)]);
    mesh.position.y=bottom; mesh.receiveShadow=true; mesh.castShadow=true;
    parent.add(mesh);
    return mesh;
  }
  function expand(points,k) {
    return points.map(([x,z])=>[(x+5)*k-5, z*k]);
  }
  function objectTexture(texture,x,y,z,w,h,yaw=0,pitch=0) {
    texture.colorSpace=THREE.SRGBColorSpace;
    const geometry=new THREE.PlaneGeometry(w,h);
    const material=new THREE.MeshBasicMaterial({ map:texture, transparent:true, side:THREE.DoubleSide, toneMapped:false, depthWrite:false });
    const mesh=new THREE.Mesh(geometry,material);
    mesh.position.set(x,y,z); mesh.rotation.set(pitch,yaw,0,'YXZ');
    mesh.renderOrder=2;
    scene.add(mesh);
    return mesh;
  }
  function sign(text,x,y,z,w,h,background,foreground,yaw=0) {
    const c=document.createElement('canvas');
    c.height=128; c.width=Math.max(200,Math.round(128*w/h));
    const ctx=c.getContext('2d');
    if(background){ctx.fillStyle=background;ctx.fillRect(0,0,c.width,c.height);}
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='bold 86px Arial, sans-serif';ctx.fillStyle=foreground;
    ctx.fillText(text,c.width/2,66,c.width-28);
    return objectTexture(new THREE.CanvasTexture(c),x,y,z,w,h,yaw);
  }

  const updateEnvironment=addCoastalEnvironment(scene,item,box);
  slab(expand(land,1.052),-.76,-.94,'#abd7cc','#73ada9');
  slab(expand(land,1.024),-.48,-.81,'#efdfad','#d2bc8e');
  slab(land,.04,-.52,'#a8c198','#b9a17d');
  const grassDetail=surfaceGrain('grass');
  const grass=slab(expand(land,.991),.084,.035,'#9fba8f','#8d9e81');
  grass.material[0].map=grassDetail;
  const studioShelf=studioIsland.map(([x,z])=>[30+(x-30)*1.075,-7+(z+7)*1.08]);
  const studioBeach=studioIsland.map(([x,z])=>[30+(x-30)*1.028,-7+(z+7)*1.03]);
  slab(studioShelf,-.74,-.94,'#b4dad1','#8fb7ad');
  slab(studioBeach,-.43,-.78,'#e6d8b3','#cbb68a');
  slab(studioIsland,.08,-.48,'#9dbba2','#ad9b81').material[0].map=grassDetail;

  // The two edges use the same centreline as the driving model.
  function roadSurface(width,y,color) {
    const left=[],right=[];
    ROAD.forEach(([x,z],i)=>{
      const prev=ROAD[Math.max(0,i-1)], next=ROAD[Math.min(ROAD.length-1,i+1)];
      const n1=new THREE.Vector2(-(z-prev[1]),x-prev[0]).normalize();
      const n2=new THREE.Vector2(-(next[1]-z),next[0]-x).normalize();
      if (i===0) n1.copy(n2);
      if (i===ROAD.length-1) n2.copy(n1);
      const m=n1.clone().add(n2).normalize();
      m.multiplyScalar(width / Math.max(.65, m.dot(n2)));
      left.push([x+m.x,z+m.y]);right.push([x-m.x,z-m.y]);
    });
    // Rounded turnarounds use the endpoint radius from the driving model.
    function turnaround(index,direction){
      const [cx,cz]=ROAD[index];
      const [px,pz]=ROAD[index-direction];
      const outward=new THREE.Vector2(cx-px,cz-pz).normalize();
      const arc=[];
      for(let i=1;i<12;i++){
        const a=Math.PI/2-Math.PI*i/12;
        const along=width*Math.cos(a),across=width*Math.sin(a);
        arc.push([cx+along*outward.x-across*outward.y,cz+along*outward.y+across*outward.x]);
      }
      return arc;
    }
    return slab([...left,...turnaround(ROAD.length-1,1),...right.reverse(),...turnaround(0,-1)],y,y-.08,color,color);
  }
  roadSurface(ROAD_HALF_WIDTH+.15,.145,'#e6dcb9');
  roadSurface(ROAD_HALF_WIDTH,.178,'#5c707d').material[0].map=surfaceGrain('road');
  for(let i=1;i<ROAD.length;i++){
    const [x,z]=ROAD[i-1], [ex,ez]=ROAD[i];
    const dx=ex-x,dz=ez-z,length=Math.hypot(dx,dz), yaw=-Math.atan2(dz,dx);
    for(let t=1.1;t<length-.3;t+=2.05){
      box(x+dx*t/length,.192,z+dz*t/length,.85,.012,.09,'#e9dfba',[0,yaw,0]);
    }
  }
  function bay(x,z) {
    for(const sx of [-1,1])for(const sz of [-1,1]){
      box(x+sx*1.32,.237,z+sz*.87,.53,.018,.09,ivory);
      box(x+sx*1.55,.237,z+sz*.69,.09,.018,.45,ivory);
    }
  }
  bay(LAB.x,LAB.z);bay(DOCK.x,DOCK.z);bay(INVEST.x,INVEST.z);

  // The low roof acts as a cutaway; the field whiteboard faces the road.
  box(-13.3,.20,-4.65,10.9,.27,6.0,'#e8d9b8');
  box(-13.3,1.56,-4.8,10.0,2.67,4.55,'#e9e2c9');
  box(-13.3,3.12,-4.8,10.4,.37,4.92,blue);
  box(-13.3,3.35,-4.7,10.53,.17,4.92,'#eeeddc');
  box(-13.3,3.48,-6.89,10.3,.17,.18,metal);
  box(-13.3,3.48,-4.7,.18,.15,4.55,metal);
  box(-13.3,.41,-1.68,10.6,.20,1.40,'#eee2c7');
  box(-13.3,.24,-.99,10.72,.13,.27,'#cfbe9e');
  for(const x of [-18.25,-8.37]) box(x,1.83,-1.69,.13,2.85,.13,blue);
  box(-13.3,3.18,-1.94,10.28,.19,1.37,blue);
  box(-13.3,3.27,-2.0,10.42,.08,1.45,'#f3f1df');
  box(-12.45,3.06,-1.23,5.75,.65,.11,blue);
  sign('RADAR LAB',-12.45,3.055,-1.162,5.52,.55,blue,'#ffffff');
  for(const x of [-17.15,-15.65,-9.45]){
    box(x,1.89,-2.496,1.25,1.47,.10,ink);
    box(x,1.91,-2.426,1.13,1.33,.05,'#84b2b8');
    box(x,1.91,-2.385,.055,1.32,.04,ivory);
    box(x,1.67,-2.374,1.14,.05,.04,ivory);
  }
  box(-13.0,1.73,-2.42,3.48,1.96,.11,'#61757a');
  box(-13.0,1.73,-2.35,3.34,1.84,.09,'#eeeede');
  const ready=new Promise((resolve,reject)=>{
    new THREE.TextureLoader().load(boardUrl.href,texture=>{
      const imageAspect=texture.image.width/texture.image.height;
      texture.repeat.y=imageAspect/(3.22/1.72);
      texture.offset.y=(1-texture.repeat.y)*.52;
      objectTexture(texture,-13.0,1.73,-2.288,3.22,1.72);
      resolve();
    },undefined,reject);
  });
  box(-16.5,1.03,-1.92,2.75,.14,.72,'#b98250');
  for(const x of [-17.55,-15.44]) box(x,.72,-1.92,.13,.62,.53,ink);
  box(-16.50,1.32,-1.98,.70,.44,.19,ink);
  box(-16.50,1.33,-1.872,.54,.29,.03,'#a7c4bf');
  box(-15.73,1.18,-1.86,.31,.19,.28,orange);
  box(-9.32,1.01,-1.88,.56,.95,.50,'#829697');
  for (const x of [-16.9,-16.2]) {
    box(x,3.68,-5.3,.52,.52,.68,'#c1c8bc');
    box(x,3.97,-5.3,.64,.10,.78,'#82989a');
  }

  // Roof-mounted receiver, lattice mast and parasitic antenna elements.
  const observe=new THREE.Group();
  observe.position.set(-10.85,3.45,-4.65);
  scene.add(observe);
  post(0,.4,0,.22,.8,ink,'hex',observe);
  const dish=new THREE.Group(); dish.position.set(0,.89,0); dish.rotation.z=-.36;
  observe.add(dish);
  const dishShape=[];
  for(let i=0;i<=12;i++){ const r=i/12*1.28; dishShape.push(new THREE.Vector2(r,.31*(r/1.28)**2)); }
  const dishMaterial=new THREE.MeshStandardMaterial({color:'#f7f4df',roughness:.78,side:THREE.DoubleSide});
  const dishMesh=new THREE.Mesh(new THREE.LatheGeometry(dishShape,24),dishMaterial);
  dishMesh.castShadow=true;dish.add(dishMesh);
  for(let i=0;i<12;i++){
    const a=i/12*TAU,b=(i+1)/12*TAU;
    rod([Math.cos(a)*1.28,.31,Math.sin(a)*1.28],[Math.cos(b)*1.28,.31,Math.sin(b)*1.28],.039,metal,dish);
    if(i%4===0) rod([Math.cos(a)*1.17,.27,Math.sin(a)*1.17],[0,1.03,0],.047,ink,dish);
  }
  post(0,1.06,0,.075,.24,orange,'round',dish);
  const mastX=-17.05, mastZ=-5.08;
  for(const dx of [-.56,.56]) for(const dz of [-.4,.4]){
    const foot=[mastX+dx,3.47,mastZ+dz], peak=[mastX+dx*.23,6.92,mastZ+dz*.23];
    rod(foot,peak,.08,metal);
    rod(foot,[mastX-dx*.62,5.24,mastZ+dz*.62],.055,metal);
  }
  rod([mastX,6.9,mastZ],[mastX,7.90,mastZ],.09,ink);
  for(let i=0;i<6;i++){
    const dx=-1.24+i*.48;
    rod([mastX+dx,7.52,mastZ-.46],[mastX+dx,7.52,mastZ+.46],.052,ink);
  }
  rod([mastX-1.55,7.52,mastZ],[mastX+1.45,7.52,mastZ],.075,ink);
  post(mastX,7.93,mastZ,.12,.17,orange);
  // An outdoor direction-finding dial links the laboratory to its whiteboard.
  const dialX=-7.00,dialZ=-2.35;
  for(const [dx,dz] of [[-.46,.27],[.46,.27],[0,-.48]]){
    rod([dialX+dx,.10,dialZ+dz],[dialX,1.43,dialZ],.105,'#826747');
    post(dialX+dx,.14,dialZ+dz,.105,.12,ink,'hex');
  }
  item('round','#ad784a',[dialX,1.97,dialZ],[1.42,.15,1.42],[Math.PI/2,0,0]);
  const dialCanvas=document.createElement('canvas');
  dialCanvas.width=256;dialCanvas.height=256;
  const dialContext=dialCanvas.getContext('2d');
  dialContext.translate(128,128);
  dialContext.fillStyle='#203e45';
  dialContext.beginPath();dialContext.arc(0,0,121,0,TAU);dialContext.fill();
  for(const radius of [34,64,95,112]){
    dialContext.strokeStyle=radius===112?'#dab57f':'#71958f';
    dialContext.lineWidth=radius===112?5:2;
    dialContext.beginPath();dialContext.arc(0,0,radius,0,TAU);dialContext.stroke();
  }
  for(let notch=0;notch<36;notch++){
    const theta=notch*TAU/36;
    const start=notch%3===0?90:102;
    dialContext.strokeStyle=notch%3===0?'#eadac0':'#aac0a9';
    dialContext.lineWidth=notch%3===0?3:2;
    dialContext.beginPath();
    dialContext.moveTo(start*Math.cos(theta),start*Math.sin(theta));
    dialContext.lineTo(109*Math.cos(theta),109*Math.sin(theta));dialContext.stroke();
  }
  dialContext.fillStyle='#f5b562';dialContext.strokeStyle='#f5b562';dialContext.lineWidth=5;
  dialContext.beginPath();dialContext.moveTo(-15,13);dialContext.lineTo(68,-66);dialContext.stroke();
  dialContext.beginPath();dialContext.moveTo(72,-73);dialContext.lineTo(52,-65);dialContext.lineTo(65,-54);dialContext.fill();
  dialContext.beginPath();dialContext.arc(0,0,7,0,TAU);dialContext.fill();
  objectTexture(new THREE.CanvasTexture(dialCanvas),dialX,1.97,dialZ+.081,1.4,1.4);
  // Two panel banks and a ladder give the research building a serviceable roof.
  for(const cx of [-15.7,-14.20]){
    box(cx,3.55,-3.73,1.37,.09,1.58,'#638088');
    for(const offsetX of [-.32,.32])for(const offsetZ of [-.51,0,.51]){
      box(cx+offsetX,3.615,-3.73+offsetZ,.59,.04,.44,'#3b6682');
    }
  }
  for(const z of [-4.58,-4.04])rod([-8.21,.48,z],[-8.21,3.83,z],.07,ink);
  for(let y=.76;y<3.74;y+=.40)rod([-8.21,y,-4.58],[-8.21,y,-4.04],.065,metal);

  // The path passes a small daylight navigation lighthouse above the cove.
  const lx=5.78,lz=-6.78;
  post(lx,.24,lz,1.38,.29,'#d2c49f','hex');
  post(lx,.95,lz,1.01,1.16,ivory,'hex');
  post(lx,1.94,lz,.91,.87,'#cf5236','hex');
  post(lx,2.91,lz,.83,1.16,ivory,'hex');
  post(lx,3.84,lz,.75,.73,'#cf5236','hex');
  post(lx,4.55,lz,.68,.76,ivory,'hex');
  post(lx,4.96,lz,1.06,.19,ink,'round');
  for(let i=0;i<8;i++){
    const a=i*TAU/8,b=(i+1)*TAU/8;
    const ax=lx+Math.cos(a)*.97,az=lz+Math.sin(a)*.97;
    rod([ax,4.99,az],[ax,5.42,az],.048,ink);
    rod([ax,5.42,az],[lx+Math.cos(b)*.97,5.42,lz+Math.sin(b)*.97],.048,ink);
  }
  post(lx,5.44,lz,.54,.82,'#e6b353','hex');
  for(let i=0;i<6;i++){
    const a=i*TAU/6;
    post(lx+Math.sin(a)*.57,5.42,lz+Math.cos(a)*.57,.038,.87,ink);
  }
  post(lx,5.92,lz,.78,.15,ink,'hex');
  item('cone','#b94732',[lx,6.20,lz],[1.6,.63,1.6]);
  post(lx,6.63,lz,.05,.36,ink);
  box(lx,.95,lz+.89,.42,.84,.08,'#6c7d78');
  box(lx,3.03,lz+.77,.24,.40,.05,blue);
  box(3.82,.82,-6.83,2.3,1.46,1.70,'#f1e6ca');
  for(const side of [-1,1]) box(3.82,1.70,-6.83+side*.50,2.62,.17,1.20,blue,[side*.39,0,0]);
  box(3.82,.83,-5.96,.66,.83,.07,blue);
  for(let i=0;i<9;i++){
    const t=i/8;
    const x=3.74+.40*Math.sin(t*Math.PI)-t*.9;
    const z=-5.52+t*5.38;
    box(x,.112,z,.72,.05,.45,i%3?'#d1c5a1':'#ded4ae',[0,t*.16,0]);
  }

  // Timber pier, ferry shelter, gangway and landing posts.
  for(let i=0;i<31;i++){
    const x=10.2 + i*.255;
    box(x,.098,-2.75,.244,.23,7.35,i%4===0?'#ba936b':'#c8a77c');
  }
  for(const x of [10.5,13.3,16.1,18.05]){
    // On the road side, the piles end at the underside of the timber deck.
    post(x,-.62,.62,.21,1.21,'#947454','hex');
    post(x,-.42,-6.24,.21,1.72,'#947454','hex');
    post(x,.43,-6.24,.25,.14,'#e6d4ac','hex');
  }
  for(let i=0;i<11;i++){
    box(13.82+.4*i,.09,1.61,.38,.20,2.0,i%3?'#cbaa82':'#b99b77');
  }
  box(15.05,.30,-5.15,4.24,.16,1.85,ivory);
  for(const x of [13.13,17.0]) for(const z of [-5.9,-4.40]) box(x,1.46,z,.15,2.25,.15,blue);
  box(15.06,2.66,-5.16,4.73,.28,2.17,'#246582');
  box(15.06,2.84,-5.16,4.83,.10,2.29,'#6ea8aa');
  box(15.06,2.30,-4.10,4.47,.56,.12,'#255c72');
  sign('TRAVEL PIER',15.06,2.30,-4.026,4.35,.49,'#255c72','#ffffff');
  for(const x of [14.1,16.12]){
    box(x,.79,-5.44,1.35,.13,.44,'#b3895d');
    box(x,.56,-5.44,.15,.43,.25,ink);
  }
  for(const x of [14.45,17.42]) {
    // The mooring bollards sit on the passenger landing, south of the road.
    post(x,.54,2.21,.14,.71,ink);
    post(x,.91,2.21,.20,.09,'#eda952');
  }
  post(17.81,2.35,-5.97,.053,4.56,ink);
  box(18.20,4.15,-5.97,.79,.45,.035,orange);
  for(const [x,z,s] of [[11.15,-5.43,.67],[11.88,-5.50,.72],[11.60,-4.78,.56]]){
    box(x,.22+s*.5,z,s,s,s,'#ad8054');
    box(x,.23+s,z,s*1.06,.07,s*1.06,'#d4a778');
    for(const side of [-1,1])box(x+side*s*.30,.23+s*.50,z+s*.51,.06,s,.04,'#d6ae79');
  }

  // The bowstring causeway crosses open water between the pier and the studio.
  const bridgeStart=new THREE.Vector2(18.05,-2.03);
  const bridgeEnd=new THREE.Vector2(23.72,-5.02);
  const bridgeNormal=bridgeEnd.clone().sub(bridgeStart).normalize();
  bridgeNormal.set(-bridgeNormal.y,bridgeNormal.x);
  function bridgePoint(t,offset,height) {
    const point=bridgeStart.clone().lerp(bridgeEnd,t).addScaledVector(bridgeNormal,offset);
    return [point.x,height,point.y];
  }
  for(const side of [-1,1]){
    const offset=side*2.62;
    rod(bridgePoint(0,offset,-.04),bridgePoint(1,offset,-.04),.30,'#58747a');
    rod(bridgePoint(0,offset,.52),bridgePoint(1,offset,.52),.075,'#6e8588');
    for(let i=0;i<=8;i++){
      const t=i/8, top=.39+1.35*Math.sin(t*Math.PI);
      rod(bridgePoint(t,offset,.16),bridgePoint(t,offset,top),.075,'#9aa6a2');
      if(i<8){
        const next=(i+1)/8;
        rod(bridgePoint(t,offset,top),bridgePoint(next,offset,.39+1.35*Math.sin(next*Math.PI)),.16,'#c77555');
      }
      if(i===0||i===8){
        const [x,,z]=bridgePoint(t,offset,0);
        post(x,-.32,z,.26,1.66,'#c1b6a2','hex');
        post(x,.54,z,.28,.14,'#d8c5a2','hex');
      }
    }
  }

  // A stepped glass and bronze pavilion marks the third road stop.
  const glass='#416872',bronze='#b97949',stone='#ead9b8',patina='#477a77';
  box(31.52,.21,-10.91,8.85,.26,4.83,stone);
  box(31.55,.37,-10.93,8.55,.16,4.60,'#c5b79b');
  box(31.56,1.71,-11.11,8.30,2.55,4.12,glass);
  box(31.55,3.08,-11.12,8.66,.20,4.43,stone);
  box(31.55,3.23,-11.12,8.86,.12,4.57,bronze);
  box(31.55,3.32,-11.12,8.47,.10,4.17,'#c0ceb6');
  // Street-facing windows alternate in tone so their panes remain legible in print.
  for(let i=0;i<10;i++){
    const x=27.91+i*.80;
    box(x,1.68,-9.037,.70,2.14,.042,i%3?'#638687':'#76a09a');
    box(x-.395,1.69,-8.985,.073,2.39,.074,'#c6af82');
    box(x,1.20,-8.99,.74,.055,.06,'#d2c5a0');
  }
  for(const side of [-1,1])box(31.56+side*4.08,1.73,-9.02,.20,2.65,.27,stone);
  for(const z of [-9.67,-10.54,-11.41,-12.28]){
    box(35.73,1.68,z,.07,2.15,.76,'#649493');
    box(35.77,1.68,z-.41,.09,2.40,.06,'#c8ac7e');
  }
  box(29.90,1.41,-8.96,1.24,1.94,.10,'#294a51');
  for(const side of [-1,1]){
    box(29.90+side*.27,1.54,-8.893,.47,1.42,.05,'#a1c0b4');
    box(29.90+side*.082,1.40,-8.843,.04,.38,.045,ivory);
  }
  box(29.99,2.56,-8.70,2.82,.16,.82,bronze);
  for(let n=0;n<3;n++)box(29.94,.12+n*.058,-8.30-n*.15,2.65,.10,.31,stone);
  box(32.56,2.69,-8.88,5.62,.60,.14,'#354f53');
  sign('TRADING STUDIO',32.56,2.69,-8.795,5.43,.48,'#354f53','#fff0cb');
  box(32.70,4.31,-11.41,4.88,1.95,3.28,'#588080');
  for(const side of [-1,1])box(32.70+side*2.40,4.31,-11.42,.15,2.03,3.37,stone);
  box(32.73,4.39,-9.73,4.58,1.52,.13,'#203b47');
  // The in-world screen is an illustration with a fixed sample, shared by all visitors.
  const close=[.45,.74,.54,.64,.93,.79,.51,.83,.72,.98,.67];
  let previous=.46;
  close.forEach((value,i)=>{
    const x=30.77+i*.38;
    const floor=3.18+Math.min(previous,value)*1.85,high=3.18+Math.max(previous,value)*1.85;
    const pigment=value>=previous?'#a2d8b9':'#ee9f75';
    box(x,(floor+high)/2,-9.643,.068,high-floor+.25,.038,pigment);
    box(x,(floor+high)/2,-9.612,.20,Math.max(.11,high-floor),.052,pigment);
    previous=value;
  });
  box(32.7,5.34,-11.42,5.17,.18,3.60,bronze);
  box(32.7,5.48,-11.42,4.98,.11,3.40,stone);
  box(33.58,5.78,-11.70,2.60,.51,2.03,patina);
  for(let i=0;i<8;i++)box(32.30+i*.36,6.12,-11.70,.12,.58,1.91,bronze,[0,0,-.22]);
  // Benches and street trees form a small waterfront square on the new island.
  for(const x of [27.10,34.30]){
    box(x,.19,-2.72,1.72,.20,.87,stone);
    for(const side of [-1,1])box(x+side*.48,.39,-2.68,.12,.28,.43,'#526e6e');
    box(x,.58,-2.68,1.49,.13,.51,'#b38057');
    box(x,.82,-2.88,1.49,.41,.09,'#bd9068');
  }
  for(const [x,z] of [[26.0,-10.1],[35.9,-3.60]]){
    post(x,1.37,z,.07,2.50,'#416365','hex');
    box(x+.23,2.66,z,.58,.09,.14,'#416365');
    box(x+.48,2.59,z,.29,.12,.24,'#eddfa8');
  }
  for(const [x,z,h] of [[24.72,-9.55,2.19],[25.57,-12.25,2.54],[27.03,-13.66,2.14],[35.10,-13.87,2.47],[36.83,-11.51,1.94],[35.63,-2.49,1.40],[26.35,-1.80,1.19]]){
    tree(x,z,h,2);
  }
  function tree(x,z,h,style=0) {
    const trunk='#897152';
    post(x,.13+h*.22,z,.12*h/3,h*.45,trunk,'hex');
    if (style===1){
      item('cone','#4b806e',[x,h*.51,z],[h*.69,h*.76,h*.69]);
      item('cone','#65947b',[x,h*.71,z],[h*.53,h*.66,h*.53]);
      item('cone','#73a58b',[x,h*.88,z],[h*.33,h*.41,h*.33]);
    } else {
      item('crown',style===2?'#719274':'#658b69',[x,h*.63,z],[h*.66,h*.77,h*.61],[.05,x*.2,.1]);
      item('rock',style===2?'#92ad7d':'#80a175',[x-h*.12,h*.77,z+.04],[h*.51,h*.57,h*.5],[.13,z*.3,.08]);
    }
  }
  [
    [-19.35,-6.0,3.5,1],[-19.5,-2.6,2.55,0],[-18.5,-8.65,2.85,1],[-15.85,-8.55,3.25,1],
    [-9.0,-8.3,2.5,0],[-7.7,-7.1,3.6,1],[-6.25,-6.23,2.88,1],[-5.9,-3.3,2.2,0],
    [-3.87,-6.8,3.27,1],[-2.5,-6.42,2.60,1],[-1.05,-5.34,2.85,0],
    [.95,-7.1,2.35,1],[1.55,-5.7,2.08,0],[7.76,-6.5,1.6,2],
    [-19.1,3.55,2.23,0],[-17.45,4.88,1.43,2],[-9.0,5.7,1.2,2],
    [-5.5,5.0,.95,2],[.4,-2.30,1.72,0],[2.5,-2.9,1.21,2]
  ].forEach(([x,z,h,s])=>tree(x,z,h,s));

  // The coastal visitors share the same faceted primitives as the landscape.
  function pikachu(x,z) {
    const scale=1.15;
    const ground=y=>.08+(y-.08)*scale;
    const yellow='#f3c533',black='#202b31',cheek='#d83d2e';
    const oval=(color,dx,y,dz,w,h,d,tilt=0)=>
      item('crown',color,[x+dx*scale,ground(y),z+dz*scale],[w*scale,h*scale,d*scale],[0,0,tilt]);
    oval(yellow,0,.56,0,.65,.86,.56);
    oval(yellow,0,1.03,0,.87,.69,.66);
    for(const side of [-1,1]){
      oval('#d89b30',side*.21,.19,.08,.33,.21,.41,side*.10);
      oval(yellow,side*.29,.64,.16,.22,.46,.27,side*.32);
      const tilt=side===-1?.58:-.40;
      const dx=-Math.sin(tilt),dy=Math.cos(tilt);
      const base=side*.25;
      oval(yellow,base+dx*.29,1.24+dy*.29,-.05,.24,.72,.18,tilt);
      item('cone',black,[x+(base+dx*.68)*scale,ground(1.24+dy*.68),z-.05*scale],
        [.22*scale,.39*scale,.16*scale],[0,0,tilt]);
      oval(black,side*.175,1.10,.295,.134,.15,.085);
      oval(ivory,side*.175-.017,1.128,.331,.041,.046,.028);
      oval(cheek,side*.328,.979,.232,.20,.165,.13);
    }
    oval(black,0,1.007,.329,.074,.054,.055);
    // Cut the tail as one continuous lightning-bolt silhouette.
    const outline=[[.19,.48],[.36,.44],[.49,.58],[.44,.66],[.69,.75],[.60,.89],
      [.96,1.03],[1.04,1.37],[.64,1.22],[.64,1.11],[.38,1.02],[.49,.84],[.28,.75],[.36,.61]];
    const tail=slab(outline.map(([px,py])=>[px*scale,-ground(py)]),.115*scale,0,yellow,'#bf8c2a');
    tail.rotation.x=Math.PI/2;
    tail.position.set(x,0,z-.24*scale);
  }
  pikachu(-7.8, 4.03);

  function lapras(x,z) {
    const scale=1.60,water=-.92,skin='#407ca5',belly='#f1dba4',shell='#74788c',eye='#202b37';
    const oval=(color,dx,dy,dz,w,h,d,rx=0,ry=0,rz=0)=>
      item('crown',color,[x+dx*scale,water+dy*scale,z+dz*scale],[w*scale,h*scale,d*scale],[rx,ry,rz]);
    oval(skin,.08,.19,0,1.67,.64,.89);
    oval(belly,-.11,.12,.29,.97,.28,.32);
    oval(skin,.86,.15,.025,.74,.24,.32,0,-.17,.08);
    for(const side of [-1,1]){
      oval(skin,-.28,.115,side*.43,.60,.18,.49,0,side*.42);
      oval(skin,.57,.09,side*.32,.43,.12,.33,0,-side*.31);
    }
    oval(skin,-.54,.76,0,.50,1.26,.52,0,0,.22);
    oval(belly,-.665,.73,.137,.24,.97,.24,0,0,.23);
    oval(skin,-.72,1.38,0,.70,.49,.53,0,0,-.06);
    oval(belly,-.91,1.26,.018,.49,.21,.41);
    oval(skin,-.94,1.32,.014,.50,.21,.43);
    for(const side of [-1,1]){
      oval(skin,-.49,1.61,side*.17,.23,.38,.21,side*.46,0,-.23);
      oval('#86acbf',-.495,1.65,side*.235,.12,.20,.10,side*.44,0,-.23);
      oval(eye,-.817,1.416,side*.246,.12,.12,.065);
      oval(ivory,-.841,1.446,side*.268,.031,.033,.019);
    }
    item('cone',belly,[x-.92*scale,water+1.64*scale,z],[.14*scale,.25*scale,.14*scale],[0,0,.32]);
    oval(shell,.23,.48,-.015,1.22,.60,.75,0,0,-.06);
    for(const [dx,dz,height] of [[-.15,.17,.27],[.29,.20,.34],[.59,-.04,.27],[.10,-.21,.28]]){
      item('cone','#a2a3ae',[x+dx*scale,water+(.72+height*.30)*scale,z+dz*scale],
        [.25*scale,height*scale,.23*scale],[0,dx,-.09]);
    }
    // Broken ripples describe the waterline even at the narrow phone scale.
    for(const [start,end,side] of [[.04,1.44,1],[2.15,2.80,1],[.20,1.18,-1]]){
      for(let i=0;i<6;i++){
        const a=start+(end-start)*i/6,b=start+(end-start)*(i+1)/6;
        rod([x+2.12*Math.cos(a),water+.022,z+side*1.20*Math.sin(a)],
          [x+2.12*Math.cos(b),water+.022,z+side*1.20*Math.sin(b)],.055,'#d2e6db');
      }
    }
  }
  lapras(20.2, 1.60);
  addCoastalVisitors(item);

  // A deterministic scatter of short grasses and shoreline rocks.
  let seed=1913;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296;}
  function inside(x,z,poly) {
    let hit=false;
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const [a,b]=poly[i], [c,d]=poly[j];
      if((b>z)!==(d>z) && x<(c-a)*(z-b)/(d-b)+a) hit=!hit;
    }
    return hit;
  }
  function roadDistance(x,z) {
    let best=100;
    for(let i=1;i<ROAD.length;i++){
      const [ax,az]=ROAD[i-1], [bx,bz]=ROAD[i],dx=bx-ax,dz=bz-az;
      const t=THREE.MathUtils.clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1);
      best=Math.min(best,Math.hypot(x-ax-t*dx,z-az-t*dz));
    }
    return best;
  }
  for(let i=0;i<390;i++){
    const x=-22+34*random(), z=-10+19*random();
    if(!inside(x,z,land) || roadDistance(x,z)<2.85 || (x<-7 && z<-.7 && z>-8) || (x>2&&z<-5)) continue;
    if(i%8===0){
      item('rock',i%2?'#98a799':'#9caa96',[x,.19,z],[.61,.45,.42],[random(),random(),.2]);
    } else {
      const h=.12+.16*random();
      item('cone','#78976f',[x,.09+h/2,z],[.07,h,.12],[0,random()*TAU,.19]);
      if(i%6===0) item('rock','#f1d69a',[x+.1,.27,z],[.13,.1,.12]);
    }
  }
  for(let i=0;i<land.length;i++){
    const [x,z]=land[i];
    if(i%4===0 || (x>9&&Math.abs(z)<5))continue;
    const c= i%2?'#929b8b':'#acae9b';
    item('rock',c,[(x+5)*1.046-5,-.56,z*1.05],[1.3,.83,1.12],[.1,i*.7,.05]);
    item('rock','#b3b5a0',[(x+5)*1.063-4.8,-.76,z*1.08],[.87,.54,.69],[.4,i,.22]);
  }
  for(let i=0;i<560;i++){
    const x=-24+66*random(), z=-18+30*random();
    if(!inside(x-.65,z,sea)||!inside(x+.75,z+.18,sea)||inside(x,z,expand(land,1.07))||inside(x,z,studioShelf)||(x>9&&x<18.6&&z<2.8&&z>-6.5))continue;
    box(x,-.908,z,.20+random()*.92,.012,.045+random()*.06,i%3?'#a7d9d3':'#5eb6bc',[0,random()*.33,0]);
    if(i%7===0)box(x+.35,-.902,z+.16,.42,.011,.04,'#d2e6db');
  }
  function fence(x,z,x2,z2,count) {
    for(let i=0;i<=count;i++){
      const t=i/count,xx=x+(x2-x)*t,zz=z+(z2-z)*t;
      post(xx,.45,zz,.09,.74,'#a4906d','hex');
      post(xx,.84,zz,.105,.10,ivory,'hex');
      if(i<count){
        const nx=x+(x2-x)*(i+1)/count,nz=z+(z2-z)*(i+1)/count;
        rod([xx,.62,zz],[nx,.62,nz],.085,'#b6a280');
      }
    }
  }
  fence(-6.55,-2.52,-1.45,-.97,4);
  fence(2.6,7.15,6.9,7.06,4);
  // Place each verge marker normal to its road segment, on the grassy side.
  const markerSetback=ROAD_HALF_WIDTH+.95;
  for(const [segment,fraction,side] of [[0,.58,1],[1,.72,-1],[3,.55,-1]]){
    const [ax,az]=ROAD[segment],[bx,bz]=ROAD[segment+1];
    const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz);
    const x=ax+fraction*dx-side*dz*markerSetback/length;
    const z=az+fraction*dz+side*dx*markerSetback/length;
    post(x,.53,z,.09,.90,ivory,'hex');
    post(x,.78,z,.105,.19,orange,'hex');
  }
  // Passenger launches are separate from the driving surface.
  function ferry(x,z,angle,size,accent) {
    const group=new THREE.Group(); scene.add(group);
    group.position.set(x,-.88,z); group.rotation.y=angle;group.scale.setScalar(size);
    const outline=[[-2.5,-.63],[-1.85,-.9],[1.58,-.88],[2.45,-.53],[2.94,0],[2.42,.57],[1.47,.9],[-1.9,.86],[-2.5,.58]];
    slab(outline,.43,.05,'#eedbb0',accent,group);
    slab(outline.map(([a,b])=>[a*.979,b*.96]),.53,.43,ivory,ink,group);
    box(-.2,.91,0,2.95,.72,1.47,ivory,[0,0,0],group);
    box(-.18,1.36,0,3.30,.16,1.68,accent,[0,0,0],group);
    for(const xx of [-1.24,-.58,.08,.74]) for(const ss of [-1,1]) {
      box(xx,.98,ss*.746,.47,.37,.035,'#46818d',[0,0,0],group);
    }
    box(1.29,.99,0,.025,.37,1.02,'#598d97',[0,0,0],group);
    post(-.69,1.62,.08,.18,.45,ink,'hex',group);
    post(-.69,1.85,.08,.2,.075,orange,'hex',group);
    for(const end of [-1,1]){
      for(const xx of [1.58,2.16])post(xx,.73,end*.6,.027,.40,ink,'hex',group);
      rod([1.55,.9,end*.62],[2.34,.9,end*.44],.045,ivory,group);
    }
    return group;
  }
  const boats=[ferry(15.7,3.55,-.08,.92,'#ca5739'),ferry(15.2,-8.15,.10,.83,'#367c89')];
  for(const [x,z] of [[22.3,.13],[21.5,3.8],[10.0,8.7],[29.0,-16.6],[37.5,.11]]){
    post(x,-.82,z,.27,.22,'#e7ab52');
    item('cone',orange,[x,-.51,z],[.41,.48,.41]);
    post(x,-.15,z,.04,.29,ink);
  }

  const carRoot=createSurveyRover();
  scene.add(carRoot);
  flush();


  const eyeDirection = V(.32,.72,1).normalize();
  const right = new THREE.Vector3().crossVectors(up,eyeDirection).normalize();
  const cameraUp = new THREE.Vector3().crossVectors(eyeDirection,right).normalize();
  const extents = sea.map(([x,z])=>V(x,-1.46,z));
  extents.push(V(-17.1,8.05,-5.1),V(5.8,6.9,-6.8),V(-18.2,4.8,-8.8),V(34.9,6.56,-12.75));
  const xs=extents.map(p=>p.dot(right)), ys=extents.map(p=>p.dot(cameraUp));
  const leftEdge=Math.min(...xs),rightEdge=Math.max(...xs);
  const lowEdge=Math.min(...ys),highEdge=Math.max(...ys);
  const centre=right.clone().multiplyScalar((leftEdge+rightEdge)/2)
    .addScaledVector(cameraUp,(lowEdge+highEdge)/2);
  const target=new THREE.Vector3(), desired=new THREE.Vector3();
  const eye=new THREE.Vector3(), desiredEye=new THREE.Vector3();
  let lastTime=null,lastWidth=0,lastHeight=0,lastOverview=null;
  function render(car=SPAWN,time=0,options={}) {
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
    const resized=w!==lastWidth||h!==lastHeight;
    if(resized) {renderer.setSize(w,h,false);lastWidth=w;lastHeight=h;}
    const aspect=w/h;
    const step=lastTime===null?0:Math.min(.10,Math.max(0,time-lastTime));
    const onTimber=THREE.MathUtils.smoothstep(car.x,9.9,10.4)*(1-THREE.MathUtils.smoothstep(car.x,17.75,18.22));
    carRoot.position.set(car.x,.163+.035*onTimber,car.z);
    carRoot.rotation.y=-car.heading;
    const overview=options.overview ?? car.overview ?? false;
    scene.fog.density=overview ? .0038 : .011;
    let camera;
    if(overview){
      camera=mapCamera;
      const width=Math.max((rightEdge-leftEdge)*1.045,(highEdge-lowEdge)*aspect*1.055);
      camera.left=-width/2;camera.right=width/2;
      camera.top=width/(2*aspect);camera.bottom=-camera.top;
      camera.position.copy(centre).addScaledVector(eyeDirection,62);
      camera.lookAt(centre);
    }else{
      camera=driveCamera;
      const narrow=1-THREE.MathUtils.smoothstep(aspect,.62,1.35);
      const pierView=THREE.MathUtils.smoothstep(10-Math.hypot(car.x-DOCK.x,car.z-DOCK.z),0,6);
      const lookAhead=2.05+.48*Math.min(1,Math.abs(car.speed||0)/4);
      desired.set(car.x+lookAhead*Math.cos(car.heading)+.65*narrow+.63*pierView,
        1.75+.05*narrow,car.z-.87+.28*narrow+Math.sin(car.heading)*.70+.73*pierView);
      const distance=11.7+narrow*9.1+pierView*1.55;
      desiredEye.set(desired.x-distance*.52,desired.y+distance*(.265+.09*narrow+.08*pierView),
        desired.z+distance*.85);
      const cut=lastTime===null||lastOverview!==overview||resized||options.reducedMotion;
      const blend=cut?1:1-Math.exp(-step*5.6);
      target.lerp(desired,blend);eye.lerp(desiredEye,blend);
      camera.aspect=aspect;
      camera.fov=48+9*narrow;
      camera.position.copy(eye);camera.lookAt(target);
    }
    camera.updateProjectionMatrix();
    updateEnvironment(time,options.reducedMotion);
    if(!options.reducedMotion){
      boats.forEach((boat,i)=>{
        boat.position.y=-.88+.037*Math.sin(time*1.2+i*2.3);
        boat.rotation.z=.009*Math.sin(time*1.05+i);
      });
      observe.rotation.y=.09+.12*Math.sin(time*.22);
    }
    lastTime=time;lastOverview=overview;
    renderer.render(scene,camera);
  }
  function dispose() {
    const geometries=new Set(), materialSet=new Set(), textures=new Set();
    scene.traverse(object=>{
      if(object.geometry)geometries.add(object.geometry);
      if(object.material) {
        const values=Array.isArray(object.material)?object.material:[object.material];
        values.forEach(material=>{
          materialSet.add(material);
          if(material.map)textures.add(material.map);
        });
      }
    });
    geometries.forEach(g=>g.dispose());
    materialSet.forEach(m=>m.dispose());
    textures.forEach(t=>t.dispose());
    if(sun.shadow.map)sun.shadow.map.dispose();
    renderer.dispose();
  }
  return { render, ready, dispose };
}
