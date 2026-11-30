import * as THREE from '../vendor/three.module.js';

const enamel='#244b52', frame='#284249', bronze='#b18b53';
const timber='#b9885f', cream='#ebe1c9', steel='#839396';

function paintedSurface(scene, x,y,z,w,h, width,height, paint, anisotropy, glow=0) {
  const sheet=document.createElement('canvas');sheet.width=width;sheet.height=height;
  paint(sheet.getContext('2d'),width,height);
  const map=new THREE.CanvasTexture(sheet);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=anisotropy;
  const material=new THREE.MeshStandardMaterial({map,roughness:.66,
    emissive:0xffffff,emissiveMap:map,emissiveIntensity:glow});
  const face=new THREE.Mesh(new THREE.PlaneGeometry(w,h),material);
  face.position.set(x,y,z);face.receiveShadow=true;
  scene.add(face);
}

function labSign(c,w,h) {
  c.fillStyle=enamel;c.fillRect(0,0,w,h);
  c.strokeStyle='#a98d56';c.lineWidth=4;c.strokeRect(11,11,w-22,h-22);
  c.fillStyle='#b8a67e';
  for(const x of [29,w-29])for(const y of [28,h-28]){
    c.beginPath();c.arc(x,y,5,0,2*Math.PI);c.fill();
  }
  c.font='bold 119px Arial, sans-serif';c.fillStyle='#fff0cf';
  c.textAlign='center';c.textBaseline='middle';c.fillText('RADAR LAB',w*.5,h*.53);
  c.fillStyle='#bea271';c.fillRect(98,h*.50,170,3);c.fillRect(w-268,h*.50,170,3);
}

// A clean working sketch based on the phase-first note on the author's board.
// The original photograph remains available in the laboratory exhibit.
function whiteboard(c,w,h) {
  c.fillStyle='#e4e6da';c.fillRect(0,0,w,h);
  c.lineCap='round';c.lineJoin='round';
  c.fillStyle='#344c50';c.font='italic 48px "Segoe Print",Georgia,serif';
  c.fillText('Take phase first.',38,77);
  c.strokeStyle='#ae6956';c.lineWidth=3;c.beginPath();c.moveTo(42,91);
  c.quadraticCurveTo(200,96,417,89);c.stroke();
  c.fillStyle='#415a62';c.font='italic 46px Georgia,serif';c.fillText('y(t) = A(θ)s(t) + n(t)',42,166);
  c.lineWidth=4;c.strokeStyle='#60787a';c.beginPath();
  c.moveTo(549,61);c.lineTo(549,183);c.lineTo(898,183);c.stroke();
  c.strokeStyle='#b36350';c.beginPath();c.moveTo(551,177);
  c.bezierCurveTo(613,177,614,175,624,139);c.bezierCurveTo(631,101,636,72,645,126);
  c.bezierCurveTo(655,180,662,176,718,177);c.bezierCurveTo(738,177,746,91,755,85);
  c.bezierCurveTo(764,78,766,175,790,176);c.lineTo(888,176);c.stroke();
  c.strokeStyle='#6d8584';c.lineWidth=3;c.beginPath();c.moveTo(52,262);c.lineTo(392,262);c.stroke();
  for(let i=0;i<6;i++){
    const x=75+i*59;
    c.beginPath();c.moveTo(x,248);c.lineTo(x,222);c.moveTo(x-7,215);c.lineTo(x,223);c.lineTo(x+7,215);c.stroke();
  }
  c.fillStyle='#647977';c.font='italic 25px Georgia,serif';c.fillText('θ',875,216);
}

function scopeScreen(c,w,h) {
  c.fillStyle='#183d42';c.fillRect(0,0,w,h);
  c.strokeStyle='#315a57';c.lineWidth=1.8;
  c.beginPath();
  for(let x=12;x<w;x+=24){c.moveTo(x,0);c.lineTo(x,h);}
  for(let y=12;y<h;y+=24){c.moveTo(0,y);c.lineTo(w,y);}
  c.stroke();
  for(const [y,amp,color] of [[.38,.14,'#bbdb9e'],[.69,.07,'#d6b476']]){
    c.strokeStyle=color;c.lineWidth=4;c.beginPath();
    for(let x=4;x<w-4;x+=2){
      const value=h*(y+amp*Math.sin(x*.068)*(.36+.64*Math.sin(x*.011)**2));
      if(x===4)c.moveTo(x,value);else c.lineTo(x,value);
    }
    c.stroke();
  }
}

