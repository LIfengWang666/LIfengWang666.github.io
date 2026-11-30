import * as THREE from '../vendor/three.module.js';

// All painted parts are rigid. Bake their transforms and colours into one draw.
function makeShell(parts) {
  const positions=[],normals=[],colors=[];
  const matrix=new THREE.Matrix4(), rotation=new THREE.Quaternion();
  for(const {geometry,color,position,euler,scale} of parts) {
    rotation.setFromEuler(new THREE.Euler(...euler));
    matrix.compose(new THREE.Vector3(...position),rotation,new THREE.Vector3(...scale));
    geometry.applyMatrix4(matrix);
    const vertices=geometry.index?geometry.toNonIndexed():geometry;
    const rgb=new THREE.Color(color);
    const p=vertices.attributes.position,n=vertices.attributes.normal;
    for(let i=0;i<p.count;i++){
      positions.push(p.getX(i),p.getY(i),p.getZ(i));
      normals.push(n.getX(i),n.getY(i),n.getZ(i));
      colors.push(rgb.r,rgb.g,rgb.b);
    }
    if(vertices!==geometry)vertices.dispose();
    geometry.dispose();
  }
  const result=new THREE.BufferGeometry();
  result.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  result.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  result.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const paint=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.70,metalness:.07});
  const shell=new THREE.Mesh(result,paint);
  shell.castShadow=true;shell.receiveShadow=true;
  return shell;
}

function decalTexture(){
  const c=document.createElement('canvas');c.width=160;c.height=112;
  const ctx=c.getContext('2d');
  ctx.strokeStyle='#f9e8bd';ctx.fillStyle='#f9e8bd';
  ctx.lineWidth=3;ctx.beginPath();ctx.arc(79,57,49,0,Math.PI*2);ctx.stroke();
  ctx.font='bold 53px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText('LW',79,53);
  ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(47,76);ctx.lineTo(62,76);ctx.lineTo(70,67);
  ctx.lineTo(78,85);ctx.lineTo(85,73);ctx.lineTo(94,76);ctx.lineTo(108,76);ctx.stroke();
  const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;
  return texture;
}

function underbodyShade() {
  const sheet=document.createElement('canvas');sheet.width=128;sheet.height=64;
  const ctx=sheet.getContext('2d');ctx.scale(2,1);
  const shade=ctx.createRadialGradient(32,32,6,32,32,32);
  shade.addColorStop(0,'rgba(22,35,38,0.34)');
  shade.addColorStop(.60,'rgba(22,35,38,0.22)');
  shade.addColorStop(1,'rgba(22,35,38,0)');
  ctx.fillStyle=shade;ctx.fillRect(0,0,64,64);
  const map=new THREE.CanvasTexture(sheet);map.colorSpace=THREE.SRGBColorSpace;
  const material=new THREE.MeshBasicMaterial({map, transparent:true, depthWrite:false, toneMapped:false});
  const shadePlane=new THREE.Mesh(new THREE.PlaneGeometry(2.6,1.58),material);
  shadePlane.rotation.x=-Math.PI/2;shadePlane.position.y=.030;
  return shadePlane;
}

