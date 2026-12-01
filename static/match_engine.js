/* StrikeZone — Pro Caster Radar: Economy & Buying Guns, Rank-Scaled AI, Proper AWPer Tactics, & Reliable Bomb Defuses */
(function (global) {
  const WEAPONS = {
    pistol: { key: "pistol", name: "Sidearm", tag: "ECO", cost: 0, range: 175, fireCd: 0.62, dmg: [22, 32], hsDmg: [54, 76], killBonus: 300, power: 0, tracerColor: "#D8D6CE" },
    deagle: { key: "deagle", name: "Deagle", tag: "DGL", cost: 700, range: 225, fireCd: 0.80, dmg: [38, 52], hsDmg: [96, 118], killBonus: 300, power: 6, tracerColor: "#F2EFE7" },
    smg:    { key: "smg",    name: "SMG",     tag: "SMG", cost: 1200, range: 162, fireCd: 0.36, dmg: [21, 31], hsDmg: [46, 64], killBonus: 600, power: 8, tracerColor: "#8DB4FA" },
    rifle:  { key: "rifle",  name: "Rifle",   tag: "RIFLE", cost: 2700, range: 255, fireCd: 0.48, dmg: [35, 48], hsDmg: [88, 112], killBonus: 300, power: 15, tracerColor: "#C5D65C" },
    awp:    { key: "awp",    name: "AWP",     tag: "AWP", cost: 4750, range: 365, fireCd: 1.30, dmg: [104, 122], hsDmg: [145, 170], killBonus: 100, power: 21, tracerColor: "#F2B644" },
  };
  const ARMOR_COST = 1000;
  const UTIL_COST = 600;

  // Rank-scaled AI behavior profiles (so Silver AI plays like Silver, Gold like Gold, Diamond+ like high Elo!)
  const RANK_PROFILES = {
    0: { label: "Bronze / Silver", reactMult: 1.48, hsBase: 0.13, aimNoise: 9,  tradeChance: 0.38, rotateDelay: 1.9, ecoDiscipline: 0.38 },
    1: { label: "Gold / Amateur",  reactMult: 1.18, hsBase: 0.21, aimNoise: 5,  tradeChance: 0.65, rotateDelay: 1.1, ecoDiscipline: 0.72 },
    2: { label: "Plat / Diamond",  reactMult: 0.96, hsBase: 0.30, aimNoise: 2.5, tradeChance: 0.85, rotateDelay: 0.55, ecoDiscipline: 0.90 },
    3: { label: "Master+",         reactMult: 0.82, hsBase: 0.38, aimNoise: 1.2, tradeChance: 0.94, rotateDelay: 0.25, ecoDiscipline: 0.96 },
  };

  const TEAM_T_TACTICS = [
    { key: "fast_a", label: "FAST A RUSH", desc: "5-man explosive A hit + flashes", beats: ["retake", "std_212"], weakTo: ["stack_a"] },
    { key: "b_split", label: "B SPLIT EXEC", desc: "3 B-Main + 2 Mid smoke split", beats: ["stack_a", "std_212"], weakTo: ["stack_b"] },
    { key: "mid_default", label: "MID CONTROL", desc: "2-1-2 slow default into late hit", beats: ["agg_mid", "retake"], weakTo: ["std_212"] },
    { key: "fake_a_b", label: "FAKE A → B", desc: "Decoy utility A, bomb hits B cleanly", beats: ["stack_a", "agg_mid"], weakTo: ["stack_b"] },
    { key: "eco_save", label: "ECO / CONTACT", desc: "Disciplined tight push, upset odds", beats: ["agg_mid"], weakTo: ["std_212", "retake"] },
  ];

  const TEAM_CT_TACTICS = [
    { key: "std_212", label: "STANDARD 2-1-2", desc: "Balanced 2 A, 1 Mid, 2 B anchors", beats: ["mid_default", "eco_save"], weakTo: ["b_split"] },
    { key: "agg_mid", label: "PUSH MID", desc: "Early mid crunch to pinch attackers", beats: ["mid_default", "b_split"], weakTo: ["fake_a_b", "eco_save"] },
    { key: "stack_a", label: "STACK A (3-1-1)", desc: "Heavy A defense vs fast A hits", beats: ["fast_a"], weakTo: ["b_split", "fake_a_b"] },
    { key: "stack_b", label: "STACK B (1-1-3)", desc: "Heavy B defense vs B splits", beats: ["b_split", "fake_a_b"], weakTo: ["fast_a"] },
    { key: "retake", label: "RETAKE SETUP", desc: "Play info & coordinated 5-man retake", beats: ["eco_save"], weakTo: ["fast_a", "mid_default"] },
  ];

  const SOLO_LANES = [
    { key: "A", label: "PLAY A SITE", desc: "Work A Main / Ramp & A Site" },
    { key: "MID", label: "PLAY MID", desc: "Contest Mid & Connector" },
    { key: "B", label: "PLAY B SITE", desc: "Work B Apts / Tunnels & B Site" },
    { key: "LURK", label: "LURK / FLANK", desc: "Play slow & catch enemy rotates" },
  ];

  const PERSONAL_STYLES = [
    { key: "aggressive", label: "ENTRY / SWING", desc: "First contact, fast peeks, high kills & risk" },
    { key: "balanced", label: "TRADE / SMART", desc: "Play off teammates, trade kills cleanly" },
    { key: "lurk", label: "CLUTCH / HOLD", desc: "Hold long angles / lurk for 1vX clutches" },
  ];

  const PUG_CHATTER_T = [
    "going A main, flash me in",
    "dry peeking mid window lol",
    "let's just hit B fast",
    "saving this round, playing deagle",
    "playing for picks, don't rush",
    "awping mid, drop me a smoke",
  ];
  const PUG_CHATTER_CT = [
    "i got A solo, watch mid",
    "pushing B apps with SMG",
    "holding mid window with AWP",
    "playing retake on A",
    "anchoring B site, call rotates",
    "holding connector crossfire",
  ];

  const W = 800;
  const H = 480;

  const MAPS = {
    mirage: {
      floors: [
        { x: 420, y: 22, w: 220, h: 86, type: "indoor" },
        { x: 420, y: 370, w: 220, h: 88, type: "indoor" },
        { x: 20, y: 176, w: 120, h: 128, type: "plaza" },
        { x: 660, y: 170, w: 120, h: 140, type: "plaza" },
        { x: 148, y: 128, w: 54, h: 224, type: "indoor" },
      ],
      buildings: [
        { x: 208, y: 128, w: 124, h: 56, style: "concrete", label: "STAIRS BLDG" },
        { x: 208, y: 296, w: 124, h: 56, style: "warehouse", label: "MARKET" },
        { x: 428, y: 112, w: 142, h: 66, style: "courtyard", label: "PALACE ROOF" },
        { x: 428, y: 302, w: 142, h: 66, style: "concrete", label: "APTS BLOCK" },
        { x: 636, y: 180, w: 46, h: 118, style: "warehouse", label: "" },
        { x: 102, y: 208, w: 42, h: 64, style: "concrete", label: "" },
      ],
      props: [
        { x: 158, y: 66, w: 22, h: 22, type: "crate" },
        { x: 184, y: 84, w: 16, h: 16, type: "crate" },
        { x: 156, y: 388, w: 22, h: 22, type: "crate" },
        { x: 184, y: 374, w: 16, h: 16, type: "crate" },
        { x: 288, y: 226, w: 36, h: 24, type: "van" },
        { x: 492, y: 228, w: 24, h: 24, type: "crate" },
        { x: 356, y: 108, w: 28, h: 8, type: "barrier" },
        { x: 356, y: 364, w: 28, h: 8, type: "barrier" },
      ],
      sites: {
        A: { x: 102, y: 34, w: 126, h: 82, cx: 165, cy: 75 },
        B: { x: 102, y: 364, w: 126, h: 82, cx: 165, cy: 405 },
      },
      callouts: [
        { text: "CT SPAWN", x: 58, y: 240 },
        { text: "T SPAWN", x: 734, y: 240 },
        { text: "A RAMP", x: 376, y: 66 },
        { text: "PALACE", x: 530, y: 64 },
        { text: "MID", x: 382, y: 240 },
        { text: "CONNECTOR", x: 175, y: 164 },
        { text: "SHORT B", x: 175, y: 316 },
        { text: "B APTS", x: 530, y: 416 },
      ],
      nodes: {
        tSpawn: { x: 724, y: 240 },
        ctSpawn: { x: 60, y: 240 },
        aMain: { x: 575, y: 66 },
        aApproach: { x: 372, y: 72 },
        aSite: { x: 164, y: 76 },
        midTop: { x: 588, y: 240 },
        mid: { x: 382, y: 240 },
        connA: { x: 174, y: 168 },
        connB: { x: 174, y: 312 },
        bMain: { x: 575, y: 414 },
        bApproach: { x: 372, y: 408 },
        bSite: { x: 164, y: 404 },
      },
      // Long-sightline sniper perches for proper AWPer tactics!
      awpPerches: {
        T:  [{ x: 565, y: 240 }, { x: 550, y: 68 }, { x: 550, y: 412 }],
        CT: [{ x: 240, y: 240 }, { x: 132, y: 68 }, { x: 132, y: 410 }],
      },
      smokes: {
        A: { x: 246, y: 80 },
        MID: { x: 346, y: 240 },
        B: { x: 246, y: 400 },
      },
    },
    dust: {
      floors: [
        { x: 440, y: 22, w: 210, h: 90, type: "plaza" },
        { x: 430, y: 368, w: 220, h: 90, type: "indoor" },
        { x: 20, y: 176, w: 120, h: 128, type: "plaza" },
        { x: 650, y: 168, w: 130, h: 144, type: "plaza" },
      ],
      buildings: [
        { x: 214, y: 122, w: 144, h: 58, style: "courtyard", label: "CAT HOUSE" },
        { x: 222, y: 300, w: 138, h: 58, style: "concrete", label: "B ARCH" },
        { x: 454, y: 126, w: 126, h: 64, style: "warehouse", label: "LONG DOORS" },
        { x: 446, y: 292, w: 134, h: 64, style: "courtyard", label: "TUNNEL ROOF" },
        { x: 108, y: 212, w: 44, h: 56, style: "concrete", label: "" },
      ],
      props: [
        { x: 148, y: 66, w: 24, h: 20, type: "crate" },
        { x: 148, y: 392, w: 24, h: 20, type: "crate" },
        { x: 372, y: 226, w: 36, h: 24, type: "van" },
        { x: 274, y: 234, w: 26, h: 10, type: "barrier" },
        { x: 526, y: 68, w: 22, h: 16, type: "crate" },
      ],
      sites: {
        A: { x: 96, y: 34, w: 122, h: 78, cx: 157, cy: 73 },
        B: { x: 96, y: 368, w: 122, h: 78, cx: 157, cy: 407 },
      },
      callouts: [
        { text: "CT SPAWN", x: 60, y: 240 },
        { text: "T SPAWN", x: 726, y: 240 },
        { text: "A LONG", x: 512, y: 60 },
        { text: "MID DOORS", x: 392, y: 204 },
        { text: "B TUNNELS", x: 522, y: 416 },
        { text: "B DOORS", x: 280, y: 408 },
      ],
      nodes: {
        tSpawn: { x: 724, y: 240 },
        ctSpawn: { x: 60, y: 240 },
        aMain: { x: 604, y: 72 },
        aApproach: { x: 396, y: 74 },
        aSite: { x: 158, y: 74 },
        midTop: { x: 604, y: 240 },
        mid: { x: 406, y: 240 },
        connA: { x: 180, y: 168 },
        connB: { x: 180, y: 312 },
        bMain: { x: 600, y: 408 },
        bApproach: { x: 390, y: 408 },
        bSite: { x: 158, y: 406 },
      },
      awpPerches: {
        T:  [{ x: 602, y: 240 }, { x: 590, y: 72 }, { x: 585, y: 408 }],
        CT: [{ x: 230, y: 240 }, { x: 126, y: 70 }, { x: 126, y: 410 }],
      },
      smokes: {
        A: { x: 248, y: 80 },
        MID: { x: 356, y: 240 },
        B: { x: 248, y: 400 },
      },
    },
    overpass: {
      floors: [
        { x: 340, y: 175, w: 230, h: 130, type: "indoor" },
        { x: 20, y: 176, w: 120, h: 128, type: "plaza" },
        { x: 650, y: 168, w: 130, h: 144, type: "plaza" },
      ],
      buildings: [
        { x: 194, y: 132, w: 114, h: 52, style: "concrete", label: "BANK" },
        { x: 194, y: 296, w: 114, h: 52, style: "warehouse", label: "HEAVEN" },
        { x: 376, y: 112, w: 154, h: 58, style: "concrete", label: "BATHROOMS" },
        { x: 376, y: 310, w: 154, h: 58, style: "warehouse", label: "CONSTRUCT" },
        { x: 598, y: 178, w: 48, h: 124, style: "courtyard", label: "" },
      ],
      props: [
        { x: 164, y: 70, w: 24, h: 22, type: "van" },
        { x: 166, y: 386, w: 22, h: 22, type: "crate" },
        { x: 288, y: 226, w: 32, h: 24, type: "crate" },
        { x: 342, y: 88, w: 24, h: 8, type: "barrier" },
        { x: 342, y: 384, w: 24, h: 8, type: "barrier" },
      ],
      sites: {
        A: { x: 110, y: 34, w: 122, h: 82, cx: 171, cy: 75 },
        B: { x: 110, y: 364, w: 122, h: 82, cx: 171, cy: 405 },
      },
      callouts: [
        { text: "CT BANK", x: 60, y: 240 },
        { text: "T ALLEY", x: 726, y: 240 },
        { text: "FOUNTAIN", x: 556, y: 66 },
        { text: "CONNECTOR", x: 360, y: 240 },
        { text: "MONSTER", x: 340, y: 412 },
      ],
      nodes: {
        tSpawn: { x: 724, y: 240 },
        ctSpawn: { x: 60, y: 240 },
        aMain: { x: 560, y: 68 },
        aApproach: { x: 340, y: 74 },
        aSite: { x: 170, y: 76 },
        midTop: { x: 556, y: 240 },
        mid: { x: 362, y: 240 },
        connA: { x: 166, y: 172 },
        connB: { x: 166, y: 308 },
        bMain: { x: 560, y: 412 },
        bApproach: { x: 340, y: 406 },
        bSite: { x: 170, y: 404 },
      },
      awpPerches: {
        T:  [{ x: 545, y: 240 }, { x: 540, y: 68 }, { x: 540, y: 412 }],
        CT: [{ x: 236, y: 240 }, { x: 136, y: 72 }, { x: 136, y: 408 }],
      },
      smokes: {
        A: { x: 248, y: 82 },
        MID: { x: 340, y: 240 },
        B: { x: 248, y: 398 },
      },
    },
  };

  /* ---------- Geometry Helpers ---------- */

  function ccw(ax, ay, bx, by, cx, cy) {
    return (cy - ay) * (bx - ax) > (by - ay) * (cx - ax);
  }
  function segIntersect(x1, y1, x2, y2, x3, y3, x4, y4) {
    return ccw(x1, y1, x3, y3, x4, y4) !== ccw(x2, y2, x3, y3, x4, y4) &&
           ccw(x1, y1, x2, y2, x3, y3) !== ccw(x1, y1, x2, y2, x4, y4);
  }
  function segmentIntersectsRect(x1, y1, x2, y2, r) {
    if (Math.max(x1, x2) < r.x || Math.min(x1, x2) > r.x + r.w || Math.max(y1, y2) < r.y || Math.min(y1, y2) > r.y + r.h) return false;
    const rx2 = r.x + r.w, ry2 = r.y + r.h;
    return (
      segIntersect(x1, y1, x2, y2, r.x, r.y, rx2, r.y) ||
      segIntersect(x1, y1, x2, y2, rx2, r.y, rx2, ry2) ||
      segIntersect(x1, y1, x2, y2, rx2, ry2, r.x, ry2) ||
      segIntersect(x1, y1, x2, y2, r.x, ry2, r.x, r.y)
    );
  }
  function segmentHitsCircle(x1, y1, x2, y2, cx, cy, rad) {
    const dx = x2 - x1, dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(cx - x1, cy - y1) < rad;
    const t = Math.max(0, Math.min(1, ((cx - x1) * dx + (cy - y1) * dy) / lenSq));
    return Math.hypot(cx - (x1 + t * dx), cy - (y1 + t * dy)) < rad;
  }
  function hasLineOfSight(ax, ay, bx, by, buildings, smokes) {
    for (let i = 0; i < buildings.length; i++) {
      if (segmentIntersectsRect(ax, ay, bx, by, buildings[i])) return false;
    }
    for (let i = 0; i < smokes.length; i++) {
      const s = smokes[i];
      if (s.scale > 0.65 && segmentHitsCircle(ax, ay, bx, by, s.x, s.y, 20 * s.scale)) return false;
    }
    return true;
  }
  function pushOutOfBuildings(agent, buildings, radius = 10) {
    agent.x = Math.max(24 + radius, Math.min(W - 24 - radius, agent.x));
    agent.y = Math.max(24 + radius, Math.min(H - 24 - radius, agent.y));
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      const cx = Math.max(b.x, Math.min(agent.x, b.x + b.w));
      const cy = Math.max(b.y, Math.min(agent.y, b.y + b.h));
      const dx = agent.x - cx, dy = agent.y - cy;
      const d = Math.hypot(dx, dy);
      if (d < radius) {
        if (d > 0.001) {
          agent.x += (dx / d) * (radius - d + 0.5);
          agent.y += (dy / d) * (radius - d + 0.5);
        } else {
          const dl = agent.x - b.x, dr = b.x + b.w - agent.x, dt = agent.y - b.y, db = b.y + b.h - agent.y;
          const m = Math.min(dl, dr, dt, db);
          if (m === dl) agent.x = b.x - radius;
          else if (m === dr) agent.x = b.x + b.w + radius;
          else if (m === dt) agent.y = b.y - radius;
          else agent.y = b.y + b.h + radius;
        }
      }
    }
  }
  function jitter(pt, r = 12) {
    return { x: pt.x + (Math.random() * 2 - 1) * r, y: pt.y + (Math.random() * 2 - 1) * r };
  }
  function lerpAngle(a, b, t) {
    const diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    return a + diff * t;
  }

  function routeForSinglePlayer(side, lane, nodes) {
    const P = (n, r = 10) => jitter(nodes[n], r);
    if (side === "T") {
      if (lane === "A") return [P("aMain"), P("aApproach"), P("aSite", 16)];
      if (lane === "B") return [P("bMain"), P("bApproach"), P("bSite", 16)];
      if (lane === "MID") return [P("midTop"), P("mid"), P("aApproach"), P("aSite", 16)];
      return [P("bMain"), P("bApproach"), P("bSite", 18)];
    } else {
      if (lane === "A") return [P("connA", 8), P("aSite", 18)];
      if (lane === "B") return [P("connB", 8), P("bSite", 18)];
      if (lane === "MID") return [P("connA", 8), P("mid", 14)];
      return [P("connB", 8), P("bApproach", 14)];
    }
  }

  function routeForTeamAttacker(tactic, idx, nodes) {
    const P = (n, r = 10) => jitter(nodes[n], r);
    if (tactic === "fast_a") return [P("aMain"), P("aApproach"), P("aSite", 18)];
    if (tactic === "b_split") {
      if (idx < 3) return [P("bMain"), P("bApproach"), P("bSite", 18)];
      return [P("midTop"), P("mid"), P("bApproach"), P("bSite", 18)];
    }
    if (tactic === "mid_default") {
      if (idx < 2) return [P("aMain"), P("aApproach"), P("aSite", 18)];
      if (idx < 4) return [P("midTop"), P("mid"), P("aApproach"), P("aSite", 18)];
      return [P("bMain"), P("bApproach"), P("bSite", 18)];
    }
    if (tactic === "fake_a_b") {
      if (idx === 4) return [P("aMain"), P("aApproach"), P("mid"), P("bApproach"), P("bSite", 18)];
      return [P("bMain"), P("bApproach"), P("bSite", 18)];
    }
    return [P("bMain", 8), P("bApproach", 8), P("bSite", 18)];
  }

  function routeForTeamDefender(tactic, idx, nodes) {
    const P = (n, r = 12) => jitter(nodes[n], r);
    if (tactic === "stack_a") {
      if (idx < 3) return [P("connA", 8), P("aSite", 18)];
      if (idx === 3) return [P("connA", 8), P("mid", 14)];
      return [P("connB", 8), P("bSite", 18)];
    }
    if (tactic === "stack_b") {
      if (idx < 3) return [P("connB", 8), P("bSite", 18)];
      if (idx === 3) return [P("connB", 8), P("mid", 14)];
      return [P("connA", 8), P("aSite", 18)];
    }
    if (tactic === "agg_mid") {
      if (idx === 0) return [P("connA", 8), P("aSite", 16)];
      if (idx === 1 || idx === 2) return [P("connA", 8), P("mid", 14), P("midTop", 16)];
      if (idx === 3) return [P("connB", 8), P("bApproach", 14)];
      return [P("connB", 8), P("bSite", 16)];
    }
    if (tactic === "retake") {
      if (idx < 2) return [P("connA", 10), P("aSite", 20)];
      if (idx === 2) return [P("ctSpawn", 18)];
      return [P("connB", 10), P("bSite", 20)];
    }
    if (idx < 2) return [P("connA", 8), P("aSite", 18)];
    if (idx === 2) return [P("connA", 8), P("mid", 14)];
    return [P("connB", 8), P("bSite", 18)];
  }

  function corridorRouteToPoint(agent, targetPt, siteKey, nodes) {
    const conn = siteKey === "A" ? nodes.connA : nodes.connB;
    const approach = siteKey === "A" ? nodes.aApproach : nodes.bApproach;
    if (agent.x < 240 && Math.abs(agent.y - targetPt.y) > 120) {
      return [jitter(nodes.ctSpawn, 10), jitter(conn, 8), { x: targetPt.x, y: targetPt.y }];
    }
    if (agent.x > 440) {
      return [jitter(approach, 10), { x: targetPt.x, y: targetPt.y }];
    }
    if (Math.abs(agent.y - targetPt.y) > 120) {
      return [jitter(conn, 8), { x: targetPt.x, y: targetPt.y }];
    }
    return [{ x: targetPt.x, y: targetPt.y }];
  }

  class LiveTacticalMatch {
    constructor(context, callbacks) {
      this.ctx = context;
      this.cb = callbacks || {};
      this.mapDef = MAPS[context.map.layout] || MAPS.mirage;

      this.controlMode = context.controlMode || (context.isSoloPug ? "solo" : "captain");
      this.isTeamCaptain = this.controlMode === "captain";
      this.rankTier = context.aiRankTier ?? 0;
      this.aiProfile = RANK_PROFILES[this.rankTier] || RANK_PROFILES[0];

      this.round = 1;
      this.myScore = 0;
      this.oppScore = 0;
      this.mySide = "T";
      this.phase = "pre_round";

      this.selectedTTactic = "b_split";
      this.selectedCTTactic = "std_212";
      this.iglCalledTactic = "b_split";
      this.myLane = "A";
      this.personalStyle = "balanced";
      this.autoBuy = false;

      // Loss streak counters for authentic CS economy
      this.myLossStreak = 0;
      this.oppLossStreak = 0;

      // Individual Economy & Loadout per player (carried over when surviving!)
      this.loadouts = {};
      [...context.friendlyRoster, ...context.enemyRoster].forEach((p) => {
        this.loadouts[p.id] = { money: 800, weapon: "pistol", armor: false, util: false };
      });

      this.pugPlans = [];
      this.commsLine = "";
      this.lastHitSite = null;

      this.autoPlay = false;
      this.speed = 1;

      this.stats = {};
      context.friendlyRoster.forEach((p) => {
        this.stats[p.id] = { handle: p.handle, role: p.role, isMe: p.isMe, isPug: p.isPug, kills: 0, deaths: 0, assists: 0, dmg: 0 };
      });
      context.enemyRoster.forEach((p) => {
        this.stats[p.id] = { handle: p.handle, role: p.role, isMe: false, kills: 0, deaths: 0, assists: 0, dmg: 0 };
      });

      this.highlights = [];
      this.killfeed = [];
      this.casterLine = `Pistol Round! Rank Lobby: ${context.rankLabel || "Local"} — Buy gear & call your play.`;
      this.roundBanner = "";

      this.agents = [];
      this.nades = [];
      this.smokes = [];
      this.flashes = [];
      this.molotovs = [];
      this.tracers = [];
      this.sparks = [];
      this.popups = [];
      this.deaths = [];
      this.spottedSite = null;
      this.spottedClock = 0;
      this.bomb = { state: "carried", x: 0, y: 0, site: null, timer: 0, maxTimer: 9.5, plantProg: 0, defuseProg: 0, defuserId: null, carrierId: null };
      this.roundClock = 0;
      this.rafId = null;
      this.lastTs = 0;
      this.canvas = null;
      this.autoTimer = null;

      this._aiBuyAll();
      this._rollRoundTeamIntent();
      this._setupPreviewAgents();
    }

    /* ---------- Buy Menu & Economy ---------- */

    getMyLoadout() {
      return this.loadouts["me"];
    }

    buyForMe(itemKey) {
      if (this.phase !== "pre_round") return;
      const ld = this.loadouts["me"];
      if (itemKey === "armor") {
        if (ld.armor || ld.money < ARMOR_COST) return;
        ld.money -= ARMOR_COST;
        ld.armor = true;
      } else if (itemKey === "util") {
        if (ld.util || ld.money < UTIL_COST) return;
        ld.money -= UTIL_COST;
        ld.util = true;
      } else if (WEAPONS[itemKey]) {
        const w = WEAPONS[itemKey];
        if (ld.weapon === itemKey) return;
        if (ld.money < w.cost) return;
        ld.money -= w.cost;
        ld.weapon = itemKey;
      }
      this._setupPreviewAgents();
      this.draw();
      this.cb.onUpdate?.();
      this.cb.onFeedUpdate?.();
    }

    toggleAutoBuy() {
      this.autoBuy = !this.autoBuy;
      if (this.autoBuy && this.phase === "pre_round") {
        this._autoBuyForPlayer(this.ctx.friendlyRoster[0], true);
        this._setupPreviewAgents();
        this.draw();
      }
      this.cb.onUpdate?.();
      this.cb.onFeedUpdate?.();
    }

    _autoBuyForPlayer(playerObj, isSmart = false) {
      const ld = this.loadouts[playerObj.id];
      if (!ld) return;
      const isPistol = this.round === 1 || this.round === 13;
      if (isPistol) {
        if (ld.money >= 700 && (playerObj.role === "AWPer" || Math.random() < 0.35)) {
          ld.money -= 700; ld.weapon = "deagle";
        } else if (ld.money >= UTIL_COST && !ld.util) {
          ld.money -= UTIL_COST; ld.util = true;
        }
        return;
      }

      // Rank-scaled economy discipline! Low-rank AI sometimes force-buys recklessly
      const disciplined = isSmart || Math.random() < this.aiProfile.ecoDiscipline;
      if (disciplined && ld.weapon === "pistol" && ld.money < 2700 && ld.money > 1500) {
        // Smart save for rifle next round (maybe buy a deagle/util)
        if (ld.money >= 2300 && !ld.util) { ld.money -= UTIL_COST; ld.util = true; }
        return;
      }

      // Buy weapon upgrade
      if (ld.weapon === "pistol" || ld.weapon === "deagle" || ld.weapon === "smg") {
        if (playerObj.role === "AWPer" && ld.money >= WEAPONS.awp.cost + (ld.armor ? 0 : 800)) {
          ld.money -= WEAPONS.awp.cost; ld.weapon = "awp";
        } else if (ld.money >= WEAPONS.rifle.cost) {
          ld.money -= WEAPONS.rifle.cost; ld.weapon = "rifle";
        } else if (ld.money >= WEAPONS.smg.cost && ld.weapon !== "smg") {
          ld.money -= WEAPONS.smg.cost; ld.weapon = "smg";
        } else if (ld.money >= WEAPONS.deagle.cost && ld.weapon === "pistol" && (!disciplined || ld.money >= 1600)) {
          ld.money -= WEAPONS.deagle.cost; ld.weapon = "deagle";
        }
      }

      if (!ld.armor && ld.money >= ARMOR_COST) {
        ld.money -= ARMOR_COST; ld.armor = true;
      }
      if (!ld.util && ld.money >= UTIL_COST && (isSmart || Math.random() < 0.65)) {
        ld.money -= UTIL_COST; ld.util = true;
      }
    }

    _aiBuyAll() {
      [...this.ctx.friendlyRoster, ...this.ctx.enemyRoster].forEach((p) => {
        if (p.isMe && !this.autoBuy) return;
        this._autoBuyForPlayer(p, p.isMe);
      });
    }

    _awardRoundEconomy(myWon, bombPlanted) {
      const clampMoney = (m) => Math.min(16000, Math.max(0, m));
      if (myWon) { this.myLossStreak = 0; this.oppLossStreak = Math.min(4, this.oppLossStreak + 1); }
      else { this.oppLossStreak = 0; this.myLossStreak = Math.min(4, this.myLossStreak + 1); }

      const myBonus = myWon ? 3250 : 1400 + this.myLossStreak * 500 + (bombPlanted && this.mySide === "T" ? 800 : 0);
      const oppBonus = !myWon ? 3250 : 1400 + this.oppLossStreak * 500 + (bombPlanted && this.mySide === "CT" ? 800 : 0);

      this.agents.forEach((a) => {
        const ld = this.loadouts[a.id];
        if (!ld) return;
        ld.money = clampMoney(ld.money + (a.team === "my" ? myBonus : oppBonus));
        if (!a.alive) {
          ld.weapon = "pistol";
          ld.armor = false;
          ld.util = false;
        }
      });
    }

    /* ---------- Controls ---------- */

    getCurrentTactic() { return this.mySide === "T" ? this.selectedTTactic : this.selectedCTTactic; }
    setTeamTactic(key) {
      if (!this.isTeamCaptain) return;
      if (this.mySide === "T") this.selectedTTactic = key; else this.selectedCTTactic = key;
      if (this.phase === "pre_round") { this._setupPreviewAgents(); this.draw(); }
      this.cb.onUpdate?.();
    }
    setMyLane(lane) {
      this.myLane = lane;
      if (this.phase === "pre_round") { this._setupPreviewAgents(); this.draw(); }
      else if (this.phase === "live") this.rotateMyPlayer(lane);
      this.cb.onUpdate?.();
    }
    rotateMyPlayer(lane) {
      const me = this.agents.find((a) => a.isMe && a.alive);
      if (!me) return;
      const nodes = this.mapDef.nodes;
      if (lane === "A" || lane === "B") me.path = corridorRouteToPoint(me, lane === "A" ? nodes.aSite : nodes.bSite, lane, nodes);
      else me.path = [jitter(lane === "MID" ? nodes.mid : nodes.connB, 12)];
      me.pathIdx = 0;
      this.casterLine = `${me.handle} rotates toward ${lane}!`;
      this.cb.onFeedUpdate?.();
    }
    moveMyPlayerToPoint(x, y) {
      if (this.phase === "pre_round") {
        if (y < 165) this.setMyLane("A"); else if (y > 315) this.setMyLane("B"); else this.setMyLane("MID");
        return;
      }
      if (this.phase !== "live") return;
      const me = this.agents.find((a) => a.isMe && a.alive);
      if (!me) return;
      const probe = { x, y };
      pushOutOfBuildings(probe, this.mapDef.buildings, 12);
      me.path = [{ x: probe.x, y: probe.y }];
      me.pathIdx = 0;
      this.flashes.push({ x: probe.x, y: probe.y, r: 4, life: 0.35, maxLife: 0.35, color: "#C5D65C" });
      this.casterLine = `${me.handle} repositions on the radar.`;
      this.cb.onFeedUpdate?.();
    }
    setPersonalStyle(key) { this.personalStyle = key; this.cb.onUpdate?.(); }
    setSpeed(mult) { this.speed = mult; this.cb.onUpdate?.(); }
    toggleAutoPlay() {
      this.autoPlay = !this.autoPlay;
      if (this.autoPlay && this.phase === "pre_round") this.startNextRound();
      this.cb.onUpdate?.();
    }
    attachCanvas(canvasEl) {
      this.canvas = canvasEl;
      if (canvasEl) {
        canvasEl.onclick = (e) => {
          const rect = canvasEl.getBoundingClientRect();
          this.moveMyPlayerToPoint(((e.clientX - rect.left) / rect.width) * W, ((e.clientY - rect.top) / rect.height) * H);
        };
      }
      this.draw();
    }
    destroy() {
      if (this.rafId) cancelAnimationFrame(this.rafId);
      if (this.autoTimer) clearTimeout(this.autoTimer);
      this.rafId = null; this.autoTimer = null;
    }

    _rollRoundTeamIntent() {
      if (this.controlMode === "captain") { this.commsLine = ""; return; }
      if (this.controlMode === "joined_team") {
        const pool = this.mySide === "T" ? TEAM_T_TACTICS : TEAM_CT_TACTICS;
        const chosen = pool[Math.floor(Math.random() * pool.length)];
        this.iglCalledTactic = chosen.key;
        const igl = this.ctx.iglHandle || this.ctx.friendlyRoster[1]?.handle || "IGL";
        this.commsLine = `[IGL ${igl}]: "Calling ${chosen.label} — ${chosen.desc}. Buy up & play your lane!"`;
        return;
      }
      const lanes = ["A", "MID", "B", "LURK"];
      const drift = lanes[Math.floor(Math.random() * 3)];
      this.pugPlans = this.ctx.friendlyRoster.map((p) => {
        if (p.isMe || !p.isPug) return this.myLane;
        return Math.random() < 0.55 ? drift : lanes[Math.floor(Math.random() * lanes.length)];
      });
      const speaker = this.ctx.friendlyRoster.find((p) => p.isPug) || this.ctx.friendlyRoster[1];
      const pool = this.mySide === "T" ? PUG_CHATTER_T : PUG_CHATTER_CT;
      this.commsLine = speaker ? `[VOICE ${speaker.handle}]: "${pool[Math.floor(Math.random() * pool.length)]}"` : "";
    }

    _pickAdaptiveOppTactic() {
      const oppSide = this.mySide === "T" ? "CT" : "T";
      const pool = oppSide === "T" ? TEAM_T_TACTICS : TEAM_CT_TACTICS;
      if (oppSide === "CT" && this.lastHitSite === "A" && Math.random() < 0.35 + this.rankTier * 0.08) return "stack_a";
      if (oppSide === "CT" && this.lastHitSite === "B" && Math.random() < 0.35 + this.rankTier * 0.08) return "stack_b";
      return pool[Math.floor(Math.random() * pool.length)].key;
    }

    // Proper weapon-aware routing! AWPers post up on long sniper perches OR aggro-peek; SMG/Eco rushes close!
    _weaponAwareRoute(p, idx, side, baseRoute) {
      const ld = this.loadouts[p.id];
      const nodes = this.mapDef.nodes;
      if (ld && ld.weapon === "awp" && !p.isMe) {
        const perches = this.mapDef.awpPerches[side] || [];
        const perch = perches[idx % perches.length] || nodes.mid;
        // 72% hold long range sniper perch, 28% aggressive early peek & fallback!
        if (Math.random() < 0.72) {
          return { route: [jitter(perch, 8)], awpStyle: "hold" };
        }
        const peekPt = side === "T" ? nodes.mid : nodes.aApproach;
        return { route: [jitter(peekPt, 12), jitter(perch, 10)], awpStyle: "aggro_peek" };
      }
      if (ld && (ld.weapon === "smg" || ld.weapon === "pistol") && !p.isMe && side === "T") {
        // Eco / SMG rushes tight!
        return { route: Math.random() < 0.5 ? [jitter(nodes.aMain, 8), jitter(nodes.aApproach, 8), jitter(nodes.aSite, 14)] : [jitter(nodes.bMain, 8), jitter(nodes.bApproach, 8), jitter(nodes.bSite, 14)], awpStyle: null };
      }
      return { route: baseRoute, awpStyle: null };
    }

    _buildFriendlyRoute(p, idx) {
      const nodes = this.mapDef.nodes;
      const myT = this.mySide === "T";
      let base;
      if (this.controlMode === "captain") {
        const tac = this.getCurrentTactic();
        base = myT ? routeForTeamAttacker(tac, idx, nodes) : routeForTeamDefender(tac, idx, nodes);
      } else if (this.controlMode === "joined_team") {
        base = p.isMe
          ? routeForSinglePlayer(this.mySide, this.myLane, nodes)
          : myT ? routeForTeamAttacker(this.iglCalledTactic, idx, nodes) : routeForTeamDefender(this.iglCalledTactic, idx, nodes);
      } else {
        const lane = p.isMe ? this.myLane : !p.isPug ? this.myLane : (this.pugPlans[idx] || "MID");
        base = routeForSinglePlayer(this.mySide, lane, nodes);
      }
      return this._weaponAwareRoute(p, idx, this.mySide, base);
    }

    _makeAgent(p, idx, team, side, spawnNode, routeInfo) {
      const ld = this.loadouts[p.id] || { money: 800, weapon: "pistol", armor: false, util: false };
      const pos = jitter(spawnNode, 14);
      const first = routeInfo.route[0] || pos;
      const ag = {
        ...p,
        num: idx + 1,
        team,
        side,
        weapon: ld.weapon,
        armor: ld.armor,
        util: ld.util,
        awpStyle: routeInfo.awpStyle,
        x: pos.x,
        y: pos.y,
        angle: Math.atan2(first.y - pos.y, first.x - pos.x),
        hp: 100,
        alive: true,
        path: routeInfo.route,
        pathIdx: 0,
        cd: 0.35 + Math.random() * 0.35 * this.aiProfile.reactMult,
        muzzle: 0,
        blinded: 0,
        rotated: false,
        wigglePhase: Math.random() * Math.PI * 2,
      };
      pushOutOfBuildings(ag, this.mapDef.buildings, 10);
      return ag;
    }

    _setupPreviewAgents() {
      const nodes = this.mapDef.nodes;
      const myT = this.mySide === "T";
      const fSpawn = myT ? nodes.tSpawn : nodes.ctSpawn;
      const eSpawn = myT ? nodes.ctSpawn : nodes.tSpawn;
      this.agents = [
        ...this.ctx.friendlyRoster.map((p, idx) => this._makeAgent(p, idx, "my", this.mySide, fSpawn, this._buildFriendlyRoute(p, idx))),
        ...this.ctx.enemyRoster.map((p, idx) => this._makeAgent(p, idx, "opp", myT ? "CT" : "T", eSpawn, { route: [], awpStyle: null })),
      ];
      this.nades = []; this.smokes = []; this.flashes = []; this.molotovs = [];
      this.tracers = []; this.sparks = []; this.popups = []; this.deaths = [];
    }

    startNextRound() {
      if (this.phase === "match_end" || this.phase === "live") return;
      if (this.autoTimer) { clearTimeout(this.autoTimer); this.autoTimer = null; }

      const nodes = this.mapDef.nodes;
      const myT = this.mySide === "T";
      const oppTac = this._pickAdaptiveOppTactic();

      this.myTacBonus = 0;
      const activeTeamTac = this.controlMode === "captain" ? this.getCurrentTactic() : this.controlMode === "joined_team" ? this.iglCalledTactic : null;
      if (activeTeamTac) {
        const myDef = (myT ? TEAM_T_TACTICS : TEAM_CT_TACTICS).find((t) => t.key === activeTeamTac);
        if (myDef?.beats.includes(oppTac)) { this.myTacBonus = 5; this.casterLine = `Great read! ${myDef.label} counters enemy setup!`; }
        else if (myDef?.weakTo.includes(oppTac)) { this.myTacBonus = -4.5; this.casterLine = `Enemy anticipated ${myDef.label}!`; }
        else { this.casterLine = `Round ${this.round} live — ${this.ctx.myTeamName} runs ${myDef?.label || activeTeamTac}.`; }
      } else {
        const myW = WEAPONS[this.loadouts["me"].weapon].name;
        this.casterLine = `Round ${this.round} live — ${this.ctx.friendlyRoster[0].handle} (${myW}) works ${this.myLane}!`;
      }

      const fSpawn = myT ? nodes.tSpawn : nodes.ctSpawn;
      const eSpawn = myT ? nodes.ctSpawn : nodes.tSpawn;
      this.agents = [
        ...this.ctx.friendlyRoster.map((p, idx) => this._makeAgent(p, idx, "my", this.mySide, fSpawn, this._buildFriendlyRoute(p, idx))),
        ...this.ctx.enemyRoster.map((p, idx) => {
          const base = myT ? routeForTeamDefender(oppTac, idx, nodes) : routeForTeamAttacker(oppTac, idx, nodes);
          return this._makeAgent(p, idx, "opp", myT ? "CT" : "T", eSpawn, this._weaponAwareRoute(p, idx, myT ? "CT" : "T", base));
        }),
      ];

      const attackers = this.agents.filter((a) => a.side === "T");
      // AWPers don't carry bomb — give it to a rifler/support!
      const carrier = attackers.find((a) => !a.isMe && a.weapon !== "awp") || attackers.find((a) => !a.isMe) || attackers[0];
      this.bomb = { state: "carried", x: carrier.x, y: carrier.y, site: null, timer: 0, maxTimer: 9.5, plantProg: 0, defuseProg: 0, defuserId: null, carrierId: carrier.id };
      this.spottedSite = null;
      this.spottedClock = 0;

      this.nades = []; this.smokes = []; this.flashes = []; this.molotovs = [];
      this.tracers = []; this.sparks = []; this.popups = []; this.deaths = [];
      this.killfeed = [];

      // Utility throws only from players who actually bought Utility!
      const utilT = attackers.filter((a) => a.util);
      const utilCT = this.agents.filter((a) => a.side === "CT" && a.util);
      if (utilT[0]) {
        const smk = this.mySide === "T" && this.myLane === "B" ? this.mapDef.smokes.B : this.mapDef.smokes.A;
        this.nades.push({ sx: utilT[0].x, sy: utilT[0].y, tx: smk.x, ty: smk.y, t: -0.9, dur: 0.8, type: "smoke" });
      }
      if (utilT[1]) {
        this.nades.push({ sx: utilT[1].x, sy: utilT[1].y, tx: this.mapDef.smokes.MID.x, ty: this.mapDef.smokes.MID.y, t: -1.35, dur: 0.75, type: "flash" });
      }
      if (utilCT[0]) {
        const mSpot = Math.random() < 0.5 ? this.mapDef.nodes.aApproach : this.mapDef.nodes.bApproach;
        this.nades.push({ sx: utilCT[0].x, sy: utilCT[0].y, tx: mSpot.x, ty: mSpot.y, t: -1.5, dur: 0.85, type: "molly" });
      }

      this.roundClock = 0;
      this.roundBanner = "";
      this.phase = "live";
      this.lastTs = performance.now();
      this.cb.onUpdate?.();
      this.cb.onFeedUpdate?.();
      this._loop(this.lastTs);
    }

    _loop(ts) {
      if (this.phase !== "live") return;
      const rawDt = Math.min(0.05, (ts - this.lastTs) / 1000);
      this.lastTs = ts;
      this._step(rawDt * this.speed);
      this.draw();
      if (this.phase === "live") this.rafId = requestAnimationFrame((t) => this._loop(t));
    }

    _spawnSmoke(x, y) {
      const puffs = Array.from({ length: 6 }, (_, i) => ({
        ox: Math.cos((i / 6) * Math.PI * 2) * (10 + Math.random() * 8),
        oy: Math.sin((i / 6) * Math.PI * 2) * (10 + Math.random() * 8),
        r: 14 + Math.random() * 7,
        phase: Math.random() * Math.PI * 2,
      }));
      this.smokes.push({ x, y, scale: 0.15, puffs, life: 7.5 });
    }

    _triggerSiteRotation(siteKey, immediate = false) {
      if (this.spottedSite === siteKey && !immediate) return;
      this.spottedSite = siteKey;
      this.spottedClock = immediate ? 0 : this.aiProfile.rotateDelay;
    }

    _executePendingCTRotation() {
      if (!this.spottedSite) return;
      const nodes = this.mapDef.nodes;
      const targetPt = this.bomb.state === "planted" ? { x: this.bomb.x, y: this.bomb.y } : (this.spottedSite === "A" ? nodes.aSite : nodes.bSite);
      this.agents.forEach((a) => {
        if (!a.alive || a.side !== "CT" || a.isMe || a.rotated) return;
        const onOther = this.spottedSite === "A" ? a.y > 230 : a.y < 250;
        if (onOther || this.bomb.state === "planted") {
          a.rotated = true;
          a.path = corridorRouteToPoint(a, targetPt, this.spottedSite, nodes);
          a.pathIdx = 0;
        }
      });
    }

    _step(dt) {
      this.roundClock += dt;
      const bldgs = this.mapDef.buildings;
      const nodes = this.mapDef.nodes;

      if (this.spottedSite && this.spottedClock > 0) {
        this.spottedClock -= dt;
        if (this.spottedClock <= 0) this._executePendingCTRotation();
      } else if (this.spottedSite && this.spottedClock === 0) {
        this._executePendingCTRotation();
      }

      // Flying grenades
      this.nades.forEach((n) => {
        n.t += dt;
        if (n.t >= n.dur && !n.done) {
          n.done = true;
          if (n.type === "smoke") this._spawnSmoke(n.tx, n.ty);
          else if (n.type === "flash") {
            this.flashes.push({ x: n.tx, y: n.ty, r: 6, life: 0.5, maxLife: 0.5, color: "#F5F3EB" });
            this.agents.forEach((a) => { if (a.alive && Math.hypot(a.x - n.tx, a.y - n.ty) < 92) a.blinded = 1.2; });
          } else if (n.type === "molly") {
            this.molotovs.push({ x: n.tx, y: n.ty, r: 24, life: 5.2 });
          }
        }
      });
      this.nades = this.nades.filter((n) => !n.done);

      // FX updates
      this.smokes.forEach((s) => { s.scale = Math.min(1, s.scale + dt * 2.2); s.life -= dt; });
      this.smokes = this.smokes.filter((s) => s.life > 0);
      this.molotovs.forEach((m) => { m.life -= dt; });
      this.molotovs = this.molotovs.filter((m) => m.life > 0);
      this.flashes.forEach((f) => { f.r += dt * 90; f.life -= dt; });
      this.flashes = this.flashes.filter((f) => f.life > 0);
      this.tracers.forEach((t) => { t.life -= dt; });
      this.tracers = this.tracers.filter((t) => t.life > 0);
      this.sparks.forEach((sp) => { sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.life -= dt; });
      this.sparks = this.sparks.filter((sp) => sp.life > 0);
      this.popups.forEach((pp) => { pp.y -= dt * 24; pp.life -= dt; });
      this.popups = this.popups.filter((pp) => pp.life > 0);
      this.deaths.forEach((d) => { d.age += dt; });

      // Agent movement + proper AWPer distance spacing + CT bomb defuse routing!
      const baseSpeed = 96;
      const aliveTList = this.agents.filter((a) => a.side === "T" && a.alive);
      const aliveCTList = this.agents.filter((a) => a.side === "CT" && a.alive);

      this.agents.forEach((a) => {
        if (!a.alive) return;
        a.cd = Math.max(0, a.cd - dt);
        a.muzzle = Math.max(0, a.muzzle - dt);
        a.blinded = Math.max(0, a.blinded - dt);
        a.wigglePhase += dt * 2.4;

        // If actively defusing, hold still on the bomb!
        if (this.bomb.state === "planted" && this.bomb.defuserId === a.id) {
          a.angle = Math.atan2(this.bomb.y - a.y, this.bomb.x - a.x);
          return;
        }

        // GUARANTEED CT BOMB DEFUSE ROUTING: when bomb is planted, alive CTs sprint along corridors to the exact bomb!
        if (this.bomb.state === "planted" && a.side === "CT") {
          const dBomb = Math.hypot(this.bomb.x - a.x, this.bomb.y - a.y);
          if ((!a.isMe || aliveTList.length === 0) && dBomb > 22 && a.pathIdx >= a.path.length) {
            a.path = corridorRouteToPoint(a, { x: this.bomb.x, y: this.bomb.y }, this.bomb.site, nodes);
            a.pathIdx = 0;
          }
        }

        if (a.pathIdx < a.path.length) {
          const target = a.path[a.pathIdx];
          const dx = target.x - a.x, dy = target.y - a.y;
          const dist = Math.hypot(dx, dy);
          let spd = baseSpeed;
          if (a.weapon === "smg" || a.weapon === "pistol") spd *= 1.08;
          if (a.weapon === "awp") spd *= 0.90;
          if (a.isMe && this.personalStyle === "aggressive") spd *= 1.12;
          if (dist <= 7) {
            a.pathIdx += 1;
          } else {
            a.x += (dx / dist) * spd * dt;
            a.y += (dy / dist) * spd * dt;
            a.angle = lerpAngle(a.angle, Math.atan2(dy, dx), Math.min(1, dt * 9));
          }
          pushOutOfBuildings(a, bldgs, 10);
        } else {
          // Hold angle — AWPers point straight down the long lane!
          const holdAim = a.side === "T" ? Math.PI : 0;
          if (a.weapon === "awp") {
            a.angle = lerpAngle(a.angle, holdAim + Math.sin(a.wigglePhase * 0.5) * 0.25, Math.min(1, dt * 4));
          } else {
            a.angle += Math.sin(a.wigglePhase) * dt * 0.5;
          }
        }
      });

      // Bomb plant & RELIABLE AI DEFUSE LOGIC!
      if (this.bomb.state === "carried") {
        const carrier = this.agents.find((a) => a.id === this.bomb.carrierId && a.alive);
        if (carrier) {
          this.bomb.x = carrier.x;
          this.bomb.y = carrier.y;
          for (const [siteKey, box] of Object.entries(this.mapDef.sites)) {
            if (carrier.x >= box.x && carrier.x <= box.x + box.w && carrier.y >= box.y && carrier.y <= box.y + box.h) {
              this.bomb.plantProg += dt * 0.85;
              if (this.bomb.plantProg >= 1) {
                this.bomb.state = "planted";
                this.bomb.site = siteKey;
                this.lastHitSite = siteKey;
                this.bomb.timer = this.bomb.maxTimer;
                this.bomb.plantProg = 0;
                this._pushFeed(`C4 PLANTED ON ${siteKey} by ${carrier.handle}`, carrier.team);
                this.casterLine = `Bomb planted on ${siteKey}! CTs rotating immediately for the defuse!`;
                this._triggerSiteRotation(siteKey, true);
              }
              break;
            }
          }
        } else {
          const nextAtt = aliveTList.find((a) => a.weapon !== "awp") || aliveTList[0];
          if (nextAtt) this.bomb.carrierId = nextAtt.id;
        }
      } else if (this.bomb.state === "planted") {
        this.bomb.timer -= dt;

        // Check if any attacker has LOS on the bomb (if clear OR all Ts dead, a nearby CT sticks the defuse!)
        const tWatchingBomb = aliveTList.some((t) => Math.hypot(t.x - this.bomb.x, t.y - this.bomb.y) < 220 && hasLineOfSight(t.x, t.y, this.bomb.x, this.bomb.y, bldgs, this.smokes));

        // Ensure closest CT always sprints right onto the bomb when Ts are dead or not watching!
        if (!tWatchingBomb && aliveCTList.length > 0) {
          const closestCT = [...aliveCTList].sort((u, v) => Math.hypot(u.x - this.bomb.x, u.y - this.bomb.y) - Math.hypot(v.x - this.bomb.x, v.y - this.bomb.y))[0];
          const distToBomb = Math.hypot(closestCT.x - this.bomb.x, closestCT.y - this.bomb.y);
          if (distToBomb <= 38) {
            if (this.bomb.defuserId !== closestCT.id) {
              this.bomb.defuserId = closestCT.id;
              this.casterLine = `${closestCT.handle} sticks the defuse on ${this.bomb.site} site!`;
              this.cb.onFeedUpdate?.();
            }
            const defuseRate = closestCT.util ? 1 / 1.8 : 1 / 2.8; // Defuse kit with Util!
            this.bomb.defuseProg += dt * defuseRate;
            if (this.bomb.defuseProg >= 1) {
              this._pushFeed(`${closestCT.handle} DEFUSES THE C4!`, closestCT.team);
              this.casterLine = `DEFUSED! ${closestCT.handle} saves the round with ${Math.max(0.2, this.bomb.timer).toFixed(1)}s left!`;
              this._finishRound("CT", "BOMB DEFUSED", true);
              return;
            }
          } else {
            this.bomb.defuserId = null;
            if (closestCT.pathIdx >= closestCT.path.length) {
              closestCT.path = corridorRouteToPoint(closestCT, { x: this.bomb.x, y: this.bomb.y }, this.bomb.site, nodes);
              closestCT.pathIdx = 0;
            }
          }
        } else {
          this.bomb.defuserId = null;
        }

        if (this.bomb.timer <= 0) {
          this._pushFeed(`C4 DETONATED ON ${this.bomb.site}!`, this.mySide === "T" ? "my" : "opp");
          this.casterLine = `BOOM! ${this.bomb.site} site explodes — Attackers take the round!`;
          this._finishRound("T", "BOMB DETONATED", true);
          return;
        }
      }

      // WEAPON-RANGE & TRUE LINE-OF-SIGHT COMBAT (AWPs snipe at 365px, SMGs push inside 162px!)
      const myAlive = this.agents.filter((a) => a.team === "my" && a.alive);
      const oppAlive = this.agents.filter((a) => a.team === "opp" && a.alive);

      for (const a of myAlive) {
        if (!a.alive || a.cd > 0 || this.bomb.defuserId === a.id) continue;
        const wA = WEAPONS[a.weapon] || WEAPONS.pistol;
        let closest = null, minD = 9999;
        for (const e of oppAlive) {
          if (!e.alive) continue;
          const wE = WEAPONS[e.weapon] || WEAPONS.pistol;
          const d = Math.hypot(a.x - e.x, a.y - e.y);
          const rangeLimit = Math.max(wA.range, wE.range);
          if (d < rangeLimit && d < minD && hasLineOfSight(a.x, a.y, e.x, e.y, bldgs, this.smokes)) {
            minD = d;
            closest = e;
          }
        }
        if (closest) {
          const attacker = a.side === "T" ? a : closest;
          if (attacker.y < 145 && attacker.x < 460) this._triggerSiteRotation("A");
          else if (attacker.y > 335 && attacker.x < 460) this._triggerSiteRotation("B");

          a.angle = Math.atan2(closest.y - a.y, closest.x - a.x);
          closest.angle = Math.atan2(a.y - closest.y, a.x - closest.x);
          this._resolveSkirmish(a, closest, minD);

          const wE = WEAPONS[closest.weapon] || WEAPONS.pistol;
          const react = this.aiProfile.reactMult;
          a.cd = wA.fireCd * (a.isMe ? 0.95 : react) * (0.88 + Math.random() * 0.25);
          closest.cd = wE.fireCd * react * (0.88 + Math.random() * 0.25);

          // Proper AWPer post-shot reposition / kiting if enemy gets too close!
          [a, closest].forEach((sn) => {
            if (sn.alive && !sn.isMe && sn.weapon === "awp" && minD < 115) {
              const retreat = sn.side === "T" ? nodes.tSpawn : nodes.ctSpawn;
              sn.path = [jitter(retreat, 24)];
              sn.pathIdx = 0;
            }
          });
        }
      }

      // Convergence if round stalls without sightlines (non-AWP players push site)
      if (this.roundClock > 7.5) {
        const focusSite = this.bomb.state === "planted" ? this.bomb.site : (this.spottedSite || "A");
        const target = this.bomb.state === "planted" ? { x: this.bomb.x, y: this.bomb.y } : (focusSite === "A" ? nodes.aSite : nodes.bSite);
        this.agents.forEach((a) => {
          if (a.alive && a.pathIdx >= a.path.length && !a.isMe && this.bomb.defuserId !== a.id) {
            if (a.weapon === "awp" && this.bomb.state !== "planted" && this.roundClock < 12) return;
            a.path = corridorRouteToPoint(a, target, focusSite, nodes);
            a.pathIdx = 0;
          }
        });
      }

      const remT = this.agents.filter((a) => a.side === "T" && a.alive).length;
      const remCT = this.agents.filter((a) => a.side === "CT" && a.alive).length;
      if (remCT === 0) this._finishRound("T", "DEFENDERS ELIMINATED", this.bomb.state === "planted");
      else if (remT === 0 && this.bomb.state !== "planted") this._finishRound("CT", "ATTACKERS ELIMINATED", false);
      else if (this.roundClock > 22) this._finishRound(this.bomb.state === "planted" ? "T" : "CT", "TIME EXPIRED", this.bomb.state === "planted");
    }

    _resolveSkirmish(myAgent, oppAgent, dist) {
      const wMy = WEAPONS[myAgent.weapon] || WEAPONS.pistol;
      const wOpp = WEAPONS[oppAgent.weapon] || WEAPONS.pistol;
      myAgent.muzzle = 0.14;
      oppAgent.muzzle = 0.14;

      // Range suitability bonuses (AWP dominates long range, SMG dominates close range!)
      const rangeEdge = (w, d) => {
        if (w.key === "awp") return d > 150 ? 10 : d < 95 ? -11 : 2;
        if (w.key === "smg") return d < 120 ? 7 : d > 180 ? -9 : 0;
        if (w.key === "pistol") return d > 165 ? -6 : 0;
        return 0;
      };

      const perks = this.ctx.perks || [];
      const noise = () => (Math.random() * 2 - 1) * this.aiProfile.aimNoise;
      let myPwr = myAgent.aim * 0.55 + myAgent.sense * 0.35 + wMy.power + rangeEdge(wMy, dist) + this.myTacBonus + (myAgent.isMe ? 0 : noise()) - (myAgent.blinded > 0 ? 12 : 0);
      let oppPwr = oppAgent.aim * 0.55 + oppAgent.sense * 0.35 + wOpp.power + rangeEdge(wOpp, dist) + noise() - (oppAgent.blinded > 0 ? 12 : 0);

      if (myAgent.isMe) {
        if (perks.includes("Read the Rotate")) myPwr += 4;
        if (this.personalStyle === "aggressive") myPwr += 4;
        if (this.personalStyle === "lurk") {
          const left = this.agents.filter((x) => x.team === "my" && x.alive).length;
          if (left <= 2) myPwr += perks.includes("Clutch Comms") ? 13 : 9;
        }
      }

      const prob = Math.max(0.18, Math.min(0.82, 0.5 + (myPwr - oppPwr) * 0.015));
      const myHits = Math.random() < prob;
      const killer = myHits ? myAgent : oppAgent;
      const victim = myHits ? oppAgent : myAgent;
      const wK = WEAPONS[killer.weapon] || WEAPONS.pistol;

      this.tracers.push({
        x1: killer.x, y1: killer.y, x2: victim.x, y2: victim.y,
        color: wK.key === "awp" ? "#F2B644" : killer.isMe ? "#C5D65C" : killer.team === "my" ? "#5D94F8" : "#E05A55",
        thick: wK.key === "awp" ? 3.8 : 2.2,
        life: wK.key === "awp" ? 0.32 : 0.2,
        maxLife: wK.key === "awp" ? 0.32 : 0.2,
      });

      const hsBonus = killer.isMe && perks.includes("Crisp First Bullet") ? 0.05 : 0;
      const baseHs = killer.isMe ? 0.24 + killer.aim * 0.0025 : this.aiProfile.hsBase + (killer.aim - 45) * 0.002;
      const isHS = Math.random() < Math.max(0.08, Math.min(0.55, baseHs + hsBonus));
      const rangeArr = isHS ? wK.hsDmg : wK.dmg;
      let dmg = Math.floor(rangeArr[0] + Math.random() * (rangeArr[1] - rangeArr[0]));
      if (victim.armor && wK.key !== "awp") dmg = Math.round(dmg * 0.72);
      victim.hp -= dmg;
      this.stats[killer.id].dmg += Math.min(100, dmg);

      for (let i = 0; i < 4; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 35 + Math.random() * 55;
        this.sparks.push({ x: victim.x, y: victim.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, life: 0.24, color: wK.key === "awp" ? "#F2B644" : isHS ? "#C5D65C" : "#F2EFE7" });
      }
      this.popups.push({
        x: victim.x, y: victim.y - 12,
        text: wK.key === "awp" ? `AWP -${dmg}` : isHS ? `HS -${dmg}` : `-${dmg}`,
        color: wK.key === "awp" ? "#F2B644" : isHS ? "#C5D65C" : "#F2EFE7",
        life: 0.65,
      });

      if (victim.hp <= 0) {
        victim.alive = false;
        if (this.bomb.defuserId === victim.id) this.bomb.defuserId = null;
        this.deaths.push({ x: victim.x, y: victim.y, team: victim.team, age: 0 });
        this.stats[killer.id].kills += 1;
        this.stats[victim.id].deaths += 1;

        // Kill bounty to killer's economy!
        if (this.loadouts[killer.id]) {
          this.loadouts[killer.id].money = Math.min(16000, this.loadouts[killer.id].money + wK.killBonus);
        }

        // Rank-scaled Trade-Kill AI!
        if (Math.random() < this.aiProfile.tradeChance) {
          const trader = this.agents.find((x) => x.team === victim.team && x.alive && !x.isMe && x.weapon !== "awp" && Math.hypot(x.x - victim.x, x.y - victim.y) < 165);
          if (trader) { trader.path = [{ x: killer.x, y: killer.y }]; trader.pathIdx = 0; }
        }
        const assister = this.agents.find((x) => x.team === killer.team && x.id !== killer.id && x.alive && Math.hypot(x.x - victim.x, x.y - victim.y) < 175);
        if (assister && Math.random() < 0.45) this.stats[assister.id].assists += 1;

        this._pushFeed(`${killer.handle} [${wK.tag}${isHS ? " HS" : ""}] ${victim.handle}`, killer.team);
        if (killer.isMe) {
          this.casterLine = wK.key === "awp"
            ? `BOOM! ${killer.handle} picks off ${victim.handle} with the AWP!`
            : isHS ? `CLEAN HEADSHOT! ${killer.handle} deletes ${victim.handle}!` : `${killer.handle} eliminates ${victim.handle}!`;
          this.highlights.push(`R${this.round}: ${killer.handle} (${wK.tag}) eliminates ${victim.handle} on ${this.ctx.map.name}!`);
        }
      } else {
        this.cb.onFeedUpdate?.();
      }
    }

    _pushFeed(text, team) {
      this.killfeed.unshift({ text, team });
      this.killfeed = this.killfeed.slice(0, 7);
      this.cb.onFeedUpdate?.();
    }

    _finishRound(winningSide, reason, bombPlanted) {
      if (this.rafId) { cancelAnimationFrame(this.rafId); this.rafId = null; }
      const myWon = winningSide === this.mySide;
      if (myWon) this.myScore += 1; else this.oppScore += 1;
      this._awardRoundEconomy(myWon, bombPlanted);

      this.roundBanner = `${myWon ? "ROUND WON" : "ROUND LOST"} · ${reason}`;
      if (this.highlights.length < 6 && (this.round === 1 || this.round === 12 || this.myScore === 12 || this.oppScore === 12)) {
        this.highlights.push(`R${this.round} (${this.myScore}-${this.oppScore}): ${reason}.`);
      }

      const isOver =
        ((this.myScore >= 13 || this.oppScore >= 13) && Math.abs(this.myScore - this.oppScore) >= 2) ||
        this.myScore >= 16 || this.oppScore >= 16;

      if (isOver) {
        this.phase = "match_end";
        this.draw();
        this.cb.onMatchComplete?.(this.getFinalSummary());
        this.cb.onUpdate?.();
        return;
      }

      this.round += 1;
      if (this.round === 13) {
        this.mySide = this.mySide === "T" ? "CT" : "T";
        this.myLossStreak = 0; this.oppLossStreak = 0;
        // Halftime economy reset to Pistol Round ($800)!
        Object.values(this.loadouts).forEach((ld) => { ld.money = 800; ld.weapon = "pistol"; ld.armor = false; ld.util = false; });
        this.roundBanner += ` · HALFTIME PISTOL ROUND (${this.mySide}-SIDE)`;
      }
      this.phase = "pre_round";
      this._aiBuyAll();
      this._rollRoundTeamIntent();
      this._setupPreviewAgents();
      this.draw();
      this.cb.onUpdate?.();
      this.cb.onFeedUpdate?.();

      if (this.autoPlay) {
        this.autoTimer = setTimeout(() => { if (this.phase === "pre_round") this.startNextRound(); }, 750);
      }
    }

    simCurrentRound() {
      if (this.phase === "match_end") return;
      if (this.phase !== "live") {
        if (this.autoBuy) this._autoBuyForPlayer(this.ctx.friendlyRoster[0], true);
        this.startNextRound();
      }
      let guard = 0;
      while (this.phase === "live" && guard < 550) { this._step(0.12); guard += 1; }
      this.draw();
    }

    simToFinish() {
      let guard = 0;
      this.autoPlay = false;
      const prevAutoBuy = this.autoBuy;
      this.autoBuy = true;
      while (this.phase !== "match_end" && guard < 36) { this.simCurrentRound(); guard += 1; }
      this.autoBuy = prevAutoBuy;
    }

    getFinalSummary() {
      const me = this.stats["me"] || { kills: 0, deaths: 0, assists: 0, dmg: 0 };
      const totalRounds = Math.max(1, this.myScore + this.oppScore);
      const adr = Math.max(45, Math.min(135, Math.round(me.dmg / totalRounds + me.kills * 1.4)));
      const rating = Number(Math.max(0.55, Math.min(1.9, (me.kills / Math.max(1, me.deaths)) * 0.6 + (adr / 100) * 0.5)).toFixed(2));
      const hl = this.highlights.length ? this.highlights.slice(-4) : [`Final score ${this.myScore}-${this.oppScore} on ${this.ctx.map.name}.`];
      return { myScore: this.myScore, oppScore: this.oppScore, myKills: me.kills, myDeaths: me.deaths, myAssists: me.assists, myAdr: adr, myRating: rating, highlights: hl };
    }

    /* ---------- Renderers ---------- */

    _drawBuilding(c, b) {
      c.fillStyle = "rgba(6, 7, 10, 0.58)";
      c.fillRect(b.x + 6, b.y + 6, b.w, b.h);
      if (b.style === "warehouse") {
        c.fillStyle = "#2A303C";
        c.fillRect(b.x, b.y, b.w, b.h);
        c.strokeStyle = "rgba(255, 255, 255, 0.07)";
        c.lineWidth = 2;
        for (let rx = b.x + 8; rx < b.x + b.w - 4; rx += 9) { c.beginPath(); c.moveTo(rx, b.y + 3); c.lineTo(rx, b.y + b.h - 3); c.stroke(); }
        if (b.w >= 90) {
          c.fillStyle = "rgba(130, 170, 215, 0.22)";
          c.fillRect(b.x + 18, b.y + 14, 28, 12);
          c.fillRect(b.x + b.w - 46, b.y + 14, 28, 12);
          c.strokeStyle = "#4F5A6E"; c.lineWidth = 1;
          c.strokeRect(b.x + 18, b.y + 14, 28, 12);
          c.strokeRect(b.x + b.w - 46, b.y + 14, 28, 12);
        }
      } else if (b.style === "courtyard") {
        c.fillStyle = "#332E2D"; c.fillRect(b.x, b.y, b.w, b.h);
        c.fillStyle = "#413B38"; c.fillRect(b.x + 7, b.y + 7, b.w - 14, b.h - 14);
        c.strokeStyle = "rgba(233, 230, 221, 0.18)"; c.lineWidth = 2;
        c.beginPath(); c.moveTo(b.x + 10, b.y + b.h / 2); c.lineTo(b.x + b.w - 10, b.y + b.h / 2); c.stroke();
      } else {
        c.fillStyle = "#262B35"; c.fillRect(b.x, b.y, b.w, b.h);
        c.fillStyle = "#1B1F27"; c.fillRect(b.x + 6, b.y + 6, b.w - 12, b.h - 12);
        c.strokeStyle = "#3C4454"; c.lineWidth = 1; c.strokeRect(b.x + 6, b.y + 6, b.w - 12, b.h - 12);
        if (b.w >= 90) {
          c.fillStyle = "#38404F";
          c.fillRect(b.x + 14, b.y + 14, 18, 14);
          c.fillRect(b.x + 38, b.y + 14, 14, 14);
          c.strokeStyle = "#12141A"; c.strokeRect(b.x + 14, b.y + 14, 18, 14);
          c.fillStyle = "#2F3542"; c.fillRect(b.x + b.w - 34, b.y + b.h - 24, 20, 12);
        }
      }
      c.strokeStyle = "#525B6E"; c.lineWidth = 2; c.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
      if (b.label && b.w >= 95) {
        c.fillStyle = "rgba(233, 230, 221, 0.24)";
        c.font = "700 9px 'JetBrains Mono', monospace"; c.textAlign = "center"; c.textBaseline = "middle";
        c.fillText(b.label, b.x + b.w / 2, b.y + b.h - 11);
      }
    }

    _drawProp(c, pr) {
      if (pr.type === "crate") {
        c.fillStyle = "rgba(0,0,0,0.4)"; c.fillRect(pr.x + 3, pr.y + 3, pr.w, pr.h);
        c.fillStyle = "#7D684A"; c.fillRect(pr.x, pr.y, pr.w, pr.h);
        c.strokeStyle = "#3D3223"; c.lineWidth = 1.5; c.strokeRect(pr.x, pr.y, pr.w, pr.h);
        c.beginPath(); c.moveTo(pr.x, pr.y); c.lineTo(pr.x + pr.w, pr.y + pr.h); c.moveTo(pr.x + pr.w, pr.y); c.lineTo(pr.x, pr.y + pr.h); c.stroke();
      } else if (pr.type === "van") {
        c.fillStyle = "rgba(0,0,0,0.45)"; c.fillRect(pr.x + 3, pr.y + 3, pr.w, pr.h);
        c.fillStyle = "#4E5D70"; c.fillRect(pr.x, pr.y, pr.w, pr.h);
        c.fillStyle = "#26313E"; c.fillRect(pr.x + pr.w - 9, pr.y + 3, 6, pr.h - 6);
        c.strokeStyle = "#161920"; c.lineWidth = 1.5; c.strokeRect(pr.x, pr.y, pr.w, pr.h);
      } else {
        c.fillStyle = "#626875"; c.fillRect(pr.x, pr.y, pr.w, pr.h);
        c.strokeStyle = "#1D2028"; c.lineWidth = 1.2; c.strokeRect(pr.x, pr.y, pr.w, pr.h);
      }
    }

    draw() {
      if (!this.canvas) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (this.canvas.width !== W * dpr || this.canvas.height !== H * dpr) { this.canvas.width = W * dpr; this.canvas.height = H * dpr; }
      const c = this.canvas.getContext("2d");
      c.save();
      c.scale(dpr, dpr);

      c.fillStyle = "#242832"; c.fillRect(0, 0, W, H);
      c.strokeStyle = "rgba(233, 230, 221, 0.035)"; c.lineWidth = 1;
      for (let x = 20; x < W - 20; x += 40) { c.beginPath(); c.moveTo(x, 20); c.lineTo(x, H - 20); c.stroke(); }
      for (let y = 20; y < H - 20; y += 40) { c.beginPath(); c.moveTo(20, y); c.lineTo(W - 20, y); c.stroke(); }

      (this.mapDef.floors || []).forEach((fl) => {
        c.fillStyle = fl.type === "indoor" ? "rgba(15, 17, 23, 0.42)" : "rgba(233, 230, 221, 0.045)";
        c.fillRect(fl.x, fl.y, fl.w, fl.h);
        if (fl.type === "indoor") { c.strokeStyle = "rgba(233, 230, 221, 0.09)"; c.setLineDash([4, 4]); c.strokeRect(fl.x, fl.y, fl.w, fl.h); c.setLineDash([]); }
      });

      c.fillStyle = "#12141A";
      c.fillRect(0, 0, W, 20); c.fillRect(0, H - 20, W, 20); c.fillRect(0, 0, 20, H); c.fillRect(W - 20, 0, 20, H);
      c.strokeStyle = "#4A5263"; c.lineWidth = 2; c.strokeRect(20, 20, W - 40, H - 40);

      Object.entries(this.mapDef.sites).forEach(([key, box]) => {
        const isA = key === "A", accent = isA ? "#C5D65C" : "#5D94F8";
        c.fillStyle = isA ? "rgba(197, 214, 92, 0.09)" : "rgba(93, 148, 248, 0.10)";
        c.fillRect(box.x, box.y, box.w, box.h);
        c.save(); c.beginPath(); c.rect(box.x, box.y, box.w, box.h); c.clip();
        c.strokeStyle = isA ? "rgba(197, 214, 92, 0.13)" : "rgba(93, 148, 248, 0.14)"; c.lineWidth = 2;
        for (let sx = box.x - box.h; sx < box.x + box.w + box.h; sx += 14) { c.beginPath(); c.moveTo(sx, box.y); c.lineTo(sx + box.h, box.y + box.h); c.stroke(); }
        c.restore();
        const bLen = 14; c.strokeStyle = accent; c.lineWidth = 2.5;
        c.beginPath();
        c.moveTo(box.x, box.y + bLen); c.lineTo(box.x, box.y); c.lineTo(box.x + bLen, box.y);
        c.moveTo(box.x + box.w - bLen, box.y); c.lineTo(box.x + box.w, box.y); c.lineTo(box.x + box.w, box.y + bLen);
        c.moveTo(box.x, box.y + box.h - bLen); c.lineTo(box.x, box.y + box.h); c.lineTo(box.x + bLen, box.y + box.h);
        c.moveTo(box.x + box.w - bLen, box.y + box.h); c.lineTo(box.x + box.w, box.y + box.h); c.lineTo(box.x + box.w, box.y + box.h - bLen);
        c.stroke();
        c.fillStyle = isA ? "rgba(197, 214, 92, 0.3)" : "rgba(93, 148, 248, 0.34)";
        c.font = "800 38px 'Anton', Impact, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
        c.fillText(key, box.cx, box.cy);
      });

      (this.mapDef.props || []).forEach((pr) => this._drawProp(c, pr));
      c.fillStyle = "rgba(180, 188, 204, 0.45)";
      c.font = "700 10px 'JetBrains Mono', monospace"; c.textAlign = "center"; c.textBaseline = "middle";
      this.mapDef.callouts.forEach((co) => c.fillText(co.text, co.x, co.y));
      this.mapDef.buildings.forEach((b) => this._drawBuilding(c, b));

      if (this.phase === "pre_round") {
        this.agents.filter((a) => a.team === "my").forEach((a) => {
          if (!a.path.length) return;
          c.save();
          c.setLineDash(a.isMe ? [6, 4] : [3, 6]);
          c.strokeStyle = a.isMe ? "rgba(197, 214, 92, 0.92)" : a.weapon === "awp" ? "rgba(242, 182, 68, 0.5)" : "rgba(93, 148, 248, 0.34)";
          c.lineWidth = a.isMe ? 2.8 : 1.5;
          c.beginPath(); c.moveTo(a.x, a.y); a.path.forEach((pt) => c.lineTo(pt.x, pt.y)); c.stroke();
          if (a.isMe) { const end = a.path[a.path.length - 1]; c.setLineDash([]); c.beginPath(); c.arc(end.x, end.y, 7, 0, Math.PI * 2); c.stroke(); }
          c.restore();
        });
      }

      this.molotovs.forEach((m) => {
        const fl = 0.85 + Math.sin(this.roundClock * 18 + m.x) * 0.15;
        const g = c.createRadialGradient(m.x, m.y, 4, m.x, m.y, m.r * fl);
        g.addColorStop(0, "rgba(255, 165, 50, 0.55)"); g.addColorStop(0.6, "rgba(218, 72, 46, 0.36)"); g.addColorStop(1, "rgba(218, 72, 46, 0)");
        c.fillStyle = g; c.beginPath(); c.arc(m.x, m.y, m.r * fl, 0, Math.PI * 2); c.fill();
      });

      this.deaths.forEach((d) => {
        if (d.age < 0.6) {
          c.strokeStyle = d.team === "my" ? `rgba(197, 214, 92, ${1 - d.age / 0.6})` : `rgba(224, 90, 85, ${1 - d.age / 0.6})`;
          c.lineWidth = 2; c.beginPath(); c.arc(d.x, d.y, 8 + d.age * 36, 0, Math.PI * 2); c.stroke();
        }
        c.strokeStyle = d.team === "my" ? "rgba(197, 214, 92, 0.55)" : "rgba(224, 90, 85, 0.6)";
        c.lineWidth = 2;
        c.beginPath(); c.moveTo(d.x - 5, d.y - 5); c.lineTo(d.x + 5, d.y + 5); c.moveTo(d.x + 5, d.y - 5); c.lineTo(d.x - 5, d.y + 5); c.stroke();
      });

      this.nades.forEach((n) => {
        if (n.t < 0) return;
        const p = Math.min(1, n.t / n.dur), arc = Math.sin(p * Math.PI) * 24;
        const x = n.sx + (n.tx - n.sx) * p, y = n.sy + (n.ty - n.sy) * p - arc;
        c.save(); c.setLineDash([3, 3]); c.strokeStyle = n.type === "molly" ? "rgba(235, 115, 52, 0.55)" : "rgba(233, 230, 221, 0.4)"; c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(n.sx, n.sy); c.lineTo(x, y); c.stroke(); c.restore();
        c.fillStyle = n.type === "molly" ? "#EB7334" : n.type === "flash" ? "#FFFFFF" : "#C5D65C";
        c.beginPath(); c.arc(x, y, 4, 0, Math.PI * 2); c.fill();
      });

      // FOV Vision Cones (AWPers get extended narrow amber-tinted sniper sightlines!)
      this.agents.forEach((a) => {
        if (!a.alive) return;
        const isAwp = a.weapon === "awp";
        const coneLen = isAwp ? 115 : a.isMe ? 62 : 46;
        const spread = isAwp ? 0.16 : 0.42;
        const grad = c.createRadialGradient(a.x, a.y, 4, a.x, a.y, coneLen);
        if (isAwp) { grad.addColorStop(0, "rgba(242, 182, 68, 0.36)"); grad.addColorStop(1, "rgba(242, 182, 68, 0)"); }
        else if (a.isMe) { grad.addColorStop(0, "rgba(197, 214, 92, 0.34)"); grad.addColorStop(1, "rgba(197, 214, 92, 0)"); }
        else if (a.team === "my") { grad.addColorStop(0, "rgba(93, 148, 248, 0.22)"); grad.addColorStop(1, "rgba(93, 148, 248, 0)"); }
        else { grad.addColorStop(0, "rgba(224, 90, 85, 0.22)"); grad.addColorStop(1, "rgba(224, 90, 85, 0)"); }
        c.fillStyle = grad;
        c.beginPath(); c.moveTo(a.x, a.y); c.arc(a.x, a.y, coneLen, a.angle - spread, a.angle + spread); c.closePath(); c.fill();
      });

      this.tracers.forEach((t) => {
        c.strokeStyle = t.color; c.globalAlpha = Math.max(0, t.life / t.maxLife); c.lineWidth = t.thick || 2.4;
        c.beginPath(); c.moveTo(t.x1, t.y1); c.lineTo(t.x2, t.y2); c.stroke(); c.globalAlpha = 1;
      });
      this.sparks.forEach((sp) => {
        c.fillStyle = sp.color; c.globalAlpha = Math.max(0, sp.life * 4); c.fillRect(sp.x - 1.5, sp.y - 1.5, 3, 3); c.globalAlpha = 1;
      });

      if (this.bomb.state === "planted") {
        const pulse = (this.roundClock * 34) % 34;
        c.strokeStyle = `rgba(224, 90, 85, ${1 - pulse / 34})`; c.lineWidth = 2.5;
        c.beginPath(); c.arc(this.bomb.x, this.bomb.y, 8 + pulse, 0, Math.PI * 2); c.stroke();
        c.fillStyle = "#E05A55"; c.fillRect(this.bomb.x - 6, this.bomb.y - 6, 12, 12);
        c.fillStyle = "#F2EFE7"; c.font = "800 10px 'JetBrains Mono', monospace"; c.textAlign = "center";
        c.fillText(this.bomb.defuserId ? `DEFUSING ${Math.round(this.bomb.defuseProg * 100)}%` : `C4 ${Math.max(0, this.bomb.timer).toFixed(1)}s`, this.bomb.x, this.bomb.y - 16);
        if (this.bomb.defuseProg > 0) {
          c.strokeStyle = "#5D94F8"; c.lineWidth = 4;
          c.beginPath(); c.arc(this.bomb.x, this.bomb.y, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * this.bomb.defuseProg); c.stroke();
        }
      }

      this.agents.forEach((a) => {
        if (!a.alive) return;
        const r = a.isMe ? 11 : 9;
        if (a.isMe) {
          const halo = 14.5 + Math.sin(this.roundClock * 5) * 2.5;
          c.strokeStyle = "rgba(197, 214, 92, 0.55)"; c.lineWidth = 2; c.beginPath(); c.arc(a.x, a.y, halo, 0, Math.PI * 2); c.stroke();
        }
        if (a.muzzle > 0) {
          const mx = a.x + Math.cos(a.angle) * (r + 7), my = a.y + Math.sin(a.angle) * (r + 7);
          c.fillStyle = "#FFF1B8"; c.beginPath(); c.arc(mx, my, 4.5, 0, Math.PI * 2); c.fill();
        }
        c.beginPath(); c.arc(a.x, a.y, r, 0, Math.PI * 2);
        c.fillStyle = a.isMe ? "#C5D65C" : a.team === "my" ? "#3B6BD6" : "#CC4B49";
        c.fill(); c.lineWidth = 2; c.strokeStyle = "#0F1115"; c.stroke();

        const hpRatio = Math.max(0, Math.min(1, a.hp / 100));
        c.strokeStyle = a.weapon === "awp" ? "#F2B644" : a.isMe ? "#F2EFE7" : hpRatio > 0.45 ? "#E9E6DD" : "#E05A55";
        c.lineWidth = 2; c.beginPath(); c.arc(a.x, a.y, r + 2.4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * hpRatio); c.stroke();

        if (this.bomb.state === "carried" && this.bomb.carrierId === a.id) {
          if (this.bomb.plantProg > 0) {
            c.strokeStyle = "#E5A53A"; c.lineWidth = 3;
            c.beginPath(); c.arc(a.x, a.y, r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * this.bomb.plantProg); c.stroke();
          }
          c.fillStyle = "#E5A53A"; c.fillRect(a.x + r - 2, a.y - r - 2, 6, 6);
        }
        c.fillStyle = a.isMe ? "#15161A" : "#F2EFE7";
        c.font = "800 9.5px 'JetBrains Mono', monospace"; c.textAlign = "center"; c.textBaseline = "middle";
        c.fillText(String(a.num), a.x, a.y + 0.5);

        const tag = a.weapon === "awp" ? `${a.handle.slice(0, 6)}*` : a.handle.slice(0, 8);
        const tw = Math.max(28, tag.length * 6 + 8);
        c.fillStyle = a.isMe ? "#15161A" : "rgba(15, 17, 22, 0.78)";
        c.fillRect(a.x - tw / 2, a.y - r - 15, tw, 11);
        c.fillStyle = a.isMe ? "#C5D65C" : a.team === "my" ? "#B8D0FA" : "#F5B7B5";
        c.font = "800 8.5px 'JetBrains Mono', monospace";
        c.fillText(tag, a.x, a.y - r - 9.5);
      });

      this.smokes.forEach((s) => {
        const fade = Math.min(1, s.life / 1.5);
        c.save(); c.globalAlpha = 0.58 * fade;
        s.puffs.forEach((pf) => {
          const drift = Math.sin(this.roundClock * 1.4 + pf.phase) * 2;
          c.fillStyle = "#B8C0CE"; c.beginPath(); c.arc(s.x + pf.ox * s.scale + drift, s.y + pf.oy * s.scale, pf.r * s.scale, 0, Math.PI * 2); c.fill();
        });
        c.restore();
      });

      this.flashes.forEach((f) => {
        c.strokeStyle = f.color || "#FFFFFF"; c.globalAlpha = Math.max(0, f.life / (f.maxLife || 0.5));
        c.lineWidth = 2.5; c.beginPath(); c.arc(f.x, f.y, f.r, 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1;
      });
      this.popups.forEach((pp) => {
        c.globalAlpha = Math.max(0, Math.min(1, pp.life * 2)); c.fillStyle = pp.color;
        c.font = "800 10px 'JetBrains Mono', monospace"; c.textAlign = "center"; c.fillText(pp.text, pp.x, pp.y); c.globalAlpha = 1;
      });

      c.fillStyle = "rgba(15, 17, 21, 0.85)"; c.fillRect(24, 24, 286, 22);
      c.fillStyle = "#C5D65C"; c.fillRect(24, 24, 4, 22);
      c.fillStyle = "#E9E6DD"; c.font = "800 10px 'JetBrains Mono', monospace"; c.textAlign = "left"; c.textBaseline = "middle";
      c.fillText(`${this.ctx.map.name.toUpperCase()} · R${this.round} · ${(this.ctx.rankLabel || "LOCAL").toUpperCase()}`, 34, 35);

      c.restore();
    }
  }

  global.TacticalMatch = {
    WEAPONS,
    ARMOR_COST,
    UTIL_COST,
    T_TACTICS: TEAM_T_TACTICS,
    CT_TACTICS: TEAM_CT_TACTICS,
    SOLO_LANES,
    PERSONAL_STYLES,
    LiveTacticalMatch,
  };
})(window);
