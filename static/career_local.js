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
      perkDesc: "+4% headshot chance in live matches (unlock at 6 Aim sessions).",
    },
    demo_vod: {
      key: "demo_vod",
      name: "Demo & Macro Study",
      stat: "sense",
      stages: ["Economy & Buy Reads", "Mid-Round Timing", "Utility Lineups", "Anti-Strat Analysis"],
      desc: "Break down pro demos and timings to build Game Sense XP.",
      perkName: "Read the Rotate",
      perkDesc: "+4% duel anticipation in live matches (unlock at 6 Demo sessions).",
    },
    retake_comms: {
      key: "retake_comms",
      name: "Retake & Comms Grind",
      stat: "teamwork",
      stages: ["Site Retake Basics", "Flash & Trade Timing", "Clutch Comms", "Crossfire Anchoring"],
      desc: "High-tempo retake servers building Teamwork XP and friend bond.",
      perkName: "Clutch Comms",
      perkDesc: "+5% trade & clutch rating boost (unlock at 6 Comms sessions).",
    },
  };

  const TRAINING_INTENSITIES = {
    light:   { key: "light",   label: "LIGHT WARMUP",     sta: 10, hours: 1, xpMult: 0.85, morale: 1,  desc: "1h · Low fatigue, steady fundamentals" },
    focused: { key: "focused", label: "FOCUSED GRIND",    sta: 17, hours: 2, xpMult: 1.25, morale: -1, desc: "2h · Serious structured drill session" },
    intense: { key: "intense", label: "INTENSE BOOTCAMP", sta: 26, hours: 3, xpMult: 1.65, morale: -6, desc: "3h · Heavy strain, max session XP" },
  };

  const JOBS = {
    konbini: {
      key: "konbini", name: "Convenience Store Clerk", hours: 4, pay: 58, sta: 14, morale: -2, minHype: 0,
      desc: "Flexible local shift to pay weekly bills & save for gear.",
    },
    cybercafe: {
      key: "cybercafe", name: "Cybercafe Attendant", hours: 4, pay: 74, sta: 12, morale: 1, minHype: 6, senseXp: 10,
      desc: "Work the front desk at the LAN cafe (+10 Sense XP per shift).",
    },
    delivery: {
      key: "delivery", name: "Night Delivery Rider", hours: 5, pay: 108, sta: 22, morale: -4, minHype: 0,
      desc: "High hourly cash for quick gear upgrades, heavy stamina drain.",
    },
    streamer: {
      key: "streamer", name: "Stream & Frag Clips", hours: 3, pay: 42, sta: 10, morale: 3, minHype: 0, fanScale: 0.75,
      desc: "Grind highlights & stream (pay scales with Fans + builds fanbase).",
    },
  };

  const HOUSING = {
    parents_room: {
      key: "parents_room", name: "Parents' Spare Room", weeklyRent: 45, utilities: 20, sleepSta: 44, capBonus: 0, chemBonus: 0, xpBonus: 1.0,
      minTier: 1, needsTeam: false, orgCoveredTier: 99,
      desc: "Cheap family split ($65/wk total). Basic desk & cramped setup.",
    },
    shared_studio: {
      key: "shared_studio", name: "Shared City Studio", weeklyRent: 115, utilities: 25, sleepSta: 52, capBonus: 3, chemBonus: 0, xpBonus: 1.04,
      minTier: 1, needsTeam: false, orgCoveredTier: 99,
      desc: "Quiet fiber internet & your own space (+3 Practice Cap, better sleep).",
    },
    team_loft: {
      key: "team_loft", name: "Team Bootcamp Loft", weeklyRent: 185, utilities: 30, sleepSta: 60, capBonus: 5, chemBonus: 6, xpBonus: 1.12,
      minTier: 1, needsTeam: true, orgCoveredTier: 2,
      desc: "5-PC team bootcamp flat (+5 Cap, +6% Chem/wk, +12% XP). Free on Tier 2+ org!",
    },
    pro_villa: {
      key: "pro_villa", name: "Pro Team Gaming Villa", weeklyRent: 340, utilities: 40, sleepSta: 72, capBonus: 8, chemBonus: 10, xpBonus: 1.22,
      minTier: 2, needsTeam: true, orgCoveredTier: 3,
      desc: "Full pro team house w/ chef & analyst (+8 Cap, +22% XP). Free on Tier 3+ org!",
    },
  };

  const GEAR_SHOP = {
    monitor: [
      { name: "60Hz Office LCD", cost: 0, capBonus: 0, xpBonus: 0, desc: "Starter hand-me-down screen." },
      { name: "144Hz Esports Monitor", cost: 240, capBonus: 2, xpBonus: 0.04, desc: "+2 Practice Cap · +4% Training XP" },
      { name: "360Hz Pro Tournament BenQ", cost: 680, capBonus: 4, xpBonus: 0.09, desc: "+4 Practice Cap · +9% Training XP" },
    ],
    mouse: [
      { name: "Heavy Office Mouse", cost: 0, capBonus: 0, xpBonus: 0, desc: "High latency & heavy cable." },
      { name: "Lightweight Wireless", cost: 130, capBonus: 1, xpBonus: 0.05, desc: "+1 Practice Cap · +5% Aim XP" },
      { name: "Pro Superlight + Artisan Pad", cost: 320, capBonus: 3, xpBonus: 0.11, desc: "+3 Practice Cap · +11% Aim XP" },
    ],
    coach: [
      { name: "Solo Demo Self-Review", cost: 0, capBonus: 0, xpBonus: 0, desc: "Learning fundamentals alone." },
      { name: "Local VOD Mentor", cost: 180, capBonus: 1, xpBonus: 0.08, desc: "+1 Practice Cap · +8% Sense/Team XP" },
      { name: "Ex-Pro Tactical Coach", cost: 520, capBonus: 4, xpBonus: 0.16, desc: "+4 Practice Cap · +16% Sense/Team XP" },
    ],
  };

  const CAREER_TIERS = {
    1: { tier: 1, name: "Local Cybercafe Scene", cupName: "Local LAN Open", entry: 80, prize: 600, oppBaseOvr: 53, bo3Final: false, salary: 0 },
    2: { tier: 2, name: "Regional Online Qualifiers", cupName: "Regional Open Cup", entry: 150, prize: 1600, oppBaseOvr: 62, bo3Final: true, salary: 190 },
    3: { tier: 3, name: "Tier-2 Semi-Pro Circuit", cupName: "Pacific Challengers Cup", entry: 260, prize: 4200, oppBaseOvr: 72, bo3Final: true, salary: 440 },
    4: { tier: 4, name: "Tier-1 Pro Circuit", cupName: "StrikeZone World Major", entry: 0, prize: 15000, oppBaseOvr: 82, bo3Final: true, salary: 1150 },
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

  function formatClock(hour) {
    const h = Math.floor(hour || 8) % 24;
    return `${String(h).padStart(2, "0")}:00`;
  }

  // Progressive XP curve: early local gains take ~4-6 drills, high-tier 70-90 stats require serious long-term grinding!
  function xpNeededForStat(statVal) {
    const v = Math.max(40, Math.round(statVal || 45));
    if (v < 52) return 110 + (v - 40) * 8;
    if (v < 65) return 206 + (v - 52) * 14;
    if (v < 78) return 388 + (v - 65) * 22;
    return 674 + (v - 78) * 34;
  }

  function getGearBonuses(c) {
    const g = (c && c.gear) || { monitor: 0, mouse: 0, coach: 0 };
    const mon = GEAR_SHOP.monitor[g.monitor || 0] || GEAR_SHOP.monitor[0];
    const mse = GEAR_SHOP.mouse[g.mouse || 0] || GEAR_SHOP.mouse[0];
    const cch = GEAR_SHOP.coach[g.coach || 0] || GEAR_SHOP.coach[0];
    return {
      capBonus: (mon.capBonus || 0) + (mse.capBonus || 0) + (cch.capBonus || 0),
      aimXpBonus: (mon.xpBonus || 0) + (mse.xpBonus || 0),
      senseXpBonus: (mon.xpBonus || 0) + (cch.xpBonus || 0),
      teamXpBonus: (mon.xpBonus || 0) + (cch.xpBonus || 0),
    };
  }

  function getHousingObj(c) {
    return HOUSING[(c && c.housing) || "parents_room"] || HOUSING.parents_room;
  }

  function getWeeklyBillInfo(c) {
    const h = getHousingObj(c);
    const teamTier = c && c.team ? (c.team.tier || 1) : 1;
    const isOrgSponsored = c && c.stage === "team" && c.team && c.team.ownership === "joined" && teamTier >= h.orgCoveredTier;
    const rent = isOrgSponsored ? 0 : h.weeklyRent;
    const utilities = isOrgSponsored ? 0 : h.utilities;
    const salary = (c && c.stage === "team" && c.team && c.team.salary) ? c.team.salary : 0;
    const daysUntilBill = 7 - ((Math.max(1, c?.day || 1) - 1) % 7);
    return { rent, utilities, totalBill: rent + utilities, salary, isOrgSponsored, daysUntilBill };
  }

  // Solo practice soft-cap: rises with matches, MMR, Team House, and Gear/Coaching upgrades!
  function getPracticeCap(c) {
    if (!c || !c.player) return 56;
    const p = c.player;
    const matchBonus = Math.floor((p.matches_played || 0) * 1.3);
    const rankBonus = Math.floor(Math.max(0, (p.mmr || 1100) - 1100) / 42);
    const teamBonus = c.stage === "team" ? 4 : 0;
    const gearBonus = getGearBonuses(c).capBonus;
    const houseBonus = getHousingObj(c).capBonus || 0;
    return clamp(55 + matchBonus + rankBonus + teamBonus + gearBonus + houseBonus, 55, 95);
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

  function refreshProOffers(c) {
    if (!c || !c.player) return;
    const p = c.player;
    const trophies = (c.trophies || []).length;
    const compMatches = p.comp_matches || 0;
    const totalMatches = p.matches_played || 0;
    const highestWon = Math.max(c.highest_tier_won || 0, (c.team && c.team.highest_tier_won) || 0, trophies >= 1 ? 1 : 0);
    c.highest_tier_won = highestWon;

    // Earned Career Tiers require REAL competitive proof (trophies, team/league matches, or high-ranked grind) — never raw training OVR alone!
    let earnedTier = 1;
    // Tier 2 (Regional): Win Local LAN Open OR prove yourself in Platinum+ ranked (8+ real matches & 1500+ MMR) OR 5+ competitive team matches with 58+ OVR
    if (highestWon >= 1 || (p.mmr >= 1500 && totalMatches >= 8 && p.overall >= 58) || (compMatches >= 5 && p.overall >= 58)) {
      earnedTier = 2;
    }
    // Tier 3 (Semi-Pro / Academy): Win Tier 2 Regional Cup OR 6+ comp team matches with Master+ MMR (1750+) & 67+ OVR
    if (highestWon >= 2 || (trophies >= 2 && compMatches >= 4) || (compMatches >= 6 && p.mmr >= 1750 && p.overall >= 67)) {
      earnedTier = 3;
    }
    // Tier 4 (Tier-1 Pro / World Major): Win Tier 3 Challengers Cup OR 2+ trophies + 12+ comp team matches + Global Elite MMR (1950+) & 76+ OVR
    if (highestWon >= 3 || (trophies >= 3 && compMatches >= 8) || (trophies >= 2 && compMatches >= 12 && p.mmr >= 1950 && p.overall >= 76)) {
      earnedTier = 4;
    }

    // If currently signed on a Tier 2+ org, preserve at least that org's tier; otherwise strictly reflect earned competitive tier (fixes old saves too!)
    const activeOrgTier = c.stage === "team" && c.team && c.team.ownership === "joined" ? (c.team.tier || 1) : 1;
    c.career_tier = Math.max(earnedTier, activeOrgTier);

    // Prune any stale/unearned offers above current earned tier (and clear all pro offers at Tier 1)
    if (!Array.isArray(c.pro_offers)) c.pro_offers = [];
    if (c.career_tier < 2) {
      c.pro_offers = [];
      return;
    }
    c.pro_offers = c.pro_offers.filter((o) => o.tier === c.career_tier);

    // Generate authentic pro/semi-pro org offers once you actually prove yourself in competition!
    if (c.pro_offers.length < 2) {
      const used = new Set([p.handle.toLowerCase(), ...(c.pro_offers.map((o) => o.tag.toLowerCase()))]);
      const templates = c.career_tier >= 4
        ? [
            { name: "Valkyrie Prime", tag: "VLK", tier: 4, baseOvr: 83, salary: 1200, house: "pro_villa", squad_slot: "main", pitch: "Tier-1 Pro Main Roster spot + sponsored Gaming Villa + World Major invite!" },
            { name: "Shibuya Riot", tag: "SBR", tier: 4, baseOvr: 81, salary: 1050, house: "pro_villa", squad_slot: "main", pitch: "Tier-1 Asian powerhouse Main Roster — full Team House & Major circuit!" },
          ]
        : c.career_tier >= 3
          ? [
              { name: "Valkyrie Academy", tag: "VLK.A", parentName: "Valkyrie Prime", parentTag: "VLK", tier: 3, baseOvr: 72, salary: 440, house: "pro_villa", squad_slot: "reserve", pitch: "Valkyrie Prime Reserve/Academy roster ($440/wk + Villa). Win 3 matches to earn a Tier-1 Main Roster Call-Up!" },
              { name: "Neon Ronin", tag: "NRN", tier: 3, baseOvr: 70, salary: 400, house: "team_loft", squad_slot: "main", pitch: "Tier-2 Challengers Main Roster with salary, Reserve squad depth & Team Loft!" },
            ]
          : [
              { name: "Apex Academy", tag: "APX.A", parentName: "Apex Zenith", parentTag: "APX", tier: 2, baseOvr: 62, salary: 210, house: "team_loft", squad_slot: "reserve", pitch: "Pro Org Academy/Reserve squad ($210/wk + free Team Loft). Prove yourself for a Main Roster Call-Up!" },
              { name: "Kanto Esports", tag: "KNT", tier: 2, baseOvr: 60, salary: 190, house: "team_loft", squad_slot: "main", pitch: "Regional org Main Roster offering $190/wk stipend & free Team Bootcamp Loft!" },
            ];
      templates.forEach((tpl) => {
        if (!c.pro_offers.some((o) => o.tag === tpl.tag) && (!c.team || c.team.tag !== tpl.tag)) {
          const roster = genNamedRoster(tpl.baseOvr, 5, used);
          const parentOrg = (c.world_orgs || []).find((wo) => wo.tag === (tpl.parentTag || tpl.tag));
          const reserveRoster = tpl.squad_slot === "main"
            ? (parentOrg && parentOrg.reserve_roster && parentOrg.reserve_roster.length ? parentOrg.reserve_roster.map((r) => ({ ...r })) : genNamedRoster(Math.max(50, tpl.baseOvr - 10), 4, used))
            : [];
          const mainRoster = tpl.squad_slot === "reserve"
            ? (parentOrg && parentOrg.main_roster && parentOrg.main_roster.length ? parentOrg.main_roster.map((r) => ({ ...r })) : genNamedRoster(Math.min(86, tpl.baseOvr + 11), 5, used))
            : [];
          c.pro_offers.push({
            id: uid(),
            name: tpl.name,
            tag: tpl.tag,
            parent_name: tpl.parentName || tpl.name,
            parent_tag: tpl.parentTag || tpl.tag,
            squad_slot: tpl.squad_slot || "main",
            tier: tpl.tier,
            ovr: tpl.baseOvr,
            salary: tpl.salary,
            house: tpl.house,
            pitch: tpl.pitch,
            igl_handle: (roster.find((r) => r.role === "IGL") || roster[0]).handle,
            roster,
            main_roster: mainRoster,
            reserve_roster: reserveRoster,
          });
        }
      });
    }
  }

  function ensureSkillsSafe(pl) {
    if (pl && global.WorldScene && global.WorldScene.ensurePlayerSkills) {
      global.WorldScene.ensurePlayerSkills(pl);
    }
  }

  function hydrateDerived(c) {
    if (!c) return null;
    const p = c.player;
    p.overall = calcOvr(p.aim, p.sense, p.teamwork);
    p.rank_name = mmrToRank(p.mmr);
    p.kd_ratio = p.total_deaths === 0 ? Number(p.total_kills.toFixed(2)) : Number((p.total_kills / p.total_deaths).toFixed(2));
    if (typeof p.comp_matches !== "number") p.comp_matches = (c.team ? (c.team.wins || 0) + (c.team.losses || 0) : 0);
    if (!p.xp) p.xp = { aim: 0, sense: 0, teamwork: 0 };
    ensureSkillsSafe(p);

    if (!c.training) {
      c.training = { streak: 0, total_sessions: 0, last_day: 0, consecutive_drills: 0, mastery: { aim: 0, sense: 0, teamwork: 0 }, perks: [], last_report: null };
    }
    if (typeof c.hour !== "number" || !Number.isFinite(c.hour)) c.hour = 8;
    if (!c.job) c.job = "konbini";
    if (!c.housing) c.housing = "parents_room";
    if (!c.gear) c.gear = { monitor: 0, mouse: 0, coach: 0 };
    if (typeof c.debt !== "number") c.debt = 0;
    if (typeof c.career_tier !== "number") c.career_tier = 1;
    if (typeof c.highest_tier_won !== "number") c.highest_tier_won = 0;
    if (typeof c.hof_inducted !== "boolean") c.hof_inducted = false;
    if (!Array.isArray(c.pro_offers)) c.pro_offers = [];

    // Hydrate World Ecosystem (Global Orgs w/ Reserve Teams, Live Comp Brackets, StrikeFeed Social Media)
    if (global.WorldScene) {
      if (!Array.isArray(c.world_orgs) || !c.world_orgs.length) {
        c.world_orgs = global.WorldScene.buildWorldOrgs(new Set([p.handle.toLowerCase()]));
      }
      if (!Array.isArray(c.world_brackets) || !c.world_brackets.length) {
        c.world_brackets = global.WorldScene.generateWorldBrackets(c.world_orgs);
      }
      if (!Array.isArray(c.social_feed) || !c.social_feed.length) {
        c.social_feed = global.WorldScene.generateInitialSocialFeed(c);
      }
    }

    refreshProOffers(c);

    c.week = Math.floor((c.day - 1) / 7) + 1;
    c.day_of_week = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"][(c.day - 1) % 7];
    c.clock_str = formatClock(c.hour);
    c.local_status = c.hof_inducted ? "Hall of Fame Legend"
      : c.career_tier >= 4 ? "Tier-1 Pro Star"
      : c.career_tier >= 3 ? "Semi-Pro Contender"
      : c.career_tier >= 2 ? "Regional Prospect"
      : localRepLabel(c.hype, c.trophies.length);
    c.friends.forEach((f) => { f.overall = calcOvr(f.aim, f.sense, f.teamwork); ensureSkillsSafe(f); });
    c.recent_players.forEach((f) => { f.overall = calcOvr(f.aim, f.sense, f.teamwork); ensureSkillsSafe(f); });
    (c.local_teams || []).forEach((lt) => (lt.roster || []).forEach(ensureSkillsSafe));
    if (c.team) {
      if (!Array.isArray(c.team.reserve_roster)) c.team.reserve_roster = [];
      if (!c.team.squad_slot) c.team.squad_slot = "main";
      if (c.team.teammates) c.team.teammates.forEach((m) => { m.overall = calcOvr(m.aim, m.sense, m.teamwork); ensureSkillsSafe(m); });
      c.team.reserve_roster.forEach((m) => { m.overall = calcOvr(m.aim, m.sense, m.teamwork); ensureSkillsSafe(m); });
      (c.team.org_main_roster || []).forEach(ensureSkillsSafe);
    }
    const stackCount = c.friends.filter((f) => f.in_stack).length;
    const hasTeam = c.stage === "team" && Boolean(c.team);
    const wonLan = c.trophies.length >= 1;
    c.milestones = [
      { id: "first_match", label: "Play your first StrikeZone solo match", done: p.matches_played >= 1 },
      { id: "train_session", label: "Complete 3 Training Lab drills", done: c.training.total_sessions >= 3 },
      { id: "upgrade_gear", label: "Upgrade your PC Gear or Coaching setup", done: (c.gear.monitor + c.gear.mouse + c.gear.coach) >= 1 },
      { id: "team_path", label: hasTeam ? `Active on ${c.team.name}` : `Join a Local Team OR build a 5-Stack (${stackCount}/4)`, done: hasTeam },
      { id: "win_lan", label: "Win the Local LAN Open to unlock Regional Qualifiers", done: wonLan },
      { id: "team_house", label: "Move into a Team Bootcamp Loft or Pro Gaming Villa", done: c.housing === "team_loft" || c.housing === "pro_villa" },
      { id: "pro_tier", label: "Reach Tier-1 Pro Circuit & World Major", done: c.career_tier >= 4 },
      { id: "hof", label: "Get Inducted into the StrikeZone Hall of Fame", done: c.hof_inducted },
    ];
    return c;
  }

  function sleepToNextDay(c, collapsed = false) {
    const notes = [];
    const h = getHousingObj(c);
    c.day += 1;
    c.hour = collapsed ? 10 : 8;
    const sleepSta = Math.max(20, h.sleepSta - (collapsed ? 10 : 0));
    c.player.stamina = clamp(c.player.stamina + sleepSta, 0, 100);
    c.player.morale = clamp(c.player.morale + (collapsed ? -5 : 4) + (h.key === "shared_studio" ? 2 : 0), 10, 100);
    if (c.training && c.training.last_day < c.day - 1) {
      c.training.consecutive_drills = 0;
    }
    c.friends.forEach((f) => (f.stamina = clamp(f.stamina + 26, 0, 100)));
    if (c.team && c.team.teammates) {
      c.team.teammates.forEach((m) => (m.stamina = clamp(m.stamina + 26, 0, 100)));
    }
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

    // Weekly Bills, Rent, Team House Chem, Org Salary & World Pro Circuit Bracket Progression every Monday!
    if (c.day > 1 && (c.day - 1) % 7 === 0) {
      const fresh = genLiveEvents(3);
      c.live_events = c.live_events.map((ev, idx) => (ev.watched ? fresh[idx] : ev));

      if (global.WorldScene && global.WorldScene.advanceWorldBrackets) {
        const bNews = global.WorldScene.advanceWorldBrackets(c, 1);
        if (bNews.length) notes.push(bNews[0]);
      }

      const bill = getWeeklyBillInfo(c);
      if (bill.salary > 0) {
        c.cash += bill.salary;
        notes.push(`Org Salary: +$${bill.salary}`);
      }
      if (c.fans >= 40) {
        const subs = Math.min(450, Math.floor(c.fans * 0.55));
        c.cash += subs;
        notes.push(`Stream Subs: +$${subs}`);
      }
      if (c.stage === "team" && c.team && h.chemBonus > 0) {
        c.team.chemistry = clamp(c.team.chemistry + h.chemBonus, 0, 100);
        notes.push(`Team House: +${h.chemBonus}% Chem`);
      }
      if (bill.totalBill > 0) {
        if (c.cash >= bill.totalBill) {
          c.cash -= bill.totalBill;
          notes.push(`Weekly Bills (${h.name}): -$${bill.totalBill}`);
        } else {
          const shortfall = bill.totalBill - c.cash;
          c.cash = 0;
          c.debt = (c.debt || 0) + shortfall;
          c.player.morale = clamp(c.player.morale - 12, 10, 100);
          notes.push(`UNPAID BILLS! +$${shortfall} debt (Total: $${c.debt}). Work a shift!`);
        }
      } else if (bill.isOrgSponsored) {
        notes.push(`${h.name} covered by org ($0 bill)!`);
      }
      c.journal.push(`Day ${c.day} (WEEKLY): ${notes.join(" · ")}`);
    }

    if (collapsed) {
      notes.unshift(`Passed out past 02:00 — woke up groggy at 10:00 (+${sleepSta} STA).`);
    } else {
      notes.unshift(`Slept in ${h.name} → Day ${c.day} 08:00 (+${sleepSta} STA).`);
    }
    save(c);
    return { ok: true, message: notes.join(" · "), notes };
  }

  function spendHours(c, hrs) {
    c.hour = (typeof c.hour === "number" ? c.hour : 8) + hrs;
    if (c.hour >= 26) {
      // Collapsed past 02:00 AM!
      const res = sleepToNextDay(c, true);
      return ` [Late-night collapse! ${res.notes[0]}]`;
    }
    if (c.hour >= 23) {
      c.player.stamina = clamp(c.player.stamina - 4, 0, 100);
      return ` [${formatClock(c.hour)} — Late night! Sleep soon to recover.]`;
    }
    return "";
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
      career_tier: 1,
      day: 1,
      hour: 8,
      cash: 280,
      debt: 0,
      job: "konbini",
      housing: "parents_room",
      gear: { monitor: 0, mouse: 0, coach: 0 },
      pro_offers: [],
      fans: 8,
      hype: 2, // Unknown 18yo local player!
      events_watched: 0,
      training: {
        streak: 0,
        total_sessions: 0,
        last_day: 0,
        consecutive_drills: 0,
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
      journal: [`Day 1 08:00: Age 18. Unknown local player ${cleanHandle} (${cleanRole}) starts grinding StrikeZone from home.`],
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

  /* ---------- Real Training Lab Process (24h Clock + Gear/Housing + Interactive Drill Bonus) ---------- */
  function runTrainingDrill(c, drillKey, intensityKey = "focused", bonusMult = 1.0) {
    const p = c.player;
    const drill = TRAINING_DRILLS[drillKey];
    const inten = TRAINING_INTENSITIES[intensityKey] || TRAINING_INTENSITIES.focused;
    if (!drill) return { ok: false, message: "Unknown drill." };
    if (p.stamina < inten.sta) {
      return { ok: false, message: `Need ${inten.sta}% Stamina for ${inten.label}. Nap or Sleep first!` };
    }

    const tr = c.training;
    const prevMastery = tr.mastery[drill.stat] || 0;
    const stageIdx = Math.min(drill.stages.length - 1, Math.floor(prevMastery / 3));
    const stageName = drill.stages[stageIdx];

    tr.streak = tr.last_day === 0 || c.day - tr.last_day <= 2 ? tr.streak + 1 : 1;
    tr.last_day = c.day;
    tr.total_sessions += 1;
    tr.consecutive_drills = (tr.consecutive_drills || 0) + 1;
    tr.mastery[drill.stat] = prevMastery + 1;

    const streakMult = tr.streak >= 7 ? 1.15 : tr.streak >= 3 ? 1.08 : 1.0;
    const fatiguePenalty = p.stamina < 45 ? 0.70 : 1.0;
    const overtrained = tr.consecutive_drills >= 4;
    const burnoutMult = overtrained ? 0.62 : 1.0;
    const gearB = getGearBonuses(c);
    const gearXpMult = 1 + (drill.stat === "aim" ? gearB.aimXpBonus : drill.stat === "sense" ? gearB.senseXpBonus : gearB.teamXpBonus);
    const houseXpMult = getHousingObj(c).xpBonus || 1.0;

    // Match-gated practice plateau: play real matches, upgrade gear, or move into a Team House to raise cap!
    const practiceCap = getPracticeCap(c);
    const hitPlateau = p[drill.stat] >= practiceCap;
    const plateauMult = hitPlateau ? 0.35 : 1.0;

    const scorePct = clamp(Math.round(58 + (p[drill.stat] - 40) * 0.42 + randInt(-7, 10) + (bonusMult > 1 ? 10 : 0)), 45, 99);
    const baseXp = 15 + Math.floor(scorePct / 9);
    const xpEarned = Math.max(5, Math.round(baseXp * inten.xpMult * streakMult * fatiguePenalty * burnoutMult * plateauMult * gearXpMult * houseXpMult * clamp(bonusMult, 0.85, 1.4)));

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

    let unlockedPerk = null;
    if (tr.mastery[drill.stat] >= 6 && !tr.perks.includes(drill.perkName)) {
      tr.perks.push(drill.perkName);
      unlockedPerk = drill.perkName;
    }

    if (drillKey === "retake_comms") {
      getActiveTeammates(c).forEach((m) => {
        m.bond = clamp((m.bond || 40) + 2, 0, 100);
      });
    }

    const statLabel = drill.stat.toUpperCase();
    const xpNeedNext = xpNeededForStat(p[drill.stat]);
    const note = hitPlateau
      ? `Practice plateau (${practiceCap} cap) — play matches, upgrade gear, or move to a Team House!`
      : overtrained
        ? `Overtraining fatigue (0.62x XP) — play a match, Nap, or Sleep to reset!`
        : bonusMult > 1.05
          ? `Interactive drill bonus (+${Math.round((bonusMult - 1) * 100)}% XP)!`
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

    const clockNote = spendHours(c, inten.hours || 2);
    const lvlTxt = leveledUp > 0 ? ` LEVEL UP! ${statLabel} → ${p[drill.stat]}!` : ` (${p.xp[drill.stat]}/${xpNeedNext} XP)`;
    const perkTxt = unlockedPerk ? ` UNLOCKED PERK: ${unlockedPerk}!` : "";
    const warnTxt = note ? ` [${note}]` : "";
    const msg = `${stageName} (${inten.hours}h · ${scorePct}%): +${xpEarned} ${statLabel} XP.${lvlTxt}${perkTxt}${warnTxt}${clockNote}`;
    c.journal.push(`Day ${c.day} ${formatClock(c.hour)}: Training [${inten.label}] — ${msg}`);
    save(c);
    return { ok: true, message: msg, report };
  }

  /* ---------- Jobs, Housing / Team Houses, Gear Shop & 24h Daily Activities ---------- */

  function setJob(c, jobKey) {
    const job = JOBS[jobKey];
    if (!job) return { ok: false, message: "Unknown job." };
    if (c.hype < (job.minHype || 0) && c.player.matches_played < 3) {
      return { ok: false, message: `${job.name} requires ${job.minHype}+ Hype or 3+ matches played.` };
    }
    c.job = jobKey;
    save(c);
    return { ok: true, message: `Switched side job to ${job.name} (${job.hours}h shift, $${job.pay}+).` };
  }

  function workJobShift(c, jobKey = null) {
    const p = c.player;
    const job = JOBS[jobKey || c.job || "konbini"] || JOBS.konbini;
    if (p.stamina < job.sta) {
      return { ok: false, message: `Need ${job.sta}% Stamina for a ${job.name} shift. Nap or Sleep first!` };
    }
    let earned = job.pay + randInt(-4, 8);
    let extra = "";
    if (job.fanScale) {
      earned += Math.min(180, Math.round(c.fans * job.fanScale));
      const fGain = randInt(4, 10);
      c.fans += fGain;
      extra += `, +${fGain} fans`;
    }
    if (job.senseXp) {
      p.xp.sense = (p.xp.sense || 0) + job.senseXp;
      const need = xpNeededForStat(p.sense);
      if (p.xp.sense >= need && p.sense < p.potential) { p.xp.sense -= need; p.sense += 1; extra += `, +1 SENSE!`; }
      else extra += `, +${job.senseXp} SENSE XP`;
    }
    c.cash += earned;
    // Automatically pay down overdue debt if any!
    if (c.debt > 0 && c.cash > 0) {
      const paid = Math.min(c.debt, c.cash);
      c.debt -= paid;
      c.cash -= paid;
      extra += ` (-$${paid} toward overdue bills)`;
    }
    p.stamina = clamp(p.stamina - job.sta, 0, 100);
    p.morale = clamp(p.morale + (job.morale || 0), 10, 100);
    const clockNote = spendHours(c, job.hours);
    const msg = `${job.name} (${job.hours}h): +$${earned}${extra}.${clockNote}`;
    c.journal.push(`Day ${c.day} ${formatClock(c.hour)}: ${msg}`);
    save(c);
    return { ok: true, message: msg };
  }

  function rentHousing(c, houseKey) {
    const h = HOUSING[houseKey];
    if (!h) return { ok: false, message: "Unknown housing." };
    if (c.housing === houseKey) return { ok: false, message: `Already living in ${h.name}.` };
    if (h.needsTeam && (c.stage !== "team" || !c.team)) {
      return { ok: false, message: `${h.name} requires being on a team! Join or start a team first.` };
    }
    if ((c.career_tier || 1) < h.minTier) {
      return { ok: false, message: `${h.name} unlocks at Career Tier ${h.minTier} (win the Local LAN Open or prove yourself in competitive play).` };
    }
    const teamTier = c.team ? (c.team.tier || 1) : 1;
    const isOrgFree = c.stage === "team" && c.team && c.team.ownership === "joined" && teamTier >= h.orgCoveredTier;
    const deposit = isOrgFree ? 0 : Math.round(h.weeklyRent * 0.5);
    if (deposit > 0 && c.cash < deposit) {
      return { ok: false, message: `Need $${deposit} move-in deposit for ${h.name}.` };
    }
    c.cash -= deposit;
    c.housing = houseKey;
    c.player.morale = clamp(c.player.morale + 10, 10, 100);
    const msg = isOrgFree
      ? `Moved into ${h.name} — fully sponsored by ${c.team.name} ($0/wk)!`
      : `Moved into ${h.name} (-$${deposit} deposit · $${h.weeklyRent + h.utilities}/wk bills).`;
    c.journal.push(`Day ${c.day}: ${msg}`);
    save(c);
    return { ok: true, message: msg };
  }

  function buyGearUpgrade(c, slot, tierIdx) {
    const list = GEAR_SHOP[slot];
    if (!list || !list[tierIdx]) return { ok: false, message: "Unknown gear upgrade." };
    const cur = (c.gear && c.gear[slot]) || 0;
    if (tierIdx <= cur) return { ok: false, message: "Already own this tier or better." };
    const item = list[tierIdx];
    if (c.cash < item.cost) return { ok: false, message: `Need $${item.cost} for ${item.name}. Work shifts or win tournaments!` };
    c.cash -= item.cost;
    if (!c.gear) c.gear = { monitor: 0, mouse: 0, coach: 0 };
    c.gear[slot] = tierIdx;
    c.player.morale = clamp(c.player.morale + 6, 10, 100);
    const msg = `Upgraded ${slot.toUpperCase()} → ${item.name} (-$${item.cost})!`;
    c.journal.push(`Day ${c.day}: ${msg}`);
    save(c);
    return { ok: true, message: msg };
  }

  function payDebt(c) {
    if (!c.debt || c.debt <= 0) return { ok: false, message: "No overdue bills!" };
    if (c.cash <= 0) return { ok: false, message: "Earn cash from a job shift first!" };
    const paid = Math.min(c.debt, c.cash);
    c.cash -= paid;
    c.debt -= paid;
    c.player.morale = clamp(c.player.morale + 6, 10, 100);
    save(c);
    return { ok: true, message: c.debt === 0 ? `Paid off $${paid} in overdue bills — debt cleared!` : `Paid $${paid} toward bills ($${c.debt} remaining).` };
  }

  function acceptOrgOffer(c, offerId) {
    const idx = (c.pro_offers || []).findIndex((o) => o.id === offerId);
    if (idx < 0) return { ok: false, message: "Contract offer expired." };
    const offer = c.pro_offers[idx];
    const fourMates = offer.roster.filter((m) => m.role !== c.player.role).slice(0, 4);
    while (fourMates.length < 4 && offer.roster[fourMates.length]) fourMates.push(offer.roster[fourMates.length]);
    const used = new Set([c.player.handle.toLowerCase(), ...fourMates.map((m) => m.handle.toLowerCase())]);
    const tierCfg = CAREER_TIERS[offer.tier] || CAREER_TIERS[2];
    const rivalNames = offer.tier >= 4
      ? PRO_TEAMS.filter((pt) => pt.tag !== offer.tag).slice(0, 6)
      : [
          { name: "Kanto Pulse", tag: "KTP" }, { name: "Osaka Vanguard", tag: "OSV" },
          { name: "Yokohama Five", tag: "YKH" }, { name: "Sendai Storm", tag: "SDS" },
          { name: "Sapporo Frost", tag: "SPF" }, { name: "Kyoto Crest", tag: "KYC" },
        ];
    const rivals = rivalNames.map((rn) => {
      const ovr = clamp((rn.ovr || tierCfg.oppBaseOvr) + randInt(-3, 3), 55, 87);
      const roster = genNamedRoster(ovr, 5, used);
      return { id: uid(), name: rn.name, tag: rn.tag, ovr, roster, tactic_key: pick(Object.keys(TACTICS)), wins: 0, losses: 0, round_diff: 0, points: 0 };
    });

    const isReserve = offer.squad_slot === "reserve";
    c.stage = "team";
    c.team = {
      id: offer.id,
      name: offer.name,
      tag: offer.tag,
      parent_name: offer.parent_name || offer.name,
      parent_tag: offer.parent_tag || offer.tag,
      squad_slot: isReserve ? "reserve" : "main",
      reserve_wins: 0,
      ownership: "joined",
      igl_handle: offer.igl_handle,
      tactic_key: "macro",
      chemistry: 68,
      tier: offer.tier,
      salary: offer.salary,
      highest_tier_won: offer.tier - 1,
      wins: 0,
      losses: 0,
      league_wins: 0,
      league_losses: 0,
      round_diff: 0,
      points: 0,
      matchday: 0,
      teammates: fourMates.map((m) => ({ ...m, in_stack: true })),
      reserve_roster: (offer.reserve_roster || []).map((r) => ({ ...r, in_stack: false })),
      org_main_roster: (offer.main_roster || []).map((r) => ({ ...r, in_stack: true })),
      rivals,
      active_cup: null,
    };
    c.pro_offers.splice(idx, 1);
    if (offer.house && HOUSING[offer.house]) {
      c.housing = offer.house;
    }
    c.hype += 16;
    c.fans += 65;
    const hName = HOUSING[c.housing]?.name || "Team House";
    const slotTxt = isReserve ? "RESERVE/ACADEMY ROSTER" : "MAIN ROSTER";
    const msg = `SIGNED WITH ${offer.name} [${offer.tag}] (${slotTxt}, Tier ${offer.tier})! $${offer.salary}/wk + FREE ${hName}!`;
    c.journal.push(`Day ${c.day}: ${msg}`);
    if (global.WorldScene && global.WorldScene.pushSocialPost) {
      global.WorldScene.pushSocialPost(c, {
        author: offer.parent_name || offer.name,
        handle: `@${(offer.parent_tag || offer.tag)}Esports`,
        tag: offer.tag,
        verified: true,
        category: "ROSTER / CALL-UP",
        text: `OFFICIAL: Welcome @${c.player.handle} to ${offer.name} (${isReserve ? "Academy Reserve Squad" : "Main Roster"})! Time to cook at the ${hName}. #StrikeZone`,
        likes: randInt(480, 3200),
      });
    }
    save(c);
    return { ok: true, message: msg };
  }

  /* ---------- Reserve / Academy Call-Up & Captain Reserve Squad Management ---------- */
  function promoteFromReserve(c) {
    if (c.stage !== "team" || !c.team || c.team.squad_slot !== "reserve") {
      return { ok: false, message: "Not currently on an Academy/Reserve roster." };
    }
    const t = c.team;
    if ((t.reserve_wins || 0) < 3) {
      return { ok: false, message: `Win ${3 - (t.reserve_wins || 0)} more match(es) with ${t.name} to earn your Main Roster Call-Up!` };
    }
    const oldSquad = t.teammates || [];
    const mainStars = (t.org_main_roster && t.org_main_roster.length >= 4)
      ? t.org_main_roster.filter((m) => m.role !== c.player.role).slice(0, 4)
      : genNamedRoster(Math.min(86, c.player.overall + 8), 4, new Set([c.player.handle.toLowerCase()]));
    while (mainStars.length < 4 && t.org_main_roster && t.org_main_roster[mainStars.length]) {
      mainStars.push(t.org_main_roster[mainStars.length]);
    }
    t.name = t.parent_name || t.name.replace(/\s*(Academy|Young|Reserve)$/i, " Prime");
    t.tag = t.parent_tag || t.tag.replace(/\.[ARJY]$/i, "");
    t.squad_slot = "main";
    t.tier = Math.min(4, (t.tier || 2) + 1);
    c.career_tier = Math.max(c.career_tier || 1, t.tier);
    t.salary = Math.round((t.salary || 200) * 2.15);
    t.reserve_roster = oldSquad.map((m) => ({ ...m, in_stack: false }));
    t.teammates = mainStars.map((m) => ({ ...m, in_stack: true }));
    t.org_main_roster = [];
    if (t.tier >= 3 && HOUSING.pro_villa) c.housing = "pro_villa";
    c.fans += 110;
    c.hype += 20;
    const msg = `CALLED UP TO MAIN ROSTER! Promoted to ${t.name} [${t.tag}] (Tier ${t.tier}) — salary raised to $${t.salary}/wk!`;
    c.journal.push(`Day ${c.day}: ${msg}`);
    if (global.WorldScene && global.WorldScene.pushSocialPost) {
      global.WorldScene.pushSocialPost(c, {
        author: t.name,
        handle: `@${t.tag}Esports`,
        tag: t.tag,
        verified: true,
        category: "ROSTER / CALL-UP",
        text: `CALL-UP ALERT: After dominating on our Academy squad, @${c.player.handle} has officially been promoted to the ${t.name} MAIN ROSTER!`,
        likes: randInt(1600, 6400),
      });
    }
    save(c);
    return { ok: true, message: msg };
  }

  function recruitReservePlayer(c, playerId) {
    if (c.stage !== "team" || !c.team || c.team.ownership !== "founded") {
      return { ok: false, message: "Only Team Captains of founded teams can sign Reserve players." };
    }
    if (!Array.isArray(c.team.reserve_roster)) c.team.reserve_roster = [];
    if (c.team.reserve_roster.length >= 5) return { ok: false, message: "Reserve Squad is full (max 5 reserves)." };
    const idx = c.recent_players.findIndex((p) => p.id === playerId);
    if (idx < 0) return { ok: false, message: "Prospect not found in LFG pool." };
    const [prospect] = c.recent_players.splice(idx, 1);
    prospect.in_stack = false;
    prospect.squad_type = "reserve";
    ensureSkillsSafe(prospect);
    c.team.reserve_roster.push(prospect);
    if (global.WorldScene && global.WorldScene.pushSocialPost) {
      global.WorldScene.pushSocialPost(c, {
        author: c.team.name,
        handle: `@${c.team.tag}Esports`,
        tag: c.team.tag,
        verified: true,
        category: "ACADEMY",
        text: `We've signed ${prospect.handle} (${prospect.role}, OVR ${prospect.overall}) to our ${c.team.name} Reserve Squad!`,
        likes: randInt(45, 320),
      });
    }
    save(c);
    return { ok: true, message: `Signed ${prospect.handle} (${prospect.role}) to ${c.team.name} Reserve Squad!` };
  }

  function swapReserveStarter(c, reserveId) {
    if (c.stage !== "team" || !c.team || c.team.ownership !== "founded") {
      return { ok: false, message: "Only Team Captains can promote from Reserve." };
    }
    const resList = c.team.reserve_roster || [];
    const rIdx = resList.findIndex((r) => r.id === reserveId);
    if (rIdx < 0) return { ok: false, message: "Reserve player not found." };
    const starters = c.friends.filter((f) => f.in_stack);
    if (!starters.length) return { ok: false, message: "No active starter to swap with." };
    const [promoted] = resList.splice(rIdx, 1);
    // Swap with matching role or lowest OVR starter
    const demoted = starters.find((s) => s.role === promoted.role) || [...starters].sort((a, b) => a.overall - b.overall)[0];
    demoted.in_stack = false;
    c.friends = c.friends.filter((f) => f.id !== demoted.id);
    promoted.in_stack = true;
    promoted.squad_type = "main";
    c.friends.push(promoted);
    demoted.squad_type = "reserve";
    resList.push(demoted);
    save(c);
    return { ok: true, message: `Called up ${promoted.handle} to Main Roster — moved ${demoted.handle} to Reserve Squad.` };
  }

  function removeReservePlayer(c, reserveId) {
    if (!c.team || !Array.isArray(c.team.reserve_roster)) return { ok: false, message: "No reserve roster." };
    const target = c.team.reserve_roster.find((r) => r.id === reserveId);
    if (!target) return { ok: false, message: "Reserve player not found." };
    c.team.reserve_roster = c.team.reserve_roster.filter((r) => r.id !== reserveId);
    save(c);
    return { ok: true, message: `Released ${target.handle} from Reserve Squad.` };
  }

  /* ---------- Specialist Skill Training (Weapons, Map Proficiency, Tactical IQ) ---------- */
  function trainSpecificSkill(c, category, key) {
    const p = c.player;
    ensureSkillsSafe(p);
    if (!p.skills || !p.skills[category] || typeof p.skills[category][key] !== "number") {
      return { ok: false, message: "Unknown specialist skill." };
    }
    if (p.stamina < 10) return { ok: false, message: "Need 10% Stamina for a 1h Specialist Drill. Nap or Sleep first!" };
    const cap = clamp(getPracticeCap(c) + 8, 60, 99);
    const cur = p.skills[category][key];
    const gain = cur >= cap ? 1 : randInt(2, 3);
    p.skills[category][key] = clamp(cur + gain, 35, 99);
    p.stamina = clamp(p.stamina - 10, 0, 100);
    // Also grant small core XP matching the category
    const coreStat = category === "weapons" ? "aim" : category === "maps" ? "sense" : key === "utility" ? "teamwork" : "sense";
    p.xp[coreStat] = (p.xp[coreStat] || 0) + 12;
    const need = xpNeededForStat(p[coreStat]);
    let lvlTxt = "";
    if (p.xp[coreStat] >= need && p[coreStat] < p.potential) {
      p.xp[coreStat] -= need;
      p[coreStat] += 1;
      lvlTxt = ` +1 ${coreStat.toUpperCase()}!`;
    }
    const clockNote = spendHours(c, 1);
    const prettyKey = key.toUpperCase();
    const msg = `Specialist Drill (1h): ${prettyKey} +${gain} → ${p.skills[category][key]} (+12 ${coreStat.toUpperCase()} XP).${lvlTxt}${clockNote}`;
    c.journal.push(`Day ${c.day} ${formatClock(c.hour)}: ${msg}`);
    save(c);
    return { ok: true, message: msg };
  }

  /* ---------- Social Media ("STRIKEFEED"), Global Brackets & Hall of Fame Actions ---------- */
  function toggleLikePost(c, postId) {
    const post = (c.social_feed || []).find((x) => x.id === postId);
    if (!post) return { ok: false, message: "Post not found." };
    post.liked = !post.liked;
    post.likes = Math.max(0, (post.likes || 0) + (post.liked ? 1 : -1));
    save(c);
    return { ok: true, message: "" };
  }

  function replyToPost(c, postId, replyText) {
    const post = (c.social_feed || []).find((x) => x.id === postId);
    if (!post) return { ok: false, message: "Post not found." };
    const clean = String(replyText || "GGs!").trim().slice(0, 140);
    if (!clean) return { ok: false, message: "Write a reply first." };
    if (!Array.isArray(post.replies)) post.replies = [];
    post.replies.push({ handle: `@${c.player.handle}`, text: clean });
    c.fans += 1;
    save(c);
    return { ok: true, message: `Replied to ${post.handle} (+1 fan).` };
  }

  function createPlayerPost(c, text) {
    const clean = String(text || "").trim().slice(0, 220);
    if (!clean) return { ok: false, message: "Write a post or highlight caption first!" };
    if (c.player.stamina < 4) return { ok: false, message: "Too exhausted to post — sleep first!" };
    c.player.stamina = clamp(c.player.stamina - 4, 0, 100);
    const fanGain = randInt(4, 10) + Math.floor((c.hype || 0) / 10);
    c.fans += fanGain;
    c.hype += 1;
    const clockNote = spendHours(c, 1);
    if (global.WorldScene && global.WorldScene.pushSocialPost) {
      global.WorldScene.pushSocialPost(c, {
        author: c.player.handle,
        handle: `@${c.player.handle}`,
        tag: c.team ? c.team.tag : "FA",
        verified: (c.career_tier || 1) >= 2,
        is_player: true,
        category: "PLAYER POST",
        text: clean,
        likes: randInt(12, Math.max(25, Math.round(c.fans * 1.4))),
      });
    }
    save(c);
    return { ok: true, message: `Posted to StrikeFeed (1h): +${fanGain} fans!${clockNote}` };
  }

  function advanceCircuitBrackets(c) {
    if (!global.WorldScene || !global.WorldScene.advanceWorldBrackets) {
      return { ok: false, message: "World circuit unavailable." };
    }
    const news = global.WorldScene.advanceWorldBrackets(c, 1);
    save(c);
    return { ok: true, message: news.length ? news.join(" · ") : "New circuit season brackets launched!" };
  }

  function inductIntoHof(c) {
    if (c.hof_inducted) return { ok: false, message: "Already inducted into the StrikeZone Hall of Fame!" };
    if (!global.WorldScene) return { ok: false, message: "Hall of Fame unavailable." };
    const prog = global.WorldScene.getPlayerHofProgress(c);
    if (!prog.eligible) return { ok: false, message: "Complete all 4 Hall of Fame milestones first!" };
    c.hof_inducted = true;
    c.fans += 500;
    c.hype += 40;
    c.trophies.push("StrikeZone Hall of Fame Inductee");
    const msg = `HALL OF FAME LEGEND! ${c.player.handle} has been officially inducted into the StrikeZone Hall of Fame!`;
    c.journal.push(`Day ${c.day}: ${msg}`);
    global.WorldScene.pushSocialPost(c, {
      author: "StrikeZone Pro Circuit",
      handle: "@StrikeZoneGG",
      tag: "HOF",
      verified: true,
      category: "HOF / STATS",
      text: `HISTORIC MOMENT: @${c.player.handle} (${c.player.overall} OVR, ${c.trophies.length} trophies) has officially been inducted into the STRIKEZONE HALL OF FAME!!`,
      likes: randInt(18000, 42000),
    });
    save(c);
    return { ok: true, message: msg };
  }

  function runDailyActivity(c, kind) {
    const p = c.player;
    let msg = "";
    if (kind === "sleep") {
      return sleepToNextDay(c, false);
    } else if (kind === "rest") {
      p.stamina = clamp(p.stamina + 24, 0, 100);
      p.morale = clamp(p.morale + 10, 0, 100);
      if (c.training) c.training.consecutive_drills = 0;
      c.friends.forEach((f) => { f.stamina = clamp(f.stamina + 16, 0, 100); });
      if (c.team && c.team.teammates) c.team.teammates.forEach((m) => { m.stamina = clamp(m.stamina + 16, 0, 100); });
      const clockNote = spendHours(c, 2);
      msg = `Power Nap & Reset (2h): +24 Stamina, +10 Morale (training fatigue cleared).${clockNote}`;
    } else if (kind === "side_hustle") {
      return workJobShift(c);
    } else if (kind === "team_scrim") {
      if (c.stage !== "team" || !c.team) return { ok: false, message: "Join or start a team first to scrim!" };
      if (p.stamina < 16) return { ok: false, message: "Squad is fatigued! Nap or Sleep first." };
      const h = getHousingObj(c);
      const houseMult = h.key === "pro_villa" ? 1.25 : h.key === "team_loft" ? 1.15 : 1.0;
      p.stamina = clamp(p.stamina - 16, 0, 100);
      if (c.training) c.training.consecutive_drills = 0;
      const tXp = Math.round(34 * houseMult);
      const sXp = Math.round(24 * houseMult);
      p.xp.teamwork = (p.xp.teamwork || 0) + tXp;
      p.xp.sense = (p.xp.sense || 0) + sXp;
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
      const clockNote = spendHours(c, 2);
      msg = `5v5 Team Scrim (2h): +${tXp} TEAM XP, +${sXp} SENSE XP, +5% Team Chemistry.${clockNote}`;
    } else {
      return { ok: false, message: "Unknown activity." };
    }
    c.journal.push(`Day ${c.day} ${formatClock(c.hour)}: ${msg}`);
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
        ensureSkillsSafe(e);
        return {
          id: `opp_${idx}_${e.id || uid()}`,
          handle: cleanName,
          role: e.role,
          aim: e.aim,
          sense: e.sense,
          teamwork: e.teamwork,
          overall: e.overall,
          skills: e.skills || null,
        };
      });
    } else {
      enemyRoster = genNamedRoster(oppOvr, 5, usedNames).map((e, idx) => {
        ensureSkillsSafe(e);
        return {
          id: `opp_${idx}_${e.id}`,
          handle: e.handle,
          role: e.role,
          aim: e.aim,
          sense: e.sense,
          teamwork: e.teamwork,
          overall: e.overall,
          skills: e.skills || null,
        };
      });
    }

    const friendlyRoster = friendlySource.slice(0, 5).map((m, idx) => {
      ensureSkillsSafe(m);
      return {
        id: idx === 0 ? "me" : m.id,
        handle: m.handle,
        role: m.role,
        aim: m.aim,
        sense: m.sense,
        teamwork: m.teamwork,
        overall: m.overall,
        skills: m.skills || null,
        isMe: idx === 0,
        isPug: Boolean(m.isPug),
      };
    });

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
    if (ctx.kind === "team_league" || ctx.kind === "cup_match" || ctx.kind === "tryout") {
      p.comp_matches = (p.comp_matches || 0) + 1;
    }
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

    // TIER 1-4 TOURNAMENT CUP ACCOUNTING (Supports BO3 Grand Finals!)
    if (ctx.kind === "cup_match" && c.team && c.team.active_cup) {
      const t = c.team;
      const cup = t.active_cup;
      const cur = cup.rounds[cup.round_index];
      if (cur.bo3) {
        cur.my_maps = (cur.my_maps || 0) + (won ? 1 : 0);
        cur.opp_maps = (cur.opp_maps || 0) + (won ? 0 : 1);
        cur.map_results = cur.map_results || [];
        cur.map_results.push({ won, my_score: res.myScore, opp_score: res.oppScore, map_name: ctx.map.name });
        if (cur.my_maps >= 2 || cur.opp_maps >= 2) {
          const seriesWon = cur.my_maps >= 2;
          cur.result = { won: seriesWon, my_score: cur.my_maps, opp_score: cur.opp_maps, map_name: `BO3 (${cur.my_maps}-${cur.opp_maps})` };
          if (seriesWon) {
            t.wins += 1;
            cup.round_index += 1;
          } else {
            t.losses += 1;
            cup.eliminated = true;
            cup.outcome_message = `Lost BO3 ${cur.round_name} (${cur.my_maps}-${cur.opp_maps}).`;
            extraNote = " " + cup.outcome_message;
          }
        } else {
          extraNote = ` BO3 Series Update: ${cur.round_name} is now ${cur.my_maps}-${cur.opp_maps}! Play the next map!`;
        }
      } else {
        cur.result = { won, my_score: res.myScore, opp_score: res.oppScore, map_name: ctx.map.name };
        if (won) {
          t.wins += 1;
          cup.round_index += 1;
        } else {
          t.losses += 1;
          cup.eliminated = true;
          cup.outcome_message = `Eliminated in ${cur.round_name} (${res.myScore}-${res.oppScore}).`;
          extraNote = " " + cup.outcome_message;
        }
      }

      if (!cup.eliminated && cup.round_index >= cup.rounds.length) {
        cup.champion = true;
        c.cash += cup.prize_pool;
        c.hype += 20 + (cup.tier || 1) * 8;
        c.fans += 55 + (cup.tier || 1) * 40;
        t.highest_tier_won = Math.max(t.highest_tier_won || 0, cup.tier || 1);
        c.highest_tier_won = Math.max(c.highest_tier_won || 0, cup.tier || 1);
        if ((cup.tier || 1) < 4) {
          c.career_tier = Math.max(c.career_tier || 1, (cup.tier || 1) + 1);
          if (t.ownership === "founded") t.tier = Math.max(t.tier || 1, c.career_tier);
        }
        c.trophies.push(`${cup.name} (${t.tag})`);
        cup.outcome_message = `CHAMPIONS! Won ${cup.name} (+$${cup.prize_pool.toLocaleString()})! Higher-tier orgs & sponsors are calling!`;
        extraNote = " " + cup.outcome_message;
        if (global.WorldScene && global.WorldScene.pushSocialPost) {
          global.WorldScene.pushSocialPost(c, {
            author: t.name,
            handle: `@${t.tag}Esports`,
            tag: t.tag,
            verified: true,
            category: "CHAMPION",
            text: `WE WON ${cup.name.toUpperCase()}!! Huge performance from @${p.handle} (${res.myKills}/${res.myDeaths}, ${res.myRating} RTG) to bring the trophy home!`,
            likes: randInt(320, 4200),
          });
        }
      }
    }

    // Track Reserve/Academy wins toward Main Roster Call-Up!
    if (won && c.stage === "team" && c.team && c.team.squad_slot === "reserve" && (ctx.kind === "team_league" || ctx.kind === "cup_match")) {
      c.team.reserve_wins = (c.team.reserve_wins || 0) + 1;
      if (c.team.reserve_wins === 3) {
        extraNote += ` MAIN ROSTER CALL-UP READY! Head to Teams & House to get promoted to ${c.team.parent_name}!`;
      }
    }

    // Organic Full-Skillset Growth from real matches (Map Proficiency + Primary Weapon + Tactical IQ)
    ensureSkillsSafe(p);
    if (p.skills) {
      const mKey = ctx.map?.layout;
      if (mKey && typeof p.skills.maps[mKey] === "number") {
        p.skills.maps[mKey] = clamp(p.skills.maps[mKey] + (won ? 2 : 1), 35, 99);
      }
      const primaryWep = p.role === "AWPer" ? "awp" : "rifles";
      if (res.myKills >= 16) {
        p.skills.weapons[primaryWep] = clamp((p.skills.weapons[primaryWep] || 50) + 1, 35, 99);
      }
      if (res.myRating >= 1.25) {
        p.skills.tactics.clutch = clamp((p.skills.tactics.clutch || 50) + 1, 35, 99);
        p.skills.tactics.iq = clamp((p.skills.tactics.iq || 50) + 1, 35, 99);
      }
    }

    // Auto-post standout team/cup match performances to StrikeFeed Social Media!
    if (global.WorldScene && global.WorldScene.pushSocialPost && (ctx.kind === "team_league" || ctx.kind === "cup_match") && res.myRating >= 1.22) {
      global.WorldScene.pushSocialPost(c, {
        author: ctx.myTeamName,
        handle: `@${ctx.myTeamTag}Esports`,
        tag: ctx.myTeamTag,
        verified: (c.career_tier || 1) >= 2,
        category: "HIGHLIGHT CLIP",
        text: `${won ? "W" : "Tough loss"} vs ${ctx.oppTeamName} (${res.myScore}-${res.oppScore}) on ${ctx.map.name}. @${p.handle} dropped ${res.myKills}/${res.myDeaths}/${res.myAssists} (${res.myRating} RTG, ${res.myAdr} ADR)!`,
        likes: randInt(40, Math.max(95, c.fans * 4)),
      });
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

    const clockNote = spendHours(c, 2);
    c.journal.push(
      `Day ${c.day} ${formatClock(c.hour)}: ${ctx.modeLabel} on ${ctx.map.name} — ${won ? "W" : "L"} ${res.myScore}-${res.oppScore} (${res.myKills}/${res.myDeaths}/${res.myAssists}, ${res.myRating} RTG).${rankPromo}${extraNote}${clockNote}`
    );
    save(c);
    return {
      ok: true,
      message: `${won ? "VICTORY" : "DEFEAT"} ${res.myScore}-${res.oppScore} on ${ctx.map.name} · ${res.myKills}/${res.myDeaths}/${res.myAssists} (${res.myRating} RTG).${rankPromo}${extraNote}${clockNote}`,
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
      tier: c.career_tier || 1,
      salary: 0,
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
    c.journal.push(`Day ${c.day}: Founded team ${name} [${tag}] with your 5-stack!`);
    save(c);
    return { ok: true, message: `Founded ${name} [${tag}]! You can now rent a Team Bootcamp Loft too.` };
  }

  function leaveTeam(c) {
    if (c.stage !== "team" || !c.team) return { ok: false, message: "Not on a team." };
    const oldName = c.team.name;
    c.stage = "solo";
    c.team = null;
    if (c.housing === "team_loft" || c.housing === "pro_villa") {
      c.housing = "parents_room";
    }
    c.journal.push(`Day ${c.day}: Left ${oldName} to return to free agency.`);
    save(c);
    return { ok: true, message: `Left ${oldName}. You're a free agent again!` };
  }

  function startLocalCup(c, requestedTier = null) {
    if (c.stage !== "team" || !c.team) return { ok: false, message: "Join or start a team first." };
    const t = c.team;
    if (t.active_cup) return { ok: false, message: "Close your active tournament bracket first." };
    const maxTier = Math.max(c.career_tier || 1, t.tier || 1);
    const tier = clamp(requestedTier || maxTier, 1, maxTier);
    const cfg = CAREER_TIERS[tier] || CAREER_TIERS[1];
    if (c.cash < cfg.entry) return { ok: false, message: `Need $${cfg.entry} entry fee for ${cfg.cupName}.` };
    c.cash -= cfg.entry;

    const used = new Set([c.player.handle.toLowerCase()]);
    const rivals = [...t.rivals].sort(() => Math.random() - 0.5);
    const rounds = ["Quarterfinal", "Semifinal", "Grand Final"].map((rname, idx) => {
      const br = rivals[idx % rivals.length];
      const targetOvr = clamp(cfg.oppBaseOvr + idx * 3, 48, 88);
      const roster = tier > 1 ? genNamedRoster(targetOvr, 5, used) : br.roster;
      const oppName = tier >= 4 ? PRO_TEAMS[idx % PRO_TEAMS.length].name : br.name;
      const oppTag = tier >= 4 ? PRO_TEAMS[idx % PRO_TEAMS.length].tag : br.tag;
      return {
        round_name: rname,
        bo3: Boolean(cfg.bo3Final && idx === 2),
        my_maps: 0,
        opp_maps: 0,
        map_results: [],
        opponent: { name: oppName, tag: oppTag, ovr: targetOvr, roster, tactic_key: br.tactic_key },
        result: null,
      };
    });
    t.active_cup = {
      tier,
      name: cfg.cupName,
      prize_pool: cfg.prize,
      round_index: 0,
      rounds,
      eliminated: false,
      champion: false,
      outcome_message: "",
    };
    c.journal.push(`Day ${c.day}: Entered ${cfg.cupName} ($${cfg.prize.toLocaleString()} prize pool${cfg.bo3Final ? ", BO3 Final" : ""}).`);
    save(c);
    return { ok: true, message: `Registered for ${cfg.cupName}!` };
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
    const needS = xpNeededForStat(p.sense);
    if (p.xp.sense >= needS && p.sense < p.potential) {
      p.xp.sense -= needS;
      p.sense = clamp(p.sense + 1, 1, p.potential);
      lvlTxt = ` LEVEL UP! SENSE → ${p.sense}!`;
    }
    p.morale = clamp(p.morale + moraleGain, 0, 100);
    p.stamina = clamp(p.stamina + 6, 0, 100);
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
    const clockNote = spendHours(c, 2);
    c.journal.push(`Day ${c.day} ${formatClock(c.hour)}: ${attendLan ? "Attended LAN" : "Watched stream"} — ${ev.event_name} (${ta.tag} ${sa}-${sb} ${tb.tag}).${clockNote}`);
    save(c);
    return { ok: true, message: `Tuned into ${ev.event_name} (2h)!${clockNote}`, live_event: result };
  }

  global.CareerEngine = {
    META: {
      roles: FPS_ROLES,
      traits: PLAYER_TRAITS,
      drills: TRAINING_DRILLS,
      intensities: TRAINING_INTENSITIES,
      jobs: JOBS,
      housing: HOUSING,
      gear: GEAR_SHOP,
      tiers: CAREER_TIERS,
      tactics: TACTICS,
      maps: FPS_MAPS,
    },
    load,
    save,
    hasSave,
    createCareer,
    formatClock,
    getWeeklyBillInfo,
    getActiveTeammates,
    getStandings,
    xpNeededForStat,
    getPracticeCap,
    runTrainingDrill,
    runDailyActivity,
    sleepToNextDay,
    setJob,
    workJobShift,
    rentHousing,
    buyGearUpgrade,
    payDebt,
    acceptOrgOffer,
    promoteFromReserve,
    recruitReservePlayer,
    swapReserveStarter,
    removeReservePlayer,
    trainSpecificSkill,
    toggleLikePost,
    replyToPost,
    createPlayerPost,
    advanceCircuitBrackets,
    inductIntoHof,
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
