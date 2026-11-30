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
      horizon: { value: new THREE.Color('#fae5c7') },
      haze: { value: new THREE.Color('#d2e4df') },
      zenith: { value: new THREE.Color('#78adc9') },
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
        vec3 color = mix(low, zenith, 1.0-exp(-max(d.y+.025,0.0)*3.9));
        gl_FragColor = vec4(color, 1.);
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(223, 32, 14), material);
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  scene.add(sky);

  // Build thin, tapering banks from overlapping washes. Each bank has its own profile.
  const random = seededRandom(4143);
  const cloudMaterials = Array.from({ length: 3 }, () => {
    const sheet = document.createElement('canvas');
    sheet.width = 256; sheet.height = 64;
    const paint = sheet.getContext('2d');
    for (let i = 0; i < 34; i++) {
      const t = random();
      const envelope = Math.sin(Math.PI*t);
      const x = 24 + 208*t, y = 43 - envelope*(8+random()*16);
      paint.save();
      paint.translate(x,y); paint.scale(11+random()*15+envelope*13, 2+envelope*(4+random()*8));
      const wash = paint.createRadialGradient(-.10,-.18,.03,0,0,1);
      wash.addColorStop(0,'rgba(255,248,226,.61)');
      wash.addColorStop(.65,'rgba(250,244,228,.46)');
      wash.addColorStop(.87,'rgba(242,239,221,.18)');
      wash.addColorStop(1,'rgba(226,236,225,0)');
      paint.fillStyle=wash;paint.fillRect(-1,-1,2,2);paint.restore();
    }
    const texture = new THREE.CanvasTexture(sheet);
    texture.colorSpace = THREE.SRGBColorSpace;
    return new THREE.SpriteMaterial({map:texture,transparent:true,opacity:.72,fog:false,depthWrite:false,toneMapped:false});
  });
  const banks=[[-76,13,-88,38,7],[-36,22,-105,51,10],[4,10,-88,24,5],
    [39,16,-98,47,11],[84,15,-67,34,6],[104,12,-35,27,5],[-104,11,-21,33,8]];
  for (const [i,[x,y,z,w,h]] of banks.entries()) {
    const cloud = new THREE.Sprite(cloudMaterials[i%cloudMaterials.length]);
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
    for(let i=0;i<105;i++){
      const x=random()*512,y=random()*512,rx=16+random()*63,ry=9+random()*24;
      const tint=i%3?'102,139,104':'229,194,127';
      for(const ox of [0,-512,512])for(const oy of [0,-512,512]){
        if(x+ox+rx<0||x+ox-rx>512||y+oy+ry<0||y+oy-ry>512)continue;
        paint.save();paint.translate(x+ox,y+oy);paint.rotate(-.17);paint.scale(rx,ry);
        const wash=paint.createRadialGradient(0,0,.02,0,0,1);
        wash.addColorStop(0,'rgba('+tint+',.19)');wash.addColorStop(1,'rgba('+tint+',0)');
        paint.fillStyle=wash;paint.fillRect(-1,-1,2,2);paint.restore();
      }
    }
  }
  for(let i=0;i<(grass?1900:11500);i++){
    const x=random()*512,y=random()*512;
    if(grass){
      paint.strokeStyle=i%3?'rgba(98,124,77,.17)':'rgba(232,224,170,.25)';
      paint.lineWidth=.6+random()*.6;
      const lean=1+random()*2.4,run=1.2+random()*3.4;
      paint.beginPath();paint.moveTo(x,y);paint.quadraticCurveTo(x+lean*.7,y-run*.28,x+lean,y-run);paint.stroke();
    }else{
      paint.fillStyle=i%3?'rgba(80,97,111,.25)':'rgba(255,250,237,.71)';
      paint.fillRect(x,y,.7+random()*2.2,.65+random()*1.30);
    }
  }
  const map=new THREE.CanvasTexture(sheet);map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.setScalar(grass?.085:.25);
  map.minFilter=THREE.LinearMipmapLinearFilter;map.anisotropy=4;return map;
}

