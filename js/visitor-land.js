import * as THREE from '../vendor/three.module.js';
import {sculpt,loft,sweep,paint,oval,stroke,brightEye} from './visitor-sculpt.js';

function point(c,p,color) {
  c.fillStyle=color;c.beginPath();c.moveTo(...p[0]);
  for(const xy of p.slice(1))c.lineTo(...xy);
  c.closePath();c.fill();
}

export function makePikachu() {
  const {piece,egg,finish}=sculpt(),gold='#f2c23d',ink='#3a3133';
  const coat=paint(gold,c=>{
    for(const k of [0,1000]){
      for(const [y,w] of [[620,150],[751,116]])point(c,[[k-w,y-18],[k+w,y-18],[k+w-29,y+12],[k+35,y+34],[k,y+26],[k-34,y+35],[k-w+19,y+17]],'#985d32');
    }
    for(const s of [-1,1]){
      oval(c,500+s*148,357,43,59,'#be4f3b');
      oval(c,500+s*148,350,39,51,'#f16443');
      brightEye(c,500+s*83,237,28,55,'#806344',s*.055);
    }
    oval(c,500,299,13,9,ink);oval(c,498,295,4,2,'#71554c');
    stroke(c,ink,6,[466,336,480,359,491,345,500,341,511,347,521,353,535,335]);
  });
  piece(loft([[.08,.09,.12,-.04],[.145,.29,.27,-.04],[.38,.37,.34,-.035],[.61,.33,.30,0],
    [.74,.277,.263,.013],[.84,.36,.33,.045],[.98,.455,.375,.055],[1.12,.446,.35,.04],
    [1.27,.365,.30,.014],[1.365,.23,.21,.005],[1.407,.004,.008,0]],
    {power:.89,relief:(a,v)=>.059*Math.exp(-4*a*a-300*(v-.70)**2)}),'#fff',{map:coat});
  for(const s of [-1,1]){
    const outer=s>0?.61:.56,tip=s>0?1.90:2;
    piece(sweep([[s*.235,1.25,-.006,.067,.048],[s*.30,1.40,-.014,.114,.078],
      [s*.408,1.61,-.03,.124,.079],[s*.516,tip-.13,-.042,.076,.055],
      [s*outer,tip,-.064,.005,.005]],{steps:5,shade:t=>t>.66?'#343033':gold}),'#fff');
    egg(gold,s*.225,.096,.105,.25,.188,.42,-.08,s*.16,0);
    piece(sweep([[s*.252,.68,.034,.083,.084],[s*.327,.587,.134,.093,.093],
      [s*.35,.503,.239,.077,.072],[s*.332,.475,.285,.057,.057],[s*.314,.458,.304,.011,.018]]),gold);
    for(const off of [-.032,0,.032])
      egg(gold,s*.331+off,.473,.294-Math.abs(off)*.19,.037,.062,.064,-.30,s*.13);
    for(const off of [-.033,.035])egg('#b99034',s*.225+off,.077,.291,.012,.016,.04,-.46);
  }
  const tail=new THREE.Shape();
  const path=[[.20,.275],[.38,.29],[.55,.46],[.445,.54],[.713,.70],[.59,.776],
    [.955,.978],[1.03,1.225],[.546,1.075],[.64,.927],[.354,.772],[.479,.663],[.27,.484]];
  tail.moveTo(...path[0]);for(const xy of path.slice(1))tail.lineTo(...xy);tail.closePath();
  piece(new THREE.ExtrudeGeometry(tail,{depth:.063,bevelEnabled:true,bevelThickness:.013,bevelSize:.012,bevelSegments:2}),
    gold,{at:[0,0,-.30],rotate:[0,.11,0]});
  piece(sweep([[.18,.26,-.20,.067,.058],[.28,.36,-.245,.073,.064],[.44,.44,-.252,.047,.046]],{axis:[0,0,1]}),'#ab693c');
  return finish();
}

