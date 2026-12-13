// Sunny Cove Fishing — procedural WebAudio sounds + gentle music loop. No files.
(function () {
  'use strict';
  var ctx = null, master = null, musicTimer = null, noteIndex = 0, muted = false;

  function ensureCtx() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!ensureCtx()) return;
    var t0 = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol || 0.2, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain); gain.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  function noiseBurst(dur, vol, filterFreq) {
    if (!ensureCtx()) return;
    var len = Math.floor(ctx.sampleRate * dur);
    var buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource(); src.buffer = buffer;
    var filter = ctx.createBiquadFilter(); filter.type = 'lowpass';
    filter.frequency.value = filterFreq || 900;
    var gain = ctx.createGain(); gain.gain.value = vol || 0.25;
    src.connect(filter); filter.connect(gain); gain.connect(master);
    src.start();
  }

  var SOUNDS = {
    cast:    function () { tone(700, 0.28, 'sine', 0.12, 180); noiseBurst(0.18, 0.08, 2400); },
    splash:  function () { noiseBurst(0.32, 0.3, 1100); tone(320, 0.2, 'sine', 0.1, 90); },
    bite:    function () { tone(1180, 0.12, 'square', 0.14); tone(1180, 0.14, 'square', 0.14, null, 0.15); },
    hook:    function () { tone(520, 0.16, 'triangle', 0.22, 980); noiseBurst(0.2, 0.18, 1400); },
    reel:    function () { tone(1500 + Math.random() * 500, 0.05, 'square', 0.045); },
    catch:   function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.22, 'triangle', 0.22, null, i * 0.11); }); },
    coins:   function () { [988, 1319, 1568].forEach(function (f, i) { tone(f, 0.16, 'square', 0.1, null, i * 0.07); }); },
    buy:     function () { tone(784, 0.14, 'triangle', 0.2); tone(1175, 0.2, 'triangle', 0.2, null, 0.1); },
    quest:   function () { [659, 784, 988, 1319].forEach(function (f, i) { tone(f, 0.26, 'triangle', 0.2, null, i * 0.12); }); },
    escape:  function () { tone(600, 0.4, 'sawtooth', 0.1, 160); },
    click:   function () { tone(880, 0.07, 'triangle', 0.12); }
  };

  // Cheerful pentatonic lakeside loop (soft marimba-ish triangles).
  var MELODY = [523, 587, 659, 784, 659, 587, 523, 440, 523, 659, 784, 880, 784, 659, 587, 523];
  function startMusic() {
    if (musicTimer || !ensureCtx()) return;
    musicTimer = setInterval(function () {
      if (muted) return;
      var f = MELODY[noteIndex % MELODY.length];
      tone(f, 0.5, 'triangle', 0.055);
      if (noteIndex % 4 === 0) tone(f / 2, 0.9, 'sine', 0.05);
      noteIndex++;
    }, 460);
  }

  function play(name) { if (SOUNDS[name]) SOUNDS[name](); }
  function setMuted(value) {
    muted = !!value;
    if (master) master.gain.value = muted ? 0 : 0.5;
    return muted;
  }
  function toggleMute() { return setMuted(!muted); }

  window.AudioSounds = {
    play: play, startMusic: startMusic, setMuted: setMuted, toggleMute: toggleMute,
    unlock: ensureCtx, get muted() { return muted; }
  };
})();