// Encode the derivatives of a periodic height field in RG. Linear mip levels
// average away sub-pixel slopes and prevent distant wave crests from sparkling.
function rippleTexture() {
  const size=256, pixels=new Uint8Array(size*size*4);
  const waves=[
    [1,2,.36,1.28],[-1,3,.28,2.40],[2,5,.20,.5],[-3,7,.14,1.52],
    [3,11,.10,2.85],[-4,15,.075,4.02],[6,19,.055,3.63],[-5,26,.04,.88],
  ];
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    let sx=0,sz=0,height=0;
    for(const [kx,kz,weight,offset] of waves){
      const phase=TAU*(kx*x+kz*y)/size+offset;
      const slope=weight*Math.cos(phase)/Math.hypot(kx,kz);
      sx+=kx*slope;sz+=kz*slope;height+=weight*Math.sin(phase);
    }
    const i=4*(y*size+x);
    pixels[i]=THREE.MathUtils.clamp(Math.round(128+sx*190),0,255);
    pixels[i+1]=THREE.MathUtils.clamp(Math.round(128+sz*100),0,255);
    pixels[i+2]=THREE.MathUtils.clamp(Math.round(128+height*99),0,255);
    pixels[i+3]=255;
  }
  const map=new THREE.DataTexture(pixels,size,size);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true;
  return map;
}

