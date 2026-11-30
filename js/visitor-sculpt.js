import * as THREE from '../vendor/three.module.js';

const TAU=Math.PI*2;

// Cubic sections follow a continuous surface, including the centre line and radius.
function interpolate(rows,index,t,column) {
  const a=rows[Math.max(0,index-1)][column],b=rows[index][column];
  const c=rows[index+1][column],d=rows[Math.min(rows.length-1,index+2)][column];
  const m0=(c-a)*.5,m1=(d-b)*.5;
  return (2*t*t*t-3*t*t+1)*b+(t*t*t-2*t*t+t)*m0+
    (-2*t*t*t+3*t*t)*c+(t*t*t-t*t)*m1;
}

function ringMesh(rowCount,sides,vertex) {
  const pos=[],uv=[],indices=[],tints=[];
  for(let i=0;i<=rowCount;i++)for(let j=0;j<=sides;j++){
    const [x,y,z,v,color]=vertex(i/rowCount,(j/sides-.5)*TAU);
    pos.push(x,y,z);uv.push(j/sides,v);
    if(color)tints.push(color.r,color.g,color.b);
  }
  for(let i=0;i<rowCount;i++)for(let j=0;j<sides;j++){
    const a=i*(sides+1)+j,b=a+1,c=b+sides+1,d=a+sides+1;
    indices.push(a,b,c,a,c,d);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  if(tints.length)g.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));
  g.setIndex(indices);g.computeVertexNormals();
  const n=g.attributes.normal;
  const av=new THREE.Vector3(),bv=new THREE.Vector3();
  for(let i=0;i<=rowCount;i++){
    const a=i*(sides+1),b=a+sides;
    av.fromBufferAttribute(n,a);bv.fromBufferAttribute(n,b);av.add(bv).normalize();
    n.setXYZ(a,av.x,av.y,av.z);n.setXYZ(b,av.x,av.y,av.z);
  }
  return g;
}

// Each section is [height, half width, half depth, forward offset, lateral offset].
export function loft(profile,options={}) {
  const rows=profile.map(([y,rx,rz,z=0,x=0])=>[y,rx,rz,z,x]);
  const power=options.power??1,sides=options.sides??28,steps=options.steps??3;
  const low=rows[0][0],height=rows.at(-1)[0]-low;
  return ringMesh((rows.length-1)*steps,sides,(t,angle)=>{
    const row=t*(rows.length-1),i=Math.min(rows.length-2,Math.floor(row)),s=row-i;
    const y=THREE.MathUtils.lerp(rows[i][0],rows[i+1][0],s);
    const rx=Math.max(.0005,interpolate(rows,i,s,1)),rz=Math.max(.0005,interpolate(rows,i,s,2));
    const cx=interpolate(rows,i,s,4),cz=interpolate(rows,i,s,3);
    const sin=Math.sin(angle),cos=Math.cos(angle);
    const rib=options.rib?options.rib(angle,(y-low)/height):1;
    const v=(y-low)/height;
    const relief=options.relief?options.relief(angle,v):0;
    return [cx+rx*Math.sign(sin)*Math.abs(sin)**power*rib,y,
      cz+rz*Math.sign(cos)*Math.abs(cos)**power*rib+relief,v];
  });
}

// A tapered sweep uses [x,y,z, transverse radius, thickness] along its spine.
export function sweep(rows,{axis=[1,0,0],sides=14,steps=3,shade}={}) {
  const reference=new THREE.Vector3(...axis);
  const tangent=new THREE.Vector3(),across=new THREE.Vector3(),depth=new THREE.Vector3();
  const stations=[];
  const segments=(rows.length-1)*steps;
  for(let j=0;j<=segments;j++){
    const row=j/steps,i=Math.min(rows.length-2,Math.floor(row)),t=row-i;
    stations.push(Array.from({length:5},(_,n)=>interpolate(rows,i,t,n)));
  }
  const pigment=new THREE.Color();
  return ringMesh(segments,sides,(t,angle)=>{
    const i=Math.round(t*segments),p=stations[i];
    const before=stations[Math.max(0,i-1)],after=stations[Math.min(segments,i+1)];
    tangent.set(after[0]-before[0],after[1]-before[1],after[2]-before[2]).normalize();
    across.copy(reference).addScaledVector(tangent,-reference.dot(tangent));
    if(across.lengthSq()<.001)across.set(0,1,0).addScaledVector(tangent,-tangent.y);
    across.normalize();depth.crossVectors(across,tangent).normalize();
    const a=Math.sin(angle)*Math.max(.0005,p[3]),b=Math.cos(angle)*Math.max(.0005,p[4]);
    return [p[0]+a*across.x+b*depth.x,p[1]+a*across.y+b*depth.y,
      p[2]+a*across.z+b*depth.z,t,shade?pigment.set(shade(t,angle)):null];
  });
}

