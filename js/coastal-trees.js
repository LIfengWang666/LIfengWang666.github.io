import * as THREE from '../vendor/three.module.js';

// A shared canopy with broad lobes; the smaller clusters in each tree vary its silhouette.
export function broadleafCrown() {
  const geometry=new THREE.IcosahedronGeometry(.5,3);
  const positions=geometry.attributes.position, normals=geometry.attributes.normal;
  const colors=[], color=new THREE.Color();
  const normal=new THREE.Vector3(), gradient=new THREE.Vector3();
  for(let i=0;i<positions.count;i++) {
    const x=positions.getX(i)*2,y=positions.getY(i)*2,z=positions.getZ(i)*2;
    const a=7*x+3*z,b=6*y-2*z,c=12*z+3*x+2*y;
    const lobe=Math.sin(a)*Math.cos(b)+.55*Math.sin(c);
    const radius=.5+.036*lobe;
    positions.setXYZ(i,x*radius,y*radius,z*radius);
    const tint=.88+.095*y+.061*lobe;
    color.setRGB(tint,Math.min(1,tint+.018),tint-.015);
    colors.push(color.r,color.g,color.b);
    normal.set(x,y,z);
    gradient.set(7*Math.cos(a)*Math.cos(b)+1.65*Math.cos(c),
      -6*Math.sin(a)*Math.sin(b)+1.10*Math.cos(c),
      3*Math.cos(a)*Math.cos(b)+2*Math.sin(a)*Math.sin(b)+6.60*Math.cos(c));
    gradient.addScaledVector(normal,-gradient.dot(normal));
    normal.addScaledVector(gradient,-.036/radius).normalize();
    normals.setXYZ(i,normal.x,normal.y,normal.z);
  }
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  return geometry;
}

// Each whorl sags near its tips. Broken silhouettes show through the gaps between whorls.
export function pineCanopy() {
  const positions=[],colors=[],indices=[];
  const around=32, levels=6;
  for(let layer=0;layer<levels;layer++){
    const t=layer/(levels-1);
    const bottom=-.49+t*.76, width=.51*(1-t*.78), height=.48-t*.18;
    const start=positions.length/3;
    const turn=layer*.94;
    for(const [level,radius,tint] of [[0,.39,.62],[.075,.87,.72],[.20,1,.82],[.40,.80,.91],[.63,.51,.98],[1,.025,1]]){
      for(let j=0;j<around;j++){
        const a=2*Math.PI*j/around+turn;
        const tips=(1+Math.cos(7*(a-turn)))*.5;
        const tipScale=Math.sin(Math.PI*Math.sqrt(level));
        const uneven=Math.sin(a*3+layer)*.06+.04*Math.cos(a*4.0+.3);
        const r=width*radius*(.84+.23*tips+uneven);
        const y=bottom+level*height-tipScale*width*(.11*tips+.04*Math.cos(3*a));
        positions.push(r*Math.cos(a),y,r*Math.sin(a));
        const shade=tint+.05*tips;
        colors.push(shade*.97,shade,shade*.96);
      }
    }
    for(let row=0;row<5;row++)for(let j=0;j<around;j++){
      const a=start+row*around+j,b=start+row*around+(j+1)%around;
      indices.push(a,a+around,b,b,a+around,b+around);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
