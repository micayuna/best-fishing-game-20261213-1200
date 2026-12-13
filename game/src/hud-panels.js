// Sunny Cove Fishing — dense readable DOM HUD: bars, quest panel, catch log,
// bait picker, power/tension meters, catch card, shop modal, bite signal.
(function () {
  'use strict';

  var el = {};
  var catchCardTimer = null;

  var CSS = [
    '*{box-sizing:border-box;margin:0;padding:0}',
    'html,body{width:100%;height:100%;overflow:hidden;background:#87ceeb;font-family:"Trebuchet MS","Segoe UI",Arial,sans-serif}',
    '#game-canvas{position:fixed;inset:0}',
    '#game-canvas canvas{display:block}',
    '.panel{background:linear-gradient(160deg,rgba(6,60,86,.92),rgba(8,90,110,.9));border:3px solid #ffd60a;',
    'border-radius:14px;color:#fff;box-shadow:0 6px 18px rgba(0,40,60,.45)}',
    '#top-bar{position:fixed;top:8px;left:50%;transform:translateX(-50%);display:flex;gap:7px;align-items:center;',
    'padding:8px 16px;z-index:20;white-space:nowrap}',
    '#game-title{font-size:23px;font-weight:900;color:#ffd60a;text-shadow:2px 2px 0 #b45309;letter-spacing:.5px}',
    '.stat{font-size:16.5px;font-weight:800;background:rgba(255,255,255,.16);border:2px solid rgba(255,255,255,.45);',
    'border-radius:10px;padding:4px 11px}',
    '.stat b{color:#ffe66d}',
    '#quest-panel{position:fixed;top:78px;left:12px;width:248px;padding:11px 13px;z-index:15}',
    '#quest-panel h3,#log-panel h3{font-size:19px;color:#ffd60a;margin-bottom:7px;letter-spacing:.4px}',
    '.quest{font-size:15.5px;font-weight:700;margin:7px 0;line-height:1.25}',
    '.quest .bar{height:11px;background:rgba(255,255,255,.22);border-radius:6px;margin-top:3px;overflow:hidden}',
    '.quest .fill{height:100%;background:linear-gradient(90deg,#06d6a0,#ffd60a);border-radius:6px;transition:width .4s}',
    '.quest.done{color:#7CFC9A}',
    '#gear-line{font-size:14.5px;font-weight:700;margin-top:9px;color:#caf0f8;line-height:1.45}',
    '#log-panel{position:fixed;top:78px;right:12px;width:262px;padding:11px 13px;z-index:15}',
    '.log-row{display:flex;justify-content:space-between;gap:6px;font-size:15.5px;font-weight:700;',
    'padding:4.5px 7px;border-radius:8px;margin:3px 0;background:rgba(255,255,255,.13)}',
    '.log-row .val{color:#ffe66d;white-space:nowrap}',
    '.log-row.sold{opacity:.55}',
    '#log-total{font-size:16.5px;font-weight:900;color:#ffd60a;margin-top:8px;text-align:center;',
    'background:rgba(255,214,10,.16);border-radius:9px;padding:5px}',
    '#shop-strip{position:fixed;right:12px;top:478px;width:262px;padding:8px 12px;z-index:14;font-size:14.5px;font-weight:800;line-height:1.5}',
    '#shop-strip .price{color:#ffe66d;float:right}',
    '#bottom-bar{position:fixed;left:50%;transform:translateX(-50%);bottom:10px;display:flex;gap:12px;',
    'align-items:stretch;padding:10px 14px;z-index:20;max-width:98vw}',
    '.bait-btn{cursor:pointer;border:3px solid rgba(255,255,255,.5);background:rgba(255,255,255,.15);color:#fff;',
    'border-radius:11px;padding:5px 9px;font-size:14px;font-weight:800;text-align:center;font-family:inherit}',
    '.bait-btn .icon{font-size:21px;display:block}',
    '.bait-btn.active{border-color:#ffd60a;background:rgba(255,214,10,.32)}',
    '.meter-wrap{width:196px}',
    '.meter-label{font-size:14px;font-weight:900;color:#caf0f8;display:flex;justify-content:space-between}',
    '.meter{height:19px;background:rgba(0,0,0,.45);border:2px solid rgba(255,255,255,.65);border-radius:10px;overflow:hidden;position:relative}',
    '#power-fill{height:100%;width:0%;background:linear-gradient(90deg,#06d6a0,#ffd60a,#e63946)}',
    '#tension-zone{position:absolute;left:32%;width:46%;top:0;bottom:0;background:rgba(6,214,160,.55);border-left:2px dashed #fff;border-right:2px dashed #fff}',
    '#tension-danger{position:absolute;right:0;width:8%;top:0;bottom:0;background:rgba(230,57,70,.75)}',
    '#tension-fill{height:100%;width:0%;background:#4cc9f0;position:relative;opacity:.92}',
    '#reel-fill{height:100%;width:0%;background:linear-gradient(90deg,#f15bb5,#ffd60a)}',
    '.action-btn{cursor:pointer;border:none;border-radius:12px;padding:8px 15px;font-size:17px;font-weight:900;',
    'font-family:inherit;color:#fff;box-shadow:0 4px 0 rgba(0,0,0,.35)}',
    '.action-btn:active{transform:translateY(3px);box-shadow:none}',
    '#btn-cast{background:linear-gradient(180deg,#ff9e00,#f15bb5)}',
    '#btn-shop{background:linear-gradient(180deg,#06d6a0,#118ab2)}',
    '#btn-spot{background:linear-gradient(180deg,#4361ee,#9b5de5)}',
    '.icon-btn{background:rgba(255,255,255,.2);border:2px solid rgba(255,255,255,.55)}',
    '#message{position:fixed;left:50%;transform:translateX(-50%);bottom:112px;z-index:18;font-size:19px;font-weight:900;',
    'color:#fff;background:rgba(6,60,86,.88);border:2.5px solid #ffd60a;border-radius:12px;padding:7px 18px;',
    'text-shadow:1px 1px 0 #000;white-space:nowrap;max-width:96vw}',
    '#bite-sign{position:fixed;left:50%;top:31%;transform:translate(-50%,-50%) scale(0);z-index:30;',
    'font-size:118px;font-weight:900;color:#e63946;text-shadow:4px 4px 0 #ffd60a,8px 8px 0 rgba(0,0,0,.35);',
    'transition:transform .12s;pointer-events:none}',
    '#bite-sign.show{transform:translate(-50%,-50%) scale(1) rotate(-6deg)}',
    '#catch-card{position:fixed;left:24.5%;top:56%;transform:translate(-50%,-50%) scale(0);z-index:28;width:312px;',
    'padding:16px 20px;text-align:center;transition:transform .25s;background:linear-gradient(165deg,#fff7d6,#ffe3a3);',
    'border:4px solid #ff8c00;border-radius:18px;color:#5b3a00;box-shadow:0 14px 34px rgba(0,0,0,.4)}',
    '#catch-card.show{transform:translate(-50%,-50%) scale(1) rotate(-2deg)}',
    '#catch-card .new{font-size:17px;font-weight:900;color:#e63946;letter-spacing:2px}',
    '#catch-name{font-size:33px;font-weight:900;line-height:1.1}',
    '#catch-rarity{font-size:18px;font-weight:900}',
    '#catch-stats{font-size:22px;font-weight:900;margin-top:6px}',
    '#catch-value{font-size:25px;font-weight:900;color:#b45309}',
    '#shop-modal{position:fixed;inset:0;z-index:40;display:none;align-items:center;justify-content:center;background:rgba(4,40,60,.55)}',
    '#shop-modal.open{display:flex}',
    '#shop-box{width:760px;max-width:96vw;max-height:92vh;overflow:auto;padding:20px 24px}',
    '#shop-box h2{font-size:32px;color:#ffd60a;text-align:center;margin-bottom:4px}',
    '#shop-coins{text-align:center;font-size:20px;font-weight:900;margin-bottom:12px}',
    '.shop-cols{display:flex;gap:18px}',
    '.shop-col{flex:1}',
    '.shop-col h4{font-size:19px;color:#caf0f8;margin:8px 0 6px}',
    '.shop-item{display:flex;justify-content:space-between;align-items:center;gap:8px;background:rgba(255,255,255,.13);',
    'border-radius:11px;padding:8px 11px;margin:6px 0;font-size:15.5px;font-weight:700;line-height:1.3}',
    '.buy-btn{cursor:pointer;border:none;border-radius:9px;background:linear-gradient(180deg,#ffd60a,#ff9e00);',
    'color:#5b3a00;font-weight:900;font-size:15px;padding:7px 12px;font-family:inherit;white-space:nowrap}',
    '.buy-btn:disabled{opacity:.45;cursor:default}',
    '#btn-close-shop{margin:14px auto 0;display:block}',
    '#paused-veil{position:fixed;inset:0;z-index:35;display:none;align-items:center;justify-content:center;',
    'background:rgba(4,40,60,.5);font-size:52px;font-weight:900;color:#ffd60a;text-shadow:3px 3px 0 #000}',
    '#paused-veil.show{display:flex}',
    '#event-banner{position:fixed;top:158px;left:50%;transform:translateX(-50%) scale(0);z-index:26;',
    'font-size:21px;font-weight:900;color:#fff;text-align:center;padding:8px 22px;max-width:62vw;border-radius:16px;',
    'background:linear-gradient(90deg,#e63946,#ff9e00,#f15bb5);border:3.5px solid #fff;',
    'box-shadow:0 10px 28px rgba(0,0,0,.45);text-shadow:2px 2px 0 rgba(0,0,0,.4);transition:transform .22s;white-space:nowrap}',
    '#event-banner.show{transform:translateX(-50%) scale(1)}',
    '#event-banner .ev-bar{height:10px;background:rgba(0,0,0,.4);border-radius:6px;margin-top:6px;overflow:hidden}',
    '#event-banner .ev-fill{height:100%;background:#fff;border-radius:6px}',
    '#stat-combo{background:linear-gradient(180deg,#f15bb5,#9b5de5);border-color:#ffd60a}',
    '.confetti{position:fixed;width:11px;height:16px;z-index:29;pointer-events:none;border-radius:3px}',
    '@keyframes confetti-fall{to{transform:translateY(340px) rotate(640deg);opacity:0}}',
    '@keyframes pop-in{0%{transform:scale(.6)}55%{transform:scale(1.14)}100%{transform:scale(1)}}',
    '.pop{animation:pop-in .35s ease}'
  ].join('\n');

  function h(tag, id, cls, html) {
    var node = document.createElement(tag);
    if (id) node.id = id;
    if (cls) node.className = cls;
    if (html !== undefined) node.innerHTML = html;
    return node;
  }

  function build() {
    var style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    var top = h('div', 'top-bar', 'panel');
    top.appendChild(h('div', 'game-title', '', '⚓ Sunset Sea Fishing'));
    top.appendChild(h('div', 'stat-coins', 'stat', '🪙 Coins <b>120</b>'));
    top.appendChild(h('div', 'stat-caught', 'stat', '🐟 Caught: <b>3</b>'));
    top.appendChild(h('div', 'stat-spot', 'stat', '📍 <b>Sunny Cove</b>'));
    top.appendChild(h('div', 'stat-clock', 'stat', '☀️ <b>08:38</b>'));
    top.appendChild(h('div', 'stat-weather', 'stat', '🌤️ <b>Sunny</b>'));
    top.appendChild(h('div', 'stat-level', 'stat', '⭐ Lv <b>1</b>'));
    top.appendChild(h('div', 'stat-combo', 'stat', '🔥 Combo <b>x0</b>'));
    document.body.appendChild(top);

    var questPanel = h('div', 'quest-panel', 'panel', '<h3>🏆 Daily Quests</h3><div id="quest-list"></div><div id="gear-line"></div>');
    document.body.appendChild(questPanel);

    var logPanel = h('div', 'log-panel', 'panel', '<h3>📒 Catch Log — Today</h3><div id="log-list"></div><div id="log-total"></div>');
    document.body.appendChild(logPanel);

    var strip = h('div', 'shop-strip', 'panel');
    document.body.appendChild(strip);

    document.body.appendChild(h('div', 'event-banner', '', ''));
    document.body.appendChild(h('div', 'message', '', ''));
    document.body.appendChild(h('div', 'bite-sign', '', '!'));

    var card = h('div', 'catch-card', '',
      '<div class="new">★ NEW CATCH ★</div><div id="catch-name">Golden Koi</div>' +
      '<div id="catch-rarity">LEGENDARY</div><div id="catch-stats">2.8 kg</div>' +
      '<div id="catch-value">+420 🪙 value</div><div id="catch-bonus"></div>');
    document.body.appendChild(card);

    var bottom = h('div', 'bottom-bar', 'panel');
    var baitBox = h('div', 'bait-box', '');
    baitBox.style.display = 'flex'; baitBox.style.gap = '7px';
    window.FishData.BAITS.forEach(function (bait) {
      var btn = h('button', '', 'bait-btn',
        '<span class="icon">' + bait.icon + '</span>' + bait.name +
        '<br><span class="bait-price"></span>');
      btn.dataset.baitId = bait.id;
      btn.addEventListener('click', function () {
        if (window.GameHooks && window.GameHooks.onBait) window.GameHooks.onBait(bait.id);
      });
      baitBox.appendChild(btn);
    });
    bottom.appendChild(baitBox);

    var meters = h('div', '', '');
    meters.innerHTML =
      '<div class="meter-wrap"><div class="meter-label"><span>🎯 Cast Power</span><span id="power-num">0%</span></div>' +
      '<div class="meter"><div id="power-fill"></div></div></div>' +
      '<div class="meter-wrap"><div class="meter-label"><span>🧵 Tension (green = safe)</span><span id="tension-num"></span></div>' +
      '<div class="meter"><div id="tension-zone"></div><div id="tension-danger"></div><div id="tension-fill"></div></div></div>' +
      '<div class="meter-wrap"><div class="meter-label"><span>🎣 Reel Progress</span><span id="reel-num">0%</span></div>' +
      '<div class="meter"><div id="reel-fill"></div></div></div>';
    bottom.appendChild(meters);

    var buttons = h('div', '', '');
    buttons.style.display = 'flex'; buttons.style.flexDirection = 'column'; buttons.style.gap = '7px';
    var castBtn = h('button', 'btn-cast', 'action-btn', '🎣 CAST / REEL');
    castBtn.addEventListener('mousedown', function (e) { e.preventDefault(); if (window.GameHooks) window.GameHooks.onPressDown(); });
    castBtn.addEventListener('mouseup', function () { if (window.GameHooks) window.GameHooks.onPressUp(); });
    castBtn.addEventListener('touchstart', function (e) { e.preventDefault(); if (window.GameHooks) window.GameHooks.onPressDown(); });
    castBtn.addEventListener('touchend', function () { if (window.GameHooks) window.GameHooks.onPressUp(); });
    buttons.appendChild(castBtn);
    var row = h('div', '', ''); row.style.display = 'flex'; row.style.gap = '7px';
    var shopBtn = h('button', 'btn-shop', 'action-btn', '🛒 Shop');
    shopBtn.addEventListener('click', function () { toggleShop(true); });
    var spotBtn = h('button', 'btn-spot', 'action-btn', '⛵ Spot');
    spotBtn.addEventListener('click', function () { if (window.GameHooks) window.GameHooks.onSpot(); });
    row.appendChild(shopBtn); row.appendChild(spotBtn);
    buttons.appendChild(row);
    var row2 = h('div', '', ''); row2.style.display = 'flex'; row2.style.gap = '7px';
    var pauseBtn = h('button', 'btn-pause', 'action-btn icon-btn', '⏸ Pause');
    pauseBtn.addEventListener('click', function () { if (window.GameHooks) window.GameHooks.onPause(); });
    var muteBtn = h('button', 'btn-mute', 'action-btn icon-btn', '🔊 Sound');
    muteBtn.addEventListener('click', function () { if (window.GameHooks) window.GameHooks.onMute(); });
    var restartBtn = h('button', 'btn-restart', 'action-btn icon-btn', '↻ Day');
    restartBtn.addEventListener('click', function () { if (window.GameHooks) window.GameHooks.onRestart(); });
    row2.appendChild(pauseBtn); row2.appendChild(muteBtn); row2.appendChild(restartBtn);
    buttons.appendChild(row2);
    bottom.appendChild(buttons);
    document.body.appendChild(bottom);

    var modal = h('div', 'shop-modal', '');
    modal.innerHTML = '<div id="shop-box" class="panel"><h2>🐟 FISH SHOP</h2>' +
      '<div id="shop-coins"></div><div class="shop-cols">' +
      '<div class="shop-col"><h4>💰 Sell &amp; Gear Upgrades</h4><div id="shop-upgrades"></div></div>' +
      '<div class="shop-col"><h4>🪱 Bait &amp; Spots</h4><div id="shop-bait"></div><div id="shop-spots"></div></div>' +
      '</div><button id="btn-close-shop" class="action-btn" style="background:linear-gradient(180deg,#e63946,#9d0208)">✖ Close Shop</button></div>';
    document.body.appendChild(modal);
    modal.querySelector('#btn-close-shop').addEventListener('click', function () { toggleShop(false); });
    modal.addEventListener('click', function (e) { if (e.target === modal) toggleShop(false); });

    document.body.appendChild(h('div', 'paused-veil', '', '⏸ PAUSED'));

    ['stat-coins','stat-caught','stat-spot','stat-clock','stat-weather','stat-level','quest-list',
     'gear-line','log-list','log-total','shop-strip','message','bite-sign','catch-card','catch-name',
     'catch-rarity','catch-stats','catch-value','catch-bonus','stat-combo','event-banner','power-fill','power-num','tension-fill','tension-num',
     'reel-fill','reel-num','shop-modal','shop-coins','shop-upgrades','shop-bait','shop-spots',
     'btn-cast','btn-mute','paused-veil'].forEach(function (id) { el[id] = document.getElementById(id); });
  }

  function rarityDot(rarity) {
    return '<span style="color:' + window.FishData.RARITY_COLORS[rarity] + '">●</span> ';
  }

  function refresh() {
    var st = window.ShopQuests.state;
    var spot = window.FishData.SPOTS[st.spotId];
    el['stat-coins'].innerHTML = '🪙 Coins <b>' + st.coins + '</b>';
    el['stat-caught'].innerHTML = '🐟 Caught: <b>' + st.caught + '</b>';
    el['stat-spot'].innerHTML = '📍 <b>' + spot.name + '</b>';
    el['stat-clock'].innerHTML = window.ShopQuests.timeLabel() + ' <b>' + window.ShopQuests.clockLabel() + '</b> · Day ' + st.day;
    el['stat-weather'].innerHTML = (st.weather === 'Light Rain' ? '🌧️' : st.weather === 'Breezy' ? '🍃' : '🌤️') + ' <b>' + st.weather + '</b>';
    el['stat-level'].innerHTML = '⭐ Lv <b>' + st.level + '</b>';
    el['stat-combo'].innerHTML = '🔥 Combo <b>x' + st.combo + '</b>';
    if (st.event) {
      var ev = st.event;
      el['event-banner'].innerHTML = ev.icon + ' EVENT: ' + ev.name + ' — ' + ev.desc +
        ' <b>' + ev.caught + '/' + ev.target + '</b> · ⏱ ' + Math.ceil(ev.timer) + 's · 🏆 +' + ev.reward + '🪙' +
        '<div class="ev-bar"><div class="ev-fill" style="width:' +
        Math.max(0, ev.timer / ev.duration * 100) + '%"></div></div>';
      el['event-banner'].classList.add('show');
    } else {
      el['event-banner'].classList.remove('show');
    }

    el['quest-list'].innerHTML = st.quests.map(function (q) {
      var pct = Math.min(100, q.progress / q.target * 100);
      return '<div class="quest' + (q.done ? ' done' : '') + '">' + (q.done ? '✅ ' : '🎯 ') + q.text +
        ' <b>' + q.progress + '/' + q.target + '</b> (+' + q.reward + '🪙)' +
        '<div class="bar"><div class="fill" style="width:' + pct + '%"></div></div></div>';
    }).join('');
    var up = window.FishData.UPGRADES;
    el['gear-line'].innerHTML =
      '🎣 ' + up.rod.levels[st.upgrades.rod] + ' · 🧰 Bait Box Lv.' + (st.upgrades.bait + 1) +
      '<br>⛵ ' + up.boat.levels[st.upgrades.boat] + ' · 🪱 ' +
      window.FishData.BAITS.filter(function (b) { return b.id === st.baitId; })[0].name;

    var rows = st.log.slice(0, 6).map(function (f) {
      return '<div class="log-row' + (f.sold ? ' sold' : '') + '"><span>' + rarityDot(f.rarity) +
        f.name + ' ' + f.kg.toFixed(1) + 'kg</span><span class="val">' + f.value + ' 🪙' +
        (f.sold ? ' ✓' : '') + '</span></div>';
    }).join('');
    el['log-list'].innerHTML = rows || '<div class="log-row"><span>No fish yet — cast!</span></div>';
    el['log-total'].innerHTML = '💰 Fish to sell: ' + window.ShopQuests.inventoryValue() +
      ' 🪙 · Earned today: ' + st.earnedToday + ' 🪙' +
      '<br>🏅 Record: ' + st.record.name + ' ' + st.record.kg.toFixed(1) + 'kg · 🔥 Best combo x' + st.bestCombo;

    var nextRod = st.upgrades.rod < 3 ? up.rod.prices[st.upgrades.rod + 1] + ' 🪙' : 'MAX';
    var nextBoat = st.upgrades.boat < 3 ? up.boat.prices[st.upgrades.boat + 1] + ' 🪙' : 'MAX';
    el['shop-strip'].innerHTML = '🛒 <b>Fish Shop</b> — today\'s prices' +
      '<br>🎣 Rod upgrade <span class="price">' + nextRod + '</span>' +
      '<br>⛵ Boat upgrade <span class="price">' + nextBoat + '</span>' +
      '<br>✨ Glow Lure <span class="price">180 🪙</span>';

    document.querySelectorAll('.bait-btn').forEach(function (btn) {
      var bait = window.FishData.BAITS.filter(function (b) { return b.id === btn.dataset.baitId; })[0];
      btn.classList.toggle('active', st.baitId === bait.id);
      btn.querySelector('.bait-price').textContent =
        st.ownedBaits[bait.id] ? (st.baitId === bait.id ? '● in use' : 'owned') : bait.price + ' 🪙';
    });
    refreshShop();
  }

  function refreshShop() {
    if (!el['shop-modal'].classList.contains('open')) return;
    var st = window.ShopQuests.state;
    var up = window.FishData.UPGRADES;
    el['shop-coins'].innerHTML = '🪙 Your coins: <b style="color:#ffe66d">' + st.coins +
      '</b> · 🐟 Caught today: ' + st.caught + ' · 💰 Earned today: ' + st.earnedToday + ' 🪙';

    var sellValue = window.ShopQuests.inventoryValue();
    var html = '<div class="shop-item"><span>💰 <b>Sell all fish</b><br>' +
      st.log.filter(function (f) { return !f.sold; }).length + ' fish in your bucket</span>' +
      '<button class="buy-btn" data-action="sell" ' + (sellValue ? '' : 'disabled') + '>Sell +' + sellValue + ' 🪙</button></div>';
    ['rod', 'bait', 'boat'].forEach(function (key) {
      var lvl = st.upgrades[key];
      var maxed = lvl >= 3;
      html += '<div class="shop-item"><span>' + up[key].icon + ' <b>' + up[key].name + '</b> — ' +
        up[key].levels[lvl] + ' (Lv.' + (lvl + 1) + ')<br>' + up[key].desc +
        (maxed ? '' : '<br>Next: ' + up[key].levels[lvl + 1]) + '</span>' +
        '<button class="buy-btn" data-action="upgrade" data-key="' + key + '" ' + (maxed ? 'disabled' : '') + '>' +
        (maxed ? 'MAX' : up[key].prices[lvl + 1] + ' 🪙') + '</button></div>';
    });
    el['shop-upgrades'].innerHTML = html;

    el['shop-bait'].innerHTML = window.FishData.BAITS.map(function (bait) {
      var owned = st.ownedBaits[bait.id];
      return '<div class="shop-item"><span>' + bait.icon + ' <b>' + bait.name + '</b><br>' + bait.desc + '</span>' +
        '<button class="buy-btn" data-action="bait" data-key="' + bait.id + '">' +
        (st.baitId === bait.id ? '● In use' : owned ? 'Use' : bait.price + ' 🪙') + '</button></div>';
    }).join('');

    el['shop-spots'].innerHTML = window.FishData.SPOTS.map(function (spot) {
      var unlocked = window.ShopQuests.spotUnlocked(spot);
      return '<div class="shop-item"><span>📍 <b>' + spot.name + '</b><br>' + spot.desc + '</span>' +
        '<button class="buy-btn" data-action="spot" data-key="' + spot.id + '">' +
        (st.spotId === spot.id ? '● Here' : unlocked ? '⛵ Go' : '🔒 ' + spot.unlockCoins + '🪙') + '</button></div>';
    }).join('');

    el['shop-modal'].querySelectorAll('.buy-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (window.GameHooks && window.GameHooks.onShopAction) {
          window.GameHooks.onShopAction(btn.dataset.action, btn.dataset.key);
        }
      });
    });
  }

  function toggleShop(open) {
    el['shop-modal'].classList.toggle('open', !!open);
    if (open) { refreshShop(); if (window.AudioSounds) window.AudioSounds.play('click'); }
  }
  function shopOpen() { return el['shop-modal'].classList.contains('open'); }

  function setMessage(msg) { el['message'].textContent = msg; }
  function showBite(show) { el['bite-sign'].classList.toggle('show', !!show); }

  function showCatchCard(catchObj, sticky) {
    el['catch-name'].textContent = '🐟 ' + catchObj.name;
    el['catch-rarity'].textContent = '★ ' + catchObj.rarity.toUpperCase() + ' ★';
    el['catch-rarity'].style.color = catchObj.rarity === 'Legendary' ? '#d97706' :
      catchObj.rarity === 'Epic' ? '#9333ea' : catchObj.rarity === 'Rare' ? '#0284c7' : '#059669';
    el['catch-stats'].textContent = '⚖️ ' + catchObj.kg.toFixed(1) + ' kg';
    el['catch-value'].textContent = '💰 Worth ' + catchObj.value + ' coins';
    el['catch-bonus'].innerHTML =
      (catchObj.combo >= 2 ? '🔥 COMBO x' + catchObj.combo + ' +' + catchObj.comboBonus + '🪙 bonus' : '') +
      (catchObj.newRecord ? '<br>🏅 NEW RECORD!' : '');
    el['catch-bonus'].style.cssText = 'font-size:19px;font-weight:900;color:#c2185b;margin-top:4px';
    el['catch-card'].classList.add('show');
    burstConfetti(catchObj.rarity);
    if (catchCardTimer) clearTimeout(catchCardTimer);
    if (!sticky) catchCardTimer = setTimeout(function () {
      el['catch-card'].classList.remove('show');
    }, 2800);
  }
  function hideCatchCard() { el['catch-card'].classList.remove('show'); }

  // Kinetic confetti burst over the catch card (sulap-motion style).
  function burstConfetti(rarity) {
    var colors = ['#ffd60a', '#f15bb5', '#06d6a0', '#4cc9f0', '#ff7b54', '#c77dff'];
    var n = rarity === 'Legendary' ? 42 : rarity === 'Epic' ? 30 : 18;
    for (var i = 0; i < n; i++) {
      var piece = document.createElement('div');
      piece.className = 'confetti';
      piece.style.left = (24 + Math.random() * 30) + '%';
      piece.style.top = (34 + Math.random() * 12) + '%';
      piece.style.background = colors[i % colors.length];
      piece.style.animation = 'confetti-fall ' + (1.1 + Math.random() * 0.9) + 's ease-in forwards';
      document.body.appendChild(piece);
      (function (node) { setTimeout(function () { node.remove(); }, 2200); })(piece);
    }
    el['stat-coins'].classList.remove('pop');
    void el['stat-coins'].offsetWidth;
    el['stat-coins'].classList.add('pop');
  }

  function refreshMeters(castState) {
    el['power-fill'].style.width = castState.power + '%';
    el['power-num'].textContent = Math.round(castState.power) + '%';
    el['tension-fill'].style.width = castState.tension + '%';
    el['tension-fill'].style.background =
      castState.tension >= 92 ? '#e63946' :
      (castState.tension >= 32 && castState.tension <= 78) ? '#06d6a0' : '#4cc9f0';
    el['tension-num'].textContent = castState.phase === 'reeling'
      ? (castState.tension >= 92 ? '⚠️ DANGER!' : Math.round(castState.tension) + '%') : '';
    el['reel-fill'].style.width = castState.reelProgress + '%';
    el['reel-num'].textContent = Math.round(castState.reelProgress) + '%';
    el['btn-cast'].textContent =
      castState.phase === 'bite' ? '💥 HOOK IT!' :
      castState.phase === 'reeling' ? '🎣 HOLD TO REEL' :
      castState.phase === 'charging' ? '🎯 RELEASE!' : '🎣 CAST / REEL';
  }

  function setPaused(paused) { el['paused-veil'].classList.toggle('show', !!paused); }
  function setMutedLabel(muted) { el['btn-mute'].textContent = muted ? '🔇 Muted' : '🔊 Sound'; }

  window.HudPanels = {
    build: build, refresh: refresh, refreshMeters: refreshMeters,
    setMessage: setMessage, showBite: showBite,
    showCatchCard: showCatchCard, hideCatchCard: hideCatchCard,
    toggleShop: toggleShop, shopOpen: shopOpen,
    setPaused: setPaused, setMutedLabel: setMutedLabel
  };
})();