export function line(points,radius) {
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  return new THREE.TubeGeometry(curve,Math.max(8,points.length*4),radius,6,false);
}

export function paint(base,draw) {
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;
  const c=canvas.getContext('2d');c.scale(.512,.512);
  c.fillStyle=base;c.fillRect(0,0,1000,1000);
  c.lineJoin='round';c.lineCap='round'; draw(c);
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=2;return texture;
}

export function oval(c,x,y,rx,ry,color,tilt=0) {
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,tilt,0,TAU);c.fill();
}

export function stroke(c,color,width,points) {
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=6)c.bezierCurveTo(...points.slice(i,i+6));
  c.stroke();
}

export function brightEye(c,x,y,rx,ry,iris='#714934',tilt=0) {
  c.save();c.translate(x,y);c.rotate(tilt);
  oval(c,0,0,rx,ry,'#302b30');
  const glass=c.createLinearGradient(0,-ry,0,ry);
  glass.addColorStop(0,'#29262d');glass.addColorStop(.57,'#3b3035');glass.addColorStop(1,iris);
  oval(c,0,ry*.035,rx*.82,ry*.87,glass);
  oval(c,-rx*.27,-ry*.34,rx*.31,ry*.24,'#fff9ed');
  oval(c,rx*.34,ry*.40,rx*.14,ry*.10,'#e8d8c0');c.restore();
}

// One indexed mesh per painted area, and one for all solid-colour details.
// All normals are smooth and every rigid part is baked once at construction.
export function sculpt() {
  const groups=new Map(),model=new THREE.Group();
  function piece(geometry,color,{at=[0,0,0],rotate=[0,0,0],scale=[1,1,1],map=null}={}) {
    const key=map??'solid';
    if(!groups.has(key))groups.set(key,{map,positions:[],normals:[],colors:[],uvs:[],indices:[]});
    const batch=groups.get(key),offset=batch.positions.length/3,rgb=new THREE.Color(color);
    const rotation=new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotate));
    geometry.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at),rotation,new THREE.Vector3(...scale)));
    const {position,normal,uv,color:vertexColor}=geometry.attributes;
    for(let i=0;i<position.count;i++){
      batch.positions.push(position.getX(i),position.getY(i),position.getZ(i));
      batch.normals.push(normal.getX(i),normal.getY(i),normal.getZ(i));
      batch.uvs.push(uv?uv.getX(i):0,uv?uv.getY(i):0);
      batch.colors.push(rgb.r*(vertexColor?vertexColor.getX(i):1),rgb.g*(vertexColor?vertexColor.getY(i):1),
        rgb.b*(vertexColor?vertexColor.getZ(i):1));
    }
    if(geometry.index){for(const i of geometry.index.array)batch.indices.push(offset+i);}
    else for(let i=0;i<position.count;i++)batch.indices.push(offset+i);
    geometry.dispose();
  }
  function egg(color,x,y,z,w,h,d,rx=0,ry=0,rz=0,detail=12){
    piece(new THREE.SphereGeometry(1,detail,Math.max(7,Math.ceil(detail*.66))),color,
      {at:[x,y,z],scale:[w/2,h/2,d/2],rotate:[rx,ry,rz]});
  }
  function finish(){
    for(const batch of groups.values()){
      const g=new THREE.BufferGeometry();
      for(const [key,values,n] of [['position',batch.positions,3],['normal',batch.normals,3],
        ['color',batch.colors,3],['uv',batch.uvs,2]])g.setAttribute(key,new THREE.Float32BufferAttribute(values,n));
      g.setIndex(batch.indices);
      const mat=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,
        map:batch.map,roughness:.81,metalness:0});
      const mesh=new THREE.Mesh(g,mat);mesh.castShadow=true;mesh.receiveShadow=true;model.add(mesh);
    }
    groups.clear();return model;
  }
  return {piece,egg,finish};
}