function bulbasaurEye(c,x,side) {
  // The near-vertical iris meets the outer lid. The white wedge faces the snout.
  c.save();c.translate(x,417);c.scale(side,3.23);
  const lid=new Path2D('M-44 48 C-42 15 -22 -37 3 -53 C16 -61 38 -25 43 6 Q47 23 45 41 Q4 54 -44 48 Z');
  c.fillStyle='#284849';c.fill(lid);
  c.save();c.clip(lid);
  c.fillStyle='#f8faf3';c.fill(new Path2D('M-40 46 C-38 13 -18 -38 4 -51 Q31 -43 42 20 L42 39 Q7 50 -40 46 Z'));
  const red=c.createLinearGradient(0,-51,0,47);
  red.addColorStop(0,'#af404f');red.addColorStop(.58,'#d85963');red.addColorStop(1,'#e78283');
  c.fillStyle=red;c.fill(new Path2D('M4 -51 C-9 -39 -15 -9 -15 19 Q-15 37 -10 48 L43 40 Q48 -10 17 -45 Z'));
  oval(c,12,-8,9,25,'#fffaf2',-.027);
  c.restore();c.restore();
}

function eeveeEye(c,x,side) {
  // The convex cheek widens the UV map horizontally, so the drawing is tall and narrow here.
  c.save();c.translate(x,422);c.scale(side,1);
  const lid=new Path2D('M-23 135 C-34 85 -30 -65 -13 -136 C-3 -184 11 -198 21 -158 C36 -99 36 69 23 123 C13 172 -9 180 -23 135 Z');
  c.fillStyle='#312623';c.fill(lid);c.clip(lid);
  const iris=c.createLinearGradient(0,-100,0,158);
  iris.addColorStop(0,'#322423');iris.addColorStop(.50,'#563825');iris.addColorStop(1,'#986a37');
  c.fillStyle=iris;c.fill(new Path2D('M-20 129 C-31 61 -24 -86 -9 -141 Q8 -200 18 -151 C31 -90 33 67 19 122 Q2 182 -20 129 Z'));
  c.fillStyle='#292021';c.fill(new Path2D('M-17 -154 L24 -159 C31 -83 23 11 12 54 Q1 98 -11 53 Q-22 9 -17 -154 Z'));
  oval(c,1-side*5,-103,8.5,38,'#fffaf0',.025);
  c.restore();
}

