/* StrikeZone — Road to Pro Main UI Controller (24h Life Sim, Team Houses, Map Veto, Interactive Drills, Pro Caster Radar) */

let APP = {
  career: null,
  standings: [],
  meta: window.CareerEngine.META,
  hasSave: false,
  activeTab: "home",
  teamsSubTab: "join", // "join" | "stack" | "house"
  eventsSubTab: "live",
  worldSubTab: "social", // "social" | "leaderboards" | "brackets" | "hof"
  selectedRole: "Entry",
  selectedTrait: "aim_demon",
  selectedIntensity: "focused",
  eventPicks: {},
  broadcast: null,
  liveMatch: null,
  postMatchSummary: null,
  vetoState: null,
  drillState: null,
};

const $ = (id) => document.getElementById(id);

function fmtMoney(n) {
  const sign = n < 0 ? "-" : "";
  return `${sign}$${Math.abs(Math.round(n)).toLocaleString()}`;
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function toggleSfxMute() {
  if (!window.TacticalSFX) return;
  const muted = window.TacticalSFX.toggleMute();
  const btn = $("btn-hdr-sfx");
  if (btn) btn.textContent = muted ? "SFX: OFF" : "SFX: ON";
  if (APP.liveMatch) updateArenaControls();
  showToast(muted ? "Tactical SFX muted." : "Tactical SFX enabled.");
}

function closeAllMenus() {
  document.querySelectorAll(".dropdown-menu").forEach((m) => m.classList.add("hidden"));
  document.querySelectorAll("[aria-expanded='true']").forEach((b) => b.setAttribute("aria-expanded", "false"));
}

function toggleDropdown(menuId, btnEl) {
  const panel = $(menuId);
  if (!panel) return;
  const isOpen = !panel.classList.contains("hidden");
  closeAllMenus();
  if (!isOpen) {
    panel.classList.remove("hidden");
    if (btnEl) btnEl.setAttribute("aria-expanded", "true");
  }
}

function openDrawer(title, html, wide = false) {
  closeAllMenus();
  $("drawer-title").textContent = title;
  $("drawer-body").innerHTML = html;
  const card = $("drawer-modal").querySelector(".modal-card");
  if (card) card.classList.toggle("modal-card-wide", Boolean(wide));
  $("drawer-modal").classList.remove("hidden");
}

function closeDrawer() {
  $("drawer-modal").classList.add("hidden");
}

function switchTab(tabName) {
  closeAllMenus();
  APP.activeTab = tabName;
  document.querySelectorAll(".nav-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === tabName);
  });
  document.querySelectorAll(".tab-panel").forEach((p) => {
    p.classList.toggle("active", p.id === `tab-${tabName}`);
  });
  if (tabName === "studio" && window.MapStudio) {
    MapStudio.mount($("tab-studio"), {
      onToast: (msg, isErr) => showToast(msg, isErr),
      onPlaytestMap: (layout) => launchTacticalMatch("map_test", null, layout),
    });
  }
}

function showToast(msg, isError = false) {
  if (!msg) return;
  const el = $("toast");
  el.textContent = msg;
  el.classList.toggle("error", isError);
  el.classList.remove("hidden");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.add("hidden"), 4800);
}

/* ---------- Pre-Match Map Veto Modal ---------- */

function closeMapVeto() {
  APP.vetoState = null;
  const modal = $("veto-modal");
  if (modal) modal.classList.add("hidden");
}

function openMapVeto(kind, targetTeamId = null) {
  const pool = (window.TacticalMatch && TacticalMatch.getMapPool) ? TacticalMatch.getMapPool() : APP.meta.maps;
  if (!pool || pool.length <= 1) {
    launchTacticalMatch(kind, targetTeamId, pool?.[0]?.layout || null);
    return;
  }
  APP.vetoState = {
    kind,
    targetTeamId,
    maps: pool.map((m) => ({ ...m, bannedBy: null })),
  };
  const label = kind === "cup_match" ? "TOURNAMENT MAP VETO" : "LEAGUE MAP VETO";
  $("veto-title").textContent = `${label} // BO1 PICK-BAN`;
  $("veto-sub").textContent = "Ban maps you want to avoid (opponent bans in reply), or click PLAY MAP to lock immediately!";
  $("veto-modal").classList.remove("hidden");
  renderMapVeto();
}

function renderMapVeto() {
  const vs = APP.vetoState;
  if (!vs) return;
  const remaining = vs.maps.filter((m) => !m.bannedBy);
  const myMaps = APP.career?.player?.skills?.maps || {};
  $("veto-body").innerHTML = `
    <div class="veto-grid">
      ${vs.maps.map((m) => {
        const prof = typeof myMaps[m.layout] === "number" ? myMaps[m.layout] : null;
        return `
        <div class="veto-card ${m.bannedBy ? "banned" : ""}">
          <div>
            <span class="sticker ${m.bannedBy ? "sticker-ink" : "sticker-cobalt"}" style="font-size:0.62rem">
              ${m.bannedBy ? `BANNED (${m.bannedBy})` : "OPEN"}
            </span>
            <div style="font-family:var(--font-display);font-style:italic;font-weight:700;font-size:1.1rem;text-transform:uppercase;margin-top:6px">
              ${escapeHtml(m.name)}
            </div>
            <div class="mono small ${prof && prof >= 68 ? "text-cobalt" : "muted"}">
              ${prof !== null ? `YOUR MAP IQ: <strong>${prof}%</strong>` : escapeHtml(m.layout)}
            </div>
          </div>
          ${!m.bannedBy ? `
            <div style="display:flex;gap:6px;margin-top:6px">
              ${remaining.length > 1 ? `<button class="btn btn-sm btn-danger" style="flex:1" onclick="vetoBanMap('${escapeHtml(m.layout)}')">BAN</button>` : ""}
              <button class="btn btn-sm btn-acid" style="flex:1" onclick="vetoPickMap('${escapeHtml(m.layout)}')">PLAY &#9658;</button>
            </div>
          ` : ""}
        </div>`;
      }).join("")}
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <span class="mono small muted">${remaining.length} MAP${remaining.length === 1 ? "" : "S"} REMAINING</span>
      <button class="btn btn-sm btn-ink" onclick="vetoPickRandom()">RANDOM MAP &#9658;</button>
    </div>
  `;
}

function vetoBanMap(layout) {
  const vs = APP.vetoState;
  if (!vs) return;
  const target = vs.maps.find((m) => m.layout === layout && !m.bannedBy);
  if (!target) return;
  target.bannedBy = "YOU";
  let rem = vs.maps.filter((m) => !m.bannedBy);
  if (rem.length > 1) {
    const oppBan = rem[Math.floor(Math.random() * rem.length)];
    oppBan.bannedBy = "OPP";
    rem = vs.maps.filter((m) => !m.bannedBy);
  }
  if (rem.length === 1) {
    const chosen = rem[0];
    const { kind, targetTeamId } = vs;
    closeMapVeto();
    showToast(`Map decider locked: ${chosen.name}!`);
    launchTacticalMatch(kind, targetTeamId, chosen.layout);
    return;
  }
  renderMapVeto();
}

function vetoPickMap(layout) {
  const vs = APP.vetoState;
  if (!vs) return;
  const { kind, targetTeamId } = vs;
  closeMapVeto();
  launchTacticalMatch(kind, targetTeamId, layout);
}

function vetoPickRandom() {
  const vs = APP.vetoState;
  if (!vs) return;
  const rem = vs.maps.filter((m) => !m.bannedBy);
  const chosen = rem[Math.floor(Math.random() * rem.length)] || vs.maps[0];
  vetoPickMap(chosen.layout);
}

/* ---------- Interactive 15s Aim & Counter-Strafe Mini-Drill ---------- */

function closeInteractiveDrill() {
  if (APP.drillState && APP.drillState.raf) cancelAnimationFrame(APP.drillState.raf);
  APP.drillState = null;
  const modal = $("drill-modal");
  if (modal) modal.classList.add("hidden");
}

