const introMode = new URLSearchParams(location.search).get('intro') === '1';
const canvas = document.getElementById('hall');
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-4, 4, 3, -3, .1, 100);
const renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true});
renderer.setPixelRatio(Math.min(devicePixelRatio, introMode ? 1.5 : 2));
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const horizonColor=getComputedStyle(document.body).getPropertyValue('--horizon-color').trim();
scene.fog = new THREE.FogExp2(horizonColor, .031);
scene.add(new THREE.HemisphereLight(0x8ba8ee, 0x404440, .37));
const sun = new THREE.DirectionalLight(0x9ebcff, .56);
sun.position.set(-5, 7, -2);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, {left:-6,right:6,top:6,bottom:-6});
sun.shadow.normalBias = .005;
scene.add(sun);

const mat = color => new THREE.MeshLambertMaterial({color:new THREE.Color(color).convertSRGBToLinear(), side: THREE.DoubleSide});
const stone = mat(0xcac5b8), sill = mat(0xb2ac9f), frame = mat(0x423e35);
const wood = mat(0x534e42), dark = mat(0x32332f), tile = mat(0x575852);
const ridge = mat(0x686963), ceramic = mat(0xa59f90), glass = new THREE.MeshLambertMaterial({color:0x352419, emissive:new THREE.Color(0xffc575).convertSRGBToLinear()});
const unitBox = new THREE.BoxGeometry(1,1,1);
const batches = new Map();
function box(x,y,z,w,h,d,material,angle=0) {
  const transform = new THREE.Object3D();
  transform.position.set(x,y,z);
  transform.scale.set(w,h,d);
  transform.rotation.z = angle;
  transform.updateMatrix();
  if (!batches.has(material)) batches.set(material, []);
  batches.get(material).push(transform.matrix);
}
let seed = 173;
function random() {
  seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
// Limewashed brickwork with alternating joints and scattered areas of worn lime.
function masonry(cols, rows) {
  const c = document.createElement('canvas');
  c.width = cols*32; c.height = rows*14;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#aaa79c'; ctx.fillRect(0,0,c.width,c.height);
  for(let j=0;j<rows;j++) for(let i=-1;i<cols;i++) {
    const tint = Math.floor(193 + random()*15);
    ctx.fillStyle = 'rgb('+[tint+4,tint+1,tint-8]+')';
    ctx.fillRect(i*32+(j%2)*16,j*14,31.4,13.2);
  }
  for(let i=0;i<c.width*c.height/9;i++) {
    ctx.fillStyle = random()<.52 ? 'rgba(68,64,53,.065)' : 'rgba(249,247,235,.15)';
    ctx.fillRect(random()*c.width, random()*c.height,1+random()*5,1+random()*2);
  }
  const shade = ctx.createLinearGradient(0,0,0,c.height);
  shade.addColorStop(0,'rgba(34,31,27,.32)'); shade.addColorStop(.19,'rgba(34,31,27,0)');
  shade.addColorStop(.88,'rgba(34,31,27,0)'); shade.addColorStop(1,'rgba(56,51,39,.15)');
  ctx.fillStyle = shade; ctx.fillRect(0,0,c.width,c.height);
  const map = new THREE.CanvasTexture(c);
  map.encoding = THREE.sRGBEncoding;
  map.anisotropy = Math.min(8,renderer.capabilities.getMaxAnisotropy());
  return new THREE.MeshPhongMaterial({map, specular:0x080808, shininess:4});
}
const wall = masonry(29,47), sideWall = masonry(16,47);
const shell = new THREE.Mesh(new THREE.BoxGeometry(5.7,3.08,3.1),[sideWall,sideWall,stone,sill,wall,wall]);
shell.position.y=1.78; shell.castShadow=shell.receiveShadow=true; scene.add(shell);
box(0,.13,0,5.78,.26,3.17,sill);
box(0,3.30,0,5.85,.12,3.22,wood);
box(0,3.39,0,5.97,.11,3.35,dark);

// Front bays share a sill line. The middle bay contains a wide sash and two sidelights.
const panes = [.64,.77,.89,1.02,1.18].map(power => {
  const pane = glass.clone();
  pane.emissiveIntensity = power;
  return pane;
});
function sash(x,y,w,h,cols,rows) {
  const z=1.572;
  box(x,y,z,w+.065,h+.06,.04,dark);
  for(let i=0;i<cols;i++) for(let j=0;j<rows;j++) {
    const glow = .5 + .22*Math.sin(x*2 + i/cols*2) + .22*j/rows + random()*.12;
    const pane = panes[Math.min(4,Math.floor(glow*5))];
    box(x+w*((i+.5)/cols-.5),y+h*((j+.5)/rows-.5),z+.025,w/cols-.017,h/rows-.021,.015,pane);
  }
  for(let i=0;i<=cols;i++) box(x+w*(i/cols-.5),y,z+.045,i===0||i===cols?.031:.017,h+.03,.028,frame);
  for(let j=0;j<=rows;j++) box(x,y+h*(j/rows-.5),z+.046,w+.03,j===rows-1?.037:.021,.029,wood);
  box(x,y-h/2-.046,z+.025,w+.12,.065,.14,sill);
}
for(const x of [-1.61,1.61]) {
  sash(x,2.74,.85,.85,4,4);
  sash(x,1.12,.85,.80,5,5);
}
sash(0,2.74,.72,.85,4,4);
for(const x of [-.59,.59]) {
  sash(x,2.74,.23,.85,1,4);
  sash(x,1.04,.22,.46,1,3);
  sash(x,1.46,.22,.12,2,1);
}
for(const x of [-.95,.95,-2.17,2.17]) {
  box(x,1.83,1.58,.145,2.99,.15,stone);
  box(x,.36,1.59,.17,.11,.17,sill);
}
for(const x of [-1.61,0,1.61]) {
  const w=x===0?1.64:1.00;
  box(x,2.19,1.61,w,.057,.11,stone);
  box(x,1.78,1.61,w,.047,.10,sill);
  for(const k of [-1,1]) {
    box(x+k*(w/2-.08),1.984,1.59,.09,.09,.045,sill,Math.PI/4);
    box(x+k*(w/2-.16),1.984,1.59,.024,.16,.045,stone);
  }
}
box(0,.80,1.58,.72,.96,.06,dark);
for(const x of [-.17,.17]) {
  box(x,.8,1.613,.326,.91,.03,frame);
  for(const y of [.60,1.03]) box(x,y,1.634,.26,.35,.021,wood);
}
for(const x of [-.42,.42]) box(x,.96,1.595,.077,1.27,.15,stone);
sash(0,1.46,.71,.14,4,1);
for(let i=0;i<4;i++) {
  const h=.32-i*.08;
  box(0,h/2,1.76+i*.17,1.69+i*.11,h,i===0?.44:.19,stone);
}
// Narrow openings and vertical reveals visible on the return wall.
for(const sign of [-1,1]) {
  for(const z of [-1.10,.02]) {
    box(sign*2.858,2.48,z,.026,.98,.21,dark);
    box(sign*2.88,2.49,z,.04,.91,.15,glass);
    box(sign*2.90,2.47,z,.035,.026,.17,wood);
    box(sign*2.88,1.96,z,.10,.052,.29,sill);
  }
  box(sign*2.862,.78,.04,.03,1.08,.34,frame);
  box(sign*2.884,1.35,.04,.075,.08,.43,stone);
}

// The two main pitches widen only below the gable foot. Both hip surfaces
// share their boundary with the main pitch, including the swept eave corner.
const ridgeX=2.04, eaveX=3.57, eaveZ=2.08, shoulder=.59, peak=5.13;
function spread(t) { return Math.max(0,(t-shoulder)/(1-shoulder)); }
function widthAt(t) { return ridgeX+(eaveX-ridgeX)*spread(t); }
function roofY(t,x) {
  const corner=Math.max(0,(Math.abs(x)-ridgeX)/(eaveX-ridgeX));
  return peak-2.62*t+.90*t*t+.36*corner*corner;
}
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
function surface(n,m,point,material,shading=false) {
  const pos=[],idx=[],colors=[];
  for(let j=0;j<=m;j++) for(let i=0;i<=n;i++) {
    const p=point(i/n,j/m); pos.push(p.x,p.y,p.z);
    if(shading) {
      const k=.93+.065*Math.cos(2*Math.PI*(j%5)/5)+random()*.012;
      colors.push(k,k,k);
    }
    if(j<m && i<n) {const a=j*(n+1)+i;idx.push(a,a+n+1,a+1,a+1,a+n+1,a+n+2);}
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(idx);
  if(shading) geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,material);mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);
}
function molding(points,r,material) {
  const curve=new THREE.CatmullRomCurve3(points);
  const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,Math.max(16,points.length*2),r,8,false),material);
  mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);
}
const tiles=tile.clone();tiles.vertexColors=true;
const spacing=.072;
function roll(distance) {
  return .027*Math.pow(.5+.5*Math.cos(distance*2*Math.PI/spacing),2);
}
function edge(point) {
  surface(128,1,(u,v)=>{const p=point(u);p.y-=.123*v;return p;},wood);
  molding(Array.from({length:33},(_,i)=>point(i/32)),.028,tile);
}
for(const sign of [-1,1]) {
  // Split at the break so the triangular gable remains vertical and crisp.
  for(const [a,b] of [[0,shoulder],[shoulder,1]]) {
    surface(768,50,(u,v)=>{
      const t=a+(b-a)*v, limit=widthAt(t);
      const x=THREE.MathUtils.clamp((2*u-1)*eaveX,-limit,limit);
      return V(x,roofY(t,x)+roll(x),sign*t*eaveZ);
    },tiles,true);
    surface(48,10,(u,v)=>{
      const t=a+(b-a)*v,x=(2*u-1)*widthAt(t);
      return V(x,roofY(t,x)-.115,sign*t*eaveZ);
    },wood);
  }
  edge(u=>{const x=(2*u-1)*eaveX;return V(x,roofY(1,x),sign*eaveZ);});
  for(let i=-47;i<=47;i++) {
    const x=i*spacing;
    box(x,roofY(1,x)-.085,sign*(eaveZ-.15),.035,.055,.29,wood);
  }
}
for(const end of [-1,1]) {
  const hip=(u,v)=>{
    const t=shoulder+(1-shoulder)*u,x=end*widthAt(t),z=(2*v-1)*t*eaveZ;
    // The hip eave dips at mid-span and sweeps up to meet both corner ridges.
    const dip=.23*u*(1-Math.pow(Math.abs(2*v-1),4));
    return V(x,roofY(t,x)-dip,z);
  };
  surface(360,50,(u,v)=>{const p=hip(v,u);p.y+=roll(p.z);return p;},tiles,true);
  surface(48,12,(u,v)=>{const p=hip(v,u);p.y-=.115;return p;},wood);
  edge(u=>hip(1,u));
  surface(2,24,(u,v)=>V(end*ridgeX,roofY(shoulder*v,ridgeX)-.015,(2*u-1)*eaveZ*shoulder*v),stone);
  molding([V(end*ridgeX,roofY(shoulder,ridgeX),-eaveZ*shoulder),V(end*ridgeX,roofY(shoulder,ridgeX),eaveZ*shoulder)],.036,ceramic);
  for(const side of [-1,1]) {
    const line=Array.from({length:33},(_,i)=>{
      const t=i/32,x=end*widthAt(t);
      return V(x,roofY(t,x)+.041,side*t*eaveZ);
    });
    molding(line,.049,ridge);
    const p=line[19];
    molding([p,V(p.x+.046*end,p.y+.068,p.z+.025*side),V(p.x+.06*end,p.y+.16,p.z+.015*side)],.03,ceramic);
  }
}
box(0,peak+.047,0,2*ridgeX,.12,.14,ridge);
molding([V(-ridgeX,peak+.124,0),V(0,peak+.107,0),V(ridgeX,peak+.124,0)],.047,ceramic);
// Curved ceramic ridge ends are extruded silhouettes with a small rolled lip.
for(const sign of [-1,1]) {
  const s=new THREE.Shape();
  s.moveTo(-.18,0);s.quadraticCurveTo(-.025,.02,-.055,.18);
  s.quadraticCurveTo(-.095,.32,-.19,.30);s.quadraticCurveTo(-.10,.42,.015,.31);
  s.quadraticCurveTo(.12,.24,.075,.16);s.quadraticCurveTo(.16,.22,.14,.28);
  s.quadraticCurveTo(.24,.12,.085,-.025);s.lineTo(-.18,0);
  const mesh=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:.072,bevelThickness:.011,bevelSize:.011,bevelSegments:2,steps:1}),ceramic);
  mesh.position.set(sign*ridgeX,peak+.04,-.036);mesh.scale.x=sign;mesh.castShadow=true;scene.add(mesh);
}
box(0,peak+.18,0,.16,.085,.095,ridge);
box(0,peak+.23,0,.25,.025,.13,ceramic);
for(const [material,matrices] of batches) {
  const mesh=new THREE.InstancedMesh(unitBox,material,matrices.length);
  matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));
  mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);
}
// Point sources just outside the glazing carry the interior light onto nearby surfaces.
for (const [x,y,z,intensity,range] of [
  [-1.61,1.25,1.95,.85,3.7],[1.61,1.25,1.95,.85,3.7],
  [0,2.48,1.91,.67,3.2],[0,.94,2.18,.39,3.3],[-3.12,2.35,-.4,.5,2.9],
  [3.12,2.35,-.4,.5,2.9]
]) {
  const lamp = new THREE.PointLight(0xffb962,intensity,range,2);
  lamp.position.set(x,y,z); scene.add(lamp);
}