export function makeBulbasaur() {
  const {piece,egg,finish}=sculpt(),green='#72bab1',spot='#397f76';
  const patches=c=>{
    for(const s of [-1,1])for(const [x,y,w,h] of [[260,390,29,45],[180,520,35,41],[304,610,23,32],[143,355,19,30]])
      oval(c,500+s*x,y,w,h,spot,s*.44);
  };
  const trunk=paint(green,patches);
  piece(loft([[.18,.26,.40,-.10],[.29,.48,.65,-.13],[.55,.55,.69,-.14],
    [.72,.49,.57,-.13],[.82,.30,.37,-.11],[.855,.006,.012,-.10]],{power:.93}),'#fff',{map:trunk});
  const face=paint(green,c=>{
    point(c,[[460,153],[495,107],[522,122],[508,174],[479,212],[461,196]],spot);
    point(c,[[441,230],[456,215],[456,259],[444,273]],spot);
    point(c,[[518,307],[539,255],[541,328],[523,343],[509,328]],spot);
    bulbasaurEye(c,400,-1);bulbasaurEye(c,600,1);
    for(const side of [-1,1])
      stroke(c,'#507d75',3.5,[500+side*57,294,500+side*63,268,500+side*65,240,500+side*70,223]);
    oval(c,475,595,3.7,7,'#3e655e',-.55);oval(c,525,595,3.7,7,'#3e655e',.55);
    const mouth=new Path2D('M356 623 C389 662 438 677 499 676 C561 677 615 661 645 620 C634 677 581 771 510 785 C455 799 384 727 356 623 Z');
    c.fillStyle='#3f4850';c.fill(mouth);
    c.fillStyle='#a76c84';c.fill(new Path2D('M375 650 C428 692 570 694 626 651 C604 703 566 753 511 769 C465 784 410 728 375 650 Z'));
    c.fillStyle='#d69cb0';c.fill(new Path2D('M411 710 C452 689 530 724 600 675 C573 731 542 756 504 769 C469 775 435 745 411 710 Z'));
    point(c,[[385,653],[400,662],[395,682],[389,681]],'#fff8e9');
    point(c,[[602,661],[615,652],[609,681],[603,683]],'#fff8e9');
  });
  piece(loft([[0,.12,.19,.05],[.07,.37,.30,.075],[.21,.52,.43,.085],[.37,.548,.43,.042],
    [.53,.51,.39,.004],[.68,.42,.32,-.005],[.76,.25,.19,-.008],[.79,.008,.01,0]],
    {power:.80,relief:(a,v)=>.042*Math.exp(-1.6*a*a-70*(v-.36)**2)}),
    '#fff',{map:face,at:[0,.39,.43]});
  for(const s of [-1,1]){
    piece(sweep([[s*.33,.97,.34,.105,.115],[s*.427,1.10,.33,.126,.114],[s*.465,1.20,.29,.085,.078],
      [s*.50,1.29,.27,.014,.018]],{sides:18}),green);
    for(const z of [-.47,.41]){
      piece(loft([[0,.103,.125,.053],[.034,.155,.173,.04],[.135,.172,.163,.035],[.34,.145,.145,0],[.47,.117,.145,-.01]]),
       green,{at:[s*.354,0,z]});
      for(const dx of [-.082,0,.081])egg('#efe3c4',s*.354+dx,.045,z+.185-Math.abs(dx)*.32,.063,.084,.10,-.24);
    }
  }
  const bulb=paint('#548e67',c=>{
    for(let i=-1;i<7;i++){
      const x=i*167;
      stroke(c,'#457e5b',8,[x+36,100,x+40,344,x-22,641,x+7,915]);
      stroke(c,'#69a574',5,[x+27,158,x+32,385,x-33,618,x-8,789]);
    }
  });
  piece(loft([[.63,.20,.25],[.74,.41,.45],[.92,.50,.49],[1.14,.46,.435,-.018],
    [1.31,.35,.33,-.053],[1.47,.19,.205,-.11],[1.6,.075,.084,-.17],[1.66,.008,.012,-.245]],
    {sides:40,rib:(angle,h)=>1+.105*Math.cos(6*angle+h*1.9)*Math.sin(Math.PI*h)}),'#fff',
    {map:bulb,at:[0,0,-.40]});
  return finish();
}

export function makeEevee() {
  const {piece,egg,finish}=sculpt(),fur='#b37b50',cream='#efdbc0',dark='#665047';
  const body=paint(fur,c=>{
    for(const s of [-1,1])oval(c,500+s*249,595,105,265,'#ab744c',s*.12);
  });
  piece(loft([[.08,.20,.24,-.14],[.17,.29,.38,-.12],[.41,.35,.40,-.10],[.65,.30,.335,-.02],
    [.84,.22,.26,.01],[.94,.15,.18,.018]]),'#fff',{map:body});
  for(const s of [-1,1]){
    egg(fur,s*.242,.27,-.138,.32,.45,.52,-.26,0,s*.13);
    piece(sweep([[s*.194,.68,.165,.08,.083],[s*.196,.45,.214,.088,.09],[s*.209,.22,.245,.076,.077],
      [s*.224,.103,.30,.088,.120],[s*.224,.048,.32,.065,.103]]),fur);
    egg(fur,s*.229,.077,.324,.205,.155,.322,-.02);
    egg(fur,s*.313,.081,-.16,.232,.158,.366,-.04);
    for(const dx of [-.027,.035])egg('#945f44',s*.227+dx,.072,.447,.012,.018,.035,-.36);
  }
  const tailRows=[[.088,.32,-.29,.068,.074],[.29,.38,-.41,.13,.14],[.52,.55,-.51,.222,.187],
    [.684,.78,-.56,.223,.19],[.785,1.01,-.54,.14,.13],[.845,1.17,-.48,.061,.064],[.936,1.27,-.44,.006,.009]];
  piece(sweep(tailRows,{axis:[0,0,1],sides:24,steps:6,
    shade:(t,a)=>t>.56+.049*Math.cos(5*a)?cream:fur}),'#fff');
  piece(loft([[.54,.17,.14],[.65,.31,.26],[.76,.42,.335],[.86,.38,.29],[.94,.245,.215],[.98,.14,.13]],
    {sides:32,rib:(a,h)=>1+.055*Math.cos(8*a)*Math.sin(h*Math.PI)}),cream,{at:[0,0,.043]});
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5,si=Math.sin(a),co=Math.cos(a),dip=(i%2)*.055;
    piece(sweep([[si*.27,.864,.05+co*.20,.115,.105],[si*.36,.785,.05+co*.26,.112,.092],
      [si*.39,.697,.05+co*.29,.085,.071],[si*.41,.60-dip,.05+co*.29,.007,.012]],
      {axis:[co,0,-si]}),cream);
  }
  const face=paint(fur,c=>{
    for(const s of [-1,1]){
      eeveeEye(c,500+s*84,s);
      stroke(c,'#6b503a',4.5,[500+s*57,277,500+s*60,252,500+s*64,237,500+s*68,225]);
    }
    oval(c,500,544,10,13,'#32272a');
    stroke(c,'#513a30',7.2,[448,613,465,644,481,635,499,636,520,640,538,649,551,619]);
  });
  piece(loft([[0,.085,.12,.06],[.069,.262,.252,.07],[.202,.395,.317,.06],[.317,.416,.32,.04],
    [.48,.365,.301,.008],[.574,.26,.228,-.01],[.623,.13,.13,-.015],[.635,.005,.007,-.019]],
    {power:.90,steps:5,sides:36,relief:(a,v)=>.116*Math.exp(-4.8*a*a-37*(v-.412)**2)}),
    '#fff',{map:face,at:[0,.857,.059]});
  for(const s of [-1,1]){
    for(const [h,end] of [[1.18,.498],[1.095,.463]]){
      piece(sweep([[s*.289,h+.036,.079,.095,.096],[s*.364,h+.01,.071,.080,.081],
        [s*.430,h-.016,.07,.044,.055],[s*end,h-.045,.066,.006,.009]],
        {axis:[0,1,0],sides:16}),fur);
    }
    const up=s>0?1.97:2.04;
    const ear=[[s*.2,1.37,.014,.07,.065],[s*.292,1.51,.001,.137,.096],[s*.422,1.72,-.016,.15,.092],
      [s*.544,up-.11,-.046,.088,.053],[s*.616,up,-.05,.006,.009]];
    piece(sweep(ear,{sides:22,steps:4}),fur);
    piece(sweep([[s*.256,1.462,.086,.012,.009],[s*.34,1.568,.083,.083,.025],
      [s*.441,1.743,.063,.09,.024],[s*.522,up-.14,.023,.048,.018],[s*.564,up-.068,-.005,.003,.003]],
      {sides:18}),dark);
  }
  for(const [x,dx,h] of [[-.13,-.075,1.487],[-.057,-.057,1.532],[.030,-.042,1.55],[.113,.02,1.505]]){
    piece(sweep([[x,1.40,.085,.072,.057],[x+dx*.5,1.455,.061,.055,.043],[x+dx,h,.033,.003,.005]]),fur);
  }
  return finish();
}
