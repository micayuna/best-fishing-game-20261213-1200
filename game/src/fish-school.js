// Sunny Cove Fishing — 30 bright low-poly fish swimming visibly under clear water.
(function () {
  'use strict';

  var fishes = [];
  var jumpers = [];
  var sceneRef = null;

  // Build one chunky, readable low-poly fish in species colours.
  function buildFishMesh(species, scale) {
    var g = new THREE.Group();
    var bodyMat = new THREE.MeshLambertMaterial({ color: species.color, flatShading: true });
    var finMat = new THREE.MeshLambertMaterial({ color: species.fin, flatShading: true });

    var body = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), bodyMat);
    body.scale.set(1.55, 0.82, 0.52);
    g.add(body);
    // Belly highlight
    var belly = new THREE.Mesh(new THREE.SphereGeometry(0.46, 9, 7),
      new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true, transparent: true, opacity: 0.55 }));
    belly.scale.set(1.4, 0.6, 0.46); belly.position.y = -0.18;
    g.add(belly);
    // Stripes for instant species readability
    for (var s = 0; s < 2; s++) {
      var stripe = new THREE.Mesh(new THREE.TorusGeometry(0.42 - s * 0.06, 0.07, 6, 14), finMat);
      stripe.position.x = 0.18 - s * 0.42;
      stripe.rotation.y = Math.PI / 2;
      stripe.scale.set(1, 1, 0.62);
      g.add(stripe);
    }
    // Wagging tail (pivot group so it swings)
    var tailPivot = new THREE.Group(); tailPivot.position.x = -0.78;
    var tail = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.85, 4), finMat);
    tail.rotation.z = Math.PI / 2; tail.scale.z = 0.28; tail.position.x = -0.38;
    tailPivot.add(tail); g.add(tailPivot);
    // Dorsal + side fins
    var dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.55, 4), finMat);
    dorsal.position.set(-0.05, 0.52, 0); dorsal.scale.z = 0.3;
    g.add(dorsal);
    [-1, 1].forEach(function (side) {
      var fin = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 4), finMat);
      fin.position.set(0.28, -0.18, side * 0.34);
      fin.rotation.x = side * 1.15; fin.scale.z = 0.35;
      g.add(fin);
    });
    // Big friendly eyes
    [-1, 1].forEach(function (side) {
      var eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xffffff }));
      eye.position.set(0.58, 0.16, side * 0.26); g.add(eye);
      var pupil = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0x1a1a2e }));
      pupil.position.set(0.66, 0.16, side * 0.3); g.add(pupil);
    });
    // Mouth
    var mouth = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.045, 6, 12),
      new THREE.MeshBasicMaterial({ color: 0xe63946 }));
    mouth.position.set(0.84, -0.06, 0); mouth.rotation.y = Math.PI / 2;
    g.add(mouth);

    g.scale.set(scale, scale, scale);
    g.userData.tailPivot = tailPivot;
    g.userData.body = body;
    return g;
  }

  function init(scene) {
    sceneRef = scene;
    var species = window.FishData.SPECIES;
    // Guarantee hero species are present + fill the lake with 38 fish.
    var order = [15, 11, 14, 8, 3, 12, 4, 13, 6, 9, 2, 0, 1, 5, 7, 10];
    for (var i = 0; i < 38; i++) {
      var sp = species[order[i % order.length]];
      var scale = sp.rarity === 'Legendary' ? 1.5 : (sp.rarity === 'Epic' ? 1.28 : 0.92 + (i % 4) * 0.13);
      var mesh = buildFishMesh(sp, scale);
      var angle = (i / 38) * Math.PI * 2 + (i % 5) * 0.4;
      var radius = 3.2 + (i % 7) * 1.75;
      var fish = {
        mesh: mesh, species: sp, angle: angle, radius: radius,
        speed: (0.14 + (i % 5) * 0.035) * (i % 3 === 0 ? -1 : 1),
        depth: -0.42 - (i % 3) * 0.22, phase: i * 1.7,
        mode: 'swim', target: null, baseScale: scale
      };
      scene.add(mesh);
      fishes.push(fish);
    }
    // Six leaping fish arc out of the water on a loop (frenzy energy, always alive).
    [11, 3, 12, 9, 0, 13].forEach(function (si, j) {
      var jm = buildFishMesh(species[si], 1.05);
      scene.add(jm);
      jumpers.push({ mesh: jm, cx: -9 + j * 3.6, cz: -4.5 + (j % 3) * 3.4,
                     phase: j * 1.35, dir: j % 2 ? -1 : 1 });
    });
  }

  function update(dt, t) {
    fishes.forEach(function (fish) {
      var mesh = fish.mesh;
      if (fish.mode === 'swim') {
        fish.angle += dt * fish.speed;
        var wobble = Math.sin(t * 0.9 + fish.phase) * 0.7;
        var x = Math.cos(fish.angle) * (fish.radius + wobble) * 1.14;
        var z = Math.sin(fish.angle) * (fish.radius + wobble) * 0.74;
        mesh.position.set(x, fish.depth + Math.sin(t * 2 + fish.phase) * 0.09, z);
        var dir = fish.speed > 0 ? 1 : -1;
        mesh.rotation.y = -fish.angle + (dir > 0 ? 0 : Math.PI);
        mesh.rotation.z = Math.sin(t * 3 + fish.phase) * 0.08;
      } else if (fish.mode === 'approach' && fish.target) {
        var to = fish.target.clone().sub(mesh.position); to.y = 0;
        var dist = to.length();
        if (dist > 0.35) {
          to.normalize();
          mesh.position.add(to.multiplyScalar(dt * 3.4));
          mesh.position.y += ((-0.3) - mesh.position.y) * dt * 2;
          mesh.rotation.y = Math.atan2(-to.z, to.x);
        } else {
          mesh.position.y = -0.3 + Math.sin(t * 6) * 0.08;
          mesh.rotation.y += Math.sin(t * 4) * dt * 1.4;
        }
      } else if (fish.mode === 'fight') {
        mesh.position.y = -0.12 + Math.abs(Math.sin(t * 7)) * 0.35;
        mesh.rotation.z = Math.sin(t * 11) * 0.45;
        mesh.rotation.y += dt * 2.2;
      }
      // Tail wag — faster when excited
      var wagSpeed = fish.mode === 'swim' ? 7 : 13;
      mesh.userData.tailPivot.rotation.y = Math.sin(t * wagSpeed + fish.phase) * 0.55;
    });
    // Leaping arcs: 1.1s airborne every ~4.4s, staggered per fish.
    jumpers.forEach(function (j) {
      var cycle = ((t + j.phase) % 4.4) / 1.1;
      if (cycle < 1) {
        j.mesh.visible = true;
        j.mesh.position.set(j.cx + j.dir * (cycle - 0.5) * 3.2,
          Math.sin(cycle * Math.PI) * 1.9 - 0.25, j.cz);
        j.mesh.rotation.y = j.dir > 0 ? 0 : Math.PI;
        j.mesh.rotation.z = (0.5 - cycle) * 1.5 * j.dir;
        j.mesh.userData.tailPivot.rotation.y = Math.sin(t * 16) * 0.6;
      } else j.mesh.visible = false;
    });
  }

  function nearestFish(point, spotId) {
    var best = null, bestDist = 1e9;
    fishes.forEach(function (fish) {
      if (fish.mode !== 'swim') return;
      var d = fish.mesh.position.distanceTo(point);
      // Slight preference for species that live in this spot
      if (fish.species.spots.indexOf(spotId) < 0) d += 4;
      if (d < bestDist) { bestDist = d; best = fish; }
    });
    return best;
  }

  function releaseFish(fish) {
    if (!fish) return;
    fish.mode = 'swim';
    fish.angle = Math.atan2(fish.mesh.position.z / 0.74, fish.mesh.position.x / 1.14);
    fish.mesh.rotation.z = 0;
    fish.mesh.visible = true;
    var s = fish.baseScale;
    fish.mesh.scale.set(s, s, s);
  }

  window.FishSchool = {
    init: init, update: update, buildFishMesh: buildFishMesh,
    nearestFish: nearestFish, releaseFish: releaseFish,
    get fishes() { return fishes; }
  };
})();
