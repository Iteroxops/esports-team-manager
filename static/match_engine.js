/* StrikeZone — Pro Caster 2D Top-Down Tactical Radar & Animated FPS Match Engine */
(function (global) {
  const TEAM_T_TACTICS = [
    { key: "fast_a", label: "FAST A RUSH", desc: "5-man explosive A hit + flashes", beats: ["retake", "std_212"], weakTo: ["stack_a"] },
    { key: "b_split", label: "B SPLIT EXEC", desc: "3 B-Main + 2 Mid smoke split", beats: ["stack_a", "std_212"], weakTo: ["stack_b"] },
    { key: "mid_default", label: "MID CONTROL", desc: "2-1-2 slow default into late site hit", beats: ["agg_mid", "retake"], weakTo: ["std_212"] },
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
    { key: "A", label: "PLAY A SITE", desc: "Work A Main / A Ramp & A Site" },
    { key: "MID", label: "PLAY MID", desc: "Contest Mid Window & Connector" },
    { key: "B", label: "PLAY B SITE", desc: "Work B Apts / Tunnels & B Site" },
    { key: "LURK", label: "LURK / FLANK", desc: "Hold late flank & punish rotations" },
  ];

  const PERSONAL_STYLES = [
    { key: "aggressive", label: "ENTRY / SWING", desc: "First contact, fast peeks, high kills & risk" },
    { key: "balanced", label: "TRADE / SMART", desc: "Play off teammates, throw utility, clean trades" },
    { key: "lurk", label: "CLUTCH / PASSIVE", desc: "Hold angles, high survival & 1vX clutch odds" },
  ];

  const PUG_CHATTER_T = [
    "going A main, flash me in",
    "dry peeking mid window lol",
    "let's just hit B fast",
    "lurking palace don't bait me",
    "playing for picks, don't rush",
    "dropping smoke mid, follow me",
  ];
  const PUG_CHATTER_CT = [
    "i got A solo, watch mid",
    "pushing B apps early",
    "awping mid window",
    "playing retake on A",
    "anchoring B site, call rotates",
    "holding connector crossfire",
  ];

  // Logical coordinate space: 800 x 480 (Crisp Pro Broadcast Radar Blueprint)
  const W = 800;
  const H = 480;

  const MAPS = {
    mirage: {
      // Dark architectural structures carved out of the floor
      walls: [
        // Outer border thick structural walls
        { x: 0, y: 0, w: 800, h: 20 },
        { x: 0, y: 460, w: 800, h: 20 },
        { x: 0, y: 20, w: 20, h: 440 },
        { x: 780, y: 20, w: 20, h: 440 },
        // Major interior buildings (Mirage / Shibuya Foundry 3-lane architecture)
        { x: 205, y: 128, w: 130, h: 56 },  // A-Mid Jungle/Stairs block
        { x: 205, y: 292, w: 130, h: 56 },  // B-Mid Market/Short block
        { x: 425, y: 112, w: 148, h: 68 },  // Top Mid / Palace divider
        { x: 425, y: 296, w: 148, h: 68 },  // Underpass / B Apts divider
        { x: 635, y: 175, w: 48, h: 125 },  // T-Spawn divider
        // Tactical cover crates & pillars
        { x: 105, y: 205, w: 46, h: 66 },   // CT Ticket/Spawn pillar
        { x: 282, y: 222, w: 44, h: 32 },   // Mid Boxes
        { x: 158, y: 74, w: 22, h: 22 },    // A Site Default Box
        { x: 158, y: 382, w: 22, h: 22 },   // B Site Default Box
        { x: 492, y: 224, w: 26, h: 28 },   // Top Mid Box
      ],
      sites: {
        A: { x: 106, y: 36, w: 122, h: 82, cx: 167, cy: 77 },
        B: { x: 106, y: 362, w: 122, h: 82, cx: 167, cy: 403 },
      },
      callouts: [
        { text: "CT SPAWN", x: 62, y: 240 },
        { text: "T SPAWN", x: 734, y: 240 },
        { text: "A RAMP", x: 380, y: 66 },
        { text: "PALACE", x: 540, y: 64 },
        { text: "MID WINDOW", x: 245, y: 238 },
        { text: "TOP MID", x: 470, y: 238 },
        { text: "CONNECTOR", x: 175, y: 162 },
        { text: "SHORT B", x: 175, y: 318 },
        { text: "B APTS", x: 530, y: 418 },
        { text: "B SHORT", x: 376, y: 416 },
      ],
      nodes: {
        tSpawn: { x: 726, y: 240 },
        ctSpawn: { x: 64, y: 240 },
        aMain: { x: 545, y: 68 },
        aApproach: { x: 362, y: 74 },
        aSite: { x: 168, y: 78 },
        midTop: { x: 572, y: 240 },
        mid: { x: 382, y: 240 },
        connA: { x: 176, y: 168 },
        connB: { x: 176, y: 312 },
        bMain: { x: 545, y: 412 },
        bApproach: { x: 362, y: 406 },
        bSite: { x: 168, y: 402 },
      },
      smokes: {
        A: { x: 242, y: 86 },
        MID: { x: 342, y: 240 },
        B: { x: 242, y: 392 },
      },
    },
    dust: {
      walls: [
        { x: 0, y: 0, w: 800, h: 20 },
        { x: 0, y: 460, w: 800, h: 20 },
        { x: 0, y: 20, w: 20, h: 440 },
        { x: 780, y: 20, w: 20, h: 440 },
        { x: 215, y: 122, w: 150, h: 58 },
        { x: 225, y: 296, w: 145, h: 58 },
        { x: 455, y: 128, w: 130, h: 64 },
        { x: 445, y: 290, w: 140, h: 64 },
        { x: 112, y: 210, w: 46, h: 58 },
        { x: 375, y: 224, w: 40, h: 32 },
        { x: 152, y: 72, w: 24, h: 20 },
        { x: 152, y: 386, w: 24, h: 20 },
      ],
      sites: {
        A: { x: 96, y: 36, w: 124, h: 78, cx: 158, cy: 75 },
        B: { x: 96, y: 366, w: 124, h: 78, cx: 158, cy: 405 },
      },
      callouts: [
        { text: "CT SPAWN", x: 64, y: 240 },
        { text: "T SPAWN", x: 730, y: 240 },
        { text: "A LONG", x: 520, y: 66 },
        { text: "CATWALK", x: 360, y: 196 },
        { text: "MID DOORS", x: 290, y: 240 },
        { text: "B TUNNELS", x: 520, y: 414 },
        { text: "B DOORS", x: 280, y: 406 },
      ],
      nodes: {
        tSpawn: { x: 726, y: 240 },
        ctSpawn: { x: 64, y: 240 },
        aMain: { x: 568, y: 72 },
        aApproach: { x: 388, y: 74 },
        aSite: { x: 162, y: 76 },
        midTop: { x: 590, y: 240 },
        mid: { x: 406, y: 240 },
        connA: { x: 185, y: 170 },
        connB: { x: 185, y: 310 },
        bMain: { x: 560, y: 408 },
        bApproach: { x: 382, y: 406 },
        bSite: { x: 162, y: 404 },
      },
      smokes: {
        A: { x: 246, y: 80 },
        MID: { x: 355, y: 240 },
        B: { x: 246, y: 398 },
      },
    },
    overpass: {
      walls: [
        { x: 0, y: 0, w: 800, h: 20 },
        { x: 0, y: 460, w: 800, h: 20 },
        { x: 0, y: 20, w: 20, h: 440 },
        { x: 780, y: 20, w: 20, h: 440 },
        { x: 192, y: 134, w: 118, h: 52 },
        { x: 192, y: 294, w: 118, h: 52 },
        { x: 376, y: 112, w: 158, h: 60 },
        { x: 376, y: 308, w: 158, h: 60 },
        { x: 596, y: 176, w: 52, h: 128 },
        { x: 288, y: 222, w: 46, h: 34 },
        { x: 166, y: 74, w: 22, h: 22 },
        { x: 166, y: 384, w: 22, h: 22 },
      ],
      sites: {
        A: { x: 114, y: 36, w: 120, h: 82, cx: 174, cy: 77 },
        B: { x: 114, y: 362, w: 120, h: 82, cx: 174, cy: 403 },
      },
      callouts: [
        { text: "CT BANK", x: 64, y: 240 },
        { text: "T ALLEY", x: 730, y: 240 },
        { text: "FOUNTAIN", x: 540, y: 66 },
        { text: "BATHROOMS", x: 332, y: 74 },
        { text: "CONNECTOR", x: 345, y: 240 },
        { text: "WATER", x: 530, y: 416 },
        { text: "MONSTER", x: 332, y: 406 },
      ],
      nodes: {
        tSpawn: { x: 726, y: 240 },
        ctSpawn: { x: 64, y: 240 },
        aMain: { x: 545, y: 68 },
        aApproach: { x: 335, y: 74 },
        aSite: { x: 174, y: 78 },
        midTop: { x: 545, y: 240 },
        mid: { x: 370, y: 240 },
        connA: { x: 174, y: 172 },
        connB: { x: 174, y: 308 },
        bMain: { x: 545, y: 412 },
        bApproach: { x: 335, y: 406 },
        bSite: { x: 174, y: 402 },
      },
      smokes: {
        A: { x: 250, y: 84 },
        MID: { x: 345, y: 240 },
        B: { x: 250, y: 396 },
      },
    },
  };

  function jitter(pt, r = 14) {
    return {
      x: pt.x + (Math.random() * 2 - 1) * r,
      y: pt.y + (Math.random() * 2 - 1) * r,
    };
  }

  function lerpAngle(a, b, t) {
    let diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    return a + diff * t;
  }

  function routeForSinglePlayer(side, lane, nodes) {
    const P = (n, r = 14) => jitter(nodes[n], r);
    if (side === "T") {
      if (lane === "A") return [P("aMain"), P("aApproach"), P("aSite", 18)];
      if (lane === "B") return [P("bMain"), P("bApproach"), P("bSite", 18)];
      if (lane === "MID") return [P("midTop"), P("mid"), P("connA"), P("aSite", 20)];
      // LURK: slow B / mid pinch
      return [P("bMain"), P("bApproach"), P("connB"), P("bSite", 20)];
    } else {
      if (lane === "A") return [P("connA", 12), P("aSite", 22)];
      if (lane === "B") return [P("connB", 12), P("bSite", 22)];
      if (lane === "MID") return [P("connA", 10), P("mid", 18)];
      // LURK / FLANK on CT: push opposite lane cautiously
      return [P("connB", 10), P("bApproach", 16)];
    }
  }

  function routeForTeamAttacker(tactic, idx, nodes) {
    const P = (n, r = 13) => jitter(nodes[n], r);
    if (tactic === "fast_a") return [P("aMain"), P("aApproach"), P("aSite", 20)];
    if (tactic === "b_split") {
      if (idx < 3) return [P("bMain"), P("bApproach"), P("bSite", 20)];
      return [P("midTop"), P("mid"), P("connB"), P("bSite", 20)];
    }
    if (tactic === "mid_default") {
      if (idx < 2) return [P("aMain"), P("aApproach"), P("aSite", 20)];
      if (idx < 4) return [P("midTop"), P("mid"), P("connA"), P("aSite", 20)];
      return [P("bMain"), P("bApproach"), P("connB"), P("aSite", 20)];
    }
    if (tactic === "fake_a_b") {
      if (idx === 4) return [P("aMain"), P("aApproach"), P("connA"), P("bSite", 20)];
      return [P("bMain"), P("bApproach"), P("bSite", 20)];
    }
    return [P("bMain", 10), P("bApproach", 10), P("bSite", 20)];
  }

  function routeForTeamDefender(tactic, idx, nodes) {
    const P = (n, r = 15) => jitter(nodes[n], r);
    if (tactic === "stack_a") {
      if (idx < 3) return [P("aSite", 22)];
      if (idx === 3) return [P("connA"), P("mid", 18)];
      return [P("bSite", 20)];
    }
    if (tactic === "stack_b") {
      if (idx < 3) return [P("bSite", 22)];
      if (idx === 3) return [P("connB"), P("mid", 18)];
      return [P("aSite", 20)];
    }
    if (tactic === "agg_mid") {
      if (idx === 0) return [P("aSite", 18)];
      if (idx === 1 || idx === 2) return [P("connA"), P("mid", 18), P("midTop", 22)];
      if (idx === 3) return [P("connB"), P("bApproach", 18)];
      return [P("bSite", 18)];
    }
    if (tactic === "retake") {
      if (idx < 2) return [P("connA", 14), P("aSite", 24)];
      if (idx === 2) return [P("ctSpawn", 24)];
      return [P("connB", 14), P("bSite", 24)];
    }
    if (idx < 2) return [P("aSite", 22)];
    if (idx === 2) return [P("connA"), P("mid", 18)];
    return [P("bSite", 22)];
  }

  class LiveTacticalMatch {
    constructor(context, callbacks) {
      this.ctx = context;
      this.cb = callbacks || {};
      this.mapDef = MAPS[context.map.layout] || MAPS.mirage;

      // Full team control ONLY when you founded a full 5-man team (not a solo PUG!)
      this.isTeamCaptain = !context.isSoloPug;

      this.round = 1;
      this.myScore = 0;
      this.oppScore = 0;
      this.mySide = "T";
      this.phase = "pre_round"; // "pre_round" | "live" | "match_end"

      // Captain team calls (used when isTeamCaptain)
      this.selectedTTactic = "b_split";
      this.selectedCTTactic = "std_212";

      // Individual player controls (used ALWAYS, primary control in Solo!)
      this.myLane = "A"; // "A" | "MID" | "B" | "LURK"
      this.personalStyle = "balanced";
      this.pugPlans = []; // Autonomous PUG lane decisions each round
      this.pugCommsLine = "";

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

      // Animated canvas entities
      this.agents = [];
      this.nades = [];      // Flying projectiles { x, y, sx, sy, tx, ty, t, dur, type }
      this.smokes = [];     // Billowing multi-puff clouds { x, y, r, maxR, puffs, alpha }
      this.flashes = [];    // Expanding bursts { x, y, r, life, maxLife }
      this.molotovs = [];   // Thermal fire pools { x, y, r, life }
      this.tracers = [];    // Animated streaking tracers { x1, y1, x2, y2, color, life, maxLife }
      this.sparks = [];     // Hit sparks { x, y, vx, vy, life, color }
      this.popups = [];     // Floating "-42", "HS!" { x, y, text, color, life }
      this.deaths = [];     // Floor death rings & X { x, y, team, age }
      this.bomb = { state: "carried", x: 0, y: 0, site: null, timer: 0, maxTimer: 7.5, plantProg: 0, defuseProg: 0, carrierId: null };
      this.roundClock = 0;
      this.rafId = null;
      this.lastTs = 0;
      this.canvas = null;
      this.autoTimer = null;

      this._rollAutonomousPugPlans();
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
      const target = lane === "A" ? nodes.aSite : lane === "B" ? nodes.bSite : lane === "MID" ? nodes.mid : nodes.connB;
      me.path = [jitter(target, 16)];
      me.pathIdx = 0;
      this.casterLine = `${me.handle} calls an audible — rotating toward ${lane}!`;
      this.cb.onFeedUpdate?.();
    }

    moveMyPlayerToPoint(x, y) {
      if (this.phase === "pre_round") {
        // Clicking near A, Mid, or B sets your pre-round lane!
        if (y < 165) this.setMyLane("A");
        else if (y > 315) this.setMyLane("B");
        else this.setMyLane("MID");
        return;
      }
      if (this.phase !== "live") return;
      const me = this.agents.find((a) => a.isMe && a.alive);
      if (!me) return;
      const clampedX = Math.max(32, Math.min(W - 32, x));
      const clampedY = Math.max(32, Math.min(H - 32, y));
      me.path = [{ x: clampedX, y: clampedY }];
      me.pathIdx = 0;
      this.flashes.push({ x: clampedX, y: clampedY, r: 4, life: 0.35, maxLife: 0.35, color: "#C5D65C" });
      this.casterLine = `${me.handle} repositions manually on the radar.`;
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

    _rollAutonomousPugPlans() {
      // In Solo/PUG matches, teammates make their own independent decisions!
      const lanes = ["A", "MID", "B", "LURK"];
      // Pick a loose majority lane for PUGs, with 1-2 teammates doing their own chaotic thing
      const teamDrift = lanes[Math.floor(Math.random() * 3)];
      this.pugPlans = this.ctx.friendlyRoster.map((p) => {
        if (p.isMe) return this.myLane;
        if (!p.isPug) return this.myLane; // Your actual friends play with you!
        return Math.random() < 0.55 ? teamDrift : lanes[Math.floor(Math.random() * lanes.length)];
      });
      const speaker = this.ctx.friendlyRoster.find((p) => p.isPug) || this.ctx.friendlyRoster[1];
      const chatterPool = this.mySide === "T" ? PUG_CHATTER_T : PUG_CHATTER_CT;
      this.pugCommsLine = speaker
        ? `[VOICE] ${speaker.handle}: "${chatterPool[Math.floor(Math.random() * chatterPool.length)]}"`
        : "";
    }

    _pickOppTactic() {
      const oppSide = this.mySide === "T" ? "CT" : "T";
      const pool = oppSide === "T" ? TEAM_T_TACTICS : TEAM_CT_TACTICS;
      return pool[Math.floor(Math.random() * pool.length)].key;
    }

    _buildFriendlyRoute(p, idx) {
      const nodes = this.mapDef.nodes;
      const myT = this.mySide === "T";
      if (this.isTeamCaptain) {
        const tac = this.getCurrentTactic();
        return myT ? routeForTeamAttacker(tac, idx, nodes) : routeForTeamDefender(tac, idx, nodes);
      }
      // Solo or Partial Stack: YOU choose your own lane; PUGs do whatever they want!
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
        const pos = jitter(fSpawn, 18);
        const route = this._buildFriendlyRoute(p, idx);
        const first = route[0] || pos;
        this.agents.push({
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
          wigglePhase: Math.random() * Math.PI * 2,
        });
      });
      this.ctx.enemyRoster.forEach((p, idx) => {
        const pos = jitter(eSpawn, 18);
        this.agents.push({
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
          wigglePhase: Math.random() * Math.PI * 2,
        });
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
      const oppTac = this._pickOppTactic();

      // Matchup bonus (Captain gets full strat counterplay; Solo gets smaller individual read bonus)
      this.myTacBonus = 0;
      if (this.isTeamCaptain) {
        const myTac = this.getCurrentTactic();
        const myDef = (myT ? TEAM_T_TACTICS : TEAM_CT_TACTICS).find((t) => t.key === myTac);
        if (myDef?.beats.includes(oppTac)) {
          this.myTacBonus = 6;
          this.casterLine = `Brilliant IGL call! ${myDef.label} hard-counters the enemy setup!`;
        } else if (myDef?.weakTo.includes(oppTac)) {
          this.myTacBonus = -5;
          this.casterLine = `Tough read — the opponent anticipated ${myDef.label}!`;
        } else {
          this.casterLine = `Round ${this.round} live — ${this.ctx.myTeamName} runs ${myDef?.label || myTac}.`;
        }
      } else {
        this.casterLine = `Round ${this.round} live — ${this.ctx.friendlyRoster[0].handle} heads ${this.myLane} while PUG teammates spread out.`;
      }

      const fSpawn = myT ? nodes.tSpawn : nodes.ctSpawn;
      const eSpawn = myT ? nodes.ctSpawn : nodes.tSpawn;
      this.agents = [];

      this.ctx.friendlyRoster.forEach((p, idx) => {
        const pos = jitter(fSpawn, 18);
        const route = this._buildFriendlyRoute(p, idx);
        const first = route[0] || pos;
        this.agents.push({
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
          cd: 0.45 + Math.random() * 0.4,
          muzzle: 0,
          blinded: 0,
          wigglePhase: Math.random() * Math.PI * 2,
        });
      });

      this.ctx.enemyRoster.forEach((p, idx) => {
        const pos = jitter(eSpawn, 18);
        const route = myT ? routeForTeamDefender(oppTac, idx, nodes) : routeForTeamAttacker(oppTac, idx, nodes);
        const first = route[0] || pos;
        this.agents.push({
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
          cd: 0.45 + Math.random() * 0.4,
          muzzle: 0,
          blinded: 0,
          wigglePhase: Math.random() * Math.PI * 2,
        });
      });

      const attackers = this.agents.filter((a) => a.side === "T");
      const carrier = attackers.find((a) => !a.isMe) || attackers[0];
      this.bomb = { state: "carried", x: carrier.x, y: carrier.y, site: null, timer: 0, maxTimer: 7.5, plantProg: 0, defuseProg: 0, carrierId: carrier.id };

      // Schedule animated thrown utility grenades (smokes, flashes, molotovs)
      this.nades = [];
      this.smokes = [];
      this.flashes = [];
      this.molotovs = [];
      this.tracers = [];
      this.sparks = [];
      this.popups = [];
      this.deaths = [];
      this.killfeed = [];

      const throwerA = attackers[0];
      const throwerB = attackers[2] || attackers[0];
      const ctThrower = this.agents.find((a) => a.side === "CT");
      if (throwerA) {
        const smk = Math.random() < 0.5 ? this.mapDef.smokes.A : this.mapDef.smokes.B;
        this.nades.push({ sx: throwerA.x, sy: throwerA.y, tx: smk.x, ty: smk.y, t: -0.9, dur: 0.85, type: "smoke" });
      }
      if (throwerB) {
        this.nades.push({ sx: throwerB.x, sy: throwerB.y, tx: this.mapDef.smokes.MID.x, ty: this.mapDef.smokes.MID.y, t: -1.3, dur: 0.8, type: "flash" });
      }
      if (ctThrower) {
        const mSpot = Math.random() < 0.5 ? this.mapDef.nodes.aApproach : this.mapDef.nodes.bApproach;
        this.nades.push({ sx: ctThrower.x, sy: ctThrower.y, tx: mSpot.x, ty: mSpot.y, t: -1.6, dur: 0.85, type: "molly" });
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
        r: 14 + Math.random() * 8,
        phase: Math.random() * Math.PI * 2,
      }));
      this.smokes.push({ x, y, scale: 0.15, puffs, life: 9.0 });
    }

    _step(dt) {
      this.roundClock += dt;

      // Update flying grenades
      this.nades.forEach((n) => {
        n.t += dt;
        if (n.t >= n.dur && !n.done) {
          n.done = true;
          if (n.type === "smoke") this._spawnSmoke(n.tx, n.ty);
          else if (n.type === "flash") {
            this.flashes.push({ x: n.tx, y: n.ty, r: 6, life: 0.5, maxLife: 0.5, color: "#F5F3EB" });
            this.agents.forEach((a) => {
              if (a.alive && Math.hypot(a.x - n.tx, a.y - n.ty) < 95) a.blinded = 1.2;
            });
          } else if (n.type === "molly") {
            this.molotovs.push({ x: n.tx, y: n.ty, r: 24, life: 5.5 });
          }
        }
      });
      this.nades = this.nades.filter((n) => !n.done);

      // Update FX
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

      // Move alive agents & update facing cones
      const baseSpeed = 92;
      this.agents.forEach((a) => {
        if (!a.alive) return;
        a.cd = Math.max(0, a.cd - dt);
        a.muzzle = Math.max(0, a.muzzle - dt);
        a.blinded = Math.max(0, a.blinded - dt);
        a.wigglePhase += dt * 2.4;

        // If bomb planted, CT rotates toward planted site
        if (this.bomb.state === "planted" && a.side === "CT" && (!a.isMe || a.pathIdx >= a.path.length)) {
          const dx = this.bomb.x - a.x, dy = this.bomb.y - a.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 14) {
            a.x += (dx / dist) * baseSpeed * 0.94 * dt;
            a.y += (dy / dist) * baseSpeed * 0.94 * dt;
            a.angle = lerpAngle(a.angle, Math.atan2(dy, dx), Math.min(1, dt * 8));
          }
          return;
        }

        if (a.pathIdx < a.path.length) {
          const target = a.path[a.pathIdx];
          const dx = target.x - a.x, dy = target.y - a.y;
          const dist = Math.hypot(dx, dy);
          const spd = a.isMe && this.personalStyle === "aggressive" ? baseSpeed * 1.16 : a.isMe && this.personalStyle === "lurk" ? baseSpeed * 0.84 : baseSpeed;
          if (dist <= 6) {
            a.pathIdx += 1;
          } else {
            a.x += (dx / dist) * spd * dt;
            a.y += (dy / dist) * spd * dt;
            a.angle = lerpAngle(a.angle, Math.atan2(dy, dx), Math.min(1, dt * 9));
          }
        } else {
          // Subtle radar corner-clearing sweep when holding an angle!
          a.angle += Math.sin(a.wigglePhase) * dt * 0.55;
        }
      });

      // Bomb plant & defuse with animated progress rings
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
                this.bomb.timer = this.bomb.maxTimer;
                this.bomb.plantProg = 0;
                this._pushFeed(`C4 PLANTED ON ${siteKey} SITE by ${carrier.handle}`, carrier.team);
                this.casterLine = `Bomb is down on ${siteKey} site! Defenders must rotate now!`;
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
          const defuser = aliveCT.find((c) => Math.hypot(c.x - this.bomb.x, c.y - this.bomb.y) < 36);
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
          this._pushFeed(`C4 DETONATED ON ${this.bomb.site} SITE!`, this.mySide === "T" ? "my" : "opp");
          this.casterLine = `BOOM! ${this.bomb.site} site goes up in flames — Attackers take the round!`;
          this._finishRound("T", "BOMB DETONATED");
          return;
        }
      }

      // Combat duels with smooth aim snapping + tracers + sparks + floating damage
      const myAlive = this.agents.filter((a) => a.team === "my" && a.alive);
      const oppAlive = this.agents.filter((a) => a.team === "opp" && a.alive);
      const engageRange = this.roundClock > 7.0 ? 275 : 162;

      for (const a of myAlive) {
        if (!a.alive || a.cd > 0) continue;
        let closest = null, minD = engageRange;
        for (const e of oppAlive) {
          if (!e.alive) continue;
          const d = Math.hypot(a.x - e.x, a.y - e.y);
          if (d < minD) { minD = d; closest = e; }
        }
        if (closest) {
          a.angle = Math.atan2(closest.y - a.y, closest.x - a.x);
          closest.angle = Math.atan2(a.y - closest.y, a.x - closest.x);
          this._resolveSkirmish(a, closest);
          a.cd = 0.5 + Math.random() * 0.35;
          closest.cd = 0.5 + Math.random() * 0.35;
        }
      }

      // Late-round convergence so rounds always climax cleanly
      if (this.roundClock > 8.5) {
        const target = this.bomb.state === "planted" ? { x: this.bomb.x, y: this.bomb.y } : this.mapDef.nodes.aSite;
        this.agents.forEach((a) => {
          if (a.alive && a.pathIdx >= a.path.length) a.path.push(jitter(target, 22));
        });
      }

      const remT = this.agents.filter((a) => a.side === "T" && a.alive).length;
      const remCT = this.agents.filter((a) => a.side === "CT" && a.alive).length;
      if (remCT === 0) this._finishRound("T", "DEFENDERS ELIMINATED");
      else if (remT === 0 && this.bomb.state !== "planted") this._finishRound("CT", "ATTACKERS ELIMINATED");
      else if (this.roundClock > 17) this._finishRound(this.bomb.state === "planted" ? "T" : "CT", "TIME EXPIRED");
    }

    _resolveSkirmish(myAgent, oppAgent) {
      myAgent.muzzle = 0.14;
      oppAgent.muzzle = 0.14;
      this.tracers.push({
        x1: myAgent.x, y1: myAgent.y, x2: oppAgent.x, y2: oppAgent.y,
        color: myAgent.isMe ? "#C5D65C" : "#5D94F8",
        life: 0.2, maxLife: 0.2,
      });

      let myPwr = myAgent.aim * 0.6 + myAgent.sense * 0.4 + this.myTacBonus + (this.ctx.chemistry - 55) * 0.09 - (myAgent.blinded > 0 ? 12 : 0);
      let oppPwr = oppAgent.aim * 0.6 + oppAgent.sense * 0.4 - (oppAgent.blinded > 0 ? 12 : 0);

      if (myAgent.isMe) {
        if (this.personalStyle === "aggressive") myPwr += 4.5;
        if (this.personalStyle === "lurk") {
          const left = this.agents.filter((x) => x.team === "my" && x.alive).length;
          if (left <= 2) myPwr += 9;
        }
      }

      const prob = Math.max(0.22, Math.min(0.78, 0.5 + (myPwr - oppPwr) * 0.015));
      const myHits = Math.random() < prob;
      const killer = myHits ? myAgent : oppAgent;
      const victim = myHits ? oppAgent : myAgent;

      const isHS = Math.random() < (0.28 + killer.aim * 0.003);
      const dmg = isHS ? Math.floor(62 + Math.random() * 45) : Math.floor(34 + Math.random() * 38);
      victim.hp -= dmg;
      this.stats[killer.id].dmg += Math.min(100, dmg);

      // Impact sparks
      for (let i = 0; i < 4; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 35 + Math.random() * 55;
        this.sparks.push({ x: victim.x, y: victim.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, life: 0.25, color: isHS ? "#C5D65C" : "#F2EFE7" });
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

        const ally = this.agents.find((x) => x.team === killer.team && x.id !== killer.id && x.alive && Math.hypot(x.x - victim.x, x.y - victim.y) < 175);
        if (ally && Math.random() < 0.45) this.stats[ally.id].assists += 1;

        this._pushFeed(`${killer.handle} ${isHS ? "[HS]" : "»"} ${victim.handle}`, killer.team);
        if (killer.isMe) {
          this.casterLine = isHS
            ? `WHAT A SHOT! ${killer.handle} deletes ${victim.handle} with a crispy headshot!`
            : `${killer.handle} wins the duel over ${victim.handle}!`;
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
        this.roundBanner += ` · HALFTIME SWITCH → ${this.mySide}-SIDE`;
      }
      this.phase = "pre_round";
      if (!this.isTeamCaptain) this._rollAutonomousPugPlans();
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
      while (this.phase === "live" && guard < 450) {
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

      // 1. Playable Tactical Floor
      c.fillStyle = "#22262F";
      c.fillRect(0, 0, W, H);

      // Subtle pro broadcast radar grid
      c.strokeStyle = "rgba(233, 230, 221, 0.04)";
      c.lineWidth = 1;
      for (let x = 20; x < W - 20; x += 40) {
        c.beginPath(); c.moveTo(x, 20); c.lineTo(x, H - 20); c.stroke();
      }
      for (let y = 20; y < H - 20; y += 40) {
        c.beginPath(); c.moveTo(20, y); c.lineTo(W - 20, y); c.stroke();
      }

      // 2. Site Zones with Diagonal Hatching & Pro Corner Brackets
      Object.entries(this.mapDef.sites).forEach(([key, box]) => {
        const isA = key === "A";
        const accent = isA ? "#C5D65C" : "#5D94F8";
        c.fillStyle = isA ? "rgba(197, 214, 92, 0.09)" : "rgba(93, 148, 248, 0.10)";
        c.fillRect(box.x, box.y, box.w, box.h);

        // Diagonal subtle stripes
        c.save();
        c.beginPath();
        c.rect(box.x, box.y, box.w, box.h);
        c.clip();
        c.strokeStyle = isA ? "rgba(197, 214, 92, 0.14)" : "rgba(93, 148, 248, 0.15)";
        c.lineWidth = 2;
        for (let sx = box.x - box.h; sx < box.x + box.w + box.h; sx += 14) {
          c.beginPath(); c.moveTo(sx, box.y); c.lineTo(sx + box.h, box.y + box.h); c.stroke();
        }
        c.restore();

        // Crisp Broadcast Corner Brackets
        const bLen = 14;
        c.strokeStyle = accent;
        c.lineWidth = 2.5;
        c.beginPath();
        c.moveTo(box.x, box.y + bLen); c.lineTo(box.x, box.y); c.lineTo(box.x + bLen, box.y);
        c.moveTo(box.x + box.w - bLen, box.y); c.lineTo(box.x + box.w, box.y); c.lineTo(box.x + box.w, box.y + bLen);
        c.moveTo(box.x, box.y + box.h - bLen); c.lineTo(box.x, box.y + box.h); c.lineTo(box.x + bLen, box.y + box.h);
        c.moveTo(box.x + box.w - bLen, box.y + box.h); c.lineTo(box.x + box.w, box.y + box.h); c.lineTo(box.x + box.w, box.y + box.h - bLen);
        c.stroke();

        // Site Letter Stencil
        c.fillStyle = isA ? "rgba(197, 214, 92, 0.32)" : "rgba(93, 148, 248, 0.35)";
        c.font = "800 38px 'Anton', Impact, sans-serif";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(key, box.cx, box.cy);
      });

      // 3. Pro Map Callouts
      c.fillStyle = "rgba(170, 178, 195, 0.44)";
      c.font = "700 10px 'JetBrains Mono', monospace";
      c.textAlign = "center";
      c.textBaseline = "middle";
      this.mapDef.callouts.forEach((co) => {
        c.fillText(co.text, co.x, co.y);
      });

      // 4. Elevated Architectural Walls with Drop Shadow + Roof Bevel
      this.mapDef.walls.forEach((w) => {
        c.fillStyle = "rgba(8, 9, 12, 0.5)";
        c.fillRect(w.x + 4, w.y + 4, w.w, w.h);
        c.fillStyle = "#14171D";
        c.fillRect(w.x, w.y, w.w, w.h);
        c.strokeStyle = "#3E4656";
        c.lineWidth = 1.5;
        c.strokeRect(w.x + 0.75, w.y + 0.75, w.w - 1.5, w.h - 1.5);
      });

      // 5. Pre-Round Tactical Preview Lines (YOU bright olive-chartreuse, teammates faint blue)
      if (this.phase === "pre_round") {
        this.agents.filter((a) => a.team === "my").forEach((a) => {
          if (!a.path.length) return;
          c.save();
          c.setLineDash(a.isMe ? [6, 4] : [3, 6]);
          c.strokeStyle = a.isMe ? "rgba(197, 214, 92, 0.9)" : "rgba(93, 148, 248, 0.35)";
          c.lineWidth = a.isMe ? 2.8 : 1.6;
          c.beginPath();
          c.moveTo(a.x, a.y);
          a.path.forEach((pt) => c.lineTo(pt.x, pt.y));
          c.stroke();
          // Destination ring for YOU
          if (a.isMe) {
            const end = a.path[a.path.length - 1];
            c.setLineDash([]);
            c.beginPath();
            c.arc(end.x, end.y, 7, 0, Math.PI * 2);
            c.stroke();
          }
          c.restore();
        });
      }

      // 6. Molotov Fire Pools
      this.molotovs.forEach((m) => {
        const flicker = 0.85 + Math.sin(this.roundClock * 18 + m.x) * 0.15;
        const grad = c.createRadialGradient(m.x, m.y, 4, m.x, m.y, m.r * flicker);
        grad.addColorStop(0, "rgba(255, 165, 50, 0.55)");
        grad.addColorStop(0.6, "rgba(218, 72, 46, 0.36)");
        grad.addColorStop(1, "rgba(218, 72, 46, 0)");
        c.fillStyle = grad;
        c.beginPath();
        c.arc(m.x, m.y, m.r * flicker, 0, Math.PI * 2);
        c.fill();
      });

      // 7. Floor Death Markers (with expanding ring fade)
      this.deaths.forEach((d) => {
        if (d.age < 0.6) {
          c.strokeStyle = d.team === "my" ? `rgba(197, 214, 92, ${1 - d.age / 0.6})` : `rgba(224, 90, 85, ${1 - d.age / 0.6})`;
          c.lineWidth = 2;
          c.beginPath();
          c.arc(d.x, d.y, 8 + d.age * 36, 0, Math.PI * 2);
          c.stroke();
        }
        c.strokeStyle = d.team === "my" ? "rgba(197, 214, 92, 0.55)" : "rgba(224, 90, 85, 0.6)";
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(d.x - 5, d.y - 5); c.lineTo(d.x + 5, d.y + 5);
        c.moveTo(d.x + 5, d.y - 5); c.lineTo(d.x - 5, d.y + 5);
        c.stroke();
      });

      // 8. Flying Grenades (Parabolic Arc + Trail)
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

      // 9. FOV Vision Cones (Pro Caster Radar Signature!)
      this.agents.forEach((a) => {
        if (!a.alive) return;
        const coneLen = a.isMe ? 64 : 48;
        const spread = 0.42;
        const grad = c.createRadialGradient(a.x, a.y, 4, a.x, a.y, coneLen);
        if (a.isMe) {
          grad.addColorStop(0, "rgba(197, 214, 92, 0.34)");
          grad.addColorStop(1, "rgba(197, 214, 92, 0)");
        } else if (a.team === "my") {
          grad.addColorStop(0, "rgba(93, 148, 248, 0.24)");
          grad.addColorStop(1, "rgba(93, 148, 248, 0)");
        } else {
          grad.addColorStop(0, "rgba(224, 90, 85, 0.24)");
          grad.addColorStop(1, "rgba(224, 90, 85, 0)");
        }
        c.fillStyle = grad;
        c.beginPath();
        c.moveTo(a.x, a.y);
        c.arc(a.x, a.y, coneLen, a.angle - spread, a.angle + spread);
        c.closePath();
        c.fill();
      });

      // 10. Animated Bullet Tracers & Hit Sparks
      this.tracers.forEach((t) => {
        const a = Math.max(0, t.life / t.maxLife);
        c.strokeStyle = t.color;
        c.globalAlpha = a;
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

      // 11. Planted C4 Radar Shockwaves & Countdown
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

      // 12. Pro Caster Player Tokens (HP Arc + Number + YOU Halo + Nameplate)
      this.agents.forEach((a) => {
        if (!a.alive) return;
        const r = a.isMe ? 11.5 : 9.5;

        // Pulsing halo for YOU
        if (a.isMe) {
          const halo = 15 + Math.sin(this.roundClock * 5) * 2.5;
          c.strokeStyle = "rgba(197, 214, 92, 0.55)";
          c.lineWidth = 2;
          c.beginPath(); c.arc(a.x, a.y, halo, 0, Math.PI * 2); c.stroke();
        }

        // Muzzle flash cone
        if (a.muzzle > 0) {
          const mx = a.x + Math.cos(a.angle) * (r + 7);
          const my = a.y + Math.sin(a.angle) * (r + 7);
          c.fillStyle = "#FFF1B8";
          c.beginPath(); c.arc(mx, my, 4.5, 0, Math.PI * 2); c.fill();
        }

        // Core circle
        c.beginPath();
        c.arc(a.x, a.y, r, 0, Math.PI * 2);
        c.fillStyle = a.isMe ? "#C5D65C" : a.team === "my" ? "#3B6BD6" : "#CC4B49";
        c.fill();
        c.lineWidth = 2;
        c.strokeStyle = "#0F1115";
        c.stroke();

        // Circular HP arc
        const hpRatio = Math.max(0, Math.min(1, a.hp / 100));
        c.strokeStyle = a.isMe ? "#F2EFE7" : hpRatio > 0.45 ? "#E9E6DD" : "#E05A55";
        c.lineWidth = 2.2;
        c.beginPath();
        c.arc(a.x, a.y, r + 2.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * hpRatio);
        c.stroke();

        // Bomb planting progress arc
        if (this.bomb.state === "carried" && this.bomb.carrierId === a.id && this.bomb.plantProg > 0) {
          c.strokeStyle = "#E5A53A";
          c.lineWidth = 3;
          c.beginPath();
          c.arc(a.x, a.y, r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * this.bomb.plantProg);
          c.stroke();
        }

        // Bomb carrier dot
        if (this.bomb.state === "carried" && this.bomb.carrierId === a.id) {
          c.fillStyle = "#E5A53A";
          c.fillRect(a.x + r - 2, a.y - r - 2, 6, 6);
        }

        // Player number inside token
        c.fillStyle = a.isMe ? "#15161A" : "#F2EFE7";
        c.font = "800 10px 'JetBrains Mono', monospace";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(String(a.num), a.x, a.y + 0.5);

        // Compact Broadcast Nameplate for YOU (and subtle for teammates)
        if (a.isMe) {
          c.fillStyle = "#15161A";
          c.fillRect(a.x - 24, a.y - 26, 48, 12);
          c.fillStyle = "#C5D65C";
          c.font = "800 9px 'JetBrains Mono', monospace";
          c.fillText("YOU", a.x, a.y - 20);
        }
      });

      // 13. Billowing Multi-Puff Smoke Clouds (drawn over players like real caster radar!)
      this.smokes.forEach((s) => {
        const fade = Math.min(1, s.life / 1.5);
        c.save();
        c.globalAlpha = 0.56 * fade;
        s.puffs.forEach((pf) => {
          const drift = Math.sin(this.roundClock * 1.4 + pf.phase) * 2;
          c.fillStyle = "#B8C0CE";
          c.beginPath();
          c.arc(s.x + pf.ox * s.scale + drift, s.y + pf.oy * s.scale, pf.r * s.scale, 0, Math.PI * 2);
          c.fill();
        });
        c.restore();
      });

      // 14. Flash Rings & Floating Damage Popups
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

      // 15. Pro Broadcast Watermark Bar (Top Left of Radar)
      c.fillStyle = "rgba(15, 17, 21, 0.82)";
      c.fillRect(24, 24, 232, 22);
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
