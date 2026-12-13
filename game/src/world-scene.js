// Sunset Sea Fishing — dusk ocean, detailed fishing ship, islands, lighthouse.
(function () {
  'use strict';
  var scene, camera, renderer, clock;
  var waterMesh, sunMesh, clouds = [], birds = [], butterflies = [], ripples = [];
  var lighthouseTower, rainPoints, anglerGroup, rodTip, rodMesh, boatGroup;
  var hemiLight, sunLight, captainArm, kidRod, catTail, lanterns = [], sparkles;
  var pose = 'idle';
  var T = 0;
  function mat(color, opts) {
    var o = opts || {}; o.color = color;
    if (o.flatShading === undefined) o.flatShading = true;
    return new THREE.MeshLambertMaterial(o);
  }
  function box(w, h, d, color, x, y, z, parent) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
    m.position.set(x, y, z); (parent || scene).add(m); return m;
  }
  function sphere(r, color, x, y, z, parent, seg) {
    var m = new THREE.Mesh(new THREE.SphereGeometry(r, seg || 10, seg || 8), mat(color));
    m.position.set(x, y, z); (parent || scene).add(m); return m;
  }
  function cone(r, h, color, x, y, z, parent, seg) {
    var m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg || 8), mat(color));
    m.position.set(x, y, z); (parent || scene).add(m); return m;
  }
  function cyl(rt, rb, h, color, x, y, z, parent, seg) {
    var m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 10), mat(color));
    m.position.set(x, y, z); (parent || scene).add(m); return m;
  }
  function seeded(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  function buildSkyAndLights() {
    scene.background = new THREE.Color(0x51648f);
    scene.fog = new THREE.Fog(0x7d8fb0, 58, 125);
    hemiLight = new THREE.HemisphereLight(0xd8c6bd, 0x1d5c63, 0.62);
    scene.add(hemiLight);
    sunLight = new THREE.DirectionalLight(0xffc98a, 0.58);
    sunLight.position.set(-18, 15, 12);
    scene.add(sunLight);
    sunMesh = new THREE.Group();
    var core = sphere(2.4, 0xf28c3c, 0, 0, 0, sunMesh, 16);
    core.material = new THREE.MeshBasicMaterial({ color: 0xf28c3c });
    var halo = sphere(3.4, 0xf7b267, 0, 0, -0.4, sunMesh, 16);
    halo.material = new THREE.MeshBasicMaterial({ color: 0xf7b267, transparent: true, opacity: 0.3 });
    for (var i = 0; i < 8; i++) {
      var ray = box(0.35, 1.5, 0.1, 0xf28c3c, Math.cos(i * Math.PI / 4) * 4.2, Math.sin(i * Math.PI / 4) * 4.2, -0.2, sunMesh);
      ray.material = new THREE.MeshBasicMaterial({ color: 0xf28c3c });
      ray.rotation.z = i * Math.PI / 4 + Math.PI / 2;
    }
    sunMesh.position.set(-17, 8.5, -38);
    scene.add(sunMesh);
    for (var c = 0; c < 10; c++) {
      var cloud = new THREE.Group();
      var puffs = 3 + Math.floor(seeded(c) * 3);
      for (var p = 0; p < puffs; p++) {
        var s = sphere(1 + seeded(c * 10 + p) * 1.2, 0xd8c6bd, p * 1.6 - puffs * 0.75, seeded(p + c) * 0.5, 0, cloud, 10);
        s.material = new THREE.MeshBasicMaterial({ color: c % 2 ? 0xcbb7c4 : 0xe3c8b8 });
        s.scale.y = 0.55;
      }
      cloud.position.set(-34 + c * 7.6 + seeded(c * 3) * 3, 12.5 + seeded(c * 7) * 5, -34 - seeded(c) * 8);
      scene.add(cloud); clouds.push(cloud);
    }
  }

  function palm(parent, x, z, s, lean) {
    var g = new THREE.Group();
    var trunk = cyl(0.14, 0.22, 3.2, 0x8b5a2b, 0, 1.6, 0, g, 7);
    trunk.rotation.z = lean || 0.18;
    for (var f = 0; f < 7; f++) {
      var a = f / 7 * Math.PI * 2;
      var frond = cone(0.32, 2.3, f % 2 ? 0x2d9d4e : 0x40916c,
        Math.cos(a) * 1.0 + 0.55, 3.45, Math.sin(a) * 1.0, g, 5);
      frond.rotation.set(Math.sin(a) * 1.15, 0, -Math.cos(a) * 1.15 - 0.2);
      frond.scale.z = 0.35;
    }
    sphere(0.2, 0x6a4c2f, 0.45, 3.1, 0.2, g, 7);
    sphere(0.18, 0x6a4c2f, 0.7, 3.0, -0.15, g, 7);
    g.position.set(x, 0, z); g.scale.set(s, s, s);
    parent.add(g); return g;
  }

  function island(x, z, r, withPalms) {
    var g = new THREE.Group();
    var sand = cyl(r, r * 1.25, 0.7, 0xd9bd7f, 0, 0.05, 0, g, 18);
    sand.scale.z = 0.72;
    var grass = sphere(r * 0.82, 0x3f9e4d, 0, -r * 0.28, 0, g, 14);
    grass.scale.set(1, 0.5, 0.72);
    for (var i = 0; i < withPalms; i++) {
      palm(g, (seeded(x + i * 3) - 0.5) * r * 1.1, (seeded(z + i * 5) - 0.5) * r * 0.7,
        0.85 + seeded(i + x) * 0.5, (seeded(i * 7) - 0.5) * 0.5);
    }
    for (var rk = 0; rk < 4; rk++) {
      var rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.4 + seeded(rk + x) * 0.6), mat(0x8d99ae));
      rock.position.set((seeded(rk * 3 + z) - 0.5) * r * 1.7, 0.25, (seeded(rk + x) - 0.5) * r);
      g.add(rock);
    }
    g.position.set(x, 0, z);
    scene.add(g); return g;
  }

  function buildIslandsAndLighthouse() {
    [[-30, -40, 0x5d7396], [-12, -43, 0x6b7fa6], [8, -42, 0x5d7396], [27, -40, 0x6b7fa6]].forEach(function (m, i) {
      var h = 4.5 + seeded(i * 4) * 3.5;
      cone(8 + seeded(i) * 4, h, m[2], m[0], h / 2 - 1.2, m[1], scene, 7);
      cone(2.2, h * 0.3, 0xe8d8c8, m[0], h - 1.2 - h * 0.13, m[1], scene, 7);
    });
    island(-19, -13, 5.2, 5);
    island(-23, 2, 4.2, 4);
    island(21, 4, 4.6, 4);
    island(13, -19, 4.8, 3);
    island(-11, -21, 3.8, 3);
    var lh = island(19.5, -13, 4.4, 2);
    var tower = new THREE.Group();
    for (var s = 0; s < 5; s++) {
      cyl(1.05 - s * 0.11, 1.16 - s * 0.11, 1.35, s % 2 ? 0xffffff : 0xe63946, 0, 0.9 + s * 1.32, 0, tower, 14);
    }
    cyl(1.05, 1.05, 0.28, 0x343a40, 0, 7.65, 0, tower, 14);
    var lamp = sphere(0.62, 0xffe66d, 0, 8.35, 0, tower, 12);
    lamp.material = new THREE.MeshBasicMaterial({ color: 0xffe66d });
    cone(1.15, 1.1, 0xd90429, 0, 9.35, 0, tower, 12);
    box(0.55, 0.95, 0.14, 0x5a3d1e, 0, 0.85, 1.08, tower);
    box(0.5, 0.6, 0.12, 0x8ecae6, 0, 4.4, 0.82, tower);
    var beam = new THREE.Mesh(new THREE.ConeGeometry(2.6, 15, 18, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffe66d, transparent: true, opacity: 0.16,
        side: THREE.DoubleSide, depthWrite: false }));
    beam.rotation.z = Math.PI / 2 - 0.1;
    beam.position.set(-7.2, 8.3, 0);
    var beamPivot = new THREE.Group();
    beamPivot.add(beam); tower.add(beamPivot);
    tower.userData.beamPivot = beamPivot;
    lh.add(tower);
    lighthouseTower = tower;
  }

  function buildOcean() {
    var deepSea = new THREE.Mesh(new THREE.CircleGeometry(72, 44), mat(0x14586e));
    deepSea.rotation.x = -Math.PI / 2; deepSea.position.y = -0.55; scene.add(deepSea);
    waterMesh = new THREE.Mesh(
      new THREE.CircleGeometry(34, 48),
      new THREE.MeshLambertMaterial({ color: 0x0f6d80, transparent: true, opacity: 0.62, flatShading: true })
    );
    waterMesh.rotation.x = -Math.PI / 2; waterMesh.scale.set(1.25, 0.85, 1);
    waterMesh.position.y = 0; scene.add(waterMesh);
    var glitter = new THREE.Mesh(new THREE.PlaneGeometry(7, 30),
      new THREE.MeshBasicMaterial({ color: 0xf7b267, transparent: true, opacity: 0.2, depthWrite: false }));
    glitter.rotation.x = -Math.PI / 2; glitter.rotation.z = 0.32;
    glitter.position.set(-11, 0.06, -13); scene.add(glitter);
    for (var i = 0; i < 34; i++) {
      var ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.64, 24),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.34, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2;
      var a = seeded(i * 3) * Math.PI * 2, r = 3 + seeded(i * 7) * 17;
      ring.position.set(Math.cos(a) * r * 1.15, 0.05, Math.sin(a) * r * 0.74 - 2);
      ring.userData.phase = seeded(i) * 6;
      scene.add(ring); ripples.push(ring);
    }
    for (var w = 0; w < 46; w++) {
      var wa = seeded(w * 11) * Math.PI * 2, wr = 6 + seeded(w * 5) * 20;
      var crest = sphere(0.55 + seeded(w) * 0.5, 0xe0fbff,
        Math.cos(wa) * wr * 1.18, 0.02, Math.sin(wa) * wr * 0.76 - 2, scene, 8);
      crest.scale.set(1.7, 0.22, 0.5);
      crest.rotation.y = seeded(w * 3) * 3;
      crest.material = new THREE.MeshBasicMaterial({ color: 0xd8f3f5, transparent: true, opacity: 0.5 });
    }
    var pos = [];
    for (var sp = 0; sp < 260; sp++) {
      var sa = seeded(sp * 3) * Math.PI * 2, sr = 2 + seeded(sp * 7) * 22;
      pos.push(Math.cos(sa) * sr * 1.18, 0.12, Math.sin(sa) * sr * 0.76 - 2);
    }
    var sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    sparkles = new THREE.Points(sGeo, new THREE.PointsMaterial({
      color: 0xffe6b3, size: 0.17, transparent: true, opacity: 0.85 }));
    scene.add(sparkles);
    [[-13, -6, 0xe63946], [11, -9, 0xffd60a], [-7, 5, 0xff7b54], [15, 1, 0x06d6a0]].forEach(function (b) {
      var buoy = new THREE.Group();
      cone(0.55, 1.1, b[2], 0, 0.45, 0, buoy, 10);
      cyl(0.6, 0.65, 0.3, 0xffffff, 0, 0.12, 0, buoy, 10);
      box(0.55, 0.34, 0.05, b[2], 0.3, 1.25, 0, buoy);
      buoy.position.set(b[0], 0, b[1]);
      buoy.userData.phase = b[0];
      scene.add(buoy); lanterns.push(buoy);
    });
  }

  function person(opts) {
    var g = new THREE.Group();
    box(0.34, 0.95, 0.38, opts.pants, -0.24, 0.48, 0, g);
    box(0.34, 0.95, 0.38, opts.pants, 0.24, 0.48, 0, g);
    box(0.42, 0.24, 0.64, 0x3d2b16, -0.24, 0.12, -0.08, g);
    box(0.42, 0.24, 0.64, 0x3d2b16, 0.24, 0.12, -0.08, g);
    box(0.98, 1.18, 0.58, opts.shirt, 0, 1.56, 0, g);
    box(1.02, 0.3, 0.62, opts.vest, 0, 1.88, 0, g);
    box(0.5, 0.62, 0.2, opts.vest, 0, 1.42, 0.4, g);
    var armL = cyl(0.15, 0.15, 1.05, opts.shirt, -0.57, 1.78, -0.4, g, 7);
    armL.rotation.x = 1.02;
    var armR = cyl(0.15, 0.15, 1.05, opts.shirt, 0.57, 1.78, -0.4, g, 7);
    armR.rotation.x = 1.02;
    sphere(0.19, opts.skin, -0.57, 1.54, -0.86, g, 8);
    sphere(0.19, opts.skin, 0.57, 1.54, -0.86, g, 8);
    sphere(0.47, opts.skin, 0, 2.58, 0, g, 12);
    sphere(0.07, 0x222222, -0.16, 2.65, -0.43, g, 6);
    sphere(0.07, 0x222222, 0.16, 2.65, -0.43, g, 6);
    sphere(0.1, 0xe8a2a2, -0.3, 2.48, -0.4, g, 6);
    sphere(0.1, 0xe8a2a2, 0.3, 2.48, -0.4, g, 6);
    sphere(0.09, 0xe63946, 0, 2.44, -0.45, g, 6);
    if (opts.hat === 'straw') {
      cyl(0.82, 0.86, 0.1, 0xf4d35e, 0, 2.96, 0, g, 14);
      cyl(0.47, 0.52, 0.44, 0xee964b, 0, 3.16, 0, g, 12);
      cyl(0.54, 0.54, 0.14, 0xe63946, 0, 3.0, 0, g, 12);
    } else if (opts.hat === 'captain') {
      cyl(0.52, 0.55, 0.34, 0xffffff, 0, 3.05, 0, g, 12);
      box(0.85, 0.09, 0.5, 0x1d3557, 0, 2.92, -0.42, g);
      sphere(0.13, 0xffd60a, 0, 3.08, -0.5, g, 8);
      box(0.62, 0.5, 0.16, 0x8d99ae, 0, 2.28, -0.42, g);
    } else {
      sphere(0.5, opts.hatColor || 0xe63946, 0, 2.78, 0.04, g, 10).scale.y = 0.72;
      box(0.7, 0.08, 0.45, opts.hatColor || 0xe63946, 0, 2.8, -0.55, g);
    }
    g.userData.armL = armL; g.userData.armR = armR;
    return g;
  }

  function makeSignTexture(text, bg, fg) {
    var cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = fg; ctx.lineWidth = 10; ctx.strokeRect(8, 8, 496, 112);
    ctx.fillStyle = fg; ctx.font = 'bold 58px Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 68);
    return new THREE.CanvasTexture(cv);
  }

  function buildShip() {
    boatGroup = new THREE.Group();
    var hullColors = [0x9c4a1f, 0xb45a28, 0x8a3f1a];
    for (var layer = 0; layer < 3; layer++) {
      box(13.6 - layer * 0.9, 0.62, 3.9 - layer * 0.35, hullColors[layer], -layer * 0.2, 0.35 + layer * 0.58, 0, boatGroup);
    }
    var bow = cone(1.95, 3.4, 0xb45a28, 7.9, 1.05, 0, boatGroup, 4);
    bow.rotation.z = -Math.PI / 2; bow.rotation.y = Math.PI / 4; bow.scale.set(1, 1, 0.62);
    box(14.2, 0.34, 4.35, 0xffd166, -0.2, 2.28, 0, boatGroup);
    for (var p = 0; p < 15; p++) {
      box(0.86, 0.16, 3.9, p % 2 ? 0xa9743f : 0xbc8449, -6.3 + p * 0.9, 2.5, 0, boatGroup);
    }
    for (var rp = 0; rp < 9; rp++) {
      cyl(0.07, 0.07, 0.85, 0x7a4f24, -6.2 + rp * 1.55, 2.95, -1.95, boatGroup, 6);
    }
    var rail = cyl(0.045, 0.045, 12.6, 0xe9d8a6, 0, 3.36, -1.95, boatGroup, 6);
    rail.rotation.z = Math.PI / 2;
    for (var ph = 0; ph < 6; ph++) {
      var port = cyl(0.3, 0.3, 0.12, 0xffe66d, -5 + ph * 2.1, 1.25, -2.02, boatGroup, 12);
      port.rotation.x = Math.PI / 2;
      port.material = new THREE.MeshBasicMaterial({ color: 0xffe6a3 });
    }
    var nameSign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.05),
      new THREE.MeshBasicMaterial({ map: makeSignTexture('⚓ SUNSET SEA', '#7a3b12', '#ffe6a3') }));
    nameSign.position.set(-1.4, 1.28, -2.14); nameSign.rotation.y = Math.PI;
    boatGroup.add(nameSign);
    cyl(0.13, 0.18, 6.8, 0x6a4c2f, 2.6, 5.8, 0.7, boatGroup, 8);
    var boom = cyl(0.07, 0.07, 4.6, 0x6a4c2f, 0.6, 3.6, 0.7, boatGroup, 6);
    boom.rotation.z = Math.PI / 2 - 0.12;
    var sailShape = new THREE.Shape();
    sailShape.moveTo(0, 0); sailShape.lineTo(0, 4.9); sailShape.lineTo(-3.0, 0.4); sailShape.lineTo(0, 0);
    var sail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape),
      new THREE.MeshBasicMaterial({ color: 0xf7ead2, side: THREE.DoubleSide }));
    sail.position.set(2.45, 3.7, 0.68); boatGroup.add(sail);
    var stripeShape = new THREE.Shape();
    stripeShape.moveTo(0, 2.2); stripeShape.lineTo(0, 3.1); stripeShape.lineTo(-2.5, 2.45); stripeShape.lineTo(0, 2.2);
    var stripe = new THREE.Mesh(new THREE.ShapeGeometry(stripeShape),
      new THREE.MeshBasicMaterial({ color: 0xe63946, side: THREE.DoubleSide }));
    stripe.position.set(2.44, 3.7, 0.66); boatGroup.add(stripe);
    box(1.15, 0.5, 0.06, 0xe63946, 3.25, 9.0, 0.7, boatGroup);
    sphere(0.2, 0xffd60a, 2.6, 9.3, 0.7, boatGroup, 8);
    var cabin = new THREE.Group();
    box(3.6, 2.5, 3.0, 0xfff3d6, 0, 1.25, 0, cabin);
    box(4.0, 0.3, 3.4, 0xe63946, 0, 2.65, 0, cabin);
    var croof = cone(2.9, 1.4, 0xd90429, 0, 3.45, 0, cabin, 4);
    croof.rotation.y = Math.PI / 4; croof.scale.set(1, 1, 0.82);
    box(1.0, 1.8, 0.14, 0x7a4f24, -0.9, 0.9, -1.56, cabin);
    var win = box(1.2, 1.0, 0.12, 0xffe6a3, 0.85, 1.55, -1.56, cabin);
    win.material = new THREE.MeshBasicMaterial({ color: 0xffe6a3 });
    box(1.3, 0.1, 0.14, 0xffffff, 0.85, 1.55, -1.62, cabin);
    box(0.1, 1.1, 0.14, 0xffffff, 0.85, 1.55, -1.62, cabin);
    for (var aw = 0; aw < 5; aw++) {
      var awn = box(0.72, 0.09, 1.15, aw % 2 ? 0xffffff : 0xe63946, -1.45 + aw * 0.72, 2.28, -1.95, cabin);
      awn.rotation.x = -0.45;
    }
    var shopSign = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 0.88),
      new THREE.MeshBasicMaterial({ map: makeSignTexture('🐟 FISH SHOP', '#ff8c00', '#ffffff') }));
    shopSign.position.set(0, 3.05, -1.62); shopSign.rotation.y = Math.PI;
    cabin.add(shopSign);
    cyl(0.2, 0.24, 1.0, 0x6c757d, 1.25, 3.6, 0.7, cabin, 8);
    cabin.position.set(5.4, 2.55, 0.35);
    boatGroup.add(cabin);
    box(1.0, 1.0, 1.0, 0xc98d4b, -5.6, 3.05, 0.9, boatGroup);
    box(0.78, 0.78, 0.78, 0xe0a458, -5.55, 3.95, 0.9, boatGroup);
    box(1.15, 0.55, 0.85, 0x8ecae6, -4.1, 2.85, 1.15, boatGroup);
    cyl(0.46, 0.52, 0.95, 0xa9743f, 3.9, 3.05, 1.25, boatGroup, 10);
    cyl(0.46, 0.52, 0.95, 0xbc8449, 4.85, 3.05, 1.3, boatGroup, 10);
    cyl(0.42, 0.34, 0.8, 0xe63946, -1.1, 2.95, -1.25, boatGroup, 10);
    var coil = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.16, 8, 20), mat(0xe9d8a6));
    coil.rotation.x = Math.PI / 2; coil.position.set(0.9, 2.62, -1.3); boatGroup.add(coil);
    var ringLife = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.2, 8, 20), mat(0xffffff));
    ringLife.position.set(6.6, 3.3, -1.4); boatGroup.add(ringLife);
    [[0.55, 0], [-0.55, 0], [0, 0.55], [0, -0.55]].forEach(function (o) {
      box(0.34, 0.34, 0.42, 0xe63946, 6.6 + o[0], 3.3 + o[1], -1.4, boatGroup);
    });
    function stringLights(from, to, n) {
      for (var i = 1; i < n; i++) {
        var t = i / n;
        var bulb = sphere(0.17, 0xffe66d,
          from[0] + (to[0] - from[0]) * t,
          from[1] + (to[1] - from[1]) * t - Math.sin(t * Math.PI) * 1.1,
          from[2] + (to[2] - from[2]) * t, boatGroup, 8);
        bulb.material = new THREE.MeshBasicMaterial({
          color: [0xffe66d, 0xff8fab, 0x80ffdb, 0xffb703][i % 4] });
        bulb.userData.phase = i * 1.3;
        lanterns.push(bulb);
      }
    }
    stringLights([2.6, 8.9, 0.7], [8.6, 3.4, -0.6], 9);
    stringLights([2.6, 8.9, 0.7], [-6.8, 3.6, -0.6], 10);
    var cat = new THREE.Group();
    sphere(0.34, 0xf4a259, 0, 0.32, 0, cat, 10).scale.set(1, 1.05, 0.9);
    sphere(0.27, 0xf4a259, 0, 0.78, -0.08, cat, 10);
    cone(0.11, 0.26, 0xf4a259, -0.16, 1.05, -0.08, cat, 5);
    cone(0.11, 0.26, 0xf4a259, 0.16, 1.05, -0.08, cat, 5);
    sphere(0.045, 0x222222, -0.1, 0.82, -0.33, cat, 6);
    sphere(0.045, 0x222222, 0.1, 0.82, -0.33, cat, 6);
    catTail = cyl(0.06, 0.08, 0.85, 0xe07a3f, 0.38, 0.55, 0.15, cat, 6);
    catTail.rotation.z = -0.7;
    cat.position.set(-5.55, 4.35, 0.9);
    boatGroup.add(cat);
    var captain = person({ pants: 0x1d3557, shirt: 0xffffff, vest: 0x1d3557, skin: 0xd9a066, hat: 'captain' });
    captain.position.set(3.55, 2.58, -0.9); captain.rotation.y = 0.25;
    captain.scale.set(1.08, 1.08, 1.08);
    captainArm = captain.userData.armR;
    captainArm.rotation.x = 2.6; captainArm.position.set(0.72, 2.35, -0.1);
    boatGroup.add(captain);
    var kid = person({ pants: 0x06d6a0, shirt: 0xffd60a, vest: 0xff7b54, skin: 0xf2c49b, hat: 'cap', hatColor: 0x4361ee });
    kid.position.set(-6.1, 2.58, -0.85); kid.rotation.y = -0.15;
    kid.scale.set(0.78, 0.78, 0.78);
    kidRod = new THREE.Group();
    cyl(0.03, 0.05, 3.6, 0x6a4c2f, 0, 1.8, 0, kidRod, 6);
    kidRod.position.set(0.35, 1.45, -0.85); kidRod.rotation.x = -0.85;
    kid.add(kidRod);
    boatGroup.add(kid);
    boatGroup.position.set(0.8, 0, 7.4);
    scene.add(boatGroup);
  }

  function buildAngler() {
    anglerGroup = person({ pants: 0x2a5d8f, shirt: 0x118ab2, vest: 0xff7b00, skin: 0xf2c49b, hat: 'straw' });
    rodMesh = new THREE.Group();
    cyl(0.04, 0.065, 2.2, 0x6a4c2f, 0, 1.1, 0, rodMesh, 6);
    var seg2 = cyl(0.03, 0.045, 2.0, 0x7a5a36, -0.22, 2.95, 0, rodMesh, 6);
    seg2.rotation.z = 0.22;
    var seg3 = cyl(0.018, 0.032, 1.7, 0x8a6a42, -0.72, 4.55, 0, rodMesh, 6);
    seg3.rotation.z = 0.52;
    [0.7, 1.6, 2.5, 3.4, 4.3].forEach(function (y, i) {
      var guide = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 6, 12), mat(0xffd60a));
      guide.position.set(-0.05 - i * i * 0.045, y, 0);
      rodMesh.add(guide);
    });
    cyl(0.24, 0.24, 0.17, 0xe63946, 0.2, 0.55, 0, rodMesh, 10).rotation.z = Math.PI / 2;
    sphere(0.09, 0xffd60a, 0.2, 0.3, 0.14, rodMesh, 7);
    rodTip = new THREE.Object3D(); rodTip.position.set(-1.35, 5.3, 0); rodMesh.add(rodTip);
    rodMesh.position.set(0.35, 1.45, -0.85);
    rodMesh.rotation.x = -0.78;
    anglerGroup.add(rodMesh);
    anglerGroup.scale.set(1.45, 1.45, 1.45);
    anglerGroup.position.set(-3.4, 2.58, 6.3);
    anglerGroup.rotation.y = 0.1;
    scene.add(anglerGroup);
  }

  function buildRain() {
    var rainGeo = new THREE.BufferGeometry();
    var pos = [];
    for (var r = 0; r < 700; r++) pos.push((Math.random() - 0.5) * 60, Math.random() * 24, (Math.random() - 0.5) * 44);
    rainGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    rainPoints = new THREE.Points(rainGeo,
      new THREE.PointsMaterial({ color: 0xa8dadc, size: 0.18, transparent: true, opacity: 0.8 }));
    rainPoints.visible = false;
    scene.add(rainPoints);
  }

  function buildGulls() {
    for (var i = 0; i < 9; i++) {
      var bird = new THREE.Group();
      var wingL = box(1.05, 0.06, 0.34, 0xffffff, -0.52, 0, 0, bird);
      var wingR = box(1.05, 0.06, 0.34, 0xffffff, 0.52, 0, 0, bird);
      sphere(0.22, 0xffffff, 0, 0, 0, bird, 8).scale.set(1, 0.8, 1.5);
      cone(0.09, 0.34, 0xff9e00, 0, 0, -0.42, bird, 6).rotation.x = -Math.PI / 2;
      bird.userData = { wingL: wingL, wingR: wingR, phase: i * 1.3, radius: 15 + i * 2.4, height: 9.5 + i * 0.85, speed: 0.11 + i * 0.012 };
      scene.add(bird); birds.push(bird);
    }
    var bfColors = [0xff6b9d, 0xc77dff, 0xffd60a, 0x4cc9f0];
    for (var b = 0; b < 6; b++) {
      var bf = new THREE.Group();
      var w1 = sphere(0.22, bfColors[b % bfColors.length], -0.2, 0, 0, bf, 7); w1.scale.set(1, 0.25, 0.7);
      var w2 = sphere(0.22, bfColors[b % bfColors.length], 0.2, 0, 0, bf, 7); w2.scale.set(1, 0.25, 0.7);
      bf.userData = { w1: w1, w2: w2, phase: b * 2.1, cx: -17 + b * 6.5, cz: -10 + (b % 3) * 3 };
      scene.add(bf); butterflies.push(bf);
    }
  }

  function init(container) {
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 240);
    camera.position.set(0, 17.5, 27.5);
    camera.lookAt(0, 1.0, -2.5);
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.76;
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.appendChild(renderer.domElement);
    clock = new THREE.Clock();
    buildSkyAndLights();
    buildOcean();
    buildIslandsAndLighthouse();
    buildShip();
    buildAngler();
    buildRain();
    buildGulls();
    window.addEventListener('resize', function () {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
    return { scene: scene, camera: camera, renderer: renderer };
  }

  function applySpotPalette(spot, timePhase) {
    var sky = new THREE.Color(spot.sky);
    sky.lerp(new THREE.Color(0x51648f), 0.3);
    if (timePhase === 2) sky.lerp(new THREE.Color(0xe07b4a), 0.55);
    if (timePhase === 0) sky.lerp(new THREE.Color(0xe8b07d), 0.4);
    scene.background.copy(sky);
    scene.fog.color.copy(sky).lerp(new THREE.Color(0x6b7fa6), 0.3);
    waterMesh.material.color.setHex(spot.water);
    sunMesh.position.x = timePhase === 0 ? -21 : (timePhase === 2 ? 17 : -17);
    sunMesh.position.y = timePhase === 1 ? 11 : 8.5;
    sunLight.intensity = timePhase === 2 ? 0.52 : 0.58;
    hemiLight.intensity = timePhase === 2 ? 0.56 : 0.62;
  }

  function setRain(on) { rainPoints.visible = !!on; }
  function setAnglerPose(p) { pose = p; }

  function update(dt) {
    T += dt;
    waterMesh.position.y = Math.sin(T * 1.3) * 0.05;
    sparkles.material.opacity = 0.55 + Math.sin(T * 3.2) * 0.3;
    clouds.forEach(function (cloud, i) {
      cloud.position.x += dt * (0.35 + i * 0.03);
      if (cloud.position.x > 44) cloud.position.x = -44;
    });
    ripples.forEach(function (ring) {
      var s = 1 + ((T * 0.55 + ring.userData.phase) % 1.7);
      ring.scale.set(s, s, 1);
      ring.material.opacity = Math.max(0, 0.55 - ((T * 0.55 + ring.userData.phase) % 1.7) * 0.32);
    });
    var bob = Math.sin(T * 1.15) * 0.16;
    boatGroup.position.y = bob;
    boatGroup.rotation.z = Math.sin(T * 0.9) * 0.016;
    boatGroup.rotation.x = Math.sin(T * 0.7) * 0.01;
    anglerGroup.position.y = 2.58 + bob + Math.sin(T * 2) * 0.03;
    var rodTarget = pose === 'charging' ? -0.45 : pose === 'casting' ? -1.15 :
      pose === 'reeling' ? -0.95 + Math.sin(T * 5.5) * 0.14 :
      pose === 'lifted' ? -0.55 : -0.78 + Math.sin(T * 1.7) * 0.035;
    rodMesh.rotation.x += (rodTarget - rodMesh.rotation.x) * Math.min(1, dt * 7);
    if (captainArm) captainArm.rotation.z = Math.sin(T * 4.2) * 0.55;
    if (kidRod) kidRod.rotation.x = -0.85 + Math.sin(T * 1.9) * 0.09;
    if (catTail) catTail.rotation.x = Math.sin(T * 3.4) * 0.5;
    lanterns.forEach(function (l) {
      if (l.geometry && l.geometry.type === 'SphereGeometry') {
        var s = 1 + Math.sin(T * 4 + l.userData.phase) * 0.22;
        l.scale.set(s, s, s);
      } else {
        l.position.y = Math.sin(T * 1.6 + l.userData.phase) * 0.18;
        l.rotation.z = Math.sin(T * 1.3 + l.userData.phase) * 0.12;
      }
    });
    if (lighthouseTower && lighthouseTower.userData.beamPivot) {
      lighthouseTower.userData.beamPivot.rotation.y = T * 0.45;
    }
    birds.forEach(function (bird) {
      var u = bird.userData, a = T * u.speed + u.phase;
      bird.position.set(Math.cos(a) * u.radius, u.height + Math.sin(T * 2 + u.phase) * 0.6, Math.sin(a) * u.radius * 0.6 - 6);
      bird.rotation.y = -a + Math.PI;
      var flap = Math.sin(T * 8 + u.phase) * 0.6;
      u.wingL.rotation.z = flap; u.wingR.rotation.z = -flap;
    });
    butterflies.forEach(function (bf) {
      var u = bf.userData;
      bf.position.set(u.cx + Math.sin(T * 0.7 + u.phase) * 2.4,
        2.2 + Math.sin(T * 2.2 + u.phase) * 0.55,
        u.cz + Math.cos(T * 0.55 + u.phase) * 1.8);
      var flap = Math.sin(T * 16 + u.phase) * 0.9;
      u.w1.rotation.z = flap; u.w2.rotation.z = -flap;
    });
    if (rainPoints.visible) {
      rainPoints.position.y -= dt * 14;
      if (rainPoints.position.y < -24) rainPoints.position.y = 0;
    }
  }

  function rodTipWorld(out) { return rodTip.getWorldPosition(out || new THREE.Vector3()); }

  window.WorldScene = {
    init: init, update: update, applySpotPalette: applySpotPalette, setRain: setRain,
    setAnglerPose: setAnglerPose, rodTipWorld: rodTipWorld,
    get scene() { return scene; }, get camera() { return camera; },
    get renderer() { return renderer; }, get clock() { return clock; }
  };
})();