// A soft falloff on the masonry gives each lit opening a visible pool of light.
const glowMap = document.createElement('canvas');
glowMap.width=glowMap.height=128;
const glowContext=glowMap.getContext('2d');
const falloff=glowContext.createRadialGradient(64,64,5,64,64,64);
falloff.addColorStop(0,'rgba(255,192,96,.72)');
falloff.addColorStop(.48,'rgba(255,157,64,.28)');
falloff.addColorStop(1,'rgba(255,120,52,0)');
glowContext.fillStyle=falloff;glowContext.fillRect(0,0,128,128);
const haloMaterial=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(glowMap),transparent:true,
  blending:THREE.AdditiveBlending,depthWrite:false,opacity:.57});
for(const x of [-1.61,0,1.61]) for(const y of [1.13,2.73]) {
  const glow=new THREE.Mesh(new THREE.PlaneGeometry(1.82,1.48),haloMaterial);
  glow.position.set(x,y,1.555);scene.add(glow);
}
const courtyardRadius = 40;
const groundGeometry = introMode ? new THREE.CircleGeometry(courtyardRadius, 96) : new THREE.PlaneGeometry(240,240);
const turf = new THREE.Mesh(groundGeometry,mat(0x426044));
// The distant ground blends into the same sky that shows through the clear canvas.
function softenHorizon(mesh,order) {
  mesh.material.transparent=true;
  mesh.material.depthWrite=false;
  mesh.renderOrder=order;
  mesh.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',
      '#include <fog_fragment>\ngl_FragColor.a *= 1.0 - smoothstep(23.0, 38.0, fogDepth);');
  };
}
if (introMode) {
  // Fade only the land beyond the opaque courtyard. Both boundaries share vertices.
  const outerGround = new THREE.Mesh(new THREE.RingGeometry(courtyardRadius, 80, 96), mat(0x426044));
  outerGround.material.transparent = true;
  outerGround.material.depthWrite = false;
  outerGround.renderOrder = -2;
  outerGround.material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying float groundRadius;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\ngroundRadius = length(position.xy);');
    shader.fragmentShader = 'varying float groundRadius;\n' + shader.fragmentShader.replace(
      '#include <fog_fragment>', '#include <fog_fragment>\ngl_FragColor.a *= 1.0 - smoothstep(40.0, 80.0, groundRadius);');
  };
  turf.add(outerGround);
} else {
  softenHorizon(turf,-2);
}
turf.rotation.x=-Math.PI/2; turf.position.y=-.018; turf.receiveShadow=true; scene.add(turf);

