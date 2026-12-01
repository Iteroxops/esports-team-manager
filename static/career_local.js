/* StrikeZone — Road to Pro Client-Side Career Engine (localStorage + GitHub Pages ready) */
(function (global) {
  const STORAGE_KEY = "strikezone_road_to_pro_v1";

  const FPS_ROLES = ["Entry", "AWPer", "IGL", "Support", "Lurker"];

  const FPS_MAPS = [
    { key: "shibuya_foundry", name: "Shibuya Foundry", layout: "mirage" },
    { key: "mirage_ix", name: "Mirage-IX", layout: "mirage" },
    { key: "dustline", name: "Dustline", layout: "dust" },
    { key: "harbor_yard", name: "Harbor Yard", layout: "dust" },
    { key: "overpass_04", name: "Overpass-04", layout: "overpass" },
    { key: "vertigo_spire", name: "Vertigo Spire", layout: "overpass" },
  ];

  const PLAYER_TRAITS = {
    aim_demon: {
      key: "aim_demon",
      name: "Aim Lab Demon",
      tag: "+5 AIM",
      desc: "Crisp flicks and raw mechanical ceiling from day one.",
      aim: 5,
      sense: 0,
      teamwork: 0,
      morale: 0,
    },
    tactical_mind: {
      key: "tactical_mind",
      name: "Demo Nerd",
      tag: "+5 SENSE",
      desc: "Studies pro demos obsessively. High game sense and mid-round reads.",
      aim: 0,
      sense: 5,
      teamwork: 0,
      morale: 0,
    },
    clutch_grinder: {
      key: "clutch_grinder",
      name: "Good Comms Grinder",
      tag: "+5 TEAM · +10 MOR",
      desc: "Great teammate in voice comms. Builds chemistry fast with friends.",
      aim: 0,
      sense: 0,
      teamwork: 5,
      morale: 10,
    },
  };

  const TACTICS = {
    balanced: {
      key: "balanced",
      name: "Balanced Default",
      description: "Adaptable standard playbook with no hard counters.",
      counters: "",
      countered_by: "",
    },
    aggressive: {
      key: "aggressive",
      name: "Hyper-Aggressive Rush",
      description: "Fast site hits leaning on raw aim & opening duels.",
      counters: "macro",
      countered_by: "defensive",
    },
    macro: {
      key: "macro",
      name: "Map Control & Macro",
      description: "Methodical mid control, fakes, and late rotations.",
      counters: "defensive",
      countered_by: "aggressive",
    },
    defensive: {
      key: "defensive",
      name: "Counter-Punch & Anchor",
      description: "Play crossfires, absorb hits, and punish with utility.",
      counters: "aggressive",
      countered_by: "macro",
    },
  };

  const TOURNAMENT_TIERS = {
    1: { tier: 1, name: "Local LAN Cup", subtitle: "Neighborhood cybercafe bracket", range: [48, 57] },
    2: { tier: 2, name: "Regional Open", subtitle: "Online qualifiers & regional LAN", range: [58, 67] },
    3: { tier: 3, name: "National Pro League", subtitle: "Semi-pro to pro studio finals", range: [68, 77] },
    4: { tier: 4, name: "International Masters", subtitle: "World Major arena championship", range: [78, 88] },
  };

  const FRIEND_HANDLES = [
    "Milo", "Sora", "Kenta", "Riku", "Jett", "Taro", "Niko", "Zed", "Mako", "Vex",
    "Haru", "Koi", "Dax", "Yuki", "Bram", "Ren", "Ash", "Luka", "Cade", "Hana",
    "Faye", "Toby", "Sami", "Ollie", "Kira", "Devon", "Mina", "Theo", "Juno", "Zane",
  ];

  const PUG_NAMES = [
    "ClutchK", "Byte99", "Slick", "Drift", "Peco", "Kazu", "Maverick", "Nyx", "Rook", "Viper",
    "Spark", "Gale", "Haze", "Bolt", "Kitsune", "Frost", "Tempo", "Apex7", "Echo", "Sable",
  ];

  const FRIEND_VIBES = {
    Entry: ["Fearless first-contact rifler", "Fast site opener, loves chaos", "Sharp peek timing on T-side"],
    AWPer: ["Ice-cold sniper on defense", "Aggressive pick-hunter", "Holds long angles all game"],
    IGL: ["Calm mid-round caller", "Always has a strat ready", "Tracks enemy economy every round"],
    Support: ["Flashbang & smoke encyclopedia", "Always trades teammates cleanly", "Reliable bomb-site anchor"],
    Lurker: ["Silent late-round flanker", "Clutches 1v2s without panicking", "Reads rotations two steps ahead"],
  };

  const PRO_TEAMS = [
    { name: "Valkyrie Prime", tag: "VLK", ovr: 86, star: "S1ren", star_role: "AWPer" },
    { name: "Kurogane Five", tag: "KGF", ovr: 84, star: "Raiden", star_role: "Entry" },
    { name: "Apex Zenith", tag: "APX", ovr: 82, star: "Kova", star_role: "IGL" },
    { name: "Neon Ronin", tag: "NRN", ovr: 80, star: "Taka", star_role: "Lurker" },
    { name: "Solaris Esports", tag: "SOL", ovr: 79, star: "Mira", star_role: "Entry" },
    { name: "Iron Lotus", tag: "ILT", ovr: 77, star: "Haze", star_role: "Support" },
    { name: "Zero Meridian", tag: "ZMR", ovr: 83, star: "Valk", star_role: "AWPer" },
    { name: "Shibuya Riot", tag: "SBR", ovr: 85, star: "Kuro", star_role: "Entry" },
  ];

  const EVENT_NAMES = [
    ["Shibuya LAN Open", "Playoffs", 35],
    ["Pacific Challengers", "Semifinal", 40],
    ["Tokyo Masters", "Quarterfinal", 50],
    ["StrikeZone Pro League", "Showmatch", 30],
    ["StrikeZone World Major", "Grand Final", 65],
  ];

  const AMATEUR_RIVALS = {
    1: [
      ["Cafe Five", "CF5"], ["Midnight Stack", "MDN"], ["Pixel Pushers", "PXP"],
      ["Back Alley", "BAL"], ["Subway Kings", "SBK"], ["Overclocked", "OVC"], ["Southside Aim", "SSA"],
    ],
    2: [
      ["Metro Pulse", "MTP"], ["Kanto Breakers", "KTB"], ["Vector Squad", "VCT"],
      ["Redline FPS", "RDL"], ["Cobalt Crew", "CBL"], ["Drift Protocol", "DRP"], ["Echo District", "ECH"],
    ],
    3: [
      ["Osaka Vipers", "OSV"], ["Titan Forge", "TFG"], ["Hyperion Five", "HYP"],
      ["Phantom Division", "PHD"], ["Steel Horizon", "STH"], ["Aegis Core", "AEG"], ["Crimson Circuit", "CRM"],
    ],
    4: [
      ["Valkyrie Prime", "VLK"], ["Kurogane Five", "KGF"], ["Apex Zenith", "APX"],
      ["Shibuya Riot", "SBR"], ["Zero Meridian", "ZMR"], ["Solaris Esports", "SOL"], ["Neon Ronin", "NRN"],
    ],
  };

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function randInt(lo, hi) {
    return Math.floor(Math.random() * (hi - lo + 1)) + lo;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function uid() {
    return Math.random().toString(36).slice(2, 10);
  }

  function calcOvr(aim, sense, teamwork) {
    return Math.round(aim * 0.42 + sense * 0.33 + teamwork * 0.25);
  }

  function mmrToRank(mmr) {
    if (mmr < 1000) return "Bronze";
    if (mmr < 1150) return "Silver I";
    if (mmr < 1300) return "Silver II";
    if (mmr < 1450) return "Gold";
    if (mmr < 1650) return "Platinum";
    if (mmr < 1850) return "Diamond";
    if (mmr < 2100) return "Master";
    return "Challenger";
  }

  function hydrateDerived(c) {
    if (!c) return null;
    const p = c.player;
    p.overall = calcOvr(p.aim, p.sense, p.teamwork);
    p.rank_name = mmrToRank(p.mmr);
    p.kd_ratio = p.total_deaths === 0 ? Number(p.total_kills.toFixed(2)) : Number((p.total_kills / p.total_deaths).toFixed(2));
    c.week = Math.floor((c.day - 1) / 7) + 1;
    c.day_of_week = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"][(c.day - 1) % 7];
    c.friends.forEach((f) => {
      f.overall = calcOvr(f.aim, f.sense, f.teamwork);
    });
    c.recent_players.forEach((f) => {
      f.overall = calcOvr(f.aim, f.sense, f.teamwork);
    });
    const stackCount = c.friends.filter((f) => f.in_stack).length;
    const hasTeam = c.stage === "team" && Boolean(c.team);
    const tierWon = c.team ? c.team.highest_tier_won : 0;
    c.milestones = [
      { id: "first_match", label: "Play your first StrikeZone tactical match", done: p.matches_played >= 1 },
      { id: "watch_event", label: "Watch a live StrikeZone pro event as a fan", done: c.events_watched >= 1 },
      { id: "grow_skill", label: "Reach 55 OVR or Gold Rank through practice", done: p.overall >= 55 || p.mmr >= 1450 },
      { id: "full_stack", label: `Find 4 friends for a 5-stack (${stackCount}/4)`, done: stackCount >= 4 || hasTeam },
      { id: "start_team", label: "Found your StrikeZone team & enter the circuit", done: hasTeam },
      { id: "win_lan", label: "Win your first Local LAN Cup", done: tierWon >= 1 },
      { id: "go_pro", label: "Reach International Masters (Tier 4)", done: (c.team?.tier || 0) >= 4 },
    ];
    return c;
  }

  function genFriend(baseOvr, excludeSet, preferredRoles, metWhere) {
    const pool = FRIEND_HANDLES.filter((h) => !excludeSet.has(h.toLowerCase()));
    const handle = pool.length ? pick(pool) : `Ace${randInt(10, 99)}`;
    const role = preferredRoles && preferredRoles.length ? pick(preferredRoles) : pick(FPS_ROLES);
    let aim = clamp(baseOvr + randInt(-6, 7), 38, 88);
    let sense = clamp(baseOvr + randInt(-6, 7), 38, 88);
    let teamwork = clamp(baseOvr + randInt(-5, 8), 40, 88);
    if (role === "AWPer") aim = clamp(aim + 4, 40, 92);
    else if (role === "IGL") sense = clamp(sense + 5, 40, 92);
    else if (role === "Support") teamwork = clamp(teamwork + 5, 40, 92);
    else if (role === "Entry") aim = clamp(aim + 3, 40, 92);
    const overall = calcOvr(aim, sense, teamwork);
    return {
      id: uid(),
      handle,
      role,
      age: randInt(17, 21),
      aim,
      sense,
      teamwork,
      overall,
      potential: clamp(overall + randInt(12, 30), overall + 6, 95),
      vibe: pick(FRIEND_VIBES[role]),
      bond: randInt(28, 45),
      stamina: randInt(86, 100),
      morale: randInt(72, 86),
      in_stack: false,
      met_where: metWhere || "Ranked PUG",
    };
  }

  function genLiveEvents(count = 3) {
    const teams = [...PRO_TEAMS].sort(() => Math.random() - 0.5);
    const out = [];
    for (let i = 0; i < count; i++) {
      const ta = teams[(i * 2) % teams.length];
      const tb = teams[(i * 2 + 1) % teams.length];
      const [evName, stage, ticket] = pick(EVENT_NAMES);
      const mapObj = pick(FPS_MAPS);
      out.push({
        id: uid(),
        event_name: evName,
        stage,
        map_name: mapObj.name,
        map_key: mapObj.key,
        team_a: ta,
        team_b: tb,
        ticket_cost: ticket,
        watched: false,
        result: null,
      });
    }
    return out;
  }

  function genRivalsForTier(tier) {
    const spec = TOURNAMENT_TIERS[tier] || TOURNAMENT_TIERS[1];
    const [lo, hi] = spec.range;
    const tacKeys = Object.keys(TACTICS);
    return (AMATEUR_RIVALS[tier] || AMATEUR_RIVALS[1]).map(([name, tag]) => ({
      id: uid(),
      name,
      tag,
      ovr: randInt(lo, hi),
      tactic_key: pick(tacKeys),
      wins: 0,
      losses: 0,
      round_diff: 0,
      points: 0,
    }));
  }

  function advanceDay(c) {
    const notes = [];
    c.day += 1;
    c.friends.forEach((f) => {
      f.stamina = clamp(f.stamina + 4, 0, 100);
    });
    if (c.day > 1 && (c.day - 1) % 60 === 0) {
      c.player.age += 1;
      c.friends.forEach((f) => (f.age += 1));
      const msg = `Birthday! ${c.player.handle} turns ${c.player.age}.`;
      notes.push(msg);
      c.journal.push(`Day ${c.day}: ${msg}`);
    }
    if ((c.day - 1) % 7 === 0) {
      const fresh = genLiveEvents(3);
      c.live_events = c.live_events.map((ev, idx) => (ev.watched ? fresh[idx] : ev));
      if (c.fans >= 50) {
        const subs = Math.min(400, Math.floor(c.fans / 2));
        c.cash += subs;
        notes.push(`Weekly stream subs: +$${subs}.`);
      }
    }
    return notes;
  }

  function save(c) {
    if (!c) return;
    hydrateDerived(c);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(c));
    } catch (_) {
      // ignore quota errors
    }
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return hydrateDerived(JSON.parse(raw));
    } catch (_) {
      return null;
    }
  }

  function hasSave() {
    try {
      return Boolean(localStorage.getItem(STORAGE_KEY));
    } catch (_) {
      return false;
    }
  }

  function createCareer(handle, role, traitKey) {
    const cleanHandle = (handle || "Kairo").trim().slice(0, 18) || "Kairo";
    const cleanRole = FPS_ROLES.includes(role) ? role : "Entry";
    const tr = PLAYER_TRAITS[traitKey] || PLAYER_TRAITS.aim_demon;

    let aim = 48 + tr.aim;
    let sense = 47 + tr.sense;
    let teamwork = 46 + tr.teamwork;
    if (cleanRole === "AWPer") aim += 3;
    else if (cleanRole === "IGL") sense += 3;
    else if (cleanRole === "Support") teamwork += 3;
    else if (cleanRole === "Entry") aim += 2;
    else if (cleanRole === "Lurker") sense += 2;

    const player = {
      id: "me",
      handle: cleanHandle,
      role: cleanRole,
      age: 18,
      aim,
      sense,
      teamwork,
      potential: randInt(89, 96),
      stamina: 100,
      morale: clamp(78 + tr.morale, 50, 100),
      mmr: 1160,
      trait: tr.key,
      matches_played: 0,
      matches_won: 0,
      total_kills: 0,
      total_deaths: 0,
    };

    const used = new Set([cleanHandle.toLowerCase()]);
    const missingRoles = FPS_ROLES.filter((r) => r !== cleanRole);
    const recents = [];
    for (let i = 0; i < 2; i++) {
      const f = genFriend(calcOvr(aim, sense, teamwork), used, [missingRoles[i % missingRoles.length]], "Local Discord LFG");
      used.add(f.handle.toLowerCase());
      recents.push(f);
    }

    const c = hydrateDerived({
      player,
      stage: "solo",
      day: 1,
      cash: 400,
      fans: 12,
      hype: 5,
      events_watched: 0,
      friends: [],
      recent_players: recents,
      live_events: genLiveEvents(3),
      team: null,
      last_match: null,
      last_watched_event: null,
      trophies: [],
      journal: [`Day 1: Age 18. ${cleanHandle} (${cleanRole}) starts the StrikeZone Road to Pro.`],
    });
    save(c);
    return c;
  }

  function getStandings(c) {
    if (!c || !c.team) return [];
    const t = c.team;
    const stack = c.friends.filter((f) => f.in_stack);
    const all = [c.player, ...stack];
    const myOvr = Math.round(all.reduce((acc, m) => acc + m.overall, 0) / all.length);
    const rows = [
      {
        name: t.name,
        tag: t.tag,
        is_player: true,
        ovr: myOvr,
        wins: t.league_wins,
        losses: t.league_losses,
        round_diff: t.round_diff,
        points: t.points,
      },
      ...t.rivals.map((r) => ({
        name: r.name,
        tag: r.tag,
        is_player: false,
        ovr: r.ovr,
        wins: r.wins,
        losses: r.losses,
        round_diff: r.round_diff,
        points: r.points,
      })),
    ];
    rows.sort((a, b) => b.points - a.points || b.round_diff - a.round_diff || b.wins - a.wins || a.name.localeCompare(b.name));
    rows.forEach((r, idx) => (r.rank = idx + 1));
    return rows;
  }

  function buildMatchContext(c, kind) {
    const p = c.player;
    if (p.stamina < 14) {
      return { ok: false, message: "You're exhausted! Take a Rest day before queuing another match." };
    }
    const mapObj = pick(FPS_MAPS);
    const stack = c.friends.filter((f) => f.in_stack);

    let modeLabel = "Solo Practice Match";
    let myTeamName = `${p.handle}'s Lobby`;
    let myTeamTag = "PUG";
    let oppTeamName = "Lobby Five";
    let oppTeamTag = "OPP";
    let oppOvr = clamp(Math.round(40 + (p.mmr - 900) / 28) + randInt(-2, 3), 42, 86);
    let oppTactic = pick(Object.keys(TACTICS));
    let rosterMembers = [];
    let isSoloPug = false;
    let rivalId = null;

    if (kind === "team_league") {
      if (c.stage !== "team" || !c.team) return { ok: false, message: "Found your 5-man team first!" };
      const t = c.team;
      const rival = t.rivals[t.matchday % t.rivals.length];
      modeLabel = `Tier ${t.tier} League · MD ${t.matchday + 1}`;
      myTeamName = t.name;
      myTeamTag = t.tag;
      oppTeamName = rival.name;
      oppTeamTag = rival.tag;
      oppOvr = rival.ovr;
      oppTactic = rival.tactic_key;
      rivalId = rival.id;
      rosterMembers = [p, ...stack];
    } else if (kind === "cup_match") {
      if (!c.team || !c.team.active_cup) return { ok: false, message: "No active Cup bracket." };
      const cup = c.team.active_cup;
      if (cup.eliminated || cup.champion) return { ok: false, message: "Cup already finished." };
      const cur = cup.rounds[cup.round_index];
      modeLabel = `${cup.name} · ${cur.round_name}`;
      myTeamName = c.team.name;
      myTeamTag = c.team.tag;
      oppTeamName = cur.opponent.name;
      oppTeamTag = cur.opponent.tag;
      oppOvr = cur.opponent.ovr;
      oppTactic = cur.opponent.tactic_key;
      rosterMembers = [p, ...stack];
    } else if (kind === "stack" && stack.length > 0) {
      modeLabel = `${stack.length + 1}-Stack Ranked`;
      myTeamName = c.team ? c.team.name : `${p.handle}'s Stack`;
      myTeamTag = c.team ? c.team.tag : "STK";
      rosterMembers = [p, ...stack];
      isSoloPug = stack.length < 4;
    } else {
      modeLabel = "Solo Practice Match";
      rosterMembers = [p];
      isSoloPug = true;
    }

    // Fill remaining friendly slots with PUG teammates up to 5
    const usedNames = new Set(rosterMembers.map((m) => m.handle.toLowerCase()));
    const takenRoles = new Set(rosterMembers.map((m) => m.role));
    const missingRoles = FPS_ROLES.filter((r) => !takenRoles.has(r));
    let pugIdx = 0;
    while (rosterMembers.length < 5) {
      const r = missingRoles[pugIdx] || pick(FPS_ROLES);
      const namePool = PUG_NAMES.filter((n) => !usedNames.has(n.toLowerCase()));
      const h = namePool.length ? pick(namePool) : `PUG${randInt(10, 99)}`;
      usedNames.add(h.toLowerCase());
      const base = clamp(oppOvr + randInt(-4, 4), 40, 86);
      rosterMembers.push({
        id: `pug_${pugIdx}`,
        handle: h,
        role: r,
        aim: base,
        sense: base,
        teamwork: base - 2,
        overall: base,
        stamina: 95,
        morale: 75,
        isPug: true,
      });
      pugIdx++;
    }

    // Build 5 enemy players
    const enemyRoster = FPS_ROLES.map((r, i) => {
      const base = clamp(oppOvr + randInt(-3, 4), 40, 90);
      return {
        id: `opp_${i}`,
        handle: `${oppTeamTag}_${r.slice(0, 3).toUpperCase()}${i + 1}`,
        role: r,
        aim: base,
        sense: base,
        teamwork: base,
        overall: base,
      };
    });

    const friendlyRoster = rosterMembers.map((m, idx) => ({
      id: m.id,
      handle: m.handle,
      role: m.role,
      aim: m.aim,
      sense: m.sense,
      teamwork: m.teamwork,
      overall: m.overall,
      isMe: idx === 0,
      isPug: Boolean(m.isPug),
    }));

    return {
      ok: true,
      context: {
        kind,
        modeLabel,
        map: mapObj,
        myTeamName,
        myTeamTag,
        oppTeamName,
        oppTeamTag,
        oppOvr,
        oppTactic,
        rivalId,
        isSoloPug,
        chemistry: c.team ? c.team.chemistry : 52 + stack.length * 6,
        friendlyRoster,
        enemyRoster,
      },
    };
  }

  function commitMatchResult(c, ctx, res) {
    const p = c.player;
    const won = res.myScore > res.oppScore;
    const stack = c.friends.filter((f) => f.in_stack);

    p.matches_played += 1;
    if (won) p.matches_won += 1;
    p.total_kills += res.myKills;
    p.total_deaths += res.myDeaths;
    p.stamina = clamp(p.stamina - 16, 0, 100);
    p.morale = clamp(p.morale + (won ? 6 : -4), 10, 100);

    let mmrDelta = 0;
    const oldRank = p.rank_name;
    const gains = [];

    if (ctx.kind === "solo" || ctx.kind === "stack") {
      mmrDelta = (won ? randInt(22, 34) : -randInt(14, 24)) + (res.myRating >= 1.2 ? 4 : 0);
      p.mmr = Math.max(800, p.mmr + mmrDelta);
    }

    if (p.overall < p.potential) {
      if (res.myRating >= 1.05 || Math.random() < 0.55) {
        p.aim = clamp(p.aim + 1, 1, p.potential);
        gains.push("+1 AIM");
      }
      if (won || Math.random() < 0.5) {
        p.sense = clamp(p.sense + 1, 1, p.potential);
        gains.push("+1 SENSE");
      }
      if (ctx.kind !== "solo" || Math.random() < 0.45) {
        p.teamwork = clamp(p.teamwork + 1, 1, p.potential);
        gains.push("+1 TEAM");
      }
    }

    if (ctx.kind === "stack" || ctx.kind === "team_league" || ctx.kind === "cup_match") {
      stack.forEach((f) => {
        f.bond = clamp(f.bond + (won ? 5 : 2), 0, 100);
        f.stamina = clamp(f.stamina - 14, 0, 100);
        if (f.overall < f.potential && Math.random() < 0.45) {
          f.teamwork = clamp(f.teamwork + 1, 1, f.potential);
        }
        if (f.overall < f.potential && won && Math.random() < 0.35) {
          f.aim = clamp(f.aim + 1, 1, f.potential);
        }
      });
    }

    // Meet a teammate in Solo / Stack matches
    let metPlayer = null;
    if ((ctx.kind === "solo" || ctx.kind === "stack") && c.recent_players.length < 6 && Math.random() < 0.78) {
      const used = new Set([
        p.handle.toLowerCase(),
        ...c.friends.map((f) => f.handle.toLowerCase()),
        ...c.recent_players.map((f) => f.handle.toLowerCase()),
      ]);
      const takenRoles = new Set([p.role, ...stack.map((f) => f.role)]);
      const needed = FPS_ROLES.filter((r) => !takenRoles.has(r));
      const newFriend = genFriend(p.overall + randInt(-2, 4), used, needed.length ? needed : null, `${ctx.map.name} Match`);
      c.recent_players.unshift(newFriend);
      c.recent_players = c.recent_players.slice(0, 6);
      metPlayer = newFriend;
    }

    if (won && res.myRating >= 1.2) {
      c.fans += randInt(3, 8);
      c.hype += 1;
    }

    let extraNote = "";
    // League matchday accounting
    if (ctx.kind === "team_league" && c.team) {
      const t = c.team;
      const opp = t.rivals.find((r) => r.id === ctx.rivalId) || t.rivals[t.matchday % t.rivals.length];
      const diff = res.myScore - res.oppScore;
      t.matchday += 1;
      if (won) {
        t.wins += 1; t.league_wins += 1; t.points += 3; opp.losses += 1;
        c.cash += 80 * t.tier;
        c.fans += randInt(6, 14) * t.tier;
        c.hype += 2;
      } else {
        t.losses += 1; t.league_losses += 1; opp.wins += 1; opp.points += 3;
      }
      t.round_diff += diff;
      opp.round_diff -= diff;
      t.chemistry = clamp(t.chemistry + (won ? 3 : -1), 20, 100);

      // Sim other matches
      const others = t.rivals.filter((r) => r.id !== opp.id).sort(() => Math.random() - 0.5);
      for (let i = 0; i < others.length - 1; i += 2) {
        const a = others[i], b = others[i + 1];
        const aWin = Math.random() < 0.5 + (a.ovr - b.ovr) * 0.02;
        const margin = randInt(2, 6);
        if (aWin) {
          a.wins += 1; a.points += 3; a.round_diff += margin;
          b.losses += 1; b.round_diff -= margin;
        } else {
          b.wins += 1; b.points += 3; b.round_diff += margin;
          a.losses += 1; a.round_diff -= margin;
        }
      }

      if (t.matchday >= 7) {
        const st = getStandings(c);
        const myRank = st.find((r) => r.is_player)?.rank || 4;
        const payout = Math.max(150, (9 - myRank) * 140 * t.tier);
        c.cash += payout;
        extraNote = ` Split complete (#${myRank}, +$${payout} prize)!`;
        t.matchday = 0; t.league_wins = 0; t.league_losses = 0; t.round_diff = 0; t.points = 0;
        t.rivals.forEach((r) => { r.wins = r.losses = r.round_diff = r.points = 0; });
      }
    }

    // Cup match accounting
    if (ctx.kind === "cup_match" && c.team && c.team.active_cup) {
      const t = c.team;
      const cup = t.active_cup;
      const cur = cup.rounds[cup.round_index];
      cur.result = { won, my_score: res.myScore, opp_score: res.oppScore, map_name: ctx.map.name };
      if (won) {
        t.wins += 1;
        cup.round_index += 1;
        if (cup.round_index >= cup.rounds.length) {
          cup.champion = true;
          c.cash += cup.prize_pool;
          c.hype += 15 * cup.tier;
          c.fans += 45 * cup.tier;
          t.highest_tier_won = Math.max(t.highest_tier_won, cup.tier);
          c.trophies.push(`T${cup.tier} ${cup.name}`);
          let promo = "";
          if (cup.tier === t.tier && t.tier < 4) {
            t.tier += 1;
            t.rivals = genRivalsForTier(t.tier);
            t.matchday = t.league_wins = t.league_losses = t.round_diff = t.points = 0;
            promo = ` Promoted to Tier ${t.tier}!`;
          }
          cup.outcome_message = `CHAMPIONS! Won ${cup.name} (+$${cup.prize_pool.toLocaleString()}).${promo}`;
          extraNote = " " + cup.outcome_message;
        }
      } else {
        t.losses += 1;
        cup.eliminated = true;
        cup.outcome_message = `Eliminated in ${cur.round_name} (${res.myScore}-${res.oppScore}).`;
        extraNote = " " + cup.outcome_message;
      }
    }

    const newRank = mmrToRank(p.mmr);
    const rankPromo = newRank !== oldRank && mmrDelta > 0 ? ` Promoted to ${newRank}!` : "";
    const growthNote = gains.length ? gains.join(", ") : "Match reps logged";

    c.last_match = {
      map_name: ctx.map.name,
      mode: ctx.modeLabel,
      my_name: ctx.myTeamName,
      my_tag: ctx.myTeamTag,
      opp_name: ctx.oppTeamName,
      opp_tag: ctx.oppTeamTag,
      my_score: res.myScore,
      opp_score: res.oppScore,
      won,
      kills: res.myKills,
      deaths: res.myDeaths,
      assists: res.myAssists,
      adr: res.myAdr,
      rating: res.myRating,
      mmr_delta: mmrDelta,
      new_mmr: p.mmr,
      rank_name: newRank,
      growth_note: growthNote + (extraNote ? ` · ${extraNote.trim()}` : ""),
      highlights: res.highlights,
      met_player: metPlayer,
    };

    c.journal.push(
      `Day ${c.day}: ${ctx.modeLabel} on ${ctx.map.name} — ${won ? "W" : "L"} ${res.myScore}-${res.oppScore} (${res.myKills}/${res.myDeaths}/${res.myAssists}, ${res.myRating} RTG).${rankPromo}${extraNote}`
    );
    advanceDay(c);
    save(c);
    return {
      ok: true,
      message: `${won ? "VICTORY" : "DEFEAT"} ${res.myScore}-${res.oppScore} on ${ctx.map.name} · ${res.myKills}/${res.myDeaths}/${res.myAssists} (${res.myRating} RTG).${rankPromo}${extraNote}`,
      metPlayer,
      growthNote,
      mmrDelta,
      rankPromo,
      extraNote,
    };
  }

  function practice(c, kind) {
    const p = c.player;
    const stack = c.friends.filter((f) => f.in_stack);
    let msg = "";
    if (kind === "aim_drill") {
      if (p.stamina < 12) return { ok: false, message: "Too tired for Aim Lab! Rest first." };
      const g = p.aim < p.potential - 4 ? 2 : 1;
      p.aim = clamp(p.aim + g, 1, p.potential);
      p.stamina = clamp(p.stamina - 12, 0, 100);
      msg = `Aim Lab & Deathmatch complete: +${g} AIM.`;
    } else if (kind === "vod_study") {
      if (p.stamina < 8) return { ok: false, message: "Too tired to focus on demos! Rest first." };
      const g = p.sense < p.potential - 4 ? 2 : 1;
      p.sense = clamp(p.sense + g, 1, p.potential);
      p.stamina = clamp(p.stamina - 8, 0, 100);
      msg = `Pro Demo & Utility Review: +${g} SENSE.`;
    } else if (kind === "retakes") {
      if (p.stamina < 10) return { ok: false, message: "Too tired for retake servers! Rest first." };
      p.teamwork = clamp(p.teamwork + 2, 1, p.potential);
      p.aim = clamp(p.aim + 1, 1, p.potential);
      p.stamina = clamp(p.stamina - 10, 0, 100);
      stack.forEach((f) => {
        f.bond = clamp(f.bond + 3, 0, 100);
        f.teamwork = clamp(f.teamwork + 1, 1, f.potential);
      });
      msg = "Retake servers & comms grind: +2 TEAM, +1 AIM" + (stack.length ? " (+Stack Bond)." : ".");
    } else if (kind === "rest") {
      p.stamina = clamp(p.stamina + 38, 0, 100);
      p.morale = clamp(p.morale + 12, 0, 100);
      c.friends.forEach((f) => {
        f.stamina = clamp(f.stamina + 25, 0, 100);
        f.morale = clamp(f.morale + 6, 0, 100);
      });
      msg = "Rest & reset day: +38 Stamina, +12 Morale.";
    } else if (kind === "side_hustle") {
      if (p.stamina < 12) return { ok: false, message: "Too exhausted for a shift/stream! Rest first." };
      const earned = randInt(130, 210) + Math.min(150, c.fans);
      const fanGain = randInt(4, 11);
      c.cash += earned;
      c.fans += fanGain;
      p.stamina = clamp(p.stamina - 12, 0, 100);
      p.morale = clamp(p.morale - 2, 0, 100);
      msg = `Part-time shift & late-night stream: +$${earned}, +${fanGain} Fans.`;
    } else if (kind === "team_scrim") {
      if (c.stage !== "team" || !c.team) return { ok: false, message: "Start a team first to book 5v5 scrims!" };
      if (p.stamina < 14) return { ok: false, message: "Squad is fatigued! Rest first." };
      p.teamwork = clamp(p.teamwork + 2, 1, p.potential);
      p.sense = clamp(p.sense + 1, 1, p.potential);
      p.stamina = clamp(p.stamina - 14, 0, 100);
      stack.forEach((f) => {
        f.teamwork = clamp(f.teamwork + 2, 1, f.potential);
        f.sense = clamp(f.sense + 1, 1, f.potential);
        f.bond = clamp(f.bond + 5, 0, 100);
        f.stamina = clamp(f.stamina - 14, 0, 100);
      });
      c.team.chemistry = clamp(c.team.chemistry + 6, 0, 100);
      msg = "5v5 Team Scrim complete: +2 TEAM, +1 SENSE for everyone, +6% Chemistry.";
    } else {
      return { ok: false, message: "Unknown practice activity." };
    }
    c.journal.push(`Day ${c.day}: ${msg}`);
    const extra = advanceDay(c);
    save(c);
    return { ok: true, message: extra.length ? `${msg} ${extra.join(" ")}` : msg };
  }

  function scoutLfg(c) {
    const used = new Set([c.player.handle.toLowerCase(), ...c.friends.map((f) => f.handle.toLowerCase())]);
    const stack = c.friends.filter((f) => f.in_stack);
    const taken = new Set([c.player.role, ...stack.map((f) => f.role)]);
    const needed = FPS_ROLES.filter((r) => !taken.has(r));
    const fresh = [];
    for (let i = 0; i < 4; i++) {
      const hint = needed.length && i < needed.length ? [needed[i]] : null;
      const f = genFriend(c.player.overall + randInt(-3, 5), used, hint, "StrikeZone Discord LFG");
      used.add(f.handle.toLowerCase());
      fresh.push(f);
    }
    c.recent_players = fresh;
    save(c);
    return { ok: true, message: "Refreshed StrikeZone LFG — 4 players looking to queue." };
  }

  function addFriend(c, playerId) {
    const idx = c.recent_players.findIndex((p) => p.id === playerId);
    if (idx < 0) return { ok: false, message: "Player not found in recent lobbies." };
    if (c.friends.length >= 8) return { ok: false, message: "Friends list full (max 8)." };
    const [target] = c.recent_players.splice(idx, 1);
    const stackCount = c.friends.filter((f) => f.in_stack).length;
    if (stackCount < 4) target.in_stack = true;
    c.friends.push(target);
    c.journal.push(`Day ${c.day}: Added ${target.handle} (${target.role}, OVR ${target.overall}) as a friend.`);
    save(c);
    return { ok: true, message: `Added ${target.handle} (${target.role}) to Friends!${target.in_stack ? " Joined your stack!" : ""}` };
  }

  function toggleStack(c, friendId) {
    const f = c.friends.find((x) => x.id === friendId);
    if (!f) return { ok: false, message: "Friend not found." };
    const stackCount = c.friends.filter((x) => x.in_stack).length;
    if (f.in_stack) {
      if (c.stage === "team" && stackCount <= 4) {
        return { ok: false, message: "Your active team needs 4 teammates! Invite a replacement first." };
      }
      f.in_stack = false;
      save(c);
      return { ok: true, message: `Moved ${f.handle} to bench.` };
    }
    if (stackCount >= 4) return { ok: false, message: "5-stack is full (You + 4 friends)." };
    f.in_stack = true;
    save(c);
    return { ok: true, message: `Invited ${f.handle} into your 5-stack (${stackCount + 1}/4).` };
  }

  function removeFriend(c, friendId) {
    const f = c.friends.find((x) => x.id === friendId);
    if (!f) return { ok: false, message: "Friend not found." };
    if (f.in_stack && c.stage === "team") return { ok: false, message: "Swap them to bench before removing." };
    c.friends = c.friends.filter((x) => x.id !== friendId);
    save(c);
    return { ok: true, message: `Removed ${f.handle} from friends.` };
  }

  function startTeam(c, teamName, teamTag) {
    const stack = c.friends.filter((f) => f.in_stack);
    if (c.stage === "team" && c.team) return { ok: false, message: "Team already founded!" };
    if (stack.length < 4) return { ok: false, message: `Need 4 friends in your stack (${stack.length}/4).` };
    const name = (teamName || `${c.player.handle} Five`).trim().slice(0, 28) || "Shibuya Five";
    const tag = (teamTag || name.slice(0, 3)).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4) || "SH5";
    const avgBond = Math.round(stack.reduce((a, f) => a + f.bond, 0) / stack.length);

    c.stage = "team";
    c.team = {
      name,
      tag,
      tactic_key: "balanced",
      chemistry: clamp(42 + Math.floor(avgBond / 2), 45, 95),
      tier: 1,
      highest_tier_won: 0,
      wins: 0,
      losses: 0,
      league_wins: 0,
      league_losses: 0,
      round_diff: 0,
      points: 0,
      matchday: 0,
      rivals: genRivalsForTier(1),
      active_cup: null,
    };
    c.hype += 10;
    c.fans += 25;
    c.journal.push(`Day ${c.day}: Founded ${name} [${tag}] with your 5-stack!`);
    save(c);
    return { ok: true, message: `Founded ${name} [${tag}]! Welcome to Tier 1.` };
  }

  function setTactic(c, tacticKey) {
    if (!c.team || !TACTICS[tacticKey]) return { ok: false, message: "Cannot set tactic." };
    c.team.tactic_key = tacticKey;
    save(c);
    return { ok: true, message: `Default team tactic set to ${TACTICS[tacticKey].name}.` };
  }

  function startCup(c, tier) {
    if (c.stage !== "team" || !c.team) return { ok: false, message: "Start a team first." };
    const t = c.team;
    if (t.active_cup) return { ok: false, message: "Close your active bracket first." };
    const spec = TOURNAMENT_TIERS[tier];
    if (!spec || tier > t.tier) return { ok: false, message: `Tier ${tier} is locked.` };
    const entry = 100 * tier;
    const prize = 600 * tier * tier;
    if (c.cash < entry) return { ok: false, message: `Need $${entry} entry fee.` };
    c.cash -= entry;

    const rivals = [...t.rivals].sort(() => Math.random() - 0.5);
    const rounds = ["Quarterfinal", "Semifinal", "Grand Final"].map((rname, idx) => {
      const br = rivals[idx % rivals.length];
      return {
        round_name: rname,
        opponent: { name: br.name, tag: br.tag, ovr: br.ovr + idx * 2, tactic_key: br.tactic_key },
        result: null,
      };
    });
    t.active_cup = {
      tier,
      name: spec.name,
      prize_pool: prize,
      round_index: 0,
      rounds,
      eliminated: false,
      champion: false,
      outcome_message: "",
    };
    c.journal.push(`Day ${c.day}: Entered ${spec.name} (Tier ${tier}).`);
    save(c);
    return { ok: true, message: `Registered for ${spec.name}!` };
  }

  function closeCup(c) {
    if (!c.team || !c.team.active_cup) return { ok: false, message: "No active cup." };
    c.team.active_cup = null;
    save(c);
    return { ok: true, message: "Bracket closed." };
  }

  function watchEvent(c, eventId, attendLan, pickSide) {
    const ev = c.live_events.find((e) => e.id === eventId);
    if (!ev) return { ok: false, message: "Event not found." };
    if (ev.watched) return { ok: false, message: "Already watched this match!" };
    const cost = attendLan ? ev.ticket_cost : 0;
    if (cost > 0 && c.cash < cost) return { ok: false, message: `Need $${cost} for an arena ticket — or watch the free stream!` };
    c.cash -= cost;

    const ta = ev.team_a, tb = ev.team_b;
    let sa = 0, sb = 0, rnd = 0;
    const rounds = [];
    while (true) {
      rnd += 1;
      const prob = 0.5 + clamp((ta.ovr - tb.ovr) * 0.015, -0.25, 0.25);
      const aWins = Math.random() < prob;
      if (aWins) sa += 1; else sb += 1;
      const w = aWins ? ta : tb;
      const l = aWins ? tb : ta;
      const lines = [
        `${w.star} [${w.tag}] opens A site with a crisp 3K entry!`,
        `${w.tag} executes a textbook B-split — ${l.tag} forced to save.`,
        `${w.star} [${w.tag}] clutches a tense 1v2 post-plant!`,
        `${w.tag} locks down mid with clean crossfire utility.`,
        `Eco upset! ${w.star} [${w.tag}] steals a rifle and flips the round.`,
        `Retake perfection — ${w.tag} defuses with 0.4s remaining!`,
      ];
      rounds.push({ round: rnd, score_a: sa, score_b: sb, winner: aWins ? "a" : "b", text: pick(lines) });
      if ((sa >= 13 || sb >= 13) && Math.abs(sa - sb) >= 2) break;
      if (sa >= 16 || sb >= 16) break;
    }

    const winner = sa > sb ? "a" : "b";
    const winTeam = winner === "a" ? ta : tb;
    const pickedCorrect = pickSide === winner;

    const p = c.player;
    const senseGain = attendLan ? 2 : 1;
    const moraleGain = (attendLan ? 12 : 6) + (pickedCorrect ? 4 : 0);
    p.sense = clamp(p.sense + senseGain, 1, p.potential);
    p.morale = clamp(p.morale + moraleGain, 0, 100);
    p.stamina = clamp(p.stamina + 8, 0, 100);
    c.hype += attendLan ? 3 : 1;
    c.events_watched += 1;

    let metFan = null;
    if (attendLan && c.recent_players.length < 6) {
      const used = new Set([p.handle.toLowerCase(), ...c.friends.map((f) => f.handle.toLowerCase()), ...c.recent_players.map((f) => f.handle.toLowerCase())]);
      const stack = c.friends.filter((f) => f.in_stack);
      const taken = new Set([p.role, ...stack.map((f) => f.role)]);
      const needed = FPS_ROLES.filter((r) => !taken.has(r));
      metFan = genFriend(p.overall + randInt(1, 6), used, needed.length ? needed : null, `${ev.event_name} Arena`);
      c.recent_players.unshift(metFan);
      c.recent_players = c.recent_players.slice(0, 6);
    }

    const takeaway = `Studied ${winTeam.star}'s (${winTeam.star_role}) positioning: +${senseGain} SENSE, +${moraleGain} Morale` +
      (metFan ? `, met ${metFan.handle} in the arena!` : ".");

    const result = {
      event_id: ev.id,
      event_name: ev.event_name,
      stage: ev.stage,
      map_name: ev.map_name,
      team_a: ta,
      team_b: tb,
      score_a: sa,
      score_b: sb,
      winner,
      winner_name: winTeam.name,
      winner_tag: winTeam.tag,
      mvp: winTeam.star,
      attend_lan: attendLan,
      pick_side: pickSide,
      picked_correct: pickedCorrect,
      rounds,
      takeaway,
      met_player: metFan,
    };
    ev.watched = true;
    ev.result = result;
    c.last_watched_event = result;
    c.journal.push(`Day ${c.day}: ${attendLan ? "Attended LAN" : "Watched stream"} — ${ev.event_name} (${ta.tag} ${sa}-${sb} ${tb.tag}).`);
    advanceDay(c);
    save(c);
    return { ok: true, message: `Tuned into ${ev.event_name}!`, live_event: result };
  }

  global.CareerEngine = {
    META: { roles: FPS_ROLES, traits: PLAYER_TRAITS, tactics: TACTICS, tiers: TOURNAMENT_TIERS, maps: FPS_MAPS },
    load,
    save,
    hasSave,
    createCareer,
    getStandings,
    buildMatchContext,
    commitMatchResult,
    practice,
    scoutLfg,
    addFriend,
    toggleStack,
    removeFriend,
    startTeam,
    setTactic,
    startCup,
    closeCup,
    watchEvent,
  };
})(window);
