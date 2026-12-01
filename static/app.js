/* StrikeZone — Road to Pro Main UI Controller (Standalone + Live Top-Down Tactical Map) */

let APP = {
  career: null,
  standings: [],
  meta: window.CareerEngine.META,
  hasSave: false,
  activeTab: "home",
  eventsSubTab: "live",
  selectedRole: "Entry",
  selectedTrait: "aim_demon",
  eventPicks: {},
  broadcast: null,
  liveMatch: null,
  postMatchSummary: null,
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

function openDrawer(title, html) {
  closeAllMenus();
  $("drawer-title").textContent = title;
  $("drawer-body").innerHTML = html;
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
}

function showToast(msg, isError = false) {
  if (!msg) return;
  const el = $("toast");
  el.textContent = msg;
  el.classList.toggle("error", isError);
  el.classList.remove("hidden");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.add("hidden"), 4500);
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

/* ---------- Live Top-Down Tactical Match Controller ---------- */

function launchTacticalMatch(kind) {
  closeAllMenus();
  const built = CareerEngine.buildMatchContext(APP.career, kind);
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
  $("match-arena").innerHTML = `
    <div class="arena-shell">
      <div class="arena-topbar">
        <div>
          <div class="next-up-kicker">${escapeHtml(ctx.modeLabel)} · ${escapeHtml(ctx.map.name)} · ${m.isTeamCaptain ? "TEAM CAPTAIN MODE" : "SOLO PLAYER MODE"}</div>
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
            <canvas id="tactical-canvas" class="map-canvas" width="800" height="480" title="Click anywhere on the radar to move/reposition YOUR player"></canvas>
            <div class="caster-bar">
              <div><span class="caster-tag">CASTER //</span><span id="arena-caster-text">Broadcast live — ready for round start.</span></div>
              <span id="arena-round-banner" class="mono small text-acid"></span>
            </div>
            <div class="map-status-bar">
              <span>CLICK ON RADAR TO DIRECT YOUR PLAYER LIVE</span>
              <div class="map-legend">
                <span><span class="leg-dot" style="background:#C5D65C;border:1px solid #fff"></span>YOU</span>
                <span><span class="leg-dot" style="background:#3B6BD6"></span>TEAM</span>
                <span><span class="leg-dot" style="background:#CC4B49"></span>ENEMY</span>
                <span><span class="leg-dot" style="background:#E5A53A"></span>C4</span>
              </div>
            </div>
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
  if (rb) rb.textContent = m.phase === "match_end" ? "FINAL" : `R${m.round} · ${m.mySide}-SIDE`;

  const casterEl = $("arena-caster-text");
  if (casterEl) casterEl.textContent = m.casterLine || "";

  const bannerEl = $("arena-round-banner");
  if (bannerEl) bannerEl.textContent = m.roundBanner || "";

  const topCtrl = $("arena-top-controls");
  if (topCtrl) {
    if (m.phase === "match_end") {
      topCtrl.innerHTML = `<button class="btn btn-acid" onclick="exitTacticalMatch()">RETURN TO HUB &#9658;</button>`;
    } else {
      topCtrl.innerHTML = `
        <button class="btn btn-sm ${m.speed === 1 ? "btn-acid" : "btn-ink"}" onclick="APP.liveMatch.setSpeed(1)">1X</button>
        <button class="btn btn-sm ${m.speed === 2 ? "btn-acid" : "btn-ink"}" onclick="APP.liveMatch.setSpeed(2)">2X</button>
        <button class="btn btn-sm ${m.autoPlay ? "btn-cobalt" : "btn-ink"}" onclick="APP.liveMatch.toggleAutoPlay()">AUTO: ${m.autoPlay ? "ON" : "OFF"}</button>
        <button class="btn btn-sm btn-ink" onclick="APP.liveMatch.simCurrentRound()">SIM ROUND</button>
        <button class="btn btn-sm btn-ink" onclick="APP.liveMatch.simToFinish()">SIM MATCH</button>
      `;
    }
  }

  // Tactics dock: SOLO = you only control YOUR OWN player (PUG team does what it wants!); TEAM CAPTAIN = full 5-man playbook!
  const tacSlot = $("arena-tactics-slot");
  if (tacSlot) {
    const isT = m.mySide === "T";
    const actionBtn =
      m.phase === "pre_round"
        ? `<button class="btn btn-acid" onclick="APP.liveMatch.startNextRound()">START ROUND ${m.round} &#9658;</button>`
        : m.phase === "live"
          ? `<span class="sticker sticker-vermilion">LIVE · CLICK LANE OR RADAR TO ROTATE</span>`
          : `<span class="sticker sticker-ink">MATCH FINISHED</span>`;

    if (!m.isTeamCaptain) {
      // SOLO / PARTIAL PUG MODE — Teammates act autonomously, you control YOUR player!
      tacSlot.innerHTML = `
        <div class="tactics-dock-head">
          <div>
            <strong style="font-family:var(--font-display);font-style:italic;text-transform:uppercase;font-size:1rem">
              YOUR PLAYER MOVE (${isT ? "T-SIDE" : "CT-SIDE"})
            </strong>
            <span class="mono small muted" style="margin-left:8px">PUG TEAMMATES DO THEIR OWN THING — YOU PLAY YOUR OWN ROLE</span>
          </div>
          ${actionBtn}
        </div>

        ${m.pugCommsLine ? `<div class="voice-bar">${escapeHtml(m.pugCommsLine)}</div>` : ""}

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
      // FULL 5-MAN TEAM CAPTAIN MODE — Full team tactics + personal playstyle!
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

  // Post-match banner
  const postSlot = $("arena-post-slot");
  if (postSlot) {
    if (APP.postMatchSummary) {
      const pm = APP.postMatchSummary;
      const won = pm.myScore > pm.oppScore;
      const mmrStr = pm.mmrDelta ? ` · MMR ${pm.mmrDelta > 0 ? "+" : ""}${pm.mmrDelta}` : "";
      postSlot.innerHTML = `
        <div class="post-match-card">
          <div>
            <div style="font-family:var(--font-display);font-style:italic;font-weight:700;font-size:1.3rem;text-transform:uppercase">
              ${won ? "VICTORY" : "DEFEAT"} ${pm.myScore} - ${pm.oppScore} · YOU: ${pm.myKills}/${pm.myDeaths}/${pm.myAssists} (${pm.myRating} RTG)
            </div>
            <div class="mono small" style="margin-top:3px">
              GROWTH: ${escapeHtml(pm.growthNote)}${escapeHtml(mmrStr)}${escapeHtml(pm.rankPromo || "")}${escapeHtml(pm.extraNote || "")}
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

  // Alive pip dots in top bar
  const myAgents = m.agents.filter((a) => a.team === "my");
  const oppAgents = m.agents.filter((a) => a.team === "opp");
  const pipsMy = $("arena-pips-my");
  const pipsOpp = $("arena-pips-opp");
  if (pipsMy) pipsMy.innerHTML = myAgents.map((a) => `<span class="alive-pip ${a.alive ? "" : "dead"}"></span>`).join("");
  if (pipsOpp) pipsOpp.innerHTML = oppAgents.map((a) => `<span class="alive-pip opp ${a.alive ? "" : "dead"}"></span>`).join("");

  const renderRosterRow = (a, isOpp) => {
    const st = m.stats[a.id] || { kills: 0, deaths: 0, assists: 0 };
    const hp = a.alive ? Math.max(0, Math.round(a.hp)) : 0;
    return `
      <div class="caster-player-row ${a.isMe ? "is-me" : ""} ${isOpp ? "opp-row" : ""} ${a.alive ? "" : "is-dead"}">
        <span class="cpr-num">${a.num}</span>
        <div>
          <div style="display:flex;justify-content:space-between;gap:4px">
            <strong>${escapeHtml(a.handle)}</strong>
            <span class="muted">${a.alive ? `${hp}HP` : "DEAD"}</span>
          </div>
          <div class="cpr-hp-track"><div class="cpr-hp-fill" style="width:${hp}%"></div></div>
        </div>
        <span style="font-weight:800">${st.kills}-${st.deaths}-${st.assists}</span>
      </div>`;
  };

  const rMy = $("arena-roster-my");
  const rOpp = $("arena-roster-opp");
  if (rMy) rMy.innerHTML = myAgents.map((a) => renderRosterRow(a, false)).join("");
  if (rOpp) rOpp.innerHTML = oppAgents.map((a) => renderRosterRow(a, true)).join("");
}

/* ---------- Action Dispatcher (Local Client Engine) ---------- */

function runAction(action, params = {}) {
  closeAllMenus();
  const c = APP.career;
  if (!c) return;

  if (action === "play_practice") {
    launchTacticalMatch(params.use_stack ? "stack" : "solo");
    return;
  }
  if (action === "play_team_matchday") {
    launchTacticalMatch("team_league");
    return;
  }
  if (action === "play_cup_match") {
    launchTacticalMatch("cup_match");
    return;
  }

  let res = { ok: false, message: "Unknown action." };
  if (action === "practice") res = CareerEngine.practice(c, params.kind);
  else if (action === "scout_lfg") res = CareerEngine.scoutLfg(c);
  else if (action === "add_friend") res = CareerEngine.addFriend(c, params.player_id);
  else if (action === "toggle_stack") res = CareerEngine.toggleStack(c, params.friend_id);
  else if (action === "remove_friend") res = CareerEngine.removeFriend(c, params.friend_id);
  else if (action === "start_team") res = CareerEngine.startTeam(c, params.team_name, params.team_tag);
  else if (action === "set_tactic") res = CareerEngine.setTactic(c, params.tactic_key);
  else if (action === "start_cup") res = CareerEngine.startCup(c, params.tier);
  else if (action === "close_cup") res = CareerEngine.closeCup(c);
  else if (action === "watch_event") res = CareerEngine.watchEvent(c, params.event_id, params.attend_lan, params.pick_side);

  APP.standings = CareerEngine.getStandings(APP.career);
  APP.hasSave = CareerEngine.hasSave();
  if (res.message) showToast(res.message, !res.ok);
  render();
  if (res.live_event) startLiveBroadcast(res.live_event);
  return res;
}

/* ---------- Start / Player Creation Modal ---------- */

function renderCreationPickers() {
  const roles = APP.meta.roles;
  const traits = Object.values(APP.meta.traits);

  $("role-picker").innerHTML = roles
    .map(
      (r) => `
      <button type="button" class="role-chip ${APP.selectedRole === r ? "selected" : ""}" data-role="${r}">
        ${escapeHtml(r)}
      </button>`
    )
    .join("");
  $("role-picker").querySelectorAll(".role-chip").forEach((el) => {
    el.onclick = () => {
      APP.selectedRole = el.dataset.role;
      renderCreationPickers();
    };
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
    el.onclick = () => {
      APP.selectedTrait = el.dataset.trait;
      renderCreationPickers();
    };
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

function renderJerseyCard(member, { isMe = false, showActions = false, isTeam = false } = {}) {
  const stamColor = member.stamina < 40 ? "#CC4B49" : member.stamina < 70 ? "#C98A2E" : "#1C1D22";
  const morColor = member.morale < 45 ? "#CC4B49" : "#365BB5";
  const topRight = isMe
    ? `YOU · AGE ${member.age}`
    : member.in_stack
      ? `BOND ${member.bond}`
      : `BENCH`;
  return `
    <div class="jersey-card ${isMe ? "star-card" : ""} ${!isMe && !member.in_stack ? "bench-card" : ""}">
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
        <div class="jersey-meta">AGE ${member.age} · POT ${member.potential}</div>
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
              <button class="btn btn-sm ${member.in_stack ? "" : "btn-acid"}" onclick="runAction('toggle_stack',{friend_id:'${member.id}'})">${member.in_stack ? (isTeam ? "BENCH" : "LEAVE") : (isTeam ? "START" : "STACK")}</button>
              ${!member.in_stack ? `<button class="btn btn-sm btn-danger" onclick="runAction('remove_friend',{friend_id:'${member.id}'})">DROP</button>` : ""}
            </div>`
            : ""
        }
      </div>
    </div>
  `;
}

function renderMatchRecapHtml(m) {
  if (!m) return `<p class="muted small mono">NO MATCHES PLAYED YET. QUEUE YOUR FIRST PRACTICE MATCH ON THE HOME SCREEN.</p>`;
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
          : `<p class="muted small mono">NO TROPHIES YET — BUILD YOUR 5-STACK AND WIN YOUR FIRST LOCAL LAN CUP.</p>`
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

/* ---------- Header & Nav ---------- */

function renderHeader() {
  const c = APP.career;
  const p = c.player;
  const isTeam = c.stage === "team" && c.team;
  const stackCount = c.friends.filter((f) => f.in_stack).length;

  $("hdr-badge").textContent = isTeam ? c.team.tag : `${p.age}`;
  $("hdr-title").textContent = isTeam ? c.team.name : p.handle;
  $("hdr-time").textContent = `WK ${pad2(c.week)} · ${c.day_of_week} · AGE ${p.age}`;
  $("hdr-rank").textContent = isTeam
    ? `TIER ${c.team.tier} · ${APP.meta.tiers[c.team.tier].name.toUpperCase()}`
    : `${p.rank_name.toUpperCase()} · ${p.mmr} MMR`;
  $("hdr-cash").textContent = fmtMoney(c.cash);
  $("hdr-fans").textContent = c.fans;

  $("menu-age-pot").textContent = `${p.age} · POT ${p.potential}`;
  $("menu-kd").textContent = p.kd_ratio.toFixed(2);
  $("menu-hype").textContent = c.hype;

  $("nav-friends-btn").innerHTML = isTeam
    ? `<span class="nav-idx">02</span> TEAM &amp; FRIENDS`
    : `<span class="nav-idx">02</span> FRIENDS (${stackCount}/4)`;

  $("nav-events-btn").innerHTML = isTeam
    ? `<span class="nav-idx">03</span> CIRCUIT &amp; LIVE`
    : `<span class="nav-idx">03</span> LIVE EVENTS`;
}

/* ---------- Tab 01: HOME ---------- */

function renderPracticeDropdown(isTeam) {
  return `
    <div class="dropdown-wrap">
      <button type="button" class="btn btn-cobalt" id="btn-practice-menu" onclick="toggleDropdown('practice-menu-panel', this)" aria-expanded="false">
        PRACTICE &amp; GROW &#9662;
      </button>
      <div class="dropdown-menu dropdown-menu-right hidden" id="practice-menu-panel">
        <div class="dropdown-head">DAILY TRAINING (1 DAY)</div>
        ${
          isTeam
            ? `<button type="button" class="dropdown-item" onclick="runAction('practice',{kind:'team_scrim'})">
                <span>5v5 Team Scrims<span class="dropdown-item-sub">Whole squad +2 TEAM, +1 SENS, +6% Chem</span></span>
                <span class="mono small">-14 STA</span>
              </button>`
            : ""
        }
        <button type="button" class="dropdown-item" onclick="runAction('practice',{kind:'aim_drill'})">
          <span>Aim Lab &amp; Deathmatch<span class="dropdown-item-sub">+2 AIM mechanics grind</span></span>
          <span class="mono small">-12 STA</span>
        </button>
        <button type="button" class="dropdown-item" onclick="runAction('practice',{kind:'vod_study'})">
          <span>Study Pro VODs &amp; Lineups<span class="dropdown-item-sub">+2 SENSE game intelligence</span></span>
          <span class="mono small">-8 STA</span>
        </button>
        <button type="button" class="dropdown-item" onclick="runAction('practice',{kind:'retakes'})">
          <span>Retake Servers &amp; Comms<span class="dropdown-item-sub">+2 TEAM, +1 AIM (+Stack Bond)</span></span>
          <span class="mono small">-10 STA</span>
        </button>
        <div class="dropdown-sep"></div>
        <button type="button" class="dropdown-item" onclick="runAction('practice',{kind:'rest'})">
          <span>Rest &amp; Reset<span class="dropdown-item-sub">+38 Stamina, +12 Morale</span></span>
          <span class="mono small">RECOVER</span>
        </button>
        <button type="button" class="dropdown-item" onclick="runAction('practice',{kind:'side_hustle'})">
          <span>Part-Time Shift &amp; Stream<span class="dropdown-item-sub">+$140–220 savings, +Fans</span></span>
          <span class="mono small">+CASH</span>
        </button>
      </div>
    </div>
  `;
}

function renderHome() {
  const c = APP.career;
  const p = c.player;
  const isTeam = c.stage === "team" && c.team;
  const stack = c.friends.filter((f) => f.in_stack);
  const lm = c.last_match;

  if (!isTeam) {
    const readyForTeam = stack.length >= 4;
    const stamClass = p.stamina < 40 ? "stat-fill-vermilion" : "stat-fill-lg";

    $("tab-home").innerHTML = `
      <div class="next-up-bar">
        <div>
          <div class="next-up-kicker">DAY ${c.day} · LIVE TOP-DOWN TACTICAL FPS</div>
          <div class="next-up-title">
            ${
              readyForTeam
                ? "YOUR 5-STACK IS READY — START YOUR TEAM!"
                : stack.length > 0
                  ? `${stack.length + 1}-STACK ONLINE (${stack.map((f) => escapeHtml(f.handle)).join(", ")})`
                  : "PLAY A LIVE TACTICAL PRACTICE MATCH OR TRAIN"
            }
          </div>
          <div class="next-up-sub">
            OVR ${p.overall} / POT ${p.potential} · ${escapeHtml(p.rank_name)} (${p.mmr} MMR) · STAMINA ${p.stamina}%
          </div>
        </div>
        <div class="next-up-actions">
          ${
            readyForTeam
              ? `<button class="btn btn-acid" onclick="openTeamModal()">START YOUR TEAM &#9658;</button>
                 <button class="btn" onclick="runAction('play_practice',{use_stack:true})">PLAY 5-STACK</button>`
              : stack.length > 0
                ? `<button class="btn btn-acid" onclick="runAction('play_practice',{use_stack:true})">PLAY ${stack.length + 1}-STACK &#9658;</button>
                   <button class="btn" onclick="runAction('play_practice',{use_stack:false})">SOLO MATCH</button>`
                : `<button class="btn btn-acid" onclick="runAction('play_practice',{use_stack:false})">PLAY PRACTICE MATCH &#9658;</button>`
          }
          ${renderPracticeDropdown(false)}
          <button class="btn btn-ink" onclick="switchTab('events')">LIVE EVENTS</button>
        </div>
      </div>

      <div class="hub-stage-grid">
        <div class="card card-chamfer halftone-corner" style="margin-bottom:0">
          <div class="card-head">
            <div>
              <div class="card-title">${escapeHtml(p.handle)} // PLAYER CARD</div>
              <div class="card-sub">AGE ${p.age} · ${escapeHtml(p.role).toUpperCase()} · ${escapeHtml(APP.meta.traits[p.trait]?.name || "")}</div>
            </div>
            <span class="sticker sticker-cobalt">${escapeHtml(p.rank_name)}</span>
          </div>

          <div class="player-hero-layout">
            ${renderJerseyCard(p, { isMe: true, showActions: false })}
            <div class="player-stats-panel">
              <div style="display:flex;flex-direction:column;gap:10px">
                <div class="stat-bar-row">
                  <span>AIM</span>
                  <div class="stat-track-lg"><div class="stat-fill-lg" style="width:${p.aim}%"></div></div>
                  <span style="text-align:right">${p.aim}</span>
                </div>
                <div class="stat-bar-row">
                  <span>SENSE</span>
                  <div class="stat-track-lg"><div class="stat-fill-lg stat-fill-cobalt" style="width:${p.sense}%"></div></div>
                  <span style="text-align:right">${p.sense}</span>
                </div>
                <div class="stat-bar-row">
                  <span>TEAM</span>
                  <div class="stat-track-lg"><div class="stat-fill-lg" style="width:${p.teamwork}%"></div></div>
                  <span style="text-align:right">${p.teamwork}</span>
                </div>
                <div class="stat-bar-row">
                  <span>STAMINA</span>
                  <div class="stat-track-lg"><div class="stat-fill-lg ${stamClass}" style="width:${p.stamina}%"></div></div>
                  <span style="text-align:right">${p.stamina}%</span>
                </div>
                <div class="stat-bar-row">
                  <span>MORALE</span>
                  <div class="stat-track-lg"><div class="stat-fill-lg stat-fill-cobalt" style="width:${p.morale}%"></div></div>
                  <span style="text-align:right">${p.morale}%</span>
                </div>
              </div>

              <div class="solo-mini-kpis">
                <div class="solo-kpi-box">
                  <span>RECORD</span>
                  <strong>${p.matches_won}W - ${p.matches_played - p.matches_won}L</strong>
                </div>
                <div class="solo-kpi-box">
                  <span>CAREER K/D</span>
                  <strong>${p.kd_ratio.toFixed(2)}</strong>
                </div>
                <div class="solo-kpi-box">
                  <span>5-STACK</span>
                  <strong>${stack.length + 1} / 5</strong>
                </div>
              </div>
            </div>
          </div>
        </div>

        <aside class="standings-tower">
          <div class="standings-tower-head">
            <div class="standings-tower-title">ROAD TO<br/>PRO</div>
            <div class="standings-tower-sub">
              <div>AGE ${p.age}</div>
              <div>DAY ${c.day}</div>
            </div>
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
            ${
              readyForTeam
                ? `<button class="btn btn-ink btn-sm" style="width:100%" onclick="openTeamModal()">START YOUR TEAM &#9658;</button>`
                : `<button class="btn btn-ink btn-sm" style="width:100%" onclick="switchTab('friends')">FIND FRIENDS (${stack.length}/4) &#9658;</button>`
            }
          </div>
        </aside>
      </div>

      <div class="hub-footer-strip">
        <div class="hub-last-pill">
          ${
            lm
              ? `<span class="sticker ${lm.won ? "sticker-acid" : "sticker-vermilion"}">${lm.won ? "W" : "L"} ${lm.my_score}-${lm.opp_score}</span>
                 <span>${escapeHtml(lm.map_name)} · ${lm.kills}/${lm.deaths}/${lm.assists} (${lm.rating} RTG)${lm.met_player ? ` · MET ${escapeHtml(lm.met_player.handle)}!` : ""}</span>`
              : `<span class="muted-dark">NO MATCHES PLAYED YET — PLAY A LIVE TOP-DOWN MATCH ABOVE OR WATCH A PRO EVENT.</span>`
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

  // Team Founded Hub
  const t = c.team;
  const cup = t.active_cup;
  const curRound = cup && !cup.eliminated && !cup.champion ? cup.rounds[cup.round_index] : null;
  const nextOpp = t.rivals[t.matchday % t.rivals.length];
  const squad = [p, ...stack];

  $("tab-home").innerHTML = `
    <div class="next-up-bar">
      <div>
        <div class="next-up-kicker">${curRound ? `LIVE CUP · ${escapeHtml(cup.name)}` : `TIER ${t.tier} CIRCUIT · MATCHDAY ${Math.min(7, t.matchday + 1)}/7`}</div>
        <div class="next-up-title">
          ${
            curRound
              ? `${escapeHtml(curRound.round_name)} VS ${escapeHtml(curRound.opponent.name)} [${escapeHtml(curRound.opponent.tag)}]`
              : `NEXT LEAGUE MATCH: VS ${escapeHtml(nextOpp.name)} [${escapeHtml(nextOpp.tag)}] (OVR ${nextOpp.ovr})`
          }
        </div>
        <div class="next-up-sub">
          CHEM ${t.chemistry}% · STAMINA ${p.stamina}% · LIVE TOP-DOWN TACTICAL CONTROL
        </div>
      </div>
      <div class="next-up-actions">
        ${
          curRound
            ? `<button class="btn btn-acid" onclick="runAction('play_cup_match')">PLAY ${escapeHtml(curRound.round_name)} &#9658;</button>`
            : `<button class="btn btn-acid" onclick="runAction('play_team_matchday')">PLAY MATCHDAY &#9658;</button>`
        }
        ${renderPracticeDropdown(true)}
        <button class="btn btn-ink" onclick="APP.eventsSubTab='circuit';switchTab('events');renderEvents();">CUPS &amp; LIVE</button>
      </div>
    </div>

    <div class="hub-stage-grid">
      <div class="card card-chamfer halftone-corner" style="margin-bottom:0">
        <div class="card-head">
          <div>
            <div class="card-title">${escapeHtml(t.name)} [${escapeHtml(t.tag)}] // STARTING FIVE</div>
            <div class="card-sub">RECORD ${t.wins}W-${t.losses}L · CHEMISTRY ${t.chemistry}% · CAPTAIN: ${escapeHtml(p.handle)}</div>
          </div>
          <button class="btn btn-sm" onclick="switchTab('friends')">ROSTER &amp; FRIENDS &#9658;</button>
        </div>

        <div class="jersey-grid">
          ${squad.map((m, idx) => renderJerseyCard(m, { isMe: idx === 0, showActions: false })).join("")}
        </div>
      </div>

      <aside class="standings-tower">
        <div class="standings-tower-head">
          <div class="standings-tower-title">LEAGUE<br/>STANDINGS</div>
          <div class="standings-tower-sub">
            <div>TIER ${t.tier}</div>
            <div>MD ${t.matchday}/7</div>
          </div>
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
          <button class="btn btn-ink btn-sm" style="width:100%" onclick="APP.eventsSubTab='circuit';switchTab('events');renderEvents();">ENTER TIER CUPS &#9658;</button>
        </div>
      </aside>
    </div>

    <div class="hub-footer-strip">
      <div class="hub-last-pill">
        ${
          lm
            ? `<span class="sticker ${lm.won ? "sticker-acid" : "sticker-vermilion"}">${lm.won ? "W" : "L"} ${lm.my_score}-${lm.opp_score}</span>
               <span>${escapeHtml(lm.mode)} · ${escapeHtml(lm.map_name)} · YOU: ${lm.kills}/${lm.deaths}/${lm.assists} (${lm.rating} RTG)</span>`
            : `<span class="muted-dark">YOUR TEAM IS REGISTERED — PLAY YOUR FIRST LEAGUE MATCHDAY ABOVE!</span>`
        }
      </div>
      <div class="hub-footer-buttons">
        ${lm ? `<button class="btn btn-sm btn-ink" onclick="openMatchDrawer()">MATCH RECAP &#9658;</button>` : ""}
        <button class="btn btn-sm btn-ink" onclick="openJournalDrawer()">TROPHIES (${c.trophies.length})</button>
      </div>
    </div>
  `;
}

/* ---------- Tab 02: FRIENDS & STACK / TEAM ---------- */

function openTeamModal() {
  $("team-modal").classList.remove("hidden");
}

function renderFriends() {
  const c = APP.career;
  const p = c.player;
  const isTeam = c.stage === "team" && c.team;
  const stack = c.friends.filter((f) => f.in_stack);
  const benchFriends = c.friends.filter((f) => !f.in_stack);
  const emptyCount = Math.max(0, 4 - stack.length);

  const slotsHtml = [
    renderJerseyCard(p, { isMe: true, showActions: false }),
    ...stack.map((f) => renderJerseyCard(f, { isMe: false, showActions: true, isTeam })),
    ...Array.from({ length: emptyCount }, (_, i) => `
      <div class="empty-slot-card">
        <div class="empty-slot-plus">+</div>
        <strong>OPEN SLOT ${stack.length + i + 2}/5</strong>
        <span>Add a friend from your lobbies below</span>
      </div>
    `),
  ].join("");

  $("tab-friends").innerHTML = `
    <div class="card halftone-corner">
      <div class="card-head">
        <div>
          <div class="card-title">${isTeam ? `${escapeHtml(c.team.name)} STARTING FIVE` : `YOUR 5-STACK (${stack.length + 1}/5)`}</div>
          <div class="card-sub">${isTeam ? "Manage your active starters or swap friends from your bench." : "Add 4 friends to unlock founding your own StrikeZone team."}</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${
            !isTeam && stack.length >= 4
              ? `<button class="btn btn-acid" onclick="openTeamModal()">START YOUR TEAM &#9658;</button>`
              : !isTeam && stack.length > 0
                ? `<button class="btn btn-acid btn-sm" onclick="runAction('play_practice',{use_stack:true})">PLAY ${stack.length + 1}-STACK &#9658;</button>`
                : ""
          }
        </div>
      </div>

      <div class="jersey-grid-lg">${slotsHtml}</div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-head">
          <div>
            <div class="card-title">PLAYERS YOU MET &amp; LFG</div>
            <div class="card-sub">Play matches or search Discord LFG to meet teammates</div>
          </div>
          <button class="btn btn-cobalt btn-sm" onclick="runAction('scout_lfg')">SEARCH LFG LOBBIES</button>
        </div>
        ${
          c.recent_players.length
            ? c.recent_players
                .map(
                  (rp) => `
                <div class="tactic-card" style="margin-bottom:10px;cursor:default">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
                    <div>
                      <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap">
                        <strong style="font-family:var(--font-display);text-transform:uppercase;font-size:1rem">${escapeHtml(rp.handle)}</strong>
                        <span class="sticker sticker-cobalt">${escapeHtml(rp.role)}</span>
                        <span class="badge badge-acid">OVR ${rp.overall} / POT ${rp.potential}</span>
                      </div>
                      <div class="small muted" style="margin-top:4px">${escapeHtml(rp.vibe)} · Age ${rp.age} · Met in ${escapeHtml(rp.met_where)}</div>
                    </div>
                    <button class="btn btn-sm btn-acid" onclick="runAction('add_friend',{player_id:'${rp.id}'})">+ ADD FRIEND</button>
                  </div>
                </div>`
                )
                .join("")
            : `<p class="muted small mono">NO RECENT LOBBY PLAYERS. PLAY A MATCH OR CLICK "SEARCH LFG LOBBIES".</p>`
        }
      </div>

      <div class="card">
        <div class="card-head">
          <div>
            <div class="card-title">BENCH / EXTRA FRIENDS (${benchFriends.length})</div>
            <div class="card-sub">Keep backup friends to rotate into your stack anytime</div>
          </div>
        </div>
        ${
          benchFriends.length
            ? benchFriends
                .map(
                  (bf) => `
                <div class="tactic-card" style="margin-bottom:10px;cursor:default">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
                    <div>
                      <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap">
                        <strong style="font-family:var(--font-display);text-transform:uppercase">${escapeHtml(bf.handle)}</strong>
                        <span class="sticker sticker-ink">${escapeHtml(bf.role)}</span>
                        <span class="badge">OVR ${bf.overall} · BOND ${bf.bond}</span>
                      </div>
                      <div class="small muted" style="margin-top:4px">${escapeHtml(bf.vibe)}</div>
                    </div>
                    <div style="display:flex;gap:6px">
                      <button class="btn btn-sm btn-acid" onclick="runAction('toggle_stack',{friend_id:'${bf.id}'})">INVITE</button>
                      <button class="btn btn-sm btn-danger" onclick="runAction('remove_friend',{friend_id:'${bf.id}'})">DROP</button>
                    </div>
                  </div>
                </div>`
                )
                .join("")
            : `<p class="muted small mono">ALL YOUR FRIENDS ARE IN YOUR ACTIVE STACK RIGHT NOW.</p>`
        }
      </div>
    </div>
  `;
}

/* ---------- Tab 03: LIVE EVENTS & CIRCUIT ---------- */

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
          <span class="live-pill ${b.done ? "finished" : ""}">
            ${b.done ? "FINAL" : `<span class="live-dot"></span> LIVE · R${latest.round}`}
          </span>
          <strong style="font-family:var(--font-display);text-transform:uppercase;letter-spacing:0.04em">
            ${escapeHtml(ev.event_name)} · ${escapeHtml(ev.stage)} · ${escapeHtml(ev.map_name)}
          </strong>
          <span class="badge badge-cobalt">ROOTING: ${escapeHtml(pickedTeam)}</span>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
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
        ${[...shown]
          .reverse()
          .slice(0, 8)
          .map(
            (r) => `
            <li class="${r.winner === "b" ? "side-b" : ""}">
              <strong>R${r.round} (${r.score_a}-${r.score_b})</strong> — ${escapeHtml(r.text)}
            </li>`
          )
          .join("")}
      </ul>

      ${
        b.done
          ? `<div class="live-takeaway">
              ${ev.picked_correct ? "YOUR PICK WON! " : ""}${escapeHtml(ev.takeaway)}
            </div>`
          : ""
      }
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
          <div class="card-title">STRIKEZONE PRO SCENE // WATCH AS A FAN</div>
          <div class="card-sub">Tune into live streams for free or buy an arena ticket to study pro POVs, boost morale, and meet local players.</div>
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
                  <div style="font-family:var(--font-display);font-style:italic;font-weight:700;font-size:1.02rem;text-transform:uppercase">${escapeHtml(ev.event_name)}</div>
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
                  <div class="mono small" style="margin-top:6px;font-weight:700">
                    ${escapeHtml(ev.team_a.name)} [${escapeHtml(ev.team_a.tag)}] <span class="muted">vs</span> ${escapeHtml(ev.team_b.name)} [${escapeHtml(ev.team_b.tag)}]
                  </div>
                  <div class="small muted" style="margin-top:4px">
                    Stars: ${escapeHtml(ev.team_a.star)} (${ev.team_a.ovr}) vs ${escapeHtml(ev.team_b.star)} (${ev.team_b.ovr})
                  </div>

                  <div class="pick-row">
                    <button type="button" class="pick-btn ${pick === "a" ? "picked" : ""}" onclick="pickEventSide('${ev.id}','a')">ROOT ${escapeHtml(ev.team_a.tag)}</button>
                    <button type="button" class="pick-btn ${pick === "b" ? "picked" : ""}" onclick="pickEventSide('${ev.id}','b')">ROOT ${escapeHtml(ev.team_b.tag)}</button>
                  </div>
                </div>

                <div style="display:flex;gap:6px;margin-top:6px">
                  <button class="btn btn-sm btn-acid" style="flex:1" onclick="runAction('watch_event',{event_id:'${ev.id}',attend_lan:false,pick_side:'${pick}'})">STREAM (FREE)</button>
                  <button class="btn btn-sm btn-cobalt" style="flex:1" onclick="runAction('watch_event',{event_id:'${ev.id}',attend_lan:true,pick_side:'${pick}'})">ARENA ($${ev.ticket_cost})</button>
                </div>
              </div>`;
          })
          .join("")}
      </div>
    </div>
  `;
}

function renderCircuitContent() {
  const c = APP.career;
  const t = c.team;
  const cup = t.active_cup;

  let cupBlock = "";
  if (cup) {
    const cur = !cup.eliminated && !cup.champion ? cup.rounds[cup.round_index] : null;
    cupBlock = `
      <div class="card">
        <div class="card-head">
          <div>
            <div class="card-title">ACTIVE CUP // ${escapeHtml(cup.name)} (TIER ${cup.tier})</div>
            <div class="card-sub">PRIZE: ${fmtMoney(cup.prize_pool)} · WIN THE FINAL TO PROMOTE TIERS</div>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            ${
              cur
                ? `<button class="btn btn-acid" onclick="runAction('play_cup_match')">PLAY ${escapeHtml(cur.round_name)} &#9658;</button>`
                : `<button class="btn btn-ink" onclick="runAction('close_cup')">CLOSE BRACKET</button>`
            }
          </div>
        </div>
        ${cup.outcome_message ? `<div style="margin-bottom:12px"><span class="sticker ${cup.champion ? "sticker-acid" : "sticker-vermilion"}">${escapeHtml(cup.outcome_message)}</span></div>` : ""}
        <div class="bracket-grid">
          ${cup.rounds
            .map((r, idx) => {
              const res = r.result;
              const isCur = !cup.eliminated && !cup.champion && idx === cup.round_index;
              const cls = res ? (res.won ? "won" : "lost") : isCur ? "current" : "";
              return `
              <div class="bracket-round ${cls}">
                <div class="bracket-round-tag">${escapeHtml(r.round_name)}</div>
                <div class="bracket-opp">VS ${escapeHtml(r.opponent.name)} [${escapeHtml(r.opponent.tag)}]</div>
                <div class="mono small muted" style="margin-top:4px">OVR ${r.opponent.ovr}</div>
                ${
                  res
                    ? `<div style="margin-top:10px"><span class="sticker ${res.won ? "sticker-acid" : "sticker-vermilion"}">${res.won ? "WIN" : "LOSS"} ${res.my_score}-${res.opp_score}</span></div>`
                    : `<div class="mono small" style="margin-top:10px;font-weight:800">${isCur ? "&#9658; NEXT UP" : "PENDING"}</div>`
                }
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
            <div class="card-title">TIER CHAMPIONSHIP CUPS</div>
            <div class="card-sub">Climb from Local LAN Open all the way to International Masters.</div>
          </div>
        </div>
        <div class="grid-4">
          ${Object.values(APP.meta.tiers)
            .map((tierSpec) => {
              const unlocked = tierSpec.tier <= t.tier;
              const won = tierSpec.tier <= t.highest_tier_won;
              const entry = 100 * tierSpec.tier;
              const prize = 600 * tierSpec.tier * tierSpec.tier;
              return `
              <div class="tactic-card ${unlocked ? "" : "locked-card"}" style="cursor:default;display:flex;flex-direction:column;justify-content:space-between">
                <div>
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                    <span class="sticker sticker-ink">TIER ${tierSpec.tier}</span>
                    ${won ? `<span class="sticker sticker-acid">&#9733; WON</span>` : ""}
                  </div>
                  <div style="font-family:var(--font-display);font-style:italic;font-weight:700;font-size:1.02rem;text-transform:uppercase">${escapeHtml(tierSpec.name)}</div>
                  <div class="mono small" style="margin-top:8px">ENTRY: <strong>${fmtMoney(entry)}</strong></div>
                  <div class="mono small text-cobalt" style="font-weight:800;margin-bottom:10px">PRIZE: ${fmtMoney(prize)}</div>
                </div>
                <button class="btn btn-sm ${unlocked ? "btn-acid" : ""}" style="width:100%" ${unlocked ? "" : "disabled"} onclick="runAction('start_cup',{tier:${tierSpec.tier}})">
                  ${unlocked ? "ENTER CUP &#9658;" : "LOCKED"}
                </button>
              </div>`;
            })
            .join("")}
        </div>
      </div>`;
  }

  return `
    ${cupBlock}
    <div class="card">
      <div class="card-head">
        <div>
          <div class="card-title">TIER ${t.tier} LEAGUE STANDINGS</div>
          <div class="card-sub">MATCHDAY ${t.matchday}/7 · SPLIT PAYOUT AFTER MD 7</div>
        </div>
        <button class="btn btn-acid btn-sm" onclick="runAction('play_team_matchday')">PLAY MATCHDAY &#9658;</button>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>#</th><th>TEAM</th><th>OVR</th><th>W</th><th>L</th><th>DIFF</th><th>PTS</th></tr></thead>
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
      <button class="btn btn-sm ${APP.eventsSubTab === "circuit" ? "btn-acid" : "btn-ink"}" onclick="APP.eventsSubTab='circuit';renderEvents();">LEAGUE &amp; CUPS</button>
      <button class="btn btn-sm ${APP.eventsSubTab === "live" ? "btn-acid" : "btn-ink"}" onclick="APP.eventsSubTab='live';renderEvents();">WATCH PRO EVENTS</button>
    </div>
    ${APP.eventsSubTab === "circuit" ? renderCircuitContent() : renderLiveEventsContent()}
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
    renderFriends();
    renderEvents();
  }
}

/* ---------- Wire Controls ---------- */

document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.onclick = () => switchTab(btn.dataset.tab);
});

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
  render();
  showToast(`Welcome to StrikeZone, ${APP.career.player.handle}!`);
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

document.addEventListener("click", (e) => {
  if (!e.target.closest(".dropdown-wrap")) closeAllMenus();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeAllMenus();
    closeDrawer();
    $("team-modal").classList.add("hidden");
  }
});

// Boot Standalone Engine
(function boot() {
  APP.hasSave = CareerEngine.hasSave();
  if (APP.hasSave) {
    // Show clean Title Screen menu ("Continue Career" / "Start New Journey")
    openStartModal(false, false);
  } else {
    openStartModal(false, true);
  }
})();