// The door faces +Z, so the outgoing visitor's right is -X.
const straightRows = 15, turnRows = 58;
const pavingRows = straightRows + turnRows;
const halfWalk = 1.09, course = .42, pathStart = 2.18;
const frontEdge = pathStart + straightRows*course;
const turnCenter = frontEdge - halfWalk;
const pavers = new THREE.InstancedMesh(unitBox, mat(0x958d7c), pavingRows*4);
const transform = new THREE.Object3D();
for(let row=0;row<pavingRows;row++) {
  const turned = row >= straightRows;
  let across = -halfWalk;
  for(let i=0;i<4;i++) {
    const w=i===3?halfWalk-across:.42+random()*.24;
    const middle=across+w/2;
    const x=turned ? -halfWalk-(row-straightRows+.5)*course : middle;
    const z=turned ? turnCenter+middle : pathStart+(row+.5)*course;
    transform.position.set(x,-.012,z);
    transform.scale.set(turned?course-.013:w-.014,.031,turned?w-.014:course-.013);
    transform.updateMatrix();
    const index=row*4+i;
    pavers.setMatrixAt(index,transform.matrix);
    pavers.setColorAt(index,new THREE.Color().setScalar(.69+random()*.29));
    across+=w;
  }
}
pavers.receiveShadow=true;scene.add(pavers);

