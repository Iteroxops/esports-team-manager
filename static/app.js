let APP = {
  state: null,
  standings: {},
  meta: null,
  hasSave: false,
  activeTab: "overview",
  selectedTitleForNew: "strikezone",
  selectedRivalId: null,
  lastMatch: null,
};

const $ = (id) => document.getElementById(id);

function fmtMoney(n) {
  const sign = n < 0 ? "-" : "";
  return `${sign}$${Math.abs(Math.round(n)).toLocaleString()}`;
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

async function api(url, body = null) {
  const opts = body
    ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }
    : { method: "GET" };
  const res = await fetch(url, opts);
  const data = await res.json();
  APP.state = data.state;
  APP.standings = data.standings || {};
  APP.meta = data.meta;
  APP.hasSave = data.has_save;
  if (data.match) APP.lastMatch = data.match;
  if (data.message) showToast(data.message, !data.ok);
  render();
  return data;
}

async function act(action, params = {}) {
  return api("/api/action", { action, ...params });
}

function barHtml(val, color) {
  const pct = Math.max(0, Math.min(100, val));
  return `<span class="bar-wrap"><span class="bar-fill" style="width:${pct}%;background:${color}"></span></span>${pct}%`;
}

function renderBudgetSvg(history) {
  if (!history || history.length < 2) {
    return `<p class="muted small">Play at least one week to see your organization's financial trend.</p>`;
  }
  const w = 520, h = 150, pad = 22;
  const vals = history.map((p) => p.budget);
  const minV = Math.min(...vals, 0);
  const maxV = Math.max(...vals, minV + 1000);
  const pts = history.map((p, i) => {
    const x = pad + (i / (history.length - 1)) * (w - pad * 2);
    const y = h - pad - ((p.budget - minV) / (maxV - minV)) * (h - pad * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const areaPts = `${pad},${h - pad} ${pts.join(" ")} ${w - pad},${h - pad}`;
  return `
    <svg viewBox="0 0 ${w} ${h}" style="width:100%;height:150px;display:block">
      <defs>
        <linearGradient id="bgGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.35"/>
          <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.0"/>
        </linearGradient>
      </defs>
      <polygon points="${areaPts}" fill="url(#bgGrad)"/>
      <polyline points="${pts.join(" ")}" fill="none" stroke="#38bdf8" stroke-width="2.5"/>
      <text x="${pad}" y="14" fill="#8b9bb4" font-size="11">Peak: ${fmtMoney(maxV)}</text>
      <text x="${w - pad}" y="14" text-anchor="end" fill="#34d399" font-size="11">Current: ${fmtMoney(vals[vals.length - 1])}</text>
      <text x="${pad}" y="${h - 4}" fill="#8b9bb4" font-size="10">W${history[0].week}</text>
      <text x="${w - pad}" y="${h - 4}" text-anchor="end" fill="#8b9bb4" font-size="10">W${history[history.length - 1].week}</text>
    </svg>
  `;
}

function openNewGameModal(allowCancel = false) {
  $("new-game-modal").classList.remove("hidden");
  $("btn-load-existing").classList.toggle("hidden", !APP.hasSave || allowCancel);
  $("btn-cancel-modal").classList.toggle("hidden", !allowCancel);
  const picker = $("title-picker");
  picker.innerHTML = Object.values(APP.meta.titles)
    .map(
      (t) => `
      <div class="title-option ${APP.selectedTitleForNew === t.key ? "selected" : ""}" data-title="${t.key}">
        <h3>${t.name}</h3>
        <div class="badge badge-cyan" style="margin-bottom:6px">${t.genre} · ${t.roster_size}v${t.roster_size}</div>
        <p class="muted small">${t.description}</p>
      </div>`
    )
    .join("");
  picker.querySelectorAll(".title-option").forEach((el) => {
    el.onclick = () => {
      APP.selectedTitleForNew = el.dataset.title;
      openNewGameModal(allowCancel);
    };
  });
}

function renderHeader() {
  const s = APP.state;
  const div = s.divisions[s.active_title];
  const titleSpec = APP.meta.titles[s.active_title];
  const tierSpec = APP.meta.tiers[String(div.current_tier)];

  $("org-tag-badge").textContent = s.org_tag;
  $("org-name-display").textContent = s.org_name;
  $("org-time-display").textContent = `Season ${s.season} · Week ${s.week}`;
  $("stat-budget").textContent = fmtMoney(s.budget);
  $("stat-budget").className = `pill-value ${s.budget >= 0 ? "text-emerald" : "text-rose"}`;
  $("stat-payroll").textContent = `${fmtMoney(s.total_weekly_payroll)}/wk`;
  $("stat-rep").textContent = s.reputation;

  // Division Switcher
  const sw = $("division-switcher");
  sw.innerHTML = Object.values(APP.meta.titles)
    .map((t) => {
      const owned = Boolean(s.divisions[t.key]);
      if (owned) {
        const isAct = s.active_title === t.key;
        const d = s.divisions[t.key];
        return `<button class="div-pill ${isAct ? "active" : ""}" data-switch="${t.key}">
          ${t.name} <span class="muted">T${d.current_tier}</span>
        </button>`;
      }
      return `<button class="div-pill locked" data-launch="${t.key}" title="Launch ${t.name} division">
        + ${t.name} (${fmtMoney(t.unlock_cost)}, ${t.unlock_rep} Rep)
      </button>`;
    })
    .join("");

  sw.querySelectorAll("[data-switch]").forEach((b) => {
    b.onclick = () => act("switch_division", { title_key: b.dataset.switch });
  });
  sw.querySelectorAll("[data-launch]").forEach((b) => {
    b.onclick = () => act("launch_division", { title_key: b.dataset.launch });
  });

  // Sidebar summary
  $("side-div-name").textContent = `${titleSpec.name} (${titleSpec.genre})`;
  $("side-div-tier").textContent = `Tier ${div.current_tier} · ${tierSpec.name}`;
  $("side-div-ovr").textContent = div.average_overall;
  $("side-div-chem").textContent = `${div.chemistry}%`;
  $("side-div-wl").textContent = `${div.wins}-${div.losses}`;
}

function renderMatchBox(m) {
  if (!m) return `<p class="muted small">No matches played yet in this division.</p>`;
  const s = APP.state;
  return `
    <div class="match-banner">
      <div>
        <div class="small muted">${m.context}</div>
        <div style="font-weight:700;font-size:1.05rem">${s.org_name} [${s.org_tag}] vs ${m.opponent_name} [${m.opponent_tag}]</div>
        <div class="small muted">${m.tactical_note} · MVP: <strong class="text-cyan">${m.mvp_handle}</strong></div>
      </div>
      <div style="text-align:right">
        <div class="match-score ${m.won ? "text-emerald" : "text-rose"}">${m.player_score} - ${m.opponent_score}</div>
        <span class="badge ${m.won ? "badge-emerald" : "badge-rose"}">${m.won ? "VICTORY" : "DEFEAT"} (${m.score_unit})</span>
      </div>
    </div>
    <ul class="highlights-list">
      ${m.highlights.map((h) => `<li>${h}</li>`).join("")}
    </ul>
  `;
}

function renderOverview() {
  const s = APP.state;
  const div = s.divisions[s.active_title];
  const standings = APP.standings[s.active_title] || [];
  const myRow = standings.find((r) => r.is_player) || { rank: "-", points: 0 };
  const expiring = div.roster.filter((p) => p.contract_weeks <= 4);

  $("tab-overview").innerHTML = `
    <div class="grid-4">
      <div class="kpi-card">
        <div class="kpi-label">Active Divisions</div>
        <div class="kpi-val text-cyan">${Object.keys(s.divisions).length} / ${Object.keys(APP.meta.titles).length}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Org Record</div>
        <div class="kpi-val">${s.total_wins}W - ${s.total_losses}L</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">League Rank</div>
        <div class="kpi-val text-violet">#${myRow.rank} <span class="small muted">(${myRow.points} pts)</span></div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Trophies Won</div>
        <div class="kpi-val text-amber">${s.championships.length}</div>
      </div>
    </div>

    ${
      expiring.length
        ? `<div class="card" style="border-color:var(--amber)">
            <strong class="text-amber">Contract Alert:</strong>
            ${expiring.map((p) => `${p.handle} (${p.contract_weeks}w left)`).join(", ")} — visit <em>Squad & Tactics</em> to renew.
          </div>`
        : ""
    }

    <div class="grid-2">
      <div class="card">
        <div class="card-head">
          <div class="card-title">Organization Budget Trend</div>
          <span class="small muted">Last ${s.finance_history.length} weeks</span>
        </div>
        ${renderBudgetSvg(s.finance_history)}
      </div>

      <div class="card">
        <div class="card-head">
          <div class="card-title">Quick Actions</div>
          <span class="small muted">Advances 1 week</span>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:10px">
          <button class="btn btn-primary" onclick="act('play_league_matchday')">Play League Matchday</button>
          <button class="btn" onclick="act('weekly_action',{kind:'scrims'})">Team Scrims ($200)</button>
          <button class="btn" onclick="act('weekly_action',{kind:'mechanics'})">Mechanics Bootcamp ($300)</button>
          <button class="btn" onclick="act('weekly_action',{kind:'rest'})">Rest Week (Free)</button>
          <button class="btn btn-emerald" onclick="act('weekly_action',{kind:'sponsor'})">Sponsor Stream</button>
        </div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-head"><div class="card-title">Latest Match Recap</div></div>
        ${renderMatchBox(div.last_match)}
      </div>

      <div class="card">
        <div class="card-head"><div class="card-title">Org News &amp; Trophy Cabinet</div></div>
        ${
          s.championships.length
            ? `<div style="margin-bottom:12px">${s.championships
                .map((c) => `<span class="badge badge-amber" style="margin:0 6px 6px 0">★ ${c}</span>`)
                .join("")}</div>`
            : `<p class="muted small" style="margin-bottom:10px">No championships won yet — enter a Tier Cup in League & Playoffs!</p>`
        }
        <ul class="feed-list">
          ${[...s.history].reverse().slice(0, 12).map((h) => `<li>${h}</li>`).join("")}
        </ul>
      </div>
    </div>
  `;
}

function renderSquad() {
  const s = APP.state;
  const div = s.divisions[s.active_title];
  const spec = APP.meta.titles[s.active_title];
  const sorted = [...div.roster].sort((a, b) => Number(b.is_starter) - Number(a.is_starter) || b.overall - a.overall);

  $("tab-squad").innerHTML = `
    <div class="card">
      <div class="card-head">
        <div>
          <div class="card-title">${spec.name} Roster (${div.roster.filter((p) => p.is_starter).length}/${spec.roster_size} Starters)</div>
          <div class="small muted">Chemistry: ${div.chemistry}% · Weekly Squad Payroll: ${fmtMoney(div.weekly_payroll)}</div>
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Status</th><th>Handle</th><th>Role</th><th>Age</th><th>OVR / POT</th>
              <th>MECH / SENS / TEAM</th><th>Stamina</th><th>Morale</th><th>Contract</th><th>Salary</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${sorted
              .map((p) => {
                const cBadge = p.contract_weeks <= 4 ? "badge-amber" : "badge-cyan";
                return `
                <tr>
                  <td><span class="badge ${p.is_starter ? "badge-emerald" : ""}">${p.is_starter ? "STARTER" : "BENCH"}</span></td>
                  <td><strong>${p.handle}</strong></td>
                  <td>${p.role}</td>
                  <td>${p.age}</td>
                  <td><strong>${p.overall}</strong> <span class="muted">/ ${p.potential}</span></td>
                  <td>${p.mechanics} / ${p.game_sense} / ${p.teamwork}</td>
                  <td>${barHtml(p.stamina, p.stamina < 50 ? "#fb7185" : "#34d399")}</td>
                  <td>${barHtml(p.morale, "#38bdf8")}</td>
                  <td><span class="badge ${cBadge}">${p.contract_weeks}w</span></td>
                  <td>${fmtMoney(p.salary)}</td>
                  <td style="white-space:nowrap">
                    <button class="btn btn-sm" onclick="act('toggle_starter',{player_id:'${p.id}'})">${p.is_starter ? "Bench" : "Start"}</button>
                    <button class="btn btn-sm" onclick="act('renew_contract',{player_id:'${p.id}'})" title="Renew +16w for ${fmtMoney(p.salary * 2)}">Renew</button>
                    <button class="btn btn-sm btn-danger" onclick="act('release_player',{player_id:'${p.id}'})">Release</button>
                  </td>
                </tr>`;
              })
              .join("")}
          </tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <div>
          <div class="card-title">Tactical Playbook</div>
          <div class="small muted">Counter triangle: Aggressive beats Macro → Macro beats Defensive → Defensive beats Aggressive.</div>
        </div>
      </div>
      <div class="grid-4">
        ${Object.values(APP.meta.tactics)
          .map((t) => {
            const isAct = div.tactic_key === t.key;
            const counterTxt = t.counters
              ? `Beats ${APP.meta.tactics[t.counters].name}`
              : "No hard counters";
            return `
            <div class="tactic-card ${isAct ? "active" : ""}" onclick="act('set_tactic',{tactic_key:'${t.key}'})">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                <strong>${t.name}</strong>
                ${isAct ? `<span class="badge badge-cyan">ACTIVE</span>` : ""}
              </div>
              <p class="small muted" style="margin-bottom:8px">${t.description}</p>
              <div class="small text-cyan">${counterTxt}</div>
              <div class="small muted">Stamina drain: -${t.stamina_cost}/match</div>
            </div>`;
          })
          .join("")}
      </div>
    </div>
  `;
}

function renderLeague() {
  const s = APP.state;
  const div = s.divisions[s.active_title];
  const standings = APP.standings[s.active_title] || [];
  const nextOpp = div.rivals.length ? div.rivals[div.season_matchday % div.rivals.length] : null;
  const br = div.active_tournament;

  let bracketHtml = "";
  if (br) {
    const curRound = !br.eliminated && !br.champion ? br.rounds[br.round_index] : null;
    bracketHtml = `
      <div class="card" style="border-color:var(--violet)">
        <div class="card-head">
          <div>
            <div class="card-title">Active Bracket: ${br.name} (Tier ${br.tier})</div>
            <div class="small muted">Prize Pool: ${fmtMoney(br.prize_pool)}</div>
          </div>
          <div style="display:flex;gap:10px;align-items:center">
            ${
              curRound
                ? `<select onchange="act('set_tactic',{tactic_key:this.value})">
                    ${Object.values(APP.meta.tactics)
                      .map((t) => `<option value="${t.key}" ${div.tactic_key === t.key ? "selected" : ""}>Tactic: ${t.name}</option>`)
                      .join("")}
                  </select>
                  <button class="btn btn-primary" onclick="act('play_tournament_match')">Play ${curRound.round_name}</button>`
                : `<button class="btn" onclick="act('clear_tournament')">Close Bracket</button>`
            }
          </div>
        </div>
        ${br.outcome_message ? `<div class="badge ${br.champion ? "badge-emerald" : "badge-amber"}" style="margin-bottom:10px;font-size:0.88rem;padding:6px 12px">${br.outcome_message}</div>` : ""}
        <div class="bracket-grid">
          ${br.rounds
            .map((r, idx) => {
              const res = r.result;
              const opp = r.opponent;
              const isCur = !br.eliminated && !br.champion && idx === br.round_index;
              const cls = res ? (res.won ? "won" : "lost") : isCur ? "current" : "";
              const oppTac = APP.meta.tactics[opp.tactic_key]?.name || opp.tactic_key;
              return `
              <div class="bracket-round ${cls}">
                <div class="small muted" style="text-transform:uppercase">${r.round_name}</div>
                <div style="font-weight:700;margin:4px 0">vs ${opp.name} [${opp.tag}]</div>
                <div class="small muted">Opp OVR: ${opp.average_overall} · Style: ${oppTac}</div>
                ${
                  res
                    ? `<div style="margin-top:8px;font-weight:800" class="${res.won ? "text-emerald" : "text-rose"}">
                        ${res.won ? "WIN" : "LOSS"} ${res.player_score} - ${res.opponent_score}
                      </div>`
                    : `<div class="small muted" style="margin-top:8px">${isCur ? "Ready to play" : "Pending"}</div>`
                }
              </div>`;
            })
            .join("")}
        </div>
      </div>`;
  } else {
    bracketHtml = `
      <div class="card">
        <div class="card-head">
          <div>
            <div class="card-title">Championship Cups (Promote Tiers)</div>
            <div class="small muted">Win a Tier Cup to unlock the next competitive tier and upgrade your league rivals.</div>
          </div>
        </div>
        <div class="grid-4">
          ${Object.values(APP.meta.tiers)
            .map((t) => {
              const unlocked = t.tier <= div.current_tier;
              const won = t.tier <= div.highest_tier_won;
              return `
              <div class="tactic-card ${unlocked ? "" : "muted"}" style="cursor:default">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <strong>T${t.tier} ${t.name}</strong>
                  ${won ? `<span class="badge badge-amber">WON</span>` : ""}
                </div>
                <p class="small muted" style="margin:6px 0">${t.subtitle}</p>
                <div class="small">Entry: <strong>${fmtMoney(t.entry_fee)}</strong></div>
                <div class="small text-emerald">Prize: <strong>${fmtMoney(t.prize_pool)}</strong></div>
                <div class="small muted" style="margin-bottom:10px">Opp OVR: ${t.opponent_rating_range[0]}–${t.opponent_rating_range[1]}</div>
                <button class="btn btn-sm ${unlocked ? "btn-primary" : ""}" ${unlocked ? "" : "disabled"} onclick="act('start_tournament',{tier:${t.tier}})">
                  ${unlocked ? "Enter Cup" : "Locked"}
                </button>
              </div>`;
            })
            .join("")}
        </div>
      </div>`;
  }

  $("tab-league").innerHTML = `
    ${bracketHtml}

    <div class="grid-2">
      <div class="card">
        <div class="card-head">
          <div>
            <div class="card-title">Tier ${div.current_tier} Persistent League Standings</div>
            <div class="small muted">Matchday ${div.season_matchday}/7 · Split payout awarded after Matchday 7</div>
          </div>
          <button class="btn btn-primary" onclick="act('play_league_matchday')">
            Play Next Matchday ${nextOpp ? `(vs ${nextOpp.tag})` : ""}
          </button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>#</th><th>Team</th><th>OVR</th><th>W</th><th>L</th><th>Diff</th><th>Pts</th></tr></thead>
            <tbody>
              ${standings
                .map(
                  (r) => `
                  <tr class="${r.is_player ? "player-row" : ""}">
                    <td><strong>${r.rank}</strong></td>
                    <td><strong>${r.name}</strong> <span class="muted">[${r.tag}]</span></td>
                    <td>${r.ovr}</td>
                    <td>${r.wins}</td>
                    <td>${r.losses}</td>
                    <td class="${r.round_diff >= 0 ? "text-emerald" : "text-rose"}">${r.round_diff >= 0 ? "+" : ""}${r.round_diff}</td>
                    <td><strong>${r.points}</strong></td>
                  </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-head"><div class="card-title">Match Center</div></div>
        ${renderMatchBox(div.last_match)}
      </div>
    </div>
  `;
}

function renderTransfers() {
  const s = APP.state;
  const div = s.divisions[s.active_title];
  if (!APP.selectedRivalId && div.rivals.length) {
    APP.selectedRivalId = div.rivals[0].id;
  }
  const activeRival = div.rivals.find((r) => r.id === APP.selectedRivalId) || div.rivals[0];

  $("tab-transfers").innerHTML = `
    <div class="card">
      <div class="card-head">
        <div>
          <div class="card-title">Free Agent Transfer Market</div>
          <div class="small muted">Scout Level boosts discovered player ratings & potential.</div>
        </div>
        <button class="btn" onclick="act('refresh_market')">Scout Fresh Market ($200)</button>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Handle</th><th>Role</th><th>Age</th><th>OVR / POT</th><th>MECH / SENS / TEAM</th><th>Signing Fee</th><th>Salary/wk</th><th>Action</th></tr></thead>
          <tbody>
            ${div.free_agents
              .map(
                (p) => `
                <tr>
                  <td><strong>${p.handle}</strong></td>
                  <td>${p.role}</td>
                  <td>${p.age}</td>
                  <td><strong>${p.overall}</strong> <span class="muted">/ ${p.potential}</span></td>
                  <td>${p.mechanics} / ${p.game_sense} / ${p.teamwork}</td>
                  <td class="text-amber">${fmtMoney(p.signing_fee)}</td>
                  <td>${fmtMoney(p.salary)}</td>
                  <td>
                    <button class="btn btn-sm btn-emerald" onclick="act('sign_free_agent',{agent_id:'${p.id}'})">Sign</button>
                  </td>
                </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <div>
          <div class="card-title">Rival Team Poaching (Contract Buyouts)</div>
          <div class="small muted">Inspect persistent rival rosters and trigger a player's buyout clause.</div>
        </div>
        <select onchange="APP.selectedRivalId=this.value;renderTransfers();">
          ${div.rivals
            .map((r) => `<option value="${r.id}" ${activeRival && r.id === activeRival.id ? "selected" : ""}>${r.name} [${r.tag}] (OVR ${r.average_overall})</option>`)
            .join("")}
        </select>
      </div>
      ${
        activeRival
          ? `<div class="table-wrap">
              <table>
                <thead><tr><th>Handle</th><th>Role</th><th>Age</th><th>OVR / POT</th><th>MECH / SENS / TEAM</th><th>Buyout Fee</th><th>Salary/wk</th><th>Action</th></tr></thead>
                <tbody>
                  ${activeRival.roster
                    .map(
                      (p) => `
                      <tr>
                        <td><strong>${p.handle}</strong></td>
                        <td>${p.role}</td>
                        <td>${p.age}</td>
                        <td><strong>${p.overall}</strong> <span class="muted">/ ${p.potential}</span></td>
                        <td>${p.mechanics} / ${p.game_sense} / ${p.teamwork}</td>
                        <td class="text-rose">${fmtMoney(p.buyout_fee)}</td>
                        <td>${fmtMoney(p.salary)}</td>
                        <td>
                          <button class="btn btn-sm btn-primary" onclick="act('buyout_rival_player',{rival_id:'${activeRival.id}',player_id:'${p.id}'})">Trigger Buyout</button>
                        </td>
                      </tr>`
                    )
                    .join("")}
                </tbody>
              </table>
            </div>`
          : ""
      }
    </div>
  `;
}

function renderAcademy() {
  const s = APP.state;
  const div = s.divisions[s.active_title];

  $("tab-academy").innerHTML = `
    <div class="card">
      <div class="card-head">
        <div>
          <div class="card-title">Youth Academy (${div.academy.length}/4 Prospects)</div>
          <div class="small muted">Cheap young talent (16–18) that develops passively every week toward their Potential.</div>
        </div>
        <button class="btn btn-primary" onclick="act('scout_youth')">Hold Youth Trial ($350)</button>
      </div>
      ${
        div.academy.length
          ? `<div class="table-wrap">
              <table>
                <thead><tr><th>Handle</th><th>Role</th><th>Age</th><th>OVR</th><th>POT</th><th>MECH / SENS / TEAM</th><th>Wage/wk</th><th>Actions</th></tr></thead>
                <tbody>
                  ${div.academy
                    .map(
                      (p) => `
                      <tr>
                        <td><strong>${p.handle}</strong></td>
                        <td>${p.role}</td>
                        <td>${p.age}</td>
                        <td><strong>${p.overall}</strong></td>
                        <td><span class="badge badge-violet">${p.potential}</span></td>
                        <td>${p.mechanics} / ${p.game_sense} / ${p.teamwork}</td>
                        <td>${fmtMoney(p.salary)}</td>
                        <td>
                          <button class="btn btn-sm btn-emerald" onclick="act('promote_academy',{player_id:'${p.id}'})">Promote</button>
                          <button class="btn btn-sm btn-danger" onclick="act('release_academy',{player_id:'${p.id}'})">Release</button>
                        </td>
                      </tr>`
                    )
                    .join("")}
                </tbody>
              </table>
            </div>`
          : `<p class="muted small">No academy prospects yet. Hold a Youth Trial to discover high-potential rookies!</p>`
      }
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-head"><div class="card-title">Current Division Staff</div></div>
        ${
          div.staff.length
            ? div.staff
                .map(
                  (st) => `
                <div class="tactic-card" style="margin-bottom:10px;cursor:default">
                  <div style="display:flex;justify-content:space-between;align-items:center">
                    <div>
                      <strong>${st.name}</strong> <span class="badge badge-cyan">Lv.${st.level} ${st.role.toUpperCase()}</span>
                      <div class="small muted">${st.specialty} · ${fmtMoney(st.salary)}/wk</div>
                    </div>
                    <button class="btn btn-sm btn-danger" onclick="act('fire_staff',{staff_id:'${st.id}'})">Fire</button>
                  </div>
                </div>`
                )
                .join("")
            : `<p class="muted small">No staff hired in this division yet. Hire a Coach, Analyst, or Scout on the right!</p>`
        }
      </div>

      <div class="card">
        <div class="card-head"><div class="card-title">Staff Candidates Available</div></div>
        ${div.staff_market
          .map(
            (st) => `
            <div class="tactic-card" style="margin-bottom:10px;cursor:default">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <div>
                  <strong>${st.name}</strong> <span class="badge badge-violet">Lv.${st.level} ${st.role.toUpperCase()}</span>
                  <div class="small muted">${st.specialty}</div>
                  <div class="small">Hire: <strong class="text-amber">${fmtMoney(st.hiring_fee)}</strong> · Wage: ${fmtMoney(st.salary)}/wk</div>
                </div>
                <button class="btn btn-sm btn-emerald" onclick="act('hire_staff',{staff_id:'${st.id}'})">Hire</button>
              </div>
            </div>`
          )
          .join("")}
      </div>
    </div>
  `;
}

function renderTraining() {
  const s = APP.state;
  const actions = [
    { kind: "mechanics", name: "Mechanics Bootcamp", cost: "$300", desc: "Intensive aim & execution drills. +Mechanics, -13 Stamina." },
    { kind: "strategy", name: "VOD Review & Macro", cost: "$250", desc: "Study demos and opponent setups. +Game Sense, -10 Stamina." },
    { kind: "scrims", name: "Team Scrims", cost: "$200", desc: "Practice blocks against peers. +Teamwork, +Chemistry, -11 Stamina." },
    { kind: "rest", name: "Rest & Recovery", cost: "Free", desc: "Mandatory off-days to prevent burnout. +30 Stamina, +9 Morale." },
    { kind: "sponsor", name: "Sponsor Showcase & Stream", cost: "Free (+Cash)", desc: "Boost org budget and reputation through brand activations. -6 Stamina." },
  ];

  $("tab-training").innerHTML = `
    <div class="card">
      <div class="card-head">
        <div>
          <div class="card-title">Weekly Schedule</div>
          <div class="small muted">Each activity advances the org by 1 week, settles payroll/stipends, and develops academy players.</div>
        </div>
      </div>
      <div class="grid-3">
        ${actions
          .map(
            (a) => `
          <div class="tactic-card" style="cursor:default;display:flex;flex-direction:column;justify-content:space-between">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                <strong>${a.name}</strong>
                <span class="badge badge-cyan">${a.cost}</span>
              </div>
              <p class="small muted" style="margin-bottom:12px">${a.desc}</p>
            </div>
            <button class="btn btn-primary btn-sm" onclick="act('weekly_action',{kind:'${a.kind}'})">Run This Week</button>
          </div>`
          )
          .join("")}
      </div>
    </div>

    <div class="card">
      <div class="card-head"><div class="card-title">Organization Finances</div></div>
      ${renderBudgetSvg(s.finance_history)}
      <div class="table-wrap" style="margin-top:14px">
        <table>
          <thead><tr><th>Division</th><th>Tier</th><th>Roster Size</th><th>Staff</th><th>Weekly Payroll</th></tr></thead>
          <tbody>
            ${Object.values(s.divisions)
              .map(
                (d) => `
                <tr>
                  <td><strong>${APP.meta.titles[d.title_key].name}</strong></td>
                  <td>Tier ${d.current_tier}</td>
                  <td>${d.roster.length} (+${d.academy.length} youth)</td>
                  <td>${d.staff.length}</td>
                  <td class="text-amber">${fmtMoney(d.weekly_payroll)}/wk</td>
                </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function render() {
  if (!APP.state) {
    $("app").classList.add("hidden");
    openNewGameModal(false);
    return;
  }
  $("new-game-modal").classList.add("hidden");
  $("app").classList.remove("hidden");
  renderHeader();
  renderOverview();
  renderSquad();
  renderLeague();
  renderTransfers();
  renderAcademy();
  renderTraining();
}

// Wire navigation & modal buttons
document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.onclick = () => {
    document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    APP.activeTab = btn.dataset.tab;
    $(`tab-${APP.activeTab}`).classList.add("active");
  };
});

$("btn-create-org").onclick = () => {
  api("/api/new_game", {
    org_name: $("input-org-name").value,
    org_tag: $("input-org-tag").value,
    starting_title: APP.selectedTitleForNew,
  });
};

$("btn-load-existing").onclick = () => api("/api/load_game", {});
$("btn-open-new").onclick = () => openNewGameModal(true);
$("btn-cancel-modal").onclick = () => $("new-game-modal").classList.add("hidden");

// Initial boot
api("/api/state");
