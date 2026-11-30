import * as THREE from '../vendor/three.module.js';
import {sculpt,loft,sweep,paint,oval,stroke} from './visitor-sculpt.js';

function point(c,p,color) {
  c.fillStyle=color;c.beginPath();c.moveTo(...p[0]);
  for(const xy of p.slice(1))c.lineTo(...xy);
  c.closePath();c.fill();
}

export function makePikachu() {
  const {piece,egg,finish}=sculpt(), gold='#f4cc50', ink='#292124', chestnut='#94592c';
  const coat=paint(gold,c=>{
    for(const k of [0,1000]){
      for(const [y,w] of [[608,167],[737,134]])
        point(c,[[k-w,y-17],[k+w,y-17],[k+w-15,y+7],[k+55,y+36],[k+8,y+29],
          [k-43,y+37],[k-w+20,y+11]],chestnut);
    }
    for(const s of [-1,1]){
      oval(c,500+s*140,340,44,66,'#bc533c');
      oval(c,500+s*140,335,41,60,'#df6044');
      oval(c,500+s*81,226,29,58,ink,s*.08);
      oval(c,500+s*81,244,20,27,'#4c3928',s*.08);
      oval(c,496+s*81,203,10.5,18,'#fffdf4');
    }
    // The upper lip dips twice; the separate tongue sits inside this outline.
    const mouth=new Path2D('M454 301 C472 316 484 307 498 302 Q518 314 543 295 C539 342 530 394 504 403 C485 408 476 378 469 343 Z');
    c.fillStyle=ink;c.fill(mouth);c.save();c.clip(mouth);
    c.fillStyle='#784653';c.fill(new Path2D('M461 310 Q478 322 498 310 Q516 321 538 306 C533 362 523 396 503 397 Q488 398 481 363 Z'));
    oval(c,510,386,28,30,'#e7979b',-.3);c.restore();
    stroke(c,ink,4,[446,297,457,309,468,316,476,312,487,309,495,305,499,302]);
    point(c,[[490,266],[497,262],[509,264],[504,272],[498,275]],ink);
  });
  piece(loft([[.081,.096,.122,-.045],[.141,.295,.269,-.037],[.32,.384,.34,-.038],
    [.51,.37,.335,-.018],[.70,.318,.28,.006],[.814,.332,.285,.033],
    [.975,.439,.367,.057],[1.103,.448,.35,.042],[1.25,.377,.302,.018],
    [1.353,.226,.21,.006],[1.391,.006,.008,0]],
    {sides:36,steps:4,power:.93,relief:(a,v)=>.061*Math.exp(-4*a*a-215*(v-.704)**2)}),'#fff',{map:coat});
  const ears=[
    [[-.21,1.269,.006,.084,.056],[-.259,1.448,.004,.111,.075],[-.306,1.682,-.006,.11,.067],
      [-.363,1.858,-.034,.071,.045],[-.411,2.02,-.058,.004,.004]],
    [[.227,1.268,-.01,.079,.052],[.377,1.41,-.025,.123,.077],[.574,1.54,-.064,.133,.072],
      [.757,1.634,-.081,.079,.048],[.928,1.724,-.083,.003,.004]]
  ];
  const blackTip=paint(gold,c=>{
    c.fillStyle='#302729';
    c.beginPath();c.moveTo(0,0);c.lineTo(1000,0);c.lineTo(1000,388);
    c.bezierCurveTo(829,370,716,398,606,414);
    c.bezierCurveTo(444,432,248,369,0,388);c.closePath();c.fill();
  });
  for(const ear of ears)piece(sweep(ear,{steps:6,sides:24}),'#fff',{map:blackTip});
  for(const s of [-1,1]){
    egg(gold,s*.228,.093,.081,.21,.14,.426,-.08,s*.21,0,16);
    for(const dx of [-.029,.031]){
      const z=.081+.154*Math.cos(.21)+dx*Math.sin(s*.21);
      const x=s*.228+.154*Math.sin(s*.21)+dx*Math.cos(.21);
      egg('#b18b46',x,.13,z,.009,.013,.036,-.31,s*.21);
    }
    const waving=s>0;
    const arm=waving?[[.282,.726,.063,.083,.091],[.359,.732,.135,.092,.086],[.411,.791,.221,.079,.069],
      [.43,.845,.245,.05,.046]]:[[-.281,.711,.048,.085,.091],[-.384,.625,.071,.087,.083],
      [-.48,.572,.124,.067,.071],[-.524,.552,.17,.047,.042]];
    piece(sweep(arm,{axis:[0,0,1],sides:16}),gold);
    const [x,y,z]=arm.at(-1);
    for(const dx of [-.036,0,.036])egg(gold,x+dx,y+(waving?.019:-.011),z+.021,
      .044,.069-Math.abs(dx)*.25,.057,waving?.25:-.32);
  }
  // Build both pieces from a shared edge so the lightning bolt has a brown root
  // at every viewing angle and the broad yellow end stays legible edge-on.
  function lightning(points,color){
    const shape=new THREE.Shape();
    shape.moveTo(...points[0]);for(const v of points.slice(1))shape.lineTo(...v);shape.closePath();
    piece(new THREE.ExtrudeGeometry(shape,{depth:.064,bevelEnabled:true,bevelThickness:.010,bevelSize:.008,bevelSegments:2}),
      color,{at:[0,0,-.285],rotate:[0,-.22,0]});
  }
  lightning([[.17,.213],[.325,.245],[.575,.382],[.47,.481],[.60,.573],[.53,.633],
    [.359,.492],[.445,.402],[.25,.309]],chestnut);
  lightning([[.467,.483],[.602,.573],[.748,.66],[.637,.774],[1.215,1.158],[1.16,1.475],
    [.627,1.102],[.526,1.00],[.631,.88],[.376,.696],[.502,.592]],gold);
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
  c.save();c.translate(x,433);c.scale(side,1);
  const contour=new Path2D('M-29 121 C-35 67 -30 -64 -15 -133 C-3 -190 17 -204 28 -142 C43 -62 36 67 22 127 C9 184 -18 183 -29 121 Z');
  c.fillStyle='#30231f';c.fill(contour);c.clip(contour);
  const iris=c.createLinearGradient(0,-89,0,163);
  iris.addColorStop(0,'#352621');iris.addColorStop(.43,'#624225');iris.addColorStop(.91,'#a5753d');
  c.fillStyle=iris;c.fill(new Path2D('M-25 116 C-33 46 -22 -87 -8 -143 Q9 -187 22 -139 C35 -61 32 59 18 120 Q-7 188 -25 116 Z'));
  c.fillStyle='#241c1e';c.fill(new Path2D('M-22 -168 L26 -171 C38 -88 23 12 10 52 Q-5 95 -16 48 Q-25 6 -22 -168 Z'));
  oval(c,4-side*4,-101,10.4,39,'#fffcf3',.04);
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
  const {piece,egg,finish}=sculpt(),fur='#b88557',cream='#f0dfbb';
  piece(loft([[.37,.135,.35,-.17],[.452,.238,.47,-.183],[.61,.287,.52,-.172],
    [.75,.284,.50,-.14],[.854,.22,.385,-.105],[.908,.055,.14,-.041]],{sides:30,steps:4}),fur);
  // Four weight-bearing paws, with hocks folding forward under the rump.
  for(const s of [-1,1]){
    for(const front of [true,false]){
      const x=s*(front?.185:.215),z=front?.22:-.45;
      const leg=front?[[x,.69,z,.113,.114],[x,.47,z+.01,.098,.093],[x+s*.008,.22,z+.032,.076,.072],
          [x+s*.013,.102,z+.069,.087,.092],[x+s*.013,.075,z+.122,.077,.067]]:
        [[x*.65,.727,z+.020,.076,.105],[x+s*.016,.47,z-.033,.117,.126],[x+s*.024,.353,z+.081,.086,.09],
          [x+s*.02,.20,z-.041,.074,.081],[x+s*.018,.093,z+.037,.084,.097]];
      piece(sweep(leg,{sides:18}),fur);
      const toe=front?z+.112:z+.081;
      egg(fur,x+s*.013,.075,toe,.195,.149,.255,-.03,0,0,16);
      for(const dx of [-.030,.032])egg('#986946',x+s*.013+dx,.071,toe+.116,.011,.021,.027,-.31);
    }
  }
  const tail=[[.07,.604,-.53,.08,.085],[.222,.626,-.69,.15,.144],[.424,.795,-.76,.245,.214],
    [.616,.997,-.743,.277,.219],[.747,1.178,-.685,.214,.18],[.839,1.303,-.615,.116,.116],
    [.928,1.454,-.579,.004,.006]];
  const tailTip=paint(fur,c=>{
    c.fillStyle=cream;c.beginPath();c.moveTo(0,0);c.lineTo(1000,0);c.lineTo(1000,370);
    for(let n=9;n>=0;n--){
      const x=100*n,h=365+28*Math.sin(n*1.73);
      c.quadraticCurveTo(x+75,h+28,x+40,h+75);
      c.quadraticCurveTo(x+43,h+41,x+44,h+19);
      c.quadraticCurveTo(x+20,h+20,x,h+5);
    }
    c.closePath();c.fill();
  });
  piece(sweep(tail,{axis:[0,0,1],sides:30,steps:6}),'#fff',{map:tailTip});
  // Continuous ruff: grooves divide the surface into locks and the chest lock
  // hangs lower. This avoids a necklace of separate, identically sized cones.
  const collar=loft([[.60,.29,.25,.215],[.66,.387,.325,.174],[.755,.445,.353,.139],
    [.86,.402,.322,.145],[.955,.292,.253,.164],[1.02,.205,.186,.168]],{sides:72,steps:6,
    rib:(a,h)=>1+.049*Math.cos(8*a+.65*Math.sin(2*a)+h*2.4)*Math.sin(Math.PI*h)});
  const pos=collar.attributes.position,uv=collar.attributes.uv;
  for(let i=0;i<pos.count;i++){
    const a=(uv.getX(i)-.5)*2*Math.PI,h=uv.getY(i),chest=Math.max(0,Math.cos(a));
    const lock=Math.pow(.5+.5*Math.cos(8*a+.64*Math.sin(2*a)+h*2.4),2.25);
    const drop=(.14*lock+.104*chest**6)*(1-h)**2;
    pos.setY(i,pos.getY(i)-drop);
    pos.setZ(i,pos.getZ(i)+.04*chest*lock*(1-h));
  }
  collar.computeVertexNormals();piece(collar,cream);
  for(const s of [-1,1]){
    // The cheek-facing and shoulder-facing edges separate into short swept tufts.
    for(const [z,length] of [[.255,.061],[.14,.081],[-.01,.045]]){
      piece(sweep([[s*.302,.88,z,.083,.094],[s*.378,.828,z-.012,.083,.072],
        [s*.413,.765,z-.029,.055,.049],[s*(.42+length*.48),.741-length,z-.043,.003,.005]],
        {axis:[0,0,1],sides:18}),cream);
    }
  }
  const face=paint(fur,c=>{
    for(const s of [-1,1]){
      eeveeEye(c,500+s*83,s);
      stroke(c,'#765338',4.7,[500+s*65,271,500+s*68,247,500+s*73,232,500+s*76,227]);
    }
    point(c,[[489,551],[496,547],[508,549],[507,555],[498,563]],'#32282a');
    stroke(c,'#513b30',6.8,[447,617,464,651,480,637,499,639,518,640,536,654,550,619]);
  });
  piece(loft([[0,.078,.109,.053],[.063,.248,.221,.061],[.199,.379,.299,.043],[.343,.403,.315,.023],
    [.481,.376,.298,-.002],[.597,.282,.237,-.024],[.663,.159,.146,-.026],[.692,.005,.009,-.035]],
    {power:.90,sides:40,steps:5,relief:(a,v)=>.086*Math.exp(-5*a*a-38*(v-.377)**2)}),'#fff',
    {at:[0,.83,.232],map:face});
  // The umber inner pinna tapers inside a thin warm rim. Deep fur at its
  // base breaks the edge into a few tapering points, like the normal-form ears.
  const innerEar=paint(fur,c=>{
    const pinna=new Path2D('M500 915 C431 835 370 697 365 552 C356 393 408 233 500 76 C591 241 643 385 636 553 C629 707 569 837 500 915 Z');
    c.fillStyle='#705037';c.fill(pinna);c.save();c.clip(pinna);
    c.fillStyle='#49362a';
    c.fill(new Path2D('M330 990 L345 712 Q385 770 395 764 L373 652 Q407 719 436 756 L422 636 Q448 686 472 747 L486 657 Q501 699 513 734 L552 629 L549 751 L595 682 L573 781 L630 725 L670 980 Z'));
    c.restore();
  });
  for(const s of [-1,1]){
    const rows=s<0?[[-.188,1.365,.182,.077,.052],[-.281,1.56,.174,.128,.065],
      [-.392,1.785,.159,.129,.063],[-.475,1.984,.14,.075,.040],[-.527,2.123,.122,.002,.003]]:
      [[.182,1.381,.183,.072,.053],[.355,1.50,.17,.139,.069],[.538,1.613,.129,.139,.066],
      [.728,1.719,.086,.083,.045],[.891,1.802,.04,.002,.003]];
    piece(sweep(rows,{sides:34,steps:6}),'#fff',{map:innerEar});
  }
  for(const [x,dx,peak] of [[-.19,-.049,1.487],[-.117,-.066,1.54],[-.034,-.075,1.555],
          [.039,-.04,1.576],[.105,.022,1.532],[.171,.049,1.49]]){
    piece(sweep([[x,1.431,.219,.071,.065],[x+dx*.5,1.478,.186,.050,.052],
      [x+dx,peak,.144,.003,.004]],{sides:14}),fur);
  }
  return finish();
}
