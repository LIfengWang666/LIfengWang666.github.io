import * as THREE from '../vendor/three.module.js';

const TAU = Math.PI * 2;
const waterline = -.92;

function seededRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function addSky(scene) {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      horizon: { value: new THREE.Color('#f6e5c7') },
      haze: { value: new THREE.Color('#cde6e4') },
      zenith: { value: new THREE.Color('#78b7d9') },
    },
    vertexShader: `varying vec3 skyDir;
      void main() {
        skyDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `varying vec3 skyDir;
      uniform vec3 horizon, haze, zenith;
      void main() {
        vec3 d = normalize(skyDir);
        float warmth = 0.5 + 0.5 * dot(d.xz, vec2(.77, -.63));
        vec3 low = mix(haze, horizon, .18 + .44 * warmth);
        vec3 color = mix(low, zenith, smoothstep(-.045, .32, d.y));
        gl_FragColor = vec4(color, 1.);
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(223, 32, 14), material);
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  scene.add(sky);

  // A small repeated cloud silhouette, softly lit along the top edge.
  const sheet = document.createElement('canvas');
  sheet.width = 512; sheet.height = 128;
  const paint = sheet.getContext('2d');
  const gradient = paint.createLinearGradient(0, 12, 0, 110);
  gradient.addColorStop(0, '#fff7dc');
  gradient.addColorStop(.70, '#edf0df');
  gradient.addColorStop(1, 'rgba(216,229,220,0)');
  paint.fillStyle = gradient;
  paint.beginPath();
  paint.moveTo(5, 103);
  paint.bezierCurveTo(22, 98, 54, 89, 88, 89);
  paint.bezierCurveTo(110, 77, 144, 76, 163, 80);
  paint.bezierCurveTo(165, 58, 188, 47, 210, 53);
  paint.bezierCurveTo(226, 26, 273, 21, 296, 48);
  paint.bezierCurveTo(319, 30, 349, 44, 351, 61);
  paint.bezierCurveTo(381, 56, 405, 69, 408, 80);
  paint.bezierCurveTo(444, 77, 469, 90, 504, 97);
  paint.bezierCurveTo(439, 104, 312, 113, 246, 105);
  paint.bezierCurveTo(152, 111, 62, 103, 5, 103);
  paint.fill();
  const cloudTexture = new THREE.CanvasTexture(sheet);
  cloudTexture.colorSpace = THREE.SRGBColorSpace;
  const cloudMaterial = new THREE.SpriteMaterial({ map: cloudTexture, transparent: true,
    opacity: .76, fog: false, depthWrite: false, toneMapped: false });
  for (const [x,y,z,w,h] of [[-76,13,-88,29,7],[-36,22,-105,44,11],[4,10,-88,21,5],
    [39,16,-98,42,10],[84,15,-67,31,7],[104,12,-35,24,6],[-104,11,-21,27,6]]) {
    const cloud = new THREE.Sprite(cloudMaterial);
    cloud.position.set(x,y,z);
    cloud.scale.set(w,h,1);
    cloud.renderOrder = -2;
    scene.add(cloud);
  }
}

export function surfaceGrain(kind) {
  const grass=kind==='grass';
  const sheet=document.createElement('canvas');sheet.width=512;sheet.height=512;
  const paint=sheet.getContext('2d'),random=seededRandom(grass?615:426);
  paint.fillStyle=grass?'#f3f5ed':'#ebeff1';paint.fillRect(0,0,512,512);
  if(grass){
    for(let i=0;i<70;i++){
      const x=random()*512,y=random()*512,rx=9+random()*68,ry=5+random()*17;
      paint.fillStyle=i%3?'rgba(98,143,113,.095)':'rgba(242,213,142,.19)';
      for(const ox of [0,-512,512])for(const oy of [0,-512,512]){
        paint.beginPath();paint.ellipse(x+ox,y+oy,rx,ry,-.22,0,TAU);paint.fill();
      }
    }
  }
  for(let i=0;i<(grass?1300:11500);i++){
    const x=random()*512,y=random()*512;
    paint.fillStyle=grass?'rgba(88,126,79,.19)':i%3?'rgba(80,97,111,.25)':'rgba(255,250,237,.71)';
    paint.fillRect(x,y,grass?2+random()*5:.7+random()*2.2,grass?1.15:.65+random()*1.30);
  }
  const map=new THREE.CanvasTexture(sheet);map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.setScalar(grass?.085:.25);
  map.anisotropy=2;return map;
}

function rippleTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#e6ece9';
  ctx.fillRect(0,0,512,512);
  const random = seededRandom(736);
  ctx.lineCap = 'round';
  for (let i = 0; i < 260; i++) {
    const x = random()*512, y = random()*512;
    const span = 3+random()**2*42;
    const rise = random()*2.9;
    ctx.strokeStyle = i%5===0 ? 'rgba(104,159,165,.25)' : 'rgba(255,255,241,.85)';
    ctx.lineWidth = .8+random()*1.8;
    for (const offset of [0,-512]) {
      ctx.beginPath();
      ctx.moveTo(x+offset,y);
      ctx.quadraticCurveTo(x+offset+span*.46,y-rise,x+offset+span,y-rise*.45);
      ctx.stroke();
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(20,18);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

function addWater(scene) {
  const geometry = new THREE.PlaneGeometry(360,324,128,100);
  geometry.rotateX(-Math.PI/2);
  const positions = geometry.attributes.position;
  const colors = [];
  const shallow = new THREE.Color('#7accc1'), mid = new THREE.Color('#379fb0');
  const deep = new THREE.Color('#4388aa'), color = new THREE.Color();
  for (let i=0; i<positions.count; i++) {
    const x = positions.getX(i), z = positions.getZ(i);
    const main = Math.hypot((x+5.7)/22.5,(z+.4)/11.5);
    const studio = Math.hypot((x-30)/10,(z+7)/10);
    const edge = Math.min(main,studio) + .05*Math.sin(x*.37+z*.24);
    color.copy(shallow).lerp(mid,THREE.MathUtils.smoothstep(edge,.9,1.76));
    color.lerp(deep,THREE.MathUtils.smoothstep(edge,1.75,4.6));
    const glint = 1+.025*Math.sin(.19*x+.37*z)+.018*Math.cos(.43*x-.21*z);
    colors.push(color.r*glint,color.g*glint,color.b*glint);
  }
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const map = rippleTexture();
  const ocean = new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({ vertexColors:true, map }));
  ocean.position.y = waterline;
  scene.add(ocean);
  return map;
}

// Each headland is a solid mesh with an irregular ridge and a lower foothill ring.
function addHeadland(scene, x,z,length,depth,height,seed,far=false) {
  const random=seededRandom(seed), verts=[], colors=[], rows=[];
  const segments=18;
  const rock = new THREE.Color(far?'#8ca8a8':'#82978c');
  const grass = new THREE.Color(far?'#85a4a0':'#709484');
  const shadow = new THREE.Color(far?'#6e8f97':'#587a73');
  const beach = new THREE.Color(far?'#9eaaa0':'#c1b79e');
  for(let i=0;i<=segments;i++){
    const t=i/segments, along=(t-.5+(i>0&&i<segments?(random()-.5)*.024:0))*length;
    const envelope=Math.min(1,Math.sin(t*Math.PI)*1.75);
    const shore=depth*(.58+random()*.27)*envelope;
    const peak=(mu,sigma)=>Math.exp(-((t-mu)**2)/(2*sigma*sigma));
    const drift=.04*Math.sin(seed*.31);
    const ridge=(.15+.50*peak(.27+drift,.11)+.64*peak(.69-drift,.17)
      +.11*Math.sin(t*17+seed*.2)**2+random()*.10)*height*envelope;
    rows.push([
      [x+along,waterline-.1,z+shore],
      [x+along,waterline+ridge*.18,z+shore*.62],
      [x+along,waterline+ridge*(.40+random()*.20),z+shore*.27],
      [x+along,waterline+ridge,z-shore*.14],
      [x+along,waterline+ridge*.32,z-shore*.67],
      [x+along,waterline-.1,z-shore],
    ]);
  }
  function triangle(a,b,c,band) {
    verts.push(...a,...b,...c);
    const tint=(band===0?beach:band===2||band===3?grass:rock).clone();
    tint.lerp(shadow,random()*.43);
    for(let j=0;j<3;j++) colors.push(tint.r,tint.g,tint.b);
  }
  for(let i=1;i<rows.length;i++)for(let j=0;j<5;j++){
    triangle(rows[i-1][j],rows[i][j],rows[i][j+1],j);
    triangle(rows[i-1][j],rows[i][j+1],rows[i-1][j+1],j);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const material=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
  scene.add(new THREE.Mesh(geometry,material));
  if(!far){
    const count=26;
    const timber=new THREE.InstancedMesh(new THREE.ConeGeometry(.5,1,5),
      new THREE.MeshLambertMaterial({color:'#607f72'}),count);
    const stamp=new THREE.Object3D();
    for(let i=0;i<count;i++){
      const j=1+Math.floor(random()*(segments-2)),t=random();
      const band=i%4===0?1:2;
      const a=rows[j][band],b=rows[j+1][band],c=rows[j][band+1];
      const across=random()*.40,h=.42+random()*1.13;
      stamp.position.set(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+(c[1]-a[1])*across+h*.42,
        a[2]+(b[2]-a[2])*t+(c[2]-a[2])*across);
      stamp.scale.set(h*.54,h,h*.58);stamp.rotation.y=random()*TAU;
      stamp.updateMatrix();timber.setMatrixAt(i,stamp.matrix);
    }
    scene.add(timber);
  }
}

function addBankDetails(scene,item,box) {
  const random=seededRandom(1608);
  // Leave the carriageway and parking bays clear. Dense tufts sit on the bank.
  const patches=[[-17,3.94,1.2,.52],[-13.5,4.95,1.8,.49],[-10.0,5.4,1.05,.53],
    [-6.2,5.8,1.32,.38],[-2.5,6.0,1.25,.36],[3.7,7.5,1.08,.24],
    [-7.6,-3.37,.86,.34],[-3.28,-3.4,1.2,.45],[1.4,-4.2,1.85,.61],
    [6.2,-3.4,.9,.32],[30.2,-1.82,1.85,.41],[33.5,-2.02,.92,.3]];
  const leaves=['#57866a','#799b6c','#9cae70'].map(c=>new THREE.Color(c));
  const bladePositions=[],bladeColors=[];
  for(const [cx,cz,rx,rz] of patches){
    for(let i=0;i<36;i++){
      const angle=TAU*random(),r=Math.sqrt(random());
      const x=cx+rx*r*Math.cos(angle),z=cz+rz*r*Math.sin(angle);
      const h=.16+random()*.25,pigment=leaves[i%leaves.length];
      for(let k=0;k<3;k++){
        const yaw=angle+k*2.35,w=.030+random()*.025,lean=.08+random()*.11;
        const dx=Math.cos(yaw),dz=Math.sin(yaw),tip=h*(.74+random()*.35);
        bladePositions.push(x+dz*w,.083,z-dx*w,x-dz*w,.083,z+dx*w,
          x+dx*lean,.08+tip,z+dz*lean);
        for(const tint of [.80,.98,1.16])bladeColors.push(pigment.r*tint,pigment.g*tint,pigment.b*tint);
      }
      if(i%7===0){
        box(x,.08+h*.52,z,.022,h,.023,'#628261');
        const blossom=i%14===0?'#fff2d4':'#e5b871';
        for(let petal=0;petal<4;petal++){
          const a=angle+petal*Math.PI/2;
          item('rock',blossom,[x+.048*Math.cos(a),.09+h,z+.048*Math.sin(a)],[.088,.039,.076],[0,a,0]);
        }
        item('rock','#edb344',[x,.102+h,z],[.060,.043,.060]);
      }
    }
  }
  const blades=new THREE.BufferGeometry();
  blades.setAttribute('position',new THREE.Float32BufferAttribute(bladePositions,3));
  blades.setAttribute('color',new THREE.Float32BufferAttribute(bladeColors,3));
  scene.add(new THREE.Mesh(blades,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide})));
  for(const [cx,cz,scale] of [[-16.6,5.5,.85],[-11.6,5.9,.72],[-3.70,6.9,1.04],[4.2,7.75,.73],
    [-19.85,.23,1.4],[6.7,-7.9,.79],[34.5,-1.55,1.2],[25.3,-11.4,.90]]){
    item('rock','#8c9c8c',[cx,.12+scale*.11,cz],[scale,.48*scale,scale*.72],[.22,random()*2,.25]);
    item('rock','#acae94',[cx+scale*.49,.15,cz+.13],[scale*.45,.32*scale,.38*scale],[.2,random()*3,-.15]);
  }
}

export function addCoastalEnvironment(scene,item,box) {
  addSky(scene);
  const map=addWater(scene);
  addHeadland(scene,-59,-66,90,10,12.6,172,true);
  addHeadland(scene,31,-73,108,12,16.7,183,true);
  addHeadland(scene,99,-56,78,12,13.9,272,true);
  addHeadland(scene,-27,-37,32,7,5.9,51);
  addHeadland(scene,17,-44,30,7.8,7.5,219);
  addHeadland(scene,57,-36,26,6.8,6.4,126);
  addHeadland(scene,83,-19,26,7,6.2,265);
  addHeadland(scene,-51,-16,17,5,4.2,73);
  addBankDetails(scene,item,box);
  return (time,reducedMotion)=>{
    map.offset.x=reducedMotion?0:time*.00029;
  };
}
