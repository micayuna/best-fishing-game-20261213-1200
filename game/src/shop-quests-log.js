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
    summary: null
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
      { id: 'earn300', text: 'Earn 300 coins today',      target: 300, progress: 0, reward: 120, done: false, claimed: false }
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
    return state.weather === 'Light Rain' ? 0.35 : (state.weather === 'Breezy' ? 0.15 : 0);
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
    restartDay: restartDay, endDay: endDay
  };
})();