// Build the blades in one mesh, with tuft-scale changes in height and hue.
const blades=[], bladeColors=[];
for(let i=0;i<39500;i++) {
  const near=i<17800;
  const x=(random()-.5)*(near?24:54), z=near?random()*22-11:random()*47-27;
  const approach = Math.abs(x)<halfWalk+.04 && z>1.56 && z<frontEdge+.04;
  const sidePath = x<-halfWalk+.04 && x>-halfWalk-turnRows*course-.04 && Math.abs(z-turnCenter)<halfWalk+.04;
  if ((Math.abs(x)<2.96 && Math.abs(z)<1.65) || approach || sidePath) continue;
  const tone=.68+.32*random(), h=.035+.08*random();
  for(let j=0;j<4;j++) {
    const a=random()*Math.PI*2, dx=Math.cos(a), dz=Math.sin(a);
    const bx=x+dx*.026,bz=z+dz*.026;
    blades.push(bx-dz*.009,-.014,bz+dx*.009,bx+dz*.009,-.014,bz-dx*.009,bx+dx*.04,h,bz+dz*.04);
    bladeColors.push(.035,.068,.029,.035,.068,.029,.145*tone,.26*tone,.093*tone);
  }
}
const bladeGeo=new THREE.BufferGeometry();
bladeGeo.setAttribute('position',new THREE.Float32BufferAttribute(blades,3));
bladeGeo.setAttribute('color',new THREE.Float32BufferAttribute(bladeColors,3));
bladeGeo.computeVertexNormals();
const lawn=new THREE.Mesh(bladeGeo,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));
if (!introMode) softenHorizon(lawn,-1);
lawn.receiveShadow=true;scene.add(lawn);

