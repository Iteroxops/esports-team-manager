/* StrikeZone — Pro Caster Radar with Real Architectural Buildings, Line-of-Sight AI, and Real Player Names */
(function (global) {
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
    { key: "lurk", label: "CLUTCH / PASSIVE", desc: "Hold angles, high survival & 1vX clutch odds" },
  ];

  const PUG_CHATTER_T = [
    "going A main, flash me in",
    "dry peeking mid window lol",
    "let's just hit B fast",
    "lurking palace don't bait me",
    "playing for picks, don't rush",
    "smoking mid, trade me",
  ];
  const PUG_CHATTER_CT = [
    "i got A solo, watch mid",
    "pushing B apps early",
    "awping mid window",
    "playing retake on A",
    "anchoring B site, call rotates",
    "holding connector crossfire",
  ];

  const W = 800;
  const H = 480;

  // Authentic top-down maps with actual roofed buildings, interiors, courtyards, crates & vehicles
  const MAPS = {
    mirage: {
      // Shaded indoor/plaza floor regions (purely visual)
      floors: [
        { x: 420, y: 22, w: 220, h: 86, type: "indoor" },   // Palace corridor
        { x: 420, y: 370, w: 220, h: 88, type: "indoor" },  // B Apartments
        { x: 20, y: 176, w: 120, h: 128, type: "plaza" },   // CT Spawn plaza
        { x: 660, y: 170, w: 120, h: 140, type: "plaza" },  // T Spawn plaza
        { x: 148, y: 128, w: 54, h: 224, type: "indoor" },  // Connector / Short hall
      ],
      // Actual solid architectural buildings (block line-of-sight & movement!)
      buildings: [
        { x: 208, y: 128, w: 124, h: 56, style: "concrete", label: "STAIRS BLDG" },
        { x: 208, y: 296, w: 124, h: 56, style: "warehouse", label: "MARKET" },
        { x: 428, y: 112, w: 142, h: 66, style: "courtyard", label: "PALACE ROOF" },
        { x: 428, y: 302, w: 142, h: 66, style: "concrete", label: "APTS BLOCK" },
        { x: 636, y: 180, w: 46, h: 118, style: "warehouse", label: "" },
        { x: 102, y: 208, w: 42, h: 64, style: "concrete", label: "" },
      ],
      // Waist-high cover props (crates, van, barriers — visual + soft cover)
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
      smokes: {
        A: { x: 248, y: 82 },
        MID: { x: 340, y: 240 },
        B: { x: 248, y: 398 },
      },
    },
  };

  /* ---------- Geometry Helpers (True Line-of-Sight & Building Collision) ---------- */

  function ccw(ax, ay, bx, by, cx, cy) {
    return (cy - ay) * (bx - ax) > (by - ay) * (cx - ax);
  }

  function segIntersect(x1, y1, x2, y2, x3, y3, x4, y4) {
    return ccw(x1, y1, x3, y3, x4, y4) !== ccw(x2, y2, x3, y3, x4, y4) &&
           ccw(x1, y1, x2, y2, x3, y3) !== ccw(x1, y1, x2, y2, x4, y4);
  }

  function segmentIntersectsRect(x1, y1, x2, y2, r) {
    // Quick AABB reject
    if (Math.max(x1, x2) < r.x || Math.min(x1, x2) > r.x + r.w || Math.max(y1, y2) < r.y || Math.min(y1, y2) > r.y + r.h) {
      return false;
    }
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
    let t = ((cx - x1) * dx + (cy - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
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
      const dx = agent.x - cx;
      const dy = agent.y - cy;
      const d = Math.hypot(dx, dy);
      if (d < radius) {
        if (d > 0.001) {
          agent.x += (dx / d) * (radius - d + 0.5);
          agent.y += (dy / d) * (radius - d + 0.5);
        } else {
          // Inside building: push to nearest edge
          const dl = agent.x - b.x;
          const dr = b.x + b.w - agent.x;
          const dt = agent.y - b.y;
          const db = b.y + b.h - agent.y;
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
    let diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    return a + diff * t;
  }

  // Safe corridor waypoint routes (never cut through solid buildings!)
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

  function corridorRouteToSite(agent, siteKey, nodes) {
    const target = siteKey === "A" ? nodes.aSite : nodes.bSite;
    const midConn = siteKey === "A" ? nodes.connA : nodes.connB;
    if (agent.x < 240) return [jitter(midConn, 8), jitter(target, 16)];
    if (agent.x > 460) return [jitter(siteKey === "A" ? nodes.aApproach : nodes.bApproach, 10), jitter(target, 16)];
    return [jitter(midConn, 10), jitter(target, 16)];
  }

  class LiveTacticalMatch {
    constructor(context, callbacks) {
      this.ctx = context;
      this.cb = callbacks || {};
      this.mapDef = MAPS[context.map.layout] || MAPS.mirage;

      // "solo" | "joined_team" | "captain"
      this.controlMode = context.controlMode || (context.isSoloPug ? "solo" : "captain");
      this.isTeamCaptain = this.controlMode === "captain";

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

      this.pugPlans = [];
      this.commsLine = "";
      this.lastHitSite = null; // Adaptive AI memory!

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
      this.casterLine = "Broadcast live — waiting for round start.";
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
      this.bomb = { state: "carried", x: 0, y: 0, site: null, timer: 0, maxTimer: 7.5, plantProg: 0, defuseProg: 0, carrierId: null };
      this.roundClock = 0;
      this.rafId = null;
      this.lastTs = 0;
      this.canvas = null;
      this.autoTimer = null;

      this._rollRoundTeamIntent();
      this._setupPreviewAgents();
    }

    getCurrentTactic() {
      return this.mySide === "T" ? this.selectedTTactic : this.selectedCTTactic;
    }

    setTeamTactic(key) {
      if (!this.isTeamCaptain) return;
      if (this.mySide === "T") this.selectedTTactic = key;
      else this.selectedCTTactic = key;
      if (this.phase === "pre_round") {
        this._setupPreviewAgents();
        this.draw();
      }
      this.cb.onUpdate?.();
    }

    setMyLane(lane) {
      this.myLane = lane;
      if (this.phase === "pre_round") {
        this._setupPreviewAgents();
        this.draw();
      } else if (this.phase === "live") {
        this.rotateMyPlayer(lane);
      }
      this.cb.onUpdate?.();
    }

    rotateMyPlayer(lane) {
      const me = this.agents.find((a) => a.isMe && a.alive);
      if (!me) return;
      const nodes = this.mapDef.nodes;
      if (lane === "A" || lane === "B") {
        me.path = corridorRouteToSite(me, lane, nodes);
      } else {
        const pt = lane === "MID" ? nodes.mid : nodes.connB;
        me.path = [jitter(pt, 12)];
      }
      me.pathIdx = 0;
      this.casterLine = `${me.handle} rotates toward ${lane}!`;
      this.cb.onFeedUpdate?.();
    }

    moveMyPlayerToPoint(x, y) {
      if (this.phase === "pre_round") {
        if (y < 165) this.setMyLane("A");
        else if (y > 315) this.setMyLane("B");
        else this.setMyLane("MID");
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
      this.casterLine = `${me.handle} manually repositions on the map.`;
      this.cb.onFeedUpdate?.();
    }

    setPersonalStyle(key) {
      this.personalStyle = key;
      this.cb.onUpdate?.();
    }

    setSpeed(mult) {
      this.speed = mult;
      this.cb.onUpdate?.();
    }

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
          const x = ((e.clientX - rect.left) / rect.width) * W;
          const y = ((e.clientY - rect.top) / rect.height) * H;
          this.moveMyPlayerToPoint(x, y);
        };
      }
      this.draw();
    }

    destroy() {
      if (this.rafId) cancelAnimationFrame(this.rafId);
      if (this.autoTimer) clearTimeout(this.autoTimer);
      this.rafId = null;
      this.autoTimer = null;
    }

    _rollRoundTeamIntent() {
      if (this.controlMode === "captain") {
        this.commsLine = "";
        return;
      }
      if (this.controlMode === "joined_team") {
        const pool = this.mySide === "T" ? TEAM_T_TACTICS : TEAM_CT_TACTICS;
        const chosen = pool[Math.floor(Math.random() * pool.length)];
        this.iglCalledTactic = chosen.key;
        const igl = this.ctx.iglHandle || this.ctx.friendlyRoster[1]?.handle || "IGL";
        this.commsLine = `[IGL ${igl}]: "Calling ${chosen.label} — ${chosen.desc}. Play your lane!"`;
        return;
      }
      // SOLO PUG: teammates decide independently!
      const lanes = ["A", "MID", "B", "LURK"];
      const drift = lanes[Math.floor(Math.random() * 3)];
      this.pugPlans = this.ctx.friendlyRoster.map((p) => {
        if (p.isMe) return this.myLane;
        if (!p.isPug) return this.myLane;
        return Math.random() < 0.55 ? drift : lanes[Math.floor(Math.random() * lanes.length)];
      });
      const speaker = this.ctx.friendlyRoster.find((p) => p.isPug) || this.ctx.friendlyRoster[1];
      const pool = this.mySide === "T" ? PUG_CHATTER_T : PUG_CHATTER_CT;
      this.commsLine = speaker ? `[VOICE ${speaker.handle}]: "${pool[Math.floor(Math.random() * pool.length)]}"` : "";
    }

    _pickAdaptiveOppTactic() {
      const oppSide = this.mySide === "T" ? "CT" : "T";
      const pool = oppSide === "T" ? TEAM_T_TACTICS : TEAM_CT_TACTICS;
      // Smarter enemy AI adapts if you repeatedly hit A or B!
      if (oppSide === "CT" && this.lastHitSite === "A" && Math.random() < 0.42) return "stack_a";
      if (oppSide === "CT" && this.lastHitSite === "B" && Math.random() < 0.42) return "stack_b";
      return pool[Math.floor(Math.random() * pool.length)].key;
    }

    _buildFriendlyRoute(p, idx) {
      const nodes = this.mapDef.nodes;
      const myT = this.mySide === "T";
      if (this.controlMode === "captain") {
        const tac = this.getCurrentTactic();
        return myT ? routeForTeamAttacker(tac, idx, nodes) : routeForTeamDefender(tac, idx, nodes);
      }
      if (this.controlMode === "joined_team") {
        if (p.isMe) return routeForSinglePlayer(this.mySide, this.myLane, nodes);
        return myT ? routeForTeamAttacker(this.iglCalledTactic, idx, nodes) : routeForTeamDefender(this.iglCalledTactic, idx, nodes);
      }
      const lane = p.isMe ? this.myLane : !p.isPug ? this.myLane : (this.pugPlans[idx] || "MID");
      return routeForSinglePlayer(this.mySide, lane, nodes);
    }

    _setupPreviewAgents() {
      const nodes = this.mapDef.nodes;
      const myT = this.mySide === "T";
      const fSpawn = myT ? nodes.tSpawn : nodes.ctSpawn;
      const eSpawn = myT ? nodes.ctSpawn : nodes.tSpawn;
      this.agents = [];
      this.ctx.friendlyRoster.forEach((p, idx) => {
        const pos = jitter(fSpawn, 14);
        const route = this._buildFriendlyRoute(p, idx);
        const first = route[0] || pos;
        const ag = {
          ...p,
          num: idx + 1,
          team: "my",
          side: this.mySide,
          x: pos.x,
          y: pos.y,
          angle: Math.atan2(first.y - pos.y, first.x - pos.x),
          hp: 100,
          alive: true,
          path: route,
          pathIdx: 0,
          cd: 0,
          muzzle: 0,
          blinded: 0,
          rotated: false,
          wigglePhase: Math.random() * Math.PI * 2,
        };
        pushOutOfBuildings(ag, this.mapDef.buildings, 10);
        this.agents.push(ag);
      });
      this.ctx.enemyRoster.forEach((p, idx) => {
        const pos = jitter(eSpawn, 14);
        const ag = {
          ...p,
          num: idx + 1,
          team: "opp",
          side: myT ? "CT" : "T",
          x: pos.x,
          y: pos.y,
          angle: myT ? 0 : Math.PI,
          hp: 100,
          alive: true,
          path: [],
          pathIdx: 0,
          cd: 0,
          muzzle: 0,
          blinded: 0,
          rotated: false,
          wigglePhase: Math.random() * Math.PI * 2,
        };
        pushOutOfBuildings(ag, this.mapDef.buildings, 10);
        this.agents.push(ag);
      });
      this.nades = [];
      this.smokes = [];
      this.flashes = [];
      this.molotovs = [];
      this.tracers = [];
      this.sparks = [];
      this.popups = [];
      this.deaths = [];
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
        if (myDef?.beats.includes(oppTac)) {
          this.myTacBonus = 5.5;
          this.casterLine = `Smart read! ${myDef.label} counters the enemy setup!`;
        } else if (myDef?.weakTo.includes(oppTac)) {
          this.myTacBonus = -4.5;
          this.casterLine = `Enemy anticipated ${myDef.label} — tough angles ahead!`;
        } else {
          this.casterLine = `Round ${this.round} live — ${this.ctx.myTeamName} runs ${myDef?.label || activeTeamTac}.`;
        }
      } else {
        this.casterLine = `Round ${this.round} live — ${this.ctx.friendlyRoster[0].handle} works ${this.myLane} while PUG teammates spread out.`;
      }

      const fSpawn = myT ? nodes.tSpawn : nodes.ctSpawn;
      const eSpawn = myT ? nodes.ctSpawn : nodes.tSpawn;
      this.agents = [];

      this.ctx.friendlyRoster.forEach((p, idx) => {
        const pos = jitter(fSpawn, 14);
        const route = this._buildFriendlyRoute(p, idx);
        const first = route[0] || pos;
        const ag = {
          ...p,
          num: idx + 1,
          team: "my",
          side: this.mySide,
          x: pos.x,
          y: pos.y,
          angle: Math.atan2(first.y - pos.y, first.x - pos.x),
          hp: 100,
          alive: true,
          path: route,
          pathIdx: 0,
          cd: 0.4 + Math.random() * 0.35,
          muzzle: 0,
          blinded: 0,
          rotated: false,
          wigglePhase: Math.random() * Math.PI * 2,
        };
        pushOutOfBuildings(ag, this.mapDef.buildings, 10);
        this.agents.push(ag);
      });

      this.ctx.enemyRoster.forEach((p, idx) => {
        const pos = jitter(eSpawn, 14);
        const route = myT ? routeForTeamDefender(oppTac, idx, nodes) : routeForTeamAttacker(oppTac, idx, nodes);
        const first = route[0] || pos;
        const ag = {
          ...p,
          num: idx + 1,
          team: "opp",
          side: myT ? "CT" : "T",
          x: pos.x,
          y: pos.y,
          angle: Math.atan2(first.y - pos.y, first.x - pos.x),
          hp: 100,
          alive: true,
          path: route,
          pathIdx: 0,
          cd: 0.4 + Math.random() * 0.35,
          muzzle: 0,
          blinded: 0,
          rotated: false,
          wigglePhase: Math.random() * Math.PI * 2,
        };
        pushOutOfBuildings(ag, this.mapDef.buildings, 10);
        this.agents.push(ag);
      });

      const attackers = this.agents.filter((a) => a.side === "T");
      const carrier = attackers.find((a) => !a.isMe) || attackers[0];
      this.bomb = { state: "carried", x: carrier.x, y: carrier.y, site: null, timer: 0, maxTimer: 7.5, plantProg: 0, defuseProg: 0, carrierId: carrier.id };
      this.spottedSite = null;

      this.nades = [];
      this.smokes = [];
      this.flashes = [];
      this.molotovs = [];
      this.tracers = [];
      this.sparks = [];
      this.popups = [];
      this.deaths = [];
      this.killfeed = [];

      // Smarter utility timing: smokes land on chokes before contact
      const tSupport = attackers.find((a) => a.role === "Support") || attackers[0];
      const tEntry = attackers.find((a) => a.role === "Entry") || attackers[1] || attackers[0];
      const ctAnchor = this.agents.find((a) => a.side === "CT");
      if (tSupport) {
        const smk = this.mySide === "T" && this.myLane === "B" ? this.mapDef.smokes.B : this.mapDef.smokes.A;
        this.nades.push({ sx: tSupport.x, sy: tSupport.y, tx: smk.x, ty: smk.y, t: -0.9, dur: 0.8, type: "smoke" });
      }
      if (tEntry) {
        this.nades.push({ sx: tEntry.x, sy: tEntry.y, tx: this.mapDef.smokes.MID.x, ty: this.mapDef.smokes.MID.y, t: -1.4, dur: 0.75, type: "flash" });
      }
      if (ctAnchor) {
        const mSpot = Math.random() < 0.5 ? this.mapDef.nodes.aApproach : this.mapDef.nodes.bApproach;
        this.nades.push({ sx: ctAnchor.x, sy: ctAnchor.y, tx: mSpot.x, ty: mSpot.y, t: -1.5, dur: 0.85, type: "molly" });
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
      if (this.phase === "live") {
        this.rafId = requestAnimationFrame((t) => this._loop(t));
      }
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

    _triggerSiteRotation(siteKey) {
      if (this.spottedSite === siteKey) return;
      this.spottedSite = siteKey;
      const nodes = this.mapDef.nodes;
      // Smarter CT AI: off-site defenders rotate via corridors!
      this.agents.forEach((a) => {
        if (!a.alive || a.side !== "CT" || a.isMe || a.rotated) return;
        const onOtherSide = siteKey === "A" ? a.y > 230 : a.y < 250;
        if (onOtherSide && Math.random() < 0.78) {
          a.rotated = true;
          a.path = corridorRouteToSite(a, siteKey, nodes);
          a.pathIdx = 0;
        }
      });
    }

    _step(dt) {
      this.roundClock += dt;
      const bldgs = this.mapDef.buildings;
      const nodes = this.mapDef.nodes;

      // Flying grenades
      this.nades.forEach((n) => {
        n.t += dt;
        if (n.t >= n.dur && !n.done) {
          n.done = true;
          if (n.type === "smoke") this._spawnSmoke(n.tx, n.ty);
          else if (n.type === "flash") {
            this.flashes.push({ x: n.tx, y: n.ty, r: 6, life: 0.5, maxLife: 0.5, color: "#F5F3EB" });
            this.agents.forEach((a) => {
              if (a.alive && Math.hypot(a.x - n.tx, a.y - n.ty) < 92) a.blinded = 1.2;
            });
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

      // Agent movement + building collision
      const baseSpeed = 94;
      this.agents.forEach((a) => {
        if (!a.alive) return;
        a.cd = Math.max(0, a.cd - dt);
        a.muzzle = Math.max(0, a.muzzle - dt);
        a.blinded = Math.max(0, a.blinded - dt);
        a.wigglePhase += dt * 2.4;

        // Post-plant retake rotation for CT
        if (this.bomb.state === "planted" && a.side === "CT" && !a.isMe && a.pathIdx >= a.path.length) {
          const dBomb = Math.hypot(this.bomb.x - a.x, this.bomb.y - a.y);
          if (dBomb > 26) {
            a.path = corridorRouteToSite(a, this.bomb.site, nodes);
            a.path.push({ x: this.bomb.x, y: this.bomb.y });
            a.pathIdx = 0;
          }
        }

        if (a.pathIdx < a.path.length) {
          const target = a.path[a.pathIdx];
          const dx = target.x - a.x, dy = target.y - a.y;
          const dist = Math.hypot(dx, dy);
          const spd = a.isMe && this.personalStyle === "aggressive" ? baseSpeed * 1.16 : a.isMe && this.personalStyle === "lurk" ? baseSpeed * 0.86 : baseSpeed;
          if (dist <= 7) {
            a.pathIdx += 1;
          } else {
            a.x += (dx / dist) * spd * dt;
            a.y += (dy / dist) * spd * dt;
            a.angle = lerpAngle(a.angle, Math.atan2(dy, dx), Math.min(1, dt * 9));
          }
          pushOutOfBuildings(a, bldgs, 10);
        } else {
          // Hold angle & scan
          a.angle += Math.sin(a.wigglePhase) * dt * 0.5;
        }
      });

      // Bomb plant & defuse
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
                this.casterLine = `Bomb is down on ${siteKey} site! Defenders rotating through Connector!`;
                this._triggerSiteRotation(siteKey);
              }
              break;
            }
          }
        } else {
          const nextAtt = this.agents.find((a) => a.side === "T" && a.alive);
          if (nextAtt) this.bomb.carrierId = nextAtt.id;
        }
      } else if (this.bomb.state === "planted") {
        this.bomb.timer -= dt;
        const aliveT = this.agents.filter((a) => a.side === "T" && a.alive);
        const aliveCT = this.agents.filter((a) => a.side === "CT" && a.alive);
        if (aliveT.length === 0 && aliveCT.length > 0) {
          const defuser = aliveCT.find((c) => Math.hypot(c.x - this.bomb.x, c.y - this.bomb.y) < 38);
          if (defuser) {
            this.bomb.defuseProg += dt * 0.72;
            if (this.bomb.defuseProg >= 1) {
              this._pushFeed(`${defuser.handle} DEFUSES THE C4!`, defuser.team);
              this.casterLine = `CLUTCH DEFUSE by ${defuser.handle} with ${Math.max(0.2, this.bomb.timer).toFixed(1)}s left!`;
              this._finishRound("CT", "BOMB DEFUSED");
              return;
            }
          }
        }
        if (this.bomb.timer <= 0) {
          this._pushFeed(`C4 DETONATED ON ${this.bomb.site}!`, this.mySide === "T" ? "my" : "opp");
          this.casterLine = `BOOM! ${this.bomb.site} site detonates — Attackers take the round!`;
          this._finishRound("T", "BOMB DETONATED");
          return;
        }
      }

      // TRUE LINE-OF-SIGHT COMBAT (No shooting through buildings or thick smoke!)
      const myAlive = this.agents.filter((a) => a.team === "my" && a.alive);
      const oppAlive = this.agents.filter((a) => a.team === "opp" && a.alive);
      const maxSight = 240;

      for (const a of myAlive) {
        if (!a.alive || a.cd > 0) continue;
        let closest = null, minD = maxSight;
        for (const e of oppAlive) {
          if (!e.alive) continue;
          const d = Math.hypot(a.x - e.x, a.y - e.y);
          if (d < minD && hasLineOfSight(a.x, a.y, e.x, e.y, bldgs, this.smokes)) {
            minD = d;
            closest = e;
          }
        }
        if (closest) {
          // Spot callout triggers smart CT rotation!
          const attacker = a.side === "T" ? a : closest;
          if (attacker.y < 145 && attacker.x < 420) this._triggerSiteRotation("A");
          else if (attacker.y > 335 && attacker.x < 420) this._triggerSiteRotation("B");

          a.angle = Math.atan2(closest.y - a.y, closest.x - a.x);
          closest.angle = Math.atan2(a.y - closest.y, a.x - closest.x);
          this._resolveSkirmish(a, closest);
          a.cd = 0.48 + Math.random() * 0.32;
          closest.cd = 0.48 + Math.random() * 0.32;
        }
      }

      // Smarter convergence if round stalls without LOS (walk along corridors to site!)
      if (this.roundClock > 7.5) {
        const focusSite = this.bomb.state === "planted" ? this.bomb.site : (this.spottedSite || "A");
        this.agents.forEach((a) => {
          if (a.alive && a.pathIdx >= a.path.length && !a.isMe) {
            a.path = corridorRouteToSite(a, focusSite, nodes);
            a.pathIdx = 0;
          }
        });
      }

      const remT = this.agents.filter((a) => a.side === "T" && a.alive).length;
      const remCT = this.agents.filter((a) => a.side === "CT" && a.alive).length;
      if (remCT === 0) this._finishRound("T", "DEFENDERS ELIMINATED");
      else if (remT === 0 && this.bomb.state !== "planted") this._finishRound("CT", "ATTACKERS ELIMINATED");
      else if (this.roundClock > 19) this._finishRound(this.bomb.state === "planted" ? "T" : "CT", "TIME EXPIRED");
    }

    _resolveSkirmish(myAgent, oppAgent) {
      myAgent.muzzle = 0.14;
      oppAgent.muzzle = 0.14;
      this.tracers.push({
        x1: myAgent.x, y1: myAgent.y, x2: oppAgent.x, y2: oppAgent.y,
        color: myAgent.isMe ? "#C5D65C" : "#5D94F8",
        life: 0.2, maxLife: 0.2,
      });

      const perks = this.ctx.perks || [];
      let myPwr = myAgent.aim * 0.6 + myAgent.sense * 0.4 + this.myTacBonus + (this.ctx.chemistry - 55) * 0.08 - (myAgent.blinded > 0 ? 12 : 0);
      let oppPwr = oppAgent.aim * 0.6 + oppAgent.sense * 0.4 - (oppAgent.blinded > 0 ? 12 : 0);

      if (myAgent.isMe) {
        if (perks.includes("Read the Rotate")) myPwr += 4;
        if (this.personalStyle === "aggressive") myPwr += 4;
        if (this.personalStyle === "lurk") {
          const left = this.agents.filter((x) => x.team === "my" && x.alive).length;
          if (left <= 2) myPwr += perks.includes("Clutch Comms") ? 13 : 9;
        }
      }

      const prob = Math.max(0.22, Math.min(0.78, 0.5 + (myPwr - oppPwr) * 0.015));
      const myHits = Math.random() < prob;
      const killer = myHits ? myAgent : oppAgent;
      const victim = myHits ? oppAgent : myAgent;

      const hsBonus = killer.isMe && perks.includes("Crisp First Bullet") ? 0.05 : 0;
      const isHS = Math.random() < (0.28 + killer.aim * 0.003 + hsBonus);
      const dmg = isHS ? Math.floor(62 + Math.random() * 44) : Math.floor(34 + Math.random() * 38);
      victim.hp -= dmg;
      this.stats[killer.id].dmg += Math.min(100, dmg);

      for (let i = 0; i < 4; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 35 + Math.random() * 55;
        this.sparks.push({ x: victim.x, y: victim.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, life: 0.24, color: isHS ? "#C5D65C" : "#F2EFE7" });
      }
      this.popups.push({
        x: victim.x, y: victim.y - 12,
        text: isHS ? `HS -${dmg}` : `-${dmg}`,
        color: isHS ? "#C5D65C" : "#F2EFE7",
        life: 0.65,
      });

      if (victim.hp <= 0) {
        victim.alive = false;
        this.deaths.push({ x: victim.x, y: victim.y, team: victim.team, age: 0 });
        this.stats[killer.id].kills += 1;
        this.stats[victim.id].deaths += 1;

        // Smarter Trade-Kill AI: nearby alive ally of victim turns & pushes to trade!
        const trader = this.agents.find((x) => x.team === victim.team && x.alive && !x.isMe && Math.hypot(x.x - victim.x, x.y - victim.y) < 165);
        if (trader) {
          trader.path = [{ x: killer.x, y: killer.y }];
          trader.pathIdx = 0;
        }
        const assister = this.agents.find((x) => x.team === killer.team && x.id !== killer.id && x.alive && Math.hypot(x.x - victim.x, x.y - victim.y) < 175);
        if (assister && Math.random() < 0.45) this.stats[assister.id].assists += 1;

        this._pushFeed(`${killer.handle} ${isHS ? "[HS]" : "»"} ${victim.handle}`, killer.team);
        if (killer.isMe) {
          this.casterLine = isHS
            ? `CLEAN HEADSHOT! ${killer.handle} deletes ${victim.handle}!`
            : `${killer.handle} wins the duel against ${victim.handle}!`;
          this.highlights.push(`R${this.round}: ${killer.handle} ${isHS ? "headshots" : "eliminates"} ${victim.handle} on ${this.ctx.map.name}!`);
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

    _finishRound(winningSide, reason) {
      if (this.rafId) { cancelAnimationFrame(this.rafId); this.rafId = null; }
      const myWon = winningSide === this.mySide;
      if (myWon) this.myScore += 1;
      else this.oppScore += 1;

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
        this.roundBanner += ` · HALFTIME → ${this.mySide}-SIDE`;
      }
      this.phase = "pre_round";
      this._rollRoundTeamIntent();
      this._setupPreviewAgents();
      this.draw();
      this.cb.onUpdate?.();
      this.cb.onFeedUpdate?.();

      if (this.autoPlay) {
        this.autoTimer = setTimeout(() => {
          if (this.phase === "pre_round") this.startNextRound();
        }, 750);
      }
    }

    simCurrentRound() {
      if (this.phase === "match_end") return;
      if (this.phase !== "live") this.startNextRound();
      let guard = 0;
      while (this.phase === "live" && guard < 500) {
        this._step(0.12);
        guard += 1;
      }
      this.draw();
    }

    simToFinish() {
      let guard = 0;
      this.autoPlay = false;
      while (this.phase !== "match_end" && guard < 36) {
        this.simCurrentRound();
        guard += 1;
      }
    }

    getFinalSummary() {
      const me = this.stats["me"] || { kills: 0, deaths: 0, assists: 0, dmg: 0 };
      const totalRounds = Math.max(1, this.myScore + this.oppScore);
      const adr = Math.max(45, Math.min(135, Math.round(me.dmg / totalRounds + me.kills * 1.4)));
      const rating = Number(Math.max(0.55, Math.min(1.9, (me.kills / Math.max(1, me.deaths)) * 0.6 + (adr / 100) * 0.5)).toFixed(2));
      const hl = this.highlights.length ? this.highlights.slice(-4) : [`Final score ${this.myScore}-${this.oppScore} on ${this.ctx.map.name}.`];
      return {
        myScore: this.myScore,
        oppScore: this.oppScore,
        myKills: me.kills,
        myDeaths: me.deaths,
        myAssists: me.assists,
        myAdr: adr,
        myRating: rating,
        highlights: hl,
      };
    }

    /* ---------- Architectural Building & Prop Renderers ---------- */

    _drawBuilding(c, b) {
      // Deep ground shadow
      c.fillStyle = "rgba(6, 7, 10, 0.58)";
      c.fillRect(b.x + 6, b.y + 6, b.w, b.h);

      if (b.style === "warehouse") {
        // Corrugated steel warehouse roof
        c.fillStyle = "#2A303C";
        c.fillRect(b.x, b.y, b.w, b.h);
        c.strokeStyle = "rgba(255, 255, 255, 0.07)";
        c.lineWidth = 2;
        for (let rx = b.x + 8; rx < b.x + b.w - 4; rx += 9) {
          c.beginPath(); c.moveTo(rx, b.y + 3); c.lineTo(rx, b.y + b.h - 3); c.stroke();
        }
        // Rooftop skylights
        if (b.w >= 90) {
          c.fillStyle = "rgba(130, 170, 215, 0.22)";
          c.fillRect(b.x + 18, b.y + 14, 28, 12);
          c.fillRect(b.x + b.w - 46, b.y + 14, 28, 12);
          c.strokeStyle = "#4F5A6E";
          c.lineWidth = 1;
          c.strokeRect(b.x + 18, b.y + 14, 28, 12);
          c.strokeRect(b.x + b.w - 46, b.y + 14, 28, 12);
        }
      } else if (b.style === "courtyard") {
        // Stepped pitched roof building
        c.fillStyle = "#332E2D";
        c.fillRect(b.x, b.y, b.w, b.h);
        c.fillStyle = "#413B38";
        c.fillRect(b.x + 7, b.y + 7, b.w - 14, b.h - 14);
        // Center roof ridge line
        c.strokeStyle = "rgba(233, 230, 221, 0.18)";
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(b.x + 10, b.y + b.h / 2);
        c.lineTo(b.x + b.w - 10, b.y + b.h / 2);
        c.stroke();
      } else {
        // Concrete Shibuya roof with parapet ledge, AC units & stairwell hatch
        c.fillStyle = "#262B35";
        c.fillRect(b.x, b.y, b.w, b.h);
        // Inner sunken roof deck
        c.fillStyle = "#1B1F27";
        c.fillRect(b.x + 6, b.y + 6, b.w - 12, b.h - 12);
        c.strokeStyle = "#3C4454";
        c.lineWidth = 1;
        c.strokeRect(b.x + 6, b.y + 6, b.w - 12, b.h - 12);
        // AC vents / rooftop mechanicals
        if (b.w >= 90) {
          c.fillStyle = "#38404F";
          c.fillRect(b.x + 14, b.y + 14, 18, 14);
          c.fillRect(b.x + 38, b.y + 14, 14, 14);
          c.strokeStyle = "#12141A";
          c.strokeRect(b.x + 14, b.y + 14, 18, 14);
          c.fillStyle = "#2F3542";
          c.fillRect(b.x + b.w - 34, b.y + b.h - 24, 20, 12);
        }
      }

      // Outer crisp architectural wall border
      c.strokeStyle = "#525B6E";
      c.lineWidth = 2;
      c.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);

      // Subtle architectural roof stamp
      if (b.label && b.w >= 95) {
        c.fillStyle = "rgba(233, 230, 221, 0.24)";
        c.font = "700 9px 'JetBrains Mono', monospace";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(b.label, b.x + b.w / 2, b.y + b.h - 11);
      }
    }

    _drawProp(c, pr) {
      if (pr.type === "crate") {
        c.fillStyle = "rgba(0,0,0,0.4)";
        c.fillRect(pr.x + 3, pr.y + 3, pr.w, pr.h);
        c.fillStyle = "#7D684A";
        c.fillRect(pr.x, pr.y, pr.w, pr.h);
        c.strokeStyle = "#3D3223";
        c.lineWidth = 1.5;
        c.strokeRect(pr.x, pr.y, pr.w, pr.h);
        c.beginPath();
        c.moveTo(pr.x, pr.y); c.lineTo(pr.x + pr.w, pr.y + pr.h);
        c.moveTo(pr.x + pr.w, pr.y); c.lineTo(pr.x, pr.y + pr.h);
        c.stroke();
      } else if (pr.type === "van") {
        c.fillStyle = "rgba(0,0,0,0.45)";
        c.fillRect(pr.x + 3, pr.y + 3, pr.w, pr.h);
        c.fillStyle = "#4E5D70";
        c.fillRect(pr.x, pr.y, pr.w, pr.h);
        c.fillStyle = "#26313E";
        c.fillRect(pr.x + pr.w - 9, pr.y + 3, 6, pr.h - 6); // windshield
        c.strokeStyle = "#161920";
        c.lineWidth = 1.5;
        c.strokeRect(pr.x, pr.y, pr.w, pr.h);
      } else {
        // Concrete barrier
        c.fillStyle = "#626875";
        c.fillRect(pr.x, pr.y, pr.w, pr.h);
        c.strokeStyle = "#1D2028";
        c.lineWidth = 1.2;
        c.strokeRect(pr.x, pr.y, pr.w, pr.h);
      }
    }

    draw() {
      if (!this.canvas) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (this.canvas.width !== W * dpr || this.canvas.height !== H * dpr) {
        this.canvas.width = W * dpr;
        this.canvas.height = H * dpr;
      }
      const c = this.canvas.getContext("2d");
      c.save();
      c.scale(dpr, dpr);

      // 1. Outdoor Asphalt Street Floor
      c.fillStyle = "#242832";
      c.fillRect(0, 0, W, H);

      // Subtle architectural blueprint grid
      c.strokeStyle = "rgba(233, 230, 221, 0.035)";
      c.lineWidth = 1;
      for (let x = 20; x < W - 20; x += 40) {
        c.beginPath(); c.moveTo(x, 20); c.lineTo(x, H - 20); c.stroke();
      }
      for (let y = 20; y < H - 20; y += 40) {
        c.beginPath(); c.moveTo(20, y); c.lineTo(W - 20, y); c.stroke();
      }

      // 2. Interior Corridors & Paved Plazas
      (this.mapDef.floors || []).forEach((fl) => {
        c.fillStyle = fl.type === "indoor" ? "rgba(15, 17, 23, 0.42)" : "rgba(233, 230, 221, 0.045)";
        c.fillRect(fl.x, fl.y, fl.w, fl.h);
        if (fl.type === "indoor") {
          c.strokeStyle = "rgba(233, 230, 221, 0.09)";
          c.setLineDash([4, 4]);
          c.strokeRect(fl.x, fl.y, fl.w, fl.h);
          c.setLineDash([]);
        }
      });

      // Outer compound perimeter wall
      c.fillStyle = "#12141A";
      c.fillRect(0, 0, W, 20);
      c.fillRect(0, H - 20, W, 20);
      c.fillRect(0, 0, 20, H);
      c.fillRect(W - 20, 0, 20, H);
      c.strokeStyle = "#4A5263";
      c.lineWidth = 2;
      c.strokeRect(20, 20, W - 40, H - 40);

      // 3. Bomb Sites A & B
      Object.entries(this.mapDef.sites).forEach(([key, box]) => {
        const isA = key === "A";
        const accent = isA ? "#C5D65C" : "#5D94F8";
        c.fillStyle = isA ? "rgba(197, 214, 92, 0.09)" : "rgba(93, 148, 248, 0.10)";
        c.fillRect(box.x, box.y, box.w, box.h);

        c.save();
        c.beginPath(); c.rect(box.x, box.y, box.w, box.h); c.clip();
        c.strokeStyle = isA ? "rgba(197, 214, 92, 0.13)" : "rgba(93, 148, 248, 0.14)";
        c.lineWidth = 2;
        for (let sx = box.x - box.h; sx < box.x + box.w + box.h; sx += 14) {
          c.beginPath(); c.moveTo(sx, box.y); c.lineTo(sx + box.h, box.y + box.h); c.stroke();
        }
        c.restore();

        const bLen = 14;
        c.strokeStyle = accent;
        c.lineWidth = 2.5;
        c.beginPath();
        c.moveTo(box.x, box.y + bLen); c.lineTo(box.x, box.y); c.lineTo(box.x + bLen, box.y);
        c.moveTo(box.x + box.w - bLen, box.y); c.lineTo(box.x + box.w, box.y); c.lineTo(box.x + box.w, box.y + bLen);
        c.moveTo(box.x, box.y + box.h - bLen); c.lineTo(box.x, box.y + box.h); c.lineTo(box.x + bLen, box.y + box.h);
        c.moveTo(box.x + box.w - bLen, box.y + box.h); c.lineTo(box.x + box.w, box.y + box.h); c.lineTo(box.x + box.w, box.y + box.h - bLen);
        c.stroke();

        c.fillStyle = isA ? "rgba(197, 214, 92, 0.3)" : "rgba(93, 148, 248, 0.34)";
        c.font = "800 38px 'Anton', Impact, sans-serif";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(key, box.cx, box.cy);
      });

      // 4. Tactical Props (Crates, Van, Barriers)
      (this.mapDef.props || []).forEach((pr) => this._drawProp(c, pr));

      // 5. Map Callouts
      c.fillStyle = "rgba(180, 188, 204, 0.45)";
      c.font = "700 10px 'JetBrains Mono', monospace";
      c.textAlign = "center";
      c.textBaseline = "middle";
      this.mapDef.callouts.forEach((co) => c.fillText(co.text, co.x, co.y));

      // 6. Actual Roofed Buildings!
      this.mapDef.buildings.forEach((b) => this._drawBuilding(c, b));

      // 7. Pre-Round Route Previews
      if (this.phase === "pre_round") {
        this.agents.filter((a) => a.team === "my").forEach((a) => {
          if (!a.path.length) return;
          c.save();
          c.setLineDash(a.isMe ? [6, 4] : [3, 6]);
          c.strokeStyle = a.isMe ? "rgba(197, 214, 92, 0.92)" : "rgba(93, 148, 248, 0.34)";
          c.lineWidth = a.isMe ? 2.8 : 1.5;
          c.beginPath();
          c.moveTo(a.x, a.y);
          a.path.forEach((pt) => c.lineTo(pt.x, pt.y));
          c.stroke();
          if (a.isMe) {
            const end = a.path[a.path.length - 1];
            c.setLineDash([]);
            c.beginPath(); c.arc(end.x, end.y, 7, 0, Math.PI * 2); c.stroke();
          }
          c.restore();
        });
      }

      // 8. Molotov Fire Pools
      this.molotovs.forEach((m) => {
        const flicker = 0.85 + Math.sin(this.roundClock * 18 + m.x) * 0.15;
        const grad = c.createRadialGradient(m.x, m.y, 4, m.x, m.y, m.r * flicker);
        grad.addColorStop(0, "rgba(255, 165, 50, 0.55)");
        grad.addColorStop(0.6, "rgba(218, 72, 46, 0.36)");
        grad.addColorStop(1, "rgba(218, 72, 46, 0)");
        c.fillStyle = grad;
        c.beginPath(); c.arc(m.x, m.y, m.r * flicker, 0, Math.PI * 2); c.fill();
      });

      // 9. Death Markers
      this.deaths.forEach((d) => {
        if (d.age < 0.6) {
          c.strokeStyle = d.team === "my" ? `rgba(197, 214, 92, ${1 - d.age / 0.6})` : `rgba(224, 90, 85, ${1 - d.age / 0.6})`;
          c.lineWidth = 2;
          c.beginPath(); c.arc(d.x, d.y, 8 + d.age * 36, 0, Math.PI * 2); c.stroke();
        }
        c.strokeStyle = d.team === "my" ? "rgba(197, 214, 92, 0.55)" : "rgba(224, 90, 85, 0.6)";
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(d.x - 5, d.y - 5); c.lineTo(d.x + 5, d.y + 5);
        c.moveTo(d.x + 5, d.y - 5); c.lineTo(d.x - 5, d.y + 5);
        c.stroke();
      });

      // 10. Thrown Grenades
      this.nades.forEach((n) => {
        if (n.t < 0) return;
        const p = Math.min(1, n.t / n.dur);
        const arc = Math.sin(p * Math.PI) * 24;
        const x = n.sx + (n.tx - n.sx) * p;
        const y = n.sy + (n.ty - n.sy) * p - arc;
        c.save();
        c.setLineDash([3, 3]);
        c.strokeStyle = n.type === "molly" ? "rgba(235, 115, 52, 0.55)" : "rgba(233, 230, 221, 0.4)";
        c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(n.sx, n.sy); c.lineTo(x, y); c.stroke();
        c.restore();
        c.fillStyle = n.type === "molly" ? "#EB7334" : n.type === "flash" ? "#FFFFFF" : "#C5D65C";
        c.beginPath(); c.arc(x, y, 4, 0, Math.PI * 2); c.fill();
      });

      // 11. FOV Vision Cones
      this.agents.forEach((a) => {
        if (!a.alive) return;
        const coneLen = a.isMe ? 62 : 46;
        const spread = 0.42;
        const grad = c.createRadialGradient(a.x, a.y, 4, a.x, a.y, coneLen);
        if (a.isMe) { grad.addColorStop(0, "rgba(197, 214, 92, 0.34)"); grad.addColorStop(1, "rgba(197, 214, 92, 0)"); }
        else if (a.team === "my") { grad.addColorStop(0, "rgba(93, 148, 248, 0.22)"); grad.addColorStop(1, "rgba(93, 148, 248, 0)"); }
        else { grad.addColorStop(0, "rgba(224, 90, 85, 0.22)"); grad.addColorStop(1, "rgba(224, 90, 85, 0)"); }
        c.fillStyle = grad;
        c.beginPath();
        c.moveTo(a.x, a.y);
        c.arc(a.x, a.y, coneLen, a.angle - spread, a.angle + spread);
        c.closePath();
        c.fill();
      });

      // 12. Tracers & Sparks
      this.tracers.forEach((t) => {
        c.strokeStyle = t.color;
        c.globalAlpha = Math.max(0, t.life / t.maxLife);
        c.lineWidth = 2.4;
        c.beginPath(); c.moveTo(t.x1, t.y1); c.lineTo(t.x2, t.y2); c.stroke();
        c.globalAlpha = 1;
      });
      this.sparks.forEach((sp) => {
        c.fillStyle = sp.color;
        c.globalAlpha = Math.max(0, sp.life * 4);
        c.fillRect(sp.x - 1.5, sp.y - 1.5, 3, 3);
        c.globalAlpha = 1;
      });

      // 13. Planted C4 Beacon
      if (this.bomb.state === "planted") {
        const pulse = (this.roundClock * 34) % 34;
        c.strokeStyle = `rgba(224, 90, 85, ${1 - pulse / 34})`;
        c.lineWidth = 2.5;
        c.beginPath(); c.arc(this.bomb.x, this.bomb.y, 8 + pulse, 0, Math.PI * 2); c.stroke();
        c.fillStyle = "#E05A55";
        c.fillRect(this.bomb.x - 6, this.bomb.y - 6, 12, 12);
        c.fillStyle = "#F2EFE7";
        c.font = "800 10px 'JetBrains Mono', monospace";
        c.textAlign = "center";
        c.fillText(`C4 ${Math.max(0, this.bomb.timer).toFixed(1)}s`, this.bomb.x, this.bomb.y - 14);
        if (this.bomb.defuseProg > 0) {
          c.strokeStyle = "#5D94F8";
          c.lineWidth = 3.5;
          c.beginPath();
          c.arc(this.bomb.x, this.bomb.y, 18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * this.bomb.defuseProg);
          c.stroke();
        }
      }

      // 14. Pro Caster Player Tokens WITH REAL PLAYER NAMES!
      this.agents.forEach((a) => {
        if (!a.alive) return;
        const r = a.isMe ? 11 : 9;

        if (a.isMe) {
          const halo = 14.5 + Math.sin(this.roundClock * 5) * 2.5;
          c.strokeStyle = "rgba(197, 214, 92, 0.55)";
          c.lineWidth = 2;
          c.beginPath(); c.arc(a.x, a.y, halo, 0, Math.PI * 2); c.stroke();
        }

        if (a.muzzle > 0) {
          const mx = a.x + Math.cos(a.angle) * (r + 7);
          const my = a.y + Math.sin(a.angle) * (r + 7);
          c.fillStyle = "#FFF1B8";
          c.beginPath(); c.arc(mx, my, 4.5, 0, Math.PI * 2); c.fill();
        }

        c.beginPath();
        c.arc(a.x, a.y, r, 0, Math.PI * 2);
        c.fillStyle = a.isMe ? "#C5D65C" : a.team === "my" ? "#3B6BD6" : "#CC4B49";
        c.fill();
        c.lineWidth = 2;
        c.strokeStyle = "#0F1115";
        c.stroke();

        const hpRatio = Math.max(0, Math.min(1, a.hp / 100));
        c.strokeStyle = a.isMe ? "#F2EFE7" : hpRatio > 0.45 ? "#E9E6DD" : "#E05A55";
        c.lineWidth = 2;
        c.beginPath();
        c.arc(a.x, a.y, r + 2.4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * hpRatio);
        c.stroke();

        if (this.bomb.state === "carried" && this.bomb.carrierId === a.id) {
          if (this.bomb.plantProg > 0) {
            c.strokeStyle = "#E5A53A";
            c.lineWidth = 3;
            c.beginPath();
            c.arc(a.x, a.y, r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * this.bomb.plantProg);
            c.stroke();
          }
          c.fillStyle = "#E5A53A";
          c.fillRect(a.x + r - 2, a.y - r - 2, 6, 6);
        }

        c.fillStyle = a.isMe ? "#15161A" : "#F2EFE7";
        c.font = "800 9.5px 'JetBrains Mono', monospace";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(String(a.num), a.x, a.y + 0.5);

        // Real player name pill above token!
        const tag = a.handle.slice(0, 8);
        const tw = Math.max(28, tag.length * 6 + 8);
        c.fillStyle = a.isMe ? "#15161A" : "rgba(15, 17, 22, 0.78)";
        c.fillRect(a.x - tw / 2, a.y - r - 15, tw, 11);
        c.fillStyle = a.isMe ? "#C5D65C" : a.team === "my" ? "#B8D0FA" : "#F5B7B5";
        c.font = "800 8.5px 'JetBrains Mono', monospace";
        c.fillText(tag, a.x, a.y - r - 9.5);
      });

      // 15. Billowing Smokes
      this.smokes.forEach((s) => {
        const fade = Math.min(1, s.life / 1.5);
        c.save();
        c.globalAlpha = 0.58 * fade;
        s.puffs.forEach((pf) => {
          const drift = Math.sin(this.roundClock * 1.4 + pf.phase) * 2;
          c.fillStyle = "#B8C0CE";
          c.beginPath();
          c.arc(s.x + pf.ox * s.scale + drift, s.y + pf.oy * s.scale, pf.r * s.scale, 0, Math.PI * 2);
          c.fill();
        });
        c.restore();
      });

      // 16. Flash Rings & Damage Popups
      this.flashes.forEach((f) => {
        c.strokeStyle = f.color || "#FFFFFF";
        c.globalAlpha = Math.max(0, f.life / (f.maxLife || 0.5));
        c.lineWidth = 2.5;
        c.beginPath(); c.arc(f.x, f.y, f.r, 0, Math.PI * 2); c.stroke();
        c.globalAlpha = 1;
      });
      this.popups.forEach((pp) => {
        c.globalAlpha = Math.max(0, Math.min(1, pp.life * 2));
        c.fillStyle = pp.color;
        c.font = "800 10px 'JetBrains Mono', monospace";
        c.textAlign = "center";
        c.fillText(pp.text, pp.x, pp.y);
        c.globalAlpha = 1;
      });

      // 17. Broadcast Watermark
      c.fillStyle = "rgba(15, 17, 21, 0.85)";
      c.fillRect(24, 24, 242, 22);
      c.fillStyle = "#C5D65C";
      c.fillRect(24, 24, 4, 22);
      c.fillStyle = "#E9E6DD";
      c.font = "800 10px 'JetBrains Mono', monospace";
      c.textAlign = "left";
      c.textBaseline = "middle";
      c.fillText(`CASTER RADAR // ${this.ctx.map.name.toUpperCase()} · R${this.round}`, 34, 35);

      c.restore();
    }
  }

  global.TacticalMatch = {
    T_TACTICS: TEAM_T_TACTICS,
    CT_TACTICS: TEAM_CT_TACTICS,
    SOLO_LANES,
    PERSONAL_STYLES,
    LiveTacticalMatch,
  };
})(window);
