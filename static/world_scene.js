/* StrikeZone — World Ecosystem: Full Skillsets, Reserve/Academy Orgs, Social Media, Global Leaderboards, Live Comp Brackets & Hall of Fame */
(function (global) {
  const WEAPON_KEYS = [
    { key: "rifles",  label: "Rifles (AK/M4)" },
    { key: "awp",     label: "AWP / Sniper" },
    { key: "pistols", label: "Pistols & Deagle" },
    { key: "smg",     label: "SMG / Force" },
  ];

  const MAP_KEYS = [
    { key: "dust2",   label: "Dust II" },
    { key: "mirage",  label: "Mirage" },
    { key: "inferno", label: "Inferno" },
  ];

  const TACTIC_IQ_KEYS = [
    { key: "entry",   label: "Entry / Opening" },
    { key: "clutch",  label: "1vX Clutch" },
    { key: "utility", label: "Utility & Nades" },
    { key: "iq",      label: "Macro / Rotates IQ" },
  ];

  const ROLE_STYLES = {
    Entry:   ["Fast A Execute", "Aggressive Space-Taker", "First-Contact Trade"],
    AWPer:   ["Long-Angle Pick", "Aggressive Mid AWP", "Site Shutdown"],
    IGL:     ["Mid-Round Read", "Default Map Control", "Anti-Strat Caller"],
    Support: ["Flash-Assist Exec", "Site Anchor", "Retake Specialist"],
    Lurker:  ["Late-Round Flank", "1vX Post-Plant", "Silent Split"],
  };

  const HALL_OF_FAME = [
    {
      id: "hof_k0ji",
      handle: "k0ji",
      real_name: "Koji Takahashi",
      era: "2019–2024",
      teams: "Valkyrie Prime, Shibuya Riot",
      role: "AWPer",
      peak_ovr: 95,
      majors: 3,
      lan_trophies: 14,
      career_rating: 1.31,
      career_kd: 1.38,
      career_adr: 86.4,
      hs_pct: 41,
      signature_weapon: "AWP / Sniper",
      best_map: "Dust II",
      bio: "Known as 'The Shibuya Sniper'. Famous for locking down Long A and clutching back-to-back World Major finals on Dust II.",
      skills: {
        weapons: { rifles: 86, awp: 98, pistols: 91, smg: 79 },
        maps: { dust2: 97, mirage: 92, inferno: 87 },
        tactics: { entry: 89, clutch: 95, utility: 82, iq: 92 },
        styles: ["Long-Angle Pick", "Aggressive Mid AWP"],
      },
    },
    {
      id: "hof_frost",
      handle: "fRoSt",
      real_name: "Mikael Lindqvist",
      era: "2018–2023",
      teams: "Zero Meridian, Apex Zenith",
      role: "Entry",
      peak_ovr: 94,
      majors: 2,
      lan_trophies: 11,
      career_rating: 1.27,
      career_kd: 1.29,
      career_adr: 91.2,
      hs_pct: 64,
      signature_weapon: "Rifles (AK/M4)",
      best_map: "Mirage",
      bio: "Highest opening-duel win rate in StrikeZone history. Revolutionized counter-strafe AK one-taps through Mirage A Ramp.",
      skills: {
        weapons: { rifles: 98, awp: 72, pistols: 93, smg: 90 },
        maps: { dust2: 89, mirage: 97, inferno: 91 },
        tactics: { entry: 98, clutch: 88, utility: 80, iq: 86 },
        styles: ["Fast A Execute", "First-Contact Trade"],
      },
    },
    {
      id: "hof_maestro",
      handle: "Maestro",
      real_name: "Sora Watanabe",
      era: "2020–2025",
      teams: "Kurogane Five",
      role: "IGL",
      peak_ovr: 91,
      majors: 3,
      lan_trophies: 12,
      career_rating: 1.14,
      career_kd: 1.11,
      career_adr: 76.8,
      hs_pct: 52,
      signature_weapon: "Rifles (AK/M4)",
      best_map: "Inferno",
      bio: "Mastermind captain who turned Kurogane Five into a dynasty with textbook Banana control and late-round fake executes.",
      skills: {
        weapons: { rifles: 88, awp: 74, pistols: 87, smg: 85 },
        maps: { dust2: 88, mirage: 91, inferno: 98 },
        tactics: { entry: 80, clutch: 90, utility: 95, iq: 99 },
        styles: ["Mid-Round Read", "Anti-Strat Caller"],
      },
    },
    {
      id: "hof_clutch",
      handle: "Renji",
      real_name: "Renji Sato",
      era: "2019–2024",
      teams: "Neon Ronin, Valkyrie Prime",
      role: "Lurker",
      peak_ovr: 92,
      majors: 2,
      lan_trophies: 9,
      career_rating: 1.24,
      career_kd: 1.33,
      career_adr: 83.5,
      hs_pct: 58,
      signature_weapon: "Pistols & Deagle",
      best_map: "Inferno",
      bio: "Won an unbelievable 68% of 1v2 post-plant situations on LAN. Still holds the record for most eco Deagle clutches at a Major.",
      skills: {
        weapons: { rifles: 93, awp: 75, pistols: 96, smg: 84 },
        maps: { dust2: 86, mirage: 90, inferno: 96 },
        tactics: { entry: 82, clutch: 99, utility: 88, iq: 95 },
        styles: ["1vX Post-Plant", "Silent Split"],
      },
    },
    {
      id: "hof_anchor",
      handle: "HanaV",
      real_name: "Hana Vermeer",
      era: "2020–2025",
      teams: "Solaris Esports, Shibuya Riot",
      role: "Support",
      peak_ovr: 90,
      majors: 1,
      lan_trophies: 10,
      career_rating: 1.18,
      career_kd: 1.19,
      career_adr: 81.1,
      hs_pct: 55,
      signature_weapon: "SMG / Force",
      best_map: "Mirage",
      bio: "The ultimate B-site anchor and flash-assist queen. Invented half the pop-flash lineups still used by Tier-1 teams today.",
      skills: {
        weapons: { rifles: 89, awp: 68, pistols: 88, smg: 94 },
        maps: { dust2: 85, mirage: 96, inferno: 93 },
        tactics: { entry: 79, clutch: 91, utility: 98, iq: 94 },
        styles: ["Flash-Assist Exec", "Site Anchor"],
      },
    },
  ];

  const WORLD_ORGS_BLUEPRINT = [
    { name: "Valkyrie Prime", tag: "VLK", handle: "@ValkyriePrime", tier: 4, baseOvr: 85, hasReserve: true,  reserveName: "Valkyrie Academy", reserveTag: "VLK.A", followers: 482000, points: 980 },
    { name: "Shibuya Riot",   tag: "SBR", handle: "@ShibuyaRiotGG", tier: 4, baseOvr: 84, hasReserve: true,  reserveName: "Shibuya Young",    reserveTag: "SBR.Y", followers: 415000, points: 925 },
    { name: "Kurogane Five",  tag: "KGF", handle: "@KuroganeFive",  tier: 4, baseOvr: 83, hasReserve: true,  reserveName: "Kurogane Academy", reserveTag: "KGF.A", followers: 368000, points: 890 },
    { name: "Zero Meridian",  tag: "ZMR", handle: "@ZeroMeridian",  tier: 4, baseOvr: 82, hasReserve: true,  reserveName: "Zero Prospects",   reserveTag: "ZMR.R", followers: 312000, points: 845 },
    { name: "Apex Zenith",    tag: "APX", handle: "@ApexZenithCS",  tier: 4, baseOvr: 81, hasReserve: true,  reserveName: "Apex Academy",     reserveTag: "APX.A", followers: 289000, points: 805 },
    { name: "Neon Ronin",     tag: "NRN", handle: "@NeonRoninGG",   tier: 3, baseOvr: 77, hasReserve: true,  reserveName: "Ronin Rising",     reserveTag: "NRN.A", followers: 184000, points: 690 },
    { name: "Solaris Esports",tag: "SOL", handle: "@SolarisFPS",    tier: 3, baseOvr: 76, hasReserve: true,  reserveName: "Solaris Reserve",  reserveTag: "SOL.R", followers: 152000, points: 645 },
    { name: "Iron Lotus",     tag: "ILT", handle: "@IronLotusGG",   tier: 3, baseOvr: 74, hasReserve: true,  reserveName: "Iron Lotus Jr",    reserveTag: "ILT.A", followers: 121000, points: 590 },
    { name: "Osaka Vanguard", tag: "OSV", handle: "@OsakaVanguard", tier: 3, baseOvr: 72, hasReserve: true,  reserveName: "Osaka Reserve",    reserveTag: "OSV.R", followers: 94000,  points: 535 },
    { name: "Kanto Esports",  tag: "KNT", handle: "@KantoEsports",  tier: 2, baseOvr: 65, hasReserve: false, followers: 48000,  points: 410 },
    { name: "Harbor Five",    tag: "H5V", handle: "@HarborFiveGG",  tier: 2, baseOvr: 63, hasReserve: false, followers: 32000,  points: 365 },
    { name: "Yokohama Five",  tag: "YKH", handle: "@Yokohama5FPS",  tier: 2, baseOvr: 61, hasReserve: false, followers: 24500,  points: 320 },
  ];

  const EXTRA_HANDLES = [
    "S1ren", "Raiden", "Kova", "Taka", "Mira", "Haze", "Valk", "Kuro", "Zeph", "Kaito",
    "Mori", "Ryuu", "Nyx", "Jett", "Luka", "Sven", "Aki", "Toro", "Bram", "Faye",
    "Kenji", "Vex", "Ollie", "Sami", "Hoshi", "Dax", "Riku", "Enzo", "Miko", "Cade",
    "Sable", "Yuki", "Toby", "Kira", "Devon", "Theo", "Juno", "Zane", "Renz", "Sato",
    "Jace", "Tori", "Nox", "Bex", "Dante", "Kiyo", "Rei", "Axel", "Zara", "Kade",
    "Flin", "Nori", "Kazu", "Rook", "Viper", "Tempo", "Drift", "Cinder", "Shiro", "Paco",
    "Lex", "Beni", "Gale", "Spark", "Frost", "Bolt", "Echo", "Slick", "Byte", "Kenta",
    "Milo", "Sora", "Taro", "Niko", "Zed", "Mako", "Haru", "Koi", "Ren", "Ash",
    "Hana", "Mina", "Yori", "Jiro", "Klan", "Raze", "Kori", "Namo", "Vyn", "TaroX",
    "Lio", "Kess", "Ryo", "Shun", "Otis", "Mav", "Kip", "Nelo", "Dero", "Sion",
    "Vero", "Kuro2", "Aro", "Zin", "Taz", "Mek", "Koi2", "Vash", "Ryn", "Sol",
  ];

  const ROLES = ["Entry", "AWPer", "IGL", "Support", "Lurker"];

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

  // Deterministic pseudo-random offset from string seed so existing players keep stable realistic skill spreads!
  function seedHash(str) {
    let h = 2166136261;
    const s = String(str || "player");
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  }
  function seededDelta(seed, salt, spread) {
    const h = seedHash(`${seed}:${salt}`);
    return (h % (spread * 2 + 1)) - spread;
  }

  /* ---------- Full Detailed Player Skillset Generator & Normalizer ---------- */
  function ensurePlayerSkills(player) {
    if (!player) return null;
    const role = player.role || "Entry";
    const aim = clamp(Math.round(player.aim || player.overall || 50), 35, 97);
    const sense = clamp(Math.round(player.sense || player.overall || 50), 35, 97);
    const team = clamp(Math.round(player.teamwork || player.overall || 50), 35, 97);
    const ovr = clamp(Math.round(player.overall || (aim * 0.42 + sense * 0.33 + team * 0.25)), 35, 97);
    const seed = player.id || player.handle || "p";

    if (!player.skills || !player.skills.weapons || !player.skills.maps || !player.skills.tactics) {
      const isAwp = role === "AWPer";
      const isEntry = role === "Entry";
      const isIgl = role === "IGL";
      const isSup = role === "Support";
      const isLurk = role === "Lurker";

      const weapons = {
        rifles:  clamp(Math.round(aim + (isEntry || isLurk ? 4 : isAwp ? -4 : 1) + seededDelta(seed, "rifles", 5)), 35, 98),
        awp:     clamp(Math.round(aim + (isAwp ? 9 : -11) + seededDelta(seed, "awp", 6)), 30, 99),
        pistols: clamp(Math.round(aim * 0.7 + sense * 0.3 + (isEntry || isLurk ? 2 : 0) + seededDelta(seed, "pistols", 6)), 35, 97),
        smg:     clamp(Math.round(aim * 0.6 + team * 0.4 + (isEntry || isSup ? 4 : -2) + seededDelta(seed, "smg", 6)), 35, 96),
      };

      // Each player has distinct Map Proficiency (1 strong home map, 1 solid, 1 weaker map -> strategic Map Veto!)
      const favIdx = seedHash(seed + ":favmap") % 3;
      const weakIdx = (favIdx + 1 + (seedHash(seed + ":wkmap") % 2)) % 3;
      const mapVals = [0, 1, 2].map((idx) => {
        const bias = idx === favIdx ? 7 : idx === weakIdx ? -6 : 1;
        return clamp(Math.round(ovr + bias + seededDelta(seed, `map${idx}`, 3)), 35, 98);
      });
      const maps = { dust2: mapVals[0], mirage: mapVals[1], inferno: mapVals[2] };

      const tactics = {
        entry:   clamp(Math.round(aim * 0.65 + sense * 0.35 + (isEntry ? 8 : isSup ? -4 : 0) + seededDelta(seed, "entry", 4)), 35, 98),
        clutch:  clamp(Math.round(sense * 0.6 + aim * 0.4 + (isLurk ? 8 : isAwp ? 3 : 0) + seededDelta(seed, "clutch", 5)), 35, 98),
        utility: clamp(Math.round(team * 0.65 + sense * 0.35 + (isSup || isIgl ? 8 : -2) + seededDelta(seed, "util", 4)), 35, 98),
        iq:      clamp(Math.round(sense * 0.75 + team * 0.25 + (isIgl ? 9 : isLurk ? 4 : 0) + seededDelta(seed, "iq", 4)), 35, 99),
      };

      const stylePool = ROLE_STYLES[role] || ROLE_STYLES.Entry;
      const styles = [stylePool[0], stylePool[1 + (seedHash(seed + ":st") % (stylePool.length - 1))]];

      player.skills = { weapons, maps, tactics, styles };
    }
    return player.skills;
  }

  function getBestWeaponLabel(player) {
    const sk = ensurePlayerSkills(player);
    let best = WEAPON_KEYS[0], bestVal = -1;
    WEAPON_KEYS.forEach((w) => {
      const v = sk.weapons[w.key] || 0;
      if (v > bestVal) { bestVal = v; best = w; }
    });
    return { key: best.key, label: best.label, value: bestVal };
  }

  function getBestMapLabel(player) {
    const sk = ensurePlayerSkills(player);
    let best = MAP_KEYS[0], bestVal = -1;
    MAP_KEYS.forEach((m) => {
      const v = sk.maps[m.key] || 0;
      if (v > bestVal) { bestVal = v; best = m; }
    });
    return { key: best.key, label: best.label, value: bestVal };
  }

  function buildSeasonStatsForPlayer(p, tier = 3) {
    const ovr = p.overall || 65;
    const baseRtg = 0.86 + ((ovr - 52) / 38) * 0.42 + (Math.random() * 0.10 - 0.05);
    const rating = Number(clamp(baseRtg, 0.78, 1.42).toFixed(2));
    const kd = Number(clamp(rating * (0.96 + Math.random() * 0.14), 0.75, 1.48).toFixed(2));
    const adr = Number(clamp(62 + (ovr - 50) * 0.78 + randInt(-4, 6), 58, 99).toFixed(1));
    const hs_pct = clamp(Math.round((p.role === "AWPer" ? 34 : 48) + (ovr - 55) * 0.35 + randInt(-6, 7)), 26, 72);
    const kast = clamp(Math.round(64 + (ovr - 50) * 0.32 + randInt(-3, 4)), 58, 84);
    const maps = randInt(tier >= 4 ? 18 : 10, tier >= 4 ? 42 : 26);
    const clutches = randInt(2, Math.max(4, Math.floor(maps * 0.35)));
    return { maps, rating, kd, adr, hs_pct, kast, clutches };
  }

  function genOrgRoster(baseOvr, count, usedSet, tier, orgName, orgTag, squadType) {
    const roster = [];
    for (let i = 0; i < count; i++) {
      const role = ROLES[i % ROLES.length];
      const avail = EXTRA_HANDLES.filter((h) => !usedSet.has(h.toLowerCase()));
      const handle = avail.length ? pick(avail) : `Pro${randInt(100, 999)}`;
      usedSet.add(handle.toLowerCase());
      let aim = clamp(baseOvr + randInt(-4, 5), 42, 93);
      let sense = clamp(baseOvr + randInt(-4, 5), 42, 93);
      let teamwork = clamp(baseOvr + randInt(-4, 5), 42, 93);
      if (role === "AWPer" || role === "Entry") aim = clamp(aim + 3, 44, 95);
      if (role === "IGL") sense = clamp(sense + 4, 44, 95);
      if (role === "Support") teamwork = clamp(teamwork + 4, 44, 95);
      const overall = Math.round(aim * 0.42 + sense * 0.33 + teamwork * 0.25);
      const p = {
        id: uid(),
        handle,
        role,
        age: squadType === "reserve" ? randInt(16, 19) : randInt(19, 26),
        aim,
        sense,
        teamwork,
        overall,
        potential: clamp(overall + randInt(squadType === "reserve" ? 12 : 4, squadType === "reserve" ? 24 : 12), overall + 2, 96),
        stamina: randInt(88, 100),
        morale: randInt(74, 92),
        org_name: orgName,
        org_tag: orgTag,
        squad_type: squadType,
      };
      ensurePlayerSkills(p);
      p.season_stats = buildSeasonStatsForPlayer(p, tier);
      roster.push(p);
    }
    return roster;
  }

  /* ---------- Build 12 Global Pro & Regional Orgs (with Reserve/Academy Rosters!) ---------- */
  function buildWorldOrgs(usedNames = new Set()) {
    const used = new Set([...usedNames]);
    return WORLD_ORGS_BLUEPRINT.map((bp) => {
      const mainRoster = genOrgRoster(bp.baseOvr, 5, used, bp.tier, bp.name, bp.tag, "main");
      const reserveRoster = bp.hasReserve
        ? genOrgRoster(clamp(bp.baseOvr - 11, 56, 75), 5, used, Math.max(2, bp.tier - 1), bp.reserveName, bp.reserveTag, "reserve")
        : [];
      const mainOvr = Math.round(mainRoster.reduce((a, p) => a + p.overall, 0) / mainRoster.length);
      const reserveOvr = reserveRoster.length ? Math.round(reserveRoster.reduce((a, p) => a + p.overall, 0) / reserveRoster.length) : 0;
      const wins = randInt(bp.tier >= 4 ? 14 : 8, bp.tier >= 4 ? 26 : 16);
      const losses = randInt(4, bp.tier >= 4 ? 12 : 14);
      return {
        id: `org_${bp.tag.toLowerCase()}`,
        name: bp.name,
        tag: bp.tag,
        handle: bp.handle,
        tier: bp.tier,
        followers: bp.followers,
        points: bp.points + randInt(-18, 18),
        wins,
        losses,
        trophies: bp.tier >= 4 ? randInt(1, 5) : bp.tier === 3 ? randInt(0, 2) : 0,
        main_ovr: mainOvr,
        main_roster: mainRoster,
        has_reserve: bp.hasReserve,
        reserve_name: bp.reserveName || null,
        reserve_tag: bp.reserveTag || null,
        reserve_ovr: reserveOvr,
        reserve_roster: reserveRoster,
      };
    });
  }

  /* ---------- Live Ongoing World & Regional Competition Brackets ---------- */
  function buildEightTeamBracket(title, tierLabel, prizePool, entrants) {
    const list = entrants.slice(0, 8);
    const qf = [];
    for (let i = 0; i < 4; i++) {
      const a = list[i * 2];
      const b = list[i * 2 + 1];
      qf.push({
        id: uid(),
        team_a: { name: a.name, tag: a.tag, ovr: a.ovr, handle: a.handle, is_reserve: Boolean(a.is_reserve) },
        team_b: { name: b.name, tag: b.tag, ovr: b.ovr, handle: b.handle, is_reserve: Boolean(b.is_reserve) },
        score_a: null,
        score_b: null,
        map_name: pick(MAP_KEYS).label,
        winner: null,
        mvp: null,
      });
    }
    const sf = [0, 1].map(() => ({ id: uid(), team_a: null, team_b: null, score_a: null, score_b: null, map_name: pick(MAP_KEYS).label, winner: null, mvp: null }));
    const gf = [{ id: uid(), team_a: null, team_b: null, score_a: null, score_b: null, map_name: "BO3 Series", winner: null, mvp: null }];
    return {
      id: uid(),
      name: title,
      tier_label: tierLabel,
      prize_pool: prizePool,
      stage_idx: 0, // 0 = QF, 1 = SF, 2 = GF, 3 = Complete
      champion: null,
      rounds: [
        { name: "QUARTERFINALS", matches: qf },
        { name: "SEMIFINALS", matches: sf },
        { name: "GRAND FINAL", matches: gf },
      ],
    };
  }

  function generateWorldBrackets(orgs) {
    const top8 = [...orgs].sort((a, b) => b.points - a.points).slice(0, 8).map((o) => ({
      name: o.name, tag: o.tag, ovr: o.main_ovr, handle: o.handle, is_reserve: false,
    }));
    const regionalPool = [];
    orgs.forEach((o) => {
      if (o.tier <= 3) regionalPool.push({ name: o.name, tag: o.tag, ovr: o.main_ovr, handle: o.handle, is_reserve: false });
      if (o.has_reserve && o.reserve_name) {
        regionalPool.push({ name: o.reserve_name, tag: o.reserve_tag, ovr: o.reserve_ovr, handle: o.handle, is_reserve: true });
      }
    });
    const chal8 = regionalPool.sort(() => Math.random() - 0.5).slice(0, 8);
    return [
      buildEightTeamBracket("StrikeZone Pro Masters", "TIER-1 MAJOR CIRCUIT", 250000, top8),
      buildEightTeamBracket("Academy & Challengers Cup", "TIER-2 / RESERVE CIRCUIT", 25000, chal8),
    ];
  }

  function simSingleBracketMatch(m, orgs) {
    if (!m.team_a || !m.team_b || m.winner) return null;
    const diff = (m.team_a.ovr || 72) - (m.team_b.ovr || 72);
    const aWinProb = clamp(0.5 + diff * 0.028, 0.22, 0.78);
    const aWins = Math.random() < aWinProb;
    const isOt = Math.random() < 0.16;
    const winScore = isOt ? 16 : 13;
    const loseScore = isOt ? randInt(13, 14) : randInt(5, 11);
    m.score_a = aWins ? winScore : loseScore;
    m.score_b = aWins ? loseScore : winScore;
    m.winner = aWins ? m.team_a : m.team_b;
    const loser = aWins ? m.team_b : m.team_a;

    // Pick MVP from winning org's roster & update world org points/stats!
    const winOrg = orgs.find((o) => o.tag === m.winner.tag || o.reserve_tag === m.winner.tag);
    const loseOrg = orgs.find((o) => o.tag === loser.tag || o.reserve_tag === loser.tag);
    if (winOrg) {
      winOrg.wins += 1;
      winOrg.points += m.winner.is_reserve ? 8 : 22;
      winOrg.followers += randInt(600, 2800);
      const roster = m.winner.is_reserve ? winOrg.reserve_roster : winOrg.main_roster;
      if (roster && roster.length) {
        const star = pick(roster.slice(0, 3));
        m.mvp = star.handle;
        if (star.season_stats) {
          star.season_stats.maps += 1;
          star.season_stats.rating = Number(clamp(star.season_stats.rating + 0.01, 0.8, 1.48).toFixed(2));
        }
      }
    }
    if (loseOrg) {
      loseOrg.losses += 1;
      loseOrg.points = Math.max(220, loseOrg.points - 10);
    }
    return { winner: m.winner, loser, score: `${m.score_a}-${m.score_b}`, map: m.map_name, mvp: m.mvp };
  }

  function advanceWorldBrackets(c, countSteps = 1) {
    if (!c.world_orgs || !c.world_brackets) return [];
    const headlines = [];
    for (let step = 0; step < countSteps; step++) {
      c.world_brackets.forEach((br, bIdx) => {
        if (br.stage_idx >= 3) {
          // Reset finished bracket with a fresh season tournament!
          const fresh = generateWorldBrackets(c.world_orgs)[bIdx];
          if (fresh) c.world_brackets[bIdx] = fresh;
          return;
        }
        const curStage = br.rounds[br.stage_idx];
        const winners = [];
        curStage.matches.forEach((m) => {
          const res = simSingleBracketMatch(m, c.world_orgs);
          if (res) {
            winners.push(res.winner);
            if (br.stage_idx >= 1 || Math.random() < 0.45) {
              pushSocialPost(c, {
                author: res.winner.name,
                handle: res.winner.handle || `@${res.winner.tag}`,
                tag: res.winner.tag,
                verified: true,
                category: br.stage_idx === 2 ? "CHAMPION" : "MATCH RESULT",
                text: br.stage_idx === 2
                  ? `CHAMPIONS OF ${br.name.toUpperCase()}!! Defeated ${res.loser.name} (${res.score}) to lift the trophy!${res.mvp ? ` Tournament MVP: ${res.mvp}!` : ""}`
                  : `GGs ${res.loser.name}! Took ${res.map} (${res.score}) in the ${br.name} ${curStage.name}.${res.mvp ? ` ${res.mvp} was unstoppable today.` : ""}`,
                likes: randInt(420, 6800),
              });
            }
          }
        });

        // Populate next round bracket slots
        if (br.stage_idx === 0) {
          br.rounds[1].matches[0].team_a = winners[0] || null;
          br.rounds[1].matches[0].team_b = winners[1] || null;
          br.rounds[1].matches[1].team_a = winners[2] || null;
          br.rounds[1].matches[1].team_b = winners[3] || null;
          br.stage_idx = 1;
          headlines.push(`${br.name}: Quarterfinals complete — Semifinals set!`);
        } else if (br.stage_idx === 1) {
          br.rounds[2].matches[0].team_a = winners[0] || null;
          br.rounds[2].matches[0].team_b = winners[1] || null;
          br.stage_idx = 2;
          headlines.push(`${br.name}: Grand Final locked (${winners[0]?.tag} vs ${winners[1]?.tag})!`);
        } else if (br.stage_idx === 2) {
          br.champion = winners[0] || null;
          br.stage_idx = 3;
          if (br.champion) {
            const winOrg = c.world_orgs.find((o) => o.tag === br.champion.tag);
            if (winOrg) { winOrg.trophies += 1; winOrg.points += 65; }
            headlines.push(`${br.champion.name} won ${br.name}!`);
          }
        }
      });
    }
    return headlines;
  }

  /* ---------- Social Media Feed ("STRIKEFEED") ---------- */
  function pushSocialPost(c, post) {
    if (!Array.isArray(c.social_feed)) c.social_feed = [];
    c.social_feed.unshift({
      id: uid(),
      day: c.day || 1,
      clock: c.clock_str || "08:00",
      author: post.author || "StrikeZone News",
      handle: post.handle || "@StrikeZoneGG",
      tag: post.tag || "SZ",
      verified: Boolean(post.verified),
      is_player: Boolean(post.is_player),
      category: post.category || "SCENE",
      text: post.text || "",
      likes: post.likes ?? randInt(24, 1800),
      liked: false,
      replies: post.replies || [],
    });
    c.social_feed = c.social_feed.slice(0, 36);
  }

  function generateInitialSocialFeed(c) {
    const orgs = c.world_orgs || [];
    const o1 = orgs[0] || { name: "Valkyrie Prime", handle: "@ValkyriePrime", tag: "VLK", main_roster: [{ handle: "S1ren" }] };
    const o2 = orgs[1] || { name: "Shibuya Riot", handle: "@ShibuyaRiotGG", tag: "SBR", main_roster: [{ handle: "Kuro" }] };
    const o3 = orgs[4] || { name: "Apex Zenith", handle: "@ApexZenithCS", tag: "APX", reserve_name: "Apex Academy", reserve_tag: "APX.A" };
    const o4 = orgs[9] || { name: "Kanto Esports", handle: "@KantoEsports", tag: "KNT" };
    return [
      {
        id: uid(), day: 1, clock: "08:00", author: "StrikeZone Pro Circuit", handle: "@StrikeZoneGG", tag: "SZ", verified: true,
        category: "BRACKET HYPE",
        text: "StrikeZone Pro Masters Quarterfinals are LIVE! Can anyone stop Valkyrie Prime's Mirage win streak this split?",
        likes: 4210, liked: false, replies: [],
      },
      {
        id: uid(), day: 1, clock: "08:00", author: o1.name, handle: o1.handle, tag: o1.tag, verified: true,
        category: "TRASH TALK",
        text: `Bootcamp locked in at the Gaming Villa. ${o1.main_roster?.[0]?.handle || "Our AWPer"} just dropped 34 in scrims on Dust II — see you in playoffs ${o2.handle}.`,
        likes: 3180, liked: false, replies: [],
      },
      {
        id: uid(), day: 1, clock: "08:00", author: o3.reserve_name || "Apex Academy", handle: o3.handle, tag: o3.reserve_tag || "APX.A", verified: true,
        category: "ACADEMY",
        text: "Scouting hungry local players for our Academy Reserve roster! Win a Local LAN Open or climb Platinum+ to get on our radar.",
        likes: 1420, liked: false, replies: [],
      },
      {
        id: uid(), day: 1, clock: "08:00", author: o4.name, handle: o4.handle, tag: o4.tag, verified: true,
        category: "SCENE",
        text: "Shoutout to all the neighborhood cybercafe squads grinding Local LAN Open this weekend. Every Tier-1 star started right there!",
        likes: 890, liked: false, replies: [],
      },
      {
        id: uid(), day: 1, clock: "08:00", author: "StrikeStats Insider", handle: "@StrikeStats2", tag: "STAT", verified: true,
        category: "HOF / STATS",
        text: "Hall of Fame Spotlight: k0ji's 1.31 career LAN rating & 98 AWP mastery still stands unbeaten. Who's the next generational talent?",
        likes: 2640, liked: false, replies: [],
      },
    ];
  }

  /* ---------- Global Top Players Stats Leaderboard & Team World Rankings ---------- */
  function getTopPlayersLeaderboard(c) {
    const list = [];
    const p = c.player;
    const myMaps = p.matches_played || 0;
    const myRtg = myMaps > 0 ? Number(clamp(0.75 + p.kd_ratio * 0.34 + (p.matches_won / Math.max(1, myMaps)) * 0.12, 0.55, 1.55).toFixed(2)) : 1.00;
    const myAdr = myMaps > 0 ? Number(clamp(55 + p.kd_ratio * 22, 52, 112).toFixed(1)) : 70.0;
    ensurePlayerSkills(p);
    list.push({
      id: "me",
      isMe: true,
      handle: p.handle,
      role: p.role,
      overall: p.overall,
      team_name: c.team ? c.team.name : "Free Agent",
      team_tag: c.team ? c.team.tag : "FA",
      squad_type: (c.team && c.team.squad_slot) || "main",
      rating: myRtg,
      kd: p.kd_ratio,
      adr: myAdr,
      hs_pct: clamp(Math.round(42 + (p.skills.weapons.rifles - 45) * 0.35), 32, 74),
      kast: clamp(Math.round(62 + (p.teamwork - 45) * 0.35), 55, 86),
      maps: myMaps,
      best_weapon: getBestWeaponLabel(p).label,
      best_map: getBestMapLabel(p).label,
      ref: p,
    });

    (c.world_orgs || []).forEach((org) => {
      (org.main_roster || []).forEach((m) => {
        ensurePlayerSkills(m);
        const st = m.season_stats || buildSeasonStatsForPlayer(m, org.tier);
        list.push({
          id: m.id,
          isMe: false,
          handle: m.handle,
          role: m.role,
          overall: m.overall,
          team_name: org.name,
          team_tag: org.tag,
          squad_type: "main",
          rating: st.rating,
          kd: st.kd,
          adr: st.adr,
          hs_pct: st.hs_pct,
          kast: st.kast,
          maps: st.maps,
          best_weapon: getBestWeaponLabel(m).label,
          best_map: getBestMapLabel(m).label,
          ref: m,
        });
      });
      // Also include top reserve standouts!
      if (org.reserve_roster && org.reserve_roster[0]) {
        const resStar = org.reserve_roster[0];
        ensurePlayerSkills(resStar);
        const st = resStar.season_stats || buildSeasonStatsForPlayer(resStar, org.tier - 1);
        list.push({
          id: resStar.id,
          isMe: false,
          handle: resStar.handle,
          role: resStar.role,
          overall: resStar.overall,
          team_name: org.reserve_name || `${org.name} Academy`,
          team_tag: org.reserve_tag || `${org.tag}.A`,
          squad_type: "reserve",
          rating: st.rating,
          kd: st.kd,
          adr: st.adr,
          hs_pct: st.hs_pct,
          kast: st.kast,
          maps: st.maps,
          best_weapon: getBestWeaponLabel(resStar).label,
          best_map: getBestMapLabel(resStar).label,
          ref: resStar,
        });
      }
    });

    list.sort((a, b) => b.rating - a.rating || b.overall - a.overall || b.kd - a.kd);
    list.forEach((row, idx) => (row.rank = idx + 1));
    return list;
  }

  function getWorldTeamLeaderboard(c) {
    const rows = (c.world_orgs || []).map((o) => ({
      id: o.id,
      name: o.name,
      tag: o.tag,
      handle: o.handle,
      tier: o.tier,
      ovr: o.main_ovr,
      has_reserve: o.has_reserve,
      reserve_tag: o.reserve_tag,
      reserve_ovr: o.reserve_ovr,
      wins: o.wins,
      losses: o.losses,
      points: o.points,
      trophies: o.trophies,
      followers: o.followers,
      is_player_team: Boolean(c.team && c.team.tag === o.tag),
    }));
    if (c.stage === "team" && c.team && !rows.some((r) => r.tag === c.team.tag)) {
      const t = c.team;
      const pts = 140 + (t.tier || 1) * 90 + (t.wins || 0) * 18 + (c.trophies?.length || 0) * 85;
      rows.push({
        id: t.id,
        name: t.name,
        tag: t.tag,
        handle: `@${t.tag}Esports`,
        tier: t.tier || 1,
        ovr: c.player.overall,
        has_reserve: Boolean(t.reserve_roster && t.reserve_roster.length > 0),
        reserve_tag: `${t.tag}.R`,
        reserve_ovr: t.reserve_roster?.length ? Math.round(t.reserve_roster.reduce((a, r) => a + r.overall, 0) / t.reserve_roster.length) : 0,
        wins: t.wins || 0,
        losses: t.losses || 0,
        points: pts,
        trophies: (c.trophies || []).length,
        followers: Math.max(120, (c.fans || 10) * 25),
        is_player_team: true,
      });
    }
    rows.sort((a, b) => b.points - a.points || b.ovr - a.ovr);
    rows.forEach((r, idx) => (r.rank = idx + 1));
    return rows;
  }

  function getPlayerHofProgress(c) {
    const p = c.player;
    const trophies = (c.trophies || []).length;
    const compMatches = p.comp_matches || 0;
    const kd = p.kd_ratio || 0;
    const reachedT4 = (c.career_tier || 1) >= 4 || (c.highest_tier_won || 0) >= 3;
    const checks = [
      { label: "Win 3+ Circuit Trophies", cur: trophies, target: 3, done: trophies >= 3 },
      { label: "Play 15+ Official Comp Matches", cur: compMatches, target: 15, done: compMatches >= 15 },
      { label: "Maintain 1.15+ Career K/D", cur: Number(kd.toFixed(2)), target: 1.15, done: kd >= 1.15 && p.matches_played >= 10 },
      { label: "Reach Tier-1 Pro Circuit (Tier 4)", cur: `Tier ${c.career_tier || 1}`, target: "Tier 4", done: reachedT4 },
    ];
    const eligible = checks.every((ch) => ch.done);
    return { checks, eligible, inducted: Boolean(c.hof_inducted) };
  }

  global.WorldScene = {
    WEAPON_KEYS,
    MAP_KEYS,
    TACTIC_IQ_KEYS,
    HALL_OF_FAME,
    ensurePlayerSkills,
    getBestWeaponLabel,
    getBestMapLabel,
    buildSeasonStatsForPlayer,
    buildWorldOrgs,
    generateWorldBrackets,
    advanceWorldBrackets,
    generateInitialSocialFeed,
    pushSocialPost,
    getTopPlayersLeaderboard,
    getWorldTeamLeaderboard,
    getPlayerHofProgress,
  };
})(window);