function openInteractiveDrill(drillKey) {
  const c = APP.career;
  const inten = APP.meta.intensities[APP.selectedIntensity] || APP.meta.intensities.focused;
  const drill = APP.meta.drills[drillKey];
  if (!c || !drill) return;
  if (c.player.stamina < inten.sta) {
    showToast(`Need ${inten.sta}% Stamina for ${inten.label}. Nap or Sleep first!`, true);
    return;
  }

  closeAllMenus();
  $("drill-title").textContent = `LIVE ${drill.name.toUpperCase()} // 15s CHALLENGE`;
  $("drill-sub").textContent = "Click targets cleanly before they shrink — accurate streaks earn up to +35% bonus XP!";
  $("drill-modal").classList.remove("hidden");

  const canvas = $("drill-canvas");
  const ctx = canvas.getContext("2d");
  const spawnTarget = () => ({
    x: 56 + Math.random() * (canvas.width - 112),
    y: 52 + Math.random() * (canvas.height - 104),
    r: 22,
    maxLife: 1.55,
    life: 1.55,
    isHead: Math.random() < 0.32,
  });

  const st = {
    drillKey,
    timeLeft: 15.0,
    hits: 0,
    clicks: 0,
    done: false,
    lastTs: performance.now(),
    targets: [spawnTarget(), spawnTarget(), spawnTarget()],
    sparks: [],
    raf: null,
  };
  APP.drillState = st;

  const calcBonusMult = () => {
    const acc = st.clicks > 0 ? st.hits / st.clicks : 1;
    const raw = (st.hits / 18) * 0.28 + (acc >= 0.78 ? 0.07 : 0);
    return Math.min(1.35, Math.max(1.0, 1.0 + raw));
  };

  const updateHud = () => {
    const acc = st.clicks > 0 ? Math.round((st.hits / st.clicks) * 100) : 100;
    const bonusPct = Math.round((calcBonusMult() - 1) * 100);
    $("drill-timer").textContent = `${Math.max(0, st.timeLeft).toFixed(1)}s`;
    $("drill-hits").textContent = String(st.hits);
    $("drill-acc").textContent = `${acc}%`;
    $("drill-bonus").textContent = `+${bonusPct}%`;
  };

  $("drill-footer").innerHTML = `<button class="btn btn-sm btn-ink" onclick="finishInteractiveDrill()">FINISH EARLY &amp; CLAIM XP &#9658;</button>`;

  canvas.onmousedown = (e) => {
    if (!APP.drillState || APP.drillState.done) return;
    const rect = canvas.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const my = ((e.clientY - rect.top) / rect.height) * canvas.height;
    st.clicks += 1;
    let hitIdx = -1;
    for (let i = st.targets.length - 1; i >= 0; i--) {
      const t = st.targets[i];
      const curR = Math.max(10, t.r * (0.55 + 0.45 * (t.life / t.maxLife)));
      if (Math.hypot(mx - t.x, my - t.y) <= curR + 4) {
        hitIdx = i;
        break;
      }
    }
    if (hitIdx >= 0) {
      const hit = st.targets[hitIdx];
      st.hits += hit.isHead ? 1.5 : 1;
      st.sparks.push({ x: hit.x, y: hit.y, life: 0.25, col: hit.isHead ? "#F5D774" : "#C5D65C" });
      if (window.TacticalSFX) window.TacticalSFX.drillHit(hit.isHead);
      st.targets[hitIdx] = spawnTarget();
    } else {
      st.sparks.push({ x: mx, y: my, life: 0.2, col: "#CC4B49" });
    }
    updateHud();
  };

  const loop = (ts) => {
    if (APP.drillState !== st) return;
    const dt = Math.min(0.05, Math.max(0.001, (ts - st.lastTs) / 1000));
    st.lastTs = ts;
    st.timeLeft = Math.max(0, st.timeLeft - dt);

    st.targets.forEach((t, idx) => {
      t.life -= dt;
      if (t.life <= 0) st.targets[idx] = spawnTarget();
    });
    st.sparks = st.sparks.filter((s) => { s.life -= dt; return s.life > 0; });

    // Render crisp Tokyo-grid aim range
    ctx.fillStyle = "#14171F";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "rgba(255,255,255,0.05)";
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke(); }
    for (let y = 0; y < canvas.height; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke(); }

    st.targets.forEach((t) => {
      const pct = Math.max(0, t.life / t.maxLife);
      const curR = Math.max(10, t.r * (0.55 + 0.45 * pct));
      ctx.beginPath();
      ctx.arc(t.x, t.y, curR, 0, Math.PI * 2);
      ctx.fillStyle = t.isHead ? "rgba(245, 215, 116, 0.28)" : "rgba(197, 214, 92, 0.25)";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = t.isHead ? "#F5D774" : "#C5D65C";
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(t.x, t.y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = t.isHead ? "#FFF2B2" : "#E5F57A";
      ctx.fill();
    });

    st.sparks.forEach((s) => {
      ctx.beginPath();
      ctx.arc(s.x, s.y, (0.3 - s.life) * 75, 0, Math.PI * 2);
      ctx.strokeStyle = s.col;
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    updateHud();
    if (st.timeLeft <= 0) {
      st.done = true;
      finishInteractiveDrill();
      return;
    }
    st.raf = requestAnimationFrame(loop);
  };
  updateHud();
  st.raf = requestAnimationFrame(loop);
}

function finishInteractiveDrill() {
  const st = APP.drillState;
  if (!st) return;
  const acc = st.clicks > 0 ? st.hits / st.clicks : 1;
  const bonusMult = Math.min(1.35, Math.max(1.0, 1.0 + (st.hits / 18) * 0.28 + (acc >= 0.78 ? 0.07 : 0)));
  const drillKey = st.drillKey;
  closeInteractiveDrill();
  const res = CareerEngine.runTrainingDrill(APP.career, drillKey, APP.selectedIntensity, bonusMult);
  APP.standings = CareerEngine.getStandings(APP.career);
  APP.hasSave = CareerEngine.hasSave();
  if (res.message) showToast(res.message, !res.ok);
  render();
}

/* ---------- Live Pro Event Fan Broadcast ---------- */

function stopBroadcastTimer() {
  if (APP.broadcast && APP.broadcast.timer) {
    clearInterval(APP.broadcast.timer);
    APP.broadcast.timer = null;
  }
}

function startLiveBroadcast(eventResult) {
  stopBroadcastTimer();
  APP.broadcast = {
    event: eventResult,
    roundIdx: 1,
    speedMs: 400,
    done: eventResult.rounds.length <= 1,
    timer: null,
  };
  APP.eventsSubTab = "live";
  switchTab("events");
  renderEvents();
  if (!APP.broadcast.done) {
    APP.broadcast.timer = setInterval(tickBroadcast, APP.broadcast.speedMs);
  }
}

function tickBroadcast() {
  const b = APP.broadcast;
  if (!b) return;
  if (b.roundIdx < b.event.rounds.length) {
    b.roundIdx += 1;
    if (b.roundIdx >= b.event.rounds.length) {
      b.done = true;
      stopBroadcastTimer();
    }
    renderBroadcastIntoSlot();
  } else {
    b.done = true;
    stopBroadcastTimer();
    renderBroadcastIntoSlot();
  }
}

function setBroadcastSpeed(ms) {
  const b = APP.broadcast;
  if (!b || b.done) return;
  b.speedMs = ms;
  stopBroadcastTimer();
  b.timer = setInterval(tickBroadcast, ms);
  renderBroadcastIntoSlot();
}

function skipBroadcast() {
  const b = APP.broadcast;
  if (!b) return;
  stopBroadcastTimer();
  b.roundIdx = b.event.rounds.length;
  b.done = true;
  renderBroadcastIntoSlot();
}

function closeBroadcast() {
  stopBroadcastTimer();
  APP.broadcast = null;
  renderEvents();
}

/* ---------- Live Pro Caster Match Controller ---------- */

function launchTacticalMatch(kind, targetTeamId = null, forcedMapLayout = null) {
  closeAllMenus();
  const built = CareerEngine.buildMatchContext(APP.career, kind, targetTeamId, forcedMapLayout);
  if (!built.ok) {
    showToast(built.message, true);
    return;
  }
  if (APP.liveMatch) APP.liveMatch.destroy();
  APP.postMatchSummary = null;

  const match = new TacticalMatch.LiveTacticalMatch(built.context, {
    onUpdate: () => updateArenaControls(),
    onFeedUpdate: () => updateArenaSidebar(),
    onMatchComplete: (summary) => {
      const committed = CareerEngine.commitMatchResult(APP.career, built.context, summary);
      APP.standings = CareerEngine.getStandings(APP.career);
      APP.hasSave = CareerEngine.hasSave();
      APP.postMatchSummary = { ...summary, ...committed };
      showToast(committed.message, summary.myScore < summary.oppScore);
      renderHeader();
      updateArenaControls();
      updateArenaSidebar();
    },
  });

  APP.liveMatch = match;
  $("main-nav").classList.add("hidden");
  $("main-views").classList.add("hidden");
  $("match-arena").classList.remove("hidden");
  mountMatchArenaShell();
  match.attachCanvas($("tactical-canvas"));
  updateArenaControls();
  updateArenaSidebar();
}

function exitTacticalMatch() {
  if (APP.liveMatch) {
    APP.liveMatch.destroy();
    APP.liveMatch = null;
  }
  APP.postMatchSummary = null;
  $("match-arena").classList.add("hidden");
  $("match-arena").innerHTML = "";
  $("main-nav").classList.remove("hidden");
  $("main-views").classList.remove("hidden");
  render();
}

function addMetPlayerFromPostMatch(playerId) {
  const res = CareerEngine.addFriend(APP.career, playerId);
  showToast(res.message, !res.ok);
  if (res.ok && APP.postMatchSummary) {
    APP.postMatchSummary.metAdded = true;
    updateArenaControls();
  }
}

function mountMatchArenaShell() {
  const m = APP.liveMatch;
  if (!m) return;
  const ctx = m.ctx;
  const modeBadge =
    m.controlMode === "captain"
      ? "CAPTAIN MODE"
      : m.controlMode === "joined_team"
        ? "ROSTER PLAYER MODE"
        : "SOLO PLAYER MODE";

  $("match-arena").innerHTML = `
    <div class="arena-shell">
      <div class="arena-topbar">
        <div>
          <div class="next-up-kicker">${escapeHtml(ctx.modeLabel)} · ${escapeHtml(ctx.map.name)} · ${modeBadge}</div>
          <div class="arena-score-cluster" style="margin-top:4px">
            <span id="arena-pips-my" class="alive-pips"></span>
            <span class="arena-team-tag">${escapeHtml(ctx.myTeamName)} [${escapeHtml(ctx.myTeamTag)}]</span>
            <span id="arena-score" class="arena-score-num">0 - 0</span>
            <span class="arena-team-tag">${escapeHtml(ctx.oppTeamName)} [${escapeHtml(ctx.oppTeamTag)}]</span>
            <span id="arena-pips-opp" class="alive-pips"></span>
          </div>
        </div>
        <div id="arena-top-controls" class="arena-controls"></div>
      </div>

      <div id="arena-post-slot"></div>

      <div class="arena-grid">
        <div>
          <div class="map-panel">
            <canvas id="tactical-canvas" class="map-canvas" width="760" height="620" title="Click radar to move · Right-click or Shift+Click to queue chained route"></canvas>
            <div class="caster-bar">
              <div><span class="caster-tag">CASTER //</span><span id="arena-caster-text">Broadcast live — ready for round start.</span></div>
              <span id="arena-round-banner" class="mono small text-acid"></span>
            </div>
            <div class="map-status-bar">
              <span>CLICK TO MOVE · RIGHT-CLICK TO QUEUE ROUTE · DROP/PICKUP GUNS &amp; C4</span>
              <div class="map-legend">
                <span><span class="leg-dot" style="background:#C5D65C;border:1px solid #fff"></span>YOU</span>
                <span><span class="leg-dot" style="background:#3B6BD6"></span>TEAM</span>
                <span><span class="leg-dot" style="background:#CC4B49"></span>ENEMY</span>
                <span><span class="leg-dot" style="background:#E5A53A"></span>C4</span>
              </div>
            </div>
            <div id="arena-round-timeline" class="round-timeline-strip"></div>
          </div>

          <div id="arena-tactics-slot" class="tactics-dock" style="margin-top:12px"></div>
        </div>

        <div class="arena-side">
          <div class="arena-side-card arena-side-dark">
            <div class="card-head" style="margin-bottom:8px;padding-bottom:6px">
              <div class="card-title" style="font-size:0.96rem">BROADCAST KILLFEED</div>
              <span id="arena-round-badge" class="sticker sticker-acid">R1 · T-SIDE</span>
            </div>
            <ul id="arena-killfeed" class="killfeed-list"></ul>
          </div>

          <div class="arena-side-card">
            <div class="card-head" style="margin-bottom:8px;padding-bottom:6px">
              <div class="card-title" style="font-size:0.96rem">LIVE 5v5 TELEMETRY</div>
              <span class="mono small muted">HP · K-D-A</span>
            </div>
            <div id="arena-roster-my" class="caster-roster-list"></div>
            <div style="height:8px"></div>
            <div id="arena-roster-opp" class="caster-roster-list"></div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function updateArenaControls() {
  const m = APP.liveMatch;
  if (!m) return;

  const scoreEl = $("arena-score");
  if (scoreEl) scoreEl.textContent = `${m.myScore} - ${m.oppScore}`;

  const rb = $("arena-round-badge");
  if (rb) rb.textContent = m.phase === "match_end" ? "FINAL" : `${m.inOvertime ? "OT " : ""}R${m.round} · ${m.mySide}-SIDE`;

  const casterEl = $("arena-caster-text");
  if (casterEl) casterEl.textContent = m.casterLine || "";

  const bannerEl = $("arena-round-banner");
  if (bannerEl) bannerEl.textContent = m.roundBanner || "";

  const tlEl = $("arena-round-timeline");
  if (tlEl) {
    const hist = m.roundHistory || [];
    if (!hist.length) {
      tlEl.innerHTML = `<span class="mono small muted">ROUND TIMELINE — WAITING FOR R1 RESULT...</span>`;
    } else {
      tlEl.innerHTML = hist.map((h) => {
        const sep = h.round === 13 ? `<span class="rt-half-sep">HALF</span>` : h.round === 25 ? `<span class="rt-half-sep">OT</span>` : "";
        return `${sep}<span class="rt-pill ${h.myWon ? "rt-win" : "rt-loss"}" title="R${h.round} (${h.myScore}-${h.oppScore}): ${escapeHtml(h.reason)}"><span>R${h.round}</span><span>${escapeHtml(h.code)}</span></span>`;
      }).join("");
    }
  }

  const sfxMuted = window.TacticalSFX ? window.TacticalSFX.isMuted() : true;
  const topCtrl = $("arena-top-controls");
  if (topCtrl) {
    if (m.phase === "match_end") {
      topCtrl.innerHTML = `
        <button class="btn btn-sm ${m.showHeatmap ? "btn-cobalt" : "btn-ink"}" onclick="APP.liveMatch.toggleHeatmap()">HEATMAP: ${m.showHeatmap ? "ON" : "OFF"}</button>
        <button class="btn btn-acid" onclick="exitTacticalMatch()">RETURN TO HUB &#9658;</button>
      `;
    } else {
      topCtrl.innerHTML = `
        <button class="btn btn-sm ${m.speed === 1 ? "btn-acid" : "btn-ink"}" onclick="APP.liveMatch.setSpeed(1)">1X</button>
        <button class="btn btn-sm ${m.speed === 2 ? "btn-acid" : "btn-ink"}" onclick="APP.liveMatch.setSpeed(2)">2X</button>
        ${m.phase === "live" ? `<button class="btn btn-sm ${m.paused ? "btn-vermilion" : "btn-ink"}" onclick="APP.liveMatch.togglePause()">${m.paused ? "RESUME &#9658;" : "PAUSE"}</button>` : ""}
        <button class="btn btn-sm btn-ink" ${m.timeoutsLeft <= 0 ? "disabled" : ""} onclick="APP.liveMatch.callTimeout()" title="Reset enemy anti-strat reads & boost team morale for 2 rounds">TIMEOUT (${m.timeoutsLeft})</button>
        <button class="btn btn-sm ${m.fogOfWar ? "btn-cobalt" : "btn-ink"}" onclick="APP.liveMatch.toggleFogOfWar()" title="Toggle between Caster X-Ray and Team Line-of-Sight Fog">${m.fogOfWar ? "FOG: LOS" : "X-RAY"}</button>
        <button class="btn btn-sm ${m.showHeatmap ? "btn-cobalt" : "btn-ink"}" onclick="APP.liveMatch.toggleHeatmap()" title="Show kill & death heatmap overlay">HEATMAP</button>
        <button class="btn btn-sm ${sfxMuted ? "btn-ink" : "btn-cobalt"}" onclick="toggleSfxMute()">${sfxMuted ? "SFX: OFF" : "SFX: ON"}</button>
        <button class="btn btn-sm ${m.autoPlay ? "btn-cobalt" : "btn-ink"}" onclick="APP.liveMatch.toggleAutoPlay()">AUTO: ${m.autoPlay ? "ON" : "OFF"}</button>
        <button class="btn btn-sm btn-ink" onclick="APP.liveMatch.simCurrentRound()">SIM RND</button>
        <button class="btn btn-sm btn-ink" onclick="APP.liveMatch.simToFinish()">SIM ALL</button>
      `;
    }
  }

  const tacSlot = $("arena-tactics-slot");
  if (tacSlot) {
    const isT = m.mySide === "T";
    const ld = m.getMyLoadout();
    const canBuy = m.phase === "pre_round";
    const weps = TacticalMatch.WEAPONS;
    const meAgent = m.agents.find((a) => a.isMe);
    const inv = (meAgent && meAgent.inv) || { smoke: 0, flash: 0, he: 0, molly: 0 };

    const canDropRifle = canBuy && ld.money >= weps.rifle.cost && m.ctx.friendlyRoster.some((p) => !p.isMe && (m.loadouts[p.id]?.weapon === "pistol" || m.loadouts[p.id]?.weapon === "deagle"));
    const canReqDrop = canBuy && (ld.weapon === "pistol" || ld.weapon === "deagle") && m.ctx.friendlyRoster.some((p) => !p.isMe && (m.loadouts[p.id]?.money || 0) >= 4800 && (m.loadouts[p.id]?.weapon === "rifle" || m.loadouts[p.id]?.weapon === "awp"));

    const liveOrdersHtml = m.phase === "live" && meAgent && meAgent.alive ? `
      <div class="live-order-bar">
        <span class="mono small" style="font-weight:800;color:var(--acid)">LIVE ORDERS:</span>
        <button type="button" class="btn btn-sm btn-ink" onclick="APP.liveMatch.setMyLiveOrder('hold')">HOLD ANGLE</button>
        <button type="button" class="btn btn-sm btn-cobalt" onclick="APP.liveMatch.setMyLiveOrder('cover')">TAKE COVER</button>
        <button type="button" class="btn btn-sm btn-danger" onclick="APP.liveMatch.setMyLiveOrder('save')">SAVE GUN</button>
        <span class="mono small muted" style="margin-left:auto">RIGHT-CLICK RADAR TO QUEUE WAYPOINTS</span>
      </div>
    ` : "";

    const nadeBarHtml = m.phase === "live" && meAgent && meAgent.alive ? `
      <div class="nade-throw-bar">
        <span class="mono small" style="font-weight:800">THROW UTILITY:</span>
        ${[
          { k: "smoke", lbl: "SMOKE", cnt: inv.smoke },
          { k: "flash", lbl: "FLASH", cnt: inv.flash },
          { k: "he",    lbl: "HE FRAG", cnt: inv.he },
          { k: "molly", lbl: isT ? "MOLLY" : "INCEND", cnt: inv.molly },
        ].map((g) => `
          <button type="button" class="btn btn-sm ${m.armedNade === g.k ? "btn-acid" : "btn-ink"}" ${g.cnt <= 0 ? "disabled" : ""} onclick="APP.liveMatch.armNade('${g.k}')">
            ${g.lbl} (${g.cnt})
          </button>
        `).join("")}
        ${m.armedNade ? `<span class="mono small" style="color:var(--vermilion);font-weight:800">CLICK RADAR TO THROW!</span>` : ""}
      </div>
    ` : "";

    const buyBarHtml = `
      <div class="buy-bar">
        <div class="buy-bar-head">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <span class="sticker sticker-acid">CASH: ${fmtMoney(ld.money)}</span>
            <span class="sticker sticker-cobalt">TEAM CALL: ${escapeHtml(m.myBuyCall || "FULL BUY")}</span>
            <span class="mono small">LOADOUT: <strong>${escapeHtml(weps[ld.weapon].name.toUpperCase())}</strong>${ld.armor ? " + ARMOR" : ""}${ld.util ? " + UTIL" : ""}</span>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${canDropRifle ? `<button type="button" class="btn btn-sm btn-acid" onclick="APP.liveMatch.dropRifleToTeammate()">DROP RIFLE ($2.7K)</button>` : ""}
            ${canReqDrop ? `<button type="button" class="btn btn-sm btn-cobalt" onclick="APP.liveMatch.requestDropForMe()">REQ DROP</button>` : ""}
            <button type="button" class="btn btn-sm ${m.autoBuy ? "btn-cobalt" : "btn-ink"}" onclick="APP.liveMatch.toggleAutoBuy()">AUTO-BUY: ${m.autoBuy ? "ON" : "OFF"}</button>
          </div>
        </div>
        <div class="buy-grid">
          ${["deagle", "smg", "rifle", "awp"].map((wk) => {
            const w = weps[wk];
            const owned = ld.weapon === wk;
            const disabled = !canBuy || owned || ld.money < w.cost;
            return `
              <button type="button" class="buy-btn ${owned ? "owned" : ""}" ${disabled ? "disabled" : ""} onclick="APP.liveMatch.buyForMe('${wk}')">
                <strong>${w.name}</strong>
                <span>${owned ? "EQUIPPED" : fmtMoney(w.cost)}</span>
              </button>`;
          }).join("")}
          <button type="button" class="buy-btn ${ld.armor ? "owned" : ""}" ${!canBuy || ld.armor || ld.money < TacticalMatch.ARMOR_COST ? "disabled" : ""} onclick="APP.liveMatch.buyForMe('armor')">
            <strong>Armor</strong>
            <span>${ld.armor ? "EQUIPPED" : fmtMoney(TacticalMatch.ARMOR_COST)}</span>
          </button>
          <button type="button" class="buy-btn ${ld.util ? "owned" : ""}" ${!canBuy || ld.util || ld.money < TacticalMatch.UTIL_COST ? "disabled" : ""} onclick="APP.liveMatch.buyForMe('util')">
            <strong>${isT ? "Full Util" : "Util + Kit"}</strong>
            <span>${ld.util ? "EQUIPPED" : fmtMoney(TacticalMatch.UTIL_COST)}</span>
          </button>
        </div>
      </div>
    `;

    const actionBtn =
      m.phase === "pre_round"
        ? `<button class="btn btn-acid" onclick="APP.liveMatch.startNextRound()">START ${m.inOvertime ? "OT " : ""}ROUND ${m.round} &#9658;</button>`
        : m.phase === "live"
          ? `<span class="sticker sticker-vermilion">${m.paused ? "PAUSED" : "LIVE · CLICK RADAR TO MOVE"}</span>`
          : `<span class="sticker sticker-ink">MATCH FINISHED</span>`;

    if (m.controlMode !== "captain") {
      const subText =
        m.controlMode === "joined_team"
          ? "YOUR TEAM'S IGL CALLS THE STRAT — YOU PLAY YOUR OWN ROLE"
          : "PUG TEAMMATES DO THEIR OWN THING — YOU CONTROL ONLY YOURSELF";
      tacSlot.innerHTML = `
        <div class="tactics-dock-head">
          <div>
            <strong style="font-family:var(--font-display);font-style:italic;text-transform:uppercase;font-size:1rem">
              YOUR PLAYER MOVE (${isT ? "T-SIDE" : "CT-SIDE"})
            </strong>
            <span class="mono small muted" style="margin-left:8px">${subText}</span>
          </div>
          ${actionBtn}
        </div>

        ${liveOrdersHtml}
        ${nadeBarHtml}
        ${buyBarHtml}
        ${m.commsLine ? `<div class="voice-bar">${escapeHtml(m.commsLine)}</div>` : ""}

        <div class="tactics-pills cols-4">
          ${TacticalMatch.SOLO_LANES.map(
            (ln) => `
            <button type="button" class="tactic-pill ${m.myLane === ln.key ? "selected" : ""}" onclick="APP.liveMatch.setMyLane('${ln.key}')">
              <strong>${escapeHtml(ln.label)}</strong>
              <span>${escapeHtml(ln.desc)}</span>
            </button>`
          ).join("")}
        </div>

        <div class="style-strip">
          <span class="mono small" style="font-weight:800">YOUR PLAYSTYLE:</span>
          <div class="style-pills">
            ${TacticalMatch.PERSONAL_STYLES.map(
              (s) => `
              <button type="button" class="style-pill ${m.personalStyle === s.key ? "selected" : ""}" title="${escapeHtml(s.desc)}" onclick="APP.liveMatch.setPersonalStyle('${s.key}')">
                ${escapeHtml(s.label)}
              </button>`
            ).join("")}
          </div>
        </div>
      `;
    } else {
      const list = isT ? TacticalMatch.T_TACTICS : TacticalMatch.CT_TACTICS;
      const curTac = m.getCurrentTactic();
      tacSlot.innerHTML = `
        <div class="tactics-dock-head">
          <div>
            <strong style="font-family:var(--font-display);font-style:italic;text-transform:uppercase;font-size:1rem">
              CAPTAIN PLAYBOOK // ${isT ? "ATTACK (T-SIDE)" : "DEFENSE (CT-SIDE)"}
            </strong>
            <span class="mono small muted" style="margin-left:8px">YOUR 5-MAN SQUAD EXECUTES YOUR CALL</span>
          </div>
          ${actionBtn}
        </div>

        ${liveOrdersHtml}
        ${nadeBarHtml}
        ${buyBarHtml}

        <div class="tactics-pills">
          ${list
            .map(
              (t) => `
              <button type="button" class="tactic-pill ${curTac === t.key ? "selected" : ""}" onclick="APP.liveMatch.setTeamTactic('${t.key}')">
                <strong>${escapeHtml(t.label)}</strong>
                <span>${escapeHtml(t.desc)}</span>
              </button>`
            )
            .join("")}
        </div>

        <div class="style-strip">
          <span class="mono small" style="font-weight:800">YOUR PLAYSTYLE:</span>
          <div class="style-pills">
            ${TacticalMatch.PERSONAL_STYLES.map(
              (s) => `
              <button type="button" class="style-pill ${m.personalStyle === s.key ? "selected" : ""}" title="${escapeHtml(s.desc)}" onclick="APP.liveMatch.setPersonalStyle('${s.key}')">
                ${escapeHtml(s.label)}
              </button>`
            ).join("")}
          </div>
        </div>
      `;
    }
  }

  const postSlot = $("arena-post-slot");
  if (postSlot) {
    if (APP.postMatchSummary) {
      const pm = APP.postMatchSummary;
      const won = pm.myScore > pm.oppScore;
      const mmrStr = pm.mmrDelta ? ` · MMR ${pm.mmrDelta > 0 ? "+" : ""}${pm.mmrDelta}` : "";
      postSlot.innerHTML = `
        <div class="post-match-card">
          <div>
            <div style="font-family:var(--font-display);font-style:italic;font-weight:700;font-size:1.25rem;text-transform:uppercase">
              ${won ? "VICTORY" : "DEFEAT"} ${pm.myScore} - ${pm.oppScore} · YOU: ${pm.myKills}/${pm.myDeaths}/${pm.myAssists} (${pm.myRating} RTG)
            </div>
            <div class="mono small" style="margin-top:3px">
              ${escapeHtml(pm.growthNote)}${escapeHtml(mmrStr)}${escapeHtml(pm.rankPromo || "")}${escapeHtml(pm.extraNote || "")}
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            ${
              pm.metPlayer && !pm.metAdded
                ? `<button class="btn btn-cobalt" onclick="addMetPlayerFromPostMatch('${pm.metPlayer.id}')">+ ADD ${escapeHtml(pm.metPlayer.handle)} (${escapeHtml(pm.metPlayer.role)})</button>`
                : ""
            }
            <button class="btn btn-ink" onclick="exitTacticalMatch()">RETURN TO HUB &#9658;</button>
          </div>
        </div>
      `;
    } else {
      postSlot.innerHTML = "";
    }
  }
}

function updateArenaSidebar() {
  const m = APP.liveMatch;
  if (!m) return;

  const casterEl = $("arena-caster-text");
  if (casterEl) casterEl.textContent = m.casterLine || "";

  const kf = $("arena-killfeed");
  if (kf) {
    kf.innerHTML = m.killfeed.length
      ? m.killfeed.map((ev) => `<li class="${ev.team === "opp" ? "opp-ev" : ""}">${escapeHtml(ev.text)}</li>`).join("")
      : `<li style="border-left-color:var(--acid);color:var(--dark-muted)">Waiting for opening contact...</li>`;
  }

  const myAgents = m.agents.filter((a) => a.team === "my");
  const oppAgents = m.agents.filter((a) => a.team === "opp");
  const pipsMy = $("arena-pips-my");
  const pipsOpp = $("arena-pips-opp");
  if (pipsMy) pipsMy.innerHTML = myAgents.map((a) => `<span class="alive-pip ${a.alive ? "" : "dead"}"></span>`).join("");
  if (pipsOpp) pipsOpp.innerHTML = oppAgents.map((a) => `<span class="alive-pip opp ${a.alive ? "" : "dead"}"></span>`).join("");

  const weps = TacticalMatch.WEAPONS;
  const renderRow = (a, isOpp) => {
    const st = m.stats[a.id] || { kills: 0, deaths: 0, assists: 0 };
    const ld = m.loadouts[a.id] || { money: 0, weapon: "pistol" };
    const wTag = (weps[a.weapon || ld.weapon] || weps.pistol).tag;
    const hp = a.alive ? Math.max(0, Math.round(a.hp)) : 0;
    const ap = a.alive ? Math.max(0, Math.round(a.armor || 0)) : 0;
    return `
      <div class="caster-player-row ${a.isMe ? "is-me" : ""} ${isOpp ? "opp-row" : ""} ${a.alive ? "" : "is-dead"}">
        <span class="cpr-num">${a.num}</span>
        <div>
          <div style="display:flex;justify-content:space-between;gap:4px;align-items:center">
            <strong>${escapeHtml(a.handle)}</strong>
            <span class="mono" style="font-size:0.62rem;opacity:0.85">${a.alive ? `${hp}HP${ap > 0 ? `·${ap}AP` : ""}` : "DEAD"}</span>
            <span class="wep-tag ${wTag === "AWP" ? "wep-awp" : ""}">${wTag}</span>
          </div>
          <div class="cpr-hp-track"><div class="cpr-hp-fill" style="width:${hp}%"></div></div>
        </div>
        <div style="text-align:right">
          <div style="font-weight:800">${st.kills}-${st.deaths}-${st.assists}</div>
          <div class="muted" style="font-size:0.62rem">${fmtMoney(ld.money)}</div>
        </div>
      </div>`;
  };

  const rMy = $("arena-roster-my");
  const rOpp = $("arena-roster-opp");
  if (rMy) rMy.innerHTML = myAgents.map((a) => renderRow(a, false)).join("");
  if (rOpp) rOpp.innerHTML = oppAgents.map((a) => renderRow(a, true)).join("");
}

/* ---------- Action Dispatcher ---------- */

function runAction(action, params = {}) {
  closeAllMenus();
  const c = APP.career;
  if (!c) return;

  if (action === "play_practice") return launchTacticalMatch(params.use_stack ? "stack" : "solo");
  if (action === "play_tryout") return launchTacticalMatch("tryout", params.team_id);
  if (action === "play_team_matchday") return params.skip_veto ? launchTacticalMatch("team_league") : openMapVeto("team_league");
  if (action === "play_cup_match") return params.skip_veto ? launchTacticalMatch("cup_match") : openMapVeto("cup_match");

  let res = { ok: false, message: "Unknown action." };
  if (action === "train_drill") res = CareerEngine.runTrainingDrill(c, params.drill, APP.selectedIntensity, params.bonus_mult || 1.0);
  else if (action === "daily") res = CareerEngine.runDailyActivity(c, params.kind);
  else if (action === "set_job") res = CareerEngine.setJob(c, params.job);
  else if (action === "work_shift") res = CareerEngine.workJobShift(c, params.job);
  else if (action === "rent_housing") res = CareerEngine.rentHousing(c, params.house);
  else if (action === "buy_gear") res = CareerEngine.buyGearUpgrade(c, params.slot, params.tier);
  else if (action === "pay_debt") res = CareerEngine.payDebt(c);
  else if (action === "accept_offer") res = CareerEngine.acceptOrgOffer(c, params.offer_id);
  else if (action === "promote_reserve") res = CareerEngine.promoteFromReserve(c);
  else if (action === "recruit_reserve") res = CareerEngine.recruitReservePlayer(c, params.player_id);
  else if (action === "swap_reserve") res = CareerEngine.swapReserveStarter(c, params.reserve_id);
  else if (action === "remove_reserve") res = CareerEngine.removeReservePlayer(c, params.reserve_id);
  else if (action === "train_skill") res = CareerEngine.trainSpecificSkill(c, params.category, params.key);
  else if (action === "like_post") res = CareerEngine.toggleLikePost(c, params.post_id);
  else if (action === "reply_post") res = CareerEngine.replyToPost(c, params.post_id, params.text);
  else if (action === "create_post") res = CareerEngine.createPlayerPost(c, params.text);
  else if (action === "advance_brackets") res = CareerEngine.advanceCircuitBrackets(c);
  else if (action === "induct_hof") res = CareerEngine.inductIntoHof(c);
  else if (action === "scout_lfg") res = CareerEngine.scoutLfg(c);
  else if (action === "add_friend") res = CareerEngine.addFriend(c, params.player_id);
  else if (action === "toggle_stack") res = CareerEngine.toggleStack(c, params.friend_id);
  else if (action === "remove_friend") res = CareerEngine.removeFriend(c, params.friend_id);
  else if (action === "start_team") res = CareerEngine.startTeam(c, params.team_name, params.team_tag);
  else if (action === "leave_team") res = CareerEngine.leaveTeam(c);
  else if (action === "start_cup") res = CareerEngine.startLocalCup(c, params.tier || null);
  else if (action === "close_cup") res = CareerEngine.closeCup(c);
  else if (action === "watch_event") res = CareerEngine.watchEvent(c, params.event_id, params.attend_lan, params.pick_side);

  APP.standings = CareerEngine.getStandings(APP.career);
  APP.hasSave = CareerEngine.hasSave();
  if (res.message) showToast(res.message, !res.ok);
  render();
  if (res.live_event) startLiveBroadcast(res.live_event);
  return res;
}

/* ---------- Full Player Skillset & Org Main/Reserve Roster Inspectors ---------- */

function findPlayerAnywhere(playerId) {
  const c = APP.career;
  if (!c) return null;
  if (playerId === "me" || playerId === c.player.id) return { player: c.player, isMe: true, teamLabel: c.team ? `${c.team.name} [${c.team.tag}]` : "Free Agent" };
  const hof = (window.WorldScene?.HALL_OF_FAME || []).find((h) => h.id === playerId);
  if (hof) return { player: hof, isHof: true, teamLabel: `HALL OF FAME · ${hof.teams}` };
  const fromList = [
    ...(c.friends || []),
    ...(c.recent_players || []),
    ...((c.team && c.team.teammates) || []),
    ...((c.team && c.team.reserve_roster) || []),
    ...((c.team && c.team.org_main_roster) || []),
  ].find((x) => x.id === playerId);
  if (fromList) return { player: fromList, teamLabel: c.team ? `${c.team.name}` : "Local Scene" };
  for (const org of (c.world_orgs || [])) {
    const m = (org.main_roster || []).find((x) => x.id === playerId);
    if (m) return { player: m, teamLabel: `${org.name} [${org.tag}] · MAIN ROSTER` };
    const r = (org.reserve_roster || []).find((x) => x.id === playerId);
    if (r) return { player: r, teamLabel: `${org.reserve_name || org.name} [${org.reserve_tag || org.tag}] · RESERVE SQUAD` };
  }
  for (const lt of (c.local_teams || [])) {
    const lm = (lt.roster || []).find((x) => x.id === playerId);
    if (lm) return { player: lm, teamLabel: `${lt.name} [${lt.tag}]` };
  }
  return null;
}

function renderSkillRowsHtml(entries, vals) {
  return entries.map((e) => {
    const v = Math.round(vals[e.key] || 50);
    const cls = v >= 80 ? "elite" : v >= 66 ? "high" : "";
    return `
      <div class="skill-row">
        <span>${escapeHtml(e.label)}</span>
        <div class="skill-track"><div class="skill-fill ${cls}" style="width:${Math.min(100, v)}%"></div></div>
        <span style="text-align:right">${v}</span>
      </div>`;
  }).join("");
}

function openPlayerProfile(playerId) {
  const found = findPlayerAnywhere(playerId);
  if (!found || !window.WorldScene) return;
  const { player: pl, isMe, isHof, teamLabel } = found;
  const sk = WorldScene.ensurePlayerSkills(pl);
  const st = isMe
    ? {
        rating: pl.matches_played > 0 ? Number((0.75 + pl.kd_ratio * 0.34 + (pl.matches_won / Math.max(1, pl.matches_played)) * 0.12).toFixed(2)) : 1.00,
        kd: pl.kd_ratio.toFixed(2),
        adr: pl.matches_played > 0 ? (55 + pl.kd_ratio * 22).toFixed(1) : "70.0",
        maps: pl.matches_played,
      }
    : isHof
      ? { rating: pl.career_rating, kd: pl.career_kd, adr: pl.career_adr, maps: `${pl.majors} MAJORS · ${pl.lan_trophies} LANS` }
      : (pl.season_stats || WorldScene.buildSeasonStatsForPlayer(pl, 2));

  const html = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px;padding:12px;background:var(--ink);color:var(--chalk);border:2px solid var(--ink)">
      <div>
        <div class="mono small text-acid">${escapeHtml(teamLabel)}${isHof ? ` · ERA ${escapeHtml(pl.era)}` : ""}</div>
        <div style="font-family:var(--font-display);font-style:italic;font-weight:700;font-size:1.5rem;text-transform:uppercase">${escapeHtml(pl.handle)} <span class="sticker sticker-cobalt" style="vertical-align:middle">${escapeHtml(pl.role)}</span></div>
        ${pl.bio ? `<p class="small muted-dark" style="margin-top:4px">${escapeHtml(pl.bio)}</p>` : ""}
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">
          ${(sk.styles || []).map((s) => `<span class="sticker sticker-acid" style="font-size:0.64rem">&#9733; ${escapeHtml(s)}</span>`).join("")}
        </div>
      </div>
      <div style="text-align:right">
        <div class="mono small muted-dark">${isHof ? "PEAK OVR" : "OVERALL"}</div>
        <div style="font-family:var(--font-jersey);font-size:3rem;line-height:0.9;color:var(--acid)">${isHof ? pl.peak_ovr : pl.overall}</div>
      </div>
    </div>

    <div class="solo-mini-kpis" style="grid-template-columns:repeat(4,1fr);margin-bottom:12px">
      <div class="solo-kpi-box"><span>RATING 2.0</span><strong>${st.rating}</strong></div>
      <div class="solo-kpi-box"><span>K/D RATIO</span><strong>${st.kd}</strong></div>
      <div class="solo-kpi-box"><span>AVG ADR</span><strong>${st.adr}</strong></div>
      <div class="solo-kpi-box"><span>${isHof ? "TROPHIES" : "MAPS"}</span><strong>${st.maps}</strong></div>
    </div>

    <div class="skillset-grid">
      <div class="skillset-box">
        <div class="skillset-box-title">WEAPON MASTERY</div>
        ${renderSkillRowsHtml(WorldScene.WEAPON_KEYS, sk.weapons)}
      </div>
      <div class="skillset-box">
        <div class="skillset-box-title">MAP PROFICIENCY</div>
        ${renderSkillRowsHtml(WorldScene.MAP_KEYS, sk.maps)}
      </div>
      <div class="skillset-box">
        <div class="skillset-box-title">TACTICAL &amp; GAME IQ</div>
        ${renderSkillRowsHtml(WorldScene.TACTIC_IQ_KEYS, sk.tactics)}
      </div>
    </div>
  `;
  openDrawer(`PLAYER SKILLSET // ${pl.handle.toUpperCase()}`, html, true);
}

function openOrgRosterDrawer(orgId) {
  const c = APP.career;
  const org = (c.world_orgs || []).find((o) => o.id === orgId);
  if (!org) return;
  const renderList = (arr) => arr.map((m) => `
    <div class="tactic-card clickable-row" style="margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;gap:8px" onclick="openPlayerProfile('${m.id}')">
      <div>
        <strong>${escapeHtml(m.handle)}</strong>
        <span class="sticker sticker-cobalt" style="font-size:0.62rem;margin-left:4px">${escapeHtml(m.role)}</span>
        <span class="mono small muted" style="margin-left:6px">AGE ${m.age} · RTG ${m.season_stats?.rating || "1.05"}</span>
      </div>
      <span class="sticker sticker-acid">OVR ${m.overall}</span>
    </div>
  `).join("");

  const html = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px">
      <div>
        <div class="mono small text-cobalt">${escapeHtml(org.handle)} · ${org.followers.toLocaleString()} FOLLOWERS · TIER ${org.tier}</div>
        <div class="mono small muted">RECORD: ${org.wins}W-${org.losses}L · ${org.points} WORLD PTS · ${org.trophies} TROPHIES</div>
      </div>
      <span class="sticker sticker-ink">CLICK ANY PLAYER FOR FULL SKILLSET</span>
    </div>
    <div class="grid-2" style="margin-bottom:0">
      <div>
        <div class="section-label">MAIN ROSTER (${org.main_ovr} OVR)</div>
        ${renderList(org.main_roster || [])}
      </div>
      <div>
        <div class="section-label">${org.has_reserve ? `${escapeHtml(org.reserve_name)} [${escapeHtml(org.reserve_tag)}] (${org.reserve_ovr} OVR)` : "NO ACADEMY / RESERVE TEAM"}</div>
        ${org.has_reserve && org.reserve_roster?.length ? renderList(org.reserve_roster) : `<p class="muted small mono">This regional org runs a single 5-man roster without an academy reserve squad.</p>`}
      </div>
    </div>
  `;
  openDrawer(`${org.name.toUpperCase()} [${org.tag}] // ORG ROSTERS`, html, true);
}

/* ---------- Creation Modal ---------- */

function renderCreationPickers() {
  const roles = APP.meta.roles;
  const traits = Object.values(APP.meta.traits);

  $("role-picker").innerHTML = roles
    .map((r) => `<button type="button" class="role-chip ${APP.selectedRole === r ? "selected" : ""}" data-role="${r}">${escapeHtml(r)}</button>`)
    .join("");
  $("role-picker").querySelectorAll(".role-chip").forEach((el) => {
    el.onclick = () => { APP.selectedRole = el.dataset.role; renderCreationPickers(); };
  });

  $("trait-picker").innerHTML = traits
    .map(
      (t) => `
      <div class="trait-card ${APP.selectedTrait === t.key ? "selected" : ""}" data-trait="${t.key}">
        <span class="sticker sticker-ink" style="font-size:0.64rem">${escapeHtml(t.tag)}</span>
        <div class="trait-card-title">${escapeHtml(t.name)}</div>
        <p class="muted small">${escapeHtml(t.desc)}</p>
      </div>`
    )
    .join("");
  $("trait-picker").querySelectorAll(".trait-card").forEach((el) => {
    el.onclick = () => { APP.selectedTrait = el.dataset.trait; renderCreationPickers(); };
  });
}

function openStartModal(allowCancel = false, forceForm = false) {
  $("start-modal").classList.remove("hidden");
  renderCreationPickers();
  const showMenu = !allowCancel && APP.hasSave && !forceForm;
  $("start-menu-step").classList.toggle("hidden", !showMenu);
  $("new-player-step").classList.toggle("hidden", showMenu);
  $("btn-back-to-menu").classList.toggle("hidden", allowCancel || !APP.hasSave);
  $("btn-cancel-start").classList.toggle("hidden", !allowCancel);
}

/* ---------- Shared Components ---------- */

function renderJerseyCard(member, { isMe = false, showActions = false, isCaptain = false } = {}) {
  const stamColor = member.stamina < 40 ? "#CC4B49" : member.stamina < 70 ? "#C98A2E" : "#1C1D22";
  const morColor = member.morale < 45 ? "#CC4B49" : "#365BB5";
  const topRight = isMe ? `YOU · AGE ${member.age}` : member.in_stack ? `BOND ${member.bond || 45}` : `RESERVE`;
  const pid = isMe ? "me" : member.id;
  return `
    <div class="jersey-card clickable ${isMe ? "star-card" : ""} ${!isMe && !member.in_stack ? "bench-card" : ""}" onclick="if(!event.target.closest('button')) openPlayerProfile('${pid}')" title="Click to inspect full skillset (Weapons, Maps, Tactical IQ)">
      <div>
        <div class="jersey-top">
          <span class="jersey-ovr-label">OVR</span>
          <span class="jersey-pot-pill">${escapeHtml(topRight)}</span>
        </div>
        <div class="jersey-num-wrap">
          <span class="jersey-num">${member.overall}</span>
        </div>
        <div class="jersey-role-wrap">
          <span class="role-sticker">${escapeHtml(member.role)}</span>
        </div>
        <div class="jersey-handle" title="${escapeHtml(member.handle)}">${escapeHtml(member.handle)}</div>
        <div class="jersey-meta">AGE ${member.age} · POT ${member.potential || 80}</div>
      </div>

      <div>
        <div class="jersey-bars">
          <div class="mini-gauge">
            STA ${member.stamina}%
            <div class="mini-gauge-track"><div class="mini-gauge-fill" style="width:${member.stamina}%;background:${stamColor}"></div></div>
          </div>
          <div class="mini-gauge">
            MOR ${member.morale}%
            <div class="mini-gauge-track"><div class="mini-gauge-fill" style="width:${member.morale}%;background:${morColor}"></div></div>
          </div>
        </div>
        ${
          showActions && !isMe
            ? `
            <div class="jersey-substats">
              <div><span>AIM</span><strong>${member.aim}</strong></div>
              <div><span>SENS</span><strong>${member.sense}</strong></div>
              <div><span>TEAM</span><strong>${member.teamwork}</strong></div>
            </div>
            <div class="jersey-actions">
              <button class="btn btn-sm ${member.in_stack ? "" : "btn-acid"}" onclick="runAction('toggle_stack',{friend_id:'${member.id}'})">${member.in_stack ? (isCaptain ? "BENCH" : "LEAVE") : (isCaptain ? "START" : "STACK")}</button>
              ${!member.in_stack ? `<button class="btn btn-sm btn-danger" onclick="runAction('remove_friend',{friend_id:'${member.id}'})">DROP</button>` : ""}
            </div>`
            : ""
        }
      </div>
    </div>
  `;
}

function renderMatchRecapHtml(m) {
  if (!m) return `<p class="muted small mono">NO MATCHES PLAYED YET.</p>`;
  const mmrText = m.mmr_delta ? ` · MMR ${m.mmr_delta > 0 ? "+" : ""}${m.mmr_delta} (${m.rank_name})` : "";
  return `
    <div class="match-banner">
      <div>
        <div class="match-context">${escapeHtml(m.mode)} · ${escapeHtml(m.map_name)}</div>
        <div class="match-vs">${escapeHtml(m.my_name)} [${escapeHtml(m.my_tag)}] VS ${escapeHtml(m.opp_name)} [${escapeHtml(m.opp_tag)}]</div>
        <div class="small muted-dark mono">YOU: ${m.kills}/${m.deaths}/${m.assists} · ${m.adr} ADR · <strong class="text-acid">${m.rating} RTG</strong>${escapeHtml(mmrText)}</div>
      </div>
      <div style="text-align:right;flex-shrink:0">
        <div class="match-score ${m.won ? "win" : "loss"}">${m.my_score} - ${m.opp_score}</div>
        <span class="sticker ${m.won ? "sticker-acid" : "sticker-vermilion"}">${m.won ? "VICTORY" : "DEFEAT"}</span>
      </div>
    </div>
    <div class="mono small muted" style="margin-bottom:10px">${escapeHtml(m.growth_note)}</div>
    <ul class="highlights-list">
      ${m.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}
    </ul>
  `;
}

function openJournalDrawer() {
  const c = APP.career;
  const html = `
    <div style="margin-bottom:14px">
      <div class="section-label">TROPHIES (${c.trophies.length})</div>
      ${
        c.trophies.length
          ? `<div style="display:flex;flex-wrap:wrap;gap:8px">${c.trophies.map((t) => `<span class="sticker sticker-acid">&#9733; ${escapeHtml(t)}</span>`).join("")}</div>`
          : `<p class="muted small mono">NO TROPHIES YET — JOIN OR START A LOCAL TEAM AND WIN THE LOCAL LAN OPEN.</p>`
      }
    </div>
    <div class="section-label">CAREER TIMELINE</div>
    <ul class="feed-list">
      ${[...c.journal].reverse().slice(0, 25).map((j) => `<li>${escapeHtml(j)}</li>`).join("")}
    </ul>
  `;
  openDrawer("CAREER JOURNAL & TROPHIES", html);
}

function openMatchDrawer() {
  openDrawer("LATEST MATCH RECAP", renderMatchRecapHtml(APP.career?.last_match));
}

/* ---------- Header ---------- */

function renderHeader() {
  const c = APP.career;
  const p = c.player;
  const isTeam = c.stage === "team" && c.team;
  const tierCfg = APP.meta.tiers[c.career_tier || 1] || APP.meta.tiers[1];
  const clockStr = CareerEngine.formatClock(c.hour);
  const isLate = (c.hour || 8) >= 23 || (c.hour || 8) < 6;

  $("hdr-badge").textContent = isTeam ? c.team.tag : `${p.age}`;
  $("hdr-title").textContent = isTeam ? c.team.name : p.handle;
  $("hdr-time").textContent = `DAY ${pad2(c.day)} · WK ${pad2(c.week)} · ${c.day_of_week} · AGE ${p.age}`;
  $("hdr-rank").textContent = isTeam
    ? `TIER ${c.career_tier || 1} · ${c.team.ownership === "founded" ? "CAPTAIN" : "PRO ROSTER"}`
    : `TIER ${c.career_tier || 1} · ${c.local_status.toUpperCase()} · ${p.rank_name.toUpperCase()}`;

  const clk = $("hdr-clock");
  if (clk) {
    clk.textContent = clockStr;
    clk.className = `tele-val ${isLate ? "tele-warn" : "tele-acid"}`;
  }
  $("hdr-cash").textContent = fmtMoney(c.cash);
  $("hdr-fans").textContent = c.fans;

  const sfxBtn = $("btn-hdr-sfx");
  if (sfxBtn && window.TacticalSFX) {
    sfxBtn.textContent = window.TacticalSFX.isMuted() ? "SFX: OFF" : "SFX: ON";
  }

  $("menu-age-pot").textContent = `${p.age} · POT ${p.potential}`;
  $("menu-kd").textContent = p.kd_ratio.toFixed(2);
  $("menu-hype").textContent = `${c.local_status} (${tierCfg.name})`;

  $("nav-teams-btn").innerHTML = isTeam
    ? `<span class="nav-idx">03</span> MY TEAM &amp; HOUSE`
    : `<span class="nav-idx">03</span> TEAMS &amp; HOUSE`;
}

/* ---------- 24-Hour Day Clock, Jobs & Weekly Bills Strip ---------- */

function renderLifeSimStrip(c) {
  const h = c.hour || 8;
  const clockStr = CareerEngine.formatClock(h);
  const awakeHrs = h >= 8 ? h - 8 : h + 16; // Hours elapsed since 08:00 wake-up
  const pctDay = Math.min(100, Math.max(4, Math.round((awakeHrs / 18) * 100)));
  const isLate = h >= 23 || h < 6;

  const jobs = Object.values(APP.meta.jobs);
  const curJob = APP.meta.jobs[c.job || "konbini"] || jobs[0];
  const bills = CareerEngine.getWeeklyBillInfo(c);
  const house = APP.meta.housing[c.housing || "parents_room"] || APP.meta.housing.parents_room;

  return `
    <div class="life-sim-strip">
      <div class="life-card life-card-dark">
        <div>
          <div class="life-card-head">
            <span class="life-card-title">24H DAILY CLOCK // DAY ${c.day}</span>
            <span class="sticker ${isLate ? "sticker-vermilion" : "sticker-acid"}">${clockStr}${isLate ? " · LATE!" : ""}</span>
          </div>
          <div style="margin-top:8px">
            <div class="day-clock-track"><div class="day-clock-fill" style="width:${pctDay}%"></div></div>
            <div class="day-clock-ticks"><span>08:00</span><span>14:00</span><span>20:00</span><span>02:00</span></div>
          </div>
          <div class="mono small muted-dark" style="margin-top:5px">
            ${isLate ? "Past 23:00 — sleep before 02:00 or you'll crash with heavy fatigue!" : `Awake ${awakeHrs}h · Sleep restores +${house.sleepSta} STA at ${escapeHtml(house.name)}`}
          </div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button class="btn btn-sm btn-acid" style="flex:1" onclick="runAction('daily',{kind:'sleep'})">SLEEP &#9790; (&#8594; 08:00)</button>
          <button class="btn btn-sm btn-ink" onclick="runAction('daily',{kind:'rest'})">NAP 2H (+24 STA)</button>
        </div>
      </div>

      <div class="life-card">
        <div>
          <div class="life-card-head">
            <span class="life-card-title">DAY JOB &amp; INCOME</span>
            <span class="sticker sticker-cobalt">${curJob.hours}H · $${curJob.pay}+</span>
          </div>
          <div class="job-row-controls" style="margin-top:8px">
            <select class="job-select" aria-label="Choose part-time job" onchange="runAction('set_job',{job:this.value})">
              ${jobs.map((j) => `<option value="${j.key}" ${j.key === curJob.key ? "selected" : ""}>${escapeHtml(j.name)} (${j.hours}h · $${j.pay}+)</option>`).join("")}
            </select>
          </div>
          <div class="small muted" style="margin-top:5px">${escapeHtml(curJob.desc)} (-${curJob.sta} STA)</div>
        </div>
        <button class="btn btn-sm btn-ink" style="width:100%" onclick="runAction('work_shift',{job:'${curJob.key}'})">
          WORK ${curJob.hours}H SHIFT (+$${curJob.pay}+ · -${curJob.sta} STA) &#9658;
        </button>
      </div>

      <div class="life-card">
        <div>
          <div class="life-card-head">
            <span class="life-card-title">HOUSE &amp; WEEKLY BILLS</span>
            <span class="sticker ${c.debt > 0 ? "sticker-vermilion" : bills.isOrgSponsored ? "sticker-acid" : "sticker-ink"}">
              ${c.debt > 0 ? `DEBT $${c.debt}` : bills.isOrgSponsored ? "ORG PAID" : `DUE IN ${bills.daysUntilBill}D`}
            </span>
          </div>
          <div class="mono small" style="margin-top:7px">
            <div>HOME: <strong>${escapeHtml(house.name)}</strong></div>
            <div>BILLS: <strong>${bills.isOrgSponsored ? "$0/wk (Sponsored!)" : `${fmtMoney(bills.totalBill)}/wk`}</strong>${bills.salary > 0 ? ` · SALARY: <strong class="text-cobalt">+${fmtMoney(bills.salary)}/wk</strong>` : ""}</div>
            ${c.debt > 0 ? `<div style="color:var(--vermilion);font-weight:800;margin-top:2px">OVERDUE BILLS: ${fmtMoney(c.debt)} (-morale weekly!)</div>` : ""}
          </div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          ${c.debt > 0 ? `<button class="btn btn-sm btn-danger" style="flex:1" onclick="runAction('pay_debt')">PAY DEBT</button>` : ""}
          <button class="btn btn-sm btn-cobalt" style="flex:1" onclick="APP.teamsSubTab='house';switchTab('teams');renderTeams();">TEAM HOUSES &#9658;</button>
        </div>
      </div>
    </div>
  `;
}

/* ---------- Tab 01: HOME ---------- */

function renderHome() {
  const c = APP.career;
  const p = c.player;
  const isTeam = c.stage === "team" && c.team;
  const mates = CareerEngine.getActiveTeammates(c);
  const lm = c.last_match;
  const perks = c.training?.perks || [];
  const lifeStrip = renderLifeSimStrip(c);

  if (!isTeam) {
    const stack = c.friends.filter((f) => f.in_stack);
    const stamClass = p.stamina < 40 ? "stat-fill-vermilion" : "stat-fill-lg";
    $("tab-home").innerHTML = `
      <div class="next-up-bar">
        <div>
          <div class="next-up-kicker">DAY ${c.day} · ${CareerEngine.formatClock(c.hour)} · ${escapeHtml(c.local_status)} · TIER ${c.career_tier || 1}</div>
          <div class="next-up-title">
            ${
              stack.length >= 4
                ? "5-STACK FULL — START YOUR LOCAL TEAM OR TRY OUT!"
                : stack.length > 0
                  ? `${stack.length + 1}-STACK READY (${stack.map((f) => escapeHtml(f.handle)).join(", ")})`
                  : "GRIND SOLO MATCHES, PAY WEEKLY BILLS & GET ON A TEAM"
            }
          </div>
          <div class="next-up-sub">
            OVR ${p.overall} · ${escapeHtml(p.rank_name)} (${p.mmr} MMR) · STREAK ${c.training.streak}D · STAMINA ${p.stamina}% · MATCH TAKES 2H
          </div>
        </div>
        <div class="next-up-actions">
          ${
            stack.length > 0
              ? `<button class="btn btn-acid" onclick="runAction('play_practice',{use_stack:true})">PLAY ${stack.length + 1}-STACK (2H) &#9658;</button>
                 <button class="btn" onclick="runAction('play_practice',{use_stack:false})">SOLO MATCH (2H)</button>`
              : `<button class="btn btn-acid" onclick="runAction('play_practice',{use_stack:false})">PLAY SOLO MATCH (2H) &#9658;</button>`
          }
          <button class="btn btn-cobalt" onclick="switchTab('training')">TRAINING &amp; GEAR</button>
          <div class="dropdown-wrap">
            <button type="button" class="btn btn-ink" id="btn-life-menu" onclick="toggleDropdown('life-menu-panel', this)" aria-expanded="false">MORE &#9662;</button>
            <div class="dropdown-menu dropdown-menu-right hidden" id="life-menu-panel">
              <div class="dropdown-head">DAILY LIFE</div>
              <button type="button" class="dropdown-item" onclick="runAction('daily',{kind:'rest'})">
                <span>Power Nap &amp; Reset (2h)<span class="dropdown-item-sub">+24 Stamina, +10 Morale, clears drill fatigue</span></span>
                <span class="mono small">2H</span>
              </button>
              <button type="button" class="dropdown-item" onclick="runAction('daily',{kind:'sleep'})">
                <span>Sleep to Next Morning<span class="dropdown-item-sub">Advance to 08:00 next day &amp; recover Stamina</span></span>
                <span class="mono small">08:00</span>
              </button>
              <button type="button" class="dropdown-item" onclick="runAction('work_shift')">
                <span>Work Active Job Shift<span class="dropdown-item-sub">Earn cash to pay bills &amp; buy PC gear</span></span>
                <span class="mono small">+CASH</span>
              </button>
              <div class="dropdown-sep"></div>
              <button type="button" class="dropdown-item" onclick="switchTab('teams')">Teams, Offers &amp; Houses &#9658;</button>
              <button type="button" class="dropdown-item" onclick="switchTab('events')">Watch Live Pro Events &#9658;</button>
            </div>
          </div>
        </div>
      </div>

      ${lifeStrip}

      <div class="hub-stage-grid">
        <div class="card card-chamfer halftone-corner" style="margin-bottom:0">
          <div class="card-head">
            <div>
              <div class="card-title">${escapeHtml(p.handle)} // LOCAL PROSPECT</div>
              <div class="card-sub">AGE ${p.age} · ${escapeHtml(p.role).toUpperCase()} · ${escapeHtml(APP.meta.traits[p.trait]?.name || "")}</div>
            </div>
            <span class="sticker sticker-cobalt">${escapeHtml(p.rank_name)}</span>
          </div>

          <div class="player-hero-layout">
            ${renderJerseyCard(p, { isMe: true, showActions: false })}
            <div class="player-stats-panel">
              <div style="display:flex;flex-direction:column;gap:10px">
                <div>
                  <div class="stat-bar-row"><span>AIM</span><div class="stat-track-lg"><div class="stat-fill-lg" style="width:${p.aim}%"></div></div><span style="text-align:right">${p.aim}</span></div>
                  <div class="xp-mini-track" title="AIM XP: ${p.xp.aim}/${CareerEngine.xpNeededForStat(p.aim)}"><div class="xp-mini-fill" style="width:${Math.min(100, Math.round((p.xp.aim / CareerEngine.xpNeededForStat(p.aim)) * 100))}%"></div></div>
                </div>
                <div>
                  <div class="stat-bar-row"><span>SENSE</span><div class="stat-track-lg"><div class="stat-fill-lg stat-fill-cobalt" style="width:${p.sense}%"></div></div><span style="text-align:right">${p.sense}</span></div>
                  <div class="xp-mini-track" title="SENSE XP: ${p.xp.sense}/${CareerEngine.xpNeededForStat(p.sense)}"><div class="xp-mini-fill" style="width:${Math.min(100, Math.round((p.xp.sense / CareerEngine.xpNeededForStat(p.sense)) * 100))}%"></div></div>
                </div>
                <div>
                  <div class="stat-bar-row"><span>TEAM</span><div class="stat-track-lg"><div class="stat-fill-lg" style="width:${p.teamwork}%"></div></div><span style="text-align:right">${p.teamwork}</span></div>
                  <div class="xp-mini-track" title="TEAM XP: ${p.xp.teamwork}/${CareerEngine.xpNeededForStat(p.teamwork)}"><div class="xp-mini-fill" style="width:${Math.min(100, Math.round((p.xp.teamwork / CareerEngine.xpNeededForStat(p.teamwork)) * 100))}%"></div></div>
                </div>
                <div class="stat-bar-row"><span>STAMINA</span><div class="stat-track-lg"><div class="stat-fill-lg ${stamClass}" style="width:${p.stamina}%"></div></div><span style="text-align:right">${p.stamina}%</span></div>
              </div>

              ${
                perks.length
                  ? `<div style="display:flex;flex-wrap:wrap;gap:6px">${perks.map((pk) => `<span class="sticker sticker-acid">&#9733; ${escapeHtml(pk)}</span>`).join("")}</div>`
                  : `<div class="mono small muted">COMPLETE 6 DRILLS IN ANY TRACK TO UNLOCK SKILL PERKS</div>`
              }

              <div class="solo-mini-kpis">
                <div class="solo-kpi-box"><span>RECORD</span><strong>${p.matches_won}W - ${p.matches_played - p.matches_won}L</strong></div>
                <div class="solo-kpi-box"><span>K/D</span><strong>${p.kd_ratio.toFixed(2)}</strong></div>
                <div class="solo-kpi-box"><span>PRACTICE CAP</span><strong>${CareerEngine.getPracticeCap(c)} OVR</strong></div>
              </div>
              ${window.WorldScene ? `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:7px 10px;background:var(--chalk-dim);border:1.5px solid var(--ink)">
                  <span class="mono small">BEST GUN: <strong>${escapeHtml(WorldScene.getBestWeaponLabel(p).label)} (${WorldScene.getBestWeaponLabel(p).value})</strong> · BEST MAP: <strong>${escapeHtml(WorldScene.getBestMapLabel(p).label)} (${WorldScene.getBestMapLabel(p).value}%)</strong></span>
                  <button class="btn btn-sm btn-ink" onclick="openPlayerProfile('me')">FULL SKILLSET &#9658;</button>
                </div>` : ""}
            </div>
          </div>
        </div>

        <aside class="standings-tower">
          <div class="standings-tower-head">
            <div class="standings-tower-title">ROAD TO<br/>PRO</div>
            <div class="standings-tower-sub"><div>TIER ${c.career_tier || 1}/4</div><div>DAY ${c.day}</div></div>
          </div>
          <div class="milestone-list">
            ${c.milestones
              .map(
                (ms) => `
                <div class="milestone-row ${ms.done ? "done" : ""}">
                  <span class="ms-box">${ms.done ? "&#10003;" : ""}</span>
                  <span>${escapeHtml(ms.label)}</span>
                </div>`
              )
              .join("")}
          </div>
          <div style="margin-top:10px">
            <button class="btn btn-ink btn-sm" style="width:100%" onclick="switchTab('teams')">TEAMS, OFFERS &amp; HOUSES &#9658;</button>
          </div>
        </aside>
      </div>

      <div class="hub-footer-strip">
        <div class="hub-last-pill">
          ${
            lm
              ? `<span class="sticker ${lm.won ? "sticker-acid" : "sticker-vermilion"}">${lm.won ? "W" : "L"} ${lm.my_score}-${lm.opp_score}</span>
                 <span>${escapeHtml(lm.map_name)} · ${lm.kills}/${lm.deaths}/${lm.assists} (${lm.rating} RTG)${lm.met_player ? ` · MET ${escapeHtml(lm.met_player.handle)}!` : ""}</span>`
              : `<span class="muted-dark">UNKNOWN AT AGE 18 — BALANCE TRAINING, MATCHES, JOBS &amp; SLEEP ON THE 24H CLOCK!</span>`
          }
        </div>
        <div class="hub-footer-buttons">
          ${lm ? `<button class="btn btn-sm btn-ink" onclick="openMatchDrawer()">MATCH RECAP &#9658;</button>` : ""}
          <button class="btn btn-sm btn-ink" onclick="openJournalDrawer()">JOURNAL</button>
        </div>
      </div>
    `;
    return;
  }

  // On a Team (Local Founded, Joined Tryout, or Signed Pro Org!)
  const t = c.team;
  const cup = t.active_cup;
  const curRound = cup && !cup.eliminated && !cup.champion ? cup.rounds[cup.round_index] : null;
  const nextOpp = t.rivals[t.matchday % t.rivals.length];
  const squad = [p, ...mates];
  const tierCfg = APP.meta.tiers[t.tier || c.career_tier || 1] || APP.meta.tiers[1];

  $("tab-home").innerHTML = `
    <div class="next-up-bar">
      <div>
        <div class="next-up-kicker">${curRound ? `${escapeHtml(cup.name)} · ${escapeHtml(curRound.round_name)}${curRound.bo3 ? ` (BO3 ${curRound.my_maps || 0}-${curRound.opp_maps || 0})` : ""}` : `${escapeHtml(tierCfg.name)} · MD ${t.matchday + 1}/${t.rivals.length}`} · ${t.ownership === "founded" ? "CAPTAIN" : "PLAYER"}</div>
        <div class="next-up-title">
          ${
            curRound
              ? `VS ${escapeHtml(curRound.opponent.name)} [${escapeHtml(curRound.opponent.tag)}]`
              : `NEXT MATCH: VS ${escapeHtml(nextOpp.name)} [${escapeHtml(nextOpp.tag)}] (OVR ${nextOpp.ovr})`
          }
        </div>
        <div class="next-up-sub">CHEM ${t.chemistry}% · STAMINA ${p.stamina}% · ${t.salary > 0 ? `ORG SALARY ${fmtMoney(t.salary)}/WK · ` : ""}${t.ownership === "founded" ? "YOU CALL TEAM PLAYBOOK" : `IGL: ${escapeHtml(t.igl_handle)}`}</div>
      </div>
      <div class="next-up-actions">
        ${
          curRound
            ? `<button class="btn btn-acid" onclick="runAction('play_cup_match')">PLAY ${escapeHtml(curRound.round_name)} &#9658;</button>`
            : `<button class="btn btn-acid" onclick="runAction('play_team_matchday')">PLAY MATCHDAY (VETO) &#9658;</button>`
        }
        <button class="btn btn-cobalt" onclick="switchTab('training')">TRAINING &amp; GEAR</button>
        <button class="btn btn-ink" onclick="runAction('daily',{kind:'team_scrim'})">SCRIM (2H)</button>
      </div>
    </div>

    ${lifeStrip}

    <div class="hub-stage-grid">
      <div class="card card-chamfer halftone-corner" style="margin-bottom:0">
        <div class="card-head">
          <div>
            <div class="card-title">${escapeHtml(t.name)} [${escapeHtml(t.tag)}] // TIER ${t.tier || 1} ROSTER</div>
            <div class="card-sub">RECORD ${t.wins}W-${t.losses}L · CHEMISTRY ${t.chemistry}% · ${t.ownership === "founded" ? "YOUR FOUNDED TEAM" : `SIGNED ROSTER${t.salary ? ` ($${t.salary}/wk)` : ""}`}</div>
          </div>
          <button class="btn btn-sm" onclick="switchTab('teams')">TEAM &amp; HOUSE &#9658;</button>
        </div>

        <div class="jersey-grid">
          ${squad.map((m, idx) => renderJerseyCard(m, { isMe: idx === 0, showActions: false })).join("")}
        </div>
      </div>

      <aside class="standings-tower">
        <div class="standings-tower-head">
          <div class="standings-tower-title">LEAGUE<br/>TABLE</div>
          <div class="standings-tower-sub"><div>TIER ${t.tier || 1}</div><div>MD ${t.matchday}/${t.rivals.length}</div></div>
        </div>
        <div class="tower-list">
          ${APP.standings
            .map(
              (r) => `
              <div class="tower-row ${r.is_player ? "is-me" : ""}">
                <span class="tower-rank">${r.rank}</span>
                <span class="tower-team">${escapeHtml(r.name)}</span>
                <span class="tower-wl">${r.wins}-${r.losses}</span>
                <span class="tower-pts">${r.points}P</span>
              </div>`
            )
            .join("")}
        </div>
        <div style="margin-top:10px">
          <button class="btn btn-ink btn-sm" style="width:100%" onclick="APP.eventsSubTab='circuit';switchTab('events');renderEvents();">TIER 1-4 CUPS &amp; MAJOR &#9658;</button>
        </div>
      </aside>
    </div>

    <div class="hub-footer-strip">
      <div class="hub-last-pill">
        ${
          lm
            ? `<span class="sticker ${lm.won ? "sticker-acid" : "sticker-vermilion"}">${lm.won ? "W" : "L"} ${lm.my_score}-${lm.opp_score}</span>
               <span>${escapeHtml(lm.mode)} · ${escapeHtml(lm.map_name)} · YOU: ${lm.kills}/${lm.deaths}/${lm.assists} (${lm.rating} RTG)</span>`
            : `<span class="muted-dark">READY FOR LEAGUE ACTION — CLICK PLAY MATCHDAY ABOVE FOR MAP VETO!</span>`
        }
      </div>
      <div class="hub-footer-buttons">
        ${lm ? `<button class="btn btn-sm btn-ink" onclick="openMatchDrawer()">MATCH RECAP &#9658;</button>` : ""}
        <button class="btn btn-sm btn-ink" onclick="openJournalDrawer()">TROPHIES (${c.trophies.length})</button>
      </div>
    </div>
  `;
}

/* ---------- Tab 02: TRAINING LAB + INTERACTIVE AIM DRILL + GEAR & COACHING SHOP ---------- */

function renderTraining() {
  const c = APP.career;
  const p = c.player;
  const tr = c.training;
  const drills = Object.values(APP.meta.drills);
  const intensities = Object.values(APP.meta.intensities);
  const curInt = APP.meta.intensities[APP.selectedIntensity] || intensities[1];
  const rep = tr.last_report;
  const practiceCap = CareerEngine.getPracticeCap ? CareerEngine.getPracticeCap(c) : 56;
  const consec = tr.consecutive_drills || 0;
  const gearSlots = [
    { key: "monitor", label: "ESPORTS MONITOR" },
    { key: "mouse", label: "MOUSE & MOUSEPAD" },
    { key: "coach", label: "COACHING & VOD ANALYST" },
  ];

  $("tab-training").innerHTML = `
    ${
      rep
        ? `<div class="training-report-card">
            <div>
              <strong class="text-acid">LAST SESSION // ${escapeHtml(rep.stageName).toUpperCase()} (${rep.scorePct}%)</strong>
              <div style="margin-top:3px">+${rep.xpEarned} ${escapeHtml(rep.statLabel)} XP (${rep.xpCurrent}/${rep.xpNeeded || 100})${rep.leveledUp ? ` · LEVEL UP → ${rep.newStatVal}!` : ""}${rep.unlockedPerk ? ` · UNLOCKED PERK: ${escapeHtml(rep.unlockedPerk)}!` : ""}</div>
              ${rep.note ? `<div class="mono small" style="margin-top:3px;color:#F2B644">${escapeHtml(rep.note)}</div>` : ""}
            </div>
            <span class="sticker sticker-acid">${rep.streak}D STREAK</span>
          </div>`
        : ""
    }

    <div class="card halftone-corner">
      <div class="card-head">
        <div>
          <div class="card-title">STRUCTURED TRAINING LAB</div>
          <div class="card-sub">PLAY REAL MATCHES, UPGRADE PC GEAR, OR MOVE INTO A TEAM HOUSE TO RAISE YOUR PRACTICE CAP (${practiceCap})</div>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <span class="sticker sticker-cobalt">CLOCK ${CareerEngine.formatClock(c.hour)}</span>
          <span class="sticker sticker-cobalt">STAMINA ${p.stamina}%</span>
          <span class="sticker sticker-ink">PRACTICE CAP ${practiceCap}</span>
          ${consec >= 3 ? `<span class="sticker" style="background:#F2B644;color:#12141A">FATIGUE ${consec}</span>` : ""}
          <span class="sticker sticker-acid">STREAK: ${tr.streak}D</span>
        </div>
      </div>

      <div class="section-label">1. CHOOSE SESSION INTENSITY &amp; HOURS</div>
      <div class="intensity-bar">
        ${intensities
          .map(
            (i) => `
            <button type="button" class="intensity-btn ${APP.selectedIntensity === i.key ? "selected" : ""}" onclick="APP.selectedIntensity='${i.key}';renderTraining();">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <strong style="font-family:var(--font-display)">${escapeHtml(i.label)}</strong>
                <span class="mono small">${i.hours}H · -${i.sta} STA</span>
              </div>
              <div class="mono small muted" style="margin-top:3px">${escapeHtml(i.desc)} · ${i.xpMult}x XP</div>
            </button>`
          )
          .join("")}
      </div>

      <div class="section-label">2. RUN A DRILL PROGRAM (${curInt.hours}H) OR PLAY INTERACTIVE MINI-DRILL</div>
      <div class="grid-3">
        ${drills
          .map((d) => {
            const mCount = tr.mastery[d.stat] || 0;
            const stageIdx = Math.min(d.stages.length - 1, Math.floor(mCount / 3));
            const curXp = p.xp[d.stat] || 0;
            const needXp = CareerEngine.xpNeededForStat(p[d.stat]);
            const pctXp = Math.min(100, Math.round((curXp / needXp) * 100));
            const atCap = p[d.stat] >= practiceCap;
            const hasPerk = tr.perks.includes(d.perkName);
            return `
            <div class="tactic-card" style="cursor:default;display:flex;flex-direction:column;justify-content:space-between">
              <div>
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                  <span class="sticker sticker-ink">${d.stat.toUpperCase()} ${p[d.stat]}${atCap ? " · CAP" : ""}</span>
                  <span class="mono small">${curXp}/${needXp} XP</span>
                </div>
                <div class="xp-mini-track" style="margin-bottom:10px"><div class="xp-mini-fill" style="width:${pctXp}%"></div></div>
                <div style="font-family:var(--font-display);font-style:italic;font-weight:700;font-size:1.05rem;text-transform:uppercase">${escapeHtml(d.name)}</div>
                <div class="mono small text-cobalt" style="margin:3px 0 6px">STAGE ${stageIdx + 1}/4: ${escapeHtml(d.stages[stageIdx])}</div>
                <p class="small muted" style="margin-bottom:10px">${escapeHtml(d.desc)}${atCap ? " (Plateau: play matches, upgrade gear, or move to a Team House!)" : ""}</p>
                <div class="mono small" style="padding:6px 8px;background:var(--chalk-dim);border:1px solid var(--ink);margin-bottom:10px">
                  ${hasPerk ? `&#9733; PERK ACTIVE: ${escapeHtml(d.perkName)}` : `PERK (${Math.min(6, mCount)}/6): ${escapeHtml(d.perkName)}`}
                </div>
              </div>
              <div style="display:flex;flex-direction:column;gap:6px">
                <button class="btn btn-acid btn-sm" style="width:100%" onclick="runAction('train_drill',{drill:'${d.key}'})">
                  AUTO ${escapeHtml(curInt.label)} (${curInt.hours}H · -${curInt.sta} STA) &#9658;
                </button>
                <button class="btn btn-cobalt btn-sm" style="width:100%" onclick="openInteractiveDrill('${d.key}')">
                  PLAY 15s AIM CHALLENGE (+35% XP) &#9658;
                </button>
              </div>
            </div>`;
          })
          .join("")}
      </div>

      <div class="style-strip" style="margin-top:4px">
        <span class="mono small" style="font-weight:800">DAILY SCHEDULE &amp; RECOVERY:</span>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${c.stage === "team" ? `<button class="btn btn-sm btn-cobalt" onclick="runAction('daily',{kind:'team_scrim'})">5v5 TEAM SCRIM (2H · -16 STA)</button>` : ""}
          <button class="btn btn-sm btn-acid" onclick="runAction('daily',{kind:'rest'})">POWER NAP (2H · +24 STA)</button>
          <button class="btn btn-sm btn-ink" onclick="runAction('daily',{kind:'sleep'})">SLEEP TO 08:00 &#9790;</button>
          <button class="btn btn-sm btn-ink" onclick="runAction('work_shift')">WORK JOB SHIFT (+CASH)</button>
        </div>
      </div>
    </div>

    ${window.WorldScene ? (() => {
      const sk = WorldScene.ensurePlayerSkills(p);
      const renderTrainList = (cat, entries, vals) => entries.map((e) => `
        <div class="skill-train-row">
          <span>${escapeHtml(e.label)} <strong>(${Math.round(vals[e.key] || 50)})</strong></span>
          <button class="btn btn-sm btn-acid" style="padding:2px 8px" onclick="runAction('train_skill',{category:'${cat}',key:'${e.key}'})">+TRAIN 1H</button>
        </div>
      `).join("");
      return `
      <div class="card">
        <div class="card-head">
          <div>
            <div class="card-title">SPECIALIST SKILLSET LAB (WEAPONS · MAPS · TACTICAL IQ)</div>
            <div class="card-sub">1H focused drills (-10 STA) — directly boosts your weapon accuracy, Map Veto proficiency, and 1vX Clutch / Entry / Macro IQ in live matches!</div>
          </div>
          <button class="btn btn-sm btn-ink" onclick="openPlayerProfile('me')">VIEW FULL PROFILE &#9658;</button>
        </div>
        <div class="skillset-grid" style="margin-top:0">
          <div class="skillset-box">
            <div class="skillset-box-title">WEAPON MASTERY</div>
            ${renderTrainList("weapons", WorldScene.WEAPON_KEYS, sk.weapons)}
          </div>
          <div class="skillset-box">
            <div class="skillset-box-title">MAP PROFICIENCY</div>
            ${renderTrainList("maps", WorldScene.MAP_KEYS, sk.maps)}
          </div>
          <div class="skillset-box">
            <div class="skillset-box-title">TACTICAL &amp; GAME IQ</div>
            ${renderTrainList("tactics", WorldScene.TACTIC_IQ_KEYS, sk.tactics)}
          </div>
        </div>
      </div>`;
    })() : ""}

    <div class="card">
      <div class="card-head">
        <div>
          <div class="card-title">PC GEAR &amp; COACHING UPGRADE SHOP</div>
          <div class="card-sub">Invest your savings from jobs &amp; tournaments into pro hardware and coaching to permanently raise Practice Cap &amp; XP gain!</div>
        </div>
        <span class="sticker sticker-acid">SAVINGS: ${fmtMoney(c.cash)}</span>
      </div>
      <div class="grid-3">
        ${gearSlots.map((slot) => {
          const tiers = APP.meta.gear[slot.key] || [];
          const ownedIdx = (c.gear && c.gear[slot.key]) || 0;
          return `
            <div class="tactic-card" style="cursor:default">
              <div style="font-family:var(--font-display);font-style:italic;font-weight:700;font-size:1rem">${slot.label}</div>
              <div class="gear-tier-list">
                ${tiers.map((item, idx) => {
                  const owned = idx <= ownedIdx;
                  const canAfford = c.cash >= item.cost;
                  return `
                    <div class="gear-tier-item ${owned ? "owned" : ""}">
                      <div>
                        <div style="font-weight:800">${escapeHtml(item.name)}</div>
                        <div class="mono" style="font-size:0.65rem;color:var(--ink-muted)">${escapeHtml(item.desc)}</div>
                      </div>
                      ${owned
                        ? `<span class="sticker sticker-ink" style="font-size:0.62rem">${idx === ownedIdx ? "ACTIVE" : "OWNED"}</span>`
                        : `<button class="btn btn-sm ${canAfford ? "btn-acid" : ""}" ${canAfford ? "" : "disabled"} onclick="runAction('buy_gear',{slot:'${slot.key}',tier:${idx}})">${fmtMoney(item.cost)}</button>`
                      }
                    </div>`;
                }).join("")}
              </div>
            </div>`;
        }).join("")}
      </div>
    </div>
  `;
}

/* ---------- Tab 03: TEAMS, PRO ORG OFFERS & TEAM HOUSES ---------- */

function openTeamModal() {
  $("team-modal").classList.remove("hidden");
}

function renderProOffersHtml(c) {
  const offers = c.pro_offers || [];
  if (!offers.length) return "";
  return `
    <div class="card halftone-corner" style="border-color:var(--cobalt)">
      <div class="card-head">
        <div>
          <div class="card-title">PRO &amp; REGIONAL ORG CONTRACT OFFERS (${offers.length})</div>
          <div class="card-sub">Scouts noticed your competitive results! Sign with a Main Roster or start on an Org's Reserve/Academy team and earn a Call-Up!</div>
        </div>
        <span class="sticker sticker-acid">TIER ${c.career_tier || 1} PROSPECT</span>
      </div>
      <div class="grid-2">
        ${offers.map((o) => {
          const houseObj = APP.meta.housing[o.house];
          const isRes = o.squad_slot === "reserve";
          return `
            <div class="tactic-card" style="cursor:default;display:flex;flex-direction:column;justify-content:space-between">
              <div>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap">
                  <strong style="font-family:var(--font-display);font-style:italic;font-size:1.12rem;text-transform:uppercase">${escapeHtml(o.name)} [${escapeHtml(o.tag)}]</strong>
                  <div style="display:flex;gap:5px">
                    <span class="sticker ${isRes ? "sticker-ink" : "sticker-acid"}">${isRes ? "ACADEMY / RESERVE" : "MAIN ROSTER"}</span>
                    <span class="sticker sticker-cobalt">T${o.tier} · OVR ${o.ovr}</span>
                  </div>
                </div>
                <p class="small muted">${escapeHtml(o.pitch || "Pro organization contract offer with salaried spot.")}</p>
                <div class="mono small" style="margin:8px 0">
                  SALARY: <strong class="text-cobalt">+${fmtMoney(o.salary)}/WK</strong> · PERK: <strong>FREE ${escapeHtml(houseObj?.name || "Team House")}</strong>
                </div>
                <div class="roster-name-chips">
                  ${(o.roster || []).slice(0, 4).map((r) => `<span class="roster-chip">${escapeHtml(r.handle)} (${r.role.slice(0, 3)})</span>`).join("")}
                </div>
              </div>
              <button class="btn btn-acid btn-sm" style="width:100%;margin-top:8px" onclick="runAction('accept_offer',{offer_id:'${o.id}'})">
                SIGN ${isRes ? "ACADEMY" : "MAIN"} CONTRACT (+${fmtMoney(o.salary)}/WK) &#9658;
              </button>
            </div>`;
        }).join("")}
      </div>
    </div>
  `;
}

function renderHousingHtml(c) {
  const houses = Object.values(APP.meta.housing || {});
  const teamTier = c.team ? (c.team.tier || 1) : 1;
  const bills = CareerEngine.getWeeklyBillInfo(c);

  return `
    <div class="card halftone-corner">
      <div class="card-head">
        <div>
          <div class="card-title">HOUSING &amp; TEAM HOUSES</div>
          <div class="card-sub">Upgrade from your parents' room to a Shared Studio, Team Bootcamp Loft, or Pro Gaming Villa! Signed Tier 2/3+ orgs pay your Team House rent!</div>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <span class="sticker sticker-ink">BILLS: ${bills.isOrgSponsored ? "$0/WK (ORG)" : `${fmtMoney(bills.totalBill)}/WK`}</span>
          <span class="sticker sticker-acid">SAVINGS: ${fmtMoney(c.cash)}</span>
        </div>
      </div>
      <div class="grid-2">
        ${houses.map((h) => {
          const isCurrent = c.housing === h.key;
          const isOrgFree = c.stage === "team" && c.team && c.team.ownership === "joined" && teamTier >= h.orgCoveredTier;
          const needsTeamLock = h.needsTeam && (c.stage !== "team" || !c.team);
          const tierLock = (c.career_tier || 1) < h.minTier;
          const locked = needsTeamLock || tierLock;
          const deposit = isOrgFree ? 0 : Math.round(h.weeklyRent * 0.5);
          const canAfford = c.cash >= deposit;
          const weeklyCost = isOrgFree ? 0 : h.weeklyRent + h.utilities;
          return `
            <div class="house-card ${isCurrent ? "active-house" : ""}">
              <div>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">
                  <strong style="font-family:var(--font-display);font-style:italic;font-size:1.08rem;text-transform:uppercase">${escapeHtml(h.name)}</strong>
                  <span class="sticker ${isCurrent ? "sticker-ink" : isOrgFree ? "sticker-cobalt" : "sticker-ink"}">
                    ${isCurrent ? "LIVING HERE" : isOrgFree ? "ORG FREE" : `${fmtMoney(weeklyCost)}/WK`}
                  </span>
                </div>
                <p class="small muted" style="margin-bottom:8px">${escapeHtml(h.desc)}</p>
                <div class="mono small" style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:8px">
                  <span>SLEEP: <strong>+${h.sleepSta} STA</strong></span>
                  <span>CAP: <strong>+${h.capBonus}</strong></span>
                  <span>XP: <strong>+${Math.round((h.xpBonus - 1) * 100)}%</strong></span>
                  ${h.chemBonus > 0 ? `<span>CHEM: <strong>+${h.chemBonus}%/WK</strong></span>` : ""}
                </div>
              </div>
              ${isCurrent
                ? `<button class="btn btn-sm btn-ink" style="width:100%" disabled>CURRENT RESIDENCE</button>`
                : locked
                  ? `<button class="btn btn-sm" style="width:100%" disabled>${needsTeamLock ? "REQUIRES BEING ON A TEAM" : `LOCKED (CAREER TIER ${h.minTier}+)`}</button>`
                  : `<button class="btn btn-sm ${canAfford ? "btn-acid" : ""}" style="width:100%" ${canAfford ? "" : "disabled"} onclick="runAction('rent_housing',{house:'${h.key}'})">
                      ${isOrgFree ? "MOVE IN FREE (ORG SPONSORED) &#9658;" : `MOVE IN (${fmtMoney(deposit)} DEPOSIT · ${fmtMoney(weeklyCost)}/WK) &#9658;`}
                    </button>`
              }
            </div>`;
        }).join("")}
      </div>
    </div>
  `;
}

function renderTeams() {
  const c = APP.career;
  const p = c.player;
  const isTeam = c.stage === "team" && c.team;
  const stack = c.friends.filter((f) => f.in_stack);
  const benchFriends = c.friends.filter((f) => !f.in_stack);
  const offersHtml = renderProOffersHtml(c);
  const houseAndOffers = `${offersHtml}${renderHousingHtml(c)}`;

  if (isTeam) {
    const t = c.team;
    const mates = CareerEngine.getActiveTeammates(c);
    const isCaptain = t.ownership === "founded";
    const isReserveSlot = t.squad_slot === "reserve";
    const resRoster = t.reserve_roster || [];
    const orgMain = t.org_main_roster || [];

    const reserveSectionHtml = isReserveSlot ? `
      <div class="card halftone-corner" style="border-color:var(--cobalt)">
        <div class="card-head">
          <div>
            <div class="card-title">${escapeHtml(t.parent_name || t.name)} // MAIN ROSTER CALL-UP TRACKER</div>
            <div class="card-sub">You're starting on the Reserve/Academy roster — win 3 official matches (${Math.min(3, t.reserve_wins || 0)}/3) to get promoted to the Tier ${Math.min(4, (t.tier || 2) + 1)} Main Roster!</div>
          </div>
          <button class="btn btn-sm ${(t.reserve_wins || 0) >= 3 ? "btn-acid" : "btn-ink"}" ${(t.reserve_wins || 0) >= 3 ? "" : "disabled"} onclick="runAction('promote_reserve')">
            ${(t.reserve_wins || 0) >= 3 ? "ACCEPT MAIN ROSTER CALL-UP &#9658;" : `CALL-UP (${t.reserve_wins || 0}/3 WINS)`}
          </button>
        </div>
        ${orgMain.length ? `
          <div class="section-label">ORG MAIN ROSTER STARS (CLICK TO INSPECT SKILLSET)</div>
          <div class="grid-3" style="margin-bottom:0">
            ${orgMain.map((m) => `
              <div class="tactic-card clickable-row" style="display:flex;justify-content:space-between;align-items:center;gap:8px" onclick="openPlayerProfile('${m.id}')">
                <div><strong>${escapeHtml(m.handle)}</strong> <span class="sticker sticker-cobalt" style="font-size:0.62rem">${escapeHtml(m.role)}</span></div>
                <span class="sticker sticker-acid">OVR ${m.overall}</span>
              </div>`).join("")}
          </div>` : ""}
      </div>
    ` : `
      <div class="card">
        <div class="card-head">
          <div>
            <div class="card-title">${escapeHtml(t.name)} RESERVE / ACADEMY SQUAD (${resRoster.length}/5)</div>
            <div class="card-sub">${isCaptain ? "Sign local prospects to your Reserve Roster and promote/swap them into your Main 5 anytime!" : "Organization Reserve & Academy depth backing up your Main Roster (click any player to inspect skillset)."}</div>
          </div>
          <span class="sticker sticker-ink">${escapeHtml(t.tag)}.R RESERVE</span>
        </div>
        ${resRoster.length ? `
          <div class="grid-2" style="margin-bottom:0">
            ${resRoster.map((rm) => `
              <div class="tactic-card" style="cursor:default;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                <div class="clickable-row" onclick="openPlayerProfile('${rm.id}')">
                  <strong>${escapeHtml(rm.handle)}</strong>
                  <span class="sticker sticker-cobalt" style="font-size:0.62rem;margin-left:4px">${escapeHtml(rm.role)}</span>
                  <span class="badge badge-acid" style="margin-left:4px">OVR ${rm.overall}</span>
                  <span class="mono small muted" style="margin-left:6px">AGE ${rm.age} · POT ${rm.potential || 82}</span>
                </div>
                <div style="display:flex;gap:6px">
                  <button class="btn btn-sm btn-ink" onclick="openPlayerProfile('${rm.id}')">SKILLS</button>
                  ${isCaptain ? `<button class="btn btn-sm btn-acid" onclick="runAction('swap_reserve',{reserve_id:'${rm.id}'})">CALL UP</button><button class="btn btn-sm btn-danger" onclick="runAction('remove_reserve',{reserve_id:'${rm.id}'})">CUT</button>` : ""}
                </div>
              </div>`).join("")}
          </div>` : `<p class="muted small mono">${isCaptain ? "NO RESERVE PLAYERS SIGNED YET — RECRUIT PROSPECTS FROM LOCAL LFG BELOW!" : "No reserve players currently assigned."}</p>`}
      </div>
    `;

    $("tab-teams").innerHTML = `
      <div class="card halftone-corner">
        <div class="card-head">
          <div>
            <div class="card-title">${escapeHtml(t.name)} [${escapeHtml(t.tag)}] // TIER ${t.tier || 1} ${isReserveSlot ? "ACADEMY RESERVE" : "MAIN SQUAD"}</div>
            <div class="card-sub">${isCaptain ? "YOU ARE TEAM CAPTAIN — FULL PLAYBOOK CONTROL" : `YOU SIGNED AS A PLAYER${t.salary ? ` (+$${t.salary}/wk)` : ""} — IGL ${escapeHtml(t.igl_handle)} CALLS TEAM STRATS`} · CHEMISTRY ${t.chemistry}% · CLICK ANY CARD FOR FULL SKILLSET</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-acid btn-sm" onclick="runAction('play_team_matchday')">PLAY LEAGUE MATCH &#9658;</button>
            <button class="btn btn-danger btn-sm" onclick="runAction('leave_team')">LEAVE TEAM</button>
          </div>
        </div>
        <div class="jersey-grid-lg">
          ${renderJerseyCard(p, { isMe: true, showActions: false })}
          ${mates.map((m) => renderJerseyCard(m, { isMe: false, showActions: isCaptain, isCaptain })).join("")}
        </div>
      </div>

      ${reserveSectionHtml}
      ${houseAndOffers}

      ${
        isCaptain
          ? `<div class="card">
              <div class="card-head">
                <div><div class="card-title">LOCAL FRIENDS &amp; LFG SCOUTING</div><div class="card-sub">Add players to Friends or sign them directly into your Reserve Squad (${resRoster.length}/5)</div></div>
                <button class="btn btn-cobalt btn-sm" onclick="runAction('scout_lfg')">SEARCH LOCAL LFG</button>
              </div>
              <div class="grid-2">
                <div>
                  ${c.recent_players.map((rp) => `
                    <div class="tactic-card" style="margin-bottom:8px;cursor:default;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                      <div class="clickable-row" onclick="openPlayerProfile('${rp.id}')"><strong>${escapeHtml(rp.handle)}</strong> <span class="sticker sticker-cobalt">${escapeHtml(rp.role)}</span> <span class="badge badge-acid">OVR ${rp.overall}</span></div>
                      <div style="display:flex;gap:5px">
                        <button class="btn btn-sm btn-cobalt" onclick="runAction('recruit_reserve',{player_id:'${rp.id}'})">+ RESERVE</button>
                        <button class="btn btn-sm btn-acid" onclick="runAction('add_friend',{player_id:'${rp.id}'})">+ FRIEND</button>
                      </div>
                    </div>`).join("") || `<p class="muted small mono">Click Search Local LFG to scout prospects.</p>`}
                </div>
                <div>
                  ${benchFriends.map((bf) => `
                    <div class="tactic-card" style="margin-bottom:8px;cursor:default;display:flex;justify-content:space-between;align-items:center;gap:8px">
                      <div class="clickable-row" onclick="openPlayerProfile('${bf.id}')"><strong>${escapeHtml(bf.handle)}</strong> <span class="sticker sticker-ink">${escapeHtml(bf.role)}</span> <span class="badge">OVR ${bf.overall}</span></div>
                      <button class="btn btn-sm btn-acid" onclick="runAction('toggle_stack',{friend_id:'${bf.id}'})">START</button>
                    </div>`).join("") || `<p class="muted small mono">No bench friends yet.</p>`}
                </div>
              </div>
            </div>`
          : ""
      }
    `;
    return;
  }

  // Free Agent: Join Local Team (Tryouts), Start Your Own Team, OR Housing & Team Houses / Org Offers!
  const localTeamsHtml = `
    ${offersHtml}
    <div class="card halftone-corner">
      <div class="card-head">
        <div>
          <div class="card-title">LOCAL AMATEUR TEAMS RECRUITING</div>
          <div class="card-sub">Prove yourself in a live Tryout Scrim to earn a roster spot — once on a team, you can move into a Team House!</div>
        </div>
        <span class="sticker sticker-ink">YOUR OVR: ${p.overall}</span>
      </div>
      <div class="grid-2">
        ${(c.local_teams || [])
          .map((lt) => {
            const eligible = p.overall >= lt.min_ovr;
            return `
            <div class="tactic-card" style="cursor:default;display:flex;flex-direction:column;justify-content:space-between">
              <div>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">
                  <div>
                    <strong style="font-family:var(--font-display);font-style:italic;font-size:1.1rem;text-transform:uppercase">${escapeHtml(lt.name)} [${escapeHtml(lt.tag)}]</strong>
                  </div>
                  <span class="sticker ${eligible ? "sticker-acid" : "sticker-ink"}">OVR ${lt.ovr}</span>
                </div>
                <p class="small muted">${escapeHtml(lt.pitch)}</p>
                <div class="roster-name-chips">
                  ${lt.roster.map((r) => `<span class="roster-chip">${escapeHtml(r.handle)} (${r.role.slice(0, 3)})</span>`).join("")}
                </div>
                <div class="mono small" style="margin-bottom:10px">
                  REQ: <strong>${lt.min_ovr}+ OVR</strong> · TRYOUT TARGET: <strong>${lt.tryout_rtg.toFixed(2)} RTG</strong> · IGL: ${escapeHtml(lt.igl_handle)}
                </div>
              </div>
              <button class="btn btn-sm ${eligible ? "btn-acid" : ""}" style="width:100%" ${eligible ? "" : "disabled"} onclick="runAction('play_tryout',{team_id:'${lt.id}'})">
                ${eligible ? "PLAY LIVE TRYOUT SCRIM &#9658;" : `LOCKED (NEED ${lt.min_ovr} OVR — TRAIN UP!)`}
              </button>
            </div>`;
          })
          .join("")}
      </div>
    </div>
  `;

  const emptyCount = Math.max(0, 4 - stack.length);
  const stackHtml = `
    <div class="card halftone-corner">
      <div class="card-head">
        <div>
          <div class="card-title">START YOUR OWN LOCAL TEAM (${stack.length + 1}/5)</div>
          <div class="card-sub">Meet 4 local players in Solo matches or Discord LFG to form your own squad as Captain.</div>
        </div>
        ${
          stack.length >= 4
            ? `<button class="btn btn-acid" onclick="openTeamModal()">FOUND LOCAL TEAM &#9658;</button>`
            : stack.length > 0
              ? `<button class="btn btn-acid btn-sm" onclick="runAction('play_practice',{use_stack:true})">PLAY ${stack.length + 1}-STACK &#9658;</button>`
              : ""
        }
      </div>
      <div class="jersey-grid-lg">
        ${renderJerseyCard(p, { isMe: true, showActions: false })}
        ${stack.map((f) => renderJerseyCard(f, { isMe: false, showActions: true, isCaptain: false })).join("")}
        ${Array.from({ length: emptyCount }, (_, i) => `
          <div class="empty-slot-card">
            <div class="empty-slot-plus">+</div>
            <strong>OPEN SLOT ${stack.length + i + 2}/5</strong>
            <span>Add a friend below</span>
          </div>`).join("")}
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-head">
          <div><div class="card-title">PLAYERS MET &amp; LOCAL LFG</div><div class="card-sub">Add players you clicked with in lobbies</div></div>
          <button class="btn btn-cobalt btn-sm" onclick="runAction('scout_lfg')">SEARCH LOCAL LFG</button>
        </div>
        ${
          c.recent_players.length
            ? c.recent_players.map((rp) => `
              <div class="tactic-card" style="margin-bottom:10px;cursor:default;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
                <div>
                  <div><strong>${escapeHtml(rp.handle)}</strong> <span class="sticker sticker-cobalt">${escapeHtml(rp.role)}</span> <span class="badge badge-acid">OVR ${rp.overall}</span></div>
                  <div class="small muted" style="margin-top:4px">${escapeHtml(rp.vibe)} · Met in ${escapeHtml(rp.met_where)}</div>
                </div>
                <button class="btn btn-sm btn-acid" onclick="runAction('add_friend',{player_id:'${rp.id}'})">+ ADD</button>
              </div>`).join("")
            : `<p class="muted small mono">PLAY A SOLO MATCH OR SEARCH LOCAL LFG TO MEET TEAMMATES.</p>`
        }
      </div>

      <div class="card">
        <div class="card-head">
          <div><div class="card-title">BENCH FRIENDS (${benchFriends.length})</div><div class="card-sub">Invite into your 5-stack anytime</div></div>
        </div>
        ${
          benchFriends.length
            ? benchFriends.map((bf) => `
              <div class="tactic-card" style="margin-bottom:10px;cursor:default;display:flex;justify-content:space-between;align-items:center;gap:10px">
                <div><strong>${escapeHtml(bf.handle)}</strong> <span class="sticker sticker-ink">${escapeHtml(bf.role)}</span> <span class="badge">OVR ${bf.overall}</span></div>
                <div style="display:flex;gap:6px">
                  <button class="btn btn-sm btn-acid" onclick="runAction('toggle_stack',{friend_id:'${bf.id}'})">INVITE</button>
                  <button class="btn btn-sm btn-danger" onclick="runAction('remove_friend',{friend_id:'${bf.id}'})">DROP</button>
                </div>
              </div>`).join("")
            : `<p class="muted small mono">ALL YOUR FRIENDS ARE IN YOUR ACTIVE STACK.</p>`
        }
      </div>
    </div>
  `;

  $("tab-teams").innerHTML = `
    <div class="subtab-bar">
      <button class="btn btn-sm ${APP.teamsSubTab === "join" ? "btn-acid" : "btn-ink"}" onclick="APP.teamsSubTab='join';renderTeams();">JOIN A TEAM (TRYOUTS)</button>
      <button class="btn btn-sm ${APP.teamsSubTab === "stack" ? "btn-acid" : "btn-ink"}" onclick="APP.teamsSubTab='stack';renderTeams();">START YOUR OWN (${stack.length}/4)</button>
      <button class="btn btn-sm ${APP.teamsSubTab === "house" ? "btn-acid" : "btn-ink"}" onclick="APP.teamsSubTab='house';renderTeams();">TEAM HOUSES &amp; OFFERS${(c.pro_offers || []).length ? ` (${c.pro_offers.length})` : ""}</button>
    </div>
    ${APP.teamsSubTab === "join" ? localTeamsHtml : APP.teamsSubTab === "stack" ? stackHtml : houseAndOffers}
  `;
}

/* ---------- Tab 04: ROAD TO PRO CIRCUIT (TIERS 1-4 + BO3 FINALS) & WATCH LIVE PRO EVENTS ---------- */

function renderBroadcastHtml() {
  const b = APP.broadcast;
  if (!b) return "";
  const ev = b.event;
  const shown = ev.rounds.slice(0, b.roundIdx);
  const latest = shown[shown.length - 1] || { score_a: 0, score_b: 0, round: 0 };
  const pickedTeam = ev.pick_side === "a" ? ev.team_a.tag : ev.team_b.tag;

  return `
    <div class="live-broadcast-box">
      <div class="live-top-row">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
          <span class="live-pill ${b.done ? "finished" : ""}">${b.done ? "FINAL" : `<span class="live-dot"></span> LIVE · R${latest.round}`}</span>
          <strong style="font-family:var(--font-display);text-transform:uppercase">${escapeHtml(ev.event_name)} · ${escapeHtml(ev.stage)} · ${escapeHtml(ev.map_name)}</strong>
          <span class="badge badge-cobalt">ROOTING: ${escapeHtml(pickedTeam)}</span>
        </div>
        <div style="display:flex;gap:6px">
          ${
            !b.done
              ? `<button class="btn btn-sm ${b.speedMs === 400 ? "btn-acid" : "btn-ink"}" onclick="setBroadcastSpeed(400)">1X</button>
                 <button class="btn btn-sm ${b.speedMs === 150 ? "btn-acid" : "btn-ink"}" onclick="setBroadcastSpeed(150)">2X</button>
                 <button class="btn btn-sm btn-ink" onclick="skipBroadcast()">SKIP &#9658;&#9658;</button>`
              : `<button class="btn btn-sm btn-acid" onclick="closeBroadcast()">DONE</button>`
          }
        </div>
      </div>
      <div class="live-scoreboard">
        <div class="live-team-side">
          <span class="mono small muted-dark">[${escapeHtml(ev.team_a.tag)}] · OVR ${ev.team_a.ovr}</span>
          <div class="live-team-name">${escapeHtml(ev.team_a.name)}</div>
          <span class="mono small text-acid">STAR: ${escapeHtml(ev.team_a.star)} (${escapeHtml(ev.team_a.star_role)})</span>
        </div>
        <div class="live-score-center">${latest.score_a} - ${latest.score_b}</div>
        <div class="live-team-side right">
          <span class="mono small muted-dark">[${escapeHtml(ev.team_b.tag)}] · OVR ${ev.team_b.ovr}</span>
          <div class="live-team-name">${escapeHtml(ev.team_b.name)}</div>
          <span class="mono small text-acid">STAR: ${escapeHtml(ev.team_b.star)} (${escapeHtml(ev.team_b.star_role)})</span>
        </div>
      </div>
      <ul class="live-ticker">
        ${[...shown].reverse().slice(0, 8).map((r) => `<li class="${r.winner === "b" ? "side-b" : ""}"><strong>R${r.round} (${r.score_a}-${r.score_b})</strong> — ${escapeHtml(r.text)}</li>`).join("")}
      </ul>
      ${b.done ? `<div class="live-takeaway">${ev.picked_correct ? "YOUR PICK WON! " : ""}${escapeHtml(ev.takeaway)}</div>` : ""}
    </div>
  `;
}

function renderBroadcastIntoSlot() {
  const slot = $("live-broadcast-slot");
  if (slot) slot.innerHTML = renderBroadcastHtml();
}

function pickEventSide(eventId, side) {
  APP.eventPicks[eventId] = side;
  renderEvents();
}

function renderLiveEventsContent() {
  const c = APP.career;
  return `
    <div id="live-broadcast-slot">${renderBroadcastHtml()}</div>
    <div class="card halftone-corner">
      <div class="card-head">
        <div>
          <div class="card-title">WATCH PRO STRIKEZONE AS A FAN (2H)</div>
          <div class="card-sub">Study pro POVs on stream for free or grab a local arena seat to earn Sense XP, Morale, and meet players.</div>
        </div>
        <span class="sticker sticker-ink">WATCHED: ${c.events_watched}</span>
      </div>
      <div class="grid-3">
        ${c.live_events
          .map((ev) => {
            const pick = APP.eventPicks[ev.id] || "a";
            if (ev.watched && ev.result) {
              const r = ev.result;
              return `
                <div class="tactic-card" style="cursor:default;background:var(--chalk-dim)">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                    <span class="sticker sticker-ink">WATCHED</span>
                    <span class="mono small muted">${escapeHtml(ev.map_name)}</span>
                  </div>
                  <div style="font-family:var(--font-display);font-style:italic;font-weight:700;text-transform:uppercase">${escapeHtml(ev.event_name)}</div>
                  <div class="mono" style="font-weight:800;margin:8px 0">${escapeHtml(ev.team_a.tag)} ${r.score_a} - ${r.score_b} ${escapeHtml(ev.team_b.tag)}</div>
                  <p class="small muted">${escapeHtml(r.takeaway)}</p>
                </div>`;
            }
            return `
              <div class="tactic-card" style="cursor:default;display:flex;flex-direction:column;justify-content:space-between">
                <div>
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                    <span class="sticker sticker-vermilion">LIVE</span>
                    <span class="mono small muted">${escapeHtml(ev.stage)} · ${escapeHtml(ev.map_name)}</span>
                  </div>
                  <div style="font-family:var(--font-display);font-style:italic;font-weight:700;font-size:1.05rem;text-transform:uppercase">${escapeHtml(ev.event_name)}</div>
                  <div class="mono small" style="margin-top:6px;font-weight:700">${escapeHtml(ev.team_a.name)} [${escapeHtml(ev.team_a.tag)}] <span class="muted">vs</span> ${escapeHtml(ev.team_b.name)} [${escapeHtml(ev.team_b.tag)}]</div>
                  <div class="small muted" style="margin-top:4px">Stars: ${escapeHtml(ev.team_a.star)} vs ${escapeHtml(ev.team_b.star)}</div>
                  <div class="pick-row">
                    <button type="button" class="pick-btn ${pick === "a" ? "picked" : ""}" onclick="pickEventSide('${ev.id}','a')">ROOT ${escapeHtml(ev.team_a.tag)}</button>
                    <button type="button" class="pick-btn ${pick === "b" ? "picked" : ""}" onclick="pickEventSide('${ev.id}','b')">ROOT ${escapeHtml(ev.team_b.tag)}</button>
                  </div>
                </div>
                <div style="display:flex;gap:6px;margin-top:6px">
                  <button class="btn btn-sm btn-acid" style="flex:1" onclick="runAction('watch_event',{event_id:'${ev.id}',attend_lan:false,pick_side:'${pick}'})">STREAM (FREE · 2H)</button>
                  <button class="btn btn-sm btn-cobalt" style="flex:1" onclick="runAction('watch_event',{event_id:'${ev.id}',attend_lan:true,pick_side:'${pick}'})">ARENA ($${ev.ticket_cost})</button>
                </div>
              </div>`;
          })
          .join("")}
      </div>
    </div>
  `;
}

function renderLocalCircuitContent() {
  const c = APP.career;
  const t = c.team;
  const cup = t.active_cup;
  const maxUnlockedTier = Math.max(c.career_tier || 1, t.tier || 1);
  const tierList = [1, 2, 3, 4].map((num) => APP.meta.tiers[num]).filter(Boolean);

  let cupBlock = "";
  if (cup) {
    const cur = !cup.eliminated && !cup.champion ? cup.rounds[cup.round_index] : null;
    cupBlock = `
      <div class="card">
        <div class="card-head">
          <div>
            <div class="card-title">${escapeHtml(cup.name)} // TIER ${cup.tier || 1} BRACKET</div>
            <div class="card-sub">PRIZE: ${fmtMoney(cup.prize_pool)} · WIN TO UNLOCK THE NEXT PRO TIER &amp; CONTRACT OFFERS</div>
          </div>
          ${
            cur
              ? `<button class="btn btn-acid" onclick="runAction('play_cup_match')">PLAY ${escapeHtml(cur.round_name)}${cur.bo3 ? ` (MAP ${(cur.map_results?.length || 0) + 1})` : ""} &#9658;</button>`
              : `<button class="btn btn-ink" onclick="runAction('close_cup')">CLOSE BRACKET</button>`
          }
        </div>
        ${cup.outcome_message ? `<div style="margin-bottom:12px"><span class="sticker ${cup.champion ? "sticker-acid" : "sticker-vermilion"}">${escapeHtml(cup.outcome_message)}</span></div>` : ""}
        <div class="bracket-grid">
          ${cup.rounds
            .map((r, idx) => {
              const res = r.result;
              const isCur = !cup.eliminated && !cup.champion && idx === cup.round_index;
              const cls = res ? (res.won ? "won" : "lost") : isCur ? "current" : "";
              const bo3Prog = r.bo3 && !res && ((r.my_maps || 0) + (r.opp_maps || 0) > 0)
                ? `<div class="mono small" style="margin-top:6px;color:var(--cobalt);font-weight:800">BO3 SERIES: ${r.my_maps || 0} - ${r.opp_maps || 0}</div>`
                : "";
              return `
              <div class="bracket-round ${cls}">
                <div class="bracket-round-tag">${escapeHtml(r.round_name)}${r.bo3 ? " · BO3" : ""}</div>
                <div class="bracket-opp">VS ${escapeHtml(r.opponent.name)} [${escapeHtml(r.opponent.tag)}]</div>
                <div class="mono small muted" style="margin-top:4px">OVR ${r.opponent.ovr}</div>
                ${bo3Prog}
                ${res ? `<div style="margin-top:10px"><span class="sticker ${res.won ? "sticker-acid" : "sticker-vermilion"}">${res.won ? "WIN" : "LOSS"} ${res.my_score}-${res.opp_score}</span></div>` : `<div class="mono small" style="margin-top:10px;font-weight:800">${isCur ? "&#9658; NEXT UP (MAP VETO)" : "PENDING"}</div>`}
              </div>`;
            })
            .join("")}
        </div>
      </div>`;
  } else {
    cupBlock = `
      <div class="card halftone-corner">
        <div class="card-head">
          <div>
            <div class="card-title">ROAD TO PRO TOURNAMENT CIRCUIT (TIERS 1–4)</div>
            <div class="card-sub">Conquer each tier's tournament to climb from Local Cybercafe LANs to the StrikeZone World Major!</div>
          </div>
          <span class="sticker sticker-acid">UNLOCKED: TIER ${maxUnlockedTier}/4</span>
        </div>
        <div class="grid-2">
          ${tierList.map((cfg) => {
            const unlocked = cfg.tier <= maxUnlockedTier;
            const wonTier = (t.highest_tier_won || 0) >= cfg.tier;
            return `
              <div class="tactic-card ${unlocked ? "" : "locked-card"}" style="cursor:default;display:flex;flex-direction:column;justify-content:space-between">
                <div>
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                    <span class="sticker ${unlocked ? "sticker-acid" : "sticker-ink"}">TIER ${cfg.tier}${cfg.bo3Final ? " · BO3 FINAL" : ""}</span>
                    ${wonTier ? `<span class="sticker sticker-cobalt">&#9733; CHAMPION</span>` : ""}
                  </div>
                  <div style="font-family:var(--font-display);font-style:italic;font-weight:700;font-size:1.12rem;text-transform:uppercase">${escapeHtml(cfg.cupName)}</div>
                  <p class="small muted" style="margin:6px 0 10px">${escapeHtml(cfg.name)} · Avg Opp OVR ~${cfg.oppBaseOvr} · Entry: ${cfg.entry > 0 ? fmtMoney(cfg.entry) : "INVITE"} · Prize: ${fmtMoney(cfg.prize)}</p>
                </div>
                ${unlocked
                  ? `<button class="btn btn-acid btn-sm" style="width:100%" onclick="runAction('start_cup',{tier:${cfg.tier}})">ENTER ${escapeHtml(cfg.cupName)} (${cfg.entry > 0 ? fmtMoney(cfg.entry) : "FREE"}) &#9658;</button>`
                  : `<button class="btn btn-sm" style="width:100%" disabled>WIN TIER ${cfg.tier - 1} CUP OR SIGN PRO CONTRACT TO UNLOCK</button>`
                }
              </div>`;
          }).join("")}
        </div>
      </div>`;
  }

  const tierCfg = APP.meta.tiers[t.tier || 1] || APP.meta.tiers[1];
  return `
    ${cupBlock}
    <div class="card">
      <div class="card-head">
        <div>
          <div class="card-title">${escapeHtml(tierCfg.name).toUpperCase()}</div>
          <div class="card-sub">MATCHDAY ${t.matchday}/${t.rivals.length} · SPLIT PAYOUT AFTER FINAL MATCHDAY</div>
        </div>
        <button class="btn btn-acid btn-sm" onclick="runAction('play_team_matchday')">PLAY MATCHDAY (VETO) &#9658;</button>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>#</th><th>SQUAD</th><th>OVR</th><th>W</th><th>L</th><th>DIFF</th><th>PTS</th></tr></thead>
          <tbody>
            ${APP.standings
              .map(
                (r) => `
                <tr class="${r.is_player ? "player-row" : ""}">
                  <td class="mono"><strong>${r.rank}</strong></td>
                  <td><strong>${escapeHtml(r.name)}</strong> <span class="muted mono">[${escapeHtml(r.tag)}]</span></td>
                  <td class="mono">${r.ovr}</td>
                  <td class="mono">${r.wins}</td>
                  <td class="mono">${r.losses}</td>
                  <td class="mono ${r.round_diff >= 0 ? "text-emerald" : "text-vermilion"}">${r.round_diff >= 0 ? "+" : ""}${r.round_diff}</td>
                  <td class="mono"><strong>${r.points}</strong></td>
                </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderEvents() {
  const c = APP.career;
  const isTeam = c.stage === "team" && c.team;
  if (!isTeam) {
    $("tab-events").innerHTML = renderLiveEventsContent();
    return;
  }
  $("tab-events").innerHTML = `
    <div class="subtab-bar">
      <button class="btn btn-sm ${APP.eventsSubTab === "circuit" ? "btn-acid" : "btn-ink"}" onclick="APP.eventsSubTab='circuit';renderEvents();">PRO CIRCUIT &amp; CUPS</button>
      <button class="btn btn-sm ${APP.eventsSubTab === "live" ? "btn-acid" : "btn-ink"}" onclick="APP.eventsSubTab='live';renderEvents();">WATCH PRO EVENTS</button>
    </div>
    ${APP.eventsSubTab === "circuit" ? renderLocalCircuitContent() : renderLiveEventsContent()}
  `;
}

/* ---------- Tab 06: SCENE & HOF (Social Media, Leaderboards, Live Comp Brackets, Hall of Fame) ---------- */

function submitSocialPost() {
  const inp = $("input-social-post");
  if (!inp) return;
  const txt = inp.value;
  if (!txt.trim()) {
    showToast("Write a post or highlight update first!", true);
    return;
  }
  runAction("create_post", { text: txt });
}

function renderSocialFeedSubtab(c) {
  const posts = c.social_feed || [];
  return `
    <div class="card halftone-corner">
      <div class="card-head">
        <div>
          <div class="card-title">STRIKEFEED // ESPORTS SOCIAL MEDIA</div>
          <div class="card-sub">Team announcements, Academy call-ups, tournament trash talk, and your own fan posts (@${escapeHtml(c.player.handle)} · ${c.fans} fans)</div>
        </div>
        <span class="sticker sticker-acid">LIVE SCENE FEED</span>
      </div>

      <div class="social-composer">
        <input id="input-social-post" type="text" maxlength="220" placeholder="Post a frag clip, scrim update, or callout to build your fanbase (1h, -4 STA)..." onkeydown="if(event.key==='Enter') submitSocialPost();" />
        <button class="btn btn-acid btn-sm" onclick="submitSocialPost()">POST UPDATE (1H · +FANS) &#9658;</button>
      </div>

      <div class="social-feed-list">
        ${posts.map((post) => `
          <div class="social-post-card ${post.is_player ? "is-player-post" : ""}">
            <div class="social-post-head">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                <span class="sticker sticker-ink" style="font-size:0.62rem">${escapeHtml(post.tag || "SZ")}</span>
                <strong>${escapeHtml(post.author)}</strong>
                ${post.verified ? `<span class="social-verified" title="Verified Esports Account">&#10003;</span>` : ""}
                <span class="mono small muted">${escapeHtml(post.handle)} · DAY ${post.day} ${escapeHtml(post.clock || "")}</span>
              </div>
              <span class="sticker ${post.category === "CHAMPION" || post.category === "ROSTER / CALL-UP" ? "sticker-acid" : "sticker-cobalt"}" style="font-size:0.62rem">${escapeHtml(post.category || "SCENE")}</span>
            </div>
            <div class="social-post-body">${escapeHtml(post.text)}</div>
            <div class="social-post-actions">
              <button class="btn btn-sm ${post.liked ? "btn-acid" : "btn-ghost"}" onclick="runAction('like_post',{post_id:'${post.id}'})">
                ${post.liked ? "&#9829; LIKED" : "&#9825; LIKE"} (${(post.likes || 0).toLocaleString()})
              </button>
              <button class="btn btn-sm btn-ghost" onclick="runAction('reply_post',{post_id:'${post.id}',text:'GGs! Respect the grind.'})">REPLY: GGs</button>
              <button class="btn btn-sm btn-ghost" onclick="runAction('reply_post',{post_id:'${post.id}',text:'See you on LAN soon!'})">REPLY: SEE YOU ON LAN</button>
              <button class="btn btn-sm btn-ghost" onclick="runAction('reply_post',{post_id:'${post.id}',text:'Drop us a scrim invite!'})">REPLY: SCRIM US</button>
            </div>
            ${post.replies && post.replies.length ? `
              <div class="social-replies">
                ${post.replies.slice(-3).map((r) => `<div><strong class="text-cobalt">${escapeHtml(r.handle)}</strong>: ${escapeHtml(r.text)}</div>`).join("")}
              </div>` : ""}
          </div>
        `).join("")}
      </div>
    </div>
  `;
}

function renderLeaderboardsSubtab(c) {
  if (!window.WorldScene) return "";
  const players = WorldScene.getTopPlayersLeaderboard(c).slice(0, 20);
  const teams = WorldScene.getWorldTeamLeaderboard(c);

  return `
    <div class="card halftone-corner">
      <div class="card-head">
        <div>
          <div class="card-title">BEST PLAYERS GLOBAL STATS LEADERBOARD (TOP 20)</div>
          <div class="card-sub">Ranked by Rating 2.0 across Tier 1–4 &amp; Academy circuits — click ANY player row to inspect their Full Skillset (Weapons, Maps &amp; Tactical IQ)!</div>
        </div>
        <span class="sticker sticker-acid">CLICK ROW FOR FULL SKILLSET</span>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>#</th><th>PLAYER</th><th>TEAM</th><th>ROLE</th><th>OVR</th><th>RTG 2.0</th><th>K/D</th><th>ADR</th><th>HS%</th><th>SIGNATURE WEAPON</th><th>BEST MAP</th></tr>
          </thead>
          <tbody>
            ${players.map((pl) => `
              <tr class="clickable-row ${pl.isMe ? "player-row" : ""}" onclick="openPlayerProfile('${pl.id}')">
                <td class="mono"><strong>${pl.rank}</strong></td>
                <td><strong>${escapeHtml(pl.handle)}</strong>${pl.isMe ? ` <span class="sticker sticker-acid" style="font-size:0.58rem">YOU</span>` : ""}</td>
                <td class="mono">${escapeHtml(pl.team_tag)}${pl.squad_type === "reserve" ? ` <span class="muted">(RES)</span>` : ""}</td>
                <td><span class="sticker sticker-cobalt" style="font-size:0.6rem">${escapeHtml(pl.role)}</span></td>
                <td class="mono"><strong>${pl.overall}</strong></td>
                <td class="mono text-cobalt"><strong>${pl.rating.toFixed(2)}</strong></td>
                <td class="mono">${Number(pl.kd).toFixed(2)}</td>
                <td class="mono">${pl.adr}</td>
                <td class="mono">${pl.hs_pct}%</td>
                <td class="mono small">${escapeHtml(pl.best_weapon)}</td>
                <td class="mono small">${escapeHtml(pl.best_map)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <div>
          <div class="card-title">WORLD TEAM RANKINGS &amp; RESERVE / ACADEMY ORGS</div>
          <div class="card-sub">Click any organization row to inspect BOTH their Main Roster (5) and Reserve/Academy Squad (5) + social profile!</div>
        </div>
        <span class="sticker sticker-ink">${teams.length} RANKED ORGS</span>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>#</th><th>ORGANIZATION</th><th>SOCIAL</th><th>TIER</th><th>MAIN OVR</th><th>RESERVE / ACADEMY</th><th>W-L</th><th>TROPHIES</th><th>WORLD PTS</th></tr>
          </thead>
          <tbody>
            ${teams.map((tm) => `
              <tr class="${tm.is_player_team ? "player-row" : ""} ${tm.id.startsWith("org_") ? "clickable-row" : ""}" ${tm.id.startsWith("org_") ? `onclick="openOrgRosterDrawer('${tm.id}')"` : ""}>
                <td class="mono"><strong>#${tm.rank}</strong></td>
                <td><strong>${escapeHtml(tm.name)}</strong> <span class="muted mono">[${escapeHtml(tm.tag)}]</span></td>
                <td class="mono small text-cobalt">${escapeHtml(tm.handle)}</td>
                <td class="mono">T${tm.tier}</td>
                <td class="mono"><strong>${tm.ovr}</strong></td>
                <td class="mono small">${tm.has_reserve ? `<span class="sticker sticker-ink" style="font-size:0.6rem">${escapeHtml(tm.reserve_tag)} · ${tm.reserve_ovr} OVR</span>` : `<span class="muted">—</span>`}</td>
                <td class="mono">${tm.wins}-${tm.losses}</td>
                <td class="mono">${tm.trophies}</td>
                <td class="mono"><strong>${tm.points}</strong></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderBracketsSubtab(c) {
  const brackets = c.world_brackets || [];
  return `
    <div class="card halftone-corner" style="margin-bottom:14px">
      <div class="card-head" style="margin-bottom:0;border-bottom:none;padding-bottom:0">
        <div>
          <div class="card-title">LIVE COMPETITION BRACKETS // GLOBAL &amp; ACADEMY CIRCUITS</div>
          <div class="card-sub">Ongoing 8-team knockout brackets advance automatically every Monday — or click below to sim the next live circuit round now!</div>
        </div>
        <button class="btn btn-acid btn-sm" onclick="runAction('advance_brackets')">SIM NEXT CIRCUIT ROUND &#9658;</button>
      </div>
    </div>

    ${brackets.map((br) => `
      <div class="card">
        <div class="card-head">
          <div>
            <div class="card-title">${escapeHtml(br.name)}</div>
            <div class="card-sub">${escapeHtml(br.tier_label)} · PRIZE POOL ${fmtMoney(br.prize_pool)} · ${br.champion ? `CHAMPION: ${escapeHtml(br.champion.name)} [${escapeHtml(br.champion.tag)}]` : `CURRENT STAGE: ${escapeHtml(br.rounds[br.stage_idx]?.name || "PLAYOFFS")}`}</div>
          </div>
          ${br.champion ? `<span class="sticker sticker-acid">&#9733; ${escapeHtml(br.champion.tag)} CHAMPION</span>` : `<span class="sticker sticker-vermilion">LIVE BRACKET</span>`}
        </div>

        <div class="world-bracket-grid">
          ${br.rounds.map((rd) => `
            <div class="wb-col">
              <div class="wb-col-head">${escapeHtml(rd.name)}</div>
              ${rd.matches.map((m) => {
                const aWin = m.winner && m.team_a && m.winner.tag === m.team_a.tag;
                const bWin = m.winner && m.team_b && m.winner.tag === m.team_b.tag;
                return `
                  <div class="wb-match">
                    <div class="wb-team-row ${aWin ? "winner" : ""}">
                      <span>${m.team_a ? `${escapeHtml(m.team_a.name)} [${escapeHtml(m.team_a.tag)}]` : "TBD"}</span>
                      <span>${m.score_a !== null ? m.score_a : "—"}</span>
                    </div>
                    <div class="wb-team-row ${bWin ? "winner" : ""}">
                      <span>${m.team_b ? `${escapeHtml(m.team_b.name)} [${escapeHtml(m.team_b.tag)}]` : "TBD"}</span>
                      <span>${m.score_b !== null ? m.score_b : "—"}</span>
                    </div>
                    <div class="wb-meta">
                      ${m.winner ? `${escapeHtml(m.map_name)}${m.mvp ? ` · MVP: ${escapeHtml(m.mvp)}` : ""}` : `UPCOMING · ${escapeHtml(m.map_name)}`}
                    </div>
                  </div>`;
              }).join("")}
            </div>
          `).join("")}
        </div>
      </div>
    `).join("")}
  `;
}

function renderHofSubtab(c) {
  if (!window.WorldScene) return "";
  const legends = [...WorldScene.HALL_OF_FAME];
  const prog = WorldScene.getPlayerHofProgress(c);

  return `
    <div class="card halftone-corner">
      <div class="card-head">
        <div>
          <div class="card-title">YOUR HALL OF FAME LEGACY TRACKER</div>
          <div class="card-sub">Meet all 4 career benchmarks to be immortalized alongside the greatest StrikeZone players of all time!</div>
        </div>
        ${prog.inducted
          ? `<span class="sticker sticker-acid">&#9733; HALL OF FAME LEGEND</span>`
          : prog.eligible
            ? `<button class="btn btn-acid btn-sm" onclick="runAction('induct_hof')">ENTER HALL OF FAME &#9733;</button>`
            : `<span class="sticker sticker-ink">${prog.checks.filter((x) => x.done).length}/4 COMPLETE</span>`
        }
      </div>
      <div class="grid-4" style="margin-bottom:0">
        ${prog.checks.map((ch) => `
          <div class="tactic-card ${ch.done ? "active" : ""}" style="cursor:default">
            <div class="mono small" style="font-weight:800">${ch.done ? "&#10003; COMPLETE" : "IN PROGRESS"}</div>
            <div style="font-family:var(--font-display);font-weight:700;font-size:0.94rem;margin:4px 0">${escapeHtml(ch.label)}</div>
            <div class="mono small muted">CURRENT: <strong>${escapeHtml(ch.cur)}</strong> / ${escapeHtml(ch.target)}</div>
          </div>
        `).join("")}
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <div>
          <div class="card-title">STRIKEZONE HALL OF FAME // ALL-TIME LEGENDS</div>
          <div class="card-sub">Click any Hall of Fame legend plaque to inspect their full historic Weapon Mastery, Map Proficiency &amp; Tactical IQ profile!</div>
        </div>
        <span class="sticker sticker-acid">${legends.length + (prog.inducted ? 1 : 0)} INDUCTEES</span>
      </div>
      <div class="hof-grid">
        ${prog.inducted ? `
          <div class="hof-card" style="border-color:var(--cobalt)" onclick="openPlayerProfile('me')">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                <span class="sticker sticker-acid">&#9733; INDUCTED · YOU</span>
                <span class="mono small text-acid">OVR ${c.player.overall}</span>
              </div>
              <div style="font-family:var(--font-display);font-style:italic;font-weight:700;font-size:1.35rem;margin-top:6px;text-transform:uppercase">${escapeHtml(c.player.handle)}</div>
              <div class="mono small muted-dark">${escapeHtml(c.player.role)} · ${c.team ? escapeHtml(c.team.name) : "Pro Legend"} · ${c.trophies.length} Trophies</div>
              <p class="small muted-dark" style="margin-top:6px">Rose from an unknown 18-year-old local grinder to immortal StrikeZone Hall of Fame legend!</p>
            </div>
            <div class="hof-stat-strip">
              <div class="hof-stat-box"><span>K/D</span><strong>${c.player.kd_ratio.toFixed(2)}</strong></div>
              <div class="hof-stat-box"><span>MATCHES</span><strong>${c.player.matches_played}</strong></div>
              <div class="hof-stat-box"><span>TROPHIES</span><strong>${c.trophies.length}</strong></div>
              <div class="hof-stat-box"><span>FANS</span><strong>${c.fans}</strong></div>
            </div>
          </div>` : ""}
        ${legends.map((leg) => `
          <div class="hof-card" onclick="openPlayerProfile('${leg.id}')">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                <span class="sticker sticker-acid">&#9733; HOF · ${escapeHtml(leg.era)}</span>
                <span class="mono small text-acid">PEAK ${leg.peak_ovr}</span>
              </div>
              <div style="font-family:var(--font-display);font-style:italic;font-weight:700;font-size:1.35rem;margin-top:6px;text-transform:uppercase">${escapeHtml(leg.handle)} <span class="sticker sticker-cobalt" style="font-size:0.62rem;vertical-align:middle">${escapeHtml(leg.role)}</span></div>
              <div class="mono small muted-dark">${escapeHtml(leg.real_name)} · ${escapeHtml(leg.teams)}</div>
              <p class="small muted-dark" style="margin-top:6px">${escapeHtml(leg.bio)}</p>
              <div class="mono small" style="margin-top:6px;color:var(--acid)">SIG: ${escapeHtml(leg.signature_weapon)} · BEST MAP: ${escapeHtml(leg.best_map)}</div>
            </div>
            <div class="hof-stat-strip">
              <div class="hof-stat-box"><span>RTG 2.0</span><strong>${leg.career_rating}</strong></div>
              <div class="hof-stat-box"><span>K/D</span><strong>${leg.career_kd}</strong></div>
              <div class="hof-stat-box"><span>MAJORS</span><strong>${leg.majors}</strong></div>
              <div class="hof-stat-box"><span>LANS</span><strong>${leg.lan_trophies}</strong></div>
            </div>
          </div>
        `).join("")}
      </div>
    </div>
  `;
}

function renderWorld() {
  const c = APP.career;
  const el = $("tab-world");
  if (!el || !c) return;
  el.innerHTML = `
    <div class="subtab-bar">
      <button class="btn btn-sm ${APP.worldSubTab === "social" ? "btn-acid" : "btn-ink"}" onclick="APP.worldSubTab='social';renderWorld();">STRIKEFEED SOCIAL (${(c.social_feed || []).length})</button>
      <button class="btn btn-sm ${APP.worldSubTab === "leaderboards" ? "btn-acid" : "btn-ink"}" onclick="APP.worldSubTab='leaderboards';renderWorld();">PLAYER &amp; TEAM LEADERBOARDS</button>
      <button class="btn btn-sm ${APP.worldSubTab === "brackets" ? "btn-acid" : "btn-ink"}" onclick="APP.worldSubTab='brackets';renderWorld();">LIVE COMP BRACKETS</button>
      <button class="btn btn-sm ${APP.worldSubTab === "hof" ? "btn-acid" : "btn-ink"}" onclick="APP.worldSubTab='hof';renderWorld();">HALL OF FAME &#9733;</button>
    </div>
    ${
      APP.worldSubTab === "social"
        ? renderSocialFeedSubtab(c)
        : APP.worldSubTab === "leaderboards"
          ? renderLeaderboardsSubtab(c)
          : APP.worldSubTab === "brackets"
            ? renderBracketsSubtab(c)
            : renderHofSubtab(c)
    }
  `;
}

/* ---------- Master Render ---------- */

function render() {
  if (!APP.career) {
    $("app").classList.add("hidden");
    openStartModal(false, false);
    return;
  }
  $("start-modal").classList.add("hidden");
  $("app").classList.remove("hidden");
  renderHeader();
  if (!APP.liveMatch) {
    renderHome();
    renderTraining();
    renderTeams();
    renderEvents();
    renderWorld();
  }
}

/* ---------- Wire Controls ---------- */

document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.onclick = () => switchTab(btn.dataset.tab);
});

$("btn-hdr-sleep").onclick = () => runAction("daily", { kind: "sleep" });
$("btn-hdr-sfx").onclick = () => toggleSfxMute();

$("btn-main-menu").onclick = (e) => {
  e.stopPropagation();
  toggleDropdown("main-menu-panel", $("btn-main-menu"));
};

$("menu-open-match").onclick = () => openMatchDrawer();
$("menu-open-journal").onclick = () => openJournalDrawer();
$("menu-save-career").onclick = () => {
  CareerEngine.save(APP.career);
  showToast("Career saved in browser storage.");
};
$("menu-new-journey").onclick = () => {
  closeAllMenus();
  openStartModal(true, true);
};

$("btn-continue-career").onclick = () => {
  const loaded = CareerEngine.load();
  if (loaded) {
    APP.career = loaded;
    APP.standings = CareerEngine.getStandings(loaded);
    render();
    showToast(`Welcome back, ${loaded.player.handle}!`);
  }
};
$("btn-show-new-form").onclick = () => openStartModal(false, true);
$("btn-back-to-menu").onclick = () => openStartModal(false, false);
$("btn-cancel-start").onclick = () => $("start-modal").classList.add("hidden");

$("btn-create-player").onclick = () => {
  APP.career = CareerEngine.createCareer($("input-handle").value, APP.selectedRole, APP.selectedTrait);
  APP.standings = CareerEngine.getStandings(APP.career);
  APP.hasSave = true;
  if (APP.liveMatch) exitTacticalMatch();
  switchTab("home");
  render();
  showToast(`Welcome to the local StrikeZone scene, ${APP.career.player.handle}!`);
};

$("btn-cancel-team").onclick = () => $("team-modal").classList.add("hidden");
$("btn-confirm-team").onclick = () => {
  $("team-modal").classList.add("hidden");
  const res = runAction("start_team", {
    team_name: $("input-team-name").value,
    team_tag: $("input-team-tag").value,
  });
  if (res && res.ok) {
    APP.eventsSubTab = "circuit";
    switchTab("home");
  }
};

$("btn-close-drawer").onclick = () => closeDrawer();
$("drawer-modal").onclick = (e) => {
  if (e.target === $("drawer-modal")) closeDrawer();
};

$("btn-close-veto").onclick = () => closeMapVeto();
$("veto-modal").onclick = (e) => {
  if (e.target === $("veto-modal")) closeMapVeto();
};

$("btn-close-drill").onclick = () => closeInteractiveDrill();

document.addEventListener("click", (e) => {
  if (!e.target.closest(".dropdown-wrap")) closeAllMenus();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeAllMenus();
    closeDrawer();
    closeMapVeto();
    closeInteractiveDrill();
    $("team-modal").classList.add("hidden");
  }
});

// Boot Standalone Engine
(function boot() {
  APP.hasSave = CareerEngine.hasSave();
  if (APP.hasSave) openStartModal(false, false);
  else openStartModal(false, true);
})();
