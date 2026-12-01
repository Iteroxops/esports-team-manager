/* StrikeZone — SimpleRadar-Style Overhead Broadcast Map, Economy, Smart Rank-Scaled AI, AWPer Tactics & Bomb Defuses */
(function (global) {
  const WEAPONS = {
    pistol: {
      key: "pistol", name: "Sidearm", tag: "ECO", cost: 0, range: 215,
      fireCd: 0.28, mag: 12, reloadTime: 1.35,
      dmg: 25, hsMult: 3.1, armorPen: 0.54,
      baseSpread: 0.032, moveSpread: 0.068, recoilStep: 0.025, maxRecoil: 0.14,
      stopToShoot: false, burstLen: [2, 4], killBonus: 300, power: 0,
    },
    deagle: {
      key: "deagle", name: "Deagle", tag: "DGL", cost: 700, range: 270,
      fireCd: 0.44, mag: 7, reloadTime: 1.55,
      dmg: 52, hsMult: 3.4, armorPen: 0.93,
      baseSpread: 0.015, moveSpread: 0.25, recoilStep: 0.095, maxRecoil: 0.28,
      stopToShoot: true, burstLen: [1, 2], killBonus: 300, power: 6,
    },
    smg: {
      key: "smg", name: "SMG", tag: "SMG", cost: 1200, range: 195,
      fireCd: 0.105, mag: 30, reloadTime: 1.50,
      dmg: 21, hsMult: 2.35, armorPen: 0.58,
      baseSpread: 0.048, moveSpread: 0.055, recoilStep: 0.024, maxRecoil: 0.21,
      stopToShoot: false, burstLen: [5, 9], killBonus: 600, power: 8,
    },
    rifle: {
      key: "rifle", name: "Rifle", tag: "RIFLE", cost: 2700, range: 310,
      fireCd: 0.115, mag: 30, reloadTime: 1.70,
      dmg: 34, hsMult: 3.45, armorPen: 0.82,
      baseSpread: 0.016, moveSpread: 0.24, recoilStep: 0.031, maxRecoil: 0.23,
      stopToShoot: true, burstLen: [3, 6], killBonus: 300, power: 15,
    },
    awp: {
      key: "awp", name: "AWP", tag: "AWP", cost: 4750, range: 410,
      fireCd: 1.55, mag: 5, reloadTime: 2.15, scopeTime: 0.34,
      dmg: 112, hsMult: 3.6, armorPen: 0.98,
      baseSpread: 0.034, moveSpread: 0.38, recoilStep: 0.09, maxRecoil: 0.18,
      stopToShoot: true, burstLen: [1, 1], killBonus: 100, power: 21,
    },
  };
  const ARMOR_COST = 1000;
  const UTIL_COST = 600;

  const RANK_PROFILES = {
    0: { label: "Bronze / Silver", reactMult: 1.48, hsBase: 0.13, aimNoise: 9,   tradeChance: 0.38, rotateDelay: 1.9,  ecoDiscipline: 0.38, counterStrafe: 0.40, sprayControl: 0.26, flashDodge: 0.12, utilIQ: 0.38 },
    1: { label: "Gold / Amateur",  reactMult: 1.18, hsBase: 0.21, aimNoise: 5,   tradeChance: 0.65, rotateDelay: 1.1,  ecoDiscipline: 0.72, counterStrafe: 0.68, sprayControl: 0.52, flashDodge: 0.35, utilIQ: 0.64 },
    2: { label: "Plat / Diamond",  reactMult: 0.96, hsBase: 0.30, aimNoise: 2.5, tradeChance: 0.85, rotateDelay: 0.55, ecoDiscipline: 0.90, counterStrafe: 0.87, sprayControl: 0.75, flashDodge: 0.58, utilIQ: 0.85 },
    3: { label: "Master+",         reactMult: 0.82, hsBase: 0.38, aimNoise: 1.2, tradeChance: 0.94, rotateDelay: 0.25, ecoDiscipline: 0.96, counterStrafe: 0.96, sprayControl: 0.90, flashDodge: 0.78, utilIQ: 0.95 },
  };

  // Fair unified mechanics curve: isMe and AI use the EXACT same formula driven by Aim/Sense + Full Skillset (Weapons, Maps, Tactical IQ)!
  function getAgentMechanics(agent, aiProfile, mapLayout = null, isClutch = false, isOpening = false) {
    const sk = agent.skills || null;
    const wepKey = agent.weapon === "awp" ? "awp" : agent.weapon === "rifle" ? "rifles" : agent.weapon === "smg" ? "smg" : "pistols";
    const wepSkill = sk && sk.weapons && typeof sk.weapons[wepKey] === "number" ? sk.weapons[wepKey] : (agent.aim || 50);
    const mapSkill = sk && sk.maps && mapLayout && typeof sk.maps[mapLayout] === "number" ? sk.maps[mapLayout] : (agent.sense || 50);
    const tacIq = sk && sk.tactics ? sk.tactics : null;

    // Blend base Aim/Sense with specialized Weapon Mastery, Map Proficiency, and Situational Tactical IQ (Entry / 1vX Clutch / Macro IQ)
    const effAim = Math.max(35, Math.min(98, (agent.aim || 50) * 0.65 + wepSkill * 0.35 + (isClutch && tacIq ? (tacIq.clutch - 55) * 0.14 : 0) + (isOpening && tacIq ? (tacIq.entry - 55) * 0.12 : 0)));
    const effSense = Math.max(35, Math.min(98, (agent.sense || effAim) * 0.58 + mapSkill * 0.24 + (tacIq ? tacIq.iq : effAim) * 0.18));

    const aimN = Math.max(0, Math.min(1, (effAim - 40) / 50));
    const senseN = Math.max(0, Math.min(1, (effSense - 40) / 50));
    const statCS = 0.36 + aimN * 0.58;
    const statSpray = 0.24 + aimN * 0.66;
    const statReact = 0.23 - senseN * 0.11;
    const statHs = 0.12 + aimN * 0.25;
    const statTurn = 8.6 + aimN * 5.6;
    return {
      counterStrafe: statCS * 0.70 + aiProfile.counterStrafe * 0.30,
      sprayControl: statSpray * 0.70 + aiProfile.sprayControl * 0.30,
      reactSec: statReact * 0.70 + (0.14 * aiProfile.reactMult) * 0.30,
      hsBase: statHs * 0.70 + aiProfile.hsBase * 0.30,
      turnRate: statTurn * 0.70 + (13 / aiProfile.reactMult) * 0.30,
    };
  }

  const TEAM_T_TACTICS = [
    { key: "fast_a",      label: "LONG A EXEC",   desc: "5-man Long A & Short A crunch",        beats: ["retake", "std_212", "push_b"], weakTo: ["stack_a", "push_a"] },
    { key: "b_split",     label: "B SPLIT EXEC",  desc: "Upper B Tunnels + Mid-to-B split",     beats: ["stack_a", "std_212", "push_a"], weakTo: ["stack_b", "push_b"] },
    { key: "mid_default", label: "CAT / MID",     desc: "Take Mid & Catwalk into Short A",      beats: ["agg_mid", "retake"], weakTo: ["std_212", "house_trap"] },
    { key: "fake_a_b",    label: "FAKE A → B",    desc: "Decoy Long A, bomb hits Upper B",      beats: ["stack_a", "agg_mid", "push_a"], weakTo: ["stack_b", "house_trap"] },
    { key: "fake_b_a",    label: "FAKE B → A",    desc: "Decoy B noise, fast Mid-to-A split",   beats: ["stack_b", "push_b"], weakTo: ["stack_a", "agg_mid"] },
    { key: "house_exec",  label: "INTERIOR SPLIT",desc: "Cut through interior rooms to flank",  beats: ["retake", "stack_a", "stack_b"], weakTo: ["house_trap", "agg_mid"] },
    { key: "eco_save",    label: "FAST CONTACT",  desc: "Fast 5-man contact rush onto a site",  beats: ["agg_mid", "retake"], weakTo: ["std_212", "push_a", "push_b"] },
  ];

  const TEAM_CT_TACTICS = [
    { key: "std_212",    label: "STANDARD 2-1-2", desc: "2 A (Long/Short), 1 Mid, 2 B",          beats: ["mid_default", "eco_save"], weakTo: ["b_split", "house_exec"] },
    { key: "agg_mid",    label: "PUSH MID / CAT", desc: "Aggressive Mid Doors & Catwalk peek",   beats: ["mid_default", "b_split", "fake_b_a"], weakTo: ["fake_a_b", "eco_save"] },
    { key: "push_a",     label: "CRUNCH LONG A",  desc: "Aggressive 2-man A Main/Long push",     beats: ["fast_a", "eco_save"], weakTo: ["b_split", "fake_a_b"] },
    { key: "push_b",     label: "CRUNCH B / TUNS",desc: "Aggressive 2-man B Tunnels/Banana push",beats: ["b_split", "fake_a_b", "eco_save"], weakTo: ["fast_a", "fake_b_a"] },
    { key: "house_trap", label: "INTERIOR TRAP",  desc: "Ambush inside enterable building rooms",beats: ["house_exec", "mid_default", "fake_a_b"], weakTo: ["fast_a", "b_split"] },
    { key: "stack_a",    label: "STACK A (3-1-1)",desc: "Heavy Long A & Short A defense",        beats: ["fast_a", "fake_b_a"], weakTo: ["b_split", "fake_a_b"] },
    { key: "stack_b",    label: "STACK B (1-1-3)",desc: "Heavy B Plat & B Doors hold",           beats: ["b_split", "fake_a_b"], weakTo: ["fast_a", "fake_b_a"] },
    { key: "retake",     label: "RETAKE SETUP",   desc: "Play safe info & 5-man retake",         beats: ["eco_save"], weakTo: ["fast_a", "mid_default", "house_exec"] },
  ];

  const SOLO_LANES = [
    { key: "B",    label: "PLAY B SITE",  desc: "B Tunnels / B Plat & B Doors" },
    { key: "MID",  label: "PLAY MID/CAT", desc: "Contest Mid Doors, Xbox & Catwalk" },
    { key: "A",    label: "PLAY LONG A",  desc: "Work Long A, Pit & A Site" },
    { key: "LURK", label: "LURK / FLANK", desc: "Play slow & catch enemy rotates" },
  ];

  const PERSONAL_STYLES = [
    { key: "aggressive", label: "ENTRY / SWING", desc: "First contact, fast peeks, high kills & risk" },
    { key: "balanced",   label: "TRADE / SMART", desc: "Play off teammates, trade kills cleanly" },
    { key: "lurk",       label: "CLUTCH / HOLD", desc: "Hold long angles / lurk for 1vX clutches" },
  ];

  const PUG_CHATTER_T = [
    "rush B tunnels don't stop!",
    "awping mid doors from suicide",
    "smoking xbox, going catwalk to A",
    "flashing out long doors, trade me",
    "playing slow default for picks",
    "eco round — buy deagle and stack B",
  ];
  const PUG_CHATTER_CT = [
    "i'm solo B plat, watch mid!",
    "awping mid doors, call if cat",
    "pushing long A with flash",
    "holding short A stairs",
    "playing car on B, call rotates",
    "stacking A ramp this round",
  ];

  // Vertical SimpleRadar Coordinate Space (760 x 620)
  const W = 760;
  const H = 620;

  /* ---------- Authentic Counter-Strike Overhead Maps: Dust II, Mirage & Inferno ---------- */
  const MAPS = {
    /* ==================== DE_DUST2 ==================== */
    dust2: {
      style: "dust2",
      theme: {
        voidBg: "#111317",
        outerWall: "#D7CBB6",
        ground: "#CEBF9F",
        plaza: "#D9CCA9",
        dirt: "#BEA984",
        indoor: "#B6BDC7",
        elevated: "#DCD0B4",
        roofMain: "#5E5448",
        roofAlt: "#4D453C",
        parapet: "#C8B899",
        shadow: "rgba(22, 20, 18, 0.34)",
      },
      rooms: [
        { x: 58,  y: 26,  w: 62,  h: 100, tone: "elevated" }, // B Back Plat
        { x: 58,  y: 66,  w: 184, h: 112, tone: "ground"   }, // B Site courtyard
        { x: 234, y: 74,  w: 162, h: 98,  tone: "ground"   }, // CT Mid / B Doors / Window
        { x: 386, y: 84,  w: 132, h: 82,  tone: "plaza"    }, // CT Spawn under arch
        { x: 478, y: 46,  w: 62,  h: 116, tone: "elevated" }, // Short A / Catwalk deck
        { x: 528, y: 48,  w: 114, h: 120, tone: "elevated" }, // A Site concrete platform
        { x: 624, y: 26,  w: 76,  h: 146, tone: "ground"   }, // Goose / Barrels / A Ramp
        { x: 628, y: 164, w: 72,  h: 274, tone: "plaza"    }, // Long A street + Pit
        { x: 562, y: 344, w: 74,  h: 94,  tone: "dirt"     }, // Pit side & slope
        { x: 510, y: 268, w: 126, h: 86,  tone: "ground"   }, // Blue container yard
        { x: 506, y: 342, w: 66,  h: 72,  tone: "indoor"   }, // Long Doors house
        { x: 446, y: 392, w: 124, h: 144, tone: "ground"   }, // Outside Long
        { x: 320, y: 164, w: 74,  h: 244, tone: "ground"   }, // Mid corridor
        { x: 384, y: 214, w: 128, h: 56,  tone: "elevated" }, // Catwalk / Cat
        { x: 462, y: 158, w: 50,  h: 68,  tone: "elevated" }, // Short Stairs
        { x: 268, y: 392, w: 190, h: 62,  tone: "plaza"    }, // Top Mid / Palm
        { x: 334, y: 448, w: 40,  h: 98,  tone: "dirt"     }, // Suicide alley
        { x: 214, y: 220, w: 116, h: 52,  tone: "indoor"   }, // Lower B Tunnels
        { x: 58,  y: 216, w: 168, h: 74,  tone: "indoor"   }, // Upper B Tunnels
        { x: 92,  y: 170, w: 54,  h: 54,  tone: "indoor"   }, // B Tunnels mouth
        { x: 108, y: 284, w: 56,  h: 68,  tone: "indoor"   }, // Upper-to-Outside arch
        { x: 160, y: 310, w: 164, h: 38,  tone: "indoor"   }, // Enterable Tunnels-Mid Interior Hall!
        { x: 390, y: 310, w: 124, h: 38,  tone: "indoor"   }, // Enterable Mid-Blue Interior House!
        { x: 66,  y: 344, w: 170, h: 196, tone: "dirt"     }, // Outside Tunnels & T Ramp
        { x: 66,  y: 534, w: 470, h: 58,  tone: "elevated" }, // T Spawn terrace
        { x: 224, y: 392, w: 66,  h: 148, tone: "dirt"     }, // Seamless base under T-Mid wall
      ],
      buildings: [
        { x: 150, y: 166, w: 166, h: 52,  roof: "sandstone", ac: true, dome: true },   // B / Lower Tunnels Mosque block
        { x: 58,  y: 178, w: 32,  h: 38,  roof: "tin" },                               // B Car corner shed
        { x: 168, y: 274, w: 150, h: 36,  roof: "sandstone", ac: true },               // Mid / Tunnels north wing
        { x: 168, y: 348, w: 150, h: 44,  roof: "sandstone", rafters: true },          // Mid / Tunnels south wing
        { x: 394, y: 168, w: 66,  h: 46,  roof: "tin", ac: true },                     // CT Mid / Cat arch roof
        { x: 396, y: 268, w: 110, h: 42,  roof: "sandstone", ac: true },               // Mid / Catwalk north wing
        { x: 396, y: 348, w: 110, h: 44,  roof: "sandstone", dome: true },             // Mid / Catwalk south wing
        { x: 510, y: 168, w: 116, h: 102, roof: "sandstone", rafters: true, ac: true },// Long A / CT Ramp compound
        { x: 234, y: 452, w: 98,  h: 82,  roof: "sandstone", ac: true },               // T Spawn west building
        { x: 376, y: 452, w: 72,  h: 82,  roof: "sandstone", dome: true },             // Suicide east building
        { x: 572, y: 348, w: 16,  h: 64,  roof: "parapet" },                           // Long Doors outer stone wall
        { x: 232, y: 392, w: 36,  h: 58,  roof: "sandstone" },                         // Outside Tuns/Top Mid connector wall
      ],
      accessPoints: [
        { x: 118, y: 172, w: 34, h: 6 },  // B Tunnels Mouth exit
        { x: 136, y: 342, w: 34, h: 6 },  // Outside Tunnels doorway
        { x: 164, y: 329, w: 6,  h: 34 }, // Tunnels-Mid Hall west door
        { x: 318, y: 329, w: 6,  h: 34 }, // Tunnels-Mid Hall east door
        { x: 394, y: 329, w: 6,  h: 34 }, // Mid-Blue House west door
        { x: 508, y: 329, w: 6,  h: 34 }, // Mid-Blue House east door
        { x: 534, y: 410, w: 30, h: 6 },  // Long Doors south entry
        { x: 568, y: 356, w: 6,  h: 28 }, // Long Doors east exit
      ],
      backdropBuildings: [
        { x: 12,  y: 12,  w: 42,  h: 220, roof: "sandstone" },
        { x: 12,  y: 240, w: 42,  h: 356, roof: "sandstone", dome: true },
        { x: 706, y: 16,  w: 44,  h: 280, roof: "sandstone", ac: true },
        { x: 706, y: 304, w: 44,  h: 288, roof: "sandstone" },
        { x: 126, y: 6,   w: 346, h: 58,  roof: "sandstone", dome: true },
        { x: 544, y: 544, w: 156, h: 52,  roof: "sandstone", rafters: true },
      ],
      stairs: [
        { x: 382, y: 230, w: 16, h: 40, dir: "v" }, // Mid to Catwalk stairs
        { x: 468, y: 166, w: 36, h: 32, dir: "h" }, // Short A stairs
        { x: 522, y: 114, w: 28, h: 36, dir: "v" }, // CT Ramp slope
        { x: 640, y: 98,  w: 48, h: 34, dir: "h" }, // A Ramp
        { x: 636, y: 368, w: 50, h: 28, dir: "h" }, // Pit ramp
        { x: 248, y: 224, w: 24, h: 42, dir: "v" }, // Lower B stairs
        { x: 86,  y: 448, w: 34, h: 48, dir: "h" }, // T Ramp
      ],
      doors: [
        { x: 236, y: 124, w: 8,  h: 22, angle: -0.15 }, // B Double Doors (top)
        { x: 236, y: 149, w: 8,  h: 18, angle: 0.12  }, // B Double Doors (bottom)
        { x: 324, y: 172, w: 28, h: 8,  angle: 0.14  }, // Mid Double Doors (left)
        { x: 360, y: 172, w: 28, h: 8,  angle: -0.14 }, // Mid Double Doors (right)
        { x: 510, y: 398, w: 22, h: 7,  angle: 0.2   }, // Long Doors entry
        { x: 552, y: 344, w: 7,  h: 22, angle: -0.18 }, // Long Doors exit
      ],
      props: [
        { type: "milcrate",  x: 146, y: 92,  w: 22, h: 18 }, // B Site Default crate
        { type: "crate",     x: 120, y: 112, w: 18, h: 16 }, // B Double Stack
        { type: "car",       x: 158, y: 146, w: 34, h: 18, angle: -0.42, color: "#7B8A9C" }, // B Car
        { type: "milcrate",  x: 586, y: 82,  w: 22, h: 18 }, // A Site Default
        { type: "crate",     x: 562, y: 102, w: 16, h: 16 }, // A Ninja box
        { type: "barrels",   x: 664, y: 40 },                // Goose / Barrels
        { type: "car",       x: 668, y: 228, w: 20, h: 38, angle: 0.06, color: "#8C95A2" },  // Long A Car
        { type: "container", x: 540, y: 288, w: 28, h: 42, color: "#3B6594" },               // Blue Shipping Container
        { type: "crate",     x: 364, y: 232, w: 18, h: 18 },                                 // Xbox
        { type: "car",       x: 534, y: 444, w: 20, h: 34, angle: -0.18, color: "#C69B3A" }, // Outside Long yellow taxi
        { type: "palm",      x: 306, y: 406, r: 15 },                                        // Top Mid Palm
        { type: "palm",      x: 492, y: 552, r: 14 },                                        // T Spawn Palm
        { type: "palm",      x: 682, y: 332, r: 14 },                                        // Long A Palm
        { type: "pillar",    x: 132, y: 248, r: 6 },                                         // Upper B Vault Pillar
        { type: "pillar",    x: 178, y: 248, r: 6 },
      ],
      sites: {
        B: { x: 116, y: 66, w: 72, h: 66, cx: 152, cy: 99 },
        A: { x: 554, y: 62, w: 74, h: 66, cx: 591, cy: 95 },
      },
      spawns: {
        CT: { x: 416, y: 92,  w: 88,  h: 64, cx: 460, cy: 124 },
        T:  { x: 254, y: 542, w: 184, h: 44, cx: 346, cy: 564 },
      },
      spawnPads: {
        T:  [
          { x: 274, y: 564 }, { x: 310, y: 556 }, { x: 346, y: 566 },
          { x: 382, y: 556 }, { x: 418, y: 564 },
        ],
        CT: [
          { x: 430, y: 108 }, { x: 460, y: 104 }, { x: 490, y: 110 },
          { x: 442, y: 138 }, { x: 478, y: 138 },
        ],
      },
      nodes: {
        tSpawn:    { x: 346, y: 562 },
        tLeft:     { x: 172, y: 554 },
        tRight:    { x: 468, y: 552 },
        outTuns:   { x: 142, y: 408 },
        tunsEntry: { x: 142, y: 329 },
        tunsHouse: { x: 244, y: 329 },
        bMain:     { x: 138, y: 256 },
        bApproach: { x: 122, y: 186 },
        bSite:     { x: 152, y: 99  },
        lowerB:    { x: 266, y: 246 },
        suicide:   { x: 354, y: 494 },
        midTop:    { x: 354, y: 418 },
        midLow:    { x: 354, y: 329 },
        midHouse:  { x: 452, y: 329 },
        mid:       { x: 354, y: 246 },
        midDoors:  { x: 354, y: 164 },
        ctMid:     { x: 318, y: 126 },
        connB:     { x: 248, y: 132 },
        catwalk:   { x: 444, y: 240 },
        shortStr:  { x: 484, y: 182 },
        shortA:    { x: 506, y: 106 },
        ctSpawn:   { x: 460, y: 124 },
        connA:     { x: 526, y: 124 },
        aSite:     { x: 591, y: 95  },
        aRamp:     { x: 660, y: 134 },
        aApproach: { x: 660, y: 248 },
        blue:      { x: 594, y: 312 },
        longDoors: { x: 534, y: 374 },
        aMain:     { x: 484, y: 464 },
      },
      routes: {
        T_A:     ["tRight", "aMain", "longDoors", "blue", "aApproach", "aRamp", "aSite"],
        T_B:     ["tLeft", "outTuns", "bMain", "bApproach", "bSite"],
        T_MID_A: ["suicide", "midTop", "mid", "catwalk", "shortStr", "shortA", "aSite"],
        T_MID_B: ["suicide", "midTop", "midLow", "tunsHouse", "tunsEntry", "bMain", "bApproach", "bSite"],
        T_LURK:  ["tRight", "aMain", "longDoors", "midHouse", "midLow", "mid", "catwalk"],
        CT_A:    ["connA", "aSite"],
        CT_LONG: ["connA", "aRamp", "aApproach"],
        CT_MID:  ["ctMid", "midDoors"],
        CT_B:    ["ctMid", "connB", "bSite"],
        CT_CAT:  ["shortA", "shortStr", "catwalk"],
      },
      awpPerches: {
        T:  [{ x: 354, y: 502 }, { x: 656, y: 356 }, { x: 354, y: 386 }],
        CT: [{ x: 348, y: 136 }, { x: 596, y: 88  }, { x: 142, y: 88  }],
      },
      smokes: {
        A:   { x: 544, y: 128 },
        MID: { x: 354, y: 240 },
        B:   { x: 242, y: 136 },
      },
      callouts: [
        { x: 88,  y: 52,  text: "B PLAT" },
        { x: 266, y: 112, text: "B DOORS" },
        { x: 332, y: 100, text: "CT MID" },
        { x: 504, y: 66,  text: "SHORT A", rot: Math.PI / 2 },
        { x: 664, y: 42,  text: "GOOSE" },
        { x: 544, y: 148, text: "CT RAMP" },
        { x: 664, y: 122, text: "A RAMP", rot: Math.PI / 2 },
        { x: 664, y: 280, text: "LONG A", rot: Math.PI / 2 },
        { x: 658, y: 416, text: "PIT" },
        { x: 592, y: 306, text: "BLUE" },
        { x: 534, y: 376, text: "LONG DOORS", rot: Math.PI / 2 },
        { x: 492, y: 454, text: "OUTSIDE LONG" },
        { x: 484, y: 190, text: "STAIRS", rot: Math.PI / 2 },
        { x: 438, y: 240, text: "CATWALK" },
        { x: 354, y: 204, text: "XBOX" },
        { x: 354, y: 312, text: "MID", rot: Math.PI / 2, big: true },
        { x: 354, y: 418, text: "TOP MID" },
        { x: 354, y: 498, text: "SUICIDE", rot: Math.PI / 2 },
        { x: 266, y: 246, text: "LOWER B" },
        { x: 132, y: 250, text: "UPPER B" },
        { x: 146, y: 406, text: "OUTSIDE TUNNELS" },
      ],
    },

    /* ==================== DE_MIRAGE ==================== */
    mirage: {
      style: "mirage",
      theme: {
        voidBg: "#121114",
        outerWall: "#DFCEB4",
        ground: "#D6C19D",
        plaza: "#E0CCA8",
        dirt: "#C4AB84",
        indoor: "#C2B9AE",
        elevated: "#E3D2B3",
        roofMain: "#735A46",
        roofAlt: "#5F493A",
        parapet: "#D5BE9C",
        shadow: "rgba(28, 19, 14, 0.34)",
      },
      rooms: [
        { x: 64,  y: 44,  w: 196, h: 148, tone: "ground"   }, // B Site + Van yard
        { x: 64,  y: 188, w: 68,  h: 298, tone: "indoor"   }, // B Apartments hallway
        { x: 126, y: 172, w: 98,  h: 64,  tone: "elevated" }, // B Balcony & Short connector
        { x: 254, y: 48,  w: 116, h: 120, tone: "indoor"   }, // Market / Kitchen
        { x: 210, y: 164, w: 126, h: 58,  tone: "plaza"    }, // B Short / Catwalk Arches
        { x: 366, y: 38,  w: 128, h: 92,  tone: "plaza"    }, // CT Spawn
        { x: 286, y: 194, w: 164, h: 256, tone: "plaza"    }, // Mid wide sunlit plaza
        { x: 218, y: 216, w: 72,  h: 168, tone: "indoor"   }, // Underpass tunnel
        { x: 128, y: 306, w: 94,  h: 38,  tone: "indoor"   }, // Enterable B Apts - Underpass Hall!
        { x: 342, y: 128, w: 76,  h: 72,  tone: "indoor"   }, // Mid Window (Sniper's Nest)
        { x: 426, y: 174, w: 66,  h: 104, tone: "indoor"   }, // Connector
        { x: 446, y: 330, w: 84,  h: 38,  tone: "indoor"   }, // Enterable Mid - A Ramp Access Room!
        { x: 416, y: 118, w: 86,  h: 64,  tone: "indoor"   }, // Jungle & Stairs
        { x: 486, y: 74,  w: 204, h: 206, tone: "ground"   }, // A Site courtyard
        { x: 526, y: 256, w: 84,  h: 194, tone: "plaza"    }, // A Ramp + Tetris
        { x: 626, y: 184, w: 66,  h: 296, tone: "indoor"   }, // Palace ornate interior
        { x: 120, y: 440, w: 516, h: 98,  tone: "ground"   }, // T Mid / T Ramp approaches
        { x: 210, y: 530, w: 344, h: 60,  tone: "elevated" }, // T Spawn plaza
      ],
      buildings: [
        { x: 136, y: 234, w: 80,  h: 72,  roof: "stucco", ac: true },                    // B Apts / Underpass north wing
        { x: 136, y: 344, w: 80,  h: 94,  roof: "stucco", awning: "#3E6B9C" },           // B Apts / Underpass south wing
        { x: 172, y: 190, w: 44,  h: 44,  roof: "stucco" },                              // B Balcony / Short corner roof
        { x: 220, y: 386, w: 64,  h: 54,  roof: "stucco" },                              // T-Mid West corner
        { x: 452, y: 278, w: 72,  h: 52,  roof: "stucco", ac: true },                    // Mid / A Ramp north wing
        { x: 452, y: 368, w: 72,  h: 68,  roof: "stucco", awning: "#B8553E" },           // Mid / A Ramp south wing
        { x: 612, y: 262, w: 14,  h: 166, roof: "parapet" },                             // Palace / Ramp divider wall
        { x: 492, y: 38,  w: 198, h: 36,  roof: "stucco", rafters: true },               // A Site north wall compound
        { x: 66,  y: 488, w: 142, h: 98,  roof: "stucco", ac: true },                    // Southwest houses
        { x: 556, y: 488, w: 136, h: 98,  roof: "stucco", awning: "#C98D3B" },           // Southeast Palace facade
      ],
      accessPoints: [
        { x: 132, y: 325, w: 6, h: 34 }, // B Apts -> Underpass west door
        { x: 218, y: 325, w: 6, h: 34 }, // B Apts -> Underpass east door
        { x: 448, y: 349, w: 6, h: 34 }, // Mid -> A Ramp west door
        { x: 526, y: 349, w: 6, h: 34 }, // Mid -> A Ramp east door
        { x: 254, y: 124, w: 6, h: 28 }, // Market Door
        { x: 658, y: 186, w: 36, h: 6 }, // Palace Balcony exit
      ],
      backdropBuildings: [
        { x: 12,  y: 14,  w: 46,  h: 580, roof: "stucco", awning: "#B8553E" },
        { x: 698, y: 14,  w: 50,  h: 580, roof: "stucco", ac: true },
        { x: 64,  y: 6,   w: 296, h: 34,  roof: "stucco" },
      ],
      stairs: [
        { x: 454, y: 152, w: 32, h: 28, dir: "v" }, // A Stairs
        { x: 438, y: 230, w: 36, h: 26, dir: "h" }, // Connector stairs
        { x: 544, y: 266, w: 46, h: 28, dir: "h" }, // A Ramp slope
        { x: 230, y: 230, w: 34, h: 24, dir: "h" }, // Underpass stairs
        { x: 128, y: 192, w: 28, h: 24, dir: "v" }, // B Balcony steps
      ],
      doors: [
        { x: 254, y: 112, w: 8, h: 26, angle: 0.1 }, // Market door
        { x: 356, y: 126, w: 24, h: 7, angle: 0 },   // Window vent
      ],
      props: [
        { type: "van",      x: 112, y: 136, w: 26, h: 42, angle: 0.08, color: "#D4D2C8" }, // B Van
        { type: "crate",    x: 180, y: 92,  w: 22, h: 20 },                                // B Site Pillar box
        { type: "milcrate", x: 144, y: 66,  w: 26, h: 16 },                                // B Bench cover
        { type: "crate",    x: 344, y: 344, w: 22, h: 22 },                                // Top Mid Boxes
        { type: "crate",    x: 370, y: 348, w: 16, h: 16 },
        { type: "milcrate", x: 556, y: 138, w: 24, h: 24 },                                // A Triple Box
        { type: "crate",    x: 594, y: 174, w: 20, h: 18 },                                // A Default / Firebox
        { type: "crate",    x: 534, y: 226, w: 22, h: 18 },                                // Tetris boxes
        { type: "booth",    x: 494, y: 82,  w: 30, h: 26 },                                // Ticket Booth
        { type: "carpet",   x: 644, y: 204, w: 28, h: 210 },                               // Palace red carpet
        { type: "pillar",   x: 638, y: 252, r: 5 },
        { type: "pillar",   x: 678, y: 252, r: 5 },
        { type: "pillar",   x: 638, y: 324, r: 5 },
        { type: "pillar",   x: 678, y: 324, r: 5 },
        { type: "palm",     x: 318, y: 416, r: 14 },                                       // Mid Palm
        { type: "palm",     x: 414, y: 548, r: 14 },                                       // T Spawn Palm
        { type: "awning",   x: 266, y: 62,  w: 42, h: 24, color: "#3B6594" },              // Market canopy
      ],
      sites: {
        B: { x: 142, y: 74,  w: 78, h: 72, cx: 181, cy: 110 },
        A: { x: 546, y: 122, w: 86, h: 76, cx: 589, cy: 160 },
      },
      spawns: {
        CT: { x: 378, y: 48,  w: 104, h: 64, cx: 430, cy: 80  },
        T:  { x: 274, y: 540, w: 212, h: 42, cx: 380, cy: 561 },
      },
      spawnPads: {
        T:  [
          { x: 296, y: 560 }, { x: 338, y: 554 }, { x: 380, y: 564 },
          { x: 422, y: 554 }, { x: 464, y: 560 },
        ],
        CT: [
          { x: 394, y: 64 }, { x: 430, y: 60 }, { x: 466, y: 64 },
          { x: 410, y: 94 }, { x: 450, y: 94 },
        ],
      },
      nodes: {
        tSpawn:    { x: 380, y: 560 },
        tMidAlley: { x: 246, y: 472 },
        tLeft:     { x: 102, y: 460 },
        bMain:     { x: 96,  y: 325 },
        aptsDoor:  { x: 176, y: 325 },
        underpass: { x: 252, y: 325 },
        bApproach: { x: 100, y: 188 },
        bSite:     { x: 181, y: 110 },
        market:    { x: 312, y: 108 },
        connB:     { x: 262, y: 188 },
        midTop:    { x: 368, y: 426 },
        mid:       { x: 368, y: 294 },
        midLow:    { x: 400, y: 349 },
        rampHouse: { x: 488, y: 349 },
        window:    { x: 378, y: 164 },
        connector: { x: 456, y: 224 },
        jungle:    { x: 458, y: 146 },
        ctSpawn:   { x: 430, y: 80  },
        connA:     { x: 514, y: 132 },
        aSite:     { x: 589, y: 160 },
        aApproach: { x: 568, y: 349 },
        aMain:     { x: 568, y: 458 },
        tPalace:   { x: 658, y: 456 },
        palace:    { x: 658, y: 316 },
      },
      routes: {
        T_A:     ["aMain", "aApproach", "aSite"],
        T_B:     ["tMidAlley", "tLeft", "bMain", "bApproach", "bSite"],
        T_MID_A: ["midTop", "mid", "connector", "jungle", "aSite"],
        T_MID_B: ["midTop", "mid", "underpass", "aptsDoor", "bMain", "bApproach", "bSite"],
        T_LURK:  ["aMain", "tPalace", "palace", "aSite"],
        CT_A:    ["connA", "aSite"],
        CT_LONG: ["connA", "aSite", "aApproach", "rampHouse", "midLow"],
        CT_MID:  ["window"],
        CT_B:    ["market", "bSite"],
        CT_CAT:  ["market", "connB"],
      },
      awpPerches: {
        T:  [{ x: 368, y: 424 }, { x: 658, y: 214 }, { x: 568, y: 360 }],
        CT: [{ x: 378, y: 166 }, { x: 514, y: 102 }, { x: 306, y: 102 }],
      },
      smokes: {
        A:   { x: 472, y: 150 },
        MID: { x: 378, y: 194 },
        B:   { x: 256, y: 122 },
      },
      callouts: [
        { x: 96,  y: 334, text: "B APTS", rot: -Math.PI / 2 },
        { x: 112, y: 126, text: "VAN" },
        { x: 182, y: 60,  text: "BENCH" },
        { x: 314, y: 98,  text: "MARKET" },
        { x: 266, y: 192, text: "SHORT" },
        { x: 252, y: 280, text: "UNDERPASS", rot: -Math.PI / 2 },
        { x: 380, y: 164, text: "WINDOW" },
        { x: 368, y: 292, text: "MID", big: true },
        { x: 368, y: 410, text: "TOP MID" },
        { x: 456, y: 232, text: "CONN", rot: Math.PI / 2 },
        { x: 454, y: 140, text: "JUNGLE" },
        { x: 514, y: 96,  text: "TICKET" },
        { x: 566, y: 244, text: "TETRIS" },
        { x: 568, y: 344, text: "A RAMP", rot: Math.PI / 2 },
        { x: 658, y: 314, text: "PALACE", rot: Math.PI / 2 },
      ],
    },

    /* ==================== DE_INFERNO ==================== */
    inferno: {
      style: "inferno",
      theme: {
        voidBg: "#111312",
        outerWall: "#DDD2BE",
        ground: "#CEC4B0",
        plaza: "#D9D0BE",
        dirt: "#B9AE99",
        indoor: "#BCB9B3",
        elevated: "#DFD7C6",
        roofMain: "#864635",
        roofAlt: "#723A2C",
        parapet: "#D8CEBC",
        shadow: "rgba(22, 20, 18, 0.35)",
      },
      rooms: [
        { x: 74,  y: 42,  w: 196, h: 168, tone: "plaza"    }, // B Site cobblestone square
        { x: 254, y: 42,  w: 84,  h: 84,  tone: "indoor"   }, // Church / Ruins
        { x: 254, y: 118, w: 122, h: 72,  tone: "ground"   }, // CT Banana choke
        { x: 84,  y: 204, w: 126, h: 258, tone: "dirt"     }, // Banana cobblestone street
        { x: 204, y: 296, w: 132, h: 38,  tone: "indoor"   }, // Enterable Banana - Mid Villa Passage!
        { x: 332, y: 40,  w: 142, h: 86,  tone: "plaza"    }, // CT Spawn
        { x: 470, y: 48,  w: 94,  h: 76,  tone: "indoor"   }, // Library
        { x: 548, y: 48,  w: 72,  h: 64,  tone: "ground"   }, // Moto
        { x: 420, y: 120, w: 108, h: 174, tone: "ground"   }, // Arch / Long A
        { x: 332, y: 274, w: 96,  h: 186, tone: "ground"   }, // Mid
        { x: 482, y: 220, w: 112, h: 104, tone: "ground"   }, // Short / Lane
        { x: 500, y: 314, w: 74,  h: 68,  tone: "indoor"   }, // Boiler
        { x: 422, y: 374, w: 206, h: 88,  tone: "plaza"    }, // Second Mid courtyard
        { x: 590, y: 240, w: 98,  h: 214, tone: "indoor"   }, // A Apartments
        { x: 526, y: 106, w: 164, h: 142, tone: "plaza"    }, // A Site + Pit
        { x: 634, y: 60,  w: 58,  h: 92,  tone: "elevated" }, // Graveyard
        { x: 84,  y: 454, w: 344, h: 78,  tone: "ground"   }, // T Ramp & Alley
        { x: 112, y: 526, w: 240, h: 64,  tone: "elevated" }, // T Spawn archway
        { x: 330, y: 186, w: 46,  h: 90,  tone: "ground"   }, // Seamless floor under villa annex
      ],
      buildings: [
        { x: 210, y: 188, w: 120, h: 108, roof: "terracotta", chimney: true, ridge: "v" }, // Banana / Mid Villa north wing
        { x: 210, y: 334, w: 120, h: 118, roof: "terracotta", ridge: "v" },                // Banana / Mid Villa south wing
        { x: 330, y: 186, w: 44,  h: 88,  roof: "terracotta", ridge: "h" },                // Villa annex closing CT-Mid gap
        { x: 374, y: 128, w: 46,  h: 146, roof: "terracotta", ridge: "v" },                // CT / Arch block
        { x: 428, y: 296, w: 70,  h: 76,  roof: "terracotta", chimney: true, ridge: "h" }, // Top Mid / Boiler house
        { x: 572, y: 280, w: 18,  h: 94,  roof: "parapet" },                               // Boiler / Apts dividing wall
        { x: 428, y: 464, w: 202, h: 64,  roof: "terracotta", chimney: true, ridge: "h" }, // South-central Italian villa
        { x: 356, y: 530, w: 332, h: 60,  roof: "terracotta", ridge: "h" },                // South village terrace
        { x: 632, y: 456, w: 56,  h: 72,  roof: "terracotta", ridge: "h" },                // Alt Mid corner villa
      ],
      accessPoints: [
        { x: 208, y: 315, w: 6, h: 34 }, // Banana -> Villa Passage west door
        { x: 332, y: 315, w: 6, h: 34 }, // Banana -> Villa Passage east door
        { x: 500, y: 332, w: 6, h: 28 }, // Boiler entry door
        { x: 626, y: 242, w: 34, h: 6 }, // A Apts Balcony doorway
        { x: 256, y: 84,  w: 6, h: 30 }, // Ruins B entry
      ],
      backdropBuildings: [
        { x: 12,  y: 14,  w: 56,  h: 576, roof: "terracotta", ridge: "v", chimney: true },
        { x: 696, y: 14,  w: 52,  h: 576, roof: "terracotta", ridge: "v" },
        { x: 74,  y: 6,   w: 614, h: 32,  roof: "terracotta", ridge: "h" },
      ],
      stairs: [
        { x: 118, y: 446, w: 48, h: 28, dir: "h" }, // T Ramp to Banana
        { x: 512, y: 332, w: 36, h: 26, dir: "h" }, // Boiler stairs
        { x: 606, y: 244, w: 34, h: 22, dir: "h" }, // Balcony steps
        { x: 274, y: 74,  w: 24, h: 36, dir: "v" }, // Ruins steps
      ],
      doors: [
        { x: 500, y: 322, w: 8, h: 20, angle: 0.15 }, // Boiler door
      ],
      props: [
        { type: "fountain",  x: 164, y: 134, r: 22 },                                        // Iconic B Site Stone Water Fountain
        { type: "crate",     x: 108, y: 74,  w: 22, h: 18 },                                 // First / Second Oranges
        { type: "crate",     x: 112, y: 158, w: 20, h: 18 },                                 // Newbox
        { type: "milcrate",  x: 196, y: 56,  w: 36, h: 16 },                                 // Coffins
        { type: "sandbags",  x: 98,  y: 268, w: 28, h: 14 },                                 // Banana Sandbags
        { type: "car",       x: 154, y: 298, w: 22, h: 38, angle: -0.15, color: "#B8553E" }, // Classic Banana Car
        { type: "crate",     x: 562, y: 152, w: 22, h: 22 },                                 // A Site Default crates
        { type: "crate",     x: 588, y: 162, w: 16, h: 16 },
        { type: "awning",    x: 644, y: 174, w: 38, h: 48, color: "#7B6148" },               // Pit wooden roof cover
        { type: "tree",      x: 374, y: 346, r: 15 },                                        // Mid Olive Tree
        { type: "tree",      x: 470, y: 416, r: 16 },                                        // Second Mid Cypress
        { type: "tree",      x: 662, y: 86,  r: 14 },                                        // Graveyard Tree
        { type: "tree",      x: 146, y: 542, r: 14 },                                        // T Spawn Tree
        { type: "barrels",   x: 178, y: 376 },                                               // Banana Logs / Barrels
        { type: "pillar",    x: 274, y: 60,  r: 5 },                                         // Church columns
        { type: "pillar",    x: 310, y: 60,  r: 5 },
      ],
      sites: {
        B: { x: 112, y: 76,  w: 100, h: 86, cx: 162, cy: 96  },
        A: { x: 540, y: 124, w: 80,  h: 72, cx: 580, cy: 160 },
      },
      spawns: {
        CT: { x: 348, y: 48,  w: 112, h: 66, cx: 404, cy: 81  },
        T:  { x: 146, y: 536, w: 184, h: 44, cx: 238, cy: 558 },
      },
      spawnPads: {
        T:  [
          { x: 166, y: 558 }, { x: 202, y: 550 }, { x: 238, y: 562 },
          { x: 274, y: 550 }, { x: 310, y: 558 },
        ],
        CT: [
          { x: 364, y: 66 }, { x: 404, y: 60 }, { x: 444, y: 66 },
          { x: 382, y: 96 }, { x: 426, y: 96 },
        ],
      },
      nodes: {
        tSpawn:    { x: 238, y: 558 },
        tLeft:     { x: 144, y: 486 },
        bMain:     { x: 142, y: 362 },
        bananaMid: { x: 184, y: 315 },
        villaHall: { x: 270, y: 315 },
        bApproach: { x: 142, y: 236 },
        bSite:     { x: 162, y: 106 },
        connB:     { x: 296, y: 144 },
        ruins:     { x: 296, y: 84  },
        ctSpawn:   { x: 404, y: 81  },
        midTop:    { x: 378, y: 444 },
        mid:       { x: 378, y: 315 },
        midElbow:  { x: 424, y: 282 },
        arch:      { x: 468, y: 196 },
        connA:     { x: 510, y: 90  },
        aSite:     { x: 580, y: 160 },
        aApproach: { x: 526, y: 266 },
        secMid:    { x: 518, y: 416 },
        aMain:     { x: 636, y: 356 },
        balcony:   { x: 626, y: 234 },
      },
      routes: {
        T_A:     ["midTop", "secMid", "aMain", "balcony", "aSite"],
        T_B:     ["tLeft", "bMain", "bApproach", "bSite"],
        T_MID_A: ["midTop", "mid", "midElbow", "arch", "aSite"],
        T_MID_B: ["midTop", "mid", "villaHall", "bananaMid", "bApproach", "bSite"],
        T_LURK:  ["midTop", "secMid", "aApproach", "aSite"],
        CT_A:    ["connA", "aSite"],
        CT_LONG: ["ctSpawn", "arch"],
        CT_MID:  ["ctSpawn", "arch", "midElbow", "mid"],
        CT_B:    ["ruins", "connB", "bSite"],
        CT_CAT:  ["connA", "aSite", "aApproach"],
      },
      awpPerches: {
        T:  [{ x: 378, y: 438 }, { x: 142, y: 344 }, { x: 518, y: 416 }],
        CT: [{ x: 458, y: 164 }, { x: 298, y: 146 }, { x: 646, y: 192 }],
      },
      smokes: {
        A:   { x: 530, y: 112 },
        MID: { x: 448, y: 224 },
        B:   { x: 274, y: 146 },
      },
      callouts: [
        { x: 142, y: 344, text: "BANANA", rot: -Math.PI / 2, big: true },
        { x: 198, y: 56,  text: "COFFINS" },
        { x: 294, y: 74,  text: "RUINS" },
        { x: 312, y: 152, text: "CT" },
        { x: 378, y: 356, text: "MID", rot: Math.PI / 2, big: true },
        { x: 468, y: 194, text: "ARCH", rot: Math.PI / 2 },
        { x: 510, y: 74,  text: "LIBRARY" },
        { x: 582, y: 74,  text: "MOTO" },
        { x: 662, y: 112, text: "GRAVEYARD", rot: Math.PI / 2 },
        { x: 662, y: 204, text: "PIT" },
        { x: 524, y: 266, text: "SHORT" },
        { x: 534, y: 346, text: "BOILER" },
        { x: 516, y: 418, text: "2ND MID" },
        { x: 638, y: 356, text: "A APTS", rot: Math.PI / 2 },
      ],
    },
  };
  MAPS.dust = MAPS.dust2;
  MAPS.overpass = MAPS.inferno;

  /* ---------- Geometry & Collision Helpers ---------- */

  function ccw(ax, ay, bx, by, cx, cy) {
    return (cy - ay) * (bx - ax) > (by - ay) * (cx - ax);
  }
  function segIntersect(x1, y1, x2, y2, x3, y3, x4, y4) {
    return ccw(x1, y1, x3, y3, x4, y4) !== ccw(x2, y2, x3, y3, x4, y4) &&
           ccw(x1, y1, x2, y2, x3, y3) !== ccw(x1, y1, x2, y2, x4, y4);
  }
  function segmentIntersectsRect(x1, y1, x2, y2, r) {
    if (Math.max(x1, x2) < r.x || Math.min(x1, x2) > r.x + r.w || Math.max(y1, y2) < r.y || Math.min(y1, y2) > r.y + r.h) return false;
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
    const t = Math.max(0, Math.min(1, ((cx - x1) * dx + (cy - y1) * dy) / lenSq));
    return Math.hypot(cx - (x1 + t * dx), cy - (y1 + t * dy)) < rad;
  }
  function hasLineOfSight(ax, ay, bx, by, buildings, smokes, ignoreSmoke = false) {
    for (let i = 0; i < buildings.length; i++) {
      if (segmentIntersectsRect(ax, ay, bx, by, buildings[i])) return false;
    }
    if (!ignoreSmoke && smokes) {
      for (let i = 0; i < smokes.length; i++) {
        const s = smokes[i];
        if (s.scale > 0.55 && segmentHitsCircle(ax, ay, bx, by, s.x, s.y, (s.radius || 32) * s.scale)) return false;
      }
    }
    return true;
  }

  function rayRectDist(ox, oy, dx, dy, maxDist, r) {
    let tmin = 0, tmax = maxDist;
    if (Math.abs(dx) < 1e-8) {
      if (ox < r.x || ox > r.x + r.w) return maxDist;
    } else {
      let t1 = (r.x - ox) / dx, t2 = (r.x + r.w - ox) / dx;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
      if (tmin > tmax) return maxDist;
    }
    if (Math.abs(dy) < 1e-8) {
      if (oy < r.y || oy > r.y + r.h) return maxDist;
    } else {
      let t1 = (r.y - oy) / dy, t2 = (r.y + r.h - oy) / dy;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
      if (tmin > tmax) return maxDist;
    }
    return tmin >= 0 ? tmin : maxDist;
  }

  function rayCircleDist(ox, oy, dx, dy, maxDist, cx, cy, rad) {
    const fx = ox - cx, fy = oy - cy;
    const b = 2 * (fx * dx + fy * dy);
    const c = fx * fx + fy * fy - rad * rad;
    const disc = b * b - 4 * c;
    if (disc < 0) return maxDist;
    const sq = Math.sqrt(disc);
    const t1 = (-b - sq) * 0.5;
    if (t1 >= 0 && t1 < maxDist) return t1;
    return maxDist;
  }

  function raycastLOSDist(ox, oy, ang, maxDist, buildings, smokes, ignoreSmoke = false) {
    const dx = Math.cos(ang), dy = Math.sin(ang);
    let best = maxDist;
    for (let i = 0; i < buildings.length; i++) {
      const d = rayRectDist(ox, oy, dx, dy, best, buildings[i]);
      if (d < best) best = d;
    }
    if (!ignoreSmoke && smokes) {
      for (let i = 0; i < smokes.length; i++) {
        const s = smokes[i];
        if (s.scale > 0.55) {
          const d = rayCircleDist(ox, oy, dx, dy, best, s.x, s.y, (s.radius || 32) * s.scale);
          if (d < best) best = d;
        }
      }
    }
    return best;
  }

  function computeVisionPolygon(ax, ay, angle, coneLen, halfSpread, buildings, smokes, steps = 20) {
    const pts = [{ x: ax, y: ay }];
    for (let i = 0; i <= steps; i++) {
      const a = angle - halfSpread + (i / steps) * (halfSpread * 2);
      const d = raycastLOSDist(ax, ay, a, coneLen, buildings, smokes, false);
      pts.push({ x: ax + Math.cos(a) * d, y: ay + Math.sin(a) * d });
    }
    return pts;
  }

  function raycastBullet(ax, ay, ang, maxRange, shooterTeam, agents, buildings) {
    const dx = Math.cos(ang), dy = Math.sin(ang);
    // Bullets penetrate smoke (just like real CS!) but stop at building walls
    const wallDist = raycastLOSDist(ax, ay, ang, maxRange, buildings, null, true);
    let bestDist = wallDist;
    let hitAgent = null;
    for (let i = 0; i < agents.length; i++) {
      const e = agents[i];
      if (!e.alive || e.team === shooterTeam) continue;
      const d = rayCircleDist(ax, ay, dx, dy, bestDist, e.x, e.y, 10.5);
      if (d < bestDist) {
        bestDist = d;
        hitAgent = e;
      }
    }
    return {
      hitAgent,
      dist: bestDist,
      hitX: ax + dx * bestDist,
      hitY: ay + dy * bestDist,
      wallHit: !hitAgent && wallDist < maxRange - 1,
    };
  }

  function angleDiff(a, b) {
    return Math.abs(((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
  }
  function keepInsideMap(agent, mapDef, radius = 9) {
    agent.x = Math.max(46, Math.min(W - 46, agent.x));
    agent.y = Math.max(28, Math.min(H - 28, agent.y));
    const buildings = mapDef.buildings;
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      const cx = Math.max(b.x, Math.min(agent.x, b.x + b.w));
      const cy = Math.max(b.y, Math.min(agent.y, b.y + b.h));
      const dx = agent.x - cx, dy = agent.y - cy;
      const d = Math.hypot(dx, dy);
      if (d < radius) {
        if (d > 0.001) {
          agent.x += (dx / d) * (radius - d + 0.5);
          agent.y += (dy / d) * (radius - d + 0.5);
        } else {
          const dl = agent.x - b.x, dr = b.x + b.w - agent.x, dt = agent.y - b.y, db = b.y + b.h - agent.y;
          const m = Math.min(dl, dr, dt, db);
          if (m === dl) agent.x = b.x - radius;
          else if (m === dr) agent.x = b.x + b.w + radius;
          else if (m === dt) agent.y = b.y - radius;
          else agent.y = b.y + b.h + radius;
        }
      }
    }
  }
  function jitter(pt, r = 10) {
    return { x: pt.x + (Math.random() * 2 - 1) * r, y: pt.y + (Math.random() * 2 - 1) * r };
  }
  function lerpAngle(a, b, t) {
    const diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    return a + diff * t;
  }

  function resolveRouteKeys(mapDef, routeKey, jitterEnd = 10) {
    const keys = (mapDef.routes && mapDef.routes[routeKey]) || [];
    return keys.map((k, idx) => {
      const pt = mapDef.nodes[k];
      if (!pt) return null;
      return jitter(pt, idx === keys.length - 1 ? jitterEnd : 5);
    }).filter(Boolean);
  }

  function routeForSinglePlayer(side, lane, mapDef) {
    if (side === "T") {
      if (lane === "A") return resolveRouteKeys(mapDef, "T_A", 14);
      if (lane === "B") return resolveRouteKeys(mapDef, "T_B", 14);
      if (lane === "MID") return resolveRouteKeys(mapDef, "T_MID_A", 14);
      return resolveRouteKeys(mapDef, "T_LURK", 12);
    } else {
      if (lane === "A") return resolveRouteKeys(mapDef, "CT_A", 14);
      if (lane === "B") return resolveRouteKeys(mapDef, "CT_B", 14);
      if (lane === "MID") return resolveRouteKeys(mapDef, "CT_MID", 10);
      return resolveRouteKeys(mapDef, "CT_LONG", 12);
    }
  }

  function routeForTeamAttacker(tactic, idx, mapDef, roundSeed = 0) {
    if (tactic === "fast_a") return resolveRouteKeys(mapDef, idx < 3 ? "T_A" : idx === 3 ? "T_MID_A" : "T_LURK", 14);
    if (tactic === "b_split") return resolveRouteKeys(mapDef, idx < 3 ? "T_B" : "T_MID_B", 14);
    if (tactic === "mid_default") {
      if (idx < 2) return resolveRouteKeys(mapDef, "T_MID_A", 14);
      if (idx === 2) return resolveRouteKeys(mapDef, "T_A", 14);
      if (idx === 3) return resolveRouteKeys(mapDef, "T_LURK", 12);
      return resolveRouteKeys(mapDef, "T_B", 14);
    }
    if (tactic === "fake_a_b") {
      if (idx === 4) return resolveRouteKeys(mapDef, "T_A", 12);
      if (idx === 3) return resolveRouteKeys(mapDef, "T_MID_B", 14);
      return resolveRouteKeys(mapDef, "T_B", 14);
    }
    if (tactic === "fake_b_a") {
      if (idx === 4) return resolveRouteKeys(mapDef, "T_B", 12);
      if (idx < 2) return resolveRouteKeys(mapDef, "T_MID_A", 14);
      return resolveRouteKeys(mapDef, "T_A", 14);
    }
    if (tactic === "house_exec") {
      if (idx < 2) return resolveRouteKeys(mapDef, "T_MID_B", 14);
      if (idx < 4) return resolveRouteKeys(mapDef, "T_LURK", 12);
      return resolveRouteKeys(mapDef, roundSeed % 2 === 0 ? "T_A" : "T_B", 14);
    }
    // eco_save: alternate 5-man contact rush between A and B so it's never predictable!
    return resolveRouteKeys(mapDef, roundSeed % 2 === 0 ? "T_A" : "T_B", 12);
  }

  function routeForTeamDefender(tactic, idx, mapDef, roundSeed = 0) {
    const nd = mapDef.nodes || {};
    const houseA = nd.midHouse || nd.rampHouse || nd.aApproach || nd.mid;
    const houseB = nd.tunsHouse || nd.aptsDoor || nd.villaHall || nd.bApproach || nd.mid;
    const pushALane = [nd.connA, nd.aSite, nd.aApproach, nd.aMain || nd.aApproach].filter(Boolean).map((p) => jitter(p, 10));
    const pushBLane = [nd.connB, nd.bSite, nd.bApproach, nd.bMain || nd.bApproach].filter(Boolean).map((p) => jitter(p, 10));

    if (tactic === "push_a") {
      if (idx < 2) return pushALane.length ? pushALane : resolveRouteKeys(mapDef, "CT_LONG", 14);
      if (idx === 2) return resolveRouteKeys(mapDef, "CT_CAT", 12);
      if (idx === 3) return resolveRouteKeys(mapDef, "CT_MID", 10);
      return resolveRouteKeys(mapDef, "CT_B", 14);
    }
    if (tactic === "push_b") {
      if (idx < 2) return pushBLane.length ? pushBLane : resolveRouteKeys(mapDef, "CT_B", 14);
      if (idx === 2) return [jitter(houseB, 10)];
      if (idx === 3) return resolveRouteKeys(mapDef, "CT_MID", 10);
      return resolveRouteKeys(mapDef, "CT_A", 14);
    }
    if (tactic === "house_trap") {
      if (idx === 0) return [jitter(houseA, 9)];
      if (idx === 1) return [jitter(houseB, 9)];
      if (idx === 2) return resolveRouteKeys(mapDef, "CT_A", 14);
      if (idx === 3) return resolveRouteKeys(mapDef, "CT_B", 14);
      return resolveRouteKeys(mapDef, roundSeed % 2 === 0 ? "CT_CAT" : "CT_MID", 12);
    }
    if (tactic === "stack_a") {
      if (idx < 2) return resolveRouteKeys(mapDef, "CT_A", 14);
      if (idx === 2) return resolveRouteKeys(mapDef, "CT_LONG", 12);
      if (idx === 3) return resolveRouteKeys(mapDef, "CT_CAT", 10);
      return resolveRouteKeys(mapDef, "CT_B", 14);
    }
    if (tactic === "stack_b") {
      if (idx < 2) return resolveRouteKeys(mapDef, "CT_B", 14);
      if (idx === 2) return pushBLane.length ? pushBLane.slice(0, 3) : resolveRouteKeys(mapDef, "CT_B", 12);
      if (idx === 3) return resolveRouteKeys(mapDef, "CT_MID", 10);
      return resolveRouteKeys(mapDef, "CT_A", 14);
    }
    if (tactic === "agg_mid") {
      if (idx === 0) return resolveRouteKeys(mapDef, "CT_A", 14);
      if (idx === 1) return [jitter(nd.mid || nd.ctSpawn, 12)];
      if (idx === 2) return resolveRouteKeys(mapDef, "CT_MID", 12);
      if (idx === 3) return resolveRouteKeys(mapDef, "CT_CAT", 12);
      return resolveRouteKeys(mapDef, "CT_B", 14);
    }
    if (tactic === "retake") {
      if (idx < 2) return resolveRouteKeys(mapDef, "CT_A", 16);
      if (idx === 2) return [jitter(nd.ctSpawn, 14)];
      return resolveRouteKeys(mapDef, "CT_B", 16);
    }
    // std_212 with slight off-angle variety per round so defenders don't stand on identical pixels!
    if (idx === 0) return resolveRouteKeys(mapDef, "CT_A", 16);
    if (idx === 1) return resolveRouteKeys(mapDef, roundSeed % 2 === 0 ? "CT_LONG" : "CT_CAT", 14);
    if (idx === 2) return resolveRouteKeys(mapDef, "CT_MID", 14);
    if (idx === 3) return resolveRouteKeys(mapDef, "CT_B", 16);
    return roundSeed % 2 === 0 ? resolveRouteKeys(mapDef, "CT_B", 16) : [jitter(houseB, 10)];
  }

  function pointInsideAnyBuilding(x, y, buildings, pad = 8) {
    if (x < 48 || x > W - 48 || y < 30 || y > H - 30) return true;
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      if (x >= b.x - pad && x <= b.x + b.w + pad && y >= b.y - pad && y <= b.y + b.h + pad) return true;
    }
    return false;
  }

  function hasClearWalk(x1, y1, x2, y2, buildings, pad = 8) {
    const mx = (x1 + x2) * 0.5, my = (y1 + y2) * 0.5;
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      const exp = { x: b.x - pad, y: b.y - pad, w: b.w + pad * 2, h: b.h + pad * 2 };
      if (mx >= exp.x && mx <= exp.x + exp.w && my >= exp.y && my <= exp.y + exp.h) return false;
      if (segmentIntersectsRect(x1, y1, x2, y2, exp)) return false;
    }
    return true;
  }

  function findWalkablePath(sx, sy, tx, ty, mapDef) {
    const bldgs = (mapDef && mapDef.buildings) || [];
    const end = { x: tx, y: ty };
    if (mapDef) keepInsideMap(end, mapDef, 10);
    if (hasClearWalk(sx, sy, end.x, end.y, bldgs, 8)) return [end];

    // Build compact nav-graph from map nodes + doorway accessPoints (including enterable building rooms!)
    const pts = [{ x: sx, y: sy }];
    const seen = new Set();
    const pushNode = (pt) => {
      if (!pt || !Number.isFinite(pt.x) || !Number.isFinite(pt.y)) return;
      const key = `${Math.round(pt.x / 6)},${Math.round(pt.y / 6)}`;
      if (seen.has(key)) return;
      if (pointInsideAnyBuilding(pt.x, pt.y, bldgs, 6)) return;
      seen.add(key);
      pts.push({ x: pt.x, y: pt.y });
    };
    Object.values((mapDef && mapDef.nodes) || {}).forEach(pushNode);
    ((mapDef && mapDef.accessPoints) || []).forEach((ap) => pushNode({ x: ap.x, y: ap.y }));
    const endIdx = pts.length;
    pts.push(end);

    const n = pts.length;
    const adj = Array.from({ length: n }, () => []);
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const d = Math.hypot(pts[j].x - pts[i].x, pts[j].y - pts[i].y);
        if (d > 340 && i !== 0 && j !== endIdx) continue;
        if (hasClearWalk(pts[i].x, pts[i].y, pts[j].x, pts[j].y, bldgs, 7)) {
          adj[i].push([j, d]);
          adj[j].push([i, d]);
        }
      }
    }

    // Fallback connections for tight corners or custom maps so start/end are always attached
    const ensureConnected = (idx) => {
      if (adj[idx].length > 0 || n <= 2) return;
      const ranked = [];
      for (let k = 1; k < n - 1; k++) {
        if (k === idx) continue;
        const d = Math.hypot(pts[k].x - pts[idx].x, pts[k].y - pts[idx].y);
        const looseClear = hasClearWalk(pts[idx].x, pts[idx].y, pts[k].x, pts[k].y, bldgs, 2);
        ranked.push({ k, score: d + (looseClear ? 0 : 120), d });
      }
      ranked.sort((a, b) => a.score - b.score);
      ranked.slice(0, 2).forEach(({ k, d }) => {
        adj[idx].push([k, d]);
        adj[k].push([idx, d]);
      });
    };
    ensureConnected(0);
    ensureConnected(endIdx);

    // Dijkstra shortest walkable path
    const dist = new Float64Array(n).fill(Infinity);
    const prev = new Int32Array(n).fill(-1);
    const vis = new Uint8Array(n);
    dist[0] = 0;
    for (let step = 0; step < n; step++) {
      let u = -1, best = Infinity;
      for (let i = 0; i < n; i++) {
        if (!vis[i] && dist[i] < best) { best = dist[i]; u = i; }
      }
      if (u === -1 || u === endIdx) break;
      vis[u] = 1;
      for (let e = 0; e < adj[u].length; e++) {
        const [v, w] = adj[u][e];
        if (!vis[v] && dist[u] + w < dist[v]) {
          dist[v] = dist[u] + w;
          prev[v] = u;
        }
      }
    }

    if (prev[endIdx] === -1) return [end];
    const chain = [];
    for (let cur = endIdx; cur !== -1 && cur !== 0; cur = prev[cur]) {
      chain.push(pts[cur]);
    }
    chain.reverse();

    // 1-pass string-pulling to smooth out redundant waypoints
    const smooth = [];
    let anchor = { x: sx, y: sy };
    for (let i = 0; i < chain.length; i++) {
      if (i + 1 < chain.length && hasClearWalk(anchor.x, anchor.y, chain[i + 1].x, chain[i + 1].y, bldgs, 8)) {
        continue;
      }
      smooth.push(chain[i]);
      anchor = chain[i];
    }
    return smooth.length ? smooth : [end];
  }

  function findNearestCoverPoint(agent, threat, mapDef, smokes, molotovs) {
    if (!agent || !threat || !mapDef) return null;
    const bldgs = mapDef.buildings || [];
    const cands = [];

    // 1. Building corners & wall edges (ducking behind walls breaks enemy LOS!)
    for (let i = 0; i < bldgs.length; i++) {
      const b = bldgs[i];
      const cx = b.x + b.w * 0.5, cy = b.y + b.h * 0.5;
      if (Math.hypot(cx - agent.x, cy - agent.y) > 210 + Math.max(b.w, b.h) * 0.5) continue;
      const pad = 14;
      cands.push(
        { x: b.x - pad, y: b.y - pad, kind: "wall" },
        { x: b.x + b.w + pad, y: b.y - pad, kind: "wall" },
        { x: b.x - pad, y: b.y + b.h + pad, kind: "wall" },
        { x: b.x + b.w + pad, y: b.y + b.h + pad, kind: "wall" },
        { x: b.x - pad, y: cy, kind: "wall" },
        { x: b.x + b.w + pad, y: cy, kind: "wall" },
        { x: cx, y: b.y - pad, kind: "wall" },
        { x: cx, y: b.y + b.h + pad, kind: "wall" },
      );
    }

    // 2. Tactical props (crates, containers, cars, fountain, booth) — duck on the far side from threat!
    const props = mapDef.props || [];
    for (let i = 0; i < props.length; i++) {
      const pr = props[i];
      if (!["crate", "milcrate", "container", "car", "van", "booth", "fountain"].includes(pr.type)) continue;
      const px = pr.r ? pr.x : pr.x + pr.w * 0.5;
      const py = pr.r ? pr.y : pr.y + pr.h * 0.5;
      const rad = pr.r ? pr.r : Math.max(pr.w, pr.h) * 0.55;
      if (Math.hypot(px - agent.x, py - agent.y) > 155) continue;
      const dx = px - threat.x, dy = py - threat.y;
      const len = Math.hypot(dx, dy) || 1;
      cands.push({ x: px + (dx / len) * (rad + 12), y: py + (dy / len) * (rad + 12), kind: "prop" });
    }

    // 3. Enterable doorway accessPoints & nearby nav nodes
    (mapDef.accessPoints || []).forEach((ap) => {
      if (Math.hypot(ap.x - agent.x, ap.y - agent.y) <= 165) {
        cands.push({ x: ap.x, y: ap.y, kind: "door" });
      }
    });
    Object.values(mapDef.nodes || {}).forEach((nd) => {
      if (Math.hypot(nd.x - agent.x, nd.y - agent.y) <= 165) {
        cands.push({ x: nd.x, y: nd.y, kind: "node" });
      }
    });

    const curThreatDist = Math.hypot(agent.x - threat.x, agent.y - threat.y);
    let bestPt = null;
    let bestScore = Infinity;

    for (let i = 0; i < cands.length; i++) {
      const pt = cands[i];
      if (pointInsideAnyBuilding(pt.x, pt.y, bldgs, 9)) continue;
      const d = Math.hypot(pt.x - agent.x, pt.y - agent.y);
      if (d < 16 || d > 165) continue;
      if (molotovs && molotovs.some((m) => Math.hypot(pt.x - m.x, pt.y - m.y) < m.r + 16)) continue;
      if (!hasClearWalk(agent.x, agent.y, pt.x, pt.y, bldgs, 7)) continue;

      const breaksLOS = !hasLineOfSight(pt.x, pt.y, threat.x, threat.y, bldgs, smokes);
      const nextThreatDist = Math.hypot(pt.x - threat.x, pt.y - threat.y);
      const isPropCover = pt.kind === "prop" && nextThreatDist > curThreatDist - 12;
      if (!breaksLOS && !isPropCover) continue;

      let score = d;
      if (breaksLOS) score -= 130;
      if (isPropCover) score -= 55;
      if (pt.kind === "door") score -= 22;
      if (nextThreatDist < curThreatDist - 20) score += 55; // avoid running toward shooter
      if (score < bestScore) {
        bestScore = score;
        bestPt = { x: pt.x, y: pt.y, breaksLOS };
      }
    }
    return bestPt;
  }

  function findSavePoint(agent, bombPt, mapDef) {
    const bldgs = (mapDef && mapDef.buildings) || [];
    const pool = Object.values((mapDef && mapDef.nodes) || {}).filter((nd) => !pointInsideAnyBuilding(nd.x, nd.y, bldgs, 8));
    if (!pool.length) return { x: agent.x < W * 0.5 ? 80 : W - 80, y: H - 65 };

    // Prefer a walkable spot far outside the C4 blast radius (> 235px) that is quick for this player to reach
    const safeFar = pool.filter((nd) => Math.hypot(nd.x - bombPt.x, nd.y - bombPt.y) >= 235);
    const candidates = safeFar.length ? safeFar : pool;
    let best = candidates[0], bestScore = Infinity;
    for (let i = 0; i < candidates.length; i++) {
      const nd = candidates[i];
      const dBomb = Math.hypot(nd.x - bombPt.x, nd.y - bombPt.y);
      const dMe = Math.hypot(nd.x - agent.x, nd.y - agent.y);
      // Penalize running directly across the bomb to reach a save spot
      const crossesBomb = segmentHitsCircle(agent.x, agent.y, nd.x, nd.y, bombPt.x, bombPt.y, 85) ? 180 : 0;
      const score = dMe * 0.65 - dBomb * 0.85 + crossesBomb;
      if (score < bestScore) {
        bestScore = score;
        best = nd;
      }
    }
    return { x: best.x, y: best.y };
  }

  function corridorRouteToPoint(agent, targetPt, siteKey, mapDefOrNodes) {
    if (mapDefOrNodes && mapDefOrNodes.buildings) {
      return findWalkablePath(agent.x, agent.y, targetPt.x, targetPt.y, mapDefOrNodes);
    }
    const nodes = mapDefOrNodes || {};
    const conn = siteKey === "A" ? nodes.connA : nodes.connB;
    const approach = siteKey === "A" ? nodes.aApproach : nodes.bApproach;
    if (conn && Math.abs(agent.x - targetPt.x) > 190 && agent.y < 240) {
      return [jitter(nodes.ctSpawn || conn, 8), jitter(conn, 6), { x: targetPt.x, y: targetPt.y }];
    }
    if (approach && agent.y > 320) {
      return [jitter(approach, 8), { x: targetPt.x, y: targetPt.y }];
    }
    if (conn && Math.abs(agent.x - targetPt.x) > 140) {
      return [jitter(conn, 6), { x: targetPt.x, y: targetPt.y }];
    }
    return [{ x: targetPt.x, y: targetPt.y }];
  }

  /* ---------- Pre-Baked Realistic Orthographic CS2 Map Renderer ---------- */

  function drawDetailedRoof(c, b, th, isBackdrop) {
    c.save();
    c.globalAlpha = isBackdrop ? 0.56 : 1;

    if (b.roof === "terracotta") {
      // Classic Italian pitched clay-tile roof (Inferno)
      const grad = c.createLinearGradient(b.x, b.y, b.x + b.w, b.y + b.h);
      grad.addColorStop(0, "#9A523E");
      grad.addColorStop(0.5, "#824232");
      grad.addColorStop(1, "#633024");
      c.fillStyle = grad;
      c.fillRect(b.x, b.y, b.w, b.h);

      const verticalRidge = b.ridge === "v" || (b.ridge !== "h" && b.h > b.w);
      c.fillStyle = "rgba(0, 0, 0, 0.22)";
      if (verticalRidge) c.fillRect(b.x + b.w * 0.5, b.y, b.w * 0.5, b.h);
      else c.fillRect(b.x, b.y + b.h * 0.5, b.w, b.h * 0.5);

      c.strokeStyle = "rgba(38, 16, 10, 0.24)";
      c.lineWidth = 1;
      if (verticalRidge) {
        for (let ty = b.y + 5; ty < b.y + b.h - 2; ty += 5.5) {
          c.beginPath(); c.moveTo(b.x + 2, ty); c.lineTo(b.x + b.w - 2, ty); c.stroke();
        }
      } else {
        for (let tx = b.x + 5; tx < b.x + b.w - 2; tx += 5.5) {
          c.beginPath(); c.moveTo(tx, b.y + 2); c.lineTo(tx, b.y + b.h - 2); c.stroke();
        }
      }

      c.strokeStyle = "#B66B53";
      c.lineWidth = 3;
      c.beginPath();
      if (verticalRidge) {
        c.moveTo(b.x + b.w * 0.5, b.y + 2);
        c.lineTo(b.x + b.w * 0.5, b.y + b.h - 2);
      } else {
        c.moveTo(b.x + 2, b.y + b.h * 0.5);
        c.lineTo(b.x + b.w - 2, b.y + b.h * 0.5);
      }
      c.stroke();

      if (b.chimney && b.w > 48 && b.h > 48) {
        const cx = b.x + b.w * 0.3;
        const cy = b.y + b.h * 0.28;
        c.fillStyle = "rgba(0,0,0,0.3)"; c.fillRect(cx + 3, cy + 3, 12, 12);
        c.fillStyle = "#C9BEA9"; c.fillRect(cx, cy, 12, 12);
        c.fillStyle = "#241E1C"; c.fillRect(cx + 3, cy + 3, 6, 6);
      }
    } else if (b.roof === "tin") {
      c.fillStyle = "#4E555E";
      c.fillRect(b.x, b.y, b.w, b.h);
      c.strokeStyle = "rgba(255,255,255,0.09)";
      c.lineWidth = 1.4;
      for (let ry = b.y + 4; ry < b.y + b.h - 2; ry += 5) {
        c.beginPath(); c.moveTo(b.x + 2, ry); c.lineTo(b.x + b.w - 2, ry); c.stroke();
      }
      c.fillStyle = "rgba(130, 74, 42, 0.22)";
      c.fillRect(b.x + 4, b.y + 4, b.w * 0.4, b.h * 0.5);
    } else if (b.roof === "parapet") {
      c.fillStyle = th.parapet;
      c.fillRect(b.x, b.y, b.w, b.h);
      c.strokeStyle = "rgba(42, 34, 24, 0.45)";
      c.lineWidth = 1.5;
      c.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
    } else {
      // North African Sandstone (Dust II) or Moroccan Stucco (Mirage) roof with thick stone parapet + recessed terrace
      const grad = c.createLinearGradient(b.x, b.y, b.x + b.w, b.y + b.h);
      grad.addColorStop(0, b.roof === "stucco" ? "#846A54" : "#706556");
      grad.addColorStop(1, b.roof === "stucco" ? "#604C3C" : "#4E463C");
      c.fillStyle = grad;
      c.fillRect(b.x, b.y, b.w, b.h);

      if (b.w >= 34 && b.h >= 34) {
        c.fillStyle = th.parapet;
        c.fillRect(b.x, b.y, b.w, 5);
        c.fillRect(b.x, b.y, 5, b.h);
        c.fillStyle = "rgba(38, 30, 22, 0.55)";
        c.fillRect(b.x, b.y + b.h - 5, b.w, 5);
        c.fillRect(b.x + b.w - 5, b.y, 5, b.h);

        c.fillStyle = "rgba(18, 15, 12, 0.24)";
        c.fillRect(b.x + 5, b.y + 5, b.w - 10, 7);
        c.fillRect(b.x + 5, b.y + 5, 7, b.h - 10);
      }

      if (b.w > 96) {
        c.fillStyle = th.parapet;
        c.fillRect(b.x + b.w * 0.52, b.y + 4, 4, b.h - 8);
      }

      if (b.rafters && b.w > 60 && b.h > 40) {
        c.strokeStyle = "rgba(56, 38, 22, 0.65)";
        c.lineWidth = 2.2;
        const rx = b.x + 12, ry = b.y + 12, rw = Math.min(46, b.w - 24), rh = Math.min(34, b.h - 24);
        for (let sx = rx; sx <= rx + rw; sx += 7) {
          c.beginPath(); c.moveTo(sx, ry); c.lineTo(sx, ry + rh); c.stroke();
        }
      }

      if (b.dome && b.w >= 64 && b.h >= 46) {
        const dx = b.x + b.w * 0.72;
        const dy = b.y + b.h * 0.52;
        const dr = Math.min(20, b.w * 0.2, b.h * 0.34);
        c.fillStyle = "rgba(15, 12, 10, 0.35)";
        c.beginPath(); c.arc(dx + 4, dy + 4, dr, 0, Math.PI * 2); c.fill();
        const dg = c.createRadialGradient(dx - dr * 0.35, dy - dr * 0.35, 2, dx, dy, dr);
        dg.addColorStop(0, "#DFD3BE");
        dg.addColorStop(0.55, "#B5A58B");
        dg.addColorStop(1, "#6C604E");
        c.fillStyle = dg;
        c.beginPath(); c.arc(dx, dy, dr, 0, Math.PI * 2); c.fill();
        c.strokeStyle = "rgba(42, 34, 24, 0.45)";
        c.lineWidth = 1.2;
        c.stroke();
      }

      if (b.awning && b.w >= 60) {
        const ax = b.x + 10, ay = b.y + b.h - 30, aw = Math.min(42, b.w - 20), ah = 18;
        c.fillStyle = "rgba(0,0,0,0.3)"; c.fillRect(ax + 3, ay + 3, aw, ah);
        c.fillStyle = b.awning; c.fillRect(ax, ay, aw, ah);
        c.strokeStyle = "rgba(255,255,255,0.28)";
        c.lineWidth = 2;
        for (let sx = ax + 5; sx < ax + aw - 2; sx += 8) {
          c.beginPath(); c.moveTo(sx, ay); c.lineTo(sx, ay + ah); c.stroke();
        }
      }
    }

    if (b.ac && b.w >= 54 && b.h >= 42) {
      const ux = b.x + 14;
      const uy = b.y + 14;
      c.fillStyle = "rgba(0,0,0,0.35)"; c.fillRect(ux + 3, uy + 3, 18, 14);
      c.fillStyle = "#B7B3AA"; c.fillRect(ux, uy, 18, 14);
      c.strokeStyle = "#484540"; c.lineWidth = 1; c.strokeRect(ux, uy, 18, 14);
      c.fillStyle = "#2E3034";
      c.beginPath(); c.arc(ux + 9, uy + 7, 4.5, 0, Math.PI * 2); c.fill();
    }

    c.strokeStyle = isBackdrop ? "rgba(218, 206, 186, 0.25)" : "rgba(244, 236, 222, 0.72)";
    c.lineWidth = isBackdrop ? 1 : 1.6;
    c.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);

    c.restore();
  }

  const IMAGE_CACHE = new Map();

  function drawCustomBgImage(c, dataUrl, fitMode, onImageReady) {
    if (!dataUrl || typeof Image === "undefined") return false;
    let img = IMAGE_CACHE.get(dataUrl);
    if (!img) {
      img = new Image();
      img.onload = () => { if (onImageReady) onImageReady(); };
      img.src = dataUrl;
      IMAGE_CACHE.set(dataUrl, img);
    }
    if (!img.complete || !img.naturalWidth) {
      if (onImageReady) img.addEventListener("load", onImageReady, { once: true });
      return false;
    }
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const scale = fitMode === "cover" ? Math.max(W / iw, H / ih) : Math.min(W / iw, H / ih);
    const dw = iw * scale, dh = ih * scale;
    const dx = (W - dw) / 2, dy = (H - dh) / 2;
    c.drawImage(img, dx, dy, dw, dh);
    return true;
  }

  function bakeSimpleRadarCanvas(mapDef, dpr, onImageReady) {
    if (typeof document === "undefined") return null;
    const off = document.createElement("canvas");
    off.width = W * dpr;
    off.height = H * dpr;
    const c = off.getContext("2d");
    c.scale(dpr, dpr);

    const th = mapDef.theme || MAPS.dust2.theme;

    // 1. Atmospheric Outer Terrain Backdrop + Surrounding Cityscape Roofs
    const bgGrad = c.createRadialGradient(W * 0.5, H * 0.5, 160, W * 0.5, H * 0.5, 480);
    bgGrad.addColorStop(0, "#1E2024");
    bgGrad.addColorStop(1, th.voidBg || "#111317");
    c.fillStyle = bgGrad;
    c.fillRect(0, 0, W, H);

    // If user uploaded a custom radar image and wants it as the pure visual layer:
    if (mapDef.customBgImage && mapDef.useCustomImageOnly !== false) {
      drawCustomBgImage(c, mapDef.customBgImage, mapDef.customImageFit || "contain", onImageReady);
      if (mapDef.showMarkersOnCustom !== false) {
        // Subtle site boundaries & A/B stamps so bomb zones stay crystal clear
        Object.entries(mapDef.sites || {}).forEach(([key, box]) => {
          c.save();
          c.setLineDash([7, 4]);
          c.strokeStyle = "rgba(220, 56, 50, 0.72)";
          c.lineWidth = 2;
          c.strokeRect(box.x, box.y, box.w, box.h);
          c.setLineDash([]);
          c.beginPath(); c.arc(box.cx, box.cy, 13, 0, Math.PI * 2);
          c.fillStyle = "rgba(22, 14, 14, 0.65)"; c.fill();
          c.lineWidth = 2; c.strokeStyle = "#E03B36"; c.stroke();
          c.fillStyle = "#F25651";
          c.font = "800 16px 'Anton', Impact, sans-serif";
          c.textAlign = "center"; c.textBaseline = "middle";
          c.fillText(key, box.cx, box.cy + 1);
          c.restore();
        });
      }
      return off;
    }

    (mapDef.backdropBuildings || []).forEach((bb) => {
      drawDetailedRoof(c, bb, th, true);
    });

    // 2. Thick Exterior Stone/Stucco Compound Perimeter Wall + Exterior Drop Shadow
    c.fillStyle = "rgba(0, 0, 0, 0.55)";
    mapDef.rooms.forEach((r) => c.fillRect(r.x + 4, r.y + 5, r.w + 4, r.h + 4));
    c.fillStyle = th.outerWall;
    mapDef.rooms.forEach((r) => c.fillRect(r.x - 4, r.y - 4, r.w + 8, r.h + 8));

    // 3. Textured Playable Ground, Cobblestones, Sand, Elevated Decks & Indoor Cutaways
    mapDef.rooms.forEach((r) => {
      if (r.tone === "indoor") c.fillStyle = th.indoor;
      else if (r.tone === "plaza") c.fillStyle = th.plaza;
      else if (r.tone === "dirt") c.fillStyle = th.dirt;
      else if (r.tone === "elevated") c.fillStyle = th.elevated;
      else c.fillStyle = th.ground;
      c.fillRect(r.x, r.y, r.w, r.h);
    });

    c.save();
    c.beginPath();
    mapDef.rooms.forEach((r) => c.rect(r.x, r.y, r.w, r.h));
    c.clip();

    // Flagstone / Cobblestone paving grid
    c.strokeStyle = mapDef.style === "inferno" ? "rgba(62, 54, 44, 0.14)" : "rgba(92, 78, 56, 0.10)";
    c.lineWidth = 1;
    const tileStep = mapDef.style === "inferno" ? 16 : 22;
    for (let x = 0; x < W; x += tileStep) {
      c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke();
    }
    for (let y = 0; y < H; y += tileStep) {
      c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke();
    }

    // Seeded multi-tone sandstone / pebble / dust drift texture
    let seed = mapDef.style === "dust2" ? 1337 : mapDef.style === "mirage" ? 4242 : 7777;
    const nextR = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let i = 0; i < 2400; i++) {
      const gx = nextR() * W;
      const gy = nextR() * H;
      const sz = 1 + nextR() * 2.8;
      c.fillStyle = nextR() > 0.52 ? "rgba(255, 249, 234, 0.16)" : "rgba(54, 44, 32, 0.11)";
      c.fillRect(gx, gy, sz, sz);
    }
    for (let i = 0; i < 55; i++) {
      const px = 60 + nextR() * (W - 120);
      const py = 40 + nextR() * (H - 80);
      const pr = 14 + nextR() * 26;
      const pg = c.createRadialGradient(px, py, 2, px, py, pr);
      pg.addColorStop(0, nextR() > 0.5 ? "rgba(138, 114, 82, 0.14)" : "rgba(246, 236, 212, 0.12)");
      pg.addColorStop(1, "rgba(0, 0, 0, 0)");
      c.fillStyle = pg;
      c.beginPath(); c.arc(px, py, pr, 0, Math.PI * 2); c.fill();
    }

    // Unified see-through architectural cutaway interiors (bright, airy, crystal-clear player visibility!)
    const indoorRooms = mapDef.rooms.filter((r) => r.tone === "indoor");
    c.fillStyle = "rgba(30, 38, 52, 0.26)";
    indoorRooms.forEach((r) => c.fillRect(r.x - 1.5, r.y - 1.5, r.w + 3, r.h + 3));
    c.fillStyle = th.indoor;
    indoorRooms.forEach((r) => c.fillRect(r.x, r.y, r.w, r.h));
    c.save();
    c.beginPath();
    indoorRooms.forEach((r) => c.rect(r.x, r.y, r.w, r.h));
    c.clip();
    // Bright translucent cutaway glass/blueprint wash so players moving inside pop unmistakably
    c.fillStyle = "rgba(244, 249, 255, 0.28)";
    c.fillRect(0, 0, W, H);
    c.strokeStyle = "rgba(255, 255, 255, 0.20)";
    c.lineWidth = 1;
    for (let ix = 0; ix < W; ix += 18) { c.beginPath(); c.moveTo(ix, 0); c.lineTo(ix, H); c.stroke(); }
    for (let iy = 0; iy < H; iy += 18) { c.beginPath(); c.moveTo(0, iy); c.lineTo(W, iy); c.stroke(); }
    // Subtle translucent cutaway skylight rafters so it reads as a see-through roof
    c.strokeStyle = "rgba(72, 86, 108, 0.14)";
    c.setLineDash([6, 6]);
    c.lineWidth = 1.2;
    for (let d = -H; d < W + H; d += 34) {
      c.beginPath(); c.moveTo(d, 0); c.lineTo(d + H, H); c.stroke();
    }
    c.setLineDash([]);
    c.restore();

    // Crisp illuminated doorway access point thresholds into enterable buildings
    (mapDef.accessPoints || []).forEach((ap) => {
      c.save();
      const x = ap.x - ap.w * 0.5;
      const y = ap.y - ap.h * 0.5;
      // Soft doorway floor mat / threshold glow
      c.fillStyle = "rgba(244, 224, 168, 0.78)";
      c.fillRect(x, y, ap.w, ap.h);
      c.strokeStyle = "rgba(38, 32, 24, 0.62)";
      c.lineWidth = 1;
      c.strokeRect(x, y, ap.w, ap.h);
      // Tiny door-jamb posts on each end of the threshold
      c.fillStyle = "#2E2822";
      if (ap.h >= ap.w) {
        c.fillRect(x - 1, y - 2, ap.w + 2, 3);
        c.fillRect(x - 1, y + ap.h - 1, ap.w + 2, 3);
      } else {
        c.fillRect(x - 2, y - 1, 3, ap.h + 2);
        c.fillRect(x + ap.w - 1, y - 1, 3, ap.h + 2);
      }
      c.restore();
    });

    // Elevated deck curb bevels (unified sunlit ledge)
    mapDef.rooms.filter((r) => r.tone === "elevated").forEach((r) => {
      c.strokeStyle = "rgba(255, 250, 238, 0.45)";
      c.lineWidth = 1.5;
      c.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
      c.fillStyle = "rgba(24, 20, 16, 0.14)";
      c.fillRect(r.x + 2, r.y + r.h - 2, r.w, 3);
      c.fillRect(r.x + r.w - 2, r.y + 2, 3, r.h);
    });

    // 4. Directional Southeast Sunlight Cast Shadows + Wall-Base Ambient Occlusion
    mapDef.buildings.forEach((b) => {
      c.fillStyle = th.shadow;
      c.beginPath();
      c.moveTo(b.x + b.w, b.y);
      c.lineTo(b.x + b.w + 16, b.y + 15);
      c.lineTo(b.x + b.w + 16, b.y + b.h + 15);
      c.lineTo(b.x + 16, b.y + b.h + 15);
      c.lineTo(b.x, b.y + b.h);
      c.closePath();
      c.fill();
      c.fillStyle = "rgba(16, 14, 12, 0.24)";
      c.fillRect(b.x - 3, b.y - 3, b.w + 6, b.h + 6);
    });

    // 5. Realistic Shaded Stairs & Concrete Ramps
    (mapDef.stairs || []).forEach((st) => {
      c.fillStyle = "rgba(44, 38, 32, 0.22)";
      c.fillRect(st.x, st.y, st.w, st.h);
      if (st.dir === "h") {
        const count = Math.max(3, Math.floor(st.h / 5.5));
        const step = st.h / count;
        for (let i = 0; i < count; i++) {
          const sy = st.y + i * step;
          c.fillStyle = i % 2 === 0 ? "rgba(242, 236, 224, 0.35)" : "rgba(56, 48, 40, 0.22)";
          c.fillRect(st.x + 1, sy, st.w - 2, step);
          c.strokeStyle = "rgba(32, 28, 24, 0.55)";
          c.lineWidth = 1.2;
          c.beginPath(); c.moveTo(st.x, sy); c.lineTo(st.x + st.w, sy); c.stroke();
        }
      } else {
        const count = Math.max(3, Math.floor(st.w / 5.5));
        const step = st.w / count;
        for (let i = 0; i < count; i++) {
          const sx = st.x + i * step;
          c.fillStyle = i % 2 === 0 ? "rgba(242, 236, 224, 0.35)" : "rgba(56, 48, 40, 0.22)";
          c.fillRect(sx, st.y + 1, step, st.h - 2);
          c.strokeStyle = "rgba(32, 28, 24, 0.55)";
          c.lineWidth = 1.2;
          c.beginPath(); c.moveTo(sx, st.y); c.lineTo(sx, st.y + st.h); c.stroke();
        }
      }
      c.strokeStyle = "rgba(44, 38, 32, 0.55)";
      c.lineWidth = 1.4;
      c.strokeRect(st.x, st.y, st.w, st.h);
    });

    // 6. Subtle Buy-Zone Chalk Outlines & Embedded CT/T Ground Crests
    Object.entries(mapDef.spawns).forEach(([side, sp]) => {
      c.save();
      c.fillStyle = side === "CT" ? "rgba(62, 138, 214, 0.12)" : "rgba(214, 168, 56, 0.14)";
      c.fillRect(sp.x, sp.y, sp.w, sp.h);
      c.setLineDash([6, 5]);
      c.strokeStyle = side === "CT" ? "rgba(96, 174, 248, 0.65)" : "rgba(232, 192, 76, 0.68)";
      c.lineWidth = 1.6;
      c.strokeRect(sp.x, sp.y, sp.w, sp.h);
      c.setLineDash([]);

      c.beginPath(); c.arc(sp.cx, sp.cy, 14, 0, Math.PI * 2);
      c.fillStyle = "rgba(20, 22, 28, 0.45)"; c.fill();
      c.lineWidth = 1.8; c.strokeStyle = side === "CT" ? "rgba(104, 184, 255, 0.8)" : "rgba(242, 208, 92, 0.8)"; c.stroke();
      c.fillStyle = side === "CT" ? "#8FD0FF" : "#F5D774";
      c.font = "800 9.5px 'Chakra Petch', sans-serif";
      c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText(side, sp.cx, sp.cy + 0.5);
      c.restore();
    });

    // 7. Authentic Spray-Painted Bomb Site Floor Boundaries (A & B)
    Object.entries(mapDef.sites).forEach(([key, box]) => {
      c.save();
      c.fillStyle = "rgba(182, 42, 38, 0.13)";
      c.fillRect(box.x, box.y, box.w, box.h);
      c.setLineDash([8, 4]);
      c.strokeStyle = "rgba(204, 52, 46, 0.82)";
      c.lineWidth = 2.2;
      c.strokeRect(box.x, box.y, box.w, box.h);
      c.setLineDash([]);
      const br = 10;
      c.strokeStyle = "#DC3D38"; c.lineWidth = 3;
      [[box.x, box.y, 1, 1], [box.x + box.w, box.y, -1, 1], [box.x, box.y + box.h, 1, -1], [box.x + box.w, box.y + box.h, -1, -1]].forEach(([cx, cy, sx, sy]) => {
        c.beginPath(); c.moveTo(cx, cy + sy * br); c.lineTo(cx, cy); c.lineTo(cx + sx * br, cy); c.stroke();
      });
      c.restore();
    });

    // 8. Angled Wooden Double Doors
    (mapDef.doors || []).forEach((dr) => {
      c.save();
      c.translate(dr.x + dr.w / 2, dr.y + dr.h / 2);
      if (dr.angle) c.rotate(dr.angle);
      c.fillStyle = "rgba(0,0,0,0.35)"; c.fillRect(-dr.w / 2 + 2, -dr.h / 2 + 2, dr.w, dr.h);
      c.fillStyle = "#7D5838"; c.fillRect(-dr.w / 2, -dr.h / 2, dr.w, dr.h);
      c.strokeStyle = "#2E1E12"; c.lineWidth = 1.2; c.strokeRect(-dr.w / 2, -dr.h / 2, dr.w, dr.h);
      c.restore();
    });

    // 9. Realistic Top-Down Landmarks & Tactical Props
    (mapDef.props || []).forEach((pr) => {
      c.save();
      if (pr.type === "carpet") {
        c.fillStyle = "#8C2C2A";
        c.fillRect(pr.x, pr.y, pr.w, pr.h);
        c.strokeStyle = "#D6A856";
        c.lineWidth = 1.5;
        c.strokeRect(pr.x + 3, pr.y + 3, pr.w - 6, pr.h - 6);
      } else if (pr.type === "fountain") {
        c.fillStyle = "rgba(18, 16, 14, 0.34)";
        c.beginPath(); c.arc(pr.x + 4, pr.y + 4, pr.r + 2, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#D8CFC0";
        c.beginPath(); c.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2); c.fill();
        c.strokeStyle = "#6E6558"; c.lineWidth = 1.5; c.stroke();
        const wg = c.createRadialGradient(pr.x - 4, pr.y - 4, 2, pr.x, pr.y, pr.r - 4);
        wg.addColorStop(0, "#7EC7D6");
        wg.addColorStop(0.65, "#3E8FA4");
        wg.addColorStop(1, "#255B6E");
        c.fillStyle = wg;
        c.beginPath(); c.arc(pr.x, pr.y, pr.r - 4.5, 0, Math.PI * 2); c.fill();
        c.strokeStyle = "rgba(218, 248, 255, 0.45)";
        c.lineWidth = 1;
        c.beginPath(); c.arc(pr.x, pr.y, pr.r - 9, 0, Math.PI * 2); c.stroke();
        c.fillStyle = "#E4DCCD";
        c.beginPath(); c.arc(pr.x, pr.y, 6, 0, Math.PI * 2); c.fill();
        c.strokeStyle = "#6C6458"; c.stroke();
      } else if (pr.type === "car" || pr.type === "van") {
        c.translate(pr.x + pr.w / 2, pr.y + pr.h / 2);
        c.rotate(pr.angle || 0);
        const hw = pr.w / 2, hh = pr.h / 2;
        c.fillStyle = "rgba(14, 14, 16, 0.42)";
        if (c.roundRect) { c.beginPath(); c.roundRect(-hw + 3, -hh + 4, pr.w, pr.h, 5); c.fill(); }
        else c.fillRect(-hw + 3, -hh + 4, pr.w, pr.h);
        const cg = c.createLinearGradient(-hw, -hh, hw, hh);
        cg.addColorStop(0, pr.color || "#8E99A6");
        cg.addColorStop(1, "#495059");
        c.fillStyle = cg;
        if (c.roundRect) { c.beginPath(); c.roundRect(-hw, -hh, pr.w, pr.h, 4.5); c.fill(); c.strokeStyle = "#1E2228"; c.lineWidth = 1.3; c.stroke(); }
        else { c.fillRect(-hw, -hh, pr.w, pr.h); c.strokeStyle = "#1E2228"; c.lineWidth = 1.3; c.strokeRect(-hw, -hh, pr.w, pr.h); }
        const vertical = pr.h >= pr.w;
        c.fillStyle = "#222C38";
        if (vertical) {
          c.fillRect(-hw + 3, -hh + 6, pr.w - 6, pr.h * 0.22);
          c.fillRect(-hw + 3, hh - 9, pr.w - 6, pr.h * 0.15);
          c.fillStyle = "rgba(255, 255, 255, 0.22)";
          c.fillRect(-hw + 3.5, -hh + pr.h * 0.32, pr.w - 7, pr.h * 0.36);
        } else {
          c.fillRect(-hw + 6, -hh + 3, pr.w * 0.22, pr.h - 6);
          c.fillRect(hw - 9, -hh + 3, pr.w * 0.15, pr.h - 6);
          c.fillStyle = "rgba(255, 255, 255, 0.22)";
          c.fillRect(-hw + pr.w * 0.32, -hh + 3.5, pr.w * 0.36, pr.h - 7);
        }
      } else if (pr.type === "container") {
        c.fillStyle = "rgba(0,0,0,0.42)"; c.fillRect(pr.x + 4, pr.y + 4, pr.w, pr.h);
        const cg = c.createLinearGradient(pr.x, pr.y, pr.x + pr.w, pr.y + pr.h);
        cg.addColorStop(0, "#4B7CB0");
        cg.addColorStop(1, "#2A4D73");
        c.fillStyle = cg; c.fillRect(pr.x, pr.y, pr.w, pr.h);
        c.strokeStyle = "rgba(255,255,255,0.18)"; c.lineWidth = 1.4;
        for (let cy = pr.y + 4; cy < pr.y + pr.h - 2; cy += 4.5) {
          c.beginPath(); c.moveTo(pr.x + 2, cy); c.lineTo(pr.x + pr.w - 2, cy); c.stroke();
        }
        c.strokeStyle = "#162A40"; c.lineWidth = 1.6; c.strokeRect(pr.x, pr.y, pr.w, pr.h);
      } else if (pr.type === "milcrate") {
        c.fillStyle = "rgba(0,0,0,0.38)"; c.fillRect(pr.x + 3, pr.y + 3, pr.w, pr.h);
        c.fillStyle = "#5A6547"; c.fillRect(pr.x, pr.y, pr.w, pr.h);
        c.fillStyle = "rgba(255,255,255,0.12)"; c.fillRect(pr.x + 2, pr.y + 2, pr.w - 4, pr.h * 0.4);
        c.strokeStyle = "#2A3020"; c.lineWidth = 1.4; c.strokeRect(pr.x, pr.y, pr.w, pr.h);
        c.strokeStyle = "#3E4730"; c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(pr.x + 4, pr.y); c.lineTo(pr.x + 4, pr.y + pr.h); c.moveTo(pr.x + pr.w - 4, pr.y); c.lineTo(pr.x + pr.w - 4, pr.y + pr.h); c.stroke();
      } else if (pr.type === "booth") {
        c.fillStyle = "rgba(0,0,0,0.38)"; c.fillRect(pr.x + 4, pr.y + 4, pr.w, pr.h);
        c.fillStyle = "#5F6C75"; c.fillRect(pr.x, pr.y, pr.w, pr.h);
        c.strokeStyle = "#CBD2D6"; c.lineWidth = 2; c.strokeRect(pr.x + 2, pr.y + 2, pr.w - 4, pr.h - 4);
      } else if (pr.type === "awning") {
        c.fillStyle = "rgba(0,0,0,0.3)"; c.fillRect(pr.x + 3, pr.y + 3, pr.w, pr.h);
        c.fillStyle = pr.color || "#7B6148"; c.fillRect(pr.x, pr.y, pr.w, pr.h);
        c.strokeStyle = "rgba(255,255,255,0.22)"; c.lineWidth = 2;
        for (let sx = pr.x + 5; sx < pr.x + pr.w - 2; sx += 7) {
          c.beginPath(); c.moveTo(sx, pr.y); c.lineTo(sx, pr.y + pr.h); c.stroke();
        }
        c.strokeStyle = "rgba(30,22,16,0.5)"; c.lineWidth = 1.2; c.strokeRect(pr.x, pr.y, pr.w, pr.h);
      } else if (pr.type === "barrels") {
        [[0, 0, "#506478"], [11, 4, "#8A4C3E"], [4, 12, "#626E58"]].forEach(([ox, oy, col]) => {
          c.fillStyle = "rgba(0,0,0,0.35)"; c.beginPath(); c.arc(pr.x + ox + 2, pr.y + oy + 2, 5.5, 0, Math.PI * 2); c.fill();
          c.fillStyle = col; c.beginPath(); c.arc(pr.x + ox, pr.y + oy, 5.5, 0, Math.PI * 2); c.fill();
          c.strokeStyle = "#1E2226"; c.lineWidth = 1; c.stroke();
        });
      } else if (pr.type === "sandbags") {
        c.fillStyle = "rgba(0,0,0,0.32)"; c.fillRect(pr.x + 2, pr.y + 2, pr.w, pr.h);
        for (let bx = pr.x; bx < pr.x + pr.w - 4; bx += 7) {
          c.fillStyle = "#B8A582"; c.fillRect(bx, pr.y, 6.5, 6.5);
          c.strokeStyle = "#63563F"; c.lineWidth = 0.8; c.strokeRect(bx, pr.y, 6.5, 6.5);
          c.fillStyle = "#A99572"; c.fillRect(bx + 2, pr.y + 6, 6.5, 6.5);
          c.strokeRect(bx + 2, pr.y + 6, 6.5, 6.5);
        }
      } else if (pr.type === "pillar") {
        c.fillStyle = "rgba(0,0,0,0.35)"; c.beginPath(); c.arc(pr.x + 2, pr.y + 2, pr.r, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#B9AE9A"; c.beginPath(); c.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2); c.fill();
        c.strokeStyle = "#4A4238"; c.lineWidth = 1.2; c.stroke();
      } else if (pr.type === "palm") {
        c.fillStyle = "rgba(18, 22, 16, 0.30)";
        c.beginPath(); c.arc(pr.x + 5, pr.y + 5, pr.r * 0.9, 0, Math.PI * 2); c.fill();
        for (let k = 0; k < 7; k++) {
          const ang = (k / 7) * Math.PI * 2 + 0.3;
          c.save(); c.translate(pr.x, pr.y); c.rotate(ang);
          c.fillStyle = k % 2 === 0 ? "#4D733D" : "#628B4E";
          c.beginPath(); c.ellipse(pr.r * 0.52, 0, pr.r * 0.56, pr.r * 0.19, 0, 0, Math.PI * 2); c.fill();
          c.restore();
        }
        c.fillStyle = "#7EA665"; c.beginPath(); c.arc(pr.x, pr.y, 3.5, 0, Math.PI * 2); c.fill();
      } else if (pr.type === "tree") {
        c.fillStyle = "rgba(18, 22, 16, 0.34)";
        c.beginPath(); c.arc(pr.x + 5, pr.y + 5, pr.r, 0, Math.PI * 2); c.fill();
        const tg = c.createRadialGradient(pr.x - pr.r * 0.3, pr.y - pr.r * 0.3, 2, pr.x, pr.y, pr.r);
        tg.addColorStop(0, "#75945A");
        tg.addColorStop(0.65, "#4E6B3C");
        tg.addColorStop(1, "#324726");
        c.fillStyle = tg;
        c.beginPath(); c.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2); c.fill();
        c.strokeStyle = "rgba(28, 42, 22, 0.55)"; c.lineWidth = 1; c.stroke();
      } else {
        c.fillStyle = "rgba(0,0,0,0.38)"; c.fillRect(pr.x + 3, pr.y + 3, pr.w, pr.h);
        const wg = c.createLinearGradient(pr.x, pr.y, pr.x + pr.w, pr.y + pr.h);
        wg.addColorStop(0, "#A98052");
        wg.addColorStop(1, "#7B5934");
        c.fillStyle = wg; c.fillRect(pr.x, pr.y, pr.w, pr.h);
        c.strokeStyle = "#3E2B16"; c.lineWidth = 1.4; c.strokeRect(pr.x, pr.y, pr.w, pr.h);
        c.beginPath();
        c.moveTo(pr.x + 2, pr.y + 2); c.lineTo(pr.x + pr.w - 2, pr.y + pr.h - 2);
        c.moveTo(pr.x + pr.w - 2, pr.y + 2); c.lineTo(pr.x + 2, pr.y + pr.h - 2);
        c.stroke();
      }
      c.restore();
    });

    // Site A / B Crisp Crimson Stencil Medallions
    Object.entries(mapDef.sites).forEach(([key, box]) => {
      c.save();
      c.beginPath(); c.arc(box.cx, box.cy, 15, 0, Math.PI * 2);
      c.fillStyle = "rgba(24, 14, 14, 0.68)"; c.fill();
      c.lineWidth = 2.4; c.strokeStyle = "#E03B36"; c.stroke();
      c.fillStyle = "#F25651";
      c.font = "800 19px 'Anton', Impact, sans-serif";
      c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText(key, box.cx, box.cy + 1);
      c.restore();
    });

    c.restore(); // End playable ground clip

    // 10. Solid Detailed Architectural Rooftops
    mapDef.buildings.forEach((b) => {
      drawDetailedRoof(c, b, th, false);
    });

    // 11. Subtle Crisp CS2 Broadcast Callout Typography
    mapDef.callouts.forEach((co) => {
      c.save();
      c.translate(co.x, co.y);
      if (co.rot) c.rotate(co.rot);
      c.font = co.big ? "800 11.5px 'Space Grotesk', sans-serif" : "700 9.5px 'Space Grotesk', sans-serif";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.lineJoin = "round";
      c.miterLimit = 2;
      c.lineWidth = 3;
      c.strokeStyle = "rgba(18, 16, 14, 0.80)";
      c.strokeText(co.text, 0, 0);
      c.fillStyle = "rgba(248, 244, 234, 0.92)";
      c.fillText(co.text, 0, 0);
      c.restore();
    });

    return off;
  }

  /* ---------- Live Tactical Match Simulator ---------- */

  class LiveTacticalMatch {
    constructor(context, callbacks) {
      this.ctx = context;
      this.cb = callbacks || {};
      this.mapDef = MAPS[context.map.layout] || MAPS.dust;

      this.controlMode = context.controlMode || (context.isSoloPug ? "solo" : "captain");
      this.isTeamCaptain = this.controlMode === "captain";
      this.rankTier = context.aiRankTier ?? 0;
      this.aiProfile = RANK_PROFILES[this.rankTier] || RANK_PROFILES[0];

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
      this.autoBuy = false;

      this.myLossStreak = 0;
      this.oppLossStreak = 0;

      this.loadouts = {};
      [...context.friendlyRoster, ...context.enemyRoster].forEach((p) => {
        this.loadouts[p.id] = { money: 800, weapon: "pistol", armor: false, util: false };
      });

      this.pugPlans = [];
      this.commsLine = "";
      this.lastHitSite = null;
      this.oppHistory = [];
      this.playerLaneHistory = [];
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
      this.roundHistory = [];
      this.heatmapEvents = [];
      this.showHeatmap = false;
      this.paused = false;
      this.timeoutsLeft = 2;
      this.timeoutRoundsLeft = 0;
      this.inOvertime = false;
      this.otTarget = 16;
      this.myBuyCall = "PISTOL";
      this.oppBuyCall = "PISTOL";
      this.casterLine = `Pistol Round! ${context.map.name} (${context.rankLabel || "Local"}) — Buy gear & call your play.`;
      this.roundBanner = "";

      this.agents = [];
      this.droppedGuns = [];
      this.nades = [];
      this.smokes = [];
      this.flashes = [];
      this.molotovs = [];
      this.explosions = [];
      this.tracers = [];
      this.sparks = [];
      this.popups = [];
      this.deaths = [];
      this.spottedSite = null;
      this.spottedClock = 0;
      this.armedNade = null;
      this.fogOfWar = false;
      this.bomb = { state: "carried", x: 0, y: 0, site: null, timer: 0, maxTimer: 9.5, plantProg: 0, defuseProg: 0, defuserId: null, carrierId: null };
      this.roundClock = 0;
      this.rafId = null;
      this.lastTs = 0;
      this.canvas = null;
      this.bakedMap = null;
      this.bakedDpr = 0;
      this.autoTimer = null;

      this._aiBuyAll();
      this._rollRoundTeamIntent();
      this._setupPreviewAgents();
    }

    /* ---------- Buy Menu & Team-Synced Economy ---------- */
    getMyLoadout() { return this.loadouts["me"]; }

    buyForMe(itemKey) {
      if (this.phase !== "pre_round") return;
      const ld = this.loadouts["me"];
      if (itemKey === "armor") {
        if (ld.armor || ld.money < ARMOR_COST) return;
        ld.money -= ARMOR_COST; ld.armor = true;
      } else if (itemKey === "util") {
        if (ld.util || ld.money < UTIL_COST) return;
        ld.money -= UTIL_COST; ld.util = true;
      } else if (WEAPONS[itemKey]) {
        const w = WEAPONS[itemKey];
        if (ld.weapon === itemKey || ld.money < w.cost) return;
        ld.money -= w.cost; ld.weapon = itemKey;
      }
      if (global.TacticalSFX) global.TacticalSFX.pickup();
      this._setupPreviewAgents();
      this.draw();
      this.cb.onUpdate?.();
      this.cb.onFeedUpdate?.();
    }

    dropRifleToTeammate() {
      if (this.phase !== "pre_round") return false;
      const myLd = this.loadouts["me"];
      if (!myLd || myLd.money < WEAPONS.rifle.cost) return false;
      const needy = this.ctx.friendlyRoster.find((p) => !p.isMe && (this.loadouts[p.id]?.weapon === "pistol" || this.loadouts[p.id]?.weapon === "deagle"));
      if (!needy) return false;
      myLd.money -= WEAPONS.rifle.cost;
      this.loadouts[needy.id].weapon = "rifle";
      if (global.TacticalSFX) global.TacticalSFX.pickup();
      this.casterLine = `${this.ctx.friendlyRoster[0].handle} drops a Rifle to ${needy.handle}!`;
      this._setupPreviewAgents();
      this.draw();
      this.cb.onUpdate?.();
      this.cb.onFeedUpdate?.();
      return true;
    }

    requestDropForMe() {
      if (this.phase !== "pre_round") return false;
      const myLd = this.loadouts["me"];
      if (!myLd || (myLd.weapon !== "pistol" && myLd.weapon !== "deagle")) return false;
      const donor = this.ctx.friendlyRoster.find((p) => !p.isMe && (this.loadouts[p.id]?.money || 0) >= 4800 && (this.loadouts[p.id]?.weapon === "rifle" || this.loadouts[p.id]?.weapon === "awp"));
      if (!donor) return false;
      this.loadouts[donor.id].money -= WEAPONS.rifle.cost;
      myLd.weapon = "rifle";
      if (global.TacticalSFX) global.TacticalSFX.pickup();
      this.casterLine = `${donor.handle} buys and drops a Rifle for ${this.ctx.friendlyRoster[0].handle}!`;
      this._setupPreviewAgents();
      this.draw();
      this.cb.onUpdate?.();
      this.cb.onFeedUpdate?.();
      return true;
    }

    toggleAutoBuy() {
      this.autoBuy = !this.autoBuy;
      if (this.autoBuy && this.phase === "pre_round") {
        this._autoBuyForPlayer(this.ctx.friendlyRoster[0], true, this.myBuyCall);
        this._setupPreviewAgents();
        this.draw();
      }
      this.cb.onUpdate?.();
      this.cb.onFeedUpdate?.();
    }

    _computeTeamBuyCall(roster) {
      if (this.round === 1 || this.round === 13) return "PISTOL";
      const avgMoney = roster.reduce((acc, p) => {
        const ld = this.loadouts[p.id];
        if (!ld) return acc;
        const gearVal = (WEAPONS[ld.weapon]?.cost || 0) + (ld.armor ? ARMOR_COST : 0);
        return acc + ld.money + gearVal;
      }, 0) / Math.max(1, roster.length);
      if (avgMoney >= 3850) return "FULL BUY";
      if (avgMoney >= 2550) return "FORCE BUY";
      return "TEAM ECO";
    }

    _autoBuyForPlayer(playerObj, isSmart = false, teamBuyCall = "FULL BUY") {
      const ld = this.loadouts[playerObj.id];
      if (!ld) return;
      const isPistol = this.round === 1 || this.round === 13;
      if (isPistol) {
        if (ld.money >= 700 && (playerObj.role === "AWPer" || Math.random() < 0.35)) { ld.money -= 700; ld.weapon = "deagle"; }
        else if (ld.money >= UTIL_COST && !ld.util) { ld.money -= UTIL_COST; ld.util = true; }
        return;
      }
      const needArmorCost = ld.armor ? 0 : ARMOR_COST;
      const disciplined = isSmart || Math.random() < this.aiProfile.ecoDiscipline;

      // Sync with team-wide ECO call so teammates save together for next round's Full Buy!
      if (teamBuyCall === "TEAM ECO" && disciplined && ld.weapon === "pistol") {
        if (ld.money >= 2400 && !ld.util) { ld.money -= UTIL_COST; ld.util = true; }
        else if (ld.money >= 2200) { ld.money -= WEAPONS.deagle.cost; ld.weapon = "deagle"; }
        return;
      }
      if (disciplined && ld.weapon === "pistol" && ld.money < WEAPONS.smg.cost + needArmorCost && ld.money > 1400) {
        if (ld.money >= 2100 && !ld.util) { ld.money -= UTIL_COST; ld.util = true; }
        return;
      }
      // Always pair Rifles/AWPs with Armor so AI doesn't glass-cannon with 0 AP!
      if (ld.weapon === "pistol" || ld.weapon === "deagle" || ld.weapon === "smg") {
        if (playerObj.role === "AWPer" && ld.money >= WEAPONS.awp.cost + needArmorCost) {
          ld.money -= WEAPONS.awp.cost; ld.weapon = "awp";
        } else if (ld.money >= WEAPONS.rifle.cost + needArmorCost) {
          ld.money -= WEAPONS.rifle.cost; ld.weapon = "rifle";
        } else if (ld.money >= WEAPONS.smg.cost + needArmorCost && ld.weapon !== "smg") {
          ld.money -= WEAPONS.smg.cost; ld.weapon = "smg";
        } else if (ld.money >= WEAPONS.rifle.cost && !disciplined) {
          ld.money -= WEAPONS.rifle.cost; ld.weapon = "rifle";
        } else if (ld.money >= WEAPONS.deagle.cost && ld.weapon === "pistol" && (!disciplined || ld.money >= 1600)) {
          ld.money -= WEAPONS.deagle.cost; ld.weapon = "deagle";
        }
      }
      if (!ld.armor && ld.money >= ARMOR_COST) { ld.money -= ARMOR_COST; ld.armor = true; }
      if (!ld.util && ld.money >= UTIL_COST && (isSmart || Math.random() < 0.72)) { ld.money -= UTIL_COST; ld.util = true; }
    }

    _aiBuyAll() {
      this.myBuyCall = this._computeTeamBuyCall(this.ctx.friendlyRoster);
      this.oppBuyCall = this._computeTeamBuyCall(this.ctx.enemyRoster);
      this.ctx.friendlyRoster.forEach((p) => {
        if (p.isMe && !this.autoBuy) return;
        this._autoBuyForPlayer(p, p.isMe, this.myBuyCall);
      });
      this.ctx.enemyRoster.forEach((p) => {
        this._autoBuyForPlayer(p, false, this.oppBuyCall);
      });
      // Rich AI teammates automatically drop a Rifle to a broke teammate on Full Buy!
      [this.ctx.friendlyRoster, this.ctx.enemyRoster].forEach((roster) => {
        const donor = roster.find((p) => !p.isMe && (this.loadouts[p.id]?.money || 0) >= 5400 && (this.loadouts[p.id]?.weapon === "rifle" || this.loadouts[p.id]?.weapon === "awp"));
        const needy = roster.find((p) => !p.isMe && (this.loadouts[p.id]?.weapon === "pistol" || this.loadouts[p.id]?.weapon === "deagle"));
        if (donor && needy) {
          this.loadouts[donor.id].money -= WEAPONS.rifle.cost;
          this.loadouts[needy.id].weapon = "rifle";
        }
      });
    }

    _awardRoundEconomy(myWon, bombPlanted) {
      const clampM = (m) => Math.min(16000, Math.max(0, m));
      if (myWon) { this.myLossStreak = 0; this.oppLossStreak = Math.min(4, this.oppLossStreak + 1); }
      else { this.oppLossStreak = 0; this.myLossStreak = Math.min(4, this.myLossStreak + 1); }
      const myBonus = myWon ? 3250 : 1400 + this.myLossStreak * 500 + (bombPlanted && this.mySide === "T" ? 800 : 0);
      const oppBonus = !myWon ? 3250 : 1400 + this.oppLossStreak * 500 + (bombPlanted && this.mySide === "CT" ? 800 : 0);
      this.agents.forEach((a) => {
        const ld = this.loadouts[a.id];
        if (!ld) return;
        ld.money = clampM(ld.money + (a.team === "my" ? myBonus : oppBonus));
        if (!a.alive) { ld.weapon = "pistol"; ld.armor = false; ld.util = false; }
      });
    }

    /* ---------- Controls ---------- */
    getCurrentTactic() { return this.mySide === "T" ? this.selectedTTactic : this.selectedCTTactic; }
    setTeamTactic(key) {
      if (!this.isTeamCaptain) return;
      if (this.mySide === "T") this.selectedTTactic = key; else this.selectedCTTactic = key;
      if (this.phase === "pre_round") { this._setupPreviewAgents(); this.draw(); }
      this.cb.onUpdate?.();
    }
    setMyLane(lane) {
      this.myLane = lane;
      if (this.phase === "pre_round") { this._setupPreviewAgents(); this.draw(); }
      else if (this.phase === "live") this.rotateMyPlayer(lane);
      this.cb.onUpdate?.();
    }
    rotateMyPlayer(lane) {
      const me = this.agents.find((a) => a.isMe && a.alive);
      if (!me) return;
      const nodes = this.mapDef.nodes;
      if (lane === "A" || lane === "B") me.path = corridorRouteToPoint(me, lane === "A" ? nodes.aSite : nodes.bSite, lane, this.mapDef);
      else me.path = findWalkablePath(me.x, me.y, (lane === "MID" ? nodes.mid : nodes.connB).x, (lane === "MID" ? nodes.mid : nodes.connB).y, this.mapDef);
      me.pathIdx = 0;
      me.saving = false;
      me.coverTimer = 0;
      this.casterLine = `${me.handle} rotates toward ${lane}!`;
      this.cb.onFeedUpdate?.();
    }
    moveMyPlayerToPoint(x, y, queueAppend = false) {
      if (this.phase === "pre_round") {
        // Left = B Site, Center = Mid, Right = Long A!
        if (x < 250) this.setMyLane("B");
        else if (x > 500) this.setMyLane("A");
        else this.setMyLane("MID");
        return;
      }
      if (this.phase !== "live") return;
      const me = this.agents.find((a) => a.isMe && a.alive);
      if (!me) return;
      const probe = { x, y };
      keepInsideMap(probe, this.mapDef, 11);
      if (queueAppend && me.pathIdx < me.path.length) {
        const lastWp = me.path[me.path.length - 1];
        const seg = findWalkablePath(lastWp.x, lastWp.y, probe.x, probe.y, this.mapDef);
        me.path = [...me.path, ...seg];
        this.casterLine = `${me.handle} queues chained waypoint!`;
      } else {
        me.path = findWalkablePath(me.x, me.y, probe.x, probe.y, this.mapDef);
        me.pathIdx = 0;
        this.casterLine = `${me.handle} repositions on the radar.`;
      }
      me.saving = false;
      me.coverTimer = 0;
      me.coverGoal = null;
      this.flashes.push({ x: probe.x, y: probe.y, r: 4, life: 0.35, maxLife: 0.35, color: queueAppend ? "#58D1EB" : "#C5D65C" });
      this.cb.onFeedUpdate?.();
    }
    setMyLiveOrder(order) {
      if (this.phase !== "live") return;
      const me = this.agents.find((a) => a.isMe && a.alive);
      if (!me) return;
      if (order === "hold") {
        me.path = [];
        me.pathIdx = 0;
        me.saving = false;
        me.coverTimer = 0;
        me.coverGoal = null;
        this.casterLine = `${me.handle} stops and holds the angle!`;
      } else if (order === "cover") {
        const nearestOpp = this.agents
          .filter((e) => e.alive && e.team !== me.team)
          .sort((u, v) => Math.hypot(u.x - me.x, u.y - me.y) - Math.hypot(v.x - me.x, v.y - me.y))[0];
        const cov = nearestOpp ? findNearestCoverPoint(me, nearestOpp, this.mapDef, this.smokes, this.molotovs) : null;
        if (cov) {
          me.coverGoal = cov;
          me.coverTimer = 2.2;
          me.saving = false;
          this.casterLine = `${me.handle} ducks behind cover!`;
        } else {
          this.casterLine = `${me.handle} holds tight — no closer cover found.`;
        }
      } else if (order === "save") {
        me.saving = true;
        me.coverTimer = 0;
        me.coverGoal = null;
        const danger = this.bomb.state === "planted" ? this.bomb : this.mapDef.nodes.mid;
        const savePt = findSavePoint(me, danger, this.mapDef);
        me.path = findWalkablePath(me.x, me.y, savePt.x, savePt.y, this.mapDef);
        me.pathIdx = 0;
        this.casterLine = `${me.handle} falls back to SAVE the ${(WEAPONS[me.weapon] || WEAPONS.pistol).name}!`;
      }
      this.cb.onFeedUpdate?.();
    }
    togglePause() {
      if (this.phase !== "live") return;
      this.paused = !this.paused;
      if (!this.paused) {
        this.lastTs = performance.now();
        this._loop(this.lastTs);
      } else if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
        this.draw();
      }
      this.cb.onUpdate?.();
    }
    callTimeout() {
      if (this.timeoutsLeft <= 0 || this.phase === "match_end") return false;
      this.timeoutsLeft -= 1;
      this.timeoutRoundsLeft = 2;
      this.playerLaneHistory = []; // Breaks opponent anti-strat reads!
      this.casterLine = `TACTICAL TIMEOUT! ${this.ctx.myTeamName} resets tempo & breaks enemy reads (+2 rounds buff, ${this.timeoutsLeft} left).`;
      this._pushFeed(`TIMEOUT CALLED (${this.timeoutsLeft} left)`, "my");
      this.cb.onUpdate?.();
      this.cb.onFeedUpdate?.();
      return true;
    }
    toggleHeatmap() {
      this.showHeatmap = !this.showHeatmap;
      this.draw();
      this.cb.onUpdate?.();
    }
    armNade(type) {
      if (this.phase !== "live") return;
      const me = this.agents.find((a) => a.isMe && a.alive);
      if (!me || !me.inv || (me.inv[type] || 0) <= 0) return;
      this.armedNade = this.armedNade === type ? null : type;
      this.cb.onUpdate?.();
    }
    toggleFogOfWar() {
      this.fogOfWar = !this.fogOfWar;
      this.draw();
      this.cb.onUpdate?.();
    }
    throwNade(agent, type, tx, ty, delay = 0) {
      if (!agent || !agent.alive || !agent.inv || (agent.inv[type] || 0) <= 0) return false;
      const dist = Math.hypot(tx - agent.x, ty - agent.y);
      const maxThrow = 340;
      let fx = tx, fy = ty;
      if (dist > maxThrow) {
        fx = agent.x + ((tx - agent.x) / dist) * maxThrow;
        fy = agent.y + ((ty - agent.y) / dist) * maxThrow;
      }
      agent.inv[type] -= 1;
      agent.nadeCd = 1.6;
      const dur = Math.max(0.45, Math.min(1.05, Math.hypot(fx - agent.x, fy - agent.y) / 300));
      this.nades.push({
        sx: agent.x, sy: agent.y, tx: fx, ty: fy,
        t: -delay, dur, type,
        ownerId: agent.id, ownerHandle: agent.handle, ownerTeam: agent.team, ownerSide: agent.side,
      });
      return true;
    }
    setPersonalStyle(key) { this.personalStyle = key; this.cb.onUpdate?.(); }
    setSpeed(mult) { this.speed = mult; this.cb.onUpdate?.(); }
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
          const gx = ((e.clientX - rect.left) / rect.width) * W;
          const gy = ((e.clientY - rect.top) / rect.height) * H;
          if (this.armedNade && this.phase === "live") {
            const me = this.agents.find((a) => a.isMe && a.alive);
            if (me && this.throwNade(me, this.armedNade, gx, gy, 0)) {
              const label = { smoke: "Smoke", flash: "Flashbang", he: "HE Frag", molly: "Molotov" }[this.armedNade] || "Grenade";
              this.casterLine = `${me.handle} throws a ${label}!`;
              this.armedNade = null;
              this.cb.onUpdate?.();
              this.cb.onFeedUpdate?.();
              return;
            }
            this.armedNade = null;
            this.cb.onUpdate?.();
          }
          this.moveMyPlayerToPoint(gx, gy, e.shiftKey);
        };
        canvasEl.oncontextmenu = (e) => {
          e.preventDefault();
          if (this.phase !== "live") return;
          const rect = canvasEl.getBoundingClientRect();
          const gx = ((e.clientX - rect.left) / rect.width) * W;
          const gy = ((e.clientY - rect.top) / rect.height) * H;
          this.moveMyPlayerToPoint(gx, gy, true);
        };
      }
      this.draw();
    }
    destroy() {
      if (this.rafId) cancelAnimationFrame(this.rafId);
      if (this.autoTimer) clearTimeout(this.autoTimer);
      this.rafId = null; this.autoTimer = null;
    }

    _rollRoundTeamIntent() {
      if (this.controlMode === "captain") { this.commsLine = ""; return; }
      if (this.controlMode === "joined_team") {
        const pool = this.mySide === "T" ? TEAM_T_TACTICS : TEAM_CT_TACTICS;
        const chosen = pool[Math.floor(Math.random() * pool.length)];
        this.iglCalledTactic = chosen.key;
        const igl = this.ctx.iglHandle || this.ctx.friendlyRoster[1]?.handle || "IGL";
        this.commsLine = `[IGL ${igl}]: "Calling ${chosen.label} — ${chosen.desc}. Buy up & play your lane!"`;
        return;
      }
      const lanes = ["A", "MID", "B", "LURK"];
      const drift = lanes[Math.floor(Math.random() * 3)];
      this.pugPlans = this.ctx.friendlyRoster.map((p) => {
        if (p.isMe || !p.isPug) return this.myLane;
        return Math.random() < 0.55 ? drift : lanes[Math.floor(Math.random() * lanes.length)];
      });
      const speaker = this.ctx.friendlyRoster.find((p) => p.isPug) || this.ctx.friendlyRoster[1];
      const pool = this.mySide === "T" ? PUG_CHATTER_T : PUG_CHATTER_CT;
      this.commsLine = speaker ? `[VOICE ${speaker.handle}]: "${pool[Math.floor(Math.random() * pool.length)]}"` : "";
    }

    _pickAdaptiveOppTactic() {
      const oppSide = this.mySide === "T" ? "CT" : "T";
      const pool = oppSide === "T" ? TEAM_T_TACTICS : TEAM_CT_TACTICS;
      const last1 = this.oppHistory[this.oppHistory.length - 1] || null;
      const last2 = this.oppHistory[this.oppHistory.length - 2] || null;

      // Track player's preferred lane to dynamically anti-strat repetitive plays!
      const curPlayerLane = this.controlMode === "captain"
        ? (this.getCurrentTactic().includes("a") ? "A" : this.getCurrentTactic().includes("b") ? "B" : "MID")
        : this.myLane;
      this.playerLaneHistory.push(curPlayerLane);
      if (this.playerLaneHistory.length > 4) this.playerLaneHistory.shift();
      const recentA = this.playerLaneHistory.slice(-2).filter((x) => x === "A").length >= 2;
      const recentB = this.playerLaneHistory.slice(-2).filter((x) => x === "B").length >= 2;
      const recentMid = this.playerLaneHistory.slice(-2).filter((x) => x === "MID").length >= 2;

      // Check opponent economy (force/eco rounds trigger aggressive stacks or fast contact rushes!)
      const oppLoadouts = this.ctx.enemyRoster.map((e) => this.loadouts[e.id]).filter(Boolean);
      const lowBuyCount = oppLoadouts.filter((ld) => ld.weapon === "pistol" || ld.weapon === "deagle").length;
      const isOppEco = this.round !== 1 && this.round !== 13 && lowBuyCount >= 3;

      let candidates = pool.filter((t) => t.key !== last1);
      if (candidates.length > 2 && last2) {
        const fresher = candidates.filter((t) => t.key !== last2);
        if (fresher.length >= 2) candidates = fresher;
      }

      let chosen = null;
      if (isOppEco) {
        if (oppSide === "CT") {
          const ecoOpts = ["stack_a", "stack_b", "push_a", "push_b", "house_trap"].filter((k) => k !== last1);
          chosen = ecoOpts[Math.floor(Math.random() * ecoOpts.length)];
        } else {
          const ecoOpts = ["eco_save", "house_exec", "fast_a", "b_split"].filter((k) => k !== last1);
          chosen = ecoOpts[Math.floor(Math.random() * ecoOpts.length)];
        }
      } else if (oppSide === "CT") {
        // Anti-strat whatever site/lane the user has been hitting repeatedly!
        const antiChance = 0.42 + this.rankTier * 0.10;
        if ((recentA || this.lastHitSite === "A") && Math.random() < antiChance) {
          const counters = ["push_a", "stack_a", "house_trap"].filter((k) => k !== last1);
          chosen = counters[Math.floor(Math.random() * counters.length)];
        } else if ((recentB || this.lastHitSite === "B") && Math.random() < antiChance) {
          const counters = ["push_b", "stack_b", "house_trap"].filter((k) => k !== last1);
          chosen = counters[Math.floor(Math.random() * counters.length)];
        } else if (recentMid && Math.random() < antiChance) {
          const counters = ["agg_mid", "house_trap", "push_a"].filter((k) => k !== last1);
          chosen = counters[Math.floor(Math.random() * counters.length)];
        }
      } else {
        // Opponent T-side mixes up fakes, splits, interior executes, and anti-strats CT stacks
        const antiChance = 0.35 + this.rankTier * 0.10;
        if (recentA && Math.random() < antiChance) {
          const counters = ["b_split", "fake_a_b", "house_exec"].filter((k) => k !== last1);
          chosen = counters[Math.floor(Math.random() * counters.length)];
        } else if (recentB && Math.random() < antiChance) {
          const counters = ["fast_a", "fake_b_a", "mid_default"].filter((k) => k !== last1);
          chosen = counters[Math.floor(Math.random() * counters.length)];
        }
      }

      if (!chosen) {
        chosen = candidates[Math.floor(Math.random() * candidates.length)].key;
      }
      this.oppHistory.push(chosen);
      if (this.oppHistory.length > 4) this.oppHistory.shift();
      return chosen;
    }

    _weaponAwareRoute(p, idx, side, baseRoute) {
      const ld = this.loadouts[p.id];
      const nodes = this.mapDef.nodes;
      if (ld && ld.weapon === "awp" && !p.isMe) {
        const perches = this.mapDef.awpPerches[side] || [];
        // Rotate AWP perches each round so the enemy sniper isn't glued to the same angle!
        const perch = perches.length
          ? perches[(idx + this.round + Math.floor(Math.random() * perches.length)) % perches.length]
          : nodes.mid;
        const roll = Math.random();
        if (roll < 0.56) return { route: [jitter(perch, 8)], awpStyle: "hold" };
        if (roll < 0.82) {
          const peekPool = side === "T" ? [nodes.mid, nodes.aApproach, nodes.bApproach] : [nodes.aApproach, nodes.mid, nodes.bApproach];
          const peekPt = peekPool.filter(Boolean)[Math.floor(Math.random() * peekPool.filter(Boolean).length)] || nodes.mid;
          return { route: [jitter(peekPt, 10), jitter(perch, 8)], awpStyle: "aggro_peek" };
        }
        return { route: baseRoute, awpStyle: "team_awp" };
      }
      if (ld && (ld.weapon === "smg" || ld.weapon === "pistol") && !p.isMe && side === "T" && Math.random() < 0.45) {
        const rushKeys = ["T_A", "T_B", "T_MID_B", "T_MID_A"];
        return { route: resolveRouteKeys(this.mapDef, rushKeys[Math.floor(Math.random() * rushKeys.length)], 14), awpStyle: null };
      }
      return { route: baseRoute, awpStyle: null };
    }

    _buildFriendlyRoute(p, idx) {
      const myT = this.mySide === "T";
      let base;
      if (this.controlMode === "captain") {
        const tac = this.getCurrentTactic();
        base = myT ? routeForTeamAttacker(tac, idx, this.mapDef, this.round) : routeForTeamDefender(tac, idx, this.mapDef, this.round);
      } else if (this.controlMode === "joined_team") {
        base = p.isMe
          ? routeForSinglePlayer(this.mySide, this.myLane, this.mapDef)
          : myT ? routeForTeamAttacker(this.iglCalledTactic, idx, this.mapDef, this.round) : routeForTeamDefender(this.iglCalledTactic, idx, this.mapDef, this.round);
      } else {
        const lane = p.isMe ? this.myLane : !p.isPug ? this.myLane : (this.pugPlans[idx] || "MID");
        base = routeForSinglePlayer(this.mySide, lane, this.mapDef);
      }
      return this._weaponAwareRoute(p, idx, this.mySide, base);
    }

    _makeAgent(p, idx, team, side, spawnNode, routeInfo) {
      const ld = this.loadouts[p.id] || { money: 800, weapon: "pistol", armor: false, util: false };
      const w = WEAPONS[ld.weapon] || WEAPONS.pistol;
      const pads = this.mapDef.spawnPads && this.mapDef.spawnPads[side];
      const pad = (pads && pads[idx % pads.length]) || spawnNode;
      const pos = jitter(pad, 3);
      const first = routeInfo.route[0] || pos;
      const hasUtil = Boolean(ld.util);
      const ag = {
        ...p,
        num: idx + 1,
        team,
        side,
        weapon: ld.weapon,
        armor: ld.armor ? 100 : 0,
        hasHelmet: Boolean(ld.armor),
        util: hasUtil,
        inv: hasUtil
          ? { smoke: 1, flash: 1, he: 1, molly: 1 }
          : { smoke: idx === 1 ? 1 : 0, flash: idx === 0 || idx === 2 ? 1 : 0, he: 0, molly: 0 },
        awpStyle: routeInfo.awpStyle,
        x: pos.x,
        y: pos.y,
        vel: 0,
        angle: Math.atan2(first.y - pos.y, first.x - pos.x),
        hp: 100,
        alive: true,
        ammo: w.mag || 30,
        maxAmmo: w.mag || 30,
        reloadTimer: 0,
        recoil: 0,
        burstCount: 0,
        burstLimit: 4,
        stance: "move", // "move" | "brake" | "shoot" | "strafe"
        strafeTimer: 0,
        strafeDir: Math.random() < 0.5 ? 1 : -1,
        scopeTimer: 0,
        reactTimer: 0,
        lastTargetId: null,
        lastShotAgo: 99,
        nadeCd: 0.6 + Math.random() * 0.9,
        burnTick: 0,
        spotted: false,
        path: routeInfo.route,
        pathIdx: 0,
        cd: 0.15 + Math.random() * 0.25,
        muzzle: 0,
        blinded: 0,
        rotated: false,
        wigglePhase: Math.random() * Math.PI * 2,
        stuckTimer: 0,
        lastCheckX: pos.x,
        lastCheckY: pos.y,
        coverTimer: 0,
        coverCd: 0,
        inCover: false,
        coverGoal: null,
        tookDmgAgo: 99,
        saving: false,
      };
      keepInsideMap(ag, this.mapDef, 9);
      ag.lastCheckX = ag.x;
      ag.lastCheckY = ag.y;
      if (ag.path.length > 0) {
        const cleanPath = [];
        let cur = { x: ag.x, y: ag.y };
        for (let i = 0; i < ag.path.length; i++) {
          const nxt = { x: ag.path[i].x, y: ag.path[i].y };
          keepInsideMap(nxt, this.mapDef, 10);
          if (hasClearWalk(cur.x, cur.y, nxt.x, nxt.y, this.mapDef.buildings, 7)) {
            cleanPath.push(nxt);
          } else {
            const sub = findWalkablePath(cur.x, cur.y, nxt.x, nxt.y, this.mapDef);
            cleanPath.push(...sub);
          }
          cur = cleanPath[cleanPath.length - 1] || nxt;
        }
        ag.path = cleanPath;
      }
      return ag;
    }

    _setupPreviewAgents() {
      const nodes = this.mapDef.nodes;
      const myT = this.mySide === "T";
      const fSpawn = myT ? nodes.tSpawn : nodes.ctSpawn;
      const eSpawn = myT ? nodes.ctSpawn : nodes.tSpawn;
      this.agents = [
        ...this.ctx.friendlyRoster.map((p, idx) => this._makeAgent(p, idx, "my", this.mySide, fSpawn, this._buildFriendlyRoute(p, idx))),
        ...this.ctx.enemyRoster.map((p, idx) => this._makeAgent(p, idx, "opp", myT ? "CT" : "T", eSpawn, { route: [], awpStyle: null })),
      ];
      this.nades = []; this.smokes = []; this.flashes = []; this.molotovs = []; this.explosions = [];
      this.tracers = []; this.sparks = []; this.popups = []; this.deaths = [];
      this.armedNade = null;
    }

    startNextRound() {
      if (this.phase === "match_end" || this.phase === "live") return;
      if (this.autoTimer) { clearTimeout(this.autoTimer); this.autoTimer = null; }

      const nodes = this.mapDef.nodes;
      const myT = this.mySide === "T";
      const oppTac = this._pickAdaptiveOppTactic();
      const oppPool = myT ? TEAM_CT_TACTICS : TEAM_T_TACTICS;
      const oppDef = oppPool.find((t) => t.key === oppTac);

      this.myTacBonus = 0;
      const activeTeamTac = this.controlMode === "captain" ? this.getCurrentTactic() : this.controlMode === "joined_team" ? this.iglCalledTactic : null;
      if (activeTeamTac) {
        const myDef = (myT ? TEAM_T_TACTICS : TEAM_CT_TACTICS).find((t) => t.key === activeTeamTac);
        if (myDef?.beats.includes(oppTac)) { this.myTacBonus = 4; this.casterLine = `Great read! ${myDef.label} counters enemy ${oppDef?.label || oppTac}!`; }
        else if (myDef?.weakTo.includes(oppTac)) { this.myTacBonus = -4; this.casterLine = `Enemy anticipated ${myDef.label} with ${oppDef?.label || oppTac}!`; }
        else { this.casterLine = `Round ${this.round} live — ${this.ctx.myTeamName} runs ${myDef?.label || activeTeamTac}.`; }
      } else {
        const myW = WEAPONS[this.loadouts["me"].weapon].name;
        this.casterLine = `Round ${this.round} live — ${this.ctx.friendlyRoster[0].handle} (${myW}) works ${this.myLane} vs enemy ${oppDef?.label || "setup"}!`;
      }

      // Shuffle opponent route slot indices each round so different enemy players take A/Mid/B/Flank!
      const oppSlots = [0, 1, 2, 3, 4].sort(() => Math.random() - 0.5);
      const roundSeed = this.round + Math.floor(Math.random() * 4);

      const fSpawn = myT ? nodes.tSpawn : nodes.ctSpawn;
      const eSpawn = myT ? nodes.ctSpawn : nodes.tSpawn;
      this.agents = [
        ...this.ctx.friendlyRoster.map((p, idx) => this._makeAgent(p, idx, "my", this.mySide, fSpawn, this._buildFriendlyRoute(p, idx))),
        ...this.ctx.enemyRoster.map((p, idx) => {
          const slot = oppSlots[idx % oppSlots.length];
          const base = myT ? routeForTeamDefender(oppTac, slot, this.mapDef, roundSeed) : routeForTeamAttacker(oppTac, slot, this.mapDef, roundSeed);
          return this._makeAgent(p, idx, "opp", myT ? "CT" : "T", eSpawn, this._weaponAwareRoute(p, slot, myT ? "CT" : "T", base));
        }),
      ];

      const attackers = this.agents.filter((a) => a.side === "T");
      const defenders = this.agents.filter((a) => a.side === "CT");
      const carrier = attackers.find((a) => !a.isMe && a.weapon !== "awp") || attackers.find((a) => !a.isMe) || attackers[0];
      this.bomb = { state: "carried", x: carrier.x, y: carrier.y, site: null, timer: 0, maxTimer: 10.5, plantProg: 0, defuseProg: 0, defuserId: null, carrierId: carrier.id };
      this.spottedSite = null;
      this.spottedClock = 0;
      this.armedNade = null;

      this.nades = []; this.smokes = []; this.flashes = []; this.molotovs = []; this.explosions = [];
      this.tracers = []; this.sparks = []; this.popups = []; this.deaths = []; this.droppedGuns = [];
      this.killfeed = [];
      this.paused = false;
      if (this.timeoutRoundsLeft > 0) {
        this.myTacBonus += 3.5;
        this.timeoutRoundsLeft -= 1;
      }

      // Varied Opening CS Utility Protocol (Smokes, Rush-Stopper Molotovs & Opening Pop-Flashes)
      const tSmoker = attackers.find((a) => !a.isMe && a.inv.smoke > 0);
      if (tSmoker && Math.random() < 0.45 + this.aiProfile.utilIQ * 0.5) {
        const smkChoices = [this.mapDef.smokes.A, this.mapDef.smokes.MID, this.mapDef.smokes.B].filter(Boolean);
        const smk = smkChoices[Math.floor(Math.random() * smkChoices.length)];
        if (smk) this.throwNade(tSmoker, "smoke", smk.x, smk.y, 1.0);
      }
      const ctMolly = defenders.find((a) => !a.isMe && a.inv.molly > 0);
      if (ctMolly && Math.random() < 0.4 + this.aiProfile.utilIQ * 0.5) {
        const mChoices = [this.mapDef.nodes.bApproach, this.mapDef.nodes.aApproach, this.mapDef.nodes.mid].filter(Boolean);
        const mSpot = mChoices[Math.floor(Math.random() * mChoices.length)];
        if (mSpot) this.throwNade(ctMolly, "molly", mSpot.x, mSpot.y, 1.35);
      }
      const ctHe = defenders.find((a) => !a.isMe && a.inv.he > 0);
      if (ctHe && Math.random() < 0.35 + this.aiProfile.utilIQ * 0.45) {
        const hChoices = [this.mapDef.nodes.mid, this.mapDef.nodes.bApproach, this.mapDef.nodes.aApproach].filter(Boolean);
        const hSpot = hChoices[Math.floor(Math.random() * hChoices.length)];
        if (hSpot) this.throwNade(ctHe, "he", hSpot.x, hSpot.y, 1.8);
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
      if (this.phase !== "live" || this.paused) return;
      const rawDt = Math.min(0.05, (ts - this.lastTs) / 1000);
      this.lastTs = ts;
      this._step(rawDt * this.speed);
      this.draw();
      if (this.phase === "live" && !this.paused) this.rafId = requestAnimationFrame((t) => this._loop(t));
    }

    _spawnSmoke(x, y) {
      const puffs = Array.from({ length: 7 }, (_, i) => ({
        ox: Math.cos((i / 7) * Math.PI * 2) * (10 + Math.random() * 10),
        oy: Math.sin((i / 7) * Math.PI * 2) * (10 + Math.random() * 10),
        r: 15 + Math.random() * 8,
        phase: Math.random() * Math.PI * 2,
      }));
      this.smokes.push({ x, y, radius: 33, scale: 0.18, puffs, life: 11.0 });

      // Real CS mechanic: Smoke extinguishes any Molotov fire pool within radius!
      let putOut = false;
      this.molotovs = this.molotovs.filter((m) => {
        if (Math.hypot(m.x - x, m.y - y) < 56) {
          putOut = true;
          this.flashes.push({ x: m.x, y: m.y, r: 8, life: 0.45, maxLife: 0.45, color: "#D6E4F0" });
          return false;
        }
        return true;
      });
      if (putOut) {
        this.casterLine = "Smoke extinguishes the Molotov fire!";
        this.cb.onFeedUpdate?.();
      }
    }

    _detonateNade(n) {
      const bldgs = this.mapDef.buildings;
      const owner = this.agents.find((a) => a.id === n.ownerId) || null;
      if (global.TacticalSFX) global.TacticalSFX.nade(n.type);
      if (n.type === "smoke") {
        this._spawnSmoke(n.tx, n.ty);
      } else if (n.type === "flash") {
        this.flashes.push({ x: n.tx, y: n.ty, r: 8, life: 0.55, maxLife: 0.55, color: "#FFFFFF" });
        let flashedCount = 0;
        this.agents.forEach((a) => {
          if (!a.alive) return;
          const dist = Math.hypot(a.x - n.tx, a.y - n.ty);
          if (dist > 205) return;
          if (!hasLineOfSight(a.x, a.y, n.tx, n.ty, bldgs, this.smokes)) return;
          const angToFlash = Math.atan2(n.ty - a.y, n.tx - a.x);
          const lookingAt = angleDiff(a.angle, angToFlash) < 1.25;
          const dodged = !a.isMe && Math.random() < this.aiProfile.flashDodge * 0.55;
          const dur = lookingAt && !dodged ? (2.1 - dist * 0.004) : 0.48;
          if (dur > a.blinded) a.blinded = dur;
          if (lookingAt && !dodged && a.team !== n.ownerTeam) {
            flashedCount += 1;
            this.popups.push({ x: a.x, y: a.y - 16, text: "BLIND!", color: "#FFFFFF", life: 0.75 });
          }
        });
        if (flashedCount > 0 && owner?.isMe) {
          this.casterLine = `POP FLASH! ${owner.handle} blinds ${flashedCount} opponent${flashedCount > 1 ? "s" : ""}!`;
          this.cb.onFeedUpdate?.();
        }
      } else if (n.type === "he") {
        // Real CS HE Frag Grenade: explosive shockwave + distance-falloff armor-adjusted damage!
        this.explosions.push({ x: n.tx, y: n.ty, r: 10, maxR: 64, life: 0.48, maxLife: 0.48 });
        for (let i = 0; i < 12; i++) {
          const ang = (i / 12) * Math.PI * 2 + Math.random() * 0.3;
          const spd = 70 + Math.random() * 90;
          this.sparks.push({ x: n.tx, y: n.ty, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, life: 0.35, color: i % 2 === 0 ? "#FF7B29" : "#FFE082" });
        }
        this.agents.forEach((a) => {
          if (!a.alive) return;
          const dist = Math.hypot(a.x - n.tx, a.y - n.ty);
          if (dist > 66) return;
          if (!hasLineOfSight(a.x, a.y, n.tx, n.ty, bldgs, null, true)) return;
          // Friendly-fire protection in PUG/casual mode (light chip only if own team, full blast to enemies)
          if (a.team === n.ownerTeam && a.id !== n.ownerId) return;
          const falloff = Math.max(0.18, 1 - dist / 68);
          const rawDmg = Math.round(88 * falloff);
          this._applyDamage(owner, a, rawDmg, 0.62, "HE", false, "#FF8A3D");
        });
      } else if (n.type === "molly") {
        // If thrown straight onto an active smoke cloud, it immediately fizzles!
        const hitSmoke = this.smokes.some((s) => s.scale > 0.55 && Math.hypot(s.x - n.tx, s.y - n.ty) < 48);
        if (hitSmoke) {
          this.flashes.push({ x: n.tx, y: n.ty, r: 6, life: 0.35, maxLife: 0.35, color: "#D6E4F0" });
          return;
        }
        this.molotovs.push({
          x: n.tx, y: n.ty, r: 28, life: 5.8,
          ownerId: n.ownerId, ownerTeam: n.ownerTeam, ownerHandle: n.ownerHandle,
        });
      }
    }

    _triggerSiteRotation(siteKey, immediate = false) {
      if (this.spottedSite === siteKey && !immediate) return;
      this.spottedSite = siteKey;
      this.spottedClock = immediate ? 0 : this.aiProfile.rotateDelay;
    }

    _executePendingCTRotation() {
      if (!this.spottedSite) return;
      const site = this.mapDef.sites[this.spottedSite];
      const targetPt = this.bomb.state === "planted" ? { x: this.bomb.x, y: this.bomb.y } : { x: site.cx, y: site.cy };
      this.agents.forEach((a) => {
        if (!a.alive || a.side !== "CT" || a.isMe || a.rotated || a.saving) return;
        const distSite = Math.hypot(a.x - site.cx, a.y - site.cy);
        if (distSite > 150 || this.bomb.state === "planted") {
          a.rotated = true;
          a.path = corridorRouteToPoint(a, targetPt, this.spottedSite, this.mapDef);
          a.pathIdx = 0;
        }
      });
    }

    _applyDamage(attacker, victim, rawDmg, armorPen, weaponTag, isHS, popupColor = null) {
      if (!victim || !victim.alive) return;
      victim.tookDmgAgo = 0;
      let hpDmg = rawDmg;
      if (victim.armor > 0) {
        const effPen = isHS && !victim.hasHelmet ? 1.0 : armorPen;
        hpDmg = Math.max(1, Math.round(rawDmg * effPen));
        const armorLoss = Math.max(1, Math.round(rawDmg * (1 - effPen) * 0.55));
        victim.armor = Math.max(0, victim.armor - armorLoss);
      } else {
        hpDmg = Math.max(1, Math.round(rawDmg));
      }

      victim.hp = Math.max(0, victim.hp - hpDmg);
      if (attacker && this.stats[attacker.id]) {
        this.stats[attacker.id].dmg += Math.min(100, hpDmg);
      }

      for (let i = 0; i < (isHS ? 6 : 3); i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 35 + Math.random() * 60;
        this.sparks.push({
          x: victim.x, y: victim.y,
          vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
          life: 0.22,
          color: isHS ? "#FFE066" : weaponTag === "MOLLY" ? "#FF7A24" : "#FFF3D4",
        });
      }

      const txt = weaponTag === "HE" ? `HE -${hpDmg}`
        : weaponTag === "MOLLY" ? `🔥 -${hpDmg}`
        : weaponTag === "AWP" ? `AWP -${hpDmg}`
        : isHS ? `HS -${hpDmg}` : `-${hpDmg}`;
      this.popups.push({
        x: victim.x + (Math.random() * 10 - 5),
        y: victim.y - 12,
        text: txt,
        color: popupColor || (weaponTag === "AWP" ? "#F2B644" : isHS ? "#C5D65C" : "#FFFFFF"),
        life: 0.62,
      });

      if (victim.hp <= 0) {
        this._handleKill(attacker, victim, weaponTag, isHS);
      }
    }

    _handleKill(killer, victim, weaponTag, isHS) {
      victim.alive = false;
      victim.hp = 0;
      if (this.bomb.defuserId === victim.id) this.bomb.defuserId = null;

      // Real CS Dropped C4: drops physically on the floor where the carrier died!
      if (this.bomb.state === "carried" && this.bomb.carrierId === victim.id) {
        this.bomb.state = "dropped";
        this.bomb.x = victim.x;
        this.bomb.y = victim.y;
        this.bomb.carrierId = null;
        this.bomb.plantProg = 0;
        this._pushFeed(`C4 DROPPED!`, victim.team === "my" ? "opp" : "my");
        this.casterLine = `BOMB DOWN! ${victim.handle} drops the C4!`;
      }

      // Real CS Dropped Gun: primary weapons fall on the floor for teammates/enemies to loot!
      if (victim.weapon && victim.weapon !== "pistol") {
        this.droppedGuns.push({
          x: victim.x + (Math.random() * 8 - 4),
          y: victim.y + (Math.random() * 8 - 4),
          weapon: victim.weapon,
          ammo: Math.max(3, victim.ammo || WEAPONS[victim.weapon]?.mag || 10),
        });
      }

      this.deaths.push({ x: victim.x, y: victim.y, team: victim.team, age: 0 });
      this.heatmapEvents.push({ x: victim.x, y: victim.y, team: victim.team, isMe: victim.isMe, kind: "death" });
      if (killer) {
        this.heatmapEvents.push({ x: killer.x, y: killer.y, team: killer.team, isMe: killer.isMe, kind: "kill" });
      }
      if (this.stats[victim.id]) this.stats[victim.id].deaths += 1;

      if (killer && killer.id !== victim.id) {
        if (this.stats[killer.id]) this.stats[killer.id].kills += 1;
        const wK = WEAPONS[killer.weapon];
        const bonus = weaponTag === "HE" || weaponTag === "MOLLY" ? 300 : (wK ? wK.killBonus : 300);
        if (this.loadouts[killer.id]) {
          this.loadouts[killer.id].money = Math.min(16000, this.loadouts[killer.id].money + bonus);
        }

        // Rank-scaled Trade-Fragging: nearby teammate swings onto the killer's position via walkable path!
        if (Math.random() < this.aiProfile.tradeChance) {
          const trader = this.agents.find((x) => x.team === victim.team && x.alive && !x.isMe && !x.saving && x.weapon !== "awp" && Math.hypot(x.x - victim.x, x.y - victim.y) < 175);
          if (trader) {
            trader.path = findWalkablePath(trader.x, trader.y, killer.x, killer.y, this.mapDef);
            trader.pathIdx = 0;
          }
        }
        const assister = this.agents.find((x) => x.team === killer.team && x.id !== killer.id && x.alive && Math.hypot(x.x - victim.x, x.y - victim.y) < 185);
        if (assister && Math.random() < 0.45 && this.stats[assister.id]) this.stats[assister.id].assists += 1;

        this._pushFeed(`${killer.handle} [${weaponTag}${isHS ? " HS" : ""}] ${victim.handle}`, killer.team);
        if (killer.isMe) {
          this.casterLine = weaponTag === "HE" ? `KOBE! ${killer.handle} blows up ${victim.handle} with an HE Frag!`
            : weaponTag === "MOLLY" ? `BBQ! ${killer.handle} burns down ${victim.handle} with a Molotov!`
            : weaponTag === "AWP" ? `BOOM! ${killer.handle} deletes ${victim.handle} with the AWP!`
            : isHS ? `CLEAN ONE-TAP! ${killer.handle} headshots ${victim.handle}!`
            : `${killer.handle} sprays down ${victim.handle}!`;
          this.highlights.push(`R${this.round}: ${killer.handle} (${weaponTag}${isHS ? " HS" : ""}) eliminates ${victim.handle} on ${this.ctx.map.name}!`);
        }
      } else {
        this._pushFeed(`${victim.handle} [${weaponTag}] eliminated`, victim.team === "my" ? "opp" : "my");
      }
    }

    _fireBullet(shooter, target, dist) {
      const w = WEAPONS[shooter.weapon] || WEAPONS.pistol;
      const perks = this.ctx.perks || [];
      const bldgs = this.mapDef.buildings;
      const teamAlive = this.agents.filter((ag) => ag.alive && ag.team === shooter.team).length;
      const mech = getAgentMechanics(shooter, this.aiProfile, this.ctx.map?.layout, teamAlive <= 1, this.roundClock < 6.5);

      if (global.TacticalSFX && (shooter.isMe || Math.random() < 0.55)) {
        global.TacticalSFX.shot(w.key);
      }

      const aimAngle = Math.atan2(target.y - shooter.y, target.x - shooter.x);
      const moveRatio = Math.min(1, shooter.vel / 95);
      const sprayCtrl = mech.sprayControl;
      const skillScale = Math.max(0.54, 1.34 - (shooter.aim || 50) * 0.0078 - (shooter.isMe ? this.myTacBonus * 0.012 : 0));
      const blindBloom = shooter.blinded > 0 ? 0.36 : 0;
      const closeAwpBloom = w.key === "awp" && dist < 95 ? 0.055 : 0;

      // Authentic CS bullet spray pattern: tight first bullet when stopped, rising vertical + horizontal S-weave on sustained spray!
      const effectiveRecoil = shooter.recoil * (1 - sprayCtrl * 0.62);
      const sprayWeave = shooter.burstCount >= 3 ? Math.sin(shooter.burstCount * 0.95) * effectiveRecoil * 0.55 : 0;
      const totalSpread = (w.baseSpread + w.moveSpread * moveRatio + effectiveRecoil) * skillScale + blindBloom + closeAwpBloom;
      const shotOffset = sprayWeave + (Math.random() * 2 - 1) * totalSpread;
      const fireAngle = aimAngle + shotOffset;

      shooter.muzzle = 0.09;
      shooter.lastShotAgo = 0;
      shooter.burstCount += 1;
      shooter.recoil = Math.min(w.maxRecoil, shooter.recoil + w.recoilStep);
      shooter.ammo -= 1;
      shooter.cd = w.fireCd * (0.93 + Math.random() * 0.14);
      if (w.key === "awp") shooter.scopeTimer = 0;

      if (shooter.ammo <= 0) {
        shooter.reloadTimer = w.reloadTime || 1.6;
        shooter.burstCount = 0;
      }

      // Physical raycast bullet: hits enemy OR flies past and sparks on the building wall!
      const hit = raycastBullet(shooter.x, shooter.y, fireAngle, w.range + 45, shooter.team, this.agents, bldgs);

      this.tracers.push({
        x1: shooter.x + Math.cos(fireAngle) * 10,
        y1: shooter.y + Math.sin(fireAngle) * 10,
        x2: hit.hitX,
        y2: hit.hitY,
        color: w.key === "awp" ? "#F2B644" : shooter.isMe ? "#C5D65C" : shooter.team === "my" ? "#5B95FF" : "#FF655E",
        thick: w.key === "awp" ? 3.5 : 1.7,
        life: w.key === "awp" ? 0.30 : 0.14,
        maxLife: w.key === "awp" ? 0.30 : 0.14,
      });

      if (hit.hitAgent) {
        const victim = hit.hitAgent;
        const perkHs = shooter.isMe && perks.includes("Crisp First Bullet") && shooter.burstCount <= 2 ? 0.04 : 0;
        const stopBonus = moveRatio < 0.2 ? 1.0 : 0.25;
        const baseHs = mech.hsBase * stopBonus;
        const precisionBoost = Math.abs(shotOffset) < 0.026 ? 0.08 : 0;
        const maxHs = w.key === "awp" ? 0.14 : 0.48;
        const isHS = shooter.blinded <= 0 && Math.random() < Math.max(0.03, Math.min(maxHs, baseHs + precisionBoost + perkHs));
        if (isHS && global.TacticalSFX) global.TacticalSFX.headshot();

        // Realistic distance damage falloff for SMG / Pistol
        let falloff = 1.0;
        if (w.key === "smg" && dist > 130) falloff = Math.max(0.65, 1 - (dist - 130) * 0.0025);
        if (w.key === "pistol" && dist > 140) falloff = Math.max(0.72, 1 - (dist - 140) * 0.002);
        const rawDmg = w.dmg * (isHS ? w.hsMult : 1.0) * falloff * (0.94 + Math.random() * 0.12);

        this._applyDamage(shooter, victim, rawDmg, w.armorPen, w.tag, isHS);
        this.cb.onFeedUpdate?.();
      } else if (hit.wallHit) {
        // Real bullet-hitting-wall masonry sparks!
        for (let i = 0; i < 2; i++) {
          const bAng = fireAngle + Math.PI + (Math.random() - 0.5) * 1.1;
          this.sparks.push({ x: hit.hitX, y: hit.hitY, vx: Math.cos(bAng) * 45, vy: Math.sin(bAng) * 45, life: 0.16, color: "#D9CBB0" });
        }
      }
    }

    _step(dt) {
      this.roundClock += dt;
      const bldgs = this.mapDef.buildings;
      const nodes = this.mapDef.nodes;

      if (this.spottedSite && this.spottedClock > 0) {
        this.spottedClock -= dt;
        if (this.spottedClock <= 0) this._executePendingCTRotation();
      } else if (this.spottedSite && this.spottedClock === 0) {
        this._executePendingCTRotation();
      }

      // 1. Update Grenades in Flight & Detonate
      this.nades.forEach((n) => {
        n.t += dt;
        if (n.t >= n.dur && !n.done) {
          n.done = true;
          this._detonateNade(n);
        }
      });
      this.nades = this.nades.filter((n) => !n.done);

      // 2. Update Active Smokes, Molotovs, HE Explosions, Flashes, Tracers & Sparks
      this.smokes.forEach((s) => { s.scale = Math.min(1, s.scale + dt * 2.4); s.life -= dt; });
      this.smokes = this.smokes.filter((s) => s.life > 0);
      this.molotovs.forEach((m) => { m.life -= dt; });
      this.molotovs = this.molotovs.filter((m) => m.life > 0);
      this.explosions.forEach((ex) => { ex.r += (ex.maxR - ex.r) * Math.min(1, dt * 10); ex.life -= dt; });
      this.explosions = this.explosions.filter((ex) => ex.life > 0);
      this.flashes.forEach((f) => { f.r += dt * 95; f.life -= dt; });
      this.flashes = this.flashes.filter((f) => f.life > 0);
      this.tracers.forEach((t) => { t.life -= dt; });
      this.tracers = this.tracers.filter((t) => t.life > 0);
      this.sparks.forEach((sp) => { sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.life -= dt; });
      this.sparks = this.sparks.filter((sp) => sp.life > 0);
      this.popups.forEach((pp) => { pp.y -= dt * 24; pp.life -= dt; });
      this.popups = this.popups.filter((pp) => pp.life > 0);
      this.deaths.forEach((d) => { d.age += dt; });

      const baseSpeed = 98;
      const aliveTList = this.agents.filter((a) => a.side === "T" && a.alive);
      const aliveCTList = this.agents.filter((a) => a.side === "CT" && a.alive);

      // Reset team visibility flags (for Team LOS Fog-of-War!)
      this.agents.forEach((a) => { a.spotted = a.team === "my"; });

      // 3. Per-Agent CS Movement, Counter-Strafe Stop-to-Shoot, Utility AI & Ballistic Firing
      this._tickParity = !this._tickParity;
      const orderedAgents = this._tickParity ? this.agents : [...this.agents].reverse();
      orderedAgents.forEach((a) => {
        if (!a.alive) return;
        const w = WEAPONS[a.weapon] || WEAPONS.pistol;

        a.cd = Math.max(0, a.cd - dt);
        a.muzzle = Math.max(0, a.muzzle - dt);
        a.blinded = Math.max(0, a.blinded - dt);
        a.nadeCd = Math.max(0, a.nadeCd - dt);
        a.coverCd = Math.max(0, a.coverCd - dt);
        a.lastShotAgo += dt;
        a.tookDmgAgo += dt;
        a.wigglePhase += dt * 2.4;

        if (a.coverTimer > 0) {
          a.coverTimer = Math.max(0, a.coverTimer - dt);
          if (a.coverTimer === 0) {
            a.inCover = false;
            a.coverGoal = null;
          }
        }

        // Reload timer
        if (a.reloadTimer > 0) {
          a.reloadTimer = Math.max(0, a.reloadTimer - dt);
          if (a.reloadTimer === 0) a.ammo = a.maxAmmo;
        }

        // Recoil natural recovery whenever not actively firing
        if (a.cd <= 0.02 || a.reloadTimer > 0) {
          a.recoil = Math.max(0, a.recoil - dt * 0.45);
          if (a.recoil < 0.01) a.burstCount = 0;
        }

        // Molotov continuous burn damage!
        const standingMolly = this.molotovs.find((m) => Math.hypot(a.x - m.x, a.y - m.y) < m.r + 5);
        if (standingMolly) {
          a.burnTick += dt;
          if (a.burnTick >= 0.35) {
            a.burnTick = 0;
            const owner = this.agents.find((x) => x.id === standingMolly.ownerId) || null;
            this._applyDamage(owner, a, 14, 0.85, "MOLLY", false, "#FF7A24");
            if (!a.alive) return;
          }
        } else {
          a.burnTick = 0;
        }

        // Bomb-Save Decision: If C4 is planted and there is NO time to defuse, abort & run away to save guns!
        if (this.bomb.state === "planted" && !a.isMe) {
          const dBomb = Math.hypot(this.bomb.x - a.x, this.bomb.y - a.y);
          if (a.side === "CT") {
            const defuseTime = a.util ? 1.8 : 2.8;
            const travelTime = Math.max(0, dBomb - 34) / 94;
            const isDefusing = this.bomb.defuserId === a.id;
            const timeNeeded = isDefusing
              ? (1 - this.bomb.defuseProg) * defuseTime
              : defuseTime + travelTime + (aliveTList.length > 0 ? 0.55 : 0.12);
            const hasValuableGun = a.weapon === "awp" || a.weapon === "rifle" || a.weapon === "smg";
            const hopelessClutch = hasValuableGun && aliveCTList.length === 1 && aliveTList.length >= 3 && this.bomb.timer < 5.5 && dBomb > 95;

            if (!a.saving && (this.bomb.timer < timeNeeded - 0.08 || hopelessClutch)) {
              if (isDefusing) {
                this.bomb.defuserId = null;
                this.bomb.defuseProg = 0;
              }
              a.saving = true;
              a.coverTimer = 0;
              a.inCover = false;
              a.coverGoal = null;
              const savePt = findSavePoint(a, this.bomb, this.mapDef);
              a.path = findWalkablePath(a.x, a.y, savePt.x, savePt.y, this.mapDef);
              a.pathIdx = 0;
              if (!this.saveAnnounced) {
                this.saveAnnounced = true;
                const wName = (WEAPONS[a.weapon] || WEAPONS.pistol).name;
                this._pushFeed(`${a.handle} SAVES ${wName} (no time)`, a.team);
                this.casterLine = `No time to defuse — ${a.handle} sprints away to save the ${wName}!`;
                this.cb.onFeedUpdate?.();
              }
            }
          } else if (a.side === "T" && this.bomb.timer < 2.6 && !this.bomb.defuserId && dBomb < 185 && !a.saving) {
            // Surviving Attackers also sprint out of the C4 blast radius right before detonation!
            a.saving = true;
            a.coverTimer = 0;
            a.inCover = false;
            a.coverGoal = null;
            const savePt = findSavePoint(a, this.bomb, this.mapDef);
            a.path = findWalkablePath(a.x, a.y, savePt.x, savePt.y, this.mapDef);
            a.pathIdx = 0;
          }
        }

        // Defusing CT locks onto bomb (if they still have time!)
        if (this.bomb.state === "planted" && this.bomb.defuserId === a.id && !a.saving) {
          a.vel = 0;
          a.stance = "brake";
          a.angle = Math.atan2(this.bomb.y - a.y, this.bomb.x - a.x);
          return;
        }

        // Acquire closest enemy with TRUE Line of Sight (buildings & smokes block vision!)
        let target = null;
        let targetDist = 9999;
        let enemiesInLOS = 0;
        for (let i = 0; i < this.agents.length; i++) {
          const e = this.agents[i];
          if (!e.alive || e.team === a.team) continue;
          const d = Math.hypot(e.x - a.x, e.y - a.y);
          if (d > Math.max(w.range + 40, 320)) continue;
          if (!hasLineOfSight(a.x, a.y, e.x, e.y, bldgs, this.smokes)) continue;
          const dirToE = Math.atan2(e.y - a.y, e.x - a.x);
          const inFov = angleDiff(a.angle, dirToE) < 1.38;
          const heard = e.lastShotAgo < 0.9 || d < 92;
          if (inFov || heard) {
            if (a.team === "my") e.spotted = true;
            enemiesInLOS += 1;
            if (d < targetDist) { targetDist = d; target = e; }
          }
        }

        // Trigger CT rotation callout when Ts are spotted near A or B
        if (target) {
          const att = a.side === "T" ? a : target;
          if (Math.hypot(att.x - this.mapDef.sites.A.cx, att.y - this.mapDef.sites.A.cy) < 190) this._triggerSiteRotation("A");
          else if (Math.hypot(att.x - this.mapDef.sites.B.cx, att.y - this.mapDef.sites.B.cy) < 190) this._triggerSiteRotation("B");
        }

        // Smart Mid-Round AI Utility Usage (Pop-Flashes, HE Frags, Post-Plant Molotovs, CT Defuse Smokes!)
        if (!a.isMe && !a.saving && a.nadeCd <= 0 && a.blinded <= 0) {
          if (this.bomb.state === "planted" && a.side === "CT" && a.inv.smoke > 0 && Math.hypot(a.x - this.bomb.x, a.y - this.bomb.y) < 250) {
            const fireOnBomb = this.molotovs.some((m) => Math.hypot(m.x - this.bomb.x, m.y - this.bomb.y) < 42);
            if (fireOnBomb || Math.random() < 0.25 * this.aiProfile.utilIQ) {
              this.throwNade(a, "smoke", this.bomb.x, this.bomb.y, 0);
            }
          } else if (this.bomb.state === "planted" && a.side === "T" && a.inv.molly > 0 && aliveCTList.some((c) => !c.saving && Math.hypot(c.x - this.bomb.x, c.y - this.bomb.y) < 130)) {
            if (Math.hypot(a.x - this.bomb.x, a.y - this.bomb.y) < 260) {
              this.throwNade(a, "molly", this.bomb.x, this.bomb.y, 0);
            }
          } else if (target && targetDist > 95 && targetDist < 260 && Math.random() < dt * 0.85 * this.aiProfile.utilIQ) {
            if (a.inv.he > 0 && (target.hp < 70 || Math.random() < 0.5)) {
              this.throwNade(a, "he", target.x, target.y, 0);
            } else if (a.inv.flash > 0) {
              this.throwNade(a, "flash", (a.x + target.x) * 0.5, (a.y + target.y) * 0.5, 0);
            } else if (a.inv.molly > 0 && targetDist < 220) {
              this.throwNade(a, "molly", target.x, target.y, 0);
            }
          }
        }

        // CT Bomb Retake Pathing (only when NOT saving!)
        if (this.bomb.state === "planted" && a.side === "CT" && !a.saving) {
          const dBomb = Math.hypot(this.bomb.x - a.x, this.bomb.y - a.y);
          if ((!a.isMe || aliveTList.length === 0) && dBomb > 22 && a.pathIdx >= a.path.length) {
            a.path = corridorRouteToPoint(a, { x: this.bomb.x, y: this.bomb.y }, this.bomb.site, this.mapDef);
            a.pathIdx = 0;
          }
        }

        // Dodge out of active Molotov fire!
        if (standingMolly && !a.isMe) {
          const awayAng = Math.atan2(a.y - standingMolly.y, a.x - standingMolly.x);
          a.x += Math.cos(awayAng) * baseSpeed * 1.15 * dt;
          a.y += Math.sin(awayAng) * baseSpeed * 1.15 * dt;
          a.vel = baseSpeed * 1.15;
          keepInsideMap(a, this.mapDef, 9);
          return;
        }

        // Tactical Cover-Seeking AI: Duck behind walls, crates, or doorways when reloading, flashed, AWP bolt-cycling, critically low HP, or damaged & outnumbered!
        if (!a.isMe && !a.saving && target && !a.coverGoal) {
          const needCover =
            a.reloadTimer > 0.25 ||
            a.blinded > 0.35 ||
            (w.key === "awp" && a.cd > 0.45 && a.coverCd <= 0) ||
            (a.hp < 36 && a.tookDmgAgo < 1.1 && a.coverCd <= 0) ||
            (enemiesInLOS >= 2 && a.hp < 70 && a.coverCd <= 0);
          if (needCover) {
            const cov = findNearestCoverPoint(a, target, this.mapDef, this.smokes, this.molotovs);
            if (cov) {
              a.coverGoal = cov;
              a.coverTimer = a.reloadTimer > 0 ? Math.max(0.95, a.reloadTimer + 0.15)
                : a.blinded > 0.35 ? Math.max(0.85, a.blinded)
                : w.key === "awp" ? 0.72
                : 0.95;
              a.coverCd = 2.8;
              a.inCover = false;
            }
          }
        }

        if (a.coverTimer > 0 && a.coverGoal && !a.saving) {
          // If an enemy pushes right on top of us and we can shoot, abandon cover and duel!
          if (target && targetDist < 72 && a.reloadTimer <= 0 && a.blinded <= 0.2) {
            a.coverTimer = 0;
            a.coverGoal = null;
            a.inCover = false;
          } else {
            const dx = a.coverGoal.x - a.x, dy = a.coverGoal.y - a.y;
            const dCov = Math.hypot(dx, dy);
            if (dCov > 8) {
              a.stance = "move";
              const spd = baseSpeed * 1.08;
              a.vel = Math.min(spd, a.vel + 520 * dt);
              a.x += (dx / dCov) * a.vel * dt;
              a.y += (dy / dCov) * a.vel * dt;
              a.angle = lerpAngle(a.angle, Math.atan2(dy, dx), Math.min(1, dt * 11));
              keepInsideMap(a, this.mapDef, 9);
            } else {
              a.inCover = true;
              a.stance = "brake";
              a.vel = Math.max(0, a.vel - 560 * dt);
              if (target) {
                a.angle = lerpAngle(a.angle, Math.atan2(target.y - a.y, target.x - a.x), Math.min(1, dt * 8));
              }
            }
            return;
          }
        }

        // ---------- REAL CS STOP-TO-SHOOT / COUNTER-STRAFE COMBAT LOOP ----------
        // Saving players avoid long duels and keep sprinting unless cornered close (< 115px)!
        const shouldEngage = target && targetDist <= w.range && (!a.saving || targetDist < 115);
        if (shouldEngage) {
          const teamAlive = this.agents.filter((ag) => ag.alive && ag.team === a.team).length;
          const mech = getAgentMechanics(a, this.aiProfile, this.ctx.map?.layout, teamAlive <= 1, this.roundClock < 6.5);
          const desiredAng = Math.atan2(target.y - a.y, target.x - a.x);
          a.angle = lerpAngle(a.angle, desiredAng, Math.min(1, dt * mech.turnRate));

          // Reaction delay when first spotting a brand-new enemy
          if (a.lastTargetId !== target.id) {
            a.lastTargetId = target.id;
            const perkReact = a.isMe && (this.ctx.perks || []).includes("Read the Rotate") ? 0.94 : 1.0;
            a.reactTimer = mech.reactSec * perkReact * (0.78 + Math.random() * 0.44);
            a.burstCount = 0;
            a.burstLimit = w.burstLen[0] + Math.floor(Math.random() * (w.burstLen[1] - w.burstLen[0] + 1));
            a.stance = w.stopToShoot ? "brake" : "shoot";
          }
          a.reactTimer = Math.max(0, a.reactTimer - dt);

          const csDiscipline = mech.counterStrafe;

          if (w.stopToShoot) {
            // Rifles, Deagles & AWPs: Counter-strafe STOP to shoot -> burst -> brief sidestep/jiggle -> STOP again!
            if (a.reloadTimer > 0) {
              // Step back/sideways while reloading
              a.stance = "strafe";
              const perp = desiredAng + (Math.PI / 2) * a.strafeDir;
              const spd = baseSpeed * 0.72;
              a.x += Math.cos(perp) * spd * dt;
              a.y += Math.sin(perp) * spd * dt;
              a.vel = spd;
              keepInsideMap(a, this.mapDef, 9);
            } else if (a.stance === "strafe") {
              // Quick counter-strafe jiggle between bursts while recoil resets!
              a.strafeTimer -= dt;
              const moveAng = w.key === "awp" && targetDist < 145
                ? desiredAng + Math.PI + a.strafeDir * 0.4 // AWPer kites back if pushed close!
                : desiredAng + (Math.PI / 2) * a.strafeDir;
              const spd = baseSpeed * 0.78;
              a.x += Math.cos(moveAng) * spd * dt;
              a.y += Math.sin(moveAng) * spd * dt;
              a.vel = spd;
              keepInsideMap(a, this.mapDef, 9);
              if (a.strafeTimer <= 0) {
                a.stance = "brake";
                a.strafeDir *= -1;
                a.burstCount = 0;
                a.burstLimit = w.burstLen[0] + Math.floor(Math.random() * (w.burstLen[1] - w.burstLen[0] + 1));
              }
            } else {
              // BRAKE / STOP-TO-SHOOT! Rapidly counter-strafe velocity down to 0
              const brakeRate = 520 + csDiscipline * 420;
              a.vel = Math.max(0, a.vel - brakeRate * dt);
              if (a.vel > 4) {
                // Tiny residual momentum slide before coming to a dead stop
                a.x += Math.cos(a.angle) * a.vel * 0.15 * dt;
                a.y += Math.sin(a.angle) * a.vel * 0.15 * dt;
                keepInsideMap(a, this.mapDef, 9);
              }
              a.stance = a.vel < 12 ? "shoot" : "brake";

              // AWP scope-in timer while stopped
              if (w.key === "awp" && a.vel < 12) {
                a.scopeTimer += dt;
              }

              // Low-rank players occasionally shoot BEFORE fully stopping (bad run-and-gun habits!)
              const readyToStop = a.vel < 14 || Math.random() > csDiscipline;
              const scopeReady = w.key !== "awp" || a.scopeTimer >= (w.scopeTime || 0.22);
              if (a.reactTimer <= 0 && a.cd <= 0 && readyToStop && scopeReady && angleDiff(a.angle, desiredAng) < 0.35) {
                this._fireBullet(a, target, targetDist);
                // After finishing burst (or after an AWP shot), enter brief counter-strafe reposition!
                if (a.burstCount >= a.burstLimit || w.key === "awp") {
                  a.stance = "strafe";
                  a.strafeTimer = w.key === "awp" ? 0.42 : 0.24 + (1 - csDiscipline) * 0.18;
                }
              }
            }
          } else {
            // SMGs & Sidearms: Can move-and-shoot / strafe-spray cleanly!
            a.stance = "shoot";
            const strafeAng = desiredAng + (Math.PI / 2) * a.strafeDir * 0.7;
            const spd = baseSpeed * 0.78;
            a.x += Math.cos(strafeAng) * spd * dt;
            a.y += Math.sin(strafeAng) * spd * dt;
            a.vel = spd;
            keepInsideMap(a, this.mapDef, 9);
            a.strafeTimer -= dt;
            if (a.strafeTimer <= 0) { a.strafeDir *= -1; a.strafeTimer = 0.5 + Math.random() * 0.4; }
            if (a.reactTimer <= 0 && a.cd <= 0 && a.reloadTimer <= 0 && angleDiff(a.angle, desiredAng) < 0.4) {
              this._fireBullet(a, target, targetDist);
            }
          }
          return;
        }

        // No enemy currently in engagement LOS -> resume tactical navigation!
        a.lastTargetId = null;
        a.scopeTimer = 0;
        a.stance = "move";

        // If saving and finished path but still inside blast zone, keep running farther away!
        if (a.saving && a.pathIdx >= a.path.length && this.bomb.state === "planted") {
          if (Math.hypot(a.x - this.bomb.x, a.y - this.bomb.y) < 195) {
            const farPt = findSavePoint(a, this.bomb, this.mapDef);
            a.path = findWalkablePath(a.x, a.y, farPt.x, farPt.y, this.mapDef);
            a.pathIdx = 0;
          }
        }

        if (a.pathIdx < a.path.length) {
          const wp = a.path[a.pathIdx];
          const dx = wp.x - a.x, dy = wp.y - a.y;
          const dist = Math.hypot(dx, dy);
          let spd = baseSpeed;
          if (a.saving) spd *= 1.14;
          else if (a.weapon === "smg" || a.weapon === "pistol") spd *= 1.09;
          else if (a.weapon === "awp") spd *= 0.88;
          if (a.isMe && this.personalStyle === "aggressive") spd *= 1.10;
          if (dist <= 8) {
            a.pathIdx += 1;
            a.stuckTimer = 0;
            a.lastCheckX = a.x;
            a.lastCheckY = a.y;
            a.vel = Math.max(0, a.vel - 320 * dt);
          } else {
            a.vel = Math.min(spd, a.vel + 440 * dt);
            a.x += (dx / dist) * a.vel * dt;
            a.y += (dy / dist) * a.vel * dt;
            a.angle = lerpAngle(a.angle, Math.atan2(dy, dx), Math.min(1, dt * 9));
          }
          keepInsideMap(a, this.mapDef, 9);

          // Anti-Stuck Watchdog: detect wall snags within 0.35s and immediately reroute cleanly around buildings!
          a.stuckTimer += dt;
          if (a.stuckTimer >= 0.35) {
            const moved = Math.hypot(a.x - a.lastCheckX, a.y - a.lastCheckY);
            a.stuckTimer = 0;
            a.lastCheckX = a.x;
            a.lastCheckY = a.y;
            if (moved < 7 && a.pathIdx < a.path.length) {
              // Nudge clear of tight wall corner + recompute walkable Dijkstra path to destination
              const nudgeAng = a.angle + (Math.PI * 0.5) * a.strafeDir;
              a.x += Math.cos(nudgeAng) * 5;
              a.y += Math.sin(nudgeAng) * 5;
              a.strafeDir *= -1;
              keepInsideMap(a, this.mapDef, 10);
              const finalGoal = a.path[a.path.length - 1];
              const reroute = findWalkablePath(a.x, a.y, finalGoal.x, finalGoal.y, this.mapDef);
              if (reroute.length > 0 && Math.hypot(reroute[0].x - a.x, reroute[0].y - a.y) > 9) {
                a.path = reroute;
                a.pathIdx = 0;
              } else {
                a.pathIdx += 1;
              }
            }
          }
        } else {
          // Holding angle at destination: come to a crisp stop & sweep choke!
          a.stuckTimer = 0;
          a.vel = Math.max(0, a.vel - 520 * dt);
          if (w.key === "awp" && a.vel < 10) a.scopeTimer = Math.min(w.scopeTime || 0.22, a.scopeTimer + dt);
          const holdAim = a.side === "T" ? -Math.PI / 2 : Math.PI / 2;
          if (a.weapon === "awp") a.angle = lerpAngle(a.angle, holdAim + Math.sin(a.wigglePhase * 0.5) * 0.24, Math.min(1, dt * 4));
          else a.angle += Math.sin(a.wigglePhase) * dt * 0.55;
        }
      });

      // 3b. Dropped Gun Floor Pickups (eco & saving players upgrade off fallen Rifles/AWPs!)
      if (this.droppedGuns.length > 0) {
        for (let i = 0; i < this.agents.length; i++) {
          const ag = this.agents[i];
          if (!ag.alive) continue;
          const curPow = WEAPONS[ag.weapon]?.power || 0;
          for (let gIdx = this.droppedGuns.length - 1; gIdx >= 0; gIdx--) {
            const dg = this.droppedGuns[gIdx];
            const dPow = WEAPONS[dg.weapon]?.power || 0;
            if (dPow > curPow && Math.hypot(ag.x - dg.x, ag.y - dg.y) < 22) {
              const oldW = ag.weapon;
              ag.weapon = dg.weapon;
              ag.ammo = dg.ammo;
              ag.maxAmmo = WEAPONS[dg.weapon].mag || 30;
              ag.reloadTimer = 0;
              if (this.loadouts[ag.id]) this.loadouts[ag.id].weapon = dg.weapon;
              if (oldW && oldW !== "pistol") {
                this.droppedGuns[gIdx] = { x: ag.x, y: ag.y, weapon: oldW, ammo: WEAPONS[oldW]?.mag || 12 };
              } else {
                this.droppedGuns.splice(gIdx, 1);
              }
              if (global.TacticalSFX && ag.isMe) global.TacticalSFX.pickup();
              this.popups.push({ x: ag.x, y: ag.y - 18, text: `+${WEAPONS[ag.weapon].tag}`, color: "#F2B644", life: 0.75 });
              break;
            }
          }
        }
      }

      // 4. Bomb Carry, Dropped C4 Recovery, Plant & CT Defuse
      if (this.bomb.state === "dropped") {
        // Any alive T stepping within 20px recovers dropped C4!
        const picker = aliveTList.find((t) => Math.hypot(t.x - this.bomb.x, t.y - this.bomb.y) <= 22);
        if (picker) {
          this.bomb.state = "carried";
          this.bomb.carrierId = picker.id;
          if (global.TacticalSFX) global.TacticalSFX.pickup();
          this._pushFeed(`${picker.handle} recovers the C4!`, picker.team);
          this.casterLine = `${picker.handle} picks up the dropped bomb!`;
        } else {
          // Nearest non-player T routes to recover dropped C4
          const recT = [...aliveTList].filter((t) => !t.isMe && !t.saving)
            .sort((u, v) => Math.hypot(u.x - this.bomb.x, u.y - this.bomb.y) - Math.hypot(v.x - this.bomb.x, v.y - this.bomb.y))[0];
          if (recT && (recT.pathIdx >= recT.path.length || Math.hypot(recT.path[recT.path.length - 1].x - this.bomb.x, recT.path[recT.path.length - 1].y - this.bomb.y) > 36)) {
            recT.path = findWalkablePath(recT.x, recT.y, this.bomb.x, this.bomb.y, this.mapDef);
            recT.pathIdx = 0;
          }
          // CTs who spot dropped C4 hold nearby to lock down bomb recovery!
          const ctSpotter = aliveCTList.find((c) => Math.hypot(c.x - this.bomb.x, c.y - this.bomb.y) < 190 && hasLineOfSight(c.x, c.y, this.bomb.x, this.bomb.y, bldgs, this.smokes));
          if (ctSpotter) {
            aliveCTList.forEach((c) => {
              if (!c.isMe && !c.saving && Math.hypot(c.x - this.bomb.x, c.y - this.bomb.y) > 135 && c.pathIdx >= c.path.length) {
                c.path = findWalkablePath(c.x, c.y, this.bomb.x, this.bomb.y, this.mapDef);
                c.pathIdx = 0;
              }
            });
          }
        }
      } else if (this.bomb.state === "carried") {
        const carrier = this.agents.find((a) => a.id === this.bomb.carrierId && a.alive);
        if (carrier) {
          this.bomb.x = carrier.x; this.bomb.y = carrier.y;
          for (const [siteKey, box] of Object.entries(this.mapDef.sites)) {
            if (Math.hypot(carrier.x - box.cx, carrier.y - box.cy) < 48) {
              this.bomb.plantProg += dt * 0.85;
              if (this.bomb.plantProg >= 1) {
                this.bomb.state = "planted";
                this.bomb.site = siteKey;
                this.lastHitSite = siteKey;
                this.bomb.timer = this.bomb.maxTimer;
                this.bomb.plantProg = 0;
                this.saveAnnounced = false;
                if (global.TacticalSFX) global.TacticalSFX.c4Plant();
                this._pushFeed(`C4 PLANTED ON ${siteKey} by ${carrier.handle}`, carrier.team);
                this.casterLine = `Bomb planted on ${siteKey}! CTs rotating immediately for the defuse!`;
                this._triggerSiteRotation(siteKey, true);
              }
              break;
            }
          }
        } else {
          this.bomb.state = "dropped";
          this.bomb.carrierId = null;
          this.bomb.plantProg = 0;
        }
      } else if (this.bomb.state === "planted") {
        this.bomb.timer -= dt;
        if (global.TacticalSFX && this.bomb.timer > 0) {
          global.TacticalSFX.c4Beep(this.bomb.timer < 3.2);
        }
        const tWatchingBomb = aliveTList.some((t) => Math.hypot(t.x - this.bomb.x, t.y - this.bomb.y) < 220 && hasLineOfSight(t.x, t.y, this.bomb.x, this.bomb.y, bldgs, this.smokes));
        const fireOnBomb = this.molotovs.some((m) => Math.hypot(m.x - this.bomb.x, m.y - this.bomb.y) < m.r + 8);
        const defuseEligibleCTs = aliveCTList.filter((c) => !c.saving);

        if (!tWatchingBomb && !fireOnBomb && defuseEligibleCTs.length > 0) {
          const closestCT = [...defuseEligibleCTs].sort((u, v) => Math.hypot(u.x - this.bomb.x, u.y - this.bomb.y) - Math.hypot(v.x - this.bomb.x, v.y - this.bomb.y))[0];
          const distToBomb = Math.hypot(closestCT.x - this.bomb.x, closestCT.y - this.bomb.y);
          if (distToBomb <= 42) {
            if (this.bomb.defuserId !== closestCT.id) {
              this.bomb.defuserId = closestCT.id;
              this.casterLine = `${closestCT.handle} sticks the defuse on ${this.bomb.site} site!`;
              this.cb.onFeedUpdate?.();
            }
            const defuseRate = closestCT.util ? 1 / 1.8 : 1 / 2.8;
            this.bomb.defuseProg += dt * defuseRate;
            if (this.bomb.defuseProg >= 1) {
              if (global.TacticalSFX) global.TacticalSFX.c4Defuse();
              this._pushFeed(`${closestCT.handle} DEFUSES THE C4!`, closestCT.team);
              this.casterLine = `DEFUSED! ${closestCT.handle} saves the round with ${Math.max(0.2, this.bomb.timer).toFixed(1)}s left!`;
              this._finishRound("CT", "BOMB DEFUSED", true);
              return;
            }
          } else {
            this.bomb.defuserId = null;
            if (closestCT.pathIdx >= closestCT.path.length) {
              closestCT.path = corridorRouteToPoint(closestCT, { x: this.bomb.x, y: this.bomb.y }, this.bomb.site, this.mapDef);
              closestCT.pathIdx = 0;
            }
          }
        } else {
          this.bomb.defuserId = null;
        }

        if (this.bomb.timer <= 0) {
          if (global.TacticalSFX) global.TacticalSFX.c4Explode();
          // Real CS C4 Blast Radius: anyone caught inside 165px dies & loses gear; saving players outside keep their guns!
          this.explosions.push({ x: this.bomb.x, y: this.bomb.y, r: 20, maxR: 170, life: 0.72, maxLife: 0.72 });
          this.agents.forEach((ag) => {
            if (ag.alive && Math.hypot(ag.x - this.bomb.x, ag.y - this.bomb.y) < 165) {
              ag.alive = false;
              ag.hp = 0;
              this.deaths.push({ x: ag.x, y: ag.y, team: ag.team, age: 0 });
            }
          });
          const savedCTs = this.agents.filter((ag) => ag.side === "CT" && ag.alive);
          this._pushFeed(`C4 DETONATED ON ${this.bomb.site}!`, this.mySide === "T" ? "my" : "opp");
          this.casterLine = savedCTs.length > 0
            ? `BOOM! ${this.bomb.site} explodes — ${savedCTs.map((c) => c.handle).join(", ")} saved ${savedCTs.length > 1 ? "their gear" : "a weapon"}!`
            : `BOOM! ${this.bomb.site} site explodes — Attackers take the round!`;
          this._finishRound("T", "BOMB DETONATED", true);
          return;
        }
      }

      // 5. Late-Round Collapse onto Active Site (skip players who are saving or already holding the site!)
      if (this.roundClock > 8.5) {
        const focusSite = this.bomb.state === "planted" ? this.bomb.site : (this.spottedSite || "A");
        const target = this.bomb.state === "planted" ? { x: this.bomb.x, y: this.bomb.y }
          : this.bomb.state === "dropped" ? { x: this.bomb.x, y: this.bomb.y }
          : (focusSite === "A" ? nodes.aSite : nodes.bSite);
        this.agents.forEach((a) => {
          if (a.alive && a.pathIdx >= a.path.length && !a.isMe && !a.saving && this.bomb.defuserId !== a.id) {
            if (a.weapon === "awp" && this.bomb.state !== "planted" && this.roundClock < 13.5) return;
            if (Math.hypot(a.x - target.x, a.y - target.y) <= 48) return;
            a.path = corridorRouteToPoint(a, target, focusSite, this.mapDef);
            a.pathIdx = 0;
          }
        });
      }

      // 6. Round Win / Elimination Checks
      const remT = this.agents.filter((a) => a.side === "T" && a.alive).length;
      const remCT = this.agents.filter((a) => a.side === "CT" && a.alive).length;
      if (remCT === 0) this._finishRound("T", "DEFENDERS ELIMINATED", this.bomb.state === "planted");
      else if (remT === 0 && this.bomb.state !== "planted") this._finishRound("CT", "ATTACKERS ELIMINATED", false);
      else if (this.roundClock > 26) this._finishRound(this.bomb.state === "planted" ? "T" : "CT", "TIME EXPIRED", this.bomb.state === "planted");
    }

    _pushFeed(text, team) {
      this.killfeed.unshift({ text, team });
      this.killfeed = this.killfeed.slice(0, 7);
      this.cb.onFeedUpdate?.();
    }

    _finishRound(winningSide, reason, bombPlanted) {
      if (this.rafId) { cancelAnimationFrame(this.rafId); this.rafId = null; }
      const myWon = winningSide === this.mySide;
      if (myWon) this.myScore += 1; else this.oppScore += 1;
      if (global.TacticalSFX) global.TacticalSFX.roundEnd(myWon);
      this._awardRoundEconomy(myWon, bombPlanted);

      const shortCode = reason.includes("DEFUS") ? "DEF" : reason.includes("DETON") ? "C4" : reason.includes("TIME") ? "TIME" : "ELIM";
      this.roundHistory.push({
        round: this.round,
        myWon,
        side: this.mySide,
        reason,
        code: shortCode,
        myScore: this.myScore,
        oppScore: this.oppScore,
      });

      this.roundBanner = `${myWon ? "ROUND WON" : "ROUND LOST"} · ${reason}`;
      if (this.highlights.length < 6 && (this.round === 1 || this.round === 12 || this.myScore === 12 || this.oppScore === 12)) {
        this.highlights.push(`R${this.round} (${this.myScore}-${this.oppScore}): ${reason}.`);
      }

      // Authentic CS2 MR12 + Real MR3 Overtime ($10,000 start money at 12-12, 15-15, etc.!)
      let isOver = false;
      if (!this.inOvertime) {
        if ((this.myScore >= 13 || this.oppScore >= 13) && Math.abs(this.myScore - this.oppScore) >= 2) {
          isOver = true;
        } else if (this.myScore === 12 && this.oppScore === 12) {
          this.inOvertime = true;
          this.otTarget = 16;
        }
      } else {
        if ((this.myScore >= this.otTarget || this.oppScore >= this.otTarget) && Math.abs(this.myScore - this.oppScore) >= 2) {
          isOver = true;
        } else if (this.myScore === this.otTarget - 1 && this.oppScore === this.otTarget - 1) {
          this.otTarget += 3; // Next OT period!
        }
        if (this.round >= 36) isOver = true;
      }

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
        this.myLossStreak = 0; this.oppLossStreak = 0;
        Object.values(this.loadouts).forEach((ld) => { ld.money = 800; ld.weapon = "pistol"; ld.armor = false; ld.util = false; });
        this.roundBanner += ` · HALFTIME PISTOL ROUND (${this.mySide}-SIDE)`;
      } else if (this.inOvertime && (this.round === 25 || (this.round > 25 && (this.round - 25) % 3 === 0))) {
        this.mySide = this.mySide === "T" ? "CT" : "T";
        this.myLossStreak = 0; this.oppLossStreak = 0;
        Object.values(this.loadouts).forEach((ld) => { ld.money = 10000; ld.weapon = "pistol"; ld.armor = false; ld.util = false; });
        this.roundBanner += ` · OVERTIME MR3 ($10K · ${this.mySide}-SIDE)`;
      }
      this.phase = "pre_round";
      this._aiBuyAll();
      this._rollRoundTeamIntent();
      this._setupPreviewAgents();
      this.draw();
      this.cb.onUpdate?.();
      this.cb.onFeedUpdate?.();

      if (this.autoPlay) {
        this.autoTimer = setTimeout(() => { if (this.phase === "pre_round") this.startNextRound(); }, 750);
      }
    }

    simCurrentRound() {
      if (this.phase === "match_end") return;
      if (this.phase !== "live") {
        if (this.autoBuy) this._autoBuyForPlayer(this.ctx.friendlyRoster[0], true);
        this.startNextRound();
      }
      let guard = 0;
      while (this.phase === "live" && guard < 550) { this._step(0.12); guard += 1; }
      this.draw();
    }

    simToFinish() {
      let guard = 0;
      this.autoPlay = false;
      const prevAutoBuy = this.autoBuy;
      this.autoBuy = true;
      while (this.phase !== "match_end" && guard < 36) { this.simCurrentRound(); guard += 1; }
      this.autoBuy = prevAutoBuy;
    }

    getFinalSummary() {
      const me = this.stats["me"] || { kills: 0, deaths: 0, assists: 0, dmg: 0 };
      const totalRounds = Math.max(1, this.myScore + this.oppScore);
      const adr = Math.max(45, Math.min(135, Math.round(me.dmg / totalRounds + me.kills * 1.4)));
      const rating = Number(Math.max(0.55, Math.min(1.9, (me.kills / Math.max(1, me.deaths)) * 0.6 + (adr / 100) * 0.5)).toFixed(2));
      const hl = this.highlights.length ? this.highlights.slice(-4) : [`Final score ${this.myScore}-${this.oppScore} on ${this.ctx.map.name}.`];
      return { myScore: this.myScore, oppScore: this.oppScore, myKills: me.kills, myDeaths: me.deaths, myAssists: me.assists, myAdr: adr, myRating: rating, highlights: hl };
    }

    /* ---------- 60fps Draw Frame (Pre-Baked SimpleRadar + Live Dynamic Layer) ---------- */

    draw() {
      if (!this.canvas) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (this.canvas.width !== W * dpr || this.canvas.height !== H * dpr) {
        this.canvas.width = W * dpr;
        this.canvas.height = H * dpr;
      }
      if (!this.bakedMap || this.bakedDpr !== dpr) {
        this.bakedMap = bakeSimpleRadarCanvas(this.mapDef, dpr, () => {
          this.bakedMap = null;
          this.draw();
        });
        this.bakedDpr = dpr;
      }

      const c = this.canvas.getContext("2d");
      c.save();
      c.scale(dpr, dpr);

      // 1. Blit pre-baked SimpleRadar map in 1 draw call!
      if (this.bakedMap) {
        c.drawImage(this.bakedMap, 0, 0, W, H);
      }

      // 1b. Optional Combat Kill/Death Heatmap Overlay
      if (this.showHeatmap && this.heatmapEvents.length > 0) {
        this.heatmapEvents.forEach((ev) => {
          const hg = c.createRadialGradient(ev.x, ev.y, 2, ev.x, ev.y, 32);
          if (ev.isMe && ev.kind === "kill") {
            hg.addColorStop(0, "rgba(197, 214, 92, 0.42)");
            hg.addColorStop(1, "rgba(197, 214, 92, 0)");
          } else if (ev.kind === "death") {
            hg.addColorStop(0, ev.team === "my" ? "rgba(44, 112, 240, 0.34)" : "rgba(232, 56, 48, 0.38)");
            hg.addColorStop(1, "rgba(0, 0, 0, 0)");
          } else {
            hg.addColorStop(0, "rgba(242, 182, 68, 0.22)");
            hg.addColorStop(1, "rgba(0, 0, 0, 0)");
          }
          c.fillStyle = hg;
          c.beginPath(); c.arc(ev.x, ev.y, 32, 0, Math.PI * 2); c.fill();
        });
      }

      // 2. Pre-Round Tactical Route Previews + Live Queued Waypoint Line for Player
      if (this.phase === "pre_round") {
        this.agents.filter((a) => a.team === "my").forEach((a) => {
          if (!a.path.length) return;
          c.save();
          c.setLineDash(a.isMe ? [6, 4] : [3, 6]);
          c.strokeStyle = a.isMe ? "#16181E" : a.weapon === "awp" ? "rgba(210, 130, 18, 0.7)" : "rgba(38, 90, 210, 0.55)";
          c.lineWidth = a.isMe ? 3.2 : 1.8;
          c.beginPath(); c.moveTo(a.x, a.y); a.path.forEach((pt) => c.lineTo(pt.x, pt.y)); c.stroke();
          if (a.isMe) {
            c.strokeStyle = "#C5D65C"; c.lineWidth = 1.8;
            c.beginPath(); c.moveTo(a.x, a.y); a.path.forEach((pt) => c.lineTo(pt.x, pt.y)); c.stroke();
            const end = a.path[a.path.length - 1];
            c.setLineDash([]); c.fillStyle = "#16181E"; c.beginPath(); c.arc(end.x, end.y, 7, 0, Math.PI * 2); c.fill();
            c.strokeStyle = "#C5D65C"; c.lineWidth = 2; c.stroke();
          }
          c.restore();
        });
      } else if (this.phase === "live") {
        const me = this.agents.find((a) => a.isMe && a.alive);
        if (me && me.pathIdx < me.path.length) {
          c.save();
          c.setLineDash([4, 4]);
          c.strokeStyle = "rgba(197, 214, 92, 0.75)";
          c.lineWidth = 2;
          c.beginPath();
          c.moveTo(me.x, me.y);
          for (let i = me.pathIdx; i < me.path.length; i++) c.lineTo(me.path[i].x, me.path[i].y);
          c.stroke();
          c.setLineDash([]);
          const end = me.path[me.path.length - 1];
          c.fillStyle = "#C5D65C"; c.strokeStyle = "#12141A"; c.lineWidth = 1.5;
          c.beginPath(); c.arc(end.x, end.y, 4.5, 0, Math.PI * 2); c.fill(); c.stroke();
          c.restore();
        }
      }

      const bldgs = this.mapDef.buildings;

      // 3. Crackling Molotov Fire Pools
      this.molotovs.forEach((m) => {
        const fl = 0.88 + Math.sin(this.roundClock * 20 + m.x) * 0.12;
        const g = c.createRadialGradient(m.x, m.y, 3, m.x, m.y, m.r * fl);
        g.addColorStop(0, "rgba(255, 224, 102, 0.85)");
        g.addColorStop(0.45, "rgba(245, 118, 30, 0.72)");
        g.addColorStop(0.8, "rgba(196, 38, 22, 0.48)");
        g.addColorStop(1, "rgba(196, 38, 22, 0)");
        c.fillStyle = g; c.beginPath(); c.arc(m.x, m.y, m.r * fl, 0, Math.PI * 2); c.fill();
        // Flickering fire lobes
        for (let k = 0; k < 5; k++) {
          const ang = (k / 5) * Math.PI * 2 + this.roundClock * 2.2;
          const dist = m.r * (0.35 + 0.18 * Math.sin(this.roundClock * 16 + k * 2));
          c.fillStyle = k % 2 === 0 ? "rgba(255, 190, 60, 0.62)" : "rgba(235, 76, 26, 0.55)";
          c.beginPath(); c.arc(m.x + Math.cos(ang) * dist, m.y + Math.sin(ang) * dist, 6.5, 0, Math.PI * 2); c.fill();
        }
      });

      // 3b. HE Frag Explosive Shockwaves
      (this.explosions || []).forEach((ex) => {
        const ratio = Math.max(0, ex.life / (ex.maxLife || 0.48));
        c.save();
        const eg = c.createRadialGradient(ex.x, ex.y, 4, ex.x, ex.y, ex.r);
        eg.addColorStop(0, `rgba(255, 240, 180, ${0.85 * ratio})`);
        eg.addColorStop(0.45, `rgba(255, 115, 32, ${0.65 * ratio})`);
        eg.addColorStop(1, "rgba(200, 32, 20, 0)");
        c.fillStyle = eg;
        c.beginPath(); c.arc(ex.x, ex.y, ex.r, 0, Math.PI * 2); c.fill();
        c.strokeStyle = `rgba(255, 210, 120, ${0.9 * ratio})`;
        c.lineWidth = 3 * ratio;
        c.beginPath(); c.arc(ex.x, ex.y, ex.r * 0.92, 0, Math.PI * 2); c.stroke();
        c.restore();
      });

      // 4. Floor Death Markers & Dropped Primary Guns
      this.deaths.forEach((d) => {
        if (d.age < 0.6) {
          c.strokeStyle = d.team === "my" ? `rgba(28, 92, 224, ${1 - d.age / 0.6})` : `rgba(214, 48, 44, ${1 - d.age / 0.6})`;
          c.lineWidth = 2.5; c.beginPath(); c.arc(d.x, d.y, 8 + d.age * 34, 0, Math.PI * 2); c.stroke();
        }
        c.strokeStyle = d.team === "my" ? "#1E4EB8" : "#B82925";
        c.lineWidth = 2.4;
        c.beginPath(); c.moveTo(d.x - 5, d.y - 5); c.lineTo(d.x + 5, d.y + 5); c.moveTo(d.x + 5, d.y - 5); c.lineTo(d.x - 5, d.y + 5); c.stroke();
      });
      (this.droppedGuns || []).forEach((dg) => {
        c.save();
        const isAwp = dg.weapon === "awp";
        const isRifle = dg.weapon === "rifle";
        c.fillStyle = isAwp ? "#F2B644" : isRifle ? "#D8C89C" : "#9AA6B8";
        c.strokeStyle = "#12141A";
        c.lineWidth = 1.2;
        const gw = isAwp ? 15 : isRifle ? 12 : 9;
        c.fillRect(dg.x - gw / 2, dg.y - 2.2, gw, 4.4);
        c.strokeRect(dg.x - gw / 2, dg.y - 2.2, gw, 4.4);
        c.restore();
      });

      // 5. Thrown Grenades (Smoke, Flashbang, HE Frag, Molotov)
      this.nades.forEach((n) => {
        if (n.t < 0) return;
        const p = Math.min(1, n.t / n.dur), arc = Math.sin(p * Math.PI) * 26;
        const x = n.sx + (n.tx - n.sx) * p, y = n.sy + (n.ty - n.sy) * p - arc;
        c.save(); c.setLineDash([3, 3]); c.strokeStyle = "rgba(18, 20, 26, 0.72)"; c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(n.sx, n.sy); c.lineTo(x, y); c.stroke(); c.restore();
        const nCol = n.type === "molly" ? "#F06A24" : n.type === "flash" ? "#FFFFFF" : n.type === "he" ? "#5A8A3C" : "#C4CCD6";
        c.fillStyle = nCol;
        c.strokeStyle = "#12141A"; c.lineWidth = 1.6;
        c.beginPath(); c.arc(x, y, 4.8, 0, Math.PI * 2); c.fill(); c.stroke();
      });

      // 6. TRUE Raycasted Line-of-Sight Vision Cones (Physically clipped by Buildings & Smokes!)
      this.agents.forEach((a) => {
        if (!a.alive) return;
        if (this.fogOfWar && a.team === "opp" && !a.spotted) return;
        const isAwp = a.weapon === "awp";
        const coneLen = isAwp ? 170 : a.isMe ? 98 : 82;
        const spread = isAwp ? 0.16 : 0.44;
        const poly = computeVisionPolygon(a.x, a.y, a.angle, coneLen, spread, bldgs, this.smokes, isAwp ? 10 : 18);
        const grad = c.createRadialGradient(a.x, a.y, 4, a.x, a.y, coneLen);
        if (isAwp) { grad.addColorStop(0, "rgba(238, 162, 32, 0.46)"); grad.addColorStop(1, "rgba(238, 162, 32, 0)"); }
        else if (a.isMe) { grad.addColorStop(0, "rgba(197, 214, 92, 0.48)"); grad.addColorStop(1, "rgba(197, 214, 92, 0)"); }
        else if (a.team === "my") { grad.addColorStop(0, "rgba(44, 112, 240, 0.34)"); grad.addColorStop(1, "rgba(44, 112, 240, 0)"); }
        else { grad.addColorStop(0, "rgba(220, 56, 52, 0.34)"); grad.addColorStop(1, "rgba(220, 56, 52, 0)"); }
        c.fillStyle = grad;
        c.beginPath();
        c.moveTo(poly[0].x, poly[0].y);
        for (let i = 1; i < poly.length; i++) c.lineTo(poly[i].x, poly[i].y);
        c.closePath();
        c.fill();

        // Scoped AWP laser sightline when stopped!
        if (isAwp && a.vel < 14 && a.scopeTimer >= 0.12) {
          const laserDist = raycastLOSDist(a.x, a.y, a.angle, 390, bldgs, this.smokes, false);
          c.save();
          c.strokeStyle = "rgba(242, 182, 68, 0.58)";
          c.lineWidth = 1.4;
          c.setLineDash([4, 4]);
          c.beginPath();
          c.moveTo(a.x, a.y);
          c.lineTo(a.x + Math.cos(a.angle) * laserDist, a.y + Math.sin(a.angle) * laserDist);
          c.stroke();
          c.restore();
        }
      });

      // 7. Bullet Tracers & Wall/Hit Sparks
      this.tracers.forEach((t) => {
        c.strokeStyle = t.color; c.globalAlpha = Math.max(0, t.life / t.maxLife); c.lineWidth = t.thick || 2.0;
        c.beginPath(); c.moveTo(t.x1, t.y1); c.lineTo(t.x2, t.y2); c.stroke(); c.globalAlpha = 1;
      });
      this.sparks.forEach((sp) => {
        c.fillStyle = sp.color; c.globalAlpha = Math.max(0, sp.life * 4); c.fillRect(sp.x - 1.5, sp.y - 1.5, 3, 3); c.globalAlpha = 1;
      });

      // 8. Dropped or Planted C4 Beacon, Blast Warning Ring & Defuse Progress Ring
      if (this.bomb.state === "dropped") {
        const pulse = (this.roundClock * 24) % 24;
        c.strokeStyle = `rgba(242, 182, 68, ${1 - pulse / 24})`; c.lineWidth = 2.4;
        c.beginPath(); c.arc(this.bomb.x, this.bomb.y, 7 + pulse, 0, Math.PI * 2); c.stroke();
        c.fillStyle = "#F2B644"; c.fillRect(this.bomb.x - 5.5, this.bomb.y - 5.5, 11, 11);
        c.strokeStyle = "#12141A"; c.lineWidth = 1.5; c.strokeRect(this.bomb.x - 5.5, this.bomb.y - 5.5, 11, 11);
        c.fillStyle = "#12141A"; c.fillRect(this.bomb.x - 32, this.bomb.y - 23, 64, 13);
        c.fillStyle = "#F2B644";
        c.font = "800 8.5px 'JetBrains Mono', monospace"; c.textAlign = "center"; c.textBaseline = "middle";
        c.fillText("C4 DOWN", this.bomb.x, this.bomb.y - 16.5);
      } else if (this.bomb.state === "planted") {
        const anyoneSaving = this.agents.some((ag) => ag.alive && ag.saving);
        if (anyoneSaving || this.bomb.timer < 3.0) {
          c.save();
          c.setLineDash([6, 5]);
          c.strokeStyle = "rgba(235, 72, 60, 0.36)";
          c.lineWidth = 1.6;
          c.beginPath(); c.arc(this.bomb.x, this.bomb.y, 165, 0, Math.PI * 2); c.stroke();
          c.setLineDash([]);
          c.restore();
        }
        const pulse = (this.roundClock * 34) % 34;
        c.strokeStyle = `rgba(220, 42, 38, ${1 - pulse / 34})`; c.lineWidth = 3;
        c.beginPath(); c.arc(this.bomb.x, this.bomb.y, 8 + pulse, 0, Math.PI * 2); c.stroke();
        c.fillStyle = "#D92B27"; c.fillRect(this.bomb.x - 6, this.bomb.y - 6, 12, 12);
        c.strokeStyle = "#12141A"; c.lineWidth = 1.5; c.strokeRect(this.bomb.x - 6, this.bomb.y - 6, 12, 12);
        c.fillStyle = "#12141A"; c.fillRect(this.bomb.x - 42, this.bomb.y - 26, 84, 14);
        c.fillStyle = this.bomb.defuserId ? "#7AC0FF" : "#FF908C";
        c.font = "800 9.5px 'JetBrains Mono', monospace"; c.textAlign = "center"; c.textBaseline = "middle";
        c.fillText(this.bomb.defuserId ? `DEFUSE ${Math.round(this.bomb.defuseProg * 100)}%` : `C4 ${Math.max(0, this.bomb.timer).toFixed(1)}s`, this.bomb.x, this.bomb.y - 19);
        if (this.bomb.defuseProg > 0) {
          c.strokeStyle = "#2E7CF6"; c.lineWidth = 4;
          c.beginPath(); c.arc(this.bomb.x, this.bomb.y, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * this.bomb.defuseProg); c.stroke();
        }
      }

      // 9. Pro Broadcast Player Tokens with Live HP/Armor Bars, Counter-Strafe Indicator, Blind, Cover & Save Badges!
      this.agents.forEach((a) => {
        if (!a.alive) return;
        if (this.fogOfWar && a.team === "opp" && !a.spotted) return;
        const r = a.isMe ? 11 : 9.5;
        if (a.isMe) {
          const halo = 15 + Math.sin(this.roundClock * 5) * 2.5;
          c.strokeStyle = "#16181E"; c.lineWidth = 3.2; c.beginPath(); c.arc(a.x, a.y, halo, 0, Math.PI * 2); c.stroke();
          c.strokeStyle = "#C5D65C"; c.lineWidth = 2; c.beginPath(); c.arc(a.x, a.y, halo, 0, Math.PI * 2); c.stroke();
        }
        // Counter-Strafed / Stopped-to-Shoot accuracy ring!
        if (this.phase === "live" && (a.stance === "shoot" || a.stance === "brake") && a.vel < 14 && (a.weapon === "rifle" || a.weapon === "awp" || a.weapon === "deagle")) {
          c.strokeStyle = "rgba(255, 255, 255, 0.55)";
          c.lineWidth = 1.4;
          c.beginPath(); c.arc(a.x, a.y, r + 4.5, 0, Math.PI * 2); c.stroke();
        }
        if (a.muzzle > 0) {
          const mx = a.x + Math.cos(a.angle) * (r + 7), my = a.y + Math.sin(a.angle) * (r + 7);
          c.fillStyle = "#FFF3C4"; c.beginPath(); c.arc(mx, my, 4.5, 0, Math.PI * 2); c.fill();
        }
        c.beginPath(); c.arc(a.x, a.y, r, 0, Math.PI * 2);
        c.fillStyle = a.isMe ? "#C5D65C" : a.team === "my" ? "#2962E0" : "#D13834";
        c.fill(); c.lineWidth = 2.2; c.strokeStyle = "#101218"; c.stroke();

        // Flashbang full-white blind overlay!
        if (a.blinded > 0.25) {
          c.save();
          c.globalAlpha = Math.min(0.85, a.blinded * 0.6);
          c.fillStyle = "#FFFFFF";
          c.beginPath(); c.arc(a.x, a.y, r + 2, 0, Math.PI * 2); c.fill();
          c.restore();
        }

        const hpRatio = Math.max(0, Math.min(1, a.hp / 100));
        c.strokeStyle = a.weapon === "awp" ? "#F2B644" : "#FFFFFF";
        c.lineWidth = 2; c.beginPath(); c.arc(a.x, a.y, r + 2.4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * hpRatio); c.stroke();

        if (this.bomb.state === "carried" && this.bomb.carrierId === a.id) {
          if (this.bomb.plantProg > 0) {
            c.strokeStyle = "#E5A53A"; c.lineWidth = 3;
            c.beginPath(); c.arc(a.x, a.y, r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * this.bomb.plantProg); c.stroke();
          }
          c.fillStyle = "#F2B644"; c.strokeStyle = "#12141A"; c.lineWidth = 1;
          c.fillRect(a.x + r - 2, a.y - r - 2, 6, 6); c.strokeRect(a.x + r - 2, a.y - r - 2, 6, 6);
        }
        c.fillStyle = a.isMe ? "#12141A" : "#FFFFFF";
        c.font = "800 9.5px 'JetBrains Mono', monospace"; c.textAlign = "center"; c.textBaseline = "middle";
        c.fillText(String(a.num), a.x, a.y + 0.5);

        // Mini Live Health Bar + Armor Strip directly below player token!
        if (this.phase === "live") {
          const bw = 24, bx = a.x - bw / 2, by = a.y + r + 4;
          c.fillStyle = "rgba(12, 14, 18, 0.85)";
          c.fillRect(bx - 1, by - 1, bw + 2, a.armor > 0 ? 6 : 4);
          c.fillStyle = a.hp > 60 ? "#68D36E" : a.hp > 30 ? "#F2B644" : "#E84843";
          c.fillRect(bx, by, bw * hpRatio, 2.5);
          if (a.armor > 0) {
            c.fillStyle = "#5BA8FF";
            c.fillRect(bx, by + 3, bw * Math.min(1, a.armor / 100), 1.5);
          }
        }

        // Player Nametag + Live Tactical Status (BLIND / SAVE / COVER / RLD)
        const baseTag = a.weapon === "awp" ? `${a.handle.slice(0, 6)}*` : a.handle.slice(0, 8);
        const isBlind = a.blinded > 0.35;
        const isSave = this.phase === "live" && a.saving;
        const isCover = this.phase === "live" && a.coverTimer > 0 && Boolean(a.coverGoal);
        const tag = isBlind ? "⚡BLIND" : isSave ? "SAVE" : isCover ? "COVER" : a.reloadTimer > 0 ? "RLD..." : baseTag;
        const tw = Math.max(32, tag.length * 6 + 8);
        c.fillStyle = isBlind ? "#FFFFFF" : isSave ? "#F2B644" : isCover ? "#58D1EB" : a.isMe ? "#12141A" : "rgba(14, 16, 22, 0.86)";
        c.fillRect(a.x - tw / 2, a.y - r - 16, tw, 12);
        c.fillStyle = (isBlind || isSave || isCover) ? "#12141A" : a.reloadTimer > 0 ? "#F2B644" : a.isMe ? "#C5D65C" : a.team === "my" ? "#9EC0FF" : "#FFA8A5";
        c.font = "800 8.5px 'JetBrains Mono', monospace";
        c.fillText(tag, a.x, a.y - r - 10);
      });

      // 10. Billowing Volumetric Smoke Clouds (Block Vision!)
      this.smokes.forEach((s) => {
        const fade = Math.min(1, s.life / 1.8);
        c.save(); c.globalAlpha = 0.80 * fade;
        s.puffs.forEach((pf) => {
          const drift = Math.sin(this.roundClock * 1.4 + pf.phase) * 2;
          c.fillStyle = "#D4DCE6"; c.beginPath(); c.arc(s.x + pf.ox * s.scale + drift, s.y + pf.oy * s.scale, pf.r * s.scale, 0, Math.PI * 2); c.fill();
        });
        c.restore();
      });

      // 11. Flash Rings & Damage Popups
      this.flashes.forEach((f) => {
        c.strokeStyle = f.color || "#FFFFFF"; c.globalAlpha = Math.max(0, f.life / (f.maxLife || 0.5));
        c.lineWidth = 2.5; c.beginPath(); c.arc(f.x, f.y, f.r, 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1;
      });
      this.popups.forEach((pp) => {
        c.globalAlpha = Math.max(0, Math.min(1, pp.life * 2));
        c.lineJoin = "round";
        c.lineWidth = 3; c.strokeStyle = "#12141A"; c.font = "800 10px 'JetBrains Mono', monospace"; c.textAlign = "center";
        c.strokeText(pp.text, pp.x, pp.y); c.fillStyle = pp.color; c.fillText(pp.text, pp.x, pp.y); c.globalAlpha = 1;
      });

      // 12. Top-Left Broadcast Pill + Armed Grenade / Pause / Overtime Indicator
      c.fillStyle = "rgba(12, 14, 18, 0.88)"; c.fillRect(10, 10, 290, 22);
      c.fillStyle = this.inOvertime ? "#F2B644" : "#C5D65C"; c.fillRect(10, 10, 4, 22);
      c.fillStyle = "#E9E6DD"; c.font = "800 10px 'JetBrains Mono', monospace"; c.textAlign = "left"; c.textBaseline = "middle";
      const fogTag = this.fogOfWar ? " · LOS" : "";
      const otTag = this.inOvertime ? " · OT" : "";
      c.fillText(`${this.ctx.map.name.toUpperCase()} · R${this.round}${otTag} · ${(this.ctx.rankLabel || "LOCAL").toUpperCase()}${fogTag}`, 20, 21);

      if (this.paused && this.phase === "live") {
        c.fillStyle = "rgba(242, 182, 68, 0.95)";
        c.fillRect(W - 140, 10, 130, 22);
        c.fillStyle = "#12141A";
        c.font = "800 10px 'JetBrains Mono', monospace";
        c.textAlign = "center";
        c.fillText("II PAUSED", W - 75, 21);
      } else if (this.armedNade && this.phase === "live") {
        c.fillStyle = "rgba(197, 214, 92, 0.94)";
        c.fillRect(W - 220, 10, 210, 22);
        c.fillStyle = "#12141A";
        c.font = "800 10px 'JetBrains Mono', monospace";
        c.textAlign = "center";
        c.fillText(`CLICK MAP TO THROW ${this.armedNade.toUpperCase()}!`, W - 115, 21);
      }

      c.restore();
    }
  }

  /* ---------- Persistent Custom Map Store (Edit Built-In Maps OR Upload Custom Maps) ---------- */
  const CUSTOM_MAPS_KEY = "strikezone_custom_maps_v1";
  const BUILTIN_META = [
    { key: "de_dust2", name: "Dust II", layout: "dust2" },
    { key: "de_mirage", name: "Mirage", layout: "mirage" },
    { key: "de_inferno", name: "Inferno", layout: "inferno" },
  ];
  const deepClone = (obj) => JSON.parse(JSON.stringify(obj));

  const DEFAULT_MAPS = {
    dust2: deepClone(MAPS.dust2),
    mirage: deepClone(MAPS.mirage),
    inferno: deepClone(MAPS.inferno),
  };

  let customStore = {}; // { [layoutKey]: { name: string, data: mapDef } }

  function sanitizeMapData(raw, fallbackLayout = "dust2") {
    const base = deepClone(DEFAULT_MAPS[fallbackLayout] || DEFAULT_MAPS.dust2);
    if (!raw || typeof raw !== "object") return base;
    const merged = {
      ...base,
      ...raw,
      theme: { ...base.theme, ...(raw.theme || {}) },
      rooms: Array.isArray(raw.rooms) ? raw.rooms : base.rooms,
      buildings: Array.isArray(raw.buildings) ? raw.buildings : base.buildings,
      accessPoints: Array.isArray(raw.accessPoints) ? raw.accessPoints : (base.accessPoints || []),
      backdropBuildings: Array.isArray(raw.backdropBuildings) ? raw.backdropBuildings : (base.backdropBuildings || []),
      stairs: Array.isArray(raw.stairs) ? raw.stairs : (base.stairs || []),
      doors: Array.isArray(raw.doors) ? raw.doors : (base.doors || []),
      props: Array.isArray(raw.props) ? raw.props : (base.props || []),
      callouts: Array.isArray(raw.callouts) ? raw.callouts : (base.callouts || []),
      sites: raw.sites && raw.sites.A && raw.sites.B ? raw.sites : base.sites,
      spawns: raw.spawns && raw.spawns.CT && raw.spawns.T ? raw.spawns : base.spawns,
      spawnPads: raw.spawnPads && raw.spawnPads.T && raw.spawnPads.CT ? raw.spawnPads : base.spawnPads,
      nodes: raw.nodes && typeof raw.nodes === "object" ? { ...base.nodes, ...raw.nodes } : base.nodes,
      routes: raw.routes && typeof raw.routes === "object" ? { ...base.routes, ...raw.routes } : base.routes,
      awpPerches: raw.awpPerches && raw.awpPerches.T && raw.awpPerches.CT ? raw.awpPerches : base.awpPerches,
      smokes: raw.smokes && typeof raw.smokes === "object" ? { ...base.smokes, ...raw.smokes } : base.smokes,
    };
    return merged;
  }

  function syncMapsFromStore() {
    Object.keys(MAPS).forEach((k) => {
      if (!DEFAULT_MAPS[k] && k !== "dust" && k !== "overpass") delete MAPS[k];
    });
    Object.entries(DEFAULT_MAPS).forEach(([k, v]) => {
      MAPS[k] = deepClone(v);
    });
    Object.entries(customStore).forEach(([layoutKey, entry]) => {
      if (entry && entry.data) {
        MAPS[layoutKey] = sanitizeMapData(entry.data, DEFAULT_MAPS[layoutKey] ? layoutKey : "dust2");
      }
    });
    MAPS.dust = MAPS.dust2;
    MAPS.overpass = MAPS.inferno;
  }

  function loadCustomMaps() {
    try {
      if (typeof localStorage === "undefined") return;
      const raw = localStorage.getItem(CUSTOM_MAPS_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        customStore = parsed;
        syncMapsFromStore();
      }
    } catch (_) {
      customStore = {};
    }
  }

  function persistCustomStore() {
    try {
      if (typeof localStorage === "undefined") return { ok: true };
      localStorage.setItem(CUSTOM_MAPS_KEY, JSON.stringify(customStore));
      return { ok: true };
    } catch (err) {
      return { ok: false, message: "Browser storage full — try a smaller/compressed image or export as JSON." };
    }
  }

  function saveCustomMap(layoutKey, displayName, mapData) {
    const cleanKey = String(layoutKey || "")
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, "_")
      .replace(/^_+|_+$/g, "") || `custom_${Date.now()}`;
    const cleanName = String(displayName || cleanKey).trim().slice(0, 32) || cleanKey;
    const fallback = DEFAULT_MAPS[cleanKey] ? cleanKey : "dust2";
    const cleanData = sanitizeMapData(deepClone(mapData), fallback);
    const prev = customStore[cleanKey];
    customStore[cleanKey] = { name: cleanName, data: cleanData };
    const saved = persistCustomStore();
    if (!saved.ok) {
      if (prev) customStore[cleanKey] = prev;
      else delete customStore[cleanKey];
      return saved;
    }
    syncMapsFromStore();
    return { ok: true, layout: cleanKey, name: cleanName };
  }

  function resetCustomMap(layoutKey) {
    if (!DEFAULT_MAPS[layoutKey]) return deleteCustomMap(layoutKey);
    delete customStore[layoutKey];
    persistCustomStore();
    syncMapsFromStore();
    return { ok: true, message: "Restored built-in map defaults." };
  }

  function deleteCustomMap(layoutKey) {
    if (DEFAULT_MAPS[layoutKey]) {
      return resetCustomMap(layoutKey);
    }
    delete customStore[layoutKey];
    persistCustomStore();
    syncMapsFromStore();
    return { ok: true, message: "Deleted custom map." };
  }

  function getMapPool() {
    const list = BUILTIN_META.map((m) => ({
      key: m.key,
      name: (customStore[m.layout] && customStore[m.layout].name) || m.name,
      layout: m.layout,
      isCustom: false,
      isModified: Boolean(customStore[m.layout]),
      hasImage: Boolean(MAPS[m.layout] && MAPS[m.layout].customBgImage),
    }));
    Object.entries(customStore).forEach(([layoutKey, entry]) => {
      if (DEFAULT_MAPS[layoutKey]) return;
      list.push({
        key: `custom_${layoutKey}`,
        name: entry.name || layoutKey,
        layout: layoutKey,
        isCustom: true,
        isModified: true,
        hasImage: Boolean(entry.data && entry.data.customBgImage),
      });
    });
    return list;
  }

  function createMapTemplate(baseLayout = "dust2") {
    const tpl = deepClone(DEFAULT_MAPS[baseLayout] || DEFAULT_MAPS.dust2);
    delete tpl.customBgImage;
    delete tpl.useCustomImageOnly;
    return tpl;
  }

  loadCustomMaps();

  global.TacticalMatch = {
    W,
    H,
    MAPS,
    DEFAULT_MAPS,
    WEAPONS,
    ARMOR_COST,
    UTIL_COST,
    T_TACTICS: TEAM_T_TACTICS,
    CT_TACTICS: TEAM_CT_TACTICS,
    SOLO_LANES,
    PERSONAL_STYLES,
    LiveTacticalMatch,
    bakeSimpleRadarCanvas,
    segmentIntersectsRect,
    getMapPool,
    saveCustomMap,
    resetCustomMap,
    deleteCustomMap,
    createMapTemplate,
    deepClone,
  };
})(window);
