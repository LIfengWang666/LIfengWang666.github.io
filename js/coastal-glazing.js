import * as THREE from '../vendor/three.module.js';

// The window bank shares one reflection, so the horizon continues across the mullions.
export function coastalGlazing(panes, anisotropy) {
  const sheet=document.createElement('canvas');
  sheet.width=1024;sheet.height=256;
  const ctx=sheet.getContext('2d');
  const sky=ctx.createLinearGradient(0,0,0,256);
  sky.addColorStop(0,'#608c9e');sky.addColorStop(.42,'#8faeb1');
  sky.addColorStop(.59,'#b9c8ba');sky.addColorStop(.61,'#8fa8a2');
  sky.addColorStop(1,'#426267');
  ctx.fillStyle=sky;ctx.fillRect(0,0,1024,256);
  for(const [height,color,offset] of [[142,'#839c9c',2],[164,'#597879',6]]){
    ctx.beginPath();ctx.moveTo(0,256);
    for(let x=0;x<=1024;x+=4){
      const y=height+12*Math.sin(x*.009+offset)+6*Math.cos(x*.028)+2*Math.sin(x*.069+offset);
      ctx.lineTo(x,y);
    }
    ctx.lineTo(1024,256);ctx.fillStyle=color;ctx.fill();
  }
  const overhang=ctx.createLinearGradient(0,0,0,85);
  overhang.addColorStop(0,'rgba(13,36,44,.40)');overhang.addColorStop(1,'rgba(13,36,44,0)');
  ctx.fillStyle=overhang;ctx.fillRect(0,0,1024,85);
  const map=new THREE.CanvasTexture(sheet);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=anisotropy;
  const material=new THREE.MeshStandardMaterial({map,roughness:.29,metalness:.10});
  const coordinates=[],uv=[],indices=[];
  const left=Math.min(...panes.map(p=>p[0]-p[3]/2)),right=Math.max(...panes.map(p=>p[0]+p[3]/2));
  for(const [x,y,z,w,h] of panes){
    const first=coordinates.length/3;
    const x0=x-w*.5,x1=x+w*.5;
    coordinates.push(x0,y-h*.5,z,x1,y-h*.5,z,x1,y+h*.5,z,x0,y+h*.5,z);
    const u0=(x0-left)/(right-left),u1=(x1-left)/(right-left);
    uv.push(u0,0,u1,0,u1,1,u0,1);
    indices.push(first,first+1,first+2,first,first+2,first+3);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(coordinates,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  const windows=new THREE.Mesh(geometry,material);
  windows.receiveShadow=true;
  return windows;
}
