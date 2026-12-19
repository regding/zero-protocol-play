/* ZERO PROTOCOL · tiny WebAudio synth (no assets) */
(function (global) {
  'use strict';
  var ZP = global.ZP = global.ZP || {};
  var ctx = null;
  var enabled = true;

  function getCtx() {
    if (!enabled) return null;
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    try {
      if (!ctx) ctx = new AC();
      if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
      return ctx;
    } catch (err) { return null; }
  }

  function tone(freq, durationMs, delayMs, volume, type) {
    if (!enabled) return;
    var c = getCtx();
    if (!c) return;
    try {
      var t0 = c.currentTime + (delayMs || 0) / 1000;
      var dur = Math.max(0.02, (durationMs || 100) / 1000);
      var osc = c.createOscillator();
      var gain = c.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume || 0.035), t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.04);
    } catch (err) { /* audio is decoration only */ }
  }

  function play(kind) {
    if (!enabled) return;
    switch (kind) {
      case 'click': tone(560, 36, 0, 0.018, 'triangle'); break;
      case 'tick': tone(760, 28, 0, 0.014, 'sine'); break;
      case 'info': tone(520, 60, 0, 0.02, 'sine'); tone(680, 70, 55, 0.018, 'sine'); break;
      case 'ok': tone(620, 70, 0, 0.026, 'sine'); tone(820, 90, 65, 0.024, 'sine'); break;
      case 'hint': tone(480, 80, 0, 0.024, 'triangle'); tone(640, 110, 80, 0.022, 'triangle'); break;
      case 'gate': tone(392, 90, 0, 0.03, 'sine'); tone(523, 130, 85, 0.03, 'sine'); tone(784, 180, 190, 0.028, 'sine'); break;
      case 'err': tone(190, 120, 0, 0.045, 'sawtooth'); tone(140, 150, 95, 0.04, 'sawtooth'); break;
      case 'solve': [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(function (f, i) { tone(f, 160, i * 85, 0.04, 'triangle'); }); break;
      default: break;
    }
  }

  ZP.audio = {
    tone: tone,
    play: play,
    setEnabled: function (v) { enabled = !!v; if (!enabled && ctx && ctx.state === 'running') { try { ctx.suspend(); } catch (e) {} } },
    isEnabled: function () { return enabled; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
