// Sunny Cove Fishing — coins, catch log, shop upgrades, quests, day cycle, spots.
(function () {
  'use strict';

  var DAY_SECONDS = 240; // one in-game day = 4 real minutes

  var state = {
    coins: 120,
    caught: 3,
    earnedToday: 0,
    level: 1,
    xp: 0,
    day: 1,
    dayTime: 0.22,            // 0 dawn → 1 dusk
    weather: 'Sunny',         // Sunny | Breezy | Light Rain
    weatherTimer: 45,
    spotId: 0,
    baitId: 'worm',
    ownedBaits: { worm: true },
    upgrades: { rod: 0, bait: 0, boat: 0 },
    log: [],
    quests: [],
    paused: false,
    muted: false,
    summary: null,
    combo: 0,
    bestCombo: 0,
    comboBonus: 0,
    record: { name: 'Sunny Snapper', kg: 0.8 },
    event: null,              // {kind,name,icon,timer,duration,caught,target,reward}
    eventTimer: 26,           // seconds until the next sea event
    eventCount: 0
  };

  function seedStartingLog() {
    // The day is already alive when the game opens: 3 catches in the log.
    var starters = [
      { speciesId: 'perch',    kg: 0.8, value: 21 },
      { speciesId: 'bluegill', kg: 0.6, value: 24 },
      { speciesId: 'redfin',   kg: 1.1, value: 34 }
    ];
    state.log = starters.map(function (s) {
      var sp = window.FishData.speciesById(s.speciesId);
      return { speciesId: s.speciesId, name: sp.name, rarity: sp.rarity,
               kg: s.kg, value: s.value, color: sp.color, fin: sp.fin, sold: false };
    });
    state.caught = 3;
    state.earnedToday = 0;
  }

  function newQuests() {
    state.quests = [
      { id: 'catch5',  text: 'Catch 5 fish today',        target: 5,   progress: 3, reward: 80,  done: false, claimed: false },
      { id: 'goldkoi', text: 'Catch a Golden Koi',        target: 1,   progress: 0, reward: 250, done: false, claimed: false },
      { id: 'earn300', text: 'Earn 300 coins today',      target: 300, progress: 0, reward: 120, done: false, claimed: false },
      { id: 'combo3',  text: 'Reach a x3 catch combo',    target: 3,   progress: 0, reward: 150, done: false, claimed: false }
    ];
  }

  function init() { seedStartingLog(); newQuests(); }

  function inventoryValue() {
    return state.log.filter(function (f) { return !f.sold; })
      .reduce(function (sum, f) { return sum + f.value; }, 0);
  }

  function rareBoost() {
    var bait = window.FishData.BAITS.filter(function (b) { return b.id === state.baitId; })[0];
    return (bait ? bait.rareBoost : 0) + state.upgrades.bait * 0.05;
  }
  function baitSpeed() {
    var bait = window.FishData.BAITS.filter(function (b) { return b.id === state.baitId; })[0];
    return bait ? bait.biteSpeed : 1;
  }
  function weatherBoost() {
    var base = state.weather === 'Light Rain' ? 0.35 : (state.weather === 'Breezy' ? 0.15 : 0);
    if (state.event) base += state.event.kind === 'surge' ? 0.9 : 0.55;
    return base;
  }

  // Sea events: timed, real rewards, alternating Frenzy / Legendary Surge.
  function startEvent() {
    state.eventCount += 1;
    var surge = state.eventCount % 2 === 0;
    state.event = surge
      ? { kind: 'surge', name: 'LEGENDARY SURGE', icon: '🌟', timer: 60, duration: 60,
          caught: 0, target: 1, reward: 350, desc: 'Catch a RARE+ fish!' }
      : { kind: 'frenzy', name: 'FISH FRENZY', icon: '🐟', timer: 45, duration: 45,
          caught: 0, target: 3, reward: 200, desc: 'Catch 3 fish fast — bites are hot!' };
    if (window.AudioSounds) window.AudioSounds.play('quest');
    if (window.GameHooks && window.GameHooks.onEvent) window.GameHooks.onEvent(state.event);
  }
  function endEvent(won) {
    var ev = state.event;
    state.event = null;
    state.eventTimer = 55 + Math.random() * 30;
    if (won && ev) {
      state.coins += ev.reward;
      state.earnedToday += ev.reward;
      if (window.AudioSounds) window.AudioSounds.play('coins');
    }
    if (window.GameHooks && window.GameHooks.onEventEnd) {
      window.GameHooks.onEventEnd(ev, won);
    }
    checkQuests();
  }
  function onEscape() {
    if (state.combo >= 2 && window.GameHooks && window.GameHooks.onMessage) {
      window.GameHooks.onMessage('💔 Combo x' + state.combo + ' lost — the fish escaped!');
    }
    state.combo = 0;
  }
  function timeLabel() {
    if (state.dayTime < 0.3) return '🌅 Morning';
    if (state.dayTime < 0.62) return '☀️ Midday';
    if (state.dayTime < 0.88) return '🌇 Afternoon';
    return '🌆 Sunset';
  }
  function timePhase() { return state.dayTime < 0.3 ? 0 : (state.dayTime < 0.75 ? 1 : 2); }
  function clockLabel() {
    var mins = Math.floor(state.dayTime * 12 * 60); // 6:00 → 18:00
    var h = 6 + Math.floor(mins / 60), m = mins % 60;
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  }

  function checkQuests() {
    state.quests.forEach(function (q) {
      if (!q.done && q.progress >= q.target) {
        q.done = true;
        if (!q.claimed) {
          q.claimed = true;
          state.coins += q.reward;
          if (window.AudioSounds) window.AudioSounds.play('quest');
          if (window.GameHooks && window.GameHooks.onMessage) {
            window.GameHooks.onMessage('🏆 Quest complete: "' + q.text + '" +' + q.reward + ' coins!');
          }
        }
      }
    });
  }

  function recordCatch(catchObj) {
    state.log.unshift(catchObj);
    state.caught += 1;
    // Combo streak: consecutive catches pay a growing coin bonus.
    state.combo += 1;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    state.comboBonus = state.combo >= 2
      ? Math.min(160, Math.round(catchObj.value * 0.12 * (state.combo - 1))) : 0;
    if (state.comboBonus > 0) {
      state.coins += state.comboBonus;
      state.earnedToday += state.comboBonus;
    }
    catchObj.combo = state.combo;
    catchObj.comboBonus = state.comboBonus;
    if (catchObj.kg > state.record.kg) {
      state.record = { name: catchObj.name, kg: catchObj.kg };
      catchObj.newRecord = true;
    }
    // Event progress
    if (state.event) {
      var counts = state.event.kind === 'frenzy' ||
        ['Rare', 'Epic', 'Legendary'].indexOf(catchObj.rarity) >= 0;
      if (counts) {
        state.event.caught += 1;
        if (state.event.caught >= state.event.target) endEvent(true);
      }
    }
    state.xp += catchObj.rarity === 'Legendary' ? 60 : catchObj.rarity === 'Epic' ? 35 :
                catchObj.rarity === 'Rare' ? 20 : 10;
    if (state.xp >= state.level * 100) {
      state.xp -= state.level * 100;
      state.level += 1;
      state.coins += 50;
      if (window.GameHooks && window.GameHooks.onMessage) {
        window.GameHooks.onMessage('⭐ Level up! You are now level ' + state.level + ' (+50 coins bonus)');
      }
      if (window.AudioSounds) window.AudioSounds.play('quest');
    }
    state.quests.forEach(function (q) {
      if (q.id === 'catch5') q.progress = Math.min(q.target, state.caught);
      if (q.id === 'goldkoi' && catchObj.speciesId === 'goldkoi') q.progress = 1;
      if (q.id === 'combo3') q.progress = Math.min(q.target, state.bestCombo);
    });
    checkQuests();
  }

  function sellAll() {
    var value = inventoryValue();
    if (value <= 0) return 0;
    state.log.forEach(function (f) { f.sold = true; });
    state.coins += value;
    state.earnedToday += value;
    state.quests.forEach(function (q) {
      if (q.id === 'earn300') q.progress = Math.min(q.target, state.earnedToday);
    });
    checkQuests();
    if (window.AudioSounds) window.AudioSounds.play('coins');
    return value;
  }

  function buyUpgrade(key) {
    var up = window.FishData.UPGRADES[key];
    var lvl = state.upgrades[key];
    if (lvl >= 3) return { ok: false, msg: up.name + ' is already MAX level!' };
    var price = up.prices[lvl + 1];
    if (state.coins < price) return { ok: false, msg: 'Not enough coins — need ' + price + ' 🪙' };
    state.coins -= price;
    state.upgrades[key] = lvl + 1;
    if (window.AudioSounds) window.AudioSounds.play('buy');
    return { ok: true, msg: '✅ Upgraded ' + up.name + ' to ' + up.levels[lvl + 1] + '!' };
  }

  function buyOrSelectBait(baitId) {
    var bait = window.FishData.BAITS.filter(function (b) { return b.id === baitId; })[0];
    if (!bait) return { ok: false, msg: 'Unknown bait' };
    if (!state.ownedBaits[baitId]) {
      if (state.coins < bait.price) return { ok: false, msg: 'Not enough coins — ' + bait.name + ' costs ' + bait.price + ' 🪙' };
      state.coins -= bait.price;
      state.ownedBaits[baitId] = true;
      if (window.AudioSounds) window.AudioSounds.play('buy');
    }
    state.baitId = baitId;
    return { ok: true, msg: bait.icon + ' Now fishing with ' + bait.name + ' — ' + bait.desc };
  }

  function spotUnlocked(spot) {
    // Boat level or lifetime coins open new spots
    return state.upgrades.boat >= spot.id || state.coins + state.earnedToday >= spot.unlockCoins;
  }

  function travelToSpot(spotId) {
    var spot = window.FishData.SPOTS[spotId];
    if (!spotUnlocked(spot)) {
      return { ok: false, msg: '🔒 ' + spot.name + ' needs Boat Lv.' + (spot.id + 1) +
        ' or ' + spot.unlockCoins + ' coins earned. Keep fishing!' };
    }
    state.spotId = spotId;
    if (window.AudioSounds) window.AudioSounds.play('splash');
    return { ok: true, msg: '⛵ Welcome to ' + spot.name + '! ' + spot.desc };
  }

  function nextSpot() { return travelToSpot((state.spotId + 1) % window.FishData.SPOTS.length); }

  function endDay() {
    var value = inventoryValue();
    state.summary = {
      day: state.day, caught: state.caught, earned: state.earnedToday,
      unsoldValue: value, coins: state.coins, level: state.level
    };
    state.day += 1;
    state.combo = 0; state.event = null; state.eventTimer = 30;
    state.dayTime = 0.05;
    state.caught = 0;
    state.earnedToday = 0;
    state.log = [];
    newQuests();
    state.quests[0].progress = 0;
    return state.summary;
  }

  function restartDay() {
    state.dayTime = 0.08;
    state.caught = 0;
    state.earnedToday = 0;
    state.log = [];
    newQuests();
    state.quests[0].progress = 0;
  }

  // Advance clock + weather; returns true when the day rolled over.
  function update(dt) {
    state.dayTime += dt / DAY_SECONDS;
    state.weatherTimer -= dt;
    if (state.weatherTimer <= 0) {
      state.weatherTimer = 40 + Math.random() * 35;
      var roll = Math.random();
      state.weather = roll < 0.55 ? 'Sunny' : (roll < 0.8 ? 'Breezy' : 'Light Rain');
      if (window.WorldScene) window.WorldScene.setRain(state.weather === 'Light Rain');
      if (window.GameHooks && window.GameHooks.onMessage) {
        window.GameHooks.onMessage(state.weather === 'Light Rain'
          ? '🌧️ Light rain — fish bite faster and rarer fish stir!'
          : state.weather === 'Breezy' ? '🍃 A breeze ripples the lake…' : '☀️ Sunshine returns to the cove!');
      }
    }
    if (state.event) {
      state.event.timer -= dt;
      if (state.event.timer <= 0) endEvent(false);
    } else {
      state.eventTimer -= dt;
      if (state.eventTimer <= 0) startEvent();
    }
    if (state.dayTime >= 1) { endDay(); return true; }
    return false;
  }

  window.ShopQuests = {
    init: init, state: state, update: update,
    recordCatch: recordCatch, sellAll: sellAll, inventoryValue: inventoryValue,
    buyUpgrade: buyUpgrade, buyOrSelectBait: buyOrSelectBait,
    travelToSpot: travelToSpot, nextSpot: nextSpot, spotUnlocked: spotUnlocked,
    rareBoost: rareBoost, baitSpeed: baitSpeed, weatherBoost: weatherBoost,
    timeLabel: timeLabel, timePhase: timePhase, clockLabel: clockLabel,
    restartDay: restartDay, endDay: endDay, onEscape: onEscape, startEvent: startEvent
  };
})();
