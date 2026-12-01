/* StrikeZone — Zero-Asset Web Audio Tactical SFX Engine */
(function (global) {
  let ctx = null;
  let muted = false;
  try {
    muted = localStorage.getItem("strikezone_sfx_muted") === "1";
  } catch (_) {}

  function ensureCtx() {
    if (muted || typeof window === "undefined") return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) ctx = new AudioCtx();
    if (ctx.state === "suspended") {
      try { ctx.resume(); } catch (_) {}
    }
    return ctx;
  }

  function makeNoiseBuffer(ac, durSec) {
    const len = Math.max(1, Math.floor(ac.sampleRate * durSec));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  function playTone(freq, endFreq, dur, type = "sine", gainPeak = 0.08, delay = 0) {
    const ac = ensureCtx();
    if (!ac) return;
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainPeak, t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function playNoise(dur, filterFreq, filterType = "bandpass", gainPeak = 0.08, delay = 0) {
    const ac = ensureCtx();
    if (!ac) return;
    const t0 = ac.currentTime + delay;
    const src = ac.createBufferSource();
    src.buffer = makeNoiseBuffer(ac, dur);
    const flt = ac.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.setValueAtTime(filterFreq, t0);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainPeak, t0 + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(ac.destination);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  const lastPlayed = {};
  function throttle(key, minMs) {
    const now = Date.now();
    if (lastPlayed[key] && now - lastPlayed[key] < minMs) return false;
    lastPlayed[key] = now;
    return true;
  }

  const SFX = {
    isMuted: () => muted,
    setMuted(val) {
      muted = Boolean(val);
      try { localStorage.setItem("strikezone_sfx_muted", muted ? "1" : "0"); } catch (_) {}
    },
    toggleMute() {
      this.setMuted(!muted);
      return muted;
    },
    shot(weaponKey) {
      if (!throttle(`shot_${weaponKey}`, weaponKey === "awp" ? 120 : 45)) return;
      if (weaponKey === "awp") {
        playTone(135, 38, 0.24, "sawtooth", 0.14);
        playNoise(0.22, 650, "lowpass", 0.14);
        // Subtle bolt rack click
        playTone(620, 420, 0.05, "square", 0.025, 0.24);
      } else if (weaponKey === "rifle") {
        playTone(190, 62, 0.085, "sawtooth", 0.075);
        playNoise(0.075, 1600, "bandpass", 0.075);
      } else if (weaponKey === "deagle") {
        playTone(220, 58, 0.13, "triangle", 0.11);
        playNoise(0.11, 1200, "bandpass", 0.09);
      } else if (weaponKey === "smg") {
        playTone(280, 110, 0.05, "square", 0.045);
        playNoise(0.045, 2200, "bandpass", 0.045);
      } else {
        playTone(320, 120, 0.06, "triangle", 0.05);
        playNoise(0.05, 1900, "highpass", 0.04);
      }
    },
    headshot() {
      if (!throttle("hs", 70)) return;
      playTone(1480, 920, 0.07, "triangle", 0.11);
      playTone(2180, 1650, 0.05, "sine", 0.07, 0.02);
    },
    nade(type) {
      if (type === "he") {
        playTone(95, 28, 0.35, "sawtooth", 0.16);
        playNoise(0.36, 420, "lowpass", 0.16);
      } else if (type === "flash") {
        playTone(3200, 2900, 0.28, "sine", 0.055);
        playNoise(0.08, 3400, "highpass", 0.07);
      } else if (type === "smoke") {
        playNoise(0.45, 950, "bandpass", 0.075);
      } else if (type === "molly") {
        playNoise(0.32, 1300, "bandpass", 0.08);
        playTone(340, 180, 0.16, "sawtooth", 0.04);
      }
    },
    c4Beep(urgent = false) {
      if (!throttle("c4", urgent ? 180 : 420)) return;
      playTone(urgent ? 1860 : 1560, urgent ? 1860 : 1560, 0.055, "square", 0.055);
    },
    c4Plant() {
      playTone(1100, 1100, 0.06, "square", 0.06, 0);
      playTone(1480, 1480, 0.08, "square", 0.065, 0.09);
    },
    c4Defuse() {
      playTone(587, 587, 0.09, "triangle", 0.08, 0);
      playTone(880, 880, 0.14, "triangle", 0.085, 0.1);
    },
    c4Explode() {
      playTone(82, 22, 0.72, "sawtooth", 0.20);
      playNoise(0.75, 320, "lowpass", 0.22);
    },
    roundEnd(won) {
      if (won) {
        playTone(523, 523, 0.10, "triangle", 0.075, 0);
        playTone(659, 659, 0.10, "triangle", 0.075, 0.10);
        playTone(784, 784, 0.18, "triangle", 0.085, 0.20);
      } else {
        playTone(392, 349, 0.14, "sawtooth", 0.06, 0);
        playTone(311, 261, 0.22, "sawtooth", 0.06, 0.14);
      }
    },
    pickup() {
      playTone(680, 920, 0.06, "triangle", 0.055);
    },
    drillHit(perfect = false) {
      playTone(perfect ? 1240 : 880, perfect ? 1560 : 1040, 0.05, "sine", 0.07);
    },
  };

  global.TacticalSFX = SFX;
})(window);
