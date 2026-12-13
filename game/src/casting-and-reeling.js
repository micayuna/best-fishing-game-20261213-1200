// Sunny Cove Fishing — aim, cast, bite, hook timing and tension reel mini-game.
(function () {
  'use strict';

  var sceneRef;
  var aimRing, aimDot, bobber, lineMesh, heroFish = null, splash;
  var splashVel = [], splashLife = 0;

  var S = {
    phase: 'idle',           // idle | charging | casting | waiting | bite | reeling | lifted | snapped
    power: 0, powerDir: 1,
    aimPoint: new THREE.Vector3(2, 0, -2),
    castFrom: new THREE.Vector3(), castTo: new THREE.Vector3(), castT: 0,
    bobberPos: new THREE.Vector3(0, -10, 0),
    biteTimer: 0, hookWindow: 0, targetFish: null, hookedSpecies: null,
    tension: 0, reelProgress: 0, dangerTime: 0, holding: false,
    liftT: 0, strugglePhase: 0, message: 'Move mouse to aim — hold SPACE / click to charge your cast!'
  };

  function hooks() { return window.GameHooks || {}; }
  function say(msg) { S.message = msg; if (hooks().onMessage) hooks().onMessage(msg); }
  function sound(name) { if (window.AudioSounds) window.AudioSounds.play(name); }

  function init(scene) {
    sceneRef = scene;
    // Aim ring on the water
    aimRing = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.09, 8, 36),
      new THREE.MeshBasicMaterial({ color: 0xffd60a }));
    aimRing.rotation.x = Math.PI / 2;
    scene.add(aimRing);
    aimDot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xe63946 }));
    scene.add(aimDot);
    // Red-and-white bobber
    bobber = new THREE.Group();
    var top = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshLambertMaterial({ color: 0xe63946, flatShading: true }));
    var bottom = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
      new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }));
    var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.55, 6),
      new THREE.MeshBasicMaterial({ color: 0xffd60a }));
    stem.position.y = 0.42;
    bobber.add(top); bobber.add(bottom); bobber.add(stem);
    bobber.position.copy(S.bobberPos);
    scene.add(bobber);
    // Fishing line (16-point sagging curve, rebuilt every frame)
    var lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(16 * 3), 3));
    lineMesh = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xffffff }));
    scene.add(lineMesh);
    // Splash particles
    var splashGeo = new THREE.BufferGeometry();
    splashGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(90 * 3), 3));
    splash = new THREE.Points(splashGeo,
      new THREE.PointsMaterial({ color: 0xe0fbff, size: 0.22, transparent: true, opacity: 0.95 }));
    splash.visible = false;
    scene.add(splash);
  }

  function burstSplash(at, strength) {
    var pos = splash.geometry.attributes.position.array;
    splashVel = [];
    for (var i = 0; i < 90; i++) {
      pos[i * 3] = at.x; pos[i * 3 + 1] = Math.max(0.1, at.y); pos[i * 3 + 2] = at.z;
      var a = Math.random() * Math.PI * 2, r = Math.random() * 1.6 * (strength || 1);
      splashVel.push({ x: Math.cos(a) * r, y: 2.2 + Math.random() * 3.2 * (strength || 1), z: Math.sin(a) * r });
    }
    splash.geometry.attributes.position.needsUpdate = true;
    splash.visible = true; splashLife = 0.9;
    sound('splash');
  }

  function setAim(point) {
    if (S.phase !== 'idle' && S.phase !== 'charging') return;
    // Clamp aim inside the lake ellipse
    var x = Math.max(-19, Math.min(19, point.x));
    var z = Math.max(-14, Math.min(7.5, point.z)); // open sea, not under the ship
    S.aimPoint.set(x, 0, z);
  }

  function pressDown() {
    if (S.phase === 'idle') {
      S.phase = 'charging'; S.power = 0; S.powerDir = 1;
      say('Charging… release to cast! 🎣');
    } else if (S.phase === 'bite') {
      hookFish();
    } else if (S.phase === 'reeling') {
      S.holding = true;
    } else if (S.phase === 'waiting') {
      say('Too soon — wait for the "!" bite signal!');
    }
  }

  function pressUp() {
    if (S.phase === 'charging') castLine();
    if (S.phase === 'reeling') S.holding = false;
  }

  function castLine() {
    var rodLevel = hooks().rodLevel ? hooks().rodLevel() : 0;
    var reach = 0.55 + (S.power / 100) * 0.45 + rodLevel * 0.04;
    S.castFrom.copy(window.WorldScene.rodTipWorld());
    // Land short of the aim ring on a weak cast, right on it at full power
    var dockBase = new THREE.Vector3(-2.6, 0, 6.6); // ship deck rail
    S.castTo.copy(dockBase).lerp(S.aimPoint, Math.min(1, reach));
    S.castTo.y = 0;
    S.castT = 0;
    S.phase = 'casting';
    sound('cast');
    say('Cast away! Power ' + Math.round(S.power) + '% — watch the bobber…');
  }

  function landBobber() {
    S.bobberPos.copy(S.castTo); S.bobberPos.y = 0.12;
    burstSplash(S.bobberPos, 0.7);
    S.phase = 'waiting';
    var baitSpeed = hooks().baitSpeed ? hooks().baitSpeed() : 1;
    var weather = hooks().weatherBoost ? hooks().weatherBoost() : 0;
    S.biteTimer = (1.6 + Math.random() * 2.4) / (baitSpeed * (1 + weather));
    var spotId = hooks().spotId ? hooks().spotId() : 0;
    S.targetFish = window.FishSchool.nearestFish(S.bobberPos, spotId);
    if (S.targetFish) {
      S.targetFish.mode = 'approach';
      S.targetFish.target = S.bobberPos.clone();
    }
    say('A fish is circling your bait… wait for it…');
  }

  function startBite() {
    S.phase = 'bite';
    S.hookWindow = 0.95;
    var spotId = hooks().spotId ? hooks().spotId() : 0;
    var rareBoost = hooks().rareBoost ? hooks().rareBoost() : 0;
    var weather = hooks().weatherBoost ? hooks().weatherBoost() : 0;
    S.hookedSpecies = window.FishData.pickSpecies(spotId, rareBoost, weather);
    if (hooks().onBite) hooks().onBite(true);
    sound('bite');
    say('💥 BITE! Press SPACE / click NOW to hook it!');
  }

  function hookFish() {
    S.phase = 'reeling';
    S.tension = 45; S.reelProgress = 8; S.dangerTime = 0; S.holding = false;
    S.strugglePhase = Math.random() * 6;
    if (hooks().onBite) hooks().onBite(false);
    if (S.targetFish) S.targetFish.mode = 'fight';
    burstSplash(S.bobberPos, 1.1);
    sound('hook');
    say('Hooked a ' + S.hookedSpecies.name + '! Hold to reel — keep tension in the GREEN zone!');
  }

  function fishEscaped(reason) {
    if (hooks().onBite) hooks().onBite(false);
    if (hooks().onEscape) hooks().onEscape();
    window.FishSchool.releaseFish(S.targetFish);
    S.targetFish = null; S.hookedSpecies = null;
    S.phase = 'idle'; S.tension = 0; S.reelProgress = 0;
    S.bobberPos.set(0, -10, 0);
    sound('escape');
    say(reason);
    if (hooks().refreshHUD) hooks().refreshHUD();
  }

  function completeCatch() {
    var catchObj = window.FishData.rollCatch(S.hookedSpecies);
    S.phase = 'lifted'; S.liftT = 0;
    if (S.targetFish) S.targetFish.mesh.visible = false;
    showHeroFish(S.hookedSpecies, S.bobberPos.clone().add(new THREE.Vector3(0, 0.4, 0)), 1.5);
    burstSplash(S.bobberPos, 1.6);
    sound('catch');
    if (hooks().onCatch) hooks().onCatch(catchObj);
    say('🎉 Caught a ' + catchObj.name + ' — ' + catchObj.kg.toFixed(1) + ' kg, worth ' + catchObj.value + ' coins!');
  }

  function showHeroFish(species, position, scale) {
    if (heroFish) { sceneRef.remove(heroFish); }
    heroFish = window.FishSchool.buildFishMesh(species, scale || 1.6);
    heroFish.position.copy(position);
    sceneRef.add(heroFish);
    return heroFish;
  }

  // Screenshot staging: big fish lifted on the line, centre frame.
  function stageLiftedCatch(species, position) {
    S.phase = 'lifted'; S.liftT = 0;
    S.bobberPos.copy(position);
    showHeroFish(species, position, 2.55);
    burstSplash(new THREE.Vector3(position.x, 0.1, position.z), 1.8);
  }

  // Screenshot staging: mid-reel fight at the surface.
  function stageReeling(species, position) {
    S.phase = 'reeling'; S.tension = 58; S.reelProgress = 55; S.holding = true;
    S.hookedSpecies = species;
    S.bobberPos.copy(position);
    showHeroFish(species, position.clone().add(new THREE.Vector3(0, 0.25, 0)), 2.0);
    burstSplash(position, 1.4);
    if (hooks().onBite) hooks().onBite(true);
  }

  function updateLine(endPoint, sag) {
    var start = window.WorldScene.rodTipWorld();
    var pos = lineMesh.geometry.attributes.position.array;
    var mid = start.clone().lerp(endPoint, 0.5);
    mid.y -= sag;
    for (var i = 0; i < 16; i++) {
      var t = i / 15;
      var a = start.clone().lerp(mid, t);
      var b = mid.clone().lerp(endPoint, t);
      var p = a.lerp(b, t);
      pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
    }
    lineMesh.geometry.attributes.position.needsUpdate = true;
  }

  function update(dt, t) {
    if (window.WorldScene.setAnglerPose) window.WorldScene.setAnglerPose(S.phase);
    // Aim ring pulse
    var aiming = (S.phase === 'idle' || S.phase === 'charging');
    aimRing.visible = aiming; aimDot.visible = aiming;
    if (aiming) {
      aimRing.position.set(S.aimPoint.x, 0.1, S.aimPoint.z);
      var pulse = 1 + Math.sin(t * 5) * 0.14;
      aimRing.scale.set(pulse, pulse, 1);
      aimDot.position.set(S.aimPoint.x, 0.22 + Math.sin(t * 5) * 0.08, S.aimPoint.z);
    }

    if (S.phase === 'charging') {
      S.power += S.powerDir * dt * 95;
      if (S.power >= 100) { S.power = 100; S.powerDir = -1; }
      if (S.power <= 0) { S.power = 0; S.powerDir = 1; }
    } else if (S.phase === 'casting') {
      S.castT += dt / 0.85;
      var ct = Math.min(1, S.castT);
      S.bobberPos.copy(S.castFrom).lerp(S.castTo, ct);
      S.bobberPos.y = Math.sin(ct * Math.PI) * 4.2 + 0.12;
      if (S.castT >= 1) landBobber();
    } else if (S.phase === 'waiting') {
      S.bobberPos.y = 0.12 + Math.sin(t * 3.2) * 0.07;
      S.biteTimer -= dt;
      if (S.biteTimer <= 0) startBite();
    } else if (S.phase === 'bite') {
      S.bobberPos.y = -0.28 + Math.sin(t * 14) * 0.06; // bobber pulled under!
      S.hookWindow -= dt;
      if (S.hookWindow <= 0) fishEscaped('😖 Too slow — the fish stole your bait and swam off!');
    } else if (S.phase === 'reeling') {
      S.strugglePhase += dt;
      var struggle = Math.sin(S.strugglePhase * 2.6) * 0.5 + Math.sin(S.strugglePhase * 5.1) * 0.5;
      var rodLevel = hooks().rodLevel ? hooks().rodLevel() : 0;
      if (S.holding) {
        S.tension += dt * (26 + struggle * 17 - rodLevel * 2.5);
        var inGreen = S.tension >= 32 && S.tension <= 78;
        S.reelProgress += dt * (inGreen ? 15 : 6.5) * (1 + rodLevel * 0.12);
        if (Math.random() < dt * 7) sound('reel');
      } else {
        S.tension -= dt * 30;
        S.reelProgress -= dt * 1.6;
      }
      S.tension = Math.max(0, Math.min(100, S.tension));
      S.reelProgress = Math.max(0, Math.min(100, S.reelProgress));
      if (S.staged) { // screenshot staging: hold the fight in the green zone, animation continues
        S.tension = 58 + Math.sin(t * 2.2) * 9;
        S.reelProgress = 55 + Math.sin(t * 1.1) * 4;
        S.dangerTime = 0;
      }
      // Fish dragged toward the dock as progress grows; splashes while fighting
      var dockBase = new THREE.Vector3(-2.6, 0.4, 6.2); // dragged to the ship
      if (S.targetFish) {
        S.targetFish.mesh.position.lerp(dockBase, dt * (0.25 + S.reelProgress / 220));
        S.bobberPos.copy(S.targetFish.mesh.position); S.bobberPos.y = 0.18;
      } else if (heroFish) {
        heroFish.position.y = 0.35 + Math.abs(Math.sin(t * 7)) * 0.4;
        heroFish.rotation.z = Math.sin(t * 11) * 0.4;
        heroFish.rotation.y += dt * 2.4;
        heroFish.userData.tailPivot.rotation.y = Math.sin(t * 14) * 0.6;
        S.bobberPos.copy(heroFish.position);
      }
      if (Math.random() < dt * 2.2) burstSplash(S.bobberPos, 0.8);
      if (S.tension >= 92) {
        S.dangerTime += dt;
        if (S.dangerTime > 1.15) { fishEscaped('💔 SNAP! Tension stayed in the red — the line broke!'); }
      } else S.dangerTime = Math.max(0, S.dangerTime - dt * 2);
      if (S.phase === 'reeling' && S.reelProgress >= 100) completeCatch();
      if (S.phase === 'reeling' && S.tension <= 1 && !S.holding && S.reelProgress < 4) {
        fishEscaped('🐟 The line went slack and the fish slipped the hook!');
      }
    } else if (S.phase === 'lifted') {
      S.liftT += dt;
      if (heroFish) {
        var target = new THREE.Vector3(-2.2, 4.6, 6.4); // swung aboard
        // In screenshot staging the hero stays centre-frame; in play it swings to the dock.
        if (!S.staged) heroFish.position.lerp(target, dt * 1.6);
        heroFish.position.y += Math.sin(t * 3) * dt * 0.35;
        heroFish.rotation.y += dt * 1.9;
        heroFish.rotation.z = Math.sin(t * 6) * 0.22;
        heroFish.userData.tailPivot.rotation.y = Math.sin(t * 12) * 0.65;
        S.bobberPos.copy(heroFish.position).add(new THREE.Vector3(0, 0.55, 0));
      }
      if (!S.staged && S.liftT > 2.6) {
        if (heroFish) { sceneRef.remove(heroFish); heroFish = null; }
        window.FishSchool.releaseFish(S.targetFish);
        S.targetFish = null; S.hookedSpecies = null;
        S.phase = 'idle'; S.tension = 0; S.reelProgress = 0; S.power = 0;
        S.bobberPos.set(0, -10, 0);
        say('Nice catch! Aim again — hold SPACE / click to charge the next cast.');
        if (hooks().refreshHUD) hooks().refreshHUD();
      }
    }

    bobber.position.copy(S.bobberPos);
    bobber.visible = S.bobberPos.y > -5 && S.phase !== 'lifted';
    bobber.rotation.z = Math.sin(t * 3) * 0.18;

    // Line endpoint: bobber normally, hero fish mouth when lifted/reeling staged
    var lineEnd = S.bobberPos.clone();
    if (S.phase === 'idle' || S.phase === 'charging') {
      lineEnd = window.WorldScene.rodTipWorld().add(new THREE.Vector3(0.3, -1.5, -0.6));
    }
    updateLine(lineEnd, S.phase === 'reeling' ? 0.12 : 0.85);

    // Splash particles physics
    if (splashLife > 0) {
      splashLife -= dt;
      var pos = splash.geometry.attributes.position.array;
      for (var i = 0; i < splashVel.length; i++) {
        splashVel[i].y -= dt * 9.5;
        pos[i * 3] += splashVel[i].x * dt;
        pos[i * 3 + 1] += splashVel[i].y * dt;
        pos[i * 3 + 2] += splashVel[i].z * dt;
        if (pos[i * 3 + 1] < 0) pos[i * 3 + 1] = 0;
      }
      splash.geometry.attributes.position.needsUpdate = true;
      if (splashLife <= 0) splash.visible = false;
    }
    if (hooks().refreshMeters) hooks().refreshMeters(S);
  }

  window.Casting = {
    init: init, update: update, setAim: setAim,
    pressDown: pressDown, pressUp: pressUp,
    stageLiftedCatch: stageLiftedCatch, stageReeling: stageReeling,
    burstSplash: burstSplash, state: S,
    get heroFish() { return heroFish; }
  };
})();
