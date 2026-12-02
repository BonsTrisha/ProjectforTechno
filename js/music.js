(function () {
  'use strict';

  var VOLUME = 0.5;

  function parse(melody) {
    var map = {}, s = 0;
    melody.forEach(function (n) { if (n[0]) map[s] = n; s += n[1]; });
    return map;
  }

  var MAIN_CHORDS = [
    { r: 48, t: [60, 64, 67] }, { r: 48, t: [60, 64, 67] },
    { r: 43, t: [67, 71, 74] }, { r: 43, t: [67, 71, 74] },
    { r: 45, t: [69, 72, 76] }, { r: 45, t: [69, 72, 76] },
    { r: 41, t: [65, 69, 72] }, { r: 43, t: [67, 71, 74] }
  ];
  var MAIN_LEAD = parse([
    [76,1],[79,1],[76,1],[72,1],[74,2],[0,2],
    [76,1],[79,1],[84,2],[79,2],[76,2],
    [74,1],[79,1],[74,1],[71,1],[67,2],[0,2],
    [71,1],[74,1],[79,2],[74,2],[71,2],
    [72,1],[76,1],[81,2],[76,2],[72,2],
    [76,1],[72,1],[69,1],[72,1],[76,4],
    [77,1],[81,1],[77,1],[72,1],[74,2],[77,2],
    [74,1],[71,1],[67,1],[71,1],[74,2],[79,2]
  ]);
  var ARP = [0, 1, 2, 1, 0, 1, 2, 1];

  var BOSS_ROOTS = [45, 45, 41, 41, 38, 40, 45, 40];
  var BOSS_LEAD = parse([
    [69,1],[0,1],[69,1],[70,1],[69,1],[0,1],[68,2],
    [69,1],[0,1],[69,1],[72,1],[71,1],[0,1],[69,2],
    [65,1],[0,1],[65,1],[66,1],[65,1],[0,1],[64,2],
    [65,1],[0,1],[65,1],[69,1],[68,1],[0,1],[65,2],
    [62,1],[0,1],[62,1],[63,1],[62,1],[0,1],[61,2],
    [64,1],[0,1],[64,1],[68,1],[71,1],[0,1],[76,2],
    [69,2],[72,2],[76,2],[75,2],
    [76,1],[75,1],[76,1],[75,1],[76,1],[75,1],[76,2]
  ]);

  var STORE_CHORDS = [
    { r: 55, t: [67, 71, 74] }, { r: 52, t: [64, 67, 71] },
    { r: 48, t: [60, 64, 67] }, { r: 50, t: [62, 66, 69] },
    { r: 55, t: [67, 71, 74] }, { r: 52, t: [64, 67, 71] },
    { r: 48, t: [60, 64, 67] }, { r: 50, t: [62, 66, 69] }
  ];
  var STORE_LEAD = parse([
    [79,1],[83,1],[86,2],[83,1],[79,1],[81,2],
    [83,2],[79,1],[76,1],[79,2],[0,2],
    [84,1],[79,1],[76,1],[79,1],[84,2],[88,2],
    [86,2],[81,1],[78,1],[81,2],[0,2],
    [79,1],[83,1],[86,2],[91,2],[86,2],
    [83,1],[79,1],[76,2],[79,1],[83,1],[79,2],
    [84,2],[79,2],[76,2],[72,2],
    [74,2],[78,2],[81,2],[0,2]
  ]);

  var ENG_CHORDS = [
    { r: 50, t: [62, 65, 69] }, { r: 43, t: [67, 70, 74] },
    { r: 45, t: [69, 73, 76] }, { r: 50, t: [62, 65, 69] },
    { r: 46, t: [70, 74, 77] }, { r: 43, t: [67, 70, 74] },
    { r: 45, t: [69, 73, 76] }, { r: 50, t: [62, 65, 69] }
  ];
  var ENG_LEAD = parse([
    [81,1],[77,1],[74,1],[77,1],[81,2],[0,2],
    [82,1],[79,1],[74,1],[79,1],[82,2],[79,2],
    [81,1],[76,1],[73,1],[76,1],[81,2],[85,2],
    [86,2],[81,2],[77,2],[74,2],
    [82,1],[77,1],[74,1],[77,1],[82,2],[0,2],
    [79,1],[82,1],[86,2],[82,2],[79,2],
    [81,1],[79,1],[77,1],[76,1],[73,2],[76,2],
    [74,2],[77,2],[74,4]
  ]);
  var ENG_ARP = [0, 2, 1, 2, 0, 2, 1, 2];

  var MATH_CHORDS = [
    { r: 41, t: [60, 65, 69] }, { r: 46, t: [62, 65, 70] },
    { r: 48, t: [60, 64, 67] }, { r: 41, t: [60, 65, 69] },
    { r: 50, t: [62, 65, 69] }, { r: 46, t: [62, 65, 70] },
    { r: 48, t: [60, 64, 67] }, { r: 48, t: [60, 64, 67] }
  ];
  var MATH_LEAD = parse([
    [72,1],[77,1],[81,1],[77,1],[72,1],[77,1],[81,2],
    [74,1],[77,1],[82,1],[77,1],[74,1],[77,1],[82,2],
    [72,1],[76,1],[79,1],[76,1],[72,1],[76,1],[84,2],
    [81,2],[77,2],[72,2],[0,2],
    [74,1],[77,1],[81,1],[77,1],[74,1],[77,1],[86,2],
    [82,1],[77,1],[74,1],[77,1],[82,2],[77,2],
    [79,1],[76,1],[72,1],[76,1],[79,1],[84,1],[79,2],
    [84,2],[79,2],[76,2],[0,2]
  ]);

  var SCI_CHORDS = [
    { r: 40, t: [64, 67, 71] }, { r: 48, t: [60, 64, 67] },
    { r: 50, t: [62, 66, 69] }, { r: 40, t: [64, 67, 71] },
    { r: 40, t: [64, 67, 71] }, { r: 48, t: [60, 64, 67] },
    { r: 47, t: [59, 63, 66] }, { r: 47, t: [59, 63, 66] }
  ];
  var SCI_LEAD = parse([
    [76,2],[79,2],[83,2],[79,2],
    [84,2],[79,2],[76,2],[79,2],
    [78,2],[81,2],[86,2],[81,2],
    [83,1],[79,1],[76,1],[79,1],[83,4],
    [88,1],[86,1],[83,1],[86,1],[88,2],[83,2],
    [84,1],[83,1],[79,1],[83,1],[84,2],[88,2],
    [83,1],[84,1],[83,1],[78,1],[75,2],[78,2],
    [75,1],[78,1],[83,1],[78,1],[75,1],[78,1],[83,2]
  ]);

  var ABS_CHORDS = [
    { r: 48, t: [60, 64, 68] }, { r: 48, t: [60, 64, 68] },
    { r: 50, t: [62, 66, 70] }, { r: 50, t: [62, 66, 70] },
    { r: 48, t: [60, 64, 68] }, { r: 50, t: [62, 66, 70] },
    { r: 48, t: [60, 64, 68] }, { r: 50, t: [62, 66, 70] }
  ];
  var ABS_LEAD = parse([
    [72,1],[80,1],[76,2],[0,1],[84,1],[78,2],
    [82,2],[76,1],[72,1],[78,1],[0,1],[86,2],
    [74,1],[82,1],[78,2],[0,2],[80,2],
    [86,1],[80,1],[74,1],[78,1],[72,2],[76,2],
    [76,3],[84,1],[80,2],[0,2],
    [78,1],[74,1],[82,2],[76,1],[80,1],[72,2],
    [84,2],[0,1],[80,1],[76,2],[72,2],
    [82,1],[78,1],[74,1],[0,1],[72,4]
  ]);
  var ABS_ARP = [0, 2, 1, 0, 2, 1, 2, 0];

  var GEN_CHORDS = [
    { r: 50, t: [62, 66, 69] }, { r: 50, t: [62, 66, 69] },
    { r: 51, t: [63, 67, 70] }, { r: 50, t: [62, 66, 69] },
    { r: 50, t: [62, 66, 69] }, { r: 43, t: [67, 70, 74] },
    { r: 51, t: [63, 67, 70] }, { r: 50, t: [62, 66, 69] }
  ];
  var GEN_LEAD = parse([
    [74,1],[75,1],[78,2],[75,1],[74,1],[0,2],
    [78,1],[79,1],[81,2],[79,1],[78,1],[75,2],
    [82,2],[81,1],[79,1],[78,2],[75,2],
    [74,2],[75,1],[74,1],[0,4],
    [81,1],[82,1],[84,2],[82,1],[81,1],[79,2],
    [79,1],[81,1],[82,2],[81,1],[79,1],[78,2],
    [82,1],[84,1],[86,2],[84,2],[82,2],
    [81,1],[79,1],[78,1],[75,1],[74,4]
  ]);

  var SPACE_CHORDS = [
    { r: 45, t: [57, 60, 64, 67] }, { r: 41, t: [53, 57, 60, 64] },
    { r: 48, t: [60, 64, 67, 71] }, { r: 43, t: [55, 59, 62, 66] },
    { r: 45, t: [57, 60, 64, 67] }, { r: 41, t: [53, 57, 60, 64] },
    { r: 48, t: [60, 64, 67, 71] }, { r: 43, t: [55, 59, 62, 66] }
  ];
  var SPACE_LEAD = parse([
    [88,2],[0,2],[84,2],[0,2],
    [81,2],[0,2],[84,2],[0,2],
    [91,2],[0,1],[88,1],[84,2],[0,2],
    [86,2],[0,2],[79,2],[83,2],
    [88,2],[0,1],[91,1],[88,2],[84,2],
    [89,2],[0,2],[84,2],[81,2],
    [88,1],[84,1],[79,2],[84,2],[0,2],
    [86,2],[83,2],[79,4]
  ]);
  var SPACE_ARP = [0, 2, 1, 3, 2, 1, 3, 2];

  var TOWER_CHORDS = [
    { r: 50, t: [62, 65, 69] }, { r: 46, t: [58, 62, 65] },
    { r: 41, t: [60, 65, 69] }, { r: 45, t: [57, 61, 64] },
    { r: 50, t: [62, 65, 69] }, { r: 46, t: [58, 62, 65] },
    { r: 48, t: [60, 64, 67] }, { r: 45, t: [57, 61, 64] }
  ];
  var TOWER_LEAD = parse([
    [74,2],[77,1],[81,1],[79,2],[77,2],
    [82,2],[81,1],[79,1],[77,2],[74,2],
    [77,2],[81,1],[84,1],[81,2],[77,2],
    [76,1],[79,1],[81,2],[85,2],[81,2],
    [74,2],[77,1],[81,1],[86,2],[81,2],
    [82,2],[84,1],[82,1],[79,2],[77,2],
    [79,2],[84,2],[79,2],[76,2],
    [73,1],[76,1],[81,2],[79,2],[0,2]
  ]);
  var TOWER_ARP = [0, 1, 2, 1, 0, 1, 2, 1];

  var ctx = null, master = null, bus = null, noiseBuf = null;

  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function tone(type, m, t, dur, vol, att) {
    att = att || 0.01;
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.value = hz(m);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + att);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, att + 0.02));
    o.connect(g); g.connect(bus);
    o.start(t); o.stop(t + Math.max(dur, att + 0.02) + 0.03);
  }
  function kick(t, vol) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(130, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
    o.connect(g); g.connect(bus);
    o.start(t); o.stop(t + 0.17);
  }
  function hat(t, vol) {
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf;
    f.type = 'highpass'; f.frequency.value = 7000;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    s.connect(f); f.connect(g); g.connect(bus);
    s.start(t); s.stop(t + 0.06);
  }
  function rumble(t, vol) {
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; s.loop = true;
    f.type = 'lowpass'; f.frequency.value = 180;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    s.connect(f); f.connect(g); g.connect(bus);
    s.start(t); s.stop(t + 1.3);
  }

  var TRACKS = {
    main: {
      bpm: 128, volume: 1, duck: 0.55,
      play: function (s, t, step) {
        var chord = MAIN_CHORDS[Math.floor(s / 8)], pos = s % 8;
        tone('triangle', pos === 4 ? chord.r + 7 : (pos % 2 ? chord.r + 12 : chord.r), t, step * 0.9, 0.2);
        tone('square', chord.t[ARP[pos]], t, step * 0.8, 0.03);
        if (MAIN_LEAD[s]) tone('square', MAIN_LEAD[s][0], t, step * MAIN_LEAD[s][1] * 0.92, 0.07);
        if (pos === 0 || pos === 4) kick(t, 0.16);
        if (pos % 2 === 1) hat(t, 0.035);
      }
    },
    boss: {
      bpm: 112, volume: 1.05, duck: 0.85,
      play: function (s, t, step) {
        var bar = Math.floor(s / 8), pos = s % 8, r = BOSS_ROOTS[bar];
        var bass = (pos === 7 && bar % 2 === 0) ? r + 1 : (pos === 2 || pos === 6 ? r + 12 : r);
        tone('sawtooth', bass, t, step * 0.8, 0.075);
        if (pos === 0) tone('triangle', r + 12, t, step * 7.5, 0.09);
        if (BOSS_LEAD[s]) tone('square', BOSS_LEAD[s][0], t, step * BOSS_LEAD[s][1] * 0.6, 0.06);
        if (pos === 0) kick(t, 0.22);
        if (pos === 3) kick(t, 0.14);
        hat(t, pos % 2 ? 0.02 : 0.012);
        if (bar === 7 && (pos === 0 || pos === 4)) tone('sawtooth', 64, t, step * 1.5, 0.05);
      }
    },
    store: {
      bpm: 108, volume: 0.85, duck: 1,
      play: function (s, t, step) {
        var chord = STORE_CHORDS[Math.floor(s / 8)], pos = s % 8;
        if (pos % 2 === 0) tone('triangle', pos === 2 || pos === 6 ? chord.r + 7 : chord.r, t, step * 1.6, 0.17);
        if (pos === 2 || pos === 6) chord.t.forEach(function (m) { tone('triangle', m, t, step * 0.9, 0.028); });
        if (STORE_LEAD[s]) {
          tone('triangle', STORE_LEAD[s][0], t, step * STORE_LEAD[s][1] * 1.4, 0.11);
          tone('sine', STORE_LEAD[s][0] + 12, t, step * 0.8, 0.025);
        }
        if (pos === 0 || pos === 4) kick(t, 0.09);
        if (pos === 2 || pos === 6) hat(t, 0.02);
      }
    },
    english: {
      bpm: 116, volume: 1, duck: 0.7,
      play: function (s, t, step) {
        var chord = ENG_CHORDS[Math.floor(s / 8)], pos = s % 8;
        if (pos === 0 || pos === 4) tone('triangle', chord.r, t, step * 3, 0.2);
        if (pos === 2 || pos === 6) tone('triangle', chord.r + 7, t, step * 1.5, 0.12);
        tone('square', chord.t[ENG_ARP[pos]], t, step * 0.45, 0.035);
        if (ENG_LEAD[s]) tone('square', ENG_LEAD[s][0], t, step * ENG_LEAD[s][1] * 0.75, 0.055);
        if (pos === 0) kick(t, 0.09);
        if (pos % 2 === 1) hat(t, 0.014);
      }
    },
    math: {
      bpm: 136, volume: 1, duck: 0.7,
      play: function (s, t, step) {
        var chord = MATH_CHORDS[Math.floor(s / 8)], pos = s % 8;
        var bass = [chord.r, 0, chord.r + 12, 0, chord.r, 0, chord.r + 7, 0][pos];
        if (bass) tone('triangle', bass, t, step * 0.8, 0.2);
        if (pos === 2 || pos === 6) tone('square', chord.t[1], t, step * 0.4, 0.03);
        if (MATH_LEAD[s]) tone('square', MATH_LEAD[s][0], t, step * MATH_LEAD[s][1] * 0.55, 0.06);
        if (pos === 0 || pos === 4) kick(t, 0.15);
        if (pos === 2 || pos === 6) hat(t, 0.045);
      }
    },
    science: {
      bpm: 144, volume: 1, duck: 0.7,
      play: function (s, t, step) {
        var chord = SCI_CHORDS[Math.floor(s / 8)], pos = s % 8;
        tone('sawtooth', pos === 4 ? chord.r + 12 : chord.r, t, step * 0.7, 0.065);
        tone('square', chord.t[ARP[pos]] + 12, t, step * 0.35, 0.025);
        if (SCI_LEAD[s]) tone('square', SCI_LEAD[s][0], t, step * SCI_LEAD[s][1] * 0.8, 0.055);
        if (pos === 0 || pos === 4) kick(t, 0.17);
        if (pos === 2 || pos === 6) hat(t, 0.05);
        if (s % 32 === 0) rumble(t, 0.12);
      }
    },
    abstract: {
      bpm: 104, volume: 0.95, duck: 0.7,
      play: function (s, t, step) {
        var chord = ABS_CHORDS[Math.floor(s / 8)], pos = s % 8;
        if (pos === 0 || pos === 5) tone('sine', chord.r, t, step * 2.5, 0.2);
        if (pos === 3) tone('sine', chord.r + 6, t, step * 1.5, 0.1);
        tone('sine', chord.t[ABS_ARP[pos]] + 12, t, step * 0.6, 0.035);
        if (ABS_LEAD[s]) tone('triangle', ABS_LEAD[s][0], t, step * ABS_LEAD[s][1] * 0.9, 0.08);
        if (pos === 0 || pos === 3) kick(t, 0.08);
        if (pos === 5 || pos === 7) hat(t, 0.02);
      }
    },
    general: {
      bpm: 108, volume: 1, duck: 0.7,
      play: function (s, t, step) {
        var chord = GEN_CHORDS[Math.floor(s / 8)], pos = s % 8;
        if (pos === 0) tone('triangle', chord.r, t, step * 3.6, 0.18);
        if (pos === 4) tone('triangle', chord.r + 7, t, step * 3.2, 0.14);
        if (pos === 2 || pos === 6) tone('triangle', chord.t[1], t, step * 0.9, 0.03);
        if (GEN_LEAD[s]) tone('square', GEN_LEAD[s][0], t, step * GEN_LEAD[s][1] * 0.85, 0.055);
        if (pos === 0 || pos === 3) kick(t, 0.14);
        if (pos === 2 || pos === 4 || pos === 6) hat(t, 0.04);
      }
    },
    tower: {
      bpm: 124, volume: 0.95, duck: 1,
      play: function (s, t, step) {
        var chord = TOWER_CHORDS[Math.floor(s / 8)], pos = s % 8;
        if (pos % 2 === 0) tone('square', pos === 4 ? chord.r + 7 : chord.r, t, step * 0.85, 0.07);
        tone('triangle', chord.t[TOWER_ARP[pos]] + 12, t, step * 0.6, 0.035);
        if (TOWER_LEAD[s]) tone('square', TOWER_LEAD[s][0], t, step * TOWER_LEAD[s][1] * 0.88, 0.06);
        if (pos === 0 || pos === 4) kick(t, 0.17);
        if (pos === 2 || pos === 6) hat(t, 0.055);
        if (pos % 2 === 1) hat(t, 0.018);
      }
    },
    meteor: {
      bpm: 100, volume: 0.95, duck: 1, echo: true,
      play: function (s, t, step) {
        var chord = SPACE_CHORDS[Math.floor(s / 8)], pos = s % 8;
        if (pos === 0) chord.t.forEach(function (m) { tone('triangle', m, t, step * 8, 0.035, 0.6); });
        if (pos === 0 || pos === 4) tone('sine', chord.r, t, step * 3.5, 0.17);
        tone('sine', chord.t[SPACE_ARP[pos]] + 12, t, step * 0.5, 0.045);
        if (SPACE_LEAD[s]) tone('sine', SPACE_LEAD[s][0], t, step * SPACE_LEAD[s][1] * 1.2, 0.07);
        if (pos === 0) kick(t, 0.09);
        if (pos === 4) hat(t, 0.015);
      }
    }
  };
  var STEPS = 64;

  var timer = null, nextTime = 0, step = 0;
  var playing = false, started = false, quiet = false;
  var current = 'main';

  function stepLen() { return 60 / TRACKS[current].bpm / 2; }
  function level() { var T = TRACKS[current]; return VOLUME * T.volume * (quiet ? T.duck : 1); }

  function setup() {
    if (ctx) return true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.2), ctx.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }

  function newBus() {
    var T = TRACKS[current];
    var g = ctx.createGain();
    g.gain.value = 0;
    g.connect(master);
    g.extra = [];
    if (T.echo) {
      var delay = ctx.createDelay(1), feedback = ctx.createGain(), wet = ctx.createGain();
      delay.delayTime.value = 60 / T.bpm * 0.75;
      feedback.gain.value = 0.42;
      wet.gain.value = 0.55;
      g.connect(delay); delay.connect(feedback); feedback.connect(delay);
      delay.connect(wet); wet.connect(master);
      g.extra = [delay, feedback, wet];
    }
    g.gain.setTargetAtTime(1, ctx.currentTime, 0.12);
    return g;
  }
  function retireBus(b) {
    if (!b) return;
    b.gain.cancelScheduledValues(ctx.currentTime);
    b.gain.setTargetAtTime(0, ctx.currentTime, 0.07);
    setTimeout(function () {
      try { b.disconnect(); } catch (e) {}
      b.extra.forEach(function (n) { try { n.disconnect(); } catch (e) {} });
    }, 3500);
  }

  function pump() {
    if (!playing) return;
    var T = TRACKS[current], len = stepLen();
    while (nextTime < ctx.currentTime + 0.3) {
      T.play(step, nextTime, len);
      nextTime += len;
      step = (step + 1) % STEPS;
    }
    timer = setTimeout(pump, 100);
  }

  function start() {
    if (!setup()) return;
    if (ctx.state !== 'running') { try { ctx.resume(); } catch (e) {} }
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(level(), ctx.currentTime, 0.4);
    if (playing) return;
    playing = true;
    bus = newBus();
    step = 0;
    nextTime = ctx.currentTime + 0.05;
    pump();
  }

  function stop() {
    if (!ctx) return;
    playing = false;
    clearTimeout(timer);
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
    retireBus(bus); bus = null;
  }

  function setTrack(name) {
    if (name === current) return;
    current = name;
    if (!ctx || !playing) return;
    retireBus(bus);
    bus = newBus();
    step = 0;
    nextTime = ctx.currentTime + 0.1;
  }

  var BATTLE_SONGS = ['english', 'math', 'science', 'abstract', 'general'];
  function battleSong(id) {
    id = String(id || '');
    if (BATTLE_SONGS.indexOf(id) >= 0) return id;
    var h = 0;
    for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
    return BATTLE_SONGS[h % BATTLE_SONGS.length];
  }
  function visible(id) {
    var e = document.getElementById(id);
    return !!e && !e.classList.contains('hidden');
  }
  function wantedTrack() {
    if (visible('store-screen')) return 'store';
    if (visible('meteor-screen')) return 'meteor';
    if (visible('td-screen')) return 'tower';
    if (visible('quiz-screen')) {
      var enemy = document.getElementById('enemy-sprite');
      if (enemy && enemy.classList.contains('boss')) return 'boss';
      var stage = (typeof selectedStage !== 'undefined') ? selectedStage : null;
      return battleSong(stage && stage.id);
    }
    return 'main';
  }
  function watch() {
    quiet = visible('quiz-screen');
    setTrack(wantedTrack());
    if (ctx && playing) master.gain.setTargetAtTime(level(), ctx.currentTime, 0.3);
  }

  function soundOn() {
    return typeof bank === 'undefined' || !bank.settings || bank.settings.sound !== false;
  }
  function sync() {
    if (!started) return;
    if (soundOn()) start(); else stop();
  }

  var GESTURES = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'];
  function dropGestures() {
    GESTURES.forEach(function (ev) { document.removeEventListener(ev, unlock, true); });
  }
  function unlock() {
    started = true;
    if (!soundOn()) return;
    watch();
    start();
    if (ctx && ctx.state === 'running') { dropGestures(); return; }
    if (ctx) ctx.resume().then(function () { if (ctx.state === 'running') dropGestures(); }, function () {});
  }
  GESTURES.forEach(function (ev) { document.addEventListener(ev, unlock, true); });

  function init() {
    var btn = document.getElementById('sound-button');
    if (btn) btn.addEventListener('click', function () { started = true; sync(); });
    setInterval(watch, 300);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  document.addEventListener('visibilitychange', function () {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else if (playing) ctx.resume().catch(function () {});
  });

  window.RealmMusic = {
    start: function () { started = true; sync(); },
    stop: stop,
    songs: Object.keys(TRACKS),
    play: function (name) { if (TRACKS[name]) setTrack(name); },
    status: function () { return { audio: ctx ? ctx.state : 'not created yet', playing: playing, soundOn: soundOn(), song: current }; }
  };
})();