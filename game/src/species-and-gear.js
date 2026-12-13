// Sunny Cove Fishing — species, bait, upgrades and spots data (all original).
(function () {
  'use strict';

  var SPECIES = [
    { id:'perch',    name:'Sunny Snapper',     rarity:'Common',    color:0xffb703, fin:0xfb8500, basePrice:18,  minKg:0.3, maxKg:1.2, spots:[0,1,2], bite:1.00 },
    { id:'bluegill', name:'Blue Tang',        rarity:'Common',    color:0x219ebc, fin:0xffd60a, basePrice:22,  minKg:0.2, maxKg:0.9, spots:[0,1,2], bite:1.00 },
    { id:'redfin',   name:'Ruby Grouper',     rarity:'Common',    color:0xef476f, fin:0xffd166, basePrice:26,  minKg:0.4, maxKg:1.4, spots:[0,1],   bite:0.95 },
    { id:'trout',    name:'Rainbow Runner',   rarity:'Uncommon',  color:0x06d6a0, fin:0xef476f, basePrice:45,  minKg:0.8, maxKg:2.6, spots:[0,2],   bite:0.85 },
    { id:'bass',     name:'Striped Sea Bass',    rarity:'Uncommon',  color:0x8ecae6, fin:0x023047, basePrice:55,  minKg:1.0, maxKg:3.4, spots:[0,1,2], bite:0.82 },
    { id:'catfish',  name:'Whisker Sea Cat', rarity:'Uncommon',  color:0x7f5539, fin:0xddb892, basePrice:60,  minKg:1.5, maxKg:4.5, spots:[0,1],   bite:0.80 },
    { id:'pike',     name:'Emerald Barracuda',    rarity:'Rare',      color:0x2a9d8f, fin:0xe9c46a, basePrice:95,  minKg:1.8, maxKg:5.2, spots:[1,2],   bite:0.68 },
    { id:'cichlid',  name:'Violet Parrotfish',  rarity:'Rare',      color:0x9b5de5, fin:0xf15bb5, basePrice:110, minKg:0.6, maxKg:1.8, spots:[1],     bite:0.66 },
    { id:'koi',      name:'Coral Koi',        rarity:'Rare',      color:0xffffff, fin:0xff5400, basePrice:130, minKg:1.2, maxKg:3.8, spots:[0,1],   bite:0.62 },
    { id:'moon',     name:'Silver Moonfish', rarity:'Epic',      color:0xcaf0f8, fin:0x4361ee, basePrice:190, minKg:0.9, maxKg:2.4, spots:[1,2],   bite:0.52 },
    { id:'salmon',   name:'Sunset Tuna',   rarity:'Epic',      color:0xff7b54, fin:0xffd56f, basePrice:220, minKg:2.0, maxKg:6.0, spots:[2],     bite:0.50 },
    { id:'goldkoi',  name:'Golden Koi',      rarity:'Legendary', color:0xffd700, fin:0xff8c00, basePrice:420, minKg:1.5, maxKg:4.2, spots:[0,1,2,3], bite:0.38 },
    { id:'snapper',  name:'Coral Snapper',   rarity:'Uncommon',  color:0xff5d8f, fin:0xffd60a, basePrice:68,  minKg:0.9, maxKg:3.1, spots:[1,3],   bite:0.78 },
    { id:'lantern',  name:'Lantern Fish',    rarity:'Rare',      color:0x3a86ff, fin:0xffe66d, basePrice:145, minKg:0.7, maxKg:2.2, spots:[2,3],   bite:0.60 },
    { id:'sturgeon', name:'Crystal Sturgeon',rarity:'Epic',      color:0xb8f2e6, fin:0x5e60ce, basePrice:260, minKg:2.4, maxKg:7.0, spots:[2,3],   bite:0.46 },
    { id:'dragon',   name:'Aurora Dragonfish',rarity:'Legendary',color:0x80ffdb, fin:0xff70a6, basePrice:560, minKg:2.0, maxKg:5.5, spots:[3],     bite:0.32 }
  ];

  var BAITS = [
    { id:'worm',   name:'Worm',        icon:'🪱', price:0,  rareBoost:0.00, biteSpeed:1.00, desc:'Trusty classic' },
    { id:'corn',   name:'Sweet Corn',  icon:'🌽', price:30, rareBoost:0.06, biteSpeed:1.15, desc:'Faster bites' },
    { id:'shrimp', name:'Shrimp',      icon:'🦐', price:80, rareBoost:0.14, biteSpeed:1.25, desc:'Rare fish love it' },
    { id:'glow',   name:'Glow Lure',   icon:'✨', price:180,rareBoost:0.26, biteSpeed:1.40, desc:'Legendary magnet' }
  ];

  var UPGRADES = {
    rod:  { name:'Rod',  icon:'🎣', levels:['Bamboo Rod','Carbon Rod','Pro Angler Rod','Golden Rod'],
            prices:[0,120,300,650], desc:'Longer casts, stronger reel' },
    bait: { name:'Bait Box', icon:'🧰', levels:['Tin Box','Wooden Box','Chilled Box','Magic Box'],
            prices:[0,90,240,520], desc:'Better rare-fish odds' },
    boat: { name:'Boat', icon:'⛵', levels:['Rowboat','Sailboat','Speedboat','Yacht'],
            prices:[0,200,480,900], desc:'Unlocks new fishing spots' }
  };

  var SPOTS = [
    { id:0, name:'Coral Cove',   unlockCoins:0,   water:0x0f7d8c, sky:0x5f87b8, sun:0xfff3b0, fog:0xbfefff,
      desc:'Warm coral shallows, snapper & tang galore' },
    { id:1, name:'Turtle Bay',    unlockCoins:250, water:0x0c7a72, sky:0x6d93b5, sun:0xfff8c9, fog:0xd8f7e8,
      desc:'Turtle bay, coral koi & violet parrotfish' },
    { id:2, name:'Sunset Strait', unlockCoins:600, water:0x1c6f96, sky:0xd97b4f, sun:0xff8c42, fog:0xffd9a0,
      desc:'Golden-hour strait, tuna & moonfish by the lighthouse' },
    { id:3, name:'Moonlit Deep', unlockCoins:900, water:0x145da0, sky:0x3d5a99, sun:0xcaf0f8, fog:0xa8dadc,
      desc:'Deep dusk water: lantern fish & the Aurora Dragonfish' }
  ];

  var RARITY_COLORS = { Common:'#e8f6ff', Uncommon:'#7CFC9A', Rare:'#4cc9f0', Epic:'#c77dff', Legendary:'#ffd700' };

  function speciesById(id) {
    for (var i = 0; i < SPECIES.length; i++) if (SPECIES[i].id === id) return SPECIES[i];
    return SPECIES[0];
  }

  // Weighted pick: rarity tier + bait/gear boosts + spot + weather.
  function pickSpecies(spotId, rareBoost, weatherBoost) {
    var pool = SPECIES.filter(function (s) { return s.spots.indexOf(spotId) >= 0; });
    var weights = pool.map(function (s) {
      var w = { Common:34, Uncommon:20, Rare:10, Epic:4.5, Legendary:1.6 }[s.rarity];
      if (s.rarity !== 'Common') w *= (1 + rareBoost * 3 + (weatherBoost || 0));
      return w;
    });
    var total = weights.reduce(function (a, b) { return a + b; }, 0);
    var roll = Math.random() * total;
    for (var i = 0; i < pool.length; i++) { roll -= weights[i]; if (roll <= 0) return pool[i]; }
    return pool[0];
  }

  function rollCatch(species) {
    var kg = species.minKg + Math.random() * (species.maxKg - species.minKg);
    kg = Math.round(kg * 10) / 10;
    var sizeBonus = 0.7 + (kg - species.minKg) / Math.max(0.1, species.maxKg - species.minKg) * 0.9;
    var value = Math.max(5, Math.round(species.basePrice * sizeBonus));
    return { speciesId: species.id, name: species.name, rarity: species.rarity,
             kg: kg, value: value, color: species.color, fin: species.fin, sold: false };
  }

  window.FishData = {
    SPECIES: SPECIES, BAITS: BAITS, UPGRADES: UPGRADES, SPOTS: SPOTS,
    RARITY_COLORS: RARITY_COLORS, speciesById: speciesById,
    pickSpecies: pickSpecies, rollCatch: rollCatch
  };
})();
