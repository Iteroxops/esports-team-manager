/* StrikeZone — Top-Down 2D Tactical FPS Live Match Simulator */
(function (global) {
  const T_TACTICS = [
    { key: "fast_a", label: "FAST A RUSH", desc: "5-man explosive A hit with flashes", beats: ["retake", "std_212"], weakTo: ["stack_a"] },
    { key: "b_split", label: "B SPLIT EXEC", desc: "3 B-Main + 2 Mid smoke split", beats: ["stack_a", "std_212"], weakTo: ["stack_b"] },
    { key: "mid_default", label: "MID CONTROL", desc: "2-1-2 slow default into late site hit", beats: ["agg_mid", "retake"], weakTo: ["std_212"] },
    { key: "fake_a_b", label: "FAKE A → B", desc: "Decoy utility A, bomb hits B cleanly", beats: ["stack_a", "agg_mid"], weakTo: ["stack_b"] },
    { key: "eco_save", label: "ECO / SNEAK", desc: "Tight contact play, upset clutch odds", beats: ["agg_mid"], weakTo: ["std_212", "retake"] },
  ];

  const CT_TACTICS = [
    { key: "std_212", label: "STANDARD 2-1-2", desc: "Balanced 2 A, 1 Mid, 2 B anchors", beats: ["mid_default", "eco_save"], weakTo: ["b_split"] },
    { key: "agg_mid", label: "PUSH MID", desc: "Early mid crunch to pinch attackers", beats: ["mid_default", "b_split"], weakTo: ["fake_a_b", "eco_save"] },
    { key: "stack_a", label: "STACK A (3-1-1)", desc: "Heavy A defense to shut down A hits", beats: ["fast_a"], weakTo: ["b_split", "fake_a_b"] },
    { key: "stack_b", label: "STACK B (1-1-3)", desc: "Heavy B defense against B splits", beats: ["b_split", "fake_a_b"], weakTo: ["fast_a"] },
    { key: "retake", label: "RETAKE SETUP", desc: "Play info & coordinated 5-man retake", beats: ["eco_save"], weakTo: ["fast_a", "mid_default"] },
  ];

  const PERSONAL_STYLES = [
    { key: "aggressive", label: "AGGRESSIVE", desc: "First contact, high kills & risk" },
    { key: "balanced", label: "SMART / TRADE", desc: "Clean trades with teammates" },
    { key: "lurk", label: "LURK / CLUTCH", desc: "Flank & high 1vX clutch odds" },
  ];

  // Logical coordinate space: 720 x 440
  const MAPS = {
    mirage: {
      walls: [
        // Outer boundary thickness visual dividers
        { x: 185, y: 125, w: 120, h: 48 },   // A-Mid divider
        { x: 185, y: 265, w: 120, h: 52 },   // B-Mid divider
        { x: 385, y: 115, w: 135, h: 60 },   // Mid-Top block
        { x: 385, y: 265, w: 135, h: 60 },   // Mid-Bottom block
        { x: 90, y: 192, w: 48, h: 56 },     // CT Connector cover
        { x: 255, y: 205, w: 46, h: 30 },    // Mid box
        { x: 565, y: 185, w: 40, h: 70 },    // T mid divider
      ],
      sites: {
        A: { x: 105, y: 38, w: 110, h: 72, cx: 160, cy: 74 },
        B: { x: 105, y: 330, w: 110, h: 72, cx: 160, cy: 366 },
      },
      spawns: {
        CT: { x: 46, y: 220 },
        T: { x: 668, y: 220 },
      },
      nodes: {
        tSpawn: { x: 658, y: 220 },
        ctSpawn: { x: 52, y: 220 },
        aMain: { x: 485, y: 68 },
        aApproach: { x: 315, y: 72 },
        aSite: { x: 165, y: 74 },
        midTop: { x: 530, y: 220 },
        mid: { x: 350, y: 220 },
        connA: { x: 162, y: 168 },
        connB: { x: 162, y: 274 },
        bMain: { x: 485, y: 372 },
        bApproach: { x: 315, y: 368 },
        bSite: { x: 165, y: 366 },
      },
      smokes: {
        A: { x: 220, y: 82 },
        MID: { x: 325, y: 220 },
        B: { x: 220, y: 358 },
      },
    },
    dust: {
      walls: [
        { x: 190, y: 118, w: 145, h: 56 },
        { x: 210, y: 262, w: 130, h: 56 },
        { x: 420, y: 130, w: 115, h: 55 },
        { x: 410, y: 268, w: 125, h: 52 },
        { x: 105, y: 196, w: 42, h: 52 },
        { x: 345, y: 204, w: 38, h: 32 },
      ],
      sites: {
        A: { x: 95, y: 36, w: 115, h: 70, cx: 152, cy: 71 },
        B: { x: 95, y: 334, w: 115, h: 70, cx: 152, cy: 369 },
      },
      spawns: {
        CT: { x: 48, y: 220 },
        T: { x: 668, y: 220 },
      },
      nodes: {
        tSpawn: { x: 658, y: 220 },
        ctSpawn: { x: 52, y: 220 },
        aMain: { x: 520, y: 66 },
        aApproach: { x: 340, y: 68 },
        aSite: { x: 155, y: 72 },
        midTop: { x: 545, y: 220 },
        mid: { x: 375, y: 220 },
        connA: { x: 170, y: 168 },
        connB: { x: 170, y: 274 },
        bMain: { x: 505, y: 372 },
        bApproach: { x: 335, y: 368 },
        bSite: { x: 155, y: 368 },
      },
      smokes: {
        A: { x: 225, y: 76 },
        MID: { x: 340, y: 220 },
        B: { x: 225, y: 362 },
      },
    },
    overpass: {
      walls: [
        { x: 175, y: 128, w: 105, h: 48 },
        { x: 175, y: 266, w: 105, h: 48 },
        { x: 340, y: 108, w: 145, h: 54 },
        { x: 340, y: 278, w: 145, h: 54 },
        { x: 530, y: 170, w: 48, h: 100 },
        { x: 260, y: 205, w: 44, h: 30 },
      ],
      sites: {
        A: { x: 110, y: 38, w: 108, h: 72, cx: 164, cy: 74 },
        B: { x: 110, y: 330, w: 108, h: 72, cx: 164, cy: 366 },
      },
      spawns: {
        CT: { x: 46, y: 220 },
        T: { x: 668, y: 220 },
      },
      nodes: {
        tSpawn: { x: 658, y: 220 },
        ctSpawn: { x: 52, y: 220 },
        aMain: { x: 495, y: 66 },
        aApproach: { x: 295, y: 72 },
        aSite: { x: 164, y: 74 },
        midTop: { x: 495, y: 220 },
        mid: { x: 345, y: 220 },
        connA: { x: 162, y: 170 },
        connB: { x: 162, y: 270 },
        bMain: { x: 495, y: 374 },
        bApproach: { x: 295, y: 368 },
        bSite: { x: 164, y: 366 },
      },
      smokes: {
        A: { x: 225, y: 80 },
        MID: { x: 320, y: 220 },
        B: { x: 225, y: 360 },
      },
    },
  };

  function jitter(pt, r = 14) {
    return {
      x: pt.x + (Math.random() * 2 - 1) * r,
      y: pt.y + (Math.random() * 2 - 1) * r,
    };
  }

  function routeForAttacker(tactic, idx, nodes) {
    const P = (name, r = 12) => jitter(nodes[name], r);
    if (tactic === "fast_a") {
      return [P("aMain"), P("aApproach"), P("aSite", 18)];
    }
    if (tactic === "b_split") {
      if (idx < 3) return [P("bMain"), P("bApproach"), P("bSite", 18)];
      return [P("midTop"), P("mid"), P("connB"), P("bSite", 18)];
    }
    if (tactic === "mid_default") {
      if (idx === 0 || idx === 1) return [P("aMain"), P("aApproach"), P("aSite", 18)];
      if (idx === 2 || idx === 3) return [P("midTop"), P("mid"), P("connA"), P("aSite", 18)];
      return [P("bMain"), P("bApproach"), P("connB"), P("aSite", 20)];
    }
    if (tactic === "fake_a_b") {
      if (idx === 4) return [P("aMain"), P("aApproach"), P("connA"), P("bSite", 18)];
      return [P("bMain"), P("bApproach"), P("bSite", 18)];
    }
    // eco_save: tight B contact
    return [P("bMain", 10), P("bApproach", 10), P("bSite", 18)];
  }

  function routeForDefender(tactic, idx, nodes) {
    const P = (name, r = 14) => jitter(nodes[name], r);
    if (tactic === "stack_a") {
      if (idx < 3) return [P("aSite", 20)];
      if (idx === 3) return [P("connA"), P("mid", 16)];
      return [P("bSite", 18)];
    }
    if (tactic === "stack_b") {
      if (idx < 3) return [P("bSite", 20)];
      if (idx === 3) return [P("connB"), P("mid", 16)];
      return [P("aSite", 18)];
    }
    if (tactic === "agg_mid") {
      if (idx === 0) return [P("aSite", 18)];
      if (idx === 1 || idx === 2) return [P("connA"), P("mid", 16), P("midTop", 20)];
      if (idx === 3) return [P("connB"), P("bApproach", 18)];
      return [P("bSite", 18)];
    }
    if (tactic === "retake") {
      if (idx < 2) return [P("connA", 14), P("aSite", 22)];
      if (idx === 2) return [P("ctSpawn", 22)];
      return [P("connB", 14), P("bSite", 22)];
    }
    // std_212
    if (idx < 2) return [P("aSite", 20)];
    if (idx === 2) return [P("connA"), P("mid", 18)];
    return [P("bSite", 20)];
  }

  class LiveTacticalMatch {
    constructor(context, callbacks) {
      this.ctx = context;
      this.cb = callbacks || {};
      this.mapDef = MAPS[context.map.layout] || MAPS.mirage;

      this.round = 1;
      this.myScore = 0;
      this.oppScore = 0;
      this.mySide = "T"; // Switches at Round 13 (after 12 rounds)
      this.phase = "pre_round"; // "pre_round" | "live" | "round_end" | "match_end"

      this.selectedTTactic = "b_split";
      this.selectedCTTactic = "std_212";
      this.personalStyle = "balanced";
      this.autoPlay = false;
      this.speed = 1; // 1 or 2

      // Stats per friendly & enemy
      this.stats = {};
      context.friendlyRoster.forEach((p) => {
        this.stats[p.id] = { handle: p.handle, role: p.role, isMe: p.isMe, kills: 0, deaths: 0, assists: 0, dmg: 0 };
      });
      context.enemyRoster.forEach((p) => {
        this.stats[p.id] = { handle: p.handle, role: p.role, isMe: false, kills: 0, deaths: 0, assists: 0, dmg: 0 };
      });

      this.highlights = [];
      this.killfeed = [];
      this.roundBanner = "";
      this.tacticFeedback = "";

      // Live canvas state
      this.agents = [];
      this.smokes = [];
      this.flashes = [];
      this.tracers = [];
      this.deaths = [];
      this.bomb = { state: "carried", x: 0, y: 0, site: null, timer: 0, carrierId: null };
      this.roundClock = 0;
      this.rafId = null;
      this.lastTs = 0;
      this.canvas = null;
      this.autoTimer = null;

      this._setupPreviewAgents();
    }

    getCurrentTactic() {
      return this.mySide === "T" ? this.selectedTTactic : this.selectedCTTactic;
    }

    setTactic(key) {
      if (this.mySide === "T") this.selectedTTactic = key;
      else this.selectedCTTactic = key;
      if (this.phase === "pre_round") {
        this._setupPreviewAgents();
        this.draw();
      }
      this.cb.onUpdate?.();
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
      if (this.autoPlay && (this.phase === "pre_round" || this.phase === "round_end")) {
        this.startNextRound();
      }
      this.cb.onUpdate?.();
    }

    attachCanvas(canvasEl) {
      this.canvas = canvasEl;
      this.draw();
    }

    destroy() {
      if (this.rafId) cancelAnimationFrame(this.rafId);
      if (this.autoTimer) clearTimeout(this.autoTimer);
      this.rafId = null;
      this.autoTimer = null;
    }

    _pickOppTactic() {
      const oppSide = this.mySide === "T" ? "CT" : "T";
      const pool = oppSide === "T" ? T_TACTICS : CT_TACTICS;
      return pool[Math.floor(Math.random() * pool.length)].key;
    }

    _setupPreviewAgents() {
      const nodes = this.mapDef.nodes;
      const myT = this.mySide === "T";
      const fSpawn = myT ? nodes.tSpawn : nodes.ctSpawn;
      const eSpawn = myT ? nodes.ctSpawn : nodes.tSpawn;
      this.agents = [];
      this.ctx.friendlyRoster.forEach((p, idx) => {
        const pos = jitter(fSpawn, 18);
        this.agents.push({
          ...p,
          team: "my",
          side: this.mySide,
          x: pos.x,
          y: pos.y,
          hp: 100,
          alive: true,
          path: myT ? routeForAttacker(this.selectedTTactic, idx, nodes) : routeForDefender(this.selectedCTTactic, idx, nodes),
          pathIdx: 0,
          cd: 0,
        });
      });
      this.ctx.enemyRoster.forEach((p, idx) => {
        const pos = jitter(eSpawn, 18);
        this.agents.push({
          ...p,
          team: "opp",
          side: myT ? "CT" : "T",
          x: pos.x,
          y: pos.y,
          hp: 100,
          alive: true,
          path: [],
          pathIdx: 0,
          cd: 0,
        });
      });
      this.smokes = [];
      this.flashes = [];
      this.tracers = [];
      this.deaths = [];
    }

    startNextRound() {
      if (this.phase === "match_end" || this.phase === "live") return;
      if (this.autoTimer) {
        clearTimeout(this.autoTimer);
        this.autoTimer = null;
      }

      const nodes = this.mapDef.nodes;
      const myT = this.mySide === "T";
      const myTac = this.getCurrentTactic();
      const oppTac = this._pickOppTactic();

      // Evaluate tactical matchup edge
      const myDef = (myT ? T_TACTICS : CT_TACTICS).find((t) => t.key === myTac);
      this.myTacBonus = 0;
      if (myDef?.beats.includes(oppTac)) {
        this.myTacBonus = 6;
        this.tacticFeedback = `GREAT CALL! ${myDef.label} counters enemy setup (+edge)`;
      } else if (myDef?.weakTo.includes(oppTac)) {
        this.myTacBonus = -5;
        this.tacticFeedback = `READ BY ENEMY — tough matchup this round`;
      } else {
        this.tacticFeedback = `CALL ACTIVE: ${myDef?.label || myTac}`;
      }

      const fSpawn = myT ? nodes.tSpawn : nodes.ctSpawn;
      const eSpawn = myT ? nodes.ctSpawn : nodes.tSpawn;
      this.agents = [];
      this.ctx.friendlyRoster.forEach((p, idx) => {
        const pos = jitter(fSpawn, 16);
        let route = myT ? routeForAttacker(myTac, idx, nodes) : routeForDefender(myTac, idx, nodes);
        // Apply personal playstyle path nuance for YOU
        if (p.isMe && this.personalStyle === "lurk") {
          route = myT ? [jitter(nodes.midTop, 12), jitter(nodes.mid, 14), jitter(nodes.connA, 14), jitter(nodes.aSite, 18)] : route;
        }
        this.agents.push({
          ...p,
          team: "my",
          side: this.mySide,
          x: pos.x,
          y: pos.y,
          hp: 100,
          alive: true,
          path: route,
          pathIdx: 0,
          cd: 0.4 + Math.random() * 0.4,
        });
      });

      this.ctx.enemyRoster.forEach((p, idx) => {
        const pos = jitter(eSpawn, 16);
        const route = myT ? routeForDefender(oppTac, idx, nodes) : routeForAttacker(oppTac, idx, nodes);
        this.agents.push({
          ...p,
          team: "opp",
          side: myT ? "CT" : "T",
          x: pos.x,
          y: pos.y,
          hp: 100,
          alive: true,
          path: route,
          pathIdx: 0,
          cd: 0.4 + Math.random() * 0.4,
        });
      });

      const attackers = this.agents.filter((a) => a.side === "T");
      const carrier = attackers[1] || attackers[0];
      this.bomb = { state: "carried", x: carrier.x, y: carrier.y, site: null, timer: 0, carrierId: carrier.id };

      // Spawn thematic execute smokes
      this.smokes = [];
      const activeTTac = myT ? myTac : oppTac;
      if (activeTTac === "fast_a") {
        this.smokes.push({ ...this.mapDef.smokes.A, r: 30, delay: 1.3, active: false });
      } else if (activeTTac === "b_split" || activeTTac === "fake_a_b") {
        this.smokes.push({ ...this.mapDef.smokes.B, r: 30, delay: 1.4, active: false });
        this.smokes.push({ ...this.mapDef.smokes.MID, r: 28, delay: 1.1, active: false });
      } else {
        this.smokes.push({ ...this.mapDef.smokes.MID, r: 28, delay: 1.2, active: false });
      }
      this.flashes = [];
      this.tracers = [];
      this.deaths = [];
      this.killfeed = [];
      this.roundClock = 0;
      this.roundBanner = "";
      this.phase = "live";
      this.lastTs = performance.now();
      this.cb.onUpdate?.();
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

    _step(dt) {
      this.roundClock += dt;

      // Activate smokes & flashes
      this.smokes.forEach((s) => {
        if (!s.active && this.roundClock >= s.delay) {
          s.active = true;
          this.flashes.push({ x: s.x, y: s.y, r: 6, life: 0.45 });
        }
      });

      this.flashes.forEach((f) => { f.r += dt * 75; f.life -= dt; });
      this.flashes = this.flashes.filter((f) => f.life > 0);
      this.tracers.forEach((t) => { t.life -= dt; });
      this.tracers = this.tracers.filter((t) => t.life > 0);

      // Move alive agents
      const moveSpeed = 88;
      this.agents.forEach((a) => {
        if (!a.alive) return;
        a.cd = Math.max(0, a.cd - dt);

        // If bomb planted, defenders rotate to planted site
        if (this.bomb.state === "planted" && a.side === "CT") {
          const target = { x: this.bomb.x, y: this.bomb.y };
          const dx = target.x - a.x, dy = target.y - a.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 14) {
            a.x += (dx / dist) * moveSpeed * 0.92 * dt;
            a.y += (dy / dist) * moveSpeed * 0.92 * dt;
          }
          return;
        }

        if (a.pathIdx < a.path.length) {
          const target = a.path[a.pathIdx];
          const dx = target.x - a.x, dy = target.y - a.y;
          const dist = Math.hypot(dx, dy);
          const spd = a.isMe && this.personalStyle === "aggressive" ? moveSpeed * 1.15 : a.isMe && this.personalStyle === "lurk" ? moveSpeed * 0.82 : moveSpeed;
          if (dist <= 6) {
            a.pathIdx += 1;
          } else {
            a.x += (dx / dist) * spd * dt;
            a.y += (dy / dist) * spd * dt;
          }
        }
      });

      // Update bomb carrier / plant logic
      if (this.bomb.state === "carried") {
        const carrier = this.agents.find((a) => a.id === this.bomb.carrierId && a.alive);
        if (carrier) {
          this.bomb.x = carrier.x;
          this.bomb.y = carrier.y;
          for (const [siteKey, box] of Object.entries(this.mapDef.sites)) {
            if (carrier.x >= box.x && carrier.x <= box.x + box.w && carrier.y >= box.y && carrier.y <= box.y + box.h) {
              this.bomb.state = "planted";
              this.bomb.site = siteKey;
              this.bomb.timer = 6.5;
              this._pushFeed(`BOMB PLANTED ON ${siteKey} SITE by ${carrier.handle}!`, carrier.team);
              break;
            }
          }
        } else {
          // Transfer bomb to another alive attacker
          const nextAtt = this.agents.find((a) => a.side === "T" && a.alive);
          if (nextAtt) this.bomb.carrierId = nextAtt.id;
        }
      } else if (this.bomb.state === "planted") {
        this.bomb.timer -= dt;
        const aliveT = this.agents.filter((a) => a.side === "T" && a.alive);
        const aliveCT = this.agents.filter((a) => a.side === "CT" && a.alive);
        if (aliveT.length === 0 && aliveCT.length > 0) {
          const nearCT = aliveCT.find((c) => Math.hypot(c.x - this.bomb.x, c.y - this.bomb.y) < 34);
          if (nearCT) {
            this._pushFeed(`${nearCT.handle} DEFUSES THE BOMB!`, nearCT.team);
            this._finishRound("CT", "BOMB DEFUSED");
            return;
          }
        }
        if (this.bomb.timer <= 0) {
          this._pushFeed(`BOMB DETONATED ON ${this.bomb.site} SITE!`, this.mySide === "T" ? "my" : "opp");
          this._finishRound("T", "BOMB DETONATED");
          return;
        }
      }

      // Combat duels
      const myAlive = this.agents.filter((a) => a.team === "my" && a.alive);
      const oppAlive = this.agents.filter((a) => a.team === "opp" && a.alive);

      const engageRange = this.roundClock > 6.5 ? 260 : 148;
      for (const a of myAlive) {
        if (!a.alive || a.cd > 0) continue;
        let closest = null, minD = engageRange;
        for (const e of oppAlive) {
          if (!e.alive) continue;
          const d = Math.hypot(a.x - e.x, a.y - e.y);
          if (d < minD) { minD = d; closest = e; }
        }
        if (closest) {
          this._resolveSkirmish(a, closest);
          a.cd = 0.55 + Math.random() * 0.35;
          closest.cd = 0.55 + Math.random() * 0.35;
        }
      }

      // Late round convergence if stalled
      if (this.roundClock > 8.0) {
        const target = this.bomb.state === "planted" ? { x: this.bomb.x, y: this.bomb.y } : this.mapDef.nodes.aSite;
        this.agents.forEach((a) => {
          if (a.alive && a.pathIdx >= a.path.length) {
            a.path.push(jitter(target, 24));
          }
        });
      }

      // Check elimination victory
      const remT = this.agents.filter((a) => a.side === "T" && a.alive).length;
      const remCT = this.agents.filter((a) => a.side === "CT" && a.alive).length;
      if (remCT === 0) {
        this._finishRound("T", "DEFENDERS ELIMINATED");
      } else if (remT === 0 && this.bomb.state !== "planted") {
        this._finishRound("CT", "ATTACKERS ELIMINATED");
      } else if (this.roundClock > 16) {
        this._finishRound(this.bomb.state === "planted" ? "T" : "CT", "TIME EXPIRED");
      }
    }

    _resolveSkirmish(myAgent, oppAgent) {
      this.tracers.push({
        x1: myAgent.x, y1: myAgent.y, x2: oppAgent.x, y2: oppAgent.y,
        color: myAgent.isMe ? "#C5D65C" : "#4D79E6",
        life: 0.22,
      });

      let myPwr = myAgent.aim * 0.6 + myAgent.sense * 0.4 + this.myTacBonus + (this.ctx.chemistry - 55) * 0.1;
      let oppPwr = oppAgent.aim * 0.6 + oppAgent.sense * 0.4;

      if (myAgent.isMe) {
        if (this.personalStyle === "aggressive") myPwr += 4;
        if (this.personalStyle === "lurk") {
          const myLeft = this.agents.filter((a) => a.team === "my" && a.alive).length;
          if (myLeft <= 2) myPwr += 8; // Clutch bonus!
        }
      }

      const myWinProb = Math.max(0.22, Math.min(0.78, 0.5 + (myPwr - oppPwr) * 0.015));
      const myHits = Math.random() < myWinProb;
      const killer = myHits ? myAgent : oppAgent;
      const victim = myHits ? oppAgent : myAgent;
      const dmg = Math.floor(38 + Math.random() * 44);
      victim.hp -= dmg;
      this.stats[killer.id].dmg += Math.min(100, dmg);

      if (victim.hp <= 0) {
        victim.alive = false;
        this.deaths.push({ x: victim.x, y: victim.y, team: victim.team });
        this.stats[killer.id].kills += 1;
        this.stats[victim.id].deaths += 1;

        // Occasional assist to nearby teammate
        const ally = this.agents.find((x) => x.team === killer.team && x.id !== killer.id && x.alive && Math.hypot(x.x - victim.x, x.y - victim.y) < 165);
        if (ally && Math.random() < 0.45) this.stats[ally.id].assists += 1;

        this._pushFeed(`${killer.handle} eliminated ${victim.handle}`, killer.team);
        if (killer.isMe) {
          this.highlights.push(`R${this.round}: ${killer.handle} takes down ${victim.handle} on ${this.ctx.map.name}!`);
        }
      }
    }

    _pushFeed(text, team) {
      this.killfeed.unshift({ text, team });
      this.killfeed = this.killfeed.slice(0, 7);
      this.cb.onFeedUpdate?.();
    }

    _finishRound(winningSide, reason) {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      const myWon = winningSide === this.mySide;
      if (myWon) this.myScore += 1;
      else this.oppScore += 1;

      this.roundBanner = `${myWon ? "ROUND WON" : "ROUND LOST"} · ${reason}`;
      if (this.highlights.length < 6 && (this.round === 1 || this.round === 12 || this.myScore === 12 || this.oppScore === 12)) {
        this.highlights.push(`R${this.round} (${this.myScore}-${this.oppScore}): ${reason}.`);
      }

      // Check match end (MR12 -> first to 13, win by 2, cap 16)
      const isMatchOver =
        ((this.myScore >= 13 || this.oppScore >= 13) && Math.abs(this.myScore - this.oppScore) >= 2) ||
        this.myScore >= 16 ||
        this.oppScore >= 16;

      if (isMatchOver) {
        this.phase = "match_end";
        this.draw();
        this.cb.onMatchComplete?.(this.getFinalSummary());
        this.cb.onUpdate?.();
        return;
      }

      this.round += 1;
      if (this.round === 13) {
        this.mySide = this.mySide === "T" ? "CT" : "T";
        this.roundBanner += ` · HALFTIME SIDE SWITCH → ${this.mySide}-SIDE`;
      }
      this.phase = "pre_round";
      this._setupPreviewAgents();
      this.draw();
      this.cb.onUpdate?.();

      if (this.autoPlay) {
        this.autoTimer = setTimeout(() => {
          if (this.phase === "pre_round") this.startNextRound();
        }, 700);
      }
    }

    simCurrentRound() {
      if (this.phase === "match_end") return;
      if (this.phase !== "live") {
        this.startNextRound();
      }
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
      const hl = this.highlights.length
        ? this.highlights.slice(-4)
        : [`Final score ${this.myScore}-${this.oppScore} on ${this.ctx.map.name}.`];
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
      const c = this.canvas.getContext("2d");
      const W = 720, H = 440;
      if (this.canvas.width !== W) this.canvas.width = W;
      if (this.canvas.height !== H) this.canvas.height = H;

      // Background floor
      c.fillStyle = "#191B20";
      c.fillRect(0, 0, W, H);

      // Subtle tactical blueprint grid
      c.strokeStyle = "rgba(233, 230, 221, 0.045)";
      c.lineWidth = 1;
      for (let x = 0; x < W; x += 36) {
        c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke();
      }
      for (let y = 0; y < H; y += 36) {
        c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke();
      }

      // Outer playable border
      c.strokeStyle = "#3D4250";
      c.lineWidth = 3;
      c.strokeRect(16, 16, W - 32, H - 32);

      // Bomb Sites A & B
      Object.entries(this.mapDef.sites).forEach(([key, box]) => {
        c.fillStyle = key === "A" ? "rgba(197, 214, 92, 0.12)" : "rgba(54, 91, 181, 0.14)";
        c.fillRect(box.x, box.y, box.w, box.h);
        c.save();
        c.setLineDash([6, 4]);
        c.strokeStyle = key === "A" ? "rgba(197, 214, 92, 0.65)" : "rgba(95, 134, 230, 0.7)";
        c.lineWidth = 2;
        c.strokeRect(box.x, box.y, box.w, box.h);
        c.restore();

        c.fillStyle = "rgba(233, 230, 221, 0.35)";
        c.font = "800 32px 'Anton', Impact, sans-serif";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(key, box.cx, box.cy);
      });

      // Spawn Labels
      c.fillStyle = "rgba(156, 160, 173, 0.55)";
      c.font = "700 11px 'JetBrains Mono', monospace";
      c.textAlign = "center";
      c.fillText("CT SPAWN", this.mapDef.spawns.CT.x + 12, this.mapDef.spawns.CT.y - 30);
      c.fillText("T SPAWN", this.mapDef.spawns.T.x - 12, this.mapDef.spawns.T.y - 30);
      c.fillText("MID", 355, 218);

      // Walls / Architectural Cover
      this.mapDef.walls.forEach((w) => {
        c.fillStyle = "#333742";
        c.fillRect(w.x, w.y, w.w, w.h);
        c.strokeStyle = "#101114";
        c.lineWidth = 2.5;
        c.strokeRect(w.x, w.y, w.w, w.h);
      });

      // Pre-round dotted tactical preview arrows for friendly team
      if (this.phase === "pre_round") {
        c.save();
        c.setLineDash([4, 5]);
        c.strokeStyle = "rgba(197, 214, 92, 0.45)";
        c.lineWidth = 2;
        this.agents.filter((a) => a.team === "my").forEach((a) => {
          if (!a.path.length) return;
          c.beginPath();
          c.moveTo(a.x, a.y);
          a.path.forEach((pt) => c.lineTo(pt.x, pt.y));
          c.stroke();
        });
        c.restore();
      }

      // Smokes
      this.smokes.forEach((s) => {
        if (!s.active) return;
        c.fillStyle = "rgba(176, 184, 198, 0.36)";
        c.beginPath();
        c.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = "rgba(233, 230, 221, 0.45)";
        c.lineWidth = 1.5;
        c.stroke();
      });

      // Flash rings
      this.flashes.forEach((f) => {
        c.strokeStyle = `rgba(242, 239, 231, ${Math.max(0, f.life * 2)})`;
        c.lineWidth = 2;
        c.beginPath();
        c.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        c.stroke();
      });

      // Death X markers
      this.deaths.forEach((d) => {
        c.strokeStyle = d.team === "my" ? "rgba(197, 214, 92, 0.5)" : "rgba(204, 75, 73, 0.55)";
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(d.x - 5, d.y - 5); c.lineTo(d.x + 5, d.y + 5);
        c.moveTo(d.x + 5, d.y - 5); c.lineTo(d.x - 5, d.y + 5);
        c.stroke();
      });

      // Tracers
      this.tracers.forEach((t) => {
        c.strokeStyle = t.color;
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(t.x1, t.y1);
        c.lineTo(t.x2, t.y2);
        c.stroke();
      });

      // Planted bomb beacon
      if (this.bomb.state === "planted") {
        const pulse = 10 + Math.abs(Math.sin(this.roundClock * 7)) * 12;
        c.strokeStyle = "#CC4B49";
        c.lineWidth = 2.5;
        c.beginPath();
        c.arc(this.bomb.x, this.bomb.y, pulse, 0, Math.PI * 2);
        c.stroke();
        c.fillStyle = "#CC4B49";
        c.fillRect(this.bomb.x - 5, this.bomb.y - 5, 10, 10);
      }

      // Agents (10 players)
      this.agents.forEach((a) => {
        if (!a.alive) return;
        const r = a.isMe ? 10 : 8;
        c.beginPath();
        c.arc(a.x, a.y, r, 0, Math.PI * 2);
        c.fillStyle = a.isMe ? "#C5D65C" : a.team === "my" ? "#4670D4" : "#CC4B49";
        c.fill();
        c.lineWidth = a.isMe ? 2.5 : 1.8;
        c.strokeStyle = a.isMe ? "#F2EFE7" : "#111216";
        c.stroke();

        // Role letter or YOU label
        c.fillStyle = a.isMe ? "#1C1D22" : "#F2EFE7";
        c.font = "800 9px 'JetBrains Mono', monospace";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(a.role.slice(0, 1).toUpperCase(), a.x, a.y + 0.5);

        if (a.isMe) {
          c.fillStyle = "#C5D65C";
          c.font = "800 10px 'JetBrains Mono', monospace";
          c.fillText("YOU", a.x, a.y - 16);
        }
      });

      // Map name stamp
      c.fillStyle = "rgba(233, 230, 221, 0.55)";
      c.font = "700 11px 'JetBrains Mono', monospace";
      c.textAlign = "left";
      c.fillText(`${this.ctx.map.name.toUpperCase()} // R${this.round} (${this.mySide}-SIDE)`, 26, 32);
    }
  }

  global.TacticalMatch = {
    T_TACTICS,
    CT_TACTICS,
    PERSONAL_STYLES,
    LiveTacticalMatch,
  };
})(window);