export function createSurveyRover() {
  const group=new THREE.Group(),parts=[];
  const ink='#263941',rubber='#263238',gunmetal='#53676b',aluminium='#b7c4be';
  const orange='#d15529',apricot='#ed874b',cream='#f3e5c5',glass='#385561',teal='#3d696c';
  function part(geometry,color,position,euler=[0,0,0],scale=[1,1,1]){
    parts.push({geometry,color,position,euler,scale});
  }
  function box(x,y,z,w,h,d,color,euler=[0,0,0]){
    part(new THREE.BoxGeometry(w,h,d),color,[x,y,z],euler);
  }
  function wheelDisk(x,y,z,r,depth,color){
    part(new THREE.CylinderGeometry(r,r,depth,r>.1?40:12),color,[x,y,z],[Math.PI/2,0,0]);
  }
  function tyre(x,z) {
    const section=[[.162,-.116],[.253,-.119],[.292,-.100],[.314,-.070],[.319,-.034],
      [.319,.034],[.314,.070],[.292,.100],[.253,.119],[.162,.116]];
    const profile=section.map(([r,axle])=>new THREE.Vector2(r,axle));
    part(new THREE.LatheGeometry(profile,40),rubber,[x,.33,z],[Math.PI/2,0,0]);
  }
  function profile(points,depth,z,color,bevel=0){
    const shape=new THREE.Shape();
    points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
    part(new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:bevel>0,bevelSize:bevel,
      bevelThickness:bevel,bevelSegments:1,curveSegments:3}),color,[0,0,z]);
  }
  box(-.015,.405,0,2.17,.19,1.16,ink);
  profile([[-1.13,.48],[1.12,.48],[1.12,.70],[.98,.83],[.36,.86],[.21,.92],[-1.11,.92]],
    1.10,-.55,orange,.035);
  profile([[-1.06,.87],[.36,.87],[.11,1.34],[-.05,1.40],[-.84,1.40],[-1.04,1.29]],
    1.01,-.505,cream,.026);
  profile([[-1.04,1.345],[-.84,1.444],[.07,1.435],[.14,1.389],[.09,1.355],[-.96,1.344]],
    1.10,-.55,cream,.018);
  box(.72,.842,0,.68,.074,.99,apricot,[0,0,-.036]);
  // The windshield follows the sloped forward pillar.
  const screenX=.270;
  box(screenX,1.125,0,.038,.461,.91,glass,[0,0,.471]);
  box(screenX-.028,1.207,-.18,.043,.10,.47,'#749798',[0,0,.471]);
  box(.29,1.005,.13,.02,.024,.32,ink,[0,0,.471]);
  box(-1.078,1.139,0,.040,.303,.74,'#526e76',[0,0,-.06]);
  box(-1.099,1.239,-.12,.013,.042,.43,'#88a3a0',[0,0,-.06]);
  for(const side of [-1,1]){
    const z=side*.528;
    const piece=(polygon,color,offset=0)=>profile(polygon,.012,z+side*offset,color);
    piece([[-.962,.973],[-.51,.973],[-.51,1.313],[-.817,1.315],[-.962,1.236]],glass);
    piece([[-.458,.973],[.249,.973],[.075,1.303],[-.458,1.314]],'#476e79');
    piece([[-.935,1.240],[-.812,1.306],[-.576,1.304],[-.888,1.144]],'#78969b',.015);
    piece([[-.42,1.301],[-.12,1.301],[.080,1.008],[-.120,1.01]],'#77979b',.015);
    box(-.483,1.15,z+side*.007,.048,.38,.025,cream);
    box(-.49,.712,side*.577,.019,.274,.015,'#9c4830');
    box(-.432,.878,side*.581,.125,.040,.034,ink);
    box(-.887,.875,side*.581,.105,.037,.034,ink);
    box(-.21,.566,side*.58,1.36,.073,.034,teal);
    box(.126,.99,side*.64,.05,.055,.18,ink);
    box(.126,1.035,side*.735,.18,.14,.060,teal);
    box(.107,1.05,side*.77,.12,.075,.012,'#adc3bc');
    for(const x of [-.74,.72]){
      tyre(x,side*.568);
      wheelDisk(x,.33,side*.687,.240,.028,'#39464a');
      wheelDisk(x,.33,side*.709,.166,.022,'#abb2a4');
      wheelDisk(x,.33,side*.728,.114,.029,teal);
      wheelDisk(x,.33,side*.747,.054,.031,aluminium);
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3;
        wheelDisk(x+.134*Math.cos(a),.33+.134*Math.sin(a),side*.733,.015,.024,ink);
      }
      part(new THREE.TorusGeometry(.33,.046,8,32,Math.PI),ink,[x,.33,side*.59]);
    }
    // Tail lamps and round fog lamps are set into dark protective housings.
    box(-1.158,.708,side*.389,.061,.187,.14,ink);
    box(-1.195,.741,side*.390,.028,.083,.104,'#cb4632');
    box(-1.195,.662,side*.390,.028,.048,.104,'#eeab51');
    box(1.144,.698,side*.384,.078,.20,.173,ink);
    box(1.194,.71,side*.384,.026,.15,.142,'#ffe6a4');
    box(1.212,.753,side*.384,.008,.045,.118,'#fff7d8');
  }
  box(1.126,.664,0,.061,.17,.53,ink);
  for(let i=0;i<5;i++)box(1.165,.664,-.205+i*.102,.015,.115,.035,aluminium);
  box(1.154,.440,0,.153,.133,1.21,gunmetal);
  box(-1.141,.433,0,.151,.143,1.22,gunmetal);
  for(const s of [-1,1]){
    box(1.175,.484,s*.42,.16,.145,.092,ink);
    box(-1.144,.467,s*.43,.16,.14,.092,ink);
    box(-.45,1.502,s*.43,1.00,.045,.045,ink);
  }
  for(const xx of [-.83,-.08])box(xx,1.467,0,.054,.065,.96,gunmetal);
  box(-.52,1.561,-.055,.55,.165,.40,'#688474');
  box(-.52,1.64,-.055,.58,.046,.425,'#90a291');
  for(const x of [-.69,-.35])box(x,1.669,-.055,.043,.017,.441,'#b99e71');
  box(-.84,1.469,-.35,.083,.074,.083,ink);
  box(-.893,1.657,-.35,.026,.383,.026,gunmetal,[0,0,.26]);
  box(-.946,1.844,-.35,.04,.06,.04,ink);
  group.add(makeShell(parts));
  group.add(underbodyShade());
  const decal=new THREE.MeshBasicMaterial({map:decalTexture(),transparent:true,depthWrite:false,toneMapped:false});
  for(const side of [-1,1]){
    const badge=new THREE.Mesh(new THREE.PlaneGeometry(.397,.281),decal);
    badge.position.set(-.21,.75,side*.592);
    badge.rotation.y=side<0?Math.PI:0;
    group.add(badge);
  }
  group.scale.set(1.08,1.035,1.07);
  return group;
}