// Tapered limbs support clusters of small leaves along the outer twigs.
const trees=[];
const trunkGeometry=new THREE.CylinderGeometry(.56,1,1,7);
const leafGeometry=new THREE.OctahedronGeometry(1);
const bark=mat(0x726354), foliage=mat(0x567654);
const limbs=[], leaves=[], leafTints=[];
const up=V(0,1,0);
function branch(start,end,radius) {
  const direction=end.clone().sub(start);
  transform.position.copy(start).lerp(end,.5);
  transform.scale.set(radius,direction.length(),radius);
  transform.quaternion.setFromUnitVectors(up,direction.normalize());
  transform.updateMatrix();limbs.push(transform.matrix.clone());
}
function crown(tip,size,count) {
  for(let j=0;j<count;j++) {
    const az=random()*2*Math.PI, y=random()*2-1, r=Math.cbrt(random())*size;
    const horizontal=r*Math.sqrt(1-y*y);
    transform.position.set(tip.x+Math.cos(az)*horizontal,tip.y+y*r*.69,tip.z+Math.sin(az)*horizontal);
    transform.rotation.set(random()*1.2,az,random()-.5);
    const length=(.09+.105*random())*size*Math.sqrt(230/count);
    transform.scale.set(length,.044*size,length*.62);
    transform.updateMatrix();leaves.push(transform.matrix.clone());
    leafTints.push(new THREE.Color().setRGB(.45+random()*.38,.65+random()*.34,.50+random()*.23));
  }
}
function tree(x,z,h,count) {
  const trunkHeight=Math.max(.65,h*.43);
  const base=V(x,0,z), fork=V(x+.12,trunkHeight,z-.07);
  branch(base,fork,h*.031);
  for(let i=0;i<12;i++) {
    const az=i*2.4+random()*.5, tier=i/12, reach=h*(.25-.17*tier);
    const joint=V(fork.x+Math.cos(az)*reach*.57,h*(.54+.32*tier),fork.z+Math.sin(az)*reach*.57);
    branch(fork,joint,h*(.015-.006*tier));
    for(let j=0;j<3;j++) {
      const a=az+(j-1)*.86;
      const tip=V(joint.x+Math.cos(a)*reach*.57,joint.y+h*(.10+.055*random()),joint.z+Math.sin(a)*reach*.57);
      branch(joint,tip,h*.007);crown(tip,h*(.103+.033*random()),count);
    }
  }
}
function treeMesh(geometry,material,matrices,tints) {
  const mesh=new THREE.InstancedMesh(geometry,material,matrices.length);
  matrices.forEach((m,i)=>{mesh.setMatrixAt(i,m);if(tints) mesh.setColorAt(i,tints[i]);});
  mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
}
// Lay out both groves in rows staggered relative to the entrance view.
const planting=[
  [-6.65,.4,4.9],[6.85,.2,5.25],[-8.85,3.7,5.65],[9.85,4.2,4.85],
  [-7.45,6.9,4.45],[7.85,7.7,5.55],[-11.5,8,5.05],[11.9,9,6.25],
  [-9.95,12.2,6.25],[10.45,13.2,4.6],[-6.95,14.6,4.85],[7.25,15.4,5.05],
  [-14.3,5.6,5.25],[14.1,5.8,5.5],[-16.7,11.8,6.2],[16.4,12.7,5.8],
  [-12.9,17.7,5.8],[13.3,18.9,6.4],[-8.8,21.5,5.5],[9.4,22.6,5.95],
  [-20.4,18.2,6.4],[20.0,19.5,6.0],[-24.6,25.5,6.8],[24.1,26.6,6.5],
  [-15.6,28.4,5.8],[16.9,29.8,6.2],[-7.2,32.8,5.4],[8.0,33.7,5.9],
  [-28.4,34.2,7.1],[28.8,35.1,6.7]
];
const bearing=Math.atan2(4.6,14.5);
const uniformTreeHeight=5.8;
for(const [offset,depth] of planting) {
  if (introMode && depth > 8) continue;
  const x=offset*Math.cos(bearing)+depth*Math.sin(bearing);
  const z=offset*Math.sin(bearing)-depth*Math.cos(bearing);
  limbs.length=leaves.length=leafTints.length=0;
  tree(x,z,uniformTreeHeight,depth<5?120:depth<12?65:36);
  const group=new THREE.Group();
  group.add(treeMesh(trunkGeometry,bark,limbs),treeMesh(leafGeometry,foliage,leaves,leafTints));
  scene.add(group);
  const radius=.48*uniformTreeHeight+.15;
  trees.push({group,bounds:new THREE.Box3(V(x-radius,0,z-radius),V(x+radius,uniformTreeHeight*1.18,z+radius))});
}
// Camera-space bounds also protect the hall when the visitor orbits behind a tree.
const hallBounds=new THREE.Box3(V(-3.65,-.02,-2.15),V(3.65,5.62,2.49));
const projectedHall=new THREE.Box3(), projectedTree=new THREE.Box3();
function keepHallVisible() {
  camera.updateMatrixWorld();
  const tilt=camera.matrixWorld.elements;
  const groundY=(28*tilt[9]-camera.position.y)/Math.max(.01,tilt[5]);
  const horizon=THREE.MathUtils.clamp(.5-groundY*camera.zoom/(2*camera.top),.04,1);
  document.body.style.setProperty('--sky-height',(100*horizon)+'%');
  projectedHall.copy(hallBounds).applyMatrix4(camera.matrixWorldInverse);
  for(const {group,bounds} of trees) {
    projectedTree.copy(bounds).applyMatrix4(camera.matrixWorldInverse);
    group.visible=projectedTree.max.z<projectedHall.min.z ||
      projectedTree.max.x<projectedHall.min.x || projectedTree.min.x>projectedHall.max.x ||
      projectedTree.max.y<projectedHall.min.y || projectedTree.min.y>projectedHall.max.y;
  }
}
const controls=new THREE.OrbitControls(camera,canvas);
controls.enableDamping=true;controls.minZoom=.45;controls.maxZoom=6;
controls.maxPolarAngle=Math.PI*.497;
controls.target.set(0,2.55,0);
camera.position.set(-4.6,5.7,14.5);
controls.addEventListener('change',keepHallVisible);
controls.update();controls.saveState();keepHallVisible();
function resize() {
  const aspect=canvas.clientWidth/canvas.clientHeight;
  const half=Math.max(4.85,9.35/aspect);
  Object.assign(camera,{left:-half*aspect,right:half*aspect,top:half,bottom:-half});
  camera.updateProjectionMatrix();
  renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
  keepHallVisible();
}
resize();window.addEventListener('resize',resize);
document.getElementById('reset-view').addEventListener('click',()=>controls.reset());
function showLogoView() {
  // At eave height the long ridge stays level while the left gable opens up.
  const bearing=THREE.MathUtils.degToRad(38);
  controls.target.set(0,4.18,0);
  camera.position.copy(controls.target).add(V(-16*Math.sin(bearing),.17,16*Math.cos(bearing)));
  camera.zoom=Math.min(camera.right/4.65,camera.top/1.95);
  camera.updateProjectionMatrix();
  controls.update();
}
document.getElementById('logo-view').addEventListener('click',showLogoView);
if(new URLSearchParams(location.search).get('view')==='logo') showLogoView();
const waitForIntro = new URLSearchParams(location.search).get('wait') === '1';
let introFlight = null;
function easeInOut(value) {
  const t = THREE.MathUtils.clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}
