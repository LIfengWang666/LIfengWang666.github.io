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

// +X is the bonnet. Tyres, bodywork and roof gear share one rigid mesh.
export function createSurveyRover() {
  const group = new THREE.Group();
  const parts = [];
  const petrol = '#398482', deepTeal = '#225b60', ivory = '#f5e8c8';
  const ochre = '#e99a54', copper = '#be663a', ink = '#29383a';
  const rubber = '#283231', tread = '#37403c', metal = '#aeb7a9';
  const glass = '#345660', skyGlass = '#78989a';

  function part(geometry, color, position, euler = [0,0,0], scale = [1,1,1]) {
    parts.push({geometry, color, position, euler, scale});
  }
  function box(x,y,z,width,height,depth,color,euler) {
    part(new THREE.BoxGeometry(width,height,depth), color, [x,y,z], euler);
  }
  function profile(points, depth, z, color, bevel = 0) {
    const shape = new THREE.Shape();
    points.forEach(([x,y],i) => i ? shape.lineTo(x,y) : shape.moveTo(x,y));
    shape.closePath();
    const geometry = new THREE.ExtrudeGeometry(shape,{
      depth, bevelEnabled:bevel>0, bevelSize:bevel, bevelThickness:bevel, bevelSegments:1, curveSegments:2
    });
    part(geometry,color,[0,0,z]);
  }
  function sidePanel(points, side, offset, thickness, color) {
    profile(points,thickness,side>0 ? offset : -offset-thickness,color);
  }
  function drum(x,y,z,radius,depth,color,axis,segments=20) {
    const angle = axis==='z' ? [Math.PI/2,0,0] : axis==='x' ? [0,0,Math.PI/2] : [0,0,0];
    part(new THREE.CylinderGeometry(radius,radius,depth,segments),color,[x,y,z],angle);
  }

  // The body sill and flared wheel arches follow the same cutout on each side.
  const hubs = [-.72,.73];
  const rideHeight = .331;
  function arch(x, radius, start = 0, finish = Math.PI) {
    return Array.from({length:13},(_,index) => {
      const a = start+(finish-start)*index/12;
      return [x+radius*Math.cos(a),rideHeight+radius*Math.sin(a)];
    });
  }
  const sill = [[-1.10,.39],...arch(hubs[0],.346,Math.PI,0),...arch(hubs[1],.346,Math.PI,0),[1.12,.38]];
  box(0,.40,0,2.15,.16,.88,ink);
  profile([...sill,[1.135,.698],[1.04,.803],[.48,.845],[.30,.956],[-.89,.966],[-1.10,.892]],1.07,-.535,petrol,.022);

  // The long level roof and rear quarter light give the short wheelbase a station-wagon silhouette.
  profile([[-1.025,.910],[.381,.910],[.135,1.279],[-.044,1.372],[-.867,1.372],[-.995,1.274]],
    .986,-.493,ivory,.018);
  profile([[-1.055,1.288],[-.950,1.381],[-.818,1.424],[-.091,1.424],[.172,1.359],[.198,1.30],
    [.11,1.311],[-.852,1.361]],1.056,-.528,deepTeal,.016);
  profile([[-1.054,1.331],[-.923,1.423],[-.772,1.456],[-.096,1.456],[.164,1.378],[.188,1.334],
    [-.095,1.397],[-.864,1.398]],1.084,-.542,ivory,.015);

  // A broad curved windscreen meets the short ochre bonnet.
  box(.251,1.125,0,.036,.420,.898,glass,[0,0,.580]);
  box(.207,1.218,0,.044,.046,.885,skyGlass,[0,0,.580]);
  box(.345,1.005,.126,.035,.016,.38,ink,[0,0,.580]);
  profile([[.325,.881],[.477,.861],[1.044,.819],[1.116,.746],[1.13,.789],
    [1.026,.858],[.455,.908],[.310,.920]],.979,-.489,ochre,.012);
  box(-1.009,1.134,0,.043,.302,.795,glass,[0,0,-.083]);
  box(-1.017,1.217,0,.051,.038,.761,skyGlass,[0,0,-.083]);
  box(-1.040,1.055,-.105,.018,.014,.36,ink);

  for (const side of [-1,1]) {
    const panel = (points, color, offset=.516, depth=.009) => sidePanel(points,side,offset,depth,color);
    panel([[-.966,.987],[-.502,.987],[-.502,1.310],[-.831,1.311],[-.952,1.234]],glass);
    panel([[-.447,.986],[.272,.986],[.082,1.282],[-.052,1.31],[-.447,1.31]],glass);
    panel([[-.943,1.223],[-.833,1.296],[-.551,1.295],[-.728,1.223]],skyGlass,.527,.004);
    panel([[-.399,1.295],[-.16,1.295],[.024,1.006],[-.058,1.006]],'#63868a',.527,.004);
    box(-.471,1.153,side*.525,.034,.342,.025,deepTeal);
    // A rising hand-painted band wraps the flank from rear quarter to bonnet.
    panel([[-1.082,.704],[-.744,.755],[-.290,.827],[.355,.834],[.606,.787],[1.073,.747],
      [1.079,.806],[.604,.857],[.372,.904],[-.292,.899],[-.804,.821],[-1.078,.787]],ivory,.552,.012);
    panel([[-1.081,.673],[-.745,.725],[-.291,.800],[.358,.808],[.603,.758],[1.076,.719],
      [1.077,.744],[.605,.784],[.360,.831],[-.290,.825],[-.745,.752],[-1.082,.701]],ochre,.552,.012);
    panel([[-.449,.918],[-.438,.918],[-.438,.498],[-.389,.475],[.225,.475],
      [.269,.506],[.318,.803],[.328,.803],[.280,.500],[.232,.463],[-.392,.463],[-.449,.490]],
      '#2b6969',.565,.004);
    box(-.363,.927,side*.555,.135,.029,.028,ink);
    box(-.801,.926,side*.555,.101,.026,.025,ink);
    box(.015,.393,side*.589,.683,.058,.096,ink);
    box(.023,.424,side*.602,.615,.012,.079,metal);
    box(.206,1.027,side*.581,.046,.030,.165,ink);
    box(.198,1.064,side*.662,.155,.097,.062,deepTeal);
    box(.179,1.068,side*.696,.109,.055,.013,ivory);
    box(1.052,.764,side*.571,.093,.026,.012,copper);
    for (const x of hubs) {
      panel([...arch(x,.372),...arch(x,.327,Math.PI,0)],deepTeal,.545,.085);
      panel([...arch(x,.369,.13,Math.PI-.13),...arch(x,.359,Math.PI-.13,.13)],petrol,.632,.009);
      // Profiled sidewalls, staggered shoulder lugs and a punched ivory steel rim.
      const section = [[.153,-.115],[.260,-.115],[.295,-.091],[.313,-.058],
        [.318,0],[.313,.058],[.295,.091],[.260,.115],[.153,.115]];
      const contour = section.map(([radius,axle])=>new THREE.Vector2(radius,axle));
      part(new THREE.LatheGeometry(contour,32),rubber,[x,rideHeight,side*.561],[Math.PI/2,0,0]);
      for (let i=0; i<18; i++) {
        const angle=i*Math.PI/9;
        box(x+.314*Math.sin(angle),rideHeight+.314*Math.cos(angle),side*(.594+(i%2)*.018),
          .064,.021,.087,tread,[0,0,-angle]);
      }
      drum(x,rideHeight,side*.674,.242,.019,tread,'z',32);
      drum(x,rideHeight,side*.688,.178,.022,ivory,'z',28);
      drum(x,rideHeight,side*.705,.091,.024,petrol,'z');
      drum(x,rideHeight,side*.719,.049,.025,metal,'z',12);
      for (let i=0; i<5; i++) {
        const a=i*Math.PI*2/5;
        drum(x+.126*Math.cos(a),rideHeight+.126*Math.sin(a),side*.702,.025,.015,deepTeal,'z',8);
      }
    }
    // Vertical tail lamps and inset round headlamps are readable from opposing views.
    box(-1.111,.739,side*.434,.043,.211,.105,ink);
    box(-1.139,.791,side*.434,.021,.078,.077,'#cf5f40');
    box(-1.139,.696,side*.434,.021,.061,.077,'#f2b76c');
    box(1.118,.700,side*.379,.081,.180,.170,deepTeal);
    drum(1.172,.71,side*.379,.085,.038,ivory,'x');
    drum(1.194,.713,side*.379,.055,.010,'#fff2b3','x');
  }
  box(1.126,.67,0,.045,.155,.49,ink);
  for(const y of [.631,.677,.723]) box(1.153,y,0,.017,.015,.435,metal);
  box(1.103,.443,0,.157,.118,1.15,deepTeal);
  box(-1.088,.431,0,.149,.113,1.14,deepTeal);
  box(1.173,.41,0,.037,.065,.57,metal);
  // The rear-mounted spare is a separate silhouette at the driving camera angle.
  drum(-1.127,.853,.052,.256,.176,rubber,'x',32);
  drum(-1.220,.853,.052,.222,.032,deepTeal,'x',28);
  drum(-1.240,.853,.052,.184,.016,ivory,'x',28);
  drum(-1.255,.853,.052,.074,.022,petrol,'x',18);
  drum(-1.269,.853,.052,.030,.018,ochre,'x',12);
  box(-1.135,.884,-.310,.030,.031,.112,ink);

  // One compact survey radome and one strapped instrument case sit over the rear axle.
  for(const side of [-1,1]) box(-.425,1.486,side*.413,.915,.034,.040,deepTeal);
  for(const x of [-.78,-.09]) {
    box(x,1.459,0,.047,.049,.929,metal);
    for(const side of [-1,1]) box(x,1.435,side*.411,.059,.042,.065,deepTeal);
  }
  box(-.611,1.557,-.036,.441,.145,.546,ochre);
  box(-.611,1.632,-.036,.453,.030,.557,copper);
  for(const x of [-.741,-.477]) {
    box(x,1.653,-.036,.030,.017,.563,ivory);
    for(const side of [-1,1]) box(x,1.569,-.036+side*.282,.030,.155,.014,ivory);
  }
  box(-.610,1.563,.249,.106,.019,.017,deepTeal);
  drum(-.125,1.517,.084,.161,.060,deepTeal,'y',24);
  drum(-.125,1.559,.084,.174,.041,ochre,'y',24);
  part(new THREE.SphereGeometry(1,20,6,0,Math.PI*2,0,Math.PI/2),ivory,
    [-.125,1.579,.084],[0,0,0],[.177,.138,.177]);
  box(-.868,1.497,-.348,.059,.079,.058,deepTeal);
  box(-.922,1.680,-.348,.017,.340,.017,ink,[0,0,.319]);
  group.add(makeShell(parts));
  group.add(underbodyShade());
  const decal = new THREE.MeshBasicMaterial({map:decalTexture(),transparent:true,depthWrite:false,toneMapped:false});
  for (const side of [-1,1]) {
    const badge = new THREE.Mesh(new THREE.PlaneGeometry(.381,.266),decal);
    badge.position.set(-.116,.703,side*.569);
    badge.rotation.y = side<0 ? Math.PI : 0;
    group.add(badge);
  }
  group.scale.set(1.08,1.035,1.07);
  return group;
}