function addWater(scene) {
  const geometry = new THREE.PlaneGeometry(360,324,96,84);
  geometry.rotateX(-Math.PI/2);
  const positions = geometry.attributes.position;
  const colors = [];
  const shallow = new THREE.Color('#7cc9b8'), mid = new THREE.Color('#379aaa');
  const deep = new THREE.Color('#427e9b'), color = new THREE.Color();
  for (let i=0; i<positions.count; i++) {
    const x = positions.getX(i), z = positions.getZ(i);
    const main = Math.hypot((x+5.7)/22.5,(z+.4)/11.5);
    const studio = Math.hypot((x-30)/10,(z+7)/10);
    const edge = Math.min(main,studio) + .07*Math.sin(x*.31+z*.20);
    color.copy(shallow).lerp(mid,THREE.MathUtils.smoothstep(edge,.85,1.88));
    color.lerp(deep,THREE.MathUtils.smoothstep(edge,1.72,4.3));
    colors.push(color.r,color.g,color.b);
  }
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const clock={value:0};
  const material=new THREE.MeshBasicMaterial({vertexColors:true,map:rippleTexture()});
  material.onBeforeCompile=shader=>{
    shader.uniforms.coastalTime=clock;
    shader.vertexShader=shader.vertexShader.replace('#include <common>',
      '#include <common>\nvarying vec2 waterSurface;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nwaterSurface=position.xz;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',
      '#include <common>\nvarying vec2 waterSurface;\nuniform float coastalTime;')
      .replace('#include <map_fragment>', '')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 p=waterSurface;
        vec2 swellUV=vec2(p.x*.072+p.y*.013, p.y*.087-p.x*.012);
        vec2 chopUV=vec2(p.x*.156-p.y*.039, p.y*.193+p.x*.041);
        swellUV.y+=.094*sin(p.x*.18+p.y*.074);
        chopUV.x+=.117*sin(p.y*.21-p.x*.09);
        vec3 swell=texture2D(map,swellUV+coastalTime*vec2(.007,-.009)).rgb*2.-1.;
        vec3 chop=texture2D(map,chopUV+vec2(.32,.67)+coastalTime*vec2(.005,-.016)).rgb*2.-1.;
        vec2 slope=swell.rg*.72+chop.rg*.28;
        vec3 normal=normalize(vec3(slope.x*.19,1.,slope.y*.22));
        vec3 viewRay=normalize(cameraPosition-vec3(p.x,-.92,p.y));
        if(isOrthographic) viewRay=normalize(vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]));
        float grazing=pow(1.-clamp(dot(normal,viewRay),0.,1.),3.);
        float footprint=max(length(dFdx(p)),length(dFdy(p)));
        float detail=1.-smoothstep(.22,1.05,footprint);
        float shelf=smoothstep(.08,.20,diffuseColor.r);
        float caustic=(1.-smoothstep(.03,.21,abs(chop.b+swell.b*.6)))*(.5+.5*swell.r);
        float crest=smoothstep(.25,.67,slope.y+slope.x*.25)*smoothstep(-.2,.60,chop.b);
        diffuseColor.rgb*=1.+slope.y*.145-slope.x*.035+swell.b*.038;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.57,.75,.77),grazing*.31);
        diffuseColor.rgb+=vec3(.12,.14,.12)*crest*(.36+.64*detail);
        diffuseColor.rgb+=vec3(.017,.026,.020)*shelf*caustic*detail;
      `);
  };
  const ocean=new THREE.Mesh(geometry,material);ocean.position.y=waterline;scene.add(ocean);
  return clock;
}

// Share vertices between slopes. Light then follows the ridge and its valleys
// continuously, and the nearer headlands can carry darker tree-filled gullies.
function addHeadland(scene,x,z,length,depth,height,seed,far=false) {
  const random=seededRandom(seed), verts=[], colors=[], indices=[];
  const segments=far?58:44;
  const bands=[0,.04,.10,.18,.29,.40,.49,.58,.68,.79,.89,1];
  const stride=bands.length;
  const phase=random()*TAU;
  const peaks=Array.from({length:3},(_,i)=>({
    centre: .11+i*.30+random()*.18,
    width: .09+random()*.15,
    height: .24+random()*.36,
  }));
  for(let i=0;i<=segments;i++){
    const t=i/segments;
    const tip=Math.sin(t*Math.PI)**.66;
    const shore=tip*depth*(.76+.12*Math.sin(t*12+phase)+.07*Math.sin(t*25-phase));
    const spine=.51+.07*Math.sin(t*12.6+phase);
    let ridge=.22+.047*Math.sin(t*24+phase)+.030*Math.sin(t*43-phase)+.015*Math.sin(t*68+phase);
    for(const peak of peaks){
      const offset=(t-peak.centre)/peak.width;
      ridge+=peak.height*Math.exp(-offset*offset);
    }
    for(let j=0;j<stride;j++){
      const s=bands[j];
      const front=s<spine;
      const flank=front?s/spine:(1-s)/(1-spine);
      const profile=Math.sin(flank*Math.PI/2)**(front?1.3:1.09);
      const folds=.15*Math.sin(t*31+s*6+phase)+.055*Math.cos(53*t-5*s+phase);
      const spur=folds*Math.sin(s*Math.PI);
      const elevation=(ridge*profile+spur)*height*tip;
      verts.push(x+(t-.5)*length,waterline-.21+elevation,z+shore*(.94-1.98*s));
      if(i>0&&j>0){
        const d=i*stride+j,a=d-stride-1,b=d-1,c=d-stride;
        indices.push(a,b,d,a,d,c);
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  const normals=geometry.attributes.normal;
  const timberColor=new THREE.Color(far?'#90a6a3':'#7b9483');
  const summit=new THREE.Color(far?'#acb7b2':'#abb09a');
  const coast=new THREE.Color(far?'#aab6ab':'#c5bea3');
  const cool=new THREE.Color(far?'#789398':'#59766f');
  const tint=new THREE.Color(),normal=new THREE.Vector3();
  const light=new THREE.Vector3(-.49,.72,.49).normalize();
  for(let i=0;i<normals.count;i++){
    normal.fromBufferAttribute(normals,i);
    const px=verts[i*3], elevation=verts[i*3+1]-waterline, pz=verts[i*3+2];
    const s=bands[i%stride];
    const grit=Math.sin(px*.42+pz*.31)*.5+.5;
    const rock=THREE.MathUtils.smoothstep(elevation/height+grit*.09,.46,1.04);
    const shade=1-THREE.MathUtils.smoothstep(normal.dot(light),.25,.97);
    tint.copy(timberColor).lerp(summit,rock).lerp(cool,shade*(far?.56:.76));
    const shore=1-THREE.MathUtils.smoothstep(Math.min(s,1-s),.018,.12);
    tint.lerp(coast,shore*(far?.38:.75));
    tint.multiplyScalar(1-shade*(far?.06:.13));
    colors.push(tint.r,tint.g,tint.b);
  }
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  scene.add(new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({vertexColors:true})));
  if(!far){
    const count=74;
    const needles=new THREE.LatheGeometry([
      new THREE.Vector2(.11,0),new THREE.Vector2(.37,.14),new THREE.Vector2(.18,.44),
      new THREE.Vector2(.27,.41),new THREE.Vector2(.11,.71),new THREE.Vector2(.16,.67),
      new THREE.Vector2(.012,1),
    ],6);
    const trees=new THREE.InstancedMesh(needles,new THREE.MeshBasicMaterial(),count);
    const forest=new THREE.Color('#6b8677'),sunlit=new THREE.Color('#8b9c82');
    const stamp=new THREE.Object3D(),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
    const groves=Array.from({length:6},()=>.11+.78*random());
    for(let i=0;i<count;i++){
      const col=THREE.MathUtils.clamp(Math.floor((groves[i%groves.length]+(random()-.5)*.13)*segments),1,segments-2);
      const j=2+Math.floor(random()*3), index=col*stride+j;
      const u=random(),v=random()*u;
      a.fromArray(verts,index*3);b.fromArray(verts,(index+stride)*3);c.fromArray(verts,(index+stride+1)*3);
      const h=.25+random()**.8*.80;
      stamp.position.copy(a).multiplyScalar(1-u).addScaledVector(b,u-v).addScaledVector(c,v);
      stamp.position.y-=h*.07;
      stamp.scale.set(h*.80,h,h*.84);stamp.rotation.y=random()*TAU;
      stamp.updateMatrix();trees.setMatrixAt(i,stamp.matrix);
      trees.setColorAt(i,tint.copy(forest).lerp(sunlit,random()*.65));
    }
    scene.add(trees);
  }
}

function addBankDetails(scene,item,box) {
  const random=seededRandom(1608);
  // Leave the carriageway and parking bays clear. Dense tufts sit on the bank.
  const patches=[[-17,3.94,1.2,.52],[-13.5,4.95,1.8,.49],[-10.0,5.4,1.05,.53],
    [-6.2,5.8,1.32,.38],[-2.5,6.0,1.25,.36],[3.7,7.5,1.08,.24],
    [-7.6,-3.37,.86,.34],[-3.28,-3.4,1.2,.45],[1.4,-4.2,1.85,.61],
    [6.2,-3.4,.9,.32],[30.2,-1.82,1.85,.41],[33.5,-2.02,.92,.3]];
  const leaves=['#719268','#819961','#a6ad72','#81996e'].map(c=>new THREE.Color(c));
  const bladePositions=[],bladeColors=[];
  for(const [cx,cz,rx,rz] of patches){
    const dense=25+Math.floor(random()*13), basal=.80+random()*.36;
    const wind=.3+random()*.6, flowerPatch=random()>.38;
    for(let i=0;i<dense;i++){
      const angle=TAU*random(),r=Math.sqrt(random());
      const x=cx+rx*r*Math.cos(angle),z=cz+rz*r*Math.sin(angle);
      const h=(.16+random()*.24)*basal*(1.14-.35*r),pigment=leaves[Math.floor(random()*leaves.length)];
      const stems=3+Math.floor(random()*2);
      for(let k=0;k<stems;k++){
        const yaw=angle+k*2.21,w=.018+random()*.018,lean=.055+random()*.090;
        const dx=Math.cos(yaw),dz=Math.sin(yaw),tip=h*(.74+random()*.35);
        const baseA=[x+dz*w,.083,z-dx*w],baseB=[x-dz*w,.083,z+dx*w];
        const elbow=[x+dx*lean*.22+wind*.018,.083+tip*.49,z+dz*lean*.22];
        const midA=[elbow[0]+dz*w*.53,elbow[1],elbow[2]-dx*w*.53];
        const midB=[elbow[0]-dz*w*.53,elbow[1],elbow[2]+dx*w*.53];
        const end=[x+dx*lean+wind*.05,.083+tip,z+dz*lean+.024];
        bladePositions.push(...baseA,...baseB,...midA,...midA,...baseB,...midB,...midA,...midB,...end);
        for(const shade of [.75,.76,.96,.96,.76,.94,.96,.94,1.16]){
          bladeColors.push(pigment.r*shade,pigment.g*shade,pigment.b*shade);
        }
      }
      if(flowerPatch&&random()<.12){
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
  const waterTime=addWater(scene);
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
    waterTime.value=reducedMotion?0:time;
  };
}
