// Sunny Cove Fishing — bright dense low-poly 3D world built entirely from code.
(function () {
  'use strict';

  var scene, camera, renderer, clock;
  var waterMesh, sunMesh, clouds = [], birds = [], butterflies = [], ripples = [];
  var waterfallGroup, rainPoints, anglerGroup, rodTip, rodMesh, boatGroup;
  var hemiLight, sunLight;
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
    scene.background = new THREE.Color(0x5f87b8);
    scene.fog = new THREE.Fog(0x8fa8c8, 55, 110);
    hemiLight = new THREE.HemisphereLight(0xcfd8ec, 0x2a6b45, 0.62);
    scene.add(hemiLight);
    sunLight = new THREE.DirectionalLight(0xffd9a3, 0.58);
    sunLight.position.set(18, 17, 10);
    scene.add(sunLight);
    // Sun with rays
    sunMesh = new THREE.Group();
    var core = sphere(2.1, 0xf2a541, 0, 0, 0, sunMesh, 16);
    core.material = new THREE.MeshBasicMaterial({ color: 0xf2a541 });
    var halo = sphere(2.8, 0xf7c873, 0, 0, -0.4, sunMesh, 16);
    halo.material = new THREE.MeshBasicMaterial({ color: 0xf7c873, transparent: true, opacity: 0.32 });
    for (var i = 0; i < 8; i++) {
      var ray = box(0.35, 1.3, 0.1, 0xf2a541, Math.cos(i * Math.PI / 4) * 3.6, Math.sin(i * Math.PI / 4) * 3.6, -0.2, sunMesh);
      ray.material = new THREE.MeshBasicMaterial({ color: 0xf2a541 });
      ray.rotation.z = i * Math.PI / 4 + Math.PI / 2;
    }
    sunMesh.position.set(-19, 11.5, -34);
    scene.add(sunMesh);
    // Puffy clouds
    for (var c = 0; c < 9; c++) {
      var cloud = new THREE.Group();
      var puffs = 3 + Math.floor(seeded(c) * 3);
      for (var p = 0; p < puffs; p++) {
        var s = sphere(1 + seeded(c * 10 + p) * 1.1, 0xffffff, p * 1.5 - puffs * 0.7, seeded(p + c) * 0.5, 0, cloud, 10);
        s.material = new THREE.MeshBasicMaterial({ color: 0xd8c6bd });
        s.scale.y = 0.62;
      }
      cloud.position.set(-30 + c * 7.5 + seeded(c * 3) * 3, 13 + seeded(c * 7) * 5, -30 - seeded(c) * 8);
      scene.add(cloud); clouds.push(cloud);
    }
  }

  function buildMountainsAndHills() {
    var layers = [
      { z: -38, color: 0x5b8e7d, snow: true,  base: 9 },
      { z: -30, color: 0x40916c, snow: true,  base: 7 },
      { z: -24, color: 0x52b788, snow: false, base: 5 }
    ];
    layers.forEach(function (layer, li) {
      for (var i = 0; i < 9; i++) {
        var h = layer.base + seeded(li * 20 + i) * 7;
        var x = -36 + i * 9 + seeded(i + li) * 3;
        cone(6 + seeded(i * 3 + li) * 3, h, layer.color, x, h / 2 - 1, layer.z, scene, 6);
        if (layer.snow) cone(1.8, h * 0.28, 0xffffff, x, h - 1 - h * 0.12, layer.z, scene, 6);
      }
    });
    // Rolling side hills
    [[-24, -6, 0x74c69d], [24, -8, 0x74c69d], [-22, 8, 0x95d5b2], [23, 7, 0x95d5b2]].forEach(function (h) {
      var hill = sphere(7, h[2], h[0], -3.4, h[1], scene, 12);
      hill.scale.y = 0.55;
    });
  }

  function buildGroundAndLake() {
    var grass = new THREE.Mesh(new THREE.CircleGeometry(46, 40), mat(0x3f9e4d));
    grass.rotation.x = -Math.PI / 2; grass.position.y = -0.25; scene.add(grass);
    var meadow = new THREE.Mesh(new THREE.CircleGeometry(30, 36), mat(0x4cab57));
    meadow.rotation.x = -Math.PI / 2; meadow.position.y = -0.18; scene.add(meadow);
    // Sandy shore ring
    var sand = new THREE.Mesh(new THREE.CircleGeometry(17.6, 44), mat(0xd9bd7f));
    sand.rotation.x = -Math.PI / 2; sand.scale.set(1.18, 0.82, 1); sand.position.y = -0.08; scene.add(sand);
    // Clear turquoise water — fish visible swimming beneath
    waterMesh = new THREE.Mesh(
      new THREE.CircleGeometry(16.4, 48),
      new THREE.MeshLambertMaterial({ color: 0x0f7d8c, transparent: true, opacity: 0.58, flatShading: true })
    );
    waterMesh.rotation.x = -Math.PI / 2; waterMesh.scale.set(1.18, 0.82, 1);
    waterMesh.position.y = 0; scene.add(waterMesh);
    // Deep centre tint
    var deep = new THREE.Mesh(new THREE.CircleGeometry(10, 36),
      new THREE.MeshLambertMaterial({ color: 0x0a5f7d, transparent: true, opacity: 0.42 }));
    deep.rotation.x = -Math.PI / 2; deep.scale.set(1.25, 0.8, 1); deep.position.y = -0.55; scene.add(deep);
    // Animated ripple rings
    for (var i = 0; i < 22; i++) {
      var ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 24),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.34, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2;
      var a = seeded(i * 3) * Math.PI * 2, r = 3 + seeded(i * 7) * 12;
      ring.position.set(Math.cos(a) * r * 1.1, 0.04, Math.sin(a) * r * 0.72);
      ring.userData.phase = seeded(i) * 6;
      scene.add(ring); ripples.push(ring);
    }
    // Lily pads with pink lotus flowers
    for (var l = 0; l < 16; l++) {
      var la = seeded(l * 11) * Math.PI * 2, lr = 6 + seeded(l * 13) * 9;
      var lx = Math.cos(la) * lr * 1.12, lz = Math.sin(la) * lr * 0.7;
      var pad = cyl(0.75, 0.75, 0.07, l % 2 ? 0x2d9d4e : 0x3cb95c, lx, 0.06, lz, scene, 12);
      pad.scale.z = 0.85;
      if (l % 2 === 0) {
        for (var petal = 0; petal < 5; petal++) {
          var pa = petal / 5 * Math.PI * 2;
          var pet = cone(0.16, 0.42, 0xff8fab, lx + Math.cos(pa) * 0.2, 0.3, lz + Math.sin(pa) * 0.2, scene, 6);
          pet.rotation.set(Math.sin(pa) * 0.6, 0, -Math.cos(pa) * 0.6);
        }
        sphere(0.14, 0xffd60a, lx, 0.34, lz, scene, 8);
      }
    }
  }

  function buildTreesAndFlowers() {
    var greens = [0x2d9d4e, 0x40916c, 0x57cc5e, 0x1b7a43];
    var accents = [0xff9e00, 0xff6b9d, 0xffd60a, 0xff7b54];
    for (var i = 0; i < 46; i++) {
      var a = (i / 46) * Math.PI * 2 + seeded(i) * 0.25;
      var r = 20.5 + seeded(i * 5) * 7;
      var x = Math.cos(a) * r * 1.12, z = Math.sin(a) * r * 0.78 - 2;
      if (z > 13 && Math.abs(x) < 9) continue; // keep dock view clear
      var tree = new THREE.Group();
      var trunkH = 1.4 + seeded(i * 2) * 0.9;
      cyl(0.22, 0.32, trunkH, 0x8b5a2b, 0, trunkH / 2, 0, tree, 7);
      var accent = i % 5 === 0;
      var leafColor = accent ? accents[i % accents.length] : greens[i % greens.length];
      if (i % 3 === 0) { // pine
        cone(1.5, 2.6, leafColor, 0, trunkH + 1.5, 0, tree, 8);
        cone(1.1, 2.0, leafColor, 0, trunkH + 2.7, 0, tree, 8);
        cone(0.7, 1.4, leafColor, 0, trunkH + 3.8, 0, tree, 8);
      } else { // round canopy with fruit dots
        sphere(1.5, leafColor, 0, trunkH + 1.5, 0, tree, 10);
        sphere(1.05, leafColor, 0.9, trunkH + 1.0, 0.4, tree, 9);
        sphere(0.95, leafColor, -0.9, trunkH + 1.1, -0.3, tree, 9);
        for (var f = 0; f < 5; f++) {
          var fa = seeded(i * 9 + f) * Math.PI * 2;
          sphere(0.14, 0xff3b30, Math.cos(fa) * 1.35, trunkH + 1.3 + seeded(f + i) * 0.8, Math.sin(fa) * 1.35, tree, 6);
        }
      }
      var s = 0.85 + seeded(i * 4) * 0.7;
      tree.scale.set(s, s, s);
      tree.position.set(x, 0, z);
      scene.add(tree);
    }
    // Flower meadow dots + grass tufts around shore
    var flowerColors = [0xff6b9d, 0xffd60a, 0xffffff, 0xc77dff, 0xff7b54];
    for (var n = 0; n < 130; n++) {
      var na = seeded(n * 3 + 1) * Math.PI * 2, nr = 18 + seeded(n * 7) * 9;
      var nx = Math.cos(na) * nr * 1.14, nz = Math.sin(na) * nr * 0.76;
      if (nz > 12 && Math.abs(nx) < 8) continue;
      cyl(0.03, 0.03, 0.4, 0x2d9d4e, nx, 0.2, nz, scene, 5);
      sphere(0.15, flowerColors[n % flowerColors.length], nx, 0.46, nz, scene, 7);
    }
    for (var g = 0; g < 70; g++) {
      var ga = seeded(g * 13) * Math.PI * 2, gr = 17.8 + seeded(g * 3) * 8;
      cone(0.22, 0.65, g % 2 ? 0x3cb95c : 0x57cc5e,
        Math.cos(ga) * gr * 1.14, 0.3, Math.sin(ga) * gr * 0.76, scene, 5);
    }
    // Grey shoreline rocks
    for (var rk = 0; rk < 20; rk++) {
      var ra = seeded(rk * 17) * Math.PI * 2, rr = 16.8 + seeded(rk * 2) * 2.2;
      var rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45 + seeded(rk) * 0.7), mat(rk % 2 ? 0x9aa5b1 : 0x7d8590));
      rock.position.set(Math.cos(ra) * rr * 1.16, 0.25, Math.sin(ra) * rr * 0.8);
      rock.rotation.set(seeded(rk) * 3, seeded(rk * 2) * 3, 0);
      scene.add(rock);
    }
  }

  function makeSignTexture(text, bg, fg) {
    var cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = fg; ctx.lineWidth = 10; ctx.strokeRect(8, 8, 496, 112);
    ctx.fillStyle = fg; ctx.font = 'bold 64px Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 68);
    return new THREE.CanvasTexture(cv);
  }

  function buildDockShopBoat() {
    // Wooden dock with plank texture feel (alternating browns) + posts + crates + lantern
    var dock = new THREE.Group();
    for (var p = 0; p < 11; p++) {
      box(3.4, 0.22, 0.78, p % 2 ? 0xa9743f : 0xbc8449, 0, 0.55, -p * 0.82, dock);
    }
    [[-1.5, 0], [1.5, 0], [-1.5, -4], [1.5, -4], [-1.5, -8], [1.5, -8]].forEach(function (pos) {
      cyl(0.16, 0.16, 1.5, 0x7a4f24, pos[0], 0, pos[1], dock, 7);
    });
    box(0.9, 0.9, 0.9, 0xc98d4b, 1.15, 1.1, -1.2, dock);            // crate
    box(0.7, 0.7, 0.7, 0xe0a458, 1.2, 1.9, -1.2, dock);
    cyl(0.42, 0.34, 0.8, 0xe63946, -1.25, 1.05, -2.4, dock, 10);   // bucket
    cyl(0.07, 0.07, 2.2, 0x5a3d1e, -1.45, 1.7, -7.6, dock, 6);     // lantern post
    var lamp = sphere(0.3, 0xffd60a, -1.45, 2.95, -7.6, dock, 10);
    lamp.material = new THREE.MeshBasicMaterial({ color: 0xffe66d });
    dock.position.set(-3.2, 0, 14.6);
    scene.add(dock);

    // Fish shop hut: cream walls, red roof, striped awning, FISH SHOP sign, barrels
    var shop = new THREE.Group();
    box(5.4, 3.2, 4.2, 0xfff3d6, 0, 1.6, 0, shop);
    box(5.8, 0.35, 4.6, 0xe63946, 0, 3.35, 0, shop);
    var roof = cone(4.4, 2.0, 0xd90429, 0, 4.5, 0, shop, 4);
    roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.78);
    box(1.3, 2.2, 0.15, 0x7a4f24, -1.2, 1.1, 2.16, shop);           // door
    box(1.5, 1.2, 0.12, 0x8ecae6, 1.3, 1.9, 2.16, shop);            // window
    box(1.6, 0.12, 0.14, 0xffffff, 1.3, 1.9, 2.24, shop);
    box(0.12, 1.3, 0.14, 0xffffff, 1.3, 1.9, 2.24, shop);
    for (var aw = 0; aw < 6; aw++) {                                 // striped awning
      var stripe = box(0.85, 0.1, 1.5, aw % 2 ? 0xffffff : 0xe63946, -2.1 + aw * 0.85, 2.85, 2.7, shop);
      stripe.rotation.x = 0.45;
    }
    var sign = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.15),
      new THREE.MeshBasicMaterial({ map: makeSignTexture('🐟 FISH SHOP', '#ff8c00', '#ffffff') }));
    sign.position.set(0, 3.95, 2.35); shop.add(sign);
    cyl(0.5, 0.55, 1.0, 0xa9743f, 3.3, 0.5, 1.6, shop, 10);         // barrels
    cyl(0.5, 0.55, 1.0, 0xbc8449, 3.3, 0.5, 0.4, shop, 10);
    box(1.1, 0.8, 0.8, 0xc98d4b, -3.2, 0.4, 1.8, shop);
    shop.position.set(15.5, 0, -7.5); shop.rotation.y = -0.5;
    scene.add(shop);

    // Colourful rowboat with sail, bobbing on the water
    boatGroup = new THREE.Group();
    var hull = box(3.6, 0.8, 1.7, 0xff6b35, 0, 0.45, 0, boatGroup);
    hull.scale.set(1, 1, 1);
    box(3.9, 0.3, 1.95, 0xffd166, 0, 0.9, 0, boatGroup);
    box(0.9, 0.25, 1.5, 0xa9743f, -0.9, 1.05, 0, boatGroup);
    box(0.9, 0.25, 1.5, 0xa9743f, 0.9, 1.05, 0, boatGroup);
    cyl(0.09, 0.09, 3.6, 0x7a4f24, 0, 2.6, 0, boatGroup, 7);
    var sailShape = new THREE.Shape();
    sailShape.moveTo(0, 0); sailShape.lineTo(0, 3.0); sailShape.lineTo(1.9, 0.25); sailShape.lineTo(0, 0);
    var sail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape),
      new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
    sail.position.set(0.12, 1.25, 0); boatGroup.add(sail);
    var flag = box(0.7, 0.4, 0.05, 0xe63946, 0.42, 4.35, 0, boatGroup);
    flag.rotation.z = 0.15;
    boatGroup.position.set(-12.5, 0.05, 3.5); boatGroup.rotation.y = 0.7;
    scene.add(boatGroup);

    // Second small boat near shop
    var boat2 = boatGroup.clone();
    boat2.position.set(12.8, 0.05, 4.5); boat2.rotation.y = -0.9; boat2.scale.set(0.75, 0.75, 0.75);
    scene.add(boat2);
  }

  function buildAngler() {
    anglerGroup = new THREE.Group();
    // Legs + boots
    box(0.34, 0.95, 0.38, 0x2a5d8f, -0.24, 0.48, 0, anglerGroup);
    box(0.34, 0.95, 0.38, 0x2a5d8f, 0.24, 0.48, 0, anglerGroup);
    box(0.4, 0.22, 0.6, 0x3d2b16, -0.24, 0.11, -0.08, anglerGroup);
    box(0.4, 0.22, 0.6, 0x3d2b16, 0.24, 0.11, -0.08, anglerGroup);
    // Torso: bright orange vest over teal shirt
    box(0.95, 1.15, 0.55, 0xff7b00, 0, 1.55, 0, anglerGroup);
    box(0.99, 0.3, 0.59, 0xffd60a, 0, 1.85, 0, anglerGroup);
    // Arms reaching forward to the rod
    var armL = cyl(0.15, 0.15, 1.05, 0x118ab2, -0.55, 1.75, -0.42, anglerGroup, 7);
    armL.rotation.x = 1.05;
    var armR = cyl(0.15, 0.15, 1.05, 0x118ab2, 0.55, 1.75, -0.42, anglerGroup, 7);
    armR.rotation.x = 1.05;
    sphere(0.19, 0xf2c49b, -0.55, 1.52, -0.88, anglerGroup, 8);
    sphere(0.19, 0xf2c49b, 0.55, 1.52, -0.88, anglerGroup, 8);
    // Head + smile + straw hat
    sphere(0.46, 0xf2c49b, 0, 2.55, 0, anglerGroup, 12);
    sphere(0.07, 0x222222, -0.16, 2.62, -0.42, anglerGroup, 6);
    sphere(0.07, 0x222222, 0.16, 2.62, -0.42, anglerGroup, 6);
    sphere(0.09, 0xe63946, 0, 2.42, -0.44, anglerGroup, 6);
    cyl(0.78, 0.82, 0.1, 0xf4d35e, 0, 2.92, 0, anglerGroup, 14);
    cyl(0.46, 0.5, 0.42, 0xee964b, 0, 3.12, 0, anglerGroup, 12);
    // Fishing rod angled up toward the lake centre
    rodMesh = new THREE.Group();
    var rod = cyl(0.035, 0.06, 4.6, 0x6a4c2f, 0, 2.3, 0, rodMesh, 6);
    rod.rotation.z = 0.06;
    cyl(0.22, 0.22, 0.16, 0xe63946, 0.18, 0.55, 0, rodMesh, 10).rotation.z = Math.PI / 2; // reel
    rodTip = new THREE.Object3D(); rodTip.position.set(-0.28, 4.6, 0); rodMesh.add(rodTip);
    rodMesh.position.set(0.35, 1.45, -0.85);
    rodMesh.rotation.x = -0.72;
    anglerGroup.add(rodMesh);
    anglerGroup.position.set(-3.2, 0.66, 12.6);
    anglerGroup.rotation.y = 0.12;
    scene.add(anglerGroup);
  }

  function buildWaterfallAndRain() {
    waterfallGroup = new THREE.Group();
    for (var i = 0; i < 7; i++) {
      var rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.6 + seeded(i * 3) * 1.6),
        mat(i % 2 ? 0x8d99ae : 0x6c757d));
      rock.position.set(-4 + i * 1.35, 1.2 + seeded(i) * 2.4, seeded(i * 2) * 1.2);
      waterfallGroup.add(rock);
    }
    var falls = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 7.5),
      new THREE.MeshBasicMaterial({ color: 0xbde0fe, transparent: true, opacity: 0.75, side: THREE.DoubleSide }));
    falls.position.set(0, 3.4, 1.3); falls.rotation.x = 0.12;
    waterfallGroup.add(falls);
    for (var s = 0; s < 12; s++) {
      sphere(0.4 + seeded(s) * 0.5, 0xffffff, -1.8 + seeded(s * 4) * 3.6, 0.35, 2.1 + seeded(s * 2), waterfallGroup, 8);
    }
    waterfallGroup.position.set(-15, 0, -13.5);
    waterfallGroup.rotation.y = 0.55;
    waterfallGroup.visible = false;
    scene.add(waterfallGroup);

    var rainGeo = new THREE.BufferGeometry();
    var pos = [];
    for (var r = 0; r < 700; r++) pos.push((Math.random() - 0.5) * 55, Math.random() * 22, (Math.random() - 0.5) * 40);
    rainGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    rainPoints = new THREE.Points(rainGeo,
      new THREE.PointsMaterial({ color: 0xa8dadc, size: 0.18, transparent: true, opacity: 0.8 }));
    rainPoints.visible = false;
    scene.add(rainPoints);
  }

  function buildBirdsAndButterflies() {
    for (var i = 0; i < 7; i++) {
      var bird = new THREE.Group();
      var wingL = box(0.9, 0.06, 0.32, i % 2 ? 0x4361ee : 0xff6b9d, -0.45, 0, 0, bird);
      var wingR = box(0.9, 0.06, 0.32, i % 2 ? 0x4361ee : 0xff6b9d, 0.45, 0, 0, bird);
      sphere(0.2, 0xffffff, 0, 0, 0, bird, 8);
      bird.userData = { wingL: wingL, wingR: wingR, phase: i * 1.3, radius: 16 + i * 2.2, height: 10 + i * 0.8, speed: 0.12 + i * 0.012 };
      scene.add(bird); birds.push(bird);
    }
    var bfColors = [0xff6b9d, 0xc77dff, 0xffd60a, 0x4cc9f0, 0xff7b54];
    for (var b = 0; b < 8; b++) {
      var bf = new THREE.Group();
      var w1 = sphere(0.22, bfColors[b % bfColors.length], -0.2, 0, 0, bf, 7); w1.scale.set(1, 0.25, 0.7);
      var w2 = sphere(0.22, bfColors[b % bfColors.length], 0.2, 0, 0, bf, 7); w2.scale.set(1, 0.25, 0.7);
      bf.userData = { w1: w1, w2: w2, phase: b * 2.1, cx: -14 + b * 4, cz: 9 + (b % 3) * 2 };
      scene.add(bf); butterflies.push(bf);
    }
  }

  function init(container) {
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 220);
    camera.position.set(0, 21, 27);
    camera.lookAt(0, 0.5, -3);
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.74;
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.appendChild(renderer.domElement);
    clock = new THREE.Clock();
    buildSkyAndLights();
    buildMountainsAndHills();
    buildGroundAndLake();
    buildTreesAndFlowers();
    buildDockShopBoat();
    buildAngler();
    buildWaterfallAndRain();
    buildBirdsAndButterflies();
    window.addEventListener('resize', function () {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
    return { scene: scene, camera: camera, renderer: renderer };
  }

  function applySpotPalette(spot, timePhase) {
    // timePhase: 0 morning, 1 midday, 2 afternoon/sunset tint
    var sky = new THREE.Color(spot.sky);
    sky.lerp(new THREE.Color(0x51648f), 0.28);
    if (timePhase === 2) sky.lerp(new THREE.Color(0xe07b4a), 0.6);
    if (timePhase === 0) sky.lerp(new THREE.Color(0xe8b07d), 0.42);
    scene.background.copy(sky);
    scene.fog.color.copy(sky).lerp(new THREE.Color(0x6b7fa6), 0.3);
    waterMesh.material.color.setHex(spot.water);
    sunMesh.position.x = timePhase === 0 ? -22 : (timePhase === 2 ? 20 : -19);
    sunMesh.position.y = timePhase === 1 ? 13 : 9;
    sunLight.intensity = timePhase === 2 ? 0.5 : 0.58;
    hemiLight.intensity = timePhase === 2 ? 0.55 : 0.62;
    waterfallGroup.visible = spot.id === 2;
  }

  function setRain(on) { rainPoints.visible = !!on; }

  function update(dt) {
    T += dt;
    waterMesh.position.y = Math.sin(T * 1.4) * 0.045;
    clouds.forEach(function (cloud, i) {
      cloud.position.x += dt * (0.35 + i * 0.03);
      if (cloud.position.x > 42) cloud.position.x = -42;
    });
    ripples.forEach(function (ring) {
      var s = 1 + ((T * 0.55 + ring.userData.phase) % 1.6);
      ring.scale.set(s, s, 1);
      ring.material.opacity = Math.max(0, 0.55 - ((T * 0.55 + ring.userData.phase) % 1.6) * 0.34);
    });
    boatGroup.position.y = 0.05 + Math.sin(T * 1.6) * 0.14;
    boatGroup.rotation.z = Math.sin(T * 1.3) * 0.045;
    anglerGroup.position.y = 0.66 + Math.sin(T * 2) * 0.03;
    rodMesh.rotation.x = -0.72 + Math.sin(T * 1.7) * 0.03;
    birds.forEach(function (bird) {
      var u = bird.userData, a = T * u.speed + u.phase;
      bird.position.set(Math.cos(a) * u.radius, u.height + Math.sin(T * 2 + u.phase) * 0.6, Math.sin(a) * u.radius * 0.6 - 6);
      bird.rotation.y = -a;
      var flap = Math.sin(T * 9 + u.phase) * 0.65;
      u.wingL.rotation.z = flap; u.wingR.rotation.z = -flap;
    });
    butterflies.forEach(function (bf) {
      var u = bf.userData;
      bf.position.set(u.cx + Math.sin(T * 0.7 + u.phase) * 2.4,
        1.3 + Math.sin(T * 2.2 + u.phase) * 0.55,
        u.cz + Math.cos(T * 0.55 + u.phase) * 1.8);
      var flap = Math.sin(T * 16 + u.phase) * 0.9;
      u.w1.rotation.z = flap; u.w2.rotation.z = -flap;
    });
    if (rainPoints.visible) {
      rainPoints.position.y -= dt * 14;
      if (rainPoints.position.y < -22) rainPoints.position.y = 0;
    }
    if (waterfallGroup.visible) waterfallGroup.position.y = Math.sin(T * 3) * 0.06;
  }

  function rodTipWorld(out) { return rodTip.getWorldPosition(out || new THREE.Vector3()); }

  window.WorldScene = {
    init: init, update: update, applySpotPalette: applySpotPalette, setRain: setRain,
    rodTipWorld: rodTipWorld,
    get scene() { return scene; }, get camera() { return camera; },
    get renderer() { return renderer; }, get clock() { return clock; }
  };
})();
