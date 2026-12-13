// Sunny Cove Fishing — main loop, input, state wiring and screenshot staging.
(function () {
  'use strict';

  var shotMode = 0;
  var lastPhase = -1;
  var hudTick = 0;

  function params() {
    var out = {};
    window.location.search.replace(/^\?/, '').split('&').forEach(function (pair) {
      var kv = pair.split('=');
      if (kv[0]) out[kv[0]] = kv[1] || '';
    });
    return out;
  }

  function refreshAll() { window.HudPanels.refresh(); }
  function say(msg) { window.HudPanels.setMessage(msg); }

  function applySpotVisuals() {
    var st = window.ShopQuests.state;
    window.WorldScene.applySpotPalette(
      window.FishData.SPOTS[st.spotId], window.ShopQuests.timePhase());
  }

  window.GameHooks = {
    onMessage: say,
    onBite: function (show) { window.HudPanels.showBite(show); },
    refreshHUD: refreshAll,
    refreshMeters: function (castState) { window.HudPanels.refreshMeters(castState); },
    rodLevel: function () { return window.ShopQuests.state.upgrades.rod; },
    baitSpeed: function () { return window.ShopQuests.baitSpeed(); },
    rareBoost: function () { return window.ShopQuests.rareBoost(); },
    weatherBoost: function () { return window.ShopQuests.weatherBoost(); },
    spotId: function () { return window.ShopQuests.state.spotId; },
    onEscape: function () { window.ShopQuests.onEscape(); refreshAll(); },
    onEvent: function (ev) {
      say(ev.icon + ' EVENT: ' + ev.name + ' — ' + ev.desc + ' Win +' + ev.reward + ' coins!');
      refreshAll();
    },
    onEventEnd: function (ev, won) {
      if (ev) say(won ? '🏆 Event won: ' + ev.name + ' +' + ev.reward + ' coins!'
                      : '⏱ Event over: ' + ev.name + ' — the sea calms down.');
      refreshAll();
    },
    onCatch: function (catchObj) {
      window.ShopQuests.recordCatch(catchObj);
      window.HudPanels.showCatchCard(catchObj, shotMode === 1);
      refreshAll();
    },
    onPressDown: function () {
      window.AudioSounds.unlock(); window.AudioSounds.startMusic();
      if (!window.ShopQuests.state.paused && !window.HudPanels.shopOpen()) window.Casting.pressDown();
    },
    onPressUp: function () { window.Casting.pressUp(); },
    onBait: function (baitId) {
      var result = window.ShopQuests.buyOrSelectBait(baitId);
      say(result.msg); refreshAll();
    },
    onSpot: function () {
      var result = window.ShopQuests.nextSpot();
      say(result.msg); applySpotVisuals(); refreshAll();
    },
    onPause: function () {
      var st = window.ShopQuests.state;
      st.paused = !st.paused;
      window.HudPanels.setPaused(st.paused);
      say(st.paused ? '⏸ Paused — press Pause again to keep fishing.' : '▶️ Back to fishing!');
    },
    onMute: function () {
      var muted = window.AudioSounds.toggleMute();
      window.ShopQuests.state.muted = muted;
      window.HudPanels.setMutedLabel(muted);
      say(muted ? '🔇 Sound off.' : '🔊 Sound on.');
    },
    onRestart: function () {
      window.ShopQuests.restartDay();
      applySpotVisuals(); refreshAll();
      say('🌅 A fresh day at ' + window.FishData.SPOTS[window.ShopQuests.state.spotId].name + ' — good luck, angler!');
    },
    onShopAction: function (action, key) {
      var result;
      if (action === 'sell') {
        var value = window.ShopQuests.sellAll();
        result = { msg: value > 0 ? '💰 Sold your catch for +' + value + ' coins!' : 'Bucket is empty — catch some fish first!' };
      } else if (action === 'upgrade') {
        result = window.ShopQuests.buyUpgrade(key);
      } else if (action === 'bait') {
        result = window.ShopQuests.buyOrSelectBait(key);
      } else if (action === 'spot') {
        result = window.ShopQuests.travelToSpot(parseInt(key, 10));
        applySpotVisuals();
      }
      if (result) say(result.msg);
      refreshAll();
    }
  };

  function bindInput() {
    var raycaster = new THREE.Raycaster();
    var groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    var hit = new THREE.Vector3();
    window.addEventListener('mousemove', function (e) {
      var ndc = new THREE.Vector2(
        (e.clientX / window.innerWidth) * 2 - 1,
        -(e.clientY / window.innerHeight) * 2 + 1);
      raycaster.setFromCamera(ndc, window.WorldScene.camera);
      if (raycaster.ray.intersectPlane(groundPlane, hit)) window.Casting.setAim(hit);
    });
    var canvas = window.WorldScene.renderer.domElement;
    canvas.addEventListener('mousedown', function () { window.GameHooks.onPressDown(); });
    window.addEventListener('mouseup', function () { window.GameHooks.onPressUp(); });
    canvas.addEventListener('touchstart', function (e) {
      e.preventDefault(); window.GameHooks.onPressDown();
    }, { passive: false });
    canvas.addEventListener('touchend', function () { window.GameHooks.onPressUp(); });
    window.addEventListener('keydown', function (e) {
      if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) window.GameHooks.onPressDown(); }
      if (e.code === 'KeyP') window.GameHooks.onPause();
      if (e.code === 'KeyM') window.GameHooks.onMute();
      if (e.code === 'KeyS') window.HudPanels.toggleShop(!window.HudPanels.shopOpen());
    });
    window.addEventListener('keyup', function (e) {
      if (e.code === 'Space') { e.preventDefault(); window.GameHooks.onPressUp(); }
    });
  }

  function makeLogEntry(speciesId, kg, value, sold) {
    var sp = window.FishData.speciesById(speciesId);
    return { speciesId: speciesId, name: sp.name, rarity: sp.rarity, kg: kg,
             value: value, color: sp.color, fin: sp.fin, sold: !!sold };
  }

  // Screenshot modes stage a real, animated game state (nothing is frozen).
  function stageShot(mode) {
    var st = window.ShopQuests.state;
    window.Casting.state.staged = true;
    if (mode === 1) {
      // COVER: golden koi lifted on the line, catch card, full HUD, log of 5.
      st.coins = 486; st.caught = 8; st.earnedToday = 214; st.level = 2;
      st.dayTime = 0.42; st.weather = 'Sunny'; st.spotId = 0;
      st.log = [
        makeLogEntry('goldkoi', 2.8, 438), makeLogEntry('trout', 1.9, 58),
        makeLogEntry('bass', 2.4, 71), makeLogEntry('koi', 2.1, 152),
        makeLogEntry('perch', 0.8, 21, true)
      ];
      st.quests[0].progress = 5; st.quests[0].done = true; st.quests[0].claimed = true;
      st.quests[1].progress = 1; st.quests[1].done = true; st.quests[1].claimed = true;
      st.quests[2].progress = 214;
      st.quests[3].progress = 3; st.quests[3].done = true; st.quests[3].claimed = true;
      st.combo = 3; st.bestCombo = 3;
      st.record = { name: 'Golden Koi', kg: 2.8 };
      st.event = { kind: 'frenzy', name: 'FISH FRENZY', icon: '🐟', timer: 32, duration: 45,
                   caught: 2, target: 3, reward: 200, desc: 'Catch 3 fish fast — bites are hot!' };
      st.log[0].combo = 3; st.log[0].comboBonus = 105; st.log[0].newRecord = true;
      applySpotVisuals(); refreshAll();
      window.Casting.stageLiftedCatch(window.FishData.speciesById('goldkoi'),
        new THREE.Vector3(2.8, 3.4, -0.5));
      window.HudPanels.showCatchCard(st.log[0], true);
      say('🎉 LEGENDARY Golden Koi 2.8kg — 438🪙 + combo bonus! Event 2/3!');
    } else if (mode === 2) {
      // Reel mini-game: fish fighting at the surface, tension in the green.
      st.coins = 342; st.caught = 6; st.earnedToday = 156; st.dayTime = 0.5;
      st.log = [makeLogEntry('pike', 3.2, 118), makeLogEntry('trout', 1.9, 58),
                makeLogEntry('bluegill', 0.6, 24), makeLogEntry('perch', 0.8, 21)];
      st.quests[0].progress = 5; st.quests[2].progress = 156;
      st.combo = 2; st.bestCombo = 2;
      st.event = { kind: 'surge', name: 'LEGENDARY SURGE', icon: '🌟', timer: 41, duration: 60,
                   caught: 0, target: 1, reward: 350, desc: 'Catch a RARE+ fish!' };
      applySpotVisuals(); refreshAll();
      window.Casting.stageReeling(window.FishData.speciesById('pike'),
        new THREE.Vector3(1.6, 0.4, -1.2));
      say('🎣 HOLD to reel — keep tension in the GREEN zone! Reel 55%');
    } else if (mode === 3) {
      // Shop modal + catch log with today's prices and values.
      st.coins = 512; st.caught = 9; st.earnedToday = 286; st.level = 2; st.dayTime = 0.55;
      st.log = [makeLogEntry('koi', 2.1, 152), makeLogEntry('salmon', 3.4, 264),
                makeLogEntry('bass', 2.4, 71), makeLogEntry('trout', 1.9, 58),
                makeLogEntry('redfin', 1.1, 34)];
      st.quests[0].progress = 5; st.quests[2].progress = 286;
      applySpotVisuals(); refreshAll();
      window.HudPanels.toggleShop(true);
      say('🛒 Sell today\'s catch, upgrade your rod, bait and boat!');
    } else if (mode === 4) {
      // Sunset Falls at golden hour: waterfall, orange sky, golden fish.
      st.coins = 728; st.caught = 11; st.earnedToday = 402; st.level = 3;
      st.spotId = 2; st.dayTime = 0.9; st.weather = 'Breezy';
      st.upgrades.boat = 2; st.upgrades.rod = 1;
      st.log = [makeLogEntry('salmon', 4.1, 318), makeLogEntry('moon', 1.7, 224),
                makeLogEntry('goldkoi', 2.2, 386), makeLogEntry('trout', 2.2, 66)];
      st.quests[0].progress = 5; st.quests[0].done = true;
      st.quests[1].progress = 1; st.quests[1].done = true;
      st.quests[2].progress = 300; st.quests[2].done = true;
      st.combo = 4; st.bestCombo = 4; st.record = { name: 'Sunset Tuna', kg: 4.1 };
      st.log[0].combo = 4; st.log[0].comboBonus = 114;
      applySpotVisuals(); refreshAll();
      window.Casting.stageLiftedCatch(window.FishData.speciesById('salmon'),
        new THREE.Vector3(1.6, 3.2, -0.5));
      window.HudPanels.showCatchCard(st.log[0], true);
      say('🌇 Sunset Strait — EPIC Sunset Tuna, 4.1 kg, worth 318 coins!');
    }
  }

  function animate() {
    requestAnimationFrame(animate);
    var dt = Math.min(window.WorldScene.clock.getDelta(), 0.05);
    var t = window.WorldScene.clock.elapsedTime;
    var st = window.ShopQuests.state;
    if (!st.paused) {
      window.WorldScene.update(dt);
      window.FishSchool.update(dt, t);
      window.Casting.update(dt, t);
      if (!shotMode) {
        var rolled = window.ShopQuests.update(dt);
        if (rolled && st.summary) {
          say('🌙 Day ' + st.summary.day + ' done: ' + st.summary.caught + ' fish, +' +
            st.summary.earned + ' coins earned! Day ' + st.day + ' begins — new quests!');
          refreshAll();
        }
        var phase = window.ShopQuests.timePhase();
        if (phase !== lastPhase) { lastPhase = phase; applySpotVisuals(); }
        hudTick += dt;
        if (hudTick > 0.5) { hudTick = 0; refreshAll(); }
      }
    }
    window.WorldScene.renderer.render(window.WorldScene.scene, window.WorldScene.camera);
  }

  function boot() {
    var container = document.getElementById('game-canvas');
    window.WorldScene.init(container);
    window.ShopQuests.init();
    window.FishSchool.init(window.WorldScene.scene);
    window.Casting.init(window.WorldScene.scene);
    window.HudPanels.build();
    bindInput();
    shotMode = parseInt(params().shot || '0', 10) || 0;
    applySpotVisuals();
    refreshAll();
    say(window.Casting.state.message);
    if (shotMode >= 1 && shotMode <= 4) stageShot(shotMode);
    animate();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else boot();
})();