// The lift gains speed while the pullback is still moving through the courtyard.
function beginIntroFlight({startTime = performance.timeOrigin + performance.now(), duration = 17800, liftStart = 6500} = {}) {
  showLogoView();
  controls.enabled = false;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  introFlight = {
    startedAt: startTime - performance.timeOrigin,
    duration: duration / 1000,
    liftStart: liftStart / 1000,
    startPosition: camera.position.clone(),
    startTarget: controls.target.clone(),
    courtyardPosition: V(-4.6, 6.3, 14.5),
    courtyardTarget: V(0, 2.1, 0),
    target: V(0, 0, 0),
    finished: false
  };
}
function updateIntroFlight(now) {
  const flight = introFlight;
  if (flight.finished) return;
  const elapsed = (now - flight.startedAt) / 1000;
  const pullback = easeInOut(elapsed / 9.5);
  const lift = easeInOut((elapsed - flight.liftStart) / (flight.duration - flight.liftStart));
  const courtyardZoom = Math.min(camera.right / 9.6, camera.top / 4.9);
  const initialZoom = Math.min(camera.right / 4.65, camera.top / 1.95);
  camera.zoom = THREE.MathUtils.lerp(initialZoom, courtyardZoom, pullback);
  camera.position.lerpVectors(flight.startPosition, flight.courtyardPosition, pullback);
  flight.target.lerpVectors(flight.startTarget, flight.courtyardTarget, pullback);
  // Clear the tallest crowns even when the viewport is tall and narrow.
  const skyHeight = 8 + camera.top / courtyardZoom;
  camera.position.y += (skyHeight - flight.courtyardPosition.y) * lift;
  if (lift !== flight.lastSkyLift) {
    flight.lastSkyLift = lift;
    if (window.parent !== window) window.parent.postMessage({type: 'sky-lift', lift}, '*');
    else document.body.style.setProperty('--sky-lift', lift);
  }
  flight.target.y += (skyHeight + 2 - flight.courtyardTarget.y) * lift;
  camera.lookAt(flight.target);
  camera.updateProjectionMatrix();
  flight.finished = lift === 1;
}
if (introMode && !waitForIntro) beginIntroFlight();
if (introMode && waitForIntro) {
  window.addEventListener('message', event => {
    if (event.source === window.parent && event.data?.type === 'start-building-intro') beginIntroFlight(event.data);
  });
}
(function draw(){
  requestAnimationFrame(draw);
  if (introFlight) updateIntroFlight(performance.now());
  else controls.update();
  renderer.render(scene,camera);
})();





