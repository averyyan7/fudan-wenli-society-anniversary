// The five miniatures share one orthographic camera and one small drawing surface.
function createTopicModelView(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(80, 80, false);
  renderer.setPixelRatio(3);
  renderer.outputEncoding = THREE.sRGBEncoding;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1.48, 1.48, 1.48, -1.48, .1, 20);
  camera.position.set(2.4, 1.65, 7);
  camera.lookAt(0, 0, 0);
  scene.add(new THREE.HemisphereLight(0xfff1d9, 0x777793, .9));
  const key = new THREE.DirectionalLight(0xfff2dc, 1.75);
  key.position.set(-3, 5, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xd6efff, .9);
  rim.position.set(3, 1, -2);
  scene.add(rim);

  function finish(color, roughness = .48, metalness = .08) {
    return new THREE.MeshStandardMaterial({ color: new THREE.Color(color).convertSRGBToLinear(), roughness, metalness });
  }
  function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
    const part = new THREE.Mesh(geometry, material);
    part.position.set(x, y, z);
    parent.add(part);
    return part;
  }
  function turned(parent, profile, material, sides = 24) {
    return mesh(parent, new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), sides), material);
  }
  function wire(parent, points, radius, material) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    return mesh(parent, new THREE.TubeGeometry(curve, 28, radius, 7, false), material);
  }
  const brass = finish('#be924a', .32, .43);
  function quill() {
    const g = new THREE.Group();
    const well = turned(g, [[0,-1.13],[.46,-1.13],[.52,-1.04],[.53,-.67],[.31,-.51],[.29,-.42],[.18,-.42],[.17,-.61]], finish('#354561'), 8);
    well.position.x = -.35;
    turned(well, [[.30,-.51],[.32,-.47],[.32,-.41],[.19,-.41]], brass);
    const feather = new THREE.Group();
    g.add(feather);
    feather.position.set(-.34,-.48,0);
    feather.rotation.z = -.41;
    // Each vane slopes away from the raised shaft. Indents break the feather's edge.
    const vanes = [
      [[0,.29],[-.24,.55],[-.32,.85],[-.13,.79],[-.36,.99],[-.35,1.27],[-.19,1.19],[-.28,1.47],[-.15,1.68],[.10,1.95]],
      [[0,.29],[.26,.62],[.38,.99],[.16,.89],[.39,1.14],[.36,1.46],[.24,1.68],[.10,1.95]]
    ];
    vanes.forEach((points, i) => {
      const shape = new THREE.Shape(points.map(([x,y]) => new THREE.Vector2(x,y)));
      const part = mesh(feather, new THREE.ExtrudeGeometry(shape, {depth:.045, bevelEnabled:false}), finish(i ? '#d99542' : '#ffe3a0'));
      part.rotation.y = i ? .36 : -.35;
    });
    wire(feather, [[0,0,.03],[0,.42,.07],[.03,1.18,.09],[.1,1.92,.06]], .025, brass);
    return g;
  }
  function mask() {
    const g = new THREE.Group();
    const face = new THREE.Shape();
    face.moveTo(-.94,.89);
    face.quadraticCurveTo(0,1.22,.94,.89);
    face.bezierCurveTo(.94,.12,.77,-.84,.05,-1.13);
    face.bezierCurveTo(-.62,-.97,-.99,-.06,-.94,.89);
    for (const x of [-.43,.43]) {
      const eye = new THREE.Path();
      eye.absellipse(x,.27,.256,.115,0,Math.PI*2,true,x*.38);
      face.holes.push(eye);
    }
    const mouth = new THREE.Path();
    mouth.moveTo(-.39,-.41);
    mouth.quadraticCurveTo(0,-.60,.39,-.39);
    mouth.quadraticCurveTo(.02,-.90,-.39,-.41);
    face.holes.push(mouth);
    const geometry = new THREE.ExtrudeGeometry(face,{depth:.14,bevelSize:.035,bevelThickness:.035,bevelSegments:2,curveSegments:12});
    const pos = geometry.attributes.position;
    for (let i=0;i<pos.count;i++) {
      const x=pos.getX(i), y=pos.getY(i);
      pos.setZ(i,pos.getZ(i)+.40*(1-x*x)-.11*y*y);
    }
    geometry.computeVertexNormals();
    mesh(g,geometry,finish('#52b8ac',.38));
    const nose = mesh(g,new THREE.ConeGeometry(.18,.57,4),finish('#82d2bd'),0,.03,.53);
    nose.rotation.x = -.36;
    g.rotation.z = -.12;
    return g;
  }
  function atom() {
    const g = new THREE.Group();
    const enamel = finish('#82ac68',.33);
    for (let i=0;i<3;i++) {
      const orbit = new THREE.Group();
      g.add(orbit);
      orbit.rotation.set(0,0,i*Math.PI/3);
      const plane = new THREE.Group();
      orbit.add(plane);
      plane.rotation.x = 1.18;
      mesh(plane,new THREE.TorusGeometry(1.19,.043,8,64),enamel);
      const angle = .4 + i*1.85;
      mesh(plane,new THREE.SphereGeometry(.139,16,10),brass,1.19*Math.cos(angle),1.19*Math.sin(angle));
    }
    mesh(g,new THREE.IcosahedronGeometry(.30,1),finish('#bddf89'));
    return g;
  }
  function bulb() {
    const g = new THREE.Group();
    const glass = finish('#ee8dab',.22);
    glass.transparent = true;
    glass.opacity = .49;
    glass.depthWrite = false;
    turned(g, [[.29,-.50],[.34,-.31],[.44,-.16],[.64,.09],[.71,.35],[.70,.57],[.60,.81],[.41,1.00],[.20,1.09],[0,1.12]],glass,32);
    turned(g, [[0,-1.12],[.16,-1.12],[.25,-.98],[.31,-.91],[.31,-.53],[.35,-.46],[0,-.46]],finish('#856b79',.37,.36));
    for (const y of [-.86,-.71,-.55]) turned(g,[[.30,y-.04],[.35,y],[.31,y+.04]],brass);
    wire(g,[[-.10,-.47,.06],[-.20,.14,.06],[-.26,.41,.06],[-.10,.28,.06],[0,.41,.06],[.13,.28,.06],[.25,.42,.06],[.19,.11,.06],[.1,-.47,.06]],.036,finish('#9a552b'));
    return g;
  }
  function vase() {
    const g = new THREE.Group();
    const glaze = finish('#687cc0',.25);
    turned(g, [[0,-1.10],[.41,-1.10],[.45,-1.02],[.31,-.93],[.51,-.74],[.74,-.34],[.77,.02],[.69,.27],[.48,.48],[.28,.61],[.25,.88],[.34,.98],[.34,1.05],[.22,1.05],[.18,.93],[.18,.68],[0,.64]],glaze);
    const ivory = finish('#e4cf9d',.37);
    turned(g,[[.752,-.24],[.765,-.10]],ivory);
    turned(g,[[.34,1.01],[.35,1.045],[.22,1.05]],ivory);
    for (const side of [-1,1]) {
      wire(g,[[.26*side,.77,0],[.59*side,.80,0],[.74*side,.63,0],[.72*side,.40,0],[.64*side,.22,0]],.07,glaze);
    }
    return g;
  }
  const models = { quill: quill(), mask: mask(), atom: atom(), bulb: bulb(), vase: vase() };
  let current;
  return function showModel(name) {
    if (current) scene.remove(current);
    current = models[name];
    scene.add(current);
    renderer.render(scene, camera);
  };
}
