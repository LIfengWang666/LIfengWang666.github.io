import * as THREE from '../vendor/three.module.js';
import {makePikachu,makeBulbasaur,makeEevee} from './visitor-land.js?v=coastal-exhibits-5';
import {makeLapras,makePsyduck} from './visitor-water.js?v=coastal-exhibits-5';

function footprintTexture(){
  const c=document.createElement('canvas');c.width=96;c.height=96;
  const ctx=c.getContext('2d');
  const g=ctx.createRadialGradient(48,48,7,48,48,47);
  g.addColorStop(0,'rgba(43,53,47,.62)');g.addColorStop(.37,'rgba(43,53,47,.39)');
  g.addColorStop(.69,'rgba(43,53,47,.17)');g.addColorStop(1,'rgba(43,53,47,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,96,96);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}

function wakes(group,material,x,z,rotation,width,length){
  const positions=[];
  for(const [radius,start,end] of [[1,.13,1.89],[1,2.24,3.45],[1,3.9,5.97],
    [1.16,.48,1.44],[1.18,3.12,3.89],[1.22,4.22,5.4]]){
    const n=Math.ceil((end-start)*12);
    for(let i=0;i<n;i++){
      const a=start+(end-start)*i/n,b=start+(end-start)*(i+1)/n;
      function xyz(angle,k){
        const dx=Math.sin(angle)*width*(radius+k),dz=Math.cos(angle)*length*(radius+k);
        return [x+dx*Math.cos(rotation)+dz*Math.sin(rotation),-.895,
          z+dz*Math.cos(rotation)-dx*Math.sin(rotation)];
      }
      const ha=.009*(.22+.78*Math.sin(Math.PI*i/n)),hb=.009*(.22+.78*Math.sin(Math.PI*(i+1)/n));
      const p=xyz(a,-ha),q=xyz(a,ha),r=xyz(b,hb),s=xyz(b,-hb);
      positions.push(...p,...q,...r,...p,...r,...s);
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  group.add(new THREE.Mesh(g,material));
}

export function addCoastalVisitors(scene) {
  const shade=new THREE.MeshBasicMaterial({map:footprintTexture(),transparent:true,opacity:.46,depthWrite:false});
  const waterline=new THREE.MeshBasicMaterial({color:0xb8e7db,transparent:true,opacity:.67,
    side:THREE.DoubleSide,depthWrite:false});
  const flat=new THREE.PlaneGeometry(1,1);flat.rotateX(-Math.PI/2);
  const waterVisitors=[];
  const sites=[
    [makePikachu,-7.8,.084,4.03,1.15,-.64,1.18,.85],
    [makeLapras,20.2,-.92,1.60,1.60,-1.57,1.53,2.31],
    [makeBulbasaur,-2.3,.084,-2.8,1.39,-.33,1.68,2.09],
    [makePsyduck,12.0,-.92,5.6,1.42,-.66,.66,.72],
    [makeEevee,31.0,.08,-1.5,1.24,-.54,1.18,1.31],
  ];
  for(const [build,x,y,z,size,yaw,w,l] of sites){
    const model=build();model.name=build.name.replace('make','');
    model.position.set(x,y,z);model.scale.setScalar(size);model.rotation.y=yaw;scene.add(model);
    if(y<0){
      wakes(scene,waterline,x,z,yaw,w,l);
      waterVisitors.push([model,y,x*.7]);
    }else{
      const shadow=new THREE.Mesh(flat,shade);
      shadow.scale.set(w,1,l);shadow.rotation.y=yaw;shadow.position.set(x,y+.009,z);
      shadow.renderOrder=1;scene.add(shadow);
    }
  }
  return function updateVisitors(time,reducedMotion){
    for(const [model,level,phase] of waterVisitors){
      model.position.y=level+(reducedMotion?0:.018*Math.sin(time*1.16+phase));
      model.rotation.z=reducedMotion?0:.007*Math.sin(time*.9+phase);
    }
  };
}