export function addRadarLaboratory(scene,{box,rod,post},anisotropy) {
  // A hollow pavilion gives the glazing, workbench and back wall separate depths.
  box(-13.3,.20,-4.65,10.9,.27,6.0,'#d3c3a4');
  box(-13.3,.37,-4.45,10.35,.14,5.45,'#c8bd9e');
  box(-13.3,1.68,-7.00,10.0,2.62,.19,cream);
  for(const x of [-18.20,-8.40])box(x,1.68,-4.76,.19,2.63,4.60,cream);
  box(-13.3,3.05,-4.75,10.47,.28,4.94,frame);
  box(-13.3,3.31,-4.7,10.55,.24,4.98,'#dedecb');
  box(-13.3,3.49,-6.95,10.39,.13,.15,steel);
  box(-13.3,3.48,-4.7,.12,.13,4.61,steel);
  box(-13.3,.41,-1.79,10.61,.19,1.55,'#e4d8bd');
  box(-13.3,.245,-.96,10.72,.13,.30,'#ccbb99');
  box(-13.30,3.13,-1.96,10.41,.18,1.48,enamel);
  box(-13.30,3.247,-1.96,10.51,.065,1.54,'#eee6cf');
  box(-13.30,3.067,-1.198,10.44,.055,.05,bronze);
  for(const x of [-18.16,-8.40]) {
    box(x,1.80,-1.70,.105,2.75,.105,enamel);
    rod([x,2.69,-1.68],[x,3.02,-1.35],.078,bronze);
  }
  box(-12.45,3.19,-1.19,5.08,.53,.16,frame);
  paintedSurface(scene,-12.45,3.19,-1.103,5.01,.51,1536,164,labSign,anisotropy,.56);

  // A deep sill, slim jambs and two partial reflections leave the interior legible.
  const left=-18.04,right=-10.40,front=-2.56;
  box((left+right)/2,.69,front,right-left,.51,.21,enamel);
  box((left+right)/2,.97,front+.06,right-left+.07,.09,.33,'#c9bb96');
  box((left+right)/2,2.86,front,right-left,.22,.19,frame);
  const jambs=[left,-14.82,-11.46,right];
  for(const x of jambs)box(x,1.96,front,.083,1.92,.13,frame);
  box((left+right)/2,2.61,front,right-left,.052,.08,'#798b83');
  const reflection=document.createElement('canvas');reflection.width=512;reflection.height=192;
  const paneInk=reflection.getContext('2d'), sky=paneInk.createLinearGradient(0,0,0,192);
  sky.addColorStop(0,'rgba(109,166,181,.19)');sky.addColorStop(.53,'rgba(183,213,210,.09)');
  sky.addColorStop(1,'rgba(88,147,150,.04)');paneInk.fillStyle=sky;paneInk.fillRect(0,0,512,192);
  for(const offset of [108,335]){
    const glint=paneInk.createLinearGradient(offset-48,0,offset+36,42);
    glint.addColorStop(0,'rgba(210,232,228,0)');glint.addColorStop(.77,'rgba(210,232,228,.035)');
    glint.addColorStop(1,'rgba(210,232,228,0)');paneInk.fillStyle=glint;paneInk.fillRect(0,0,512,192);
  }
  const glassMap=new THREE.CanvasTexture(reflection);glassMap.colorSpace=THREE.SRGBColorSpace;
  const glass=new THREE.MeshBasicMaterial({map:glassMap,transparent:true,depthWrite:false});
  const pane=new THREE.Mesh(new THREE.PlaneGeometry(right-left,1.83),glass);
  pane.position.set((left+right)/2,1.90,front+.018);scene.add(pane);

  // A timber-lined instrument bay is visible through the window from the road.
  box(-13.32,1.66,-4.97,9.34,2.50,.12,'#c9ba9c');
  for(let i=0;i<11;i++){
    box(-17.71+i*.195,1.72,-4.841,.105,2.35,.08,i%3===0?'#ab845f':timber);
  }
  box(-12.15,1.89,-4.82,3.34,1.18,.09,'#657876');
  paintedSurface(scene,-12.15,1.89,-4.765,3.24,1.09,960,320,whiteboard,anisotropy,.34);
  box(-12.15,1.28,-4.72,3.44,.055,.17,'#91a3a0');
  box(-12.55,1.333,-4.684,.27,.051,.062,'#495e65');
  box(-11.94,1.333,-4.684,.23,.051,.062,'#b76852');
  box(-14.05,1.11,-3.62,6.55,.14,.83,timber);
  box(-14.05,1.036,-3.196,6.55,.044,.036,'#b59467');
  for(const x of [-17.01,-12.35]){
    box(x,.77,-3.65,1.02,.57,.63,enamel);
    for(const y of [.68,.85])box(x,y,-3.325,.63,.032,.039,'#a1afa4');
  }
  box(-15.20,1.51,-3.57,1.10,.64,.49,'#405350');
  box(-15.20,1.51,-3.31,1.02,.53,.031,'#d8d8c2');
  paintedSurface(scene,-15.32,1.51,-3.289,.71,.40,288,160,scopeScreen,anisotropy,.62);
  for(const y of [1.43,1.59]) {
    box(-14.84,y,-3.278,.088,.078,.045,'#606f65');
  }
  // A small test array on the bench echoes the experiment inside the first stop.
  box(-11.60,1.20,-3.56,.92,.075,.34,frame);
  for(let i=0;i<4;i++)post(-11.9+i*.19,1.41,-3.56,.022,.38,bronze);
  for(const x of [-15.40,-11.30]){
    rod([x-.55,2.95,-3.72],[x-.55,2.66,-3.72],.026,frame);
    rod([x+.55,2.95,-3.72],[x+.55,2.66,-3.72],.026,frame);
    box(x,2.64,-3.72,1.47,.08,.16,frame);
    box(x,2.59,-3.72,1.37,.035,.135,'#fff1c5');
  }

  // The entry door and the adjacent screen of wood battens mark the way inside.
  box(-9.38,1.69,front,1.90,2.48,.17,'#ba966f');
  box(-9.57,1.62,front+.12,1.16,2.24,.12,frame);
  box(-9.57,1.68,front+.19,.96,1.90,.055,'#648886');
  box(-9.57,.775,front+.232,.96,.22,.045,enamel);
  box(-9.21,1.53,front+.301,.047,.47,.065,'#d2b775');
  for(let i=0;i<4;i++)box(-8.84+i*.105,1.74,front+.138,.057,2.35,.11,timber);
  box(-9.56,.522,-2.25,1.26,.036,.53,'#747972');
  // Compact rooftop ventilators beside the existing panels and receiver.
  for(const x of [-16.9,-16.17]) {
    box(x,3.64,-5.30,.54,.42,.63,'#b6c1b8');
    box(x,3.87,-5.30,.64,.07,.73,'#708784');
    for(let i=0;i<3;i++)box(x,3.53+i*.085,-4.974,.38,.024,.021,'#687c77');
  }
}
