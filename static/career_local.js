/* StrikeZone — Road to Pro Client-Side Career Engine (Local Scene Focus, Real Training, Tryouts & Names) */
(function (global) {
  const STORAGE_KEY = "strikezone_road_to_pro_v2";

  const FPS_ROLES = ["Entry", "AWPer", "IGL", "Support", "Lurker"];

  const FPS_MAPS = [
    { key: "de_dust2", name: "Dust II", layout: "dust2" },
    { key: "de_mirage", name: "Mirage", layout: "mirage" },
    { key: "de_inferno", name: "Inferno", layout: "inferno" },
  ];

  const PLAYER_TRAITS = {
    aim_demon: {
      key: "aim_demon",
      name: "Aim Lab Demon",
      tag: "+3 AIM",
      desc: "Crisp flicks and raw mechanical ceiling from day one.",
      aim: 3,
      sense: 0,
      teamwork: 0,
      morale: 0,
    },
    tactical_mind: {
      key: "tactical_mind",
      name: "Demo Nerd",
      tag: "+3 SENSE",
      desc: "Studies pro demos obsessively. High game sense and mid-round reads.",
      aim: 0,
      sense: 3,
      teamwork: 0,
      morale: 0,
    },
    clutch_grinder: {
      key: "clutch_grinder",
      name: "Good Comms Grinder",
      tag: "+3 TEAM · +8 MOR",
      desc: "Great teammate in voice comms. Builds chemistry fast with friends.",
      aim: 0,
      sense: 0,
      teamwork: 3,
      morale: 8,
    },
  };

  const TRAINING_DRILLS = {
    aim_grid: {
      key: "aim_grid",
      name: "Aim Routine",
      stat: "aim",
      stages: ["Gridshot Warmup", "Strafe Tracking", "Counter-Strafe Taps", "Spray Transfer Mastery"],
      desc: "Structured mechanical drills building Aim XP toward your next level.",
      perkName: "Crisp First Bullet",
      perkDesc: "+4% headshot chance in live matches (unlock at 5 Aim sessions).",
    },
    demo_vod: {
      key: "demo_vod",
      name: "Demo & Macro Study",
      stat: "sense",
      stages: ["Economy & Buy Reads", "Mid-Round Timing", "Utility Lineups", "Anti-Strat Analysis"],
      desc: "Break down pro demos and timings to build Game Sense XP.",
      perkName: "Read the Rotate",
      perkDesc: "+4% duel anticipation in live matches (unlock at 5 Demo sessions).",
    },
    retake_comms: {
      key: "retake_comms",
      name: "Retake & Comms Grind",
      stat: "teamwork",
      stages: ["Site Retake Basics", "Flash & Trade Timing", "Clutch Comms", "Crossfire Anchoring"],
      desc: "High-tempo retake servers building Teamwork XP and friend bond.",
      perkName: "Clutch Comms",
      perkDesc: "+5% trade & clutch rating boost (unlock at 5 Comms sessions).",
    },
  };

  const TRAINING_INTENSITIES = {
    light:   { key: "light",   label: "LIGHT WARMUP",     sta: 10, xpMult: 0.85, morale: 1,  desc: "Low fatigue, steady fundamentals" },
    focused: { key: "focused", label: "FOCUSED GRIND",    sta: 17, xpMult: 1.25, morale: -1, desc: "Serious structured drill session" },
    intense: { key: "intense", label: "INTENSE BOOTCAMP", sta: 26, xpMult: 1.65, morale: -6, desc: "Heavy strain, max session XP" },
  };

  const TACTICS = {
    balanced: { key: "balanced", name: "Balanced Default", description: "Adaptable standard playbook." },
    aggressive: { key: "aggressive", name: "Hyper-Aggressive Rush", description: "Fast site hits leaning on raw aim." },
    macro: { key: "macro", name: "Map Control & Macro", description: "Methodical mid control & late rotates." },
    defensive: { key: "defensive", name: "Counter-Punch & Anchor", description: "Crossfires and utility retakes." },
  };

  // Curated pool of 60+ distinct realistic esports handles
  const HANDLE_POOL = [
    "Milo", "Sora", "Kenta", "Riku", "Jett", "Taro", "Niko", "Zed", "Mako", "Vex",
    "Haru", "Koi", "Dax", "Yuki", "Bram", "Ren", "Ash", "Luka", "Cade", "Hana",
    "Faye", "Toby", "Sami", "Ollie", "Kira", "Devon", "Mina", "Theo", "Juno", "Zane",
    "Kuro", "Renz", "Mika", "Valk", "Sato", "Jace", "Tori", "Nox", "Hoshi", "Bex",
    "Dante", "Kiyo", "Sven", "Rei", "Axel", "Zara", "Mori", "Kade", "Flin", "Nori",
    "Kazu", "Nyx", "Rook", "Viper", "Tempo", "Sable", "Drift", "Cinder", "Shiro", "Enzo",
    "Paco", "Lex", "Beni", "Gale", "Spark", "Frost", "Bolt", "Echo", "Slick", "Byte",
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

  // Local neighborhood & city amateur squads (you are unknown — local scene only for now!)
  const LOCAL_TEAMS_BLUEPRINT = [
    { name: "Station Basement", tag: "STB", baseOvr: 49, minOvr: 47, tryoutRtg: 0.90, pitch: "Friendly net-cafe squad looking for a hungry 5th to play Friday nights." },
    { name: "Cafe Five", tag: "CF5", baseOvr: 52, minOvr: 50, tryoutRtg: 0.98, pitch: "Local LAN regulars aiming to make playoffs in the Cybercafe League." },
    { name: "Back Alley", tag: "BAL", baseOvr: 54, minOvr: 52, tryoutRtg: 1.02, pitch: "Scrappy local stack with good comms — need a consistent starter." },
    { name: "Midnight Stack", tag: "MDN", baseOvr: 56, minOvr: 54, tryoutRtg: 1.08, pitch: "Late-night grinders gunning for the Local LAN Open trophy." },
    { name: "Subway Kings", tag: "SBK", baseOvr: 59, minOvr: 57, tryoutRtg: 1.15, pitch: "Top local cybercafe contenders. Strict tryout, high expectations." },
    { name: "Pixel Pushers", tag: "PXP", baseOvr: 51, minOvr: 49, tryoutRtg: 0.95, pitch: "Aggressive local puggers transitioning into organized team play." },
    { name: "Southside Aim", tag: "SSA", baseOvr: 55, minOvr: 53, tryoutRtg: 1.05, pitch: "Sharp neighborhood aimers building structure for the Local LAN." },
  ];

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

  // Progressive XP curve: early local gains take ~4-6 drills, high-tier 70-90 stats require serious long-term grinding!
  function xpNeededForStat(statVal) {
    const v = Math.max(40, Math.round(statVal || 45));
    if (v < 52) return 110 + (v - 40) * 8;
    if (v < 65) return 206 + (v - 52) * 14;
    if (v < 78) return 388 + (v - 65) * 22;
    return 674 + (v - 78) * 34;
  }

  // Solo practice soft-cap: you must play real matches & climb ranks to push stats past your competition ceiling!
  function getPracticeCap(c) {
    if (!c || !c.player) return 56;
    const p = c.player;
    const matchBonus = Math.floor((p.matches_played || 0) * 1.3);
    const rankBonus = Math.floor(Math.max(0, (p.mmr || 1100) - 1100) / 42);
    const teamBonus = c.stage === "team" ? 4 : 0;
    return clamp(55 + matchBonus + rankBonus + teamBonus, 55, 92);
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

  function localRepLabel(hype, trophiesCount) {
    if (trophiesCount >= 1) return "Local LAN Champion";
    if (hype >= 35) return "City Standout";
    if (hype >= 18) return "Cafe Regular";
    if (hype >= 10) return "Known Local";
    return "Unknown Prospect";
  }

  function pickUniqueHandle(usedSet) {
    const avail = HANDLE_POOL.filter((h) => !usedSet.has(h.toLowerCase()));
    const chosen = avail.length ? pick(avail) : `Ace${randInt(10, 99)}`;
    usedSet.add(chosen.toLowerCase());
    return chosen;
  }

  function genNamedRoster(baseOvr, count, usedSet, skipRole = null) {
    const roles = skipRole ? FPS_ROLES.filter((r) => r !== skipRole) : [...FPS_ROLES];
    const roster = [];
    for (let i = 0; i < count; i++) {
      const role = roles[i % roles.length];
      const handle = pickUniqueHandle(usedSet);
      let aim = clamp(baseOvr + randInt(-4, 5), 40, 88);
      let sense = clamp(baseOvr + randInt(-4, 5), 40, 88);
      let teamwork = clamp(baseOvr + randInt(-4, 5), 40, 88);
      if (role === "AWPer" || role === "Entry") aim = clamp(aim + 3, 40, 92);
      if (role === "IGL") sense = clamp(sense + 4, 40, 92);
      if (role === "Support") teamwork = clamp(teamwork + 4, 40, 92);
      const overall = calcOvr(aim, sense, teamwork);
      roster.push({
        id: uid(),
        handle,
        role,
        age: randInt(17, 22),
        aim,
        sense,
        teamwork,
        overall,
        potential: clamp(overall + randInt(10, 24), overall + 5, 92),
        vibe: pick(FRIEND_VIBES[role]),
        bond: randInt(32, 48),
        stamina: randInt(86, 100),
        morale: randInt(72, 86),
        in_stack: false,
      });
    }
    return roster;
  }

  function genFriend(baseOvr, usedSet, preferredRoles, metWhere) {
    const handle = pickUniqueHandle(usedSet);
    const role = preferredRoles && preferredRoles.length ? pick(preferredRoles) : pick(FPS_ROLES);
    let aim = clamp(baseOvr + randInt(-5, 6), 40, 86);
    let sense = clamp(baseOvr + randInt(-5, 6), 40, 86);
    let teamwork = clamp(baseOvr + randInt(-4, 7), 40, 86);
    if (role === "AWPer") aim = clamp(aim + 4, 40, 90);
    else if (role === "IGL") sense = clamp(sense + 4, 40, 90);
    else if (role === "Support") teamwork = clamp(teamwork + 4, 40, 90);
    else if (role === "Entry") aim = clamp(aim + 3, 40, 90);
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
      potential: clamp(overall + randInt(12, 26), overall + 6, 94),
      vibe: pick(FRIEND_VIBES[role]),
      bond: randInt(28, 45),
      stamina: randInt(86, 100),
      morale: randInt(72, 86),
      in_stack: false,
      met_where: metWhere || "Solo Match",
    };
  }

  function genLocalSceneTeams(usedSet) {
    return LOCAL_TEAMS_BLUEPRINT.map((bp) => {
      const openRole = pick(FPS_ROLES);
      const roster = genNamedRoster(bp.baseOvr, 5, usedSet);
      const igl = roster.find((r) => r.role === "IGL") || roster[0];
      return {
        id: uid(),
        name: bp.name,
        tag: bp.tag,
        ovr: Math.round(roster.reduce((a, r) => a + r.overall, 0) / roster.length),
        min_ovr: bp.minOvr,
        tryout_rtg: bp.tryoutRtg,
        open_role: openRole,
        pitch: bp.pitch,
        igl_handle: igl.handle,
        tactic_key: pick(Object.keys(TACTICS)),
        roster,
        wins: 0,
        losses: 0,
        round_diff: 0,
        points: 0,
      };
    });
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

  function hydrateDerived(c) {
    if (!c) return null;
    const p = c.player;
    p.overall = calcOvr(p.aim, p.sense, p.teamwork);
    p.rank_name = mmrToRank(p.mmr);
    p.kd_ratio = p.total_deaths === 0 ? Number(p.total_kills.toFixed(2)) : Number((p.total_kills / p.total_deaths).toFixed(2));
    if (!p.xp) p.xp = { aim: 0, sense: 0, teamwork: 0 };
    if (!c.training) {
      c.training = { streak: 0, total_sessions: 0, last_day: 0, mastery: { aim: 0, sense: 0, teamwork: 0 }, perks: [], last_report: null };
    }
    c.week = Math.floor((c.day - 1) / 7) + 1;
    c.day_of_week = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"][(c.day - 1) % 7];
    c.local_status = localRepLabel(c.hype, c.trophies.length);
    c.friends.forEach((f) => (f.overall = calcOvr(f.aim, f.sense, f.teamwork)));
    c.recent_players.forEach((f) => (f.overall = calcOvr(f.aim, f.sense, f.teamwork)));
    if (c.team && c.team.teammates) {
      c.team.teammates.forEach((m) => (m.overall = calcOvr(m.aim, m.sense, m.teamwork)));
    }
    const stackCount = c.friends.filter((f) => f.in_stack).length;
    const hasTeam = c.stage === "team" && Boolean(c.team);
    const wonLan = c.trophies.length >= 1;
    c.milestones = [
      { id: "first_match", label: "Play your first StrikeZone solo match", done: p.matches_played >= 1 },
      { id: "train_session", label: "Complete 3 Training Lab drills", done: c.training.total_sessions >= 3 },
      { id: "watch_event", label: "Watch a live pro event as a fan", done: c.events_watched >= 1 },
      { id: "grow_skill", label: "Reach 54 OVR or Gold Rank", done: p.overall >= 54 || p.mmr >= 1450 },
      { id: "team_path", label: hasTeam ? `Active on ${c.team.name}` : `Join a Local Team OR build a 5-Stack (${stackCount}/4)`, done: hasTeam },
      { id: "win_lan", label: "Win the Local LAN Open to get noticed", done: wonLan },
    ];
    return c;
  }

  function advanceDay(c) {
    const notes = [];
    c.day += 1;
    c.friends.forEach((f) => (f.stamina = clamp(f.stamina + 4, 0, 100)));
    if (c.team && c.team.teammates) {
      c.team.teammates.forEach((m) => (m.stamina = clamp(m.stamina + 4, 0, 100)));
    }
    // Reset training streak if player skipped training for 3+ days
    if (c.training && c.training.last_day > 0 && c.day - c.training.last_day > 3) {
      c.training.streak = 0;
    }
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
        const subs = Math.min(350, Math.floor(c.fans / 2));
        c.cash += subs;
        notes.push(`Weekly stream subs: +$${subs}.`);
      }
    }
    return notes;
  }

  function save(c) {
    if (!c) return;
    hydrateDerived(c);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(c)); } catch (_) {}
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return hydrateDerived(JSON.parse(raw));
    } catch (_) { return null; }
  }

  function hasSave() {
    try { return Boolean(localStorage.getItem(STORAGE_KEY)); } catch (_) { return false; }
  }

  function createCareer(handle, role, traitKey) {
    const cleanHandle = (handle || "Kairo").trim().slice(0, 18) || "Kairo";
    const cleanRole = FPS_ROLES.includes(role) ? role : "Entry";
    const tr = PLAYER_TRAITS[traitKey] || PLAYER_TRAITS.aim_demon;

    let aim = 46 + tr.aim;
    let sense = 45 + tr.sense;
    let teamwork = 45 + tr.teamwork;
    if (cleanRole === "AWPer") aim += 2;
    else if (cleanRole === "IGL") sense += 2;
    else if (cleanRole === "Support") teamwork += 2;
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
      xp: { aim: 0, sense: 0, teamwork: 0 },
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
    const localTeams = genLocalSceneTeams(used);
    const missingRoles = FPS_ROLES.filter((r) => r !== cleanRole);
    const recents = [];
    for (let i = 0; i < 2; i++) {
      recents.push(genFriend(calcOvr(aim, sense, teamwork), used, [missingRoles[i % missingRoles.length]], "Local Discord LFG"));
    }

    const c = hydrateDerived({
      player,
      stage: "solo", // "solo" | "team"
      day: 1,
      cash: 400,
      fans: 8,
      hype: 2, // Unknown 18yo local player!
      events_watched: 0,
      training: {
        streak: 0,
        total_sessions: 0,
        last_day: 0,
        mastery: { aim: 0, sense: 0, teamwork: 0 },
        perks: [],
        last_report: null,
      },
      friends: [],
      recent_players: recents,
      local_teams: localTeams,
      live_events: genLiveEvents(3),
      team: null,
      last_match: null,
      last_watched_event: null,
      trophies: [],
      journal: [`Day 1: Age 18. Unknown local player ${cleanHandle} (${cleanRole}) starts grinding StrikeZone.`],
    });
    save(c);
    return c;
  }

  function getActiveTeammates(c) {
    if (!c) return [];
    if (c.stage === "team" && c.team) {
      if (c.team.ownership === "joined") return c.team.teammates || [];
      return c.friends.filter((f) => f.in_stack);
    }
    return c.friends.filter((f) => f.in_stack);
  }

  function getStandings(c) {
    if (!c || !c.team) return [];
    const t = c.team;
    const mates = getActiveTeammates(c);
    const all = [c.player, ...mates];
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

  /* ---------- Real Training Lab Process ---------- */
  function runTrainingDrill(c, drillKey, intensityKey = "focused") {
    const p = c.player;
    const drill = TRAINING_DRILLS[drillKey];
    const inten = TRAINING_INTENSITIES[intensityKey] || TRAINING_INTENSITIES.focused;
    if (!drill) return { ok: false, message: "Unknown drill." };
    if (p.stamina < inten.sta) {
      return { ok: false, message: `Need ${inten.sta}% Stamina for ${inten.label}. Rest first or pick Light Warmup!` };
    }

    const tr = c.training;
    const prevMastery = tr.mastery[drill.stat] || 0;
    const stageIdx = Math.min(drill.stages.length - 1, Math.floor(prevMastery / 3));
    const stageName = drill.stages[stageIdx];

    // Maintain training streak & track consecutive non-match practice burnout
    tr.streak = tr.last_day === 0 || c.day - tr.last_day <= 2 ? tr.streak + 1 : 1;
    tr.last_day = c.day;
    tr.total_sessions += 1;
    tr.consecutive_drills = (tr.consecutive_drills || 0) + 1;
    tr.mastery[drill.stat] = prevMastery + 1;

    const streakMult = tr.streak >= 7 ? 1.15 : tr.streak >= 3 ? 1.08 : 1.0;
    const fatiguePenalty = p.stamina < 45 ? 0.70 : 1.0;
    const overtrained = tr.consecutive_drills >= 4;
    const burnoutMult = overtrained ? 0.62 : 1.0;

    // Match-gated practice plateau: can't become a 90 OVR pro solely clicking Aim Lab without real matches!
    const practiceCap = getPracticeCap(c);
    const hitPlateau = p[drill.stat] >= practiceCap;
    const plateauMult = hitPlateau ? 0.35 : 1.0;

    const scorePct = clamp(Math.round(58 + (p[drill.stat] - 40) * 0.42 + randInt(-7, 10)), 45, 98);
    const baseXp = 15 + Math.floor(scorePct / 9);
    const xpEarned = Math.max(5, Math.round(baseXp * inten.xpMult * streakMult * fatiguePenalty * burnoutMult * plateauMult));

    p.stamina = clamp(p.stamina - inten.sta, 0, 100);
    p.morale = clamp(p.morale + inten.morale + (overtrained ? -4 : 0) + (scorePct >= 85 ? 2 : 0), 10, 100);
    p.xp[drill.stat] = (p.xp[drill.stat] || 0) + xpEarned;

    let leveledUp = 0;
    while (p[drill.stat] < p.potential) {
      const need = xpNeededForStat(p[drill.stat]);
      if (p.xp[drill.stat] < need) break;
      p.xp[drill.stat] -= need;
      p[drill.stat] = clamp(p[drill.stat] + 1, 1, p.potential);
      leveledUp += 1;
    }

    // Check perk unlock at 6 mastery sessions!
    let unlockedPerk = null;
    if (tr.mastery[drill.stat] >= 6 && !tr.perks.includes(drill.perkName)) {
      tr.perks.push(drill.perkName);
      unlockedPerk = drill.perkName;
    }

    // Small stack bond if doing retake/comms with friends
    if (drillKey === "retake_comms") {
      getActiveTeammates(c).forEach((m) => {
        m.bond = clamp((m.bond || 40) + 2, 0, 100);
      });
    }

    const statLabel = drill.stat.toUpperCase();
    const xpNeedNext = xpNeededForStat(p[drill.stat]);
    const note = hitPlateau
      ? `Practice plateau (${practiceCap} cap) — play matches to raise ceiling!`
      : overtrained
        ? `Overtraining fatigue (0.62x XP) — play a match or Rest to reset!`
        : "";
    const report = {
      drillName: drill.name,
      stageName,
      intensity: inten.label,
      scorePct,
      statLabel,
      xpEarned,
      xpCurrent: p.xp[drill.stat],
      xpNeeded: xpNeedNext,
      leveledUp,
      newStatVal: p[drill.stat],
      streak: tr.streak,
      unlockedPerk,
      note,
    };
    tr.last_report = report;

    const lvlTxt = leveledUp > 0 ? ` LEVEL UP! ${statLabel} → ${p[drill.stat]}!` : ` (${p.xp[drill.stat]}/${xpNeedNext} XP)`;
    const perkTxt = unlockedPerk ? ` UNLOCKED PERK: ${unlockedPerk}!` : "";
    const warnTxt = note ? ` [${note}]` : "";
    const msg = `${stageName} (${scorePct}%): +${xpEarned} ${statLabel} XP.${lvlTxt}${perkTxt}${warnTxt}`;
    c.journal.push(`Day ${c.day}: Training [${inten.label}] — ${msg}`);
    advanceDay(c);
    save(c);
    return { ok: true, message: msg, report };
  }

  function runDailyActivity(c, kind) {
    const p = c.player;
    let msg = "";
    if (kind === "rest") {
      p.stamina = clamp(p.stamina + 30, 0, 100);
      p.morale = clamp(p.morale + 12, 0, 100);
      if (c.training) c.training.consecutive_drills = 0;
      c.friends.forEach((f) => { f.stamina = clamp(f.stamina + 24, 0, 100); });
      if (c.team && c.team.teammates) c.team.teammates.forEach((m) => { m.stamina = clamp(m.stamina + 24, 0, 100); });
      msg = "Rest & mental reset: +30 Stamina, +12 Morale (training fatigue cleared).";
    } else if (kind === "side_hustle") {
      if (p.stamina < 12) return { ok: false, message: "Too exhausted for a shift/stream! Rest first." };
      const earned = randInt(130, 210) + Math.min(120, c.fans);
      const fanGain = randInt(3, 9);
      c.cash += earned;
      c.fans += fanGain;
      p.stamina = clamp(p.stamina - 12, 0, 100);
      p.morale = clamp(p.morale - 2, 0, 100);
      msg = `Part-time shift & late-night stream: +$${earned}, +${fanGain} local fans.`;
    } else if (kind === "team_scrim") {
      if (c.stage !== "team" || !c.team) return { ok: false, message: "Join or start a local team first to scrim!" };
      if (p.stamina < 16) return { ok: false, message: "Squad is fatigued! Rest first." };
      p.stamina = clamp(p.stamina - 16, 0, 100);
      if (c.training) c.training.consecutive_drills = 0;
      p.xp.teamwork = (p.xp.teamwork || 0) + 34;
      p.xp.sense = (p.xp.sense || 0) + 24;
      ["teamwork", "sense"].forEach((k) => {
        const need = xpNeededForStat(p[k]);
        if (p.xp[k] >= need && p[k] < p.potential) { p.xp[k] -= need; p[k] += 1; }
      });
      getActiveTeammates(c).forEach((m) => {
        m.stamina = clamp(m.stamina - 14, 0, 100);
        m.bond = clamp((m.bond || 40) + 4, 0, 100);
        if (m.overall < m.potential && Math.random() < 0.35) m.teamwork = clamp(m.teamwork + 1, 1, m.potential);
      });
      c.team.chemistry = clamp(c.team.chemistry + 5, 0, 100);
      msg = `5v5 Local Scrim complete: +34 TEAM XP, +24 SENSE XP, +5% Team Chemistry.`;
    } else {
      return { ok: false, message: "Unknown activity." };
    }
    c.journal.push(`Day ${c.day}: ${msg}`);
    advanceDay(c);
    save(c);
    return { ok: true, message: msg };
  }

  /* ---------- Build 5v5 Match Context (Always Real Names!) ---------- */
  function buildMatchContext(c, kind, targetTeamId = null, forcedMapLayout = null) {
    const p = c.player;
    if (kind !== "map_test" && p.stamina < 14) {
      return { ok: false, message: "You're exhausted! Take a Rest day before queuing another match." };
    }
    const pool = (global.TacticalMatch && global.TacticalMatch.getMapPool) ? global.TacticalMatch.getMapPool() : FPS_MAPS;
    const mapObj = (forcedMapLayout && pool.find((m) => m.layout === forcedMapLayout)) || pick(pool);
    const mates = getActiveTeammates(c);
    const usedNames = new Set([p.handle.toLowerCase()]);

    let modeLabel = kind === "map_test" ? "MAP STUDIO PLAYTEST" : "Solo Queue Match";
    let myTeamName = kind === "map_test" ? "Map Test Five" : `${p.handle}'s PUG`;
    let myTeamTag = kind === "map_test" ? "TEST" : "PUG";
    let oppTeamName = kind === "map_test" ? "Bot Sparring Five" : "Local PUG Five";
    let oppTeamTag = kind === "map_test" ? "BOT" : "PUG";
    // Rank-accurate lobby OVR with anti-smurf scaling so an over-trained player still gets a real fight!
    const rankBaseOvr = clamp(Math.round(35 + (p.mmr - 850) / 24), 40, 86);
    const skillBlendedOvr = p.overall > rankBaseOvr + 3
      ? Math.round(rankBaseOvr * 0.45 + p.overall * 0.55)
      : rankBaseOvr;
    let oppOvr = clamp(skillBlendedOvr + randInt(-2, 3), 40, 88);
    let rankLabel = kind === "map_test" ? "MAP PLAYTEST" : p.rank_name;
    let controlMode = kind === "map_test" ? "captain" : "solo"; // "solo" | "joined_team" | "captain"
    let iglHandle = null;
    let rivalId = null;
    let tryoutTeam = null;
    let friendlySource = [];
    let enemySource = null;

    if (kind === "tryout") {
      const lt = (c.local_teams || []).find((x) => x.id === targetTeamId);
      if (!lt) return { ok: false, message: "Local team not found." };
      if (p.overall < lt.min_ovr) {
        return { ok: false, message: `${lt.name} requires at least ${lt.min_ovr} OVR for a tryout (you are ${p.overall} OVR). Train up first!` };
      }
      tryoutTeam = lt;
      modeLabel = `LOCAL TRYOUT // ${lt.name}`;
      myTeamName = lt.name;
      myTeamTag = lt.tag;
      controlMode = "joined_team";
      const fourMates = lt.roster.filter((m) => m.role !== lt.open_role).slice(0, 4);
      while (fourMates.length < 4 && lt.roster[fourMates.length]) fourMates.push(lt.roster[fourMates.length]);
      friendlySource = [p, ...fourMates];
      iglHandle = (fourMates.find((m) => m.role === "IGL") || fourMates[0]).handle;

      const oppClub = pick((c.local_teams || []).filter((x) => x.id !== lt.id)) || lt;
      oppTeamName = oppClub.name;
      oppTeamTag = oppClub.tag;
      oppOvr = oppClub.ovr;
      rankLabel = oppOvr >= 57 ? "Local Contender" : "Local Amateur";
      enemySource = oppClub.roster;
    } else if (kind === "team_league") {
      if (c.stage !== "team" || !c.team) return { ok: false, message: "Join or start a local team first!" };
      const t = c.team;
      const rival = t.rivals[t.matchday % t.rivals.length];
      modeLabel = `Local Cybercafe League · MD ${t.matchday + 1}`;
      myTeamName = t.name;
      myTeamTag = t.tag;
      oppTeamName = rival.name;
      oppTeamTag = rival.tag;
      oppOvr = rival.ovr;
      rankLabel = oppOvr >= 57 ? "Local Contender" : "Local Amateur";
      rivalId = rival.id;
      controlMode = t.ownership === "founded" ? "captain" : "joined_team";
      friendlySource = [p, ...mates];
      iglHandle = t.igl_handle || (mates.find((m) => m.role === "IGL") || mates[0] || p).handle;
      enemySource = rival.roster;
    } else if (kind === "cup_match") {
      if (!c.team || !c.team.active_cup) return { ok: false, message: "No active Local LAN Cup bracket." };
      const cup = c.team.active_cup;
      if (cup.eliminated || cup.champion) return { ok: false, message: "Cup already finished." };
      const cur = cup.rounds[cup.round_index];
      modeLabel = `${cup.name} · ${cur.round_name}`;
      myTeamName = c.team.name;
      myTeamTag = c.team.tag;
      oppTeamName = cur.opponent.name;
      oppTeamTag = cur.opponent.tag;
      oppOvr = cur.opponent.ovr;
      rankLabel = "Local LAN";
      controlMode = c.team.ownership === "founded" ? "captain" : "joined_team";
      friendlySource = [p, ...mates];
      iglHandle = c.team.igl_handle || (mates.find((m) => m.role === "IGL") || mates[0] || p).handle;
      enemySource = cur.opponent.roster;
    } else if (kind === "stack" && mates.length > 0) {
      modeLabel = `${mates.length + 1}-Stack Ranked (${p.rank_name})`;
      myTeamName = c.team ? c.team.name : `${p.handle}'s Stack`;
      myTeamTag = c.team ? c.team.tag : "STK";
      controlMode = mates.length >= 4 && (!c.team || c.team.ownership === "founded") ? "captain" : "solo";
      friendlySource = [p, ...mates];
    } else {
      modeLabel = `Solo Queue (${p.rank_name})`;
      controlMode = "solo";
      friendlySource = [p];
    }

    friendlySource.forEach((m) => usedNames.add(m.handle.toLowerCase()));

    // Fill any missing friendly slots with rank-matched real named PUG players
    const takenRoles = new Set(friendlySource.map((m) => m.role));
    const missingRoles = FPS_ROLES.filter((r) => !takenRoles.has(r));
    let fillIdx = 0;
    while (friendlySource.length < 5) {
      const r = missingRoles[fillIdx] || pick(FPS_ROLES);
      const base = clamp(oppOvr + randInt(-3, 3), 36, 86);
      friendlySource.push({
        id: `pug_${fillIdx}_${uid()}`,
        handle: pickUniqueHandle(usedNames),
        role: r,
        aim: base,
        sense: base,
        teamwork: clamp(base - 2, 34, 85),
        overall: base,
        isPug: true,
      });
      fillIdx++;
    }

    // Build 5 real named opponents matched to rank/club OVR
    let enemyRoster;
    if (enemySource && enemySource.length >= 5) {
      enemyRoster = enemySource.slice(0, 5).map((e, idx) => {
        const cleanName = usedNames.has(e.handle.toLowerCase()) ? pickUniqueHandle(usedNames) : e.handle;
        usedNames.add(cleanName.toLowerCase());
        return {
          id: `opp_${idx}_${e.id || uid()}`,
          handle: cleanName,
          role: e.role,
          aim: e.aim,
          sense: e.sense,
          teamwork: e.teamwork,
          overall: e.overall,
        };
      });
    } else {
      enemyRoster = genNamedRoster(oppOvr, 5, usedNames).map((e, idx) => ({
        id: `opp_${idx}_${e.id}`,
        handle: e.handle,
        role: e.role,
        aim: e.aim,
        sense: e.sense,
        teamwork: e.teamwork,
        overall: e.overall,
      }));
    }

    const friendlyRoster = friendlySource.slice(0, 5).map((m, idx) => ({
      id: idx === 0 ? "me" : m.id,
      handle: m.handle,
      role: m.role,
      aim: m.aim,
      sense: m.sense,
      teamwork: m.teamwork,
      overall: m.overall,
      isMe: idx === 0,
      isPug: Boolean(m.isPug),
    }));

    // Rank-scaled AI skill tier (0 = Bronze/Silver, 1 = Gold, 2 = Plat/Diamond, 3 = Master+)
    const aiRankTier = oppOvr < 51 ? 0 : oppOvr < 58 ? 1 : oppOvr < 68 ? 2 : 3;

    return {
      ok: true,
      context: {
        kind,
        modeLabel,
        rankLabel,
        aiRankTier,
        map: mapObj,
        myTeamName,
        myTeamTag,
        oppTeamName,
        oppTeamTag,
        oppOvr,
        rivalId,
        tryoutTeamId: tryoutTeam ? tryoutTeam.id : null,
        tryoutTargetRtg: tryoutTeam ? tryoutTeam.tryout_rtg : null,
        controlMode,
        iglHandle,
        perks: [...(c.training?.perks || [])],
        chemistry: c.team ? c.team.chemistry : 50 + mates.length * 6,
        friendlyRoster,
        enemyRoster,
      },
    };
  }

  function commitMatchResult(c, ctx, res) {
    if (ctx.kind === "map_test") {
      return {
        ok: true,
        won: res.myScore > res.oppScore,
        mmrDelta: 0,
        cashDelta: 0,
        fansDelta: 0,
        lvlGains: [],
        metPlayer: null,
        message: `Map Playtest complete on ${ctx.map.name} (${res.myScore}-${res.oppScore}). Career stats unchanged.`,
      };
    }
    const p = c.player;
    const won = res.myScore > res.oppScore;
    const mates = getActiveTeammates(c);

    p.matches_played += 1;
    if (won) p.matches_won += 1;
    p.total_kills += res.myKills;
    p.total_deaths += res.myDeaths;
    p.stamina = clamp(p.stamina - 16, 0, 100);
    p.morale = clamp(p.morale + (won ? 6 : -4), 10, 100);
    if (c.training) c.training.consecutive_drills = 0; // Real matches clear practice burnout!

    // Match XP awards (real matches give meaningful XP that breaks practice plateaus!)
    const aimXp = Math.round(16 + res.myKills * 0.9);
    const senseXp = Math.round(15 + (won ? 12 : 6));
    const teamXp = Math.round(12 + res.myAssists * 2.2 + (ctx.kind !== "solo" ? 12 : 0));
    p.xp.aim = (p.xp.aim || 0) + aimXp;
    p.xp.sense = (p.xp.sense || 0) + senseXp;
    p.xp.teamwork = (p.xp.teamwork || 0) + teamXp;

    const lvlGains = [];
    ["aim", "sense", "teamwork"].forEach((k) => {
      while (p[k] < p.potential) {
        const need = xpNeededForStat(p[k]);
        if (p.xp[k] < need) break;
        p.xp[k] -= need;
        p[k] = clamp(p[k] + 1, 1, p.potential);
        lvlGains.push(`+1 ${k.toUpperCase()}`);
      }
    });

    let mmrDelta = 0;
    const oldRank = p.rank_name;
    if (ctx.kind === "solo" || ctx.kind === "stack") {
      const perfBonus = won && res.myRating >= 1.35 ? 16 : res.myRating >= 1.15 ? 6 : 0;
      mmrDelta = (won ? randInt(24, 36) : -randInt(14, 24)) + perfBonus;
      p.mmr = Math.max(800, p.mmr + mmrDelta);
    }

    if (ctx.kind !== "solo") {
      mates.forEach((f) => {
        f.bond = clamp((f.bond || 40) + (won ? 5 : 2), 0, 100);
        f.stamina = clamp(f.stamina - 14, 0, 100);
      });
    }

    // Meet a teammate in Solo / Stack matches
    let metPlayer = null;
    if ((ctx.kind === "solo" || ctx.kind === "stack") && c.recent_players.length < 6 && Math.random() < 0.78) {
      const pugs = ctx.friendlyRoster.filter((m) => m.isPug);
      const chosen = pugs.length ? pick(pugs) : null;
      const used = new Set([
        p.handle.toLowerCase(),
        ...c.friends.map((f) => f.handle.toLowerCase()),
        ...c.recent_players.map((f) => f.handle.toLowerCase()),
      ]);
      const newFriend = chosen && !used.has(chosen.handle.toLowerCase())
        ? {
            id: uid(),
            handle: chosen.handle,
            role: chosen.role,
            age: randInt(17, 21),
            aim: chosen.aim,
            sense: chosen.sense,
            teamwork: chosen.teamwork,
            overall: chosen.overall,
            potential: clamp(chosen.overall + randInt(12, 24), chosen.overall + 6, 92),
            vibe: pick(FRIEND_VIBES[chosen.role]),
            bond: 38,
            stamina: 92,
            morale: 80,
            in_stack: false,
            met_where: `${ctx.map.name} Match`,
          }
        : genFriend(p.overall + randInt(-2, 4), used, null, `${ctx.map.name} Match`);
      c.recent_players.unshift(newFriend);
      c.recent_players = c.recent_players.slice(0, 6);
      metPlayer = newFriend;
    }

    if (won && res.myRating >= 1.15) {
      c.fans += randInt(2, 6);
      c.hype += 2;
    }

    let extraNote = "";

    // TRYOUT EVALUATION — Join a Local Team!
    if (ctx.kind === "tryout" && ctx.tryoutTeamId) {
      const lt = (c.local_teams || []).find((x) => x.id === ctx.tryoutTeamId);
      if (lt) {
        const passed = res.myRating >= lt.tryout_rtg || (won && res.myRating >= lt.tryout_rtg - 0.12);
        if (passed) {
          const fourMates = lt.roster.filter((m) => m.role !== lt.open_role).slice(0, 4);
          while (fourMates.length < 4 && lt.roster[fourMates.length]) fourMates.push(lt.roster[fourMates.length]);
          const rivals = (c.local_teams || []).filter((x) => x.id !== lt.id).map((r) => ({ ...r, wins: 0, losses: 0, round_diff: 0, points: 0 }));
          c.stage = "team";
          c.team = {
            id: lt.id,
            name: lt.name,
            tag: lt.tag,
            ownership: "joined", // Joined as a player!
            igl_handle: lt.igl_handle,
            tactic_key: lt.tactic_key,
            chemistry: 60,
            tier: 1,
            highest_tier_won: 0,
            wins: 0,
            losses: 0,
            league_wins: 0,
            league_losses: 0,
            round_diff: 0,
            points: 0,
            matchday: 0,
            teammates: fourMates.map((m) => ({ ...m, in_stack: true })),
            rivals,
            active_cup: null,
          };
          c.hype += 8;
          c.fans += 18;
          extraNote = ` TRYOUT PASSED! Signed with local squad ${lt.name} [${lt.tag}]!`;
        } else {
          extraNote = ` Tryout fell short (needed ${lt.tryout_rtg.toFixed(2)} RTG or a win). Keep training and try again!`;
        }
      }
    }

    // LOCAL LEAGUE ACCOUNTING
    if (ctx.kind === "team_league" && c.team) {
      const t = c.team;
      const opp = t.rivals.find((r) => r.id === ctx.rivalId) || t.rivals[t.matchday % t.rivals.length];
      const diff = res.myScore - res.oppScore;
      t.matchday += 1;
      if (won) {
        t.wins += 1; t.league_wins += 1; t.points += 3; opp.losses += 1;
        c.cash += 65;
        c.fans += randInt(5, 12);
        c.hype += 3;
      } else {
        t.losses += 1; t.league_losses += 1; opp.wins += 1; opp.points += 3;
      }
      t.round_diff += diff;
      opp.round_diff -= diff;
      t.chemistry = clamp(t.chemistry + (won ? 3 : -1), 25, 100);

      const others = t.rivals.filter((r) => r.id !== opp.id).sort(() => Math.random() - 0.5);
      for (let i = 0; i < others.length - 1; i += 2) {
        const a = others[i], b = others[i + 1];
        const aWin = Math.random() < 0.5 + (a.ovr - b.ovr) * 0.02;
        const margin = randInt(2, 6);
        if (aWin) { a.wins += 1; a.points += 3; a.round_diff += margin; b.losses += 1; b.round_diff -= margin; }
        else { b.wins += 1; b.points += 3; b.round_diff += margin; a.losses += 1; a.round_diff -= margin; }
      }

      if (t.matchday >= t.rivals.length) {
        const st = getStandings(c);
        const myRank = st.find((r) => r.is_player)?.rank || 4;
        const payout = Math.max(100, (8 - myRank) * 110);
        c.cash += payout;
        extraNote = ` Local Split finished (#${myRank}, +$${payout} share)!`;
        t.matchday = t.league_wins = t.league_losses = t.round_diff = t.points = 0;
        t.rivals.forEach((r) => { r.wins = r.losses = r.round_diff = r.points = 0; });
      }
    }

    // LOCAL LAN CUP ACCOUNTING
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
          c.hype += 20;
          c.fans += 55;
          t.highest_tier_won = 1;
          c.trophies.push(`Local LAN Open (${t.tag})`);
          cup.outcome_message = `LOCAL LAN CHAMPIONS! Won ${cup.name} (+$${cup.prize_pool.toLocaleString()}). Scouts are starting to hear your name!`;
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
    const growthNote = `+${aimXp} AIM XP, +${senseXp} SENSE XP, +${teamXp} TEAM XP` + (lvlGains.length ? ` · LEVEL UP: ${lvlGains.join(", ")}!` : "");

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

  function scoutLfg(c) {
    const used = new Set([c.player.handle.toLowerCase(), ...c.friends.map((f) => f.handle.toLowerCase())]);
    const stack = c.friends.filter((f) => f.in_stack);
    const taken = new Set([c.player.role, ...stack.map((f) => f.role)]);
    const needed = FPS_ROLES.filter((r) => !taken.has(r));
    const fresh = [];
    for (let i = 0; i < 4; i++) {
      const hint = needed.length && i < needed.length ? [needed[i]] : null;
      fresh.push(genFriend(c.player.overall + randInt(-3, 5), used, hint, "Local Discord LFG"));
    }
    c.recent_players = fresh;
    save(c);
    return { ok: true, message: "Refreshed Local Discord LFG — 4 neighborhood players looking to queue." };
  }

  function addFriend(c, playerId) {
    const idx = c.recent_players.findIndex((p) => p.id === playerId);
    if (idx < 0) return { ok: false, message: "Player not found." };
    if (c.friends.length >= 8) return { ok: false, message: "Friends list full (max 8)." };
    const [target] = c.recent_players.splice(idx, 1);
    const stackCount = c.friends.filter((f) => f.in_stack).length;
    if (stackCount < 4) target.in_stack = true;
    c.friends.push(target);
    c.journal.push(`Day ${c.day}: Added ${target.handle} (${target.role}, OVR ${target.overall}) to Friends.`);
    save(c);
    return { ok: true, message: `Added ${target.handle} (${target.role})!${target.in_stack ? " Joined your 5-stack!" : ""}` };
  }

  function toggleStack(c, friendId) {
    const f = c.friends.find((x) => x.id === friendId);
    if (!f) return { ok: false, message: "Friend not found." };
    const stackCount = c.friends.filter((x) => x.in_stack).length;
    if (f.in_stack) {
      if (c.stage === "team" && c.team?.ownership === "founded" && stackCount <= 4) {
        return { ok: false, message: "Your team needs 4 starters! Invite a replacement friend first." };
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
    if (f.in_stack && c.stage === "team" && c.team?.ownership === "founded") return { ok: false, message: "Swap them to bench first." };
    c.friends = c.friends.filter((x) => x.id !== friendId);
    save(c);
    return { ok: true, message: `Removed ${f.handle} from friends.` };
  }

  function startTeam(c, teamName, teamTag) {
    const stack = c.friends.filter((f) => f.in_stack);
    if (c.stage === "team" && c.team) return { ok: false, message: "Leave your current team first to start a new one." };
    if (stack.length < 4) return { ok: false, message: `Need 4 friends in your stack (${stack.length}/4).` };
    const name = (teamName || `${c.player.handle} Five`).trim().slice(0, 28) || "Shibuya Five";
    const tag = (teamTag || name.slice(0, 3)).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4) || "SH5";
    const avgBond = Math.round(stack.reduce((a, f) => a + f.bond, 0) / stack.length);

    const rivals = (c.local_teams || []).map((r) => ({ ...r, wins: 0, losses: 0, round_diff: 0, points: 0 }));
    c.stage = "team";
    c.team = {
      id: uid(),
      name,
      tag,
      ownership: "founded", // You are Captain!
      igl_handle: c.player.handle,
      tactic_key: "balanced",
      chemistry: clamp(45 + Math.floor(avgBond / 2), 45, 95),
      tier: 1,
      highest_tier_won: 0,
      wins: 0,
      losses: 0,
      league_wins: 0,
      league_losses: 0,
      round_diff: 0,
      points: 0,
      matchday: 0,
      rivals,
      active_cup: null,
    };
    c.hype += 10;
    c.fans += 20;
    c.journal.push(`Day ${c.day}: Founded local team ${name} [${tag}] with your 5-stack!`);
    save(c);
    return { ok: true, message: `Founded ${name} [${tag}]! Entered the Local Cybercafe League.` };
  }

  function leaveTeam(c) {
    if (c.stage !== "team" || !c.team) return { ok: false, message: "Not on a team." };
    const oldName = c.team.name;
    c.stage = "solo";
    c.team = null;
    c.journal.push(`Day ${c.day}: Left ${oldName} to return to free agency.`);
    save(c);
    return { ok: true, message: `Left ${oldName}. You're a free agent again!` };
  }

  function startLocalCup(c) {
    if (c.stage !== "team" || !c.team) return { ok: false, message: "Join or start a local team first." };
    const t = c.team;
    if (t.active_cup) return { ok: false, message: "Close your active Local LAN bracket first." };
    const entry = 80;
    const prize = 600;
    if (c.cash < entry) return { ok: false, message: `Need $${entry} entry fee for the Local LAN Open.` };
    c.cash -= entry;

    const rivals = [...t.rivals].sort(() => Math.random() - 0.5);
    const rounds = ["Quarterfinal", "Semifinal", "Grand Final"].map((rname, idx) => {
      const br = rivals[idx % rivals.length];
      return {
        round_name: rname,
        opponent: { name: br.name, tag: br.tag, ovr: br.ovr + idx * 2, roster: br.roster, tactic_key: br.tactic_key },
        result: null,
      };
    });
    t.active_cup = {
      tier: 1,
      name: "Local LAN Open",
      prize_pool: prize,
      round_index: 0,
      rounds,
      eliminated: false,
      champion: false,
      outcome_message: "",
    };
    c.journal.push(`Day ${c.day}: Entered the Local LAN Open ($${prize} prize pool).`);
    save(c);
    return { ok: true, message: "Registered for the Local LAN Open!" };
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
    const senseXp = attendLan ? 55 : 30;
    const moraleGain = (attendLan ? 12 : 6) + (pickedCorrect ? 4 : 0);
    p.xp.sense = (p.xp.sense || 0) + senseXp;
    let lvlTxt = "";
    if (p.xp.sense >= 100 && p.sense < p.potential) {
      p.xp.sense -= 100;
      p.sense = clamp(p.sense + 1, 1, p.potential);
      lvlTxt = ` LEVEL UP! SENSE → ${p.sense}!`;
    }
    p.morale = clamp(p.morale + moraleGain, 0, 100);
    p.stamina = clamp(p.stamina + 8, 0, 100);
    c.hype += attendLan ? 3 : 1;
    c.events_watched += 1;

    let metFan = null;
    if (attendLan && c.recent_players.length < 6) {
      const used = new Set([p.handle.toLowerCase(), ...c.friends.map((f) => f.handle.toLowerCase()), ...c.recent_players.map((f) => f.handle.toLowerCase())]);
      metFan = genFriend(p.overall + randInt(1, 5), used, null, `${ev.event_name} Arena`);
      c.recent_players.unshift(metFan);
      c.recent_players = c.recent_players.slice(0, 6);
    }

    const takeaway = `Studied ${winTeam.star}'s (${winTeam.star_role}) POV: +${senseXp} SENSE XP, +${moraleGain} Morale.${lvlTxt}` +
      (metFan ? ` Met ${metFan.handle} in the crowd!` : "");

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
    META: {
      roles: FPS_ROLES,
      traits: PLAYER_TRAITS,
      drills: TRAINING_DRILLS,
      intensities: TRAINING_INTENSITIES,
      tactics: TACTICS,
      maps: FPS_MAPS,
    },
    load,
    save,
    hasSave,
    createCareer,
    getActiveTeammates,
    getStandings,
    xpNeededForStat,
    getPracticeCap,
    runTrainingDrill,
    runDailyActivity,
    buildMatchContext,
    commitMatchResult,
    scoutLfg,
    addFriend,
    toggleStack,
    removeFriend,
    startTeam,
    leaveTeam,
    startLocalCup,
    closeCup,
    watchEvent,
  };
})(window);
