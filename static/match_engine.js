/* StrikeZone — SimpleRadar-Style Overhead Broadcast Map, Economy, Smart Rank-Scaled AI, AWPer Tactics & Bomb Defuses */
(function (global) {
  const WEAPONS = {
    pistol: { key: "pistol", name: "Sidearm", tag: "ECO",   cost: 0,    range: 175, fireCd: 0.62, dmg: [22, 32],   hsDmg: [54, 76],   killBonus: 300, power: 0  },
    deagle: { key: "deagle", name: "Deagle",  tag: "DGL",   cost: 700,  range: 225, fireCd: 0.80, dmg: [38, 52],   hsDmg: [96, 118],  killBonus: 300, power: 6  },
    smg:    { key: "smg",    name: "SMG",     tag: "SMG",   cost: 1200, range: 162, fireCd: 0.36, dmg: [21, 31],   hsDmg: [46, 64],   killBonus: 600, power: 8  },
    rifle:  { key: "rifle",  name: "Rifle",   tag: "RIFLE", cost: 2700, range: 260, fireCd: 0.48, dmg: [35, 48],   hsDmg: [88, 112],  killBonus: 300, power: 15 },
    awp:    { key: "awp",    name: "AWP",     tag: "AWP",   cost: 4750, range: 390, fireCd: 1.30, dmg: [104, 122], hsDmg: [145, 170], killBonus: 100, power: 21 },
  };
  const ARMOR_COST = 1000;
  const UTIL_COST = 600;

  const RANK_PROFILES = {
    0: { label: "Bronze / Silver", reactMult: 1.48, hsBase: 0.13, aimNoise: 9,   tradeChance: 0.38, rotateDelay: 1.9,  ecoDiscipline: 0.38 },
    1: { label: "Gold / Amateur",  reactMult: 1.18, hsBase: 0.21, aimNoise: 5,   tradeChance: 0.65, rotateDelay: 1.1,  ecoDiscipline: 0.72 },
    2: { label: "Plat / Diamond",  reactMult: 0.96, hsBase: 0.30, aimNoise: 2.5, tradeChance: 0.85, rotateDelay: 0.55, ecoDiscipline: 0.90 },
    3: { label: "Master+",         reactMult: 0.82, hsBase: 0.38, aimNoise: 1.2, tradeChance: 0.94, rotateDelay: 0.25, ecoDiscipline: 0.96 },
  };

  const TEAM_T_TACTICS = [
    { key: "fast_a",      label: "LONG A EXEC",  desc: "5-man Long A & Short A crunch",        beats: ["retake", "std_212"], weakTo: ["stack_a"] },
    { key: "b_split",     label: "B SPLIT EXEC", desc: "Upper B Tunnels + Mid-to-B split",     beats: ["stack_a", "std_212"], weakTo: ["stack_b"] },
    { key: "mid_default", label: "CAT / MID",    desc: "Take Mid & Catwalk into Short A",      beats: ["agg_mid", "retake"], weakTo: ["std_212"] },
    { key: "fake_a_b",    label: "FAKE A → B",   desc: "Decoy Long A, bomb hits Upper B",      beats: ["stack_a", "agg_mid"], weakTo: ["stack_b"] },
    { key: "eco_save",    label: "RUSH B ECO",   desc: "Fast 5-man B Tunnels contact rush",    beats: ["agg_mid"], weakTo: ["std_212", "retake"] },
  ];

  const TEAM_CT_TACTICS = [
    { key: "std_212", label: "STANDARD 2-1-2", desc: "2 A (Long/Short), 1 Mid, 2 B",          beats: ["mid_default", "eco_save"], weakTo: ["b_split"] },
    { key: "agg_mid", label: "PUSH MID / CAT", desc: "Aggressive Mid Doors & Catwalk peek",   beats: ["mid_default", "b_split"], weakTo: ["fake_a_b", "eco_save"] },
    { key: "stack_a", label: "STACK A (3-1-1)",desc: "Heavy Long A & Short A defense",        beats: ["fast_a"], weakTo: ["b_split", "fake_a_b"] },
    { key: "stack_b", label: "STACK B (1-1-3)",desc: "Heavy B Plat & B Doors hold",           beats: ["b_split", "fake_a_b"], weakTo: ["fast_a"] },
    { key: "retake",  label: "RETAKE SETUP",   desc: "Play safe info & 5-man retake",         beats: ["eco_save"], weakTo: ["fast_a", "mid_default"] },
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

  /* ---------- Authentic SimpleRadar Architectural Maps (Sunlit Sandstone/Concrete + Dark Ribbed Roofs + Cutout Void) ---------- */
  const MAPS = {
    // Classic Dust2-inspired SimpleRadar Layout (matches reference image!)
    dust: {
      theme: { ground: "#C8BDA9", indoor: "#9A9FA8", plaza: "#D2C8B6", roof: "#202227", shadow: "rgba(18, 25, 38, 0.34)" },
      // Playable cutout silhouette rectangles (drawn with unified crisp white perimeter wall!)
      rooms: [
        { x: 64,  y: 20,  w: 44,  h: 92,  tone: "ground" }, // B Back Plat
        { x: 52,  y: 66,  w: 158, h: 112, tone: "ground" }, // B Site + Car courtyard
        { x: 196, y: 72,  w: 170, h: 92,  tone: "ground" }, // Window + B Doors + CT Mid
        { x: 356, y: 112, w: 68,  h: 58,  tone: "ground" }, // Mid-CT Bridge
        { x: 422, y: 90,  w: 94,  h: 72,  tone: "plaza"  }, // CT Spawn
        { x: 470, y: 52,  w: 58,  h: 70,  tone: "ground" }, // Short A
        { x: 516, y: 54,  w: 112, h: 112, tone: "ground" }, // A Site + CT Ramp
        { x: 604, y: 20,  w: 84,  h: 146, tone: "ground" }, // Barrels + A Ramp
        { x: 632, y: 162, w: 62,  h: 264, tone: "plaza"  }, // Long A + Pit
        { x: 576, y: 344, w: 62,  h: 82,  tone: "ground" }, // Side of Pit
        { x: 506, y: 266, w: 130, h: 82,  tone: "ground" }, // Blue courtyard
        { x: 500, y: 336, w: 58,  h: 74,  tone: "indoor" }, // Long Doors house
        { x: 444, y: 404, w: 120, h: 132, tone: "ground" }, // Outside Long
        { x: 318, y: 160, w: 62,  h: 230, tone: "ground" }, // Mid corridor
        { x: 374, y: 214, w: 124, h: 52,  tone: "ground" }, // Catwalk + Cat
        { x: 458, y: 162, w: 46,  h: 64,  tone: "ground" }, // Stairs up to Short A
        { x: 210, y: 222, w: 114, h: 48,  tone: "indoor" }, // Lower B Tunnels
        { x: 48,  y: 222, w: 170, h: 68,  tone: "indoor" }, // Upper B Tunnels
        { x: 88,  y: 174, w: 50,  h: 54,  tone: "indoor" }, // B Tunnels mouth
        { x: 120, y: 288, w: 44,  h: 58,  tone: "indoor" }, // Upper-to-Outside Tunnels
        { x: 72,  y: 342, w: 126, h: 142, tone: "ground" }, // Outside Tunnels
        { x: 58,  y: 448, w: 174, h: 108, tone: "ground" }, // T Ramp / Left T Spawn
        { x: 304, y: 382, w: 152, h: 64,  tone: "ground" }, // Top Mid
        { x: 326, y: 442, w: 36,  h: 98,  tone: "ground" }, // Suicide
        { x: 58,  y: 534, w: 450, h: 58,  tone: "plaza"  }, // T Spawn strip
      ],
      // Solid Dark Corrugated Roof Buildings (block LOS & movement!)
      buildings: [
        { x: 148, y: 164, w: 168, h: 58 }, // Between B/CT Mid & Lower B
        { x: 96,  y: 204, w: 56,  h: 18 }, // B Car wall
        { x: 174, y: 270, w: 144, h: 114 }, // Big B-Mid dark roof block
        { x: 374, y: 166, w: 84,  h: 48 }, // CT Mid / Stairs roof block
        { x: 398, y: 266, w: 106, h: 118 }, // Mid / Catwalk dark block
        { x: 506, y: 166, w: 124, h: 98 }, // Long A / CT Ramp big roof block
        { x: 362, y: 446, w: 82,  h: 88 }, // Suicide / Top Mid island building
        { x: 232, y: 446, w: 94,  h: 88 }, // T Spawn left building
        { x: 558, y: 348, w: 18,  h: 64 }, // Long doors outer wall
      ],
      stairs: [
        { x: 376, y: 232, w: 18, h: 56, dir: "v" }, // Catwalk stairs
        { x: 462, y: 166, w: 34, h: 36, dir: "h" }, // Short A stairs
        { x: 516, y: 122, w: 34, h: 36, dir: "v" }, // CT Ramp
        { x: 636, y: 92,  w: 44, h: 34, dir: "h" }, // A Ramp
        { x: 636, y: 356, w: 48, h: 32, dir: "h" }, // Pit slope
        { x: 76,  y: 462, w: 30, h: 54, dir: "h" }, // T Ramp
      ],
      doors: [
        { x: 324, y: 202, w: 22, h: 6 }, { x: 356, y: 202, w: 20, h: 6 }, // Mid Doors
        { x: 204, y: 118, w: 6, h: 24 }, // B Doors
        { x: 522, y: 342, w: 6, h: 24 }, // Long Doors
      ],
      props: [
        { x: 146, y: 148, w: 28, h: 14, type: "car", angle: -0.45 }, // B Car
        { x: 676, y: 224, w: 14, h: 28, type: "car", angle: 0.1 },   // Long A Car
        { x: 534, y: 462, w: 14, h: 26, type: "car", color: "#D6B84C", angle: -0.15 }, // Outside Long Taxi
        { x: 352, y: 238, w: 18, h: 18, type: "crate" },             // Xbox
        { x: 144, y: 66,  w: 24, h: 24, type: "crate" },             // B Site Box
        { x: 590, y: 84,  w: 24, h: 24, type: "crate" },             // A Site Box
        { x: 514, y: 286, w: 18, h: 18, type: "blue_bin" },          // Blue Dumpster
      ],
      sites: {
        B: { x: 122, y: 46, w: 64, h: 58, cx: 154, cy: 75 },
        A: { x: 574, y: 68, w: 58, h: 56, cx: 603, cy: 96 },
      },
      spawns: {
        CT: { x: 426, y: 94,  w: 80,  h: 64, cx: 466, cy: 126 },
        T:  { x: 226, y: 538, w: 138, h: 50, cx: 295, cy: 563 },
      },
      callouts: [
        { text: "B PLAT", x: 96, y: 82 },
        { text: "B DOORS", x: 204, y: 152 },
        { text: "CT MID", x: 282, y: 122 },
        { text: "SHORT A", x: 496, y: 78, rot: Math.PI / 2 },
        { text: "CT RAMP", x: 552, y: 142 },
        { text: "BARRELS", x: 646, y: 44 },
        { text: "RAMP", x: 660, y: 124, rot: Math.PI / 2 },
        { text: "LONG A", x: 662, y: 266, rot: Math.PI / 2, big: true },
        { text: "PIT", x: 660, y: 396 },
        { text: "BLUE", x: 564, y: 298 },
        { text: "LONG DOORS", x: 530, y: 374, rot: Math.PI / 2 },
        { text: "OUTSIDE LONG", x: 496, y: 466 },
        { text: "STAIRS", x: 478, y: 204, rot: Math.PI / 2 },
        { text: "CAT", x: 442, y: 242 },
        { text: "CATWALK", x: 390, y: 292, rot: Math.PI / 2 },
        { text: "XBOX", x: 358, y: 226 },
        { text: "MID", x: 344, y: 300, rot: Math.PI / 2, big: true },
        { text: "TOP MID", x: 378, y: 416 },
        { text: "SUICIDE", x: 344, y: 492, rot: Math.PI / 2 },
        { text: "LOWER B", x: 266, y: 248 },
        { text: "UPPER B", x: 132, y: 256 },
        { text: "OUTSIDE TUNNELS", x: 134, y: 400 },
      ],
      nodes: {
        tSpawn:    { x: 295, y: 562 },
        ctSpawn:   { x: 462, y: 128 },
        aMain:     { x: 494, y: 462 }, // Outside Long
        aApproach: { x: 656, y: 262 }, // Long A
        aSite:     { x: 596, y: 100 }, // A Site
        midTop:    { x: 376, y: 410 }, // Top Mid
        mid:       { x: 346, y: 282 }, // Mid
        connA:     { x: 476, y: 192 }, // Stairs / Short A
        connB:     { x: 262, y: 124 }, // CT Mid / B Doors
        bMain:     { x: 134, y: 398 }, // Outside Tunnels
        bApproach: { x: 124, y: 256 }, // Upper B
        bSite:     { x: 150, y: 98  }, // B Site
      },
      awpPerches: {
        T:  [{ x: 344, y: 454 }, { x: 654, y: 358 }, { x: 126, y: 254 }], // Suicide, Pit, Upper B
        CT: [{ x: 344, y: 152 }, { x: 648, y: 104 }, { x: 148, y: 126 }], // Mid Doors, A Ramp, B Plat
      },
      smokes: {
        A:   { x: 560, y: 138 }, // CT Cross / Long A
        MID: { x: 352, y: 244 }, // Xbox smoke!
        B:   { x: 204, y: 126 }, // B Doors smoke!
      },
    },

    // Mirage / Shibuya Foundry SimpleRadar Layout
    mirage: {
      theme: { ground: "#C2B9A8", indoor: "#8E94A0", plaza: "#CCC4B4", roof: "#1D2026", shadow: "rgba(16, 22, 34, 0.34)" },
      rooms: [
        { x: 54,  y: 36,  w: 162, h: 138, tone: "ground" }, // B Site + Van
        { x: 212, y: 74,  w: 138, h: 92,  tone: "indoor" }, // Market / Short
        { x: 344, y: 96,  w: 126, h: 80,  tone: "plaza"  }, // CT Spawn / Window
        { x: 466, y: 46,  w: 196, h: 136, tone: "ground" }, // A Site + Stairs + Jungle
        { x: 586, y: 178, w: 94,  h: 216, tone: "indoor" }, // Palace + A Ramp
        { x: 466, y: 332, w: 184, h: 122, tone: "ground" }, // T Ramp / Outside A
        { x: 310, y: 172, w: 120, h: 218, tone: "ground" }, // Mid + Connector
        { x: 214, y: 216, w: 104, h: 52,  tone: "indoor" }, // Underpass / Short B
        { x: 54,  y: 170, w: 98,  h: 256, tone: "indoor" }, // B Apartments
        { x: 146, y: 368, w: 288, h: 90,  tone: "ground" }, // Top Mid / T Apts
        { x: 112, y: 454, w: 510, h: 116, tone: "plaza"  }, // T Spawn courtyard
      ],
      buildings: [
        { x: 152, y: 174, w: 62,  h: 194 }, // B Apts inner block
        { x: 214, y: 166, w: 96,  h: 50  }, // Market roof
        { x: 214, y: 268, w: 96,  h: 100 }, // Mid left block
        { x: 430, y: 182, w: 156, h: 150 }, // A-Mid Jungle/Palace roof
      ],
      stairs: [
        { x: 468, y: 136, w: 36, h: 36, dir: "h" }, // A Stairs
        { x: 592, y: 266, w: 34, h: 42, dir: "h" }, // A Ramp
        { x: 274, y: 222, w: 32, h: 36, dir: "v" }, // Underpass
      ],
      doors: [
        { x: 356, y: 172, w: 24, h: 6 }, // Window
        { x: 212, y: 110, w: 6,  h: 22 }, // Market Door
      ],
      props: [
        { x: 74,  y: 146, w: 32, h: 16, type: "car", color: "#5F7896", angle: 0 }, // B Van
        { x: 126, y: 74,  w: 24, h: 24, type: "crate" }, // B Site Box
        { x: 544, y: 92,  w: 24, h: 24, type: "crate" }, // A Triple Box
        { x: 358, y: 254, w: 20, h: 20, type: "crate" }, // Mid Boxes
        { x: 588, y: 140, w: 18, h: 18, type: "crate" }, // Tetris
      ],
      sites: {
        B: { x: 104, y: 52, w: 68, h: 64, cx: 138, cy: 84 },
        A: { x: 526, y: 70, w: 68, h: 64, cx: 560, cy: 102 },
      },
      spawns: {
        CT: { x: 356, y: 102, w: 96,  h: 58, cx: 404, cy: 131 },
        T:  { x: 288, y: 500, w: 148, h: 56, cx: 362, cy: 528 },
      },
      callouts: [
        { text: "B SITE", x: 138, y: 42 },
        { text: "VAN", x: 90, y: 136 },
        { text: "MARKET", x: 266, y: 118 },
        { text: "WINDOW", x: 368, y: 192 },
        { text: "CONNECTOR", x: 422, y: 162 },
        { text: "STAIRS", x: 486, y: 122 },
        { text: "PALACE", x: 634, y: 224, rot: Math.PI / 2 },
        { text: "A RAMP", x: 608, y: 318 },
        { text: "MID", x: 368, y: 296, big: true },
        { text: "TOP MID", x: 368, y: 416 },
        { text: "B APTS", x: 100, y: 294, rot: Math.PI / 2 },
      ],
      nodes: {
        tSpawn:    { x: 362, y: 526 },
        ctSpawn:   { x: 404, y: 132 },
        aMain:     { x: 598, y: 382 },
        aApproach: { x: 616, y: 242 },
        aSite:     { x: 558, y: 104 },
        midTop:    { x: 366, y: 412 },
        mid:       { x: 368, y: 286 },
        connA:     { x: 482, y: 136 },
        connB:     { x: 268, y: 118 },
        bMain:     { x: 102, y: 382 },
        bApproach: { x: 102, y: 246 },
        bSite:     { x: 136, y: 90  },
      },
      awpPerches: {
        T:  [{ x: 366, y: 424 }, { x: 612, y: 356 }, { x: 102, y: 266 }],
        CT: [{ x: 368, y: 178 }, { x: 492, y: 120 }, { x: 238, y: 118 }],
      },
      smokes: {
        A:   { x: 488, y: 126 }, // Stairs smoke
        MID: { x: 368, y: 196 }, // Window smoke
        B:   { x: 214, y: 116 }, // Market smoke
      },
    },

    // Overpass SimpleRadar Layout
    overpass: {
      theme: { ground: "#B9C0B5", indoor: "#89919E", plaza: "#C8CEC4", roof: "#1E2228", shadow: "rgba(15, 22, 34, 0.34)" },
      rooms: [
        { x: 62,  y: 44,  w: 170, h: 134, tone: "ground" }, // B Site + Heaven
        { x: 228, y: 76,  w: 152, h: 86,  tone: "plaza"  }, // CT Bank / Mid
        { x: 376, y: 44,  w: 220, h: 134, tone: "ground" }, // A Site + Truck
        { x: 564, y: 174, w: 94,  h: 230, tone: "ground" }, // A Long + Fountain
        { x: 430, y: 174, w: 138, h: 122, tone: "indoor" }, // Bathrooms
        { x: 294, y: 162, w: 100, h: 216, tone: "indoor" }, // Connector
        { x: 62,  y: 174, w: 120, h: 230, tone: "indoor" }, // Monster + Water
        { x: 178, y: 256, w: 120, h: 90,  tone: "ground" }, // B Short / Canal
        { x: 110, y: 396, w: 540, h: 164, tone: "plaza"  }, // T Alley / Playground
      ],
      buildings: [
        { x: 182, y: 174, w: 112, h: 82  }, // Heaven / Short block
        { x: 182, y: 346, w: 112, h: 50  }, // Canal wall
        { x: 394, y: 296, w: 170, h: 100 }, // Fountain roof block
        { x: 394, y: 174, w: 36,  h: 122 }, // Bathrooms divider
      ],
      stairs: [
        { x: 306, y: 242, w: 32, h: 42, dir: "h" }, // Connector stairs
        { x: 468, y: 184, w: 36, h: 30, dir: "h" }, // Bathrooms steps
        { x: 184, y: 274, w: 36, h: 32, dir: "v" }, // Water steps
      ],
      doors: [
        { x: 334, y: 220, w: 22, h: 6 },
      ],
      props: [
        { x: 428, y: 82,  w: 36, h: 18, type: "car", color: "#5D6B7D", angle: 0.1 }, // A Truck
        { x: 138, y: 92,  w: 24, h: 24, type: "crate" }, // B Pillar
        { x: 514, y: 98,  w: 22, h: 22, type: "crate" }, // A Dice
      ],
      sites: {
        B: { x: 114, y: 66, w: 66, h: 64, cx: 147, cy: 98 },
        A: { x: 486, y: 68, w: 68, h: 64, cx: 520, cy: 100 },
      },
      spawns: {
        CT: { x: 254, y: 84,  w: 98,  h: 58, cx: 303, cy: 113 },
        T:  { x: 286, y: 492, w: 148, h: 54, cx: 360, cy: 519 },
      },
      callouts: [
        { text: "B SITE", x: 146, y: 54 },
        { text: "HEAVEN", x: 212, y: 152 },
        { text: "BANK", x: 304, y: 74 },
        { text: "A SITE", x: 520, y: 54 },
        { text: "BATHROOMS", x: 498, y: 236 },
        { text: "A LONG", x: 612, y: 284, rot: Math.PI / 2, big: true },
        { text: "CONNECTOR", x: 344, y: 274, rot: Math.PI / 2 },
        { text: "WATER", x: 238, y: 302 },
        { text: "MONSTER", x: 120, y: 284, rot: Math.PI / 2, big: true },
        { text: "FOUNTAIN", x: 520, y: 438 },
      ],
      nodes: {
        tSpawn:    { x: 360, y: 518 },
        ctSpawn:   { x: 304, y: 114 },
        aMain:     { x: 604, y: 386 },
        aApproach: { x: 608, y: 244 },
        aSite:     { x: 518, y: 102 },
        midTop:    { x: 344, y: 416 },
        mid:       { x: 344, y: 266 },
        connA:     { x: 488, y: 212 },
        connB:     { x: 234, y: 120 },
        bMain:     { x: 122, y: 382 },
        bApproach: { x: 122, y: 244 },
        bSite:     { x: 146, y: 102 },
      },
      awpPerches: {
        T:  [{ x: 606, y: 348 }, { x: 344, y: 356 }, { x: 122, y: 332 }],
        CT: [{ x: 548, y: 120 }, { x: 340, y: 168 }, { x: 186, y: 122 }],
      },
      smokes: {
        A:   { x: 448, y: 120 },
        MID: { x: 344, y: 224 },
        B:   { x: 204, y: 120 },
      },
    },
  };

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
  function hasLineOfSight(ax, ay, bx, by, buildings, smokes) {
    for (let i = 0; i < buildings.length; i++) {
      if (segmentIntersectsRect(ax, ay, bx, by, buildings[i])) return false;
    }
    for (let i = 0; i < smokes.length; i++) {
      const s = smokes[i];
      if (s.scale > 0.65 && segmentHitsCircle(ax, ay, bx, by, s.x, s.y, 20 * s.scale)) return false;
    }
    return true;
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

  function routeForSinglePlayer(side, lane, nodes) {
    const P = (n, r = 10) => jitter(nodes[n], r);
    if (side === "T") {
      if (lane === "A") return [P("aMain"), P("aApproach"), P("aSite", 14)];
      if (lane === "B") return [P("bMain"), P("bApproach"), P("bSite", 14)];
      if (lane === "MID") return [P("midTop"), P("mid"), P("connA"), P("aSite", 14)];
      return [P("bMain"), P("bApproach"), P("bSite", 16)];
    } else {
      if (lane === "A") return [P("connA", 8), P("aSite", 16)];
      if (lane === "B") return [P("connB", 8), P("bSite", 16)];
      if (lane === "MID") return [P("connB", 8), P("mid", 14)];
      return [P("connA", 8), P("aApproach", 14)];
    }
  }

  function routeForTeamAttacker(tactic, idx, nodes) {
    const P = (n, r = 10) => jitter(nodes[n], r);
    if (tactic === "fast_a") return [P("aMain"), P("aApproach"), P("aSite", 16)];
    if (tactic === "b_split") {
      if (idx < 3) return [P("bMain"), P("bApproach"), P("bSite", 16)];
      return [P("midTop"), P("mid"), P("connB"), P("bSite", 16)];
    }
    if (tactic === "mid_default") {
      if (idx < 2) return [P("aMain"), P("aApproach"), P("aSite", 16)];
      if (idx < 4) return [P("midTop"), P("mid"), P("connA"), P("aSite", 16)];
      return [P("bMain"), P("bApproach"), P("bSite", 16)];
    }
    if (tactic === "fake_a_b") {
      if (idx === 4) return [P("aMain"), P("aApproach"), P("mid"), P("connB"), P("bSite", 16)];
      return [P("bMain"), P("bApproach"), P("bSite", 16)];
    }
    return [P("bMain", 8), P("bApproach", 8), P("bSite", 16)];
  }

  function routeForTeamDefender(tactic, idx, nodes) {
    const P = (n, r = 12) => jitter(nodes[n], r);
    if (tactic === "stack_a") {
      if (idx < 3) return [P("connA", 8), P("aSite", 16)];
      if (idx === 3) return [P("connB", 8), P("mid", 14)];
      return [P("connB", 8), P("bSite", 16)];
    }
    if (tactic === "stack_b") {
      if (idx < 3) return [P("connB", 8), P("bSite", 16)];
      if (idx === 3) return [P("connB", 8), P("mid", 14)];
      return [P("connA", 8), P("aSite", 16)];
    }
    if (tactic === "agg_mid") {
      if (idx === 0) return [P("connA", 8), P("aSite", 14)];
      if (idx === 1 || idx === 2) return [P("connB", 8), P("mid", 14), P("midTop", 14)];
      if (idx === 3) return [P("connA", 8), P("aApproach", 14)];
      return [P("connB", 8), P("bSite", 14)];
    }
    if (tactic === "retake") {
      if (idx < 2) return [P("connA", 10), P("aSite", 18)];
      if (idx === 2) return [P("ctSpawn", 14)];
      return [P("connB", 10), P("bSite", 18)];
    }
    if (idx < 2) return [P("connA", 8), P("aSite", 16)];
    if (idx === 2) return [P("connB", 8), P("mid", 14)];
    return [P("connB", 8), P("bSite", 16)];
  }

  function corridorRouteToPoint(agent, targetPt, siteKey, nodes) {
    const conn = siteKey === "A" ? nodes.connA : nodes.connB;
    const approach = siteKey === "A" ? nodes.aApproach : nodes.bApproach;
    if (Math.abs(agent.x - targetPt.x) > 190 && agent.y < 240) {
      return [jitter(nodes.ctSpawn, 10), jitter(conn, 8), { x: targetPt.x, y: targetPt.y }];
    }
    if (agent.y > 320) {
      return [jitter(approach, 10), { x: targetPt.x, y: targetPt.y }];
    }
    if (Math.abs(agent.x - targetPt.x) > 140) {
      return [jitter(conn, 8), { x: targetPt.x, y: targetPt.y }];
    }
    return [{ x: targetPt.x, y: targetPt.y }];
  }

  /* ---------- Pre-Baked SimpleRadar Offscreen Renderer ---------- */

  function bakeSimpleRadarCanvas(mapDef, dpr) {
    if (typeof document === "undefined") return null;
    const off = document.createElement("canvas");
    off.width = W * dpr;
    off.height = H * dpr;
    const c = off.getContext("2d");
    c.scale(dpr, dpr);

    const th = mapDef.theme;

    // 1. Pitch-black textured void outside the map silhouette (matches Dust2 SimpleRadar!)
    c.fillStyle = "#08090C";
    c.fillRect(0, 0, W, H);
    c.strokeStyle = "rgba(255, 255, 255, 0.025)";
    c.lineWidth = 1;
    for (let y = 0; y < H; y += 4) {
      c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke();
    }

    // 2. Unified Crisp White Outer Perimeter Wall around the entire irregular map silhouette
    c.fillStyle = "#ECE9E0";
    mapDef.rooms.forEach((r) => c.fillRect(r.x - 2.5, r.y - 2.5, r.w + 5, r.h + 5));

    // 3. Textured Playable Ground / Streets / Indoor Tunnels
    mapDef.rooms.forEach((r) => {
      c.fillStyle = r.tone === "indoor" ? th.indoor : r.tone === "plaza" ? th.plaza : th.ground;
      c.fillRect(r.x, r.y, r.w, r.h);
    });

    // Subtle procedural concrete/sandstone micro-grain across playable rooms
    c.save();
    c.beginPath();
    mapDef.rooms.forEach((r) => c.rect(r.x, r.y, r.w, r.h));
    c.clip();
    let seed = 1337;
    const nextR = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let i = 0; i < 1600; i++) {
      const gx = nextR() * W;
      const gy = nextR() * H;
      const sz = 1 + nextR() * 2.5;
      c.fillStyle = nextR() > 0.5 ? "rgba(255, 252, 244, 0.14)" : "rgba(42, 38, 32, 0.10)";
      c.fillRect(gx, gy, sz, sz);
    }

    // 4. Realistic Diagonal Sun Shadows cast by buildings onto the sunlit streets!
    c.fillStyle = th.shadow;
    mapDef.buildings.forEach((b) => {
      c.beginPath();
      c.moveTo(b.x + b.w, b.y);
      c.lineTo(b.x + b.w + 18, b.y + 18);
      c.lineTo(b.x + b.w + 18, b.y + b.h + 18);
      c.lineTo(b.x + 18, b.y + b.h + 18);
      c.lineTo(b.x, b.y + b.h);
      c.closePath();
      c.fill();
    });

    // 5. Stairs & Ramps (parallel step treads)
    (mapDef.stairs || []).forEach((st) => {
      c.fillStyle = "rgba(35, 38, 46, 0.22)";
      c.fillRect(st.x, st.y, st.w, st.h);
      c.strokeStyle = "rgba(28, 30, 36, 0.55)";
      c.lineWidth = 1.5;
      if (st.dir === "h") {
        for (let sy = st.y + 4; sy < st.y + st.h; sy += 5) {
          c.beginPath(); c.moveTo(st.x, sy); c.lineTo(st.x + st.w, sy); c.stroke();
        }
      } else {
        for (let sx = st.x + 4; sx < st.x + st.w; sx += 5) {
          c.beginPath(); c.moveTo(sx, st.y); c.lineTo(sx, st.y + st.h); c.stroke();
        }
      }
      c.strokeStyle = "rgba(235, 232, 224, 0.5)";
      c.strokeRect(st.x, st.y, st.w, st.h);
    });

    // 6. Green CT & T Spawn Buy Zones with Iconic Circular Emblems!
    Object.entries(mapDef.spawns).forEach(([side, sp]) => {
      c.fillStyle = "rgba(102, 189, 86, 0.42)";
      c.fillRect(sp.x, sp.y, sp.w, sp.h);
      c.strokeStyle = "#8BE378";
      c.lineWidth = 2;
      c.strokeRect(sp.x, sp.y, sp.w, sp.h);

      // Emblem medallion
      c.beginPath();
      c.arc(sp.cx, sp.cy, 18, 0, Math.PI * 2);
      c.fillStyle = "#14171D";
      c.fill();
      c.lineWidth = 2.5;
      c.strokeStyle = side === "CT" ? "#4EA1F5" : "#E6C149";
      c.stroke();

      c.fillStyle = side === "CT" ? "#7AC0FF" : "#F2D46B";
      c.font = "800 11px 'Chakra Petch', sans-serif";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(side, sp.cx, sp.cy + 0.5);
    });

    // 7. Red Outlined Bombsites (A & B) with Site Crate Silhouettes & Crimson Badges!
    Object.entries(mapDef.sites).forEach(([key, box]) => {
      c.fillStyle = "rgba(186, 44, 40, 0.28)";
      c.fillRect(box.x, box.y, box.w, box.h);
      c.strokeStyle = "#D43B37";
      c.lineWidth = 2.5;
      c.strokeRect(box.x, box.y, box.w, box.h);
    });

    // 8. Doors, Cars, Crates & Landmarks
    (mapDef.doors || []).forEach((dr) => {
      c.fillStyle = "#6B4E34";
      c.fillRect(dr.x, dr.y, dr.w, dr.h);
      c.strokeStyle = "#1E1610";
      c.lineWidth = 1.2;
      c.strokeRect(dr.x, dr.y, dr.w, dr.h);
    });

    (mapDef.props || []).forEach((pr) => {
      c.save();
      if (pr.type === "car") {
        c.translate(pr.x + pr.w / 2, pr.y + pr.h / 2);
        c.rotate(pr.angle || 0);
        c.fillStyle = "rgba(0,0,0,0.4)";
        c.fillRect(-pr.w / 2 + 3, -pr.h / 2 + 3, pr.w, pr.h);
        c.fillStyle = pr.color || "#A6B0BD";
        c.fillRect(-pr.w / 2, -pr.h / 2, pr.w, pr.h);
        c.fillStyle = "#2A3442";
        c.fillRect(-pr.w / 2 + 3, -pr.h / 2 + 4, pr.w - 6, pr.h * 0.28);
        c.strokeStyle = "#1C2026";
        c.lineWidth = 1.4;
        c.strokeRect(-pr.w / 2, -pr.h / 2, pr.w, pr.h);
      } else if (pr.type === "blue_bin") {
        c.fillStyle = "rgba(0,0,0,0.35)"; c.fillRect(pr.x + 3, pr.y + 3, pr.w, pr.h);
        c.fillStyle = "#3E6B9C"; c.fillRect(pr.x, pr.y, pr.w, pr.h);
        c.strokeStyle = "#16293D"; c.lineWidth = 1.5; c.strokeRect(pr.x, pr.y, pr.w, pr.h);
      } else {
        c.fillStyle = "rgba(0,0,0,0.38)"; c.fillRect(pr.x + 3, pr.y + 3, pr.w, pr.h);
        c.fillStyle = "#916B43"; c.fillRect(pr.x, pr.y, pr.w, pr.h);
        c.strokeStyle = "#3C2A18"; c.lineWidth = 1.5; c.strokeRect(pr.x, pr.y, pr.w, pr.h);
        c.beginPath(); c.moveTo(pr.x, pr.y); c.lineTo(pr.x + pr.w, pr.y + pr.h); c.moveTo(pr.x + pr.w, pr.y); c.lineTo(pr.x, pr.y + pr.h); c.stroke();
      }
      c.restore();
    });

    // Site A / B Bold Red Stencil Badges (drawn crisp above crates like the reference!)
    Object.entries(mapDef.sites).forEach(([key, box]) => {
      c.save();
      c.beginPath();
      c.arc(box.cx, box.cy, 15, 0, Math.PI * 2);
      c.fillStyle = "rgba(26, 16, 16, 0.72)";
      c.fill();
      c.lineWidth = 2.5;
      c.strokeStyle = "#E03B36";
      c.stroke();
      c.fillStyle = "#E84843";
      c.font = "800 20px 'Anton', Impact, sans-serif";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(key, box.cx, box.cy + 1);
      c.restore();
    });

    c.restore(); // End room clip

    // 9. Dark Corrugated Charcoal Rooftop Buildings with Crisp White Wall Outlines!
    mapDef.buildings.forEach((b) => {
      c.fillStyle = th.roof;
      c.fillRect(b.x, b.y, b.w, b.h);
      // Corrugated roof ribs
      c.strokeStyle = "rgba(255, 255, 255, 0.055)";
      c.lineWidth = 1.5;
      for (let ry = b.y + 5; ry < b.y + b.h - 2; ry += 6) {
        c.beginPath(); c.moveTo(b.x + 2, ry); c.lineTo(b.x + b.w - 2, ry); c.stroke();
      }
      // Roof section divider seam
      if (b.w > 90) {
        c.strokeStyle = "rgba(0, 0, 0, 0.55)";
        c.lineWidth = 2;
        c.beginPath(); c.moveTo(b.x + b.w * 0.52, b.y); c.lineTo(b.x + b.w * 0.52, b.y + b.h); c.stroke();
      }
      // Crisp bright SimpleRadar white architectural wall outline
      c.strokeStyle = "#E6E3DA";
      c.lineWidth = 2;
      c.strokeRect(b.x, b.y, b.w, b.h);
    });

    // 10. Crisp Outlined SimpleRadar Callout Labels
    mapDef.callouts.forEach((co) => {
      c.save();
      c.translate(co.x, co.y);
      if (co.rot) c.rotate(co.rot);
      c.font = co.big ? "800 13px 'Space Grotesk', sans-serif" : "800 10.5px 'Space Grotesk', sans-serif";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.lineWidth = 3.2;
      c.strokeStyle = "rgba(248, 246, 240, 0.9)";
      c.strokeText(co.text, 0, 0);
      c.fillStyle = "#16181E";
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
      this.casterLine = `Pistol Round! ${context.map.name} (${context.rankLabel || "Local"}) — Buy gear & call your play.`;
      this.roundBanner = "";

      this.agents = [];
      this.nades = [];
      this.smokes = [];
      this.flashes = [];
      this.molotovs = [];
      this.tracers = [];
      this.sparks = [];
      this.popups = [];
      this.deaths = [];
      this.spottedSite = null;
      this.spottedClock = 0;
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

    /* ---------- Buy Menu & Economy ---------- */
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
      this._setupPreviewAgents();
      this.draw();
      this.cb.onUpdate?.();
      this.cb.onFeedUpdate?.();
    }

    toggleAutoBuy() {
      this.autoBuy = !this.autoBuy;
      if (this.autoBuy && this.phase === "pre_round") {
        this._autoBuyForPlayer(this.ctx.friendlyRoster[0], true);
        this._setupPreviewAgents();
        this.draw();
      }
      this.cb.onUpdate?.();
      this.cb.onFeedUpdate?.();
    }

    _autoBuyForPlayer(playerObj, isSmart = false) {
      const ld = this.loadouts[playerObj.id];
      if (!ld) return;
      const isPistol = this.round === 1 || this.round === 13;
      if (isPistol) {
        if (ld.money >= 700 && (playerObj.role === "AWPer" || Math.random() < 0.35)) { ld.money -= 700; ld.weapon = "deagle"; }
        else if (ld.money >= UTIL_COST && !ld.util) { ld.money -= UTIL_COST; ld.util = true; }
        return;
      }
      const disciplined = isSmart || Math.random() < this.aiProfile.ecoDiscipline;
      if (disciplined && ld.weapon === "pistol" && ld.money < 2700 && ld.money > 1500) {
        if (ld.money >= 2300 && !ld.util) { ld.money -= UTIL_COST; ld.util = true; }
        return;
      }
      if (ld.weapon === "pistol" || ld.weapon === "deagle" || ld.weapon === "smg") {
        if (playerObj.role === "AWPer" && ld.money >= WEAPONS.awp.cost + (ld.armor ? 0 : 800)) { ld.money -= WEAPONS.awp.cost; ld.weapon = "awp"; }
        else if (ld.money >= WEAPONS.rifle.cost) { ld.money -= WEAPONS.rifle.cost; ld.weapon = "rifle"; }
        else if (ld.money >= WEAPONS.smg.cost && ld.weapon !== "smg") { ld.money -= WEAPONS.smg.cost; ld.weapon = "smg"; }
        else if (ld.money >= WEAPONS.deagle.cost && ld.weapon === "pistol" && (!disciplined || ld.money >= 1600)) { ld.money -= WEAPONS.deagle.cost; ld.weapon = "deagle"; }
      }
      if (!ld.armor && ld.money >= ARMOR_COST) { ld.money -= ARMOR_COST; ld.armor = true; }
      if (!ld.util && ld.money >= UTIL_COST && (isSmart || Math.random() < 0.65)) { ld.money -= UTIL_COST; ld.util = true; }
    }

    _aiBuyAll() {
      [...this.ctx.friendlyRoster, ...this.ctx.enemyRoster].forEach((p) => {
        if (p.isMe && !this.autoBuy) return;
        this._autoBuyForPlayer(p, p.isMe);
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
      if (lane === "A" || lane === "B") me.path = corridorRouteToPoint(me, lane === "A" ? nodes.aSite : nodes.bSite, lane, nodes);
      else me.path = [jitter(lane === "MID" ? nodes.mid : nodes.connB, 12)];
      me.pathIdx = 0;
      this.casterLine = `${me.handle} rotates toward ${lane}!`;
      this.cb.onFeedUpdate?.();
    }
    moveMyPlayerToPoint(x, y) {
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
      me.path = [{ x: probe.x, y: probe.y }];
      me.pathIdx = 0;
      this.flashes.push({ x: probe.x, y: probe.y, r: 4, life: 0.35, maxLife: 0.35, color: "#C5D65C" });
      this.casterLine = `${me.handle} repositions on the radar.`;
      this.cb.onFeedUpdate?.();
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
          this.moveMyPlayerToPoint(((e.clientX - rect.left) / rect.width) * W, ((e.clientY - rect.top) / rect.height) * H);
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
      if (oppSide === "CT" && this.lastHitSite === "A" && Math.random() < 0.35 + this.rankTier * 0.08) return "stack_a";
      if (oppSide === "CT" && this.lastHitSite === "B" && Math.random() < 0.35 + this.rankTier * 0.08) return "stack_b";
      return pool[Math.floor(Math.random() * pool.length)].key;
    }

    _weaponAwareRoute(p, idx, side, baseRoute) {
      const ld = this.loadouts[p.id];
      const nodes = this.mapDef.nodes;
      if (ld && ld.weapon === "awp" && !p.isMe) {
        const perches = this.mapDef.awpPerches[side] || [];
        const perch = perches[idx % perches.length] || nodes.mid;
        if (Math.random() < 0.72) return { route: [jitter(perch, 7)], awpStyle: "hold" };
        const peekPt = side === "T" ? nodes.mid : nodes.aApproach;
        return { route: [jitter(peekPt, 10), jitter(perch, 8)], awpStyle: "aggro_peek" };
      }
      if (ld && (ld.weapon === "smg" || ld.weapon === "pistol") && !p.isMe && side === "T") {
        return { route: Math.random() < 0.5 ? [jitter(nodes.aMain, 8), jitter(nodes.aApproach, 8), jitter(nodes.aSite, 14)] : [jitter(nodes.bMain, 8), jitter(nodes.bApproach, 8), jitter(nodes.bSite, 14)], awpStyle: null };
      }
      return { route: baseRoute, awpStyle: null };
    }

    _buildFriendlyRoute(p, idx) {
      const nodes = this.mapDef.nodes;
      const myT = this.mySide === "T";
      let base;
      if (this.controlMode === "captain") {
        const tac = this.getCurrentTactic();
        base = myT ? routeForTeamAttacker(tac, idx, nodes) : routeForTeamDefender(tac, idx, nodes);
      } else if (this.controlMode === "joined_team") {
        base = p.isMe
          ? routeForSinglePlayer(this.mySide, this.myLane, nodes)
          : myT ? routeForTeamAttacker(this.iglCalledTactic, idx, nodes) : routeForTeamDefender(this.iglCalledTactic, idx, nodes);
      } else {
        const lane = p.isMe ? this.myLane : !p.isPug ? this.myLane : (this.pugPlans[idx] || "MID");
        base = routeForSinglePlayer(this.mySide, lane, nodes);
      }
      return this._weaponAwareRoute(p, idx, this.mySide, base);
    }

    _makeAgent(p, idx, team, side, spawnNode, routeInfo) {
      const ld = this.loadouts[p.id] || { money: 800, weapon: "pistol", armor: false, util: false };
      const pos = jitter(spawnNode, 14);
      const first = routeInfo.route[0] || pos;
      const ag = {
        ...p,
        num: idx + 1,
        team,
        side,
        weapon: ld.weapon,
        armor: ld.armor,
        util: ld.util,
        awpStyle: routeInfo.awpStyle,
        x: pos.x,
        y: pos.y,
        angle: Math.atan2(first.y - pos.y, first.x - pos.x),
        hp: 100,
        alive: true,
        path: routeInfo.route,
        pathIdx: 0,
        cd: 0.35 + Math.random() * 0.35 * this.aiProfile.reactMult,
        muzzle: 0,
        blinded: 0,
        rotated: false,
        wigglePhase: Math.random() * Math.PI * 2,
      };
      keepInsideMap(ag, this.mapDef, 9);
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
      this.nades = []; this.smokes = []; this.flashes = []; this.molotovs = [];
      this.tracers = []; this.sparks = []; this.popups = []; this.deaths = [];
    }

    startNextRound() {
      if (this.phase === "match_end" || this.phase === "live") return;
      if (this.autoTimer) { clearTimeout(this.autoTimer); this.autoTimer = null; }

      const nodes = this.mapDef.nodes;
      const myT = this.mySide === "T";
      const oppTac = this._pickAdaptiveOppTactic();

      this.myTacBonus = 0;
      const activeTeamTac = this.controlMode === "captain" ? this.getCurrentTactic() : this.controlMode === "joined_team" ? this.iglCalledTactic : null;
      if (activeTeamTac) {
        const myDef = (myT ? TEAM_T_TACTICS : TEAM_CT_TACTICS).find((t) => t.key === activeTeamTac);
        if (myDef?.beats.includes(oppTac)) { this.myTacBonus = 5; this.casterLine = `Great read! ${myDef.label} counters enemy setup!`; }
        else if (myDef?.weakTo.includes(oppTac)) { this.myTacBonus = -4.5; this.casterLine = `Enemy anticipated ${myDef.label}!`; }
        else { this.casterLine = `Round ${this.round} live — ${this.ctx.myTeamName} runs ${myDef?.label || activeTeamTac}.`; }
      } else {
        const myW = WEAPONS[this.loadouts["me"].weapon].name;
        this.casterLine = `Round ${this.round} live — ${this.ctx.friendlyRoster[0].handle} (${myW}) works ${this.myLane}!`;
      }

      const fSpawn = myT ? nodes.tSpawn : nodes.ctSpawn;
      const eSpawn = myT ? nodes.ctSpawn : nodes.tSpawn;
      this.agents = [
        ...this.ctx.friendlyRoster.map((p, idx) => this._makeAgent(p, idx, "my", this.mySide, fSpawn, this._buildFriendlyRoute(p, idx))),
        ...this.ctx.enemyRoster.map((p, idx) => {
          const base = myT ? routeForTeamDefender(oppTac, idx, nodes) : routeForTeamAttacker(oppTac, idx, nodes);
          return this._makeAgent(p, idx, "opp", myT ? "CT" : "T", eSpawn, this._weaponAwareRoute(p, idx, myT ? "CT" : "T", base));
        }),
      ];

      const attackers = this.agents.filter((a) => a.side === "T");
      const carrier = attackers.find((a) => !a.isMe && a.weapon !== "awp") || attackers.find((a) => !a.isMe) || attackers[0];
      this.bomb = { state: "carried", x: carrier.x, y: carrier.y, site: null, timer: 0, maxTimer: 9.5, plantProg: 0, defuseProg: 0, defuserId: null, carrierId: carrier.id };
      this.spottedSite = null;
      this.spottedClock = 0;

      this.nades = []; this.smokes = []; this.flashes = []; this.molotovs = [];
      this.tracers = []; this.sparks = []; this.popups = []; this.deaths = [];
      this.killfeed = [];

      const utilT = attackers.filter((a) => a.util);
      const utilCT = this.agents.filter((a) => a.side === "CT" && a.util);
      if (utilT[0]) {
        const smk = this.mySide === "T" && this.myLane === "B" ? this.mapDef.smokes.B : this.mapDef.smokes.MID;
        this.nades.push({ sx: utilT[0].x, sy: utilT[0].y, tx: smk.x, ty: smk.y, t: -0.9, dur: 0.8, type: "smoke" });
      }
      if (utilT[1]) {
        this.nades.push({ sx: utilT[1].x, sy: utilT[1].y, tx: this.mapDef.smokes.A.x, ty: this.mapDef.smokes.A.y, t: -1.35, dur: 0.75, type: "flash" });
      }
      if (utilCT[0]) {
        const mSpot = Math.random() < 0.5 ? this.mapDef.nodes.aApproach : this.mapDef.nodes.bApproach;
        this.nades.push({ sx: utilCT[0].x, sy: utilCT[0].y, tx: mSpot.x, ty: mSpot.y, t: -1.5, dur: 0.85, type: "molly" });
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
      if (this.phase === "live") this.rafId = requestAnimationFrame((t) => this._loop(t));
    }

    _spawnSmoke(x, y) {
      const puffs = Array.from({ length: 6 }, (_, i) => ({
        ox: Math.cos((i / 6) * Math.PI * 2) * (10 + Math.random() * 8),
        oy: Math.sin((i / 6) * Math.PI * 2) * (10 + Math.random() * 8),
        r: 14 + Math.random() * 7,
        phase: Math.random() * Math.PI * 2,
      }));
      this.smokes.push({ x, y, scale: 0.15, puffs, life: 7.5 });
    }

    _triggerSiteRotation(siteKey, immediate = false) {
      if (this.spottedSite === siteKey && !immediate) return;
      this.spottedSite = siteKey;
      this.spottedClock = immediate ? 0 : this.aiProfile.rotateDelay;
    }

    _executePendingCTRotation() {
      if (!this.spottedSite) return;
      const nodes = this.mapDef.nodes;
      const site = this.mapDef.sites[this.spottedSite];
      const targetPt = this.bomb.state === "planted" ? { x: this.bomb.x, y: this.bomb.y } : { x: site.cx, y: site.cy };
      this.agents.forEach((a) => {
        if (!a.alive || a.side !== "CT" || a.isMe || a.rotated) return;
        const distSite = Math.hypot(a.x - site.cx, a.y - site.cy);
        if (distSite > 150 || this.bomb.state === "planted") {
          a.rotated = true;
          a.path = corridorRouteToPoint(a, targetPt, this.spottedSite, nodes);
          a.pathIdx = 0;
        }
      });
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

      this.nades.forEach((n) => {
        n.t += dt;
        if (n.t >= n.dur && !n.done) {
          n.done = true;
          if (n.type === "smoke") this._spawnSmoke(n.tx, n.ty);
          else if (n.type === "flash") {
            this.flashes.push({ x: n.tx, y: n.ty, r: 6, life: 0.5, maxLife: 0.5, color: "#FFFFFF" });
            this.agents.forEach((a) => { if (a.alive && Math.hypot(a.x - n.tx, a.y - n.ty) < 92) a.blinded = 1.2; });
          } else if (n.type === "molly") {
            this.molotovs.push({ x: n.tx, y: n.ty, r: 24, life: 5.2 });
          }
        }
      });
      this.nades = this.nades.filter((n) => !n.done);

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

      const baseSpeed = 104;
      const aliveTList = this.agents.filter((a) => a.side === "T" && a.alive);
      const aliveCTList = this.agents.filter((a) => a.side === "CT" && a.alive);

      this.agents.forEach((a) => {
        if (!a.alive) return;
        a.cd = Math.max(0, a.cd - dt);
        a.muzzle = Math.max(0, a.muzzle - dt);
        a.blinded = Math.max(0, a.blinded - dt);
        a.wigglePhase += dt * 2.4;

        if (this.bomb.state === "planted" && this.bomb.defuserId === a.id) {
          a.angle = Math.atan2(this.bomb.y - a.y, this.bomb.x - a.x);
          return;
        }

        if (this.bomb.state === "planted" && a.side === "CT") {
          const dBomb = Math.hypot(this.bomb.x - a.x, this.bomb.y - a.y);
          if ((!a.isMe || aliveTList.length === 0) && dBomb > 22 && a.pathIdx >= a.path.length) {
            a.path = corridorRouteToPoint(a, { x: this.bomb.x, y: this.bomb.y }, this.bomb.site, nodes);
            a.pathIdx = 0;
          }
        }

        if (a.pathIdx < a.path.length) {
          const target = a.path[a.pathIdx];
          const dx = target.x - a.x, dy = target.y - a.y;
          const dist = Math.hypot(dx, dy);
          let spd = baseSpeed;
          if (a.weapon === "smg" || a.weapon === "pistol") spd *= 1.08;
          if (a.weapon === "awp") spd *= 0.90;
          if (a.isMe && this.personalStyle === "aggressive") spd *= 1.12;
          if (dist <= 7) { a.pathIdx += 1; }
          else {
            a.x += (dx / dist) * spd * dt;
            a.y += (dy / dist) * spd * dt;
            a.angle = lerpAngle(a.angle, Math.atan2(dy, dx), Math.min(1, dt * 9));
          }
          keepInsideMap(a, this.mapDef, 9);
        } else {
          // Vertical map default facing: T looks UP (-PI/2), CT looks DOWN (+PI/2)!
          const holdAim = a.side === "T" ? -Math.PI / 2 : Math.PI / 2;
          if (a.weapon === "awp") a.angle = lerpAngle(a.angle, holdAim + Math.sin(a.wigglePhase * 0.5) * 0.25, Math.min(1, dt * 4));
          else a.angle += Math.sin(a.wigglePhase) * dt * 0.5;
        }
      });

      // Bomb plant & defuse
      if (this.bomb.state === "carried") {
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
                this._pushFeed(`C4 PLANTED ON ${siteKey} by ${carrier.handle}`, carrier.team);
                this.casterLine = `Bomb planted on ${siteKey}! CTs rotating immediately for the defuse!`;
                this._triggerSiteRotation(siteKey, true);
              }
              break;
            }
          }
        } else {
          const nextAtt = aliveTList.find((a) => a.weapon !== "awp") || aliveTList[0];
          if (nextAtt) this.bomb.carrierId = nextAtt.id;
        }
      } else if (this.bomb.state === "planted") {
        this.bomb.timer -= dt;
        const tWatchingBomb = aliveTList.some((t) => Math.hypot(t.x - this.bomb.x, t.y - this.bomb.y) < 220 && hasLineOfSight(t.x, t.y, this.bomb.x, this.bomb.y, bldgs, this.smokes));

        if (!tWatchingBomb && aliveCTList.length > 0) {
          const closestCT = [...aliveCTList].sort((u, v) => Math.hypot(u.x - this.bomb.x, u.y - this.bomb.y) - Math.hypot(v.x - this.bomb.x, v.y - this.bomb.y))[0];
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
              this._pushFeed(`${closestCT.handle} DEFUSES THE C4!`, closestCT.team);
              this.casterLine = `DEFUSED! ${closestCT.handle} saves the round with ${Math.max(0.2, this.bomb.timer).toFixed(1)}s left!`;
              this._finishRound("CT", "BOMB DEFUSED", true);
              return;
            }
          } else {
            this.bomb.defuserId = null;
            if (closestCT.pathIdx >= closestCT.path.length) {
              closestCT.path = corridorRouteToPoint(closestCT, { x: this.bomb.x, y: this.bomb.y }, this.bomb.site, nodes);
              closestCT.pathIdx = 0;
            }
          }
        } else {
          this.bomb.defuserId = null;
        }

        if (this.bomb.timer <= 0) {
          this._pushFeed(`C4 DETONATED ON ${this.bomb.site}!`, this.mySide === "T" ? "my" : "opp");
          this.casterLine = `BOOM! ${this.bomb.site} site explodes — Attackers take the round!`;
          this._finishRound("T", "BOMB DETONATED", true);
          return;
        }
      }

      // Weapon-range + True LOS Combat
      const myAlive = this.agents.filter((a) => a.team === "my" && a.alive);
      const oppAlive = this.agents.filter((a) => a.team === "opp" && a.alive);

      for (const a of myAlive) {
        if (!a.alive || a.cd > 0 || this.bomb.defuserId === a.id) continue;
        const wA = WEAPONS[a.weapon] || WEAPONS.pistol;
        let closest = null, minD = 9999;
        for (const e of oppAlive) {
          if (!e.alive) continue;
          const wE = WEAPONS[e.weapon] || WEAPONS.pistol;
          const d = Math.hypot(a.x - e.x, a.y - e.y);
          if (d < Math.max(wA.range, wE.range) && d < minD && hasLineOfSight(a.x, a.y, e.x, e.y, bldgs, this.smokes)) {
            minD = d; closest = e;
          }
        }
        if (closest) {
          const attacker = a.side === "T" ? a : closest;
          if (Math.hypot(attacker.x - this.mapDef.sites.A.cx, attacker.y - this.mapDef.sites.A.cy) < 190) this._triggerSiteRotation("A");
          else if (Math.hypot(attacker.x - this.mapDef.sites.B.cx, attacker.y - this.mapDef.sites.B.cy) < 190) this._triggerSiteRotation("B");

          a.angle = Math.atan2(closest.y - a.y, closest.x - a.x);
          closest.angle = Math.atan2(a.y - closest.y, a.x - closest.x);
          this._resolveSkirmish(a, closest, minD);

          const wE = WEAPONS[closest.weapon] || WEAPONS.pistol;
          const react = this.aiProfile.reactMult;
          a.cd = wA.fireCd * (a.isMe ? 0.95 : react) * (0.88 + Math.random() * 0.25);
          closest.cd = wE.fireCd * react * (0.88 + Math.random() * 0.25);

          [a, closest].forEach((sn) => {
            if (sn.alive && !sn.isMe && sn.weapon === "awp" && minD < 115) {
              sn.path = [jitter(sn.side === "T" ? nodes.tSpawn : nodes.ctSpawn, 20)];
              sn.pathIdx = 0;
            }
          });
        }
      }

      if (this.roundClock > 8.0) {
        const focusSite = this.bomb.state === "planted" ? this.bomb.site : (this.spottedSite || "A");
        const target = this.bomb.state === "planted" ? { x: this.bomb.x, y: this.bomb.y } : (focusSite === "A" ? nodes.aSite : nodes.bSite);
        this.agents.forEach((a) => {
          if (a.alive && a.pathIdx >= a.path.length && !a.isMe && this.bomb.defuserId !== a.id) {
            if (a.weapon === "awp" && this.bomb.state !== "planted" && this.roundClock < 13) return;
            a.path = corridorRouteToPoint(a, target, focusSite, nodes);
            a.pathIdx = 0;
          }
        });
      }

      const remT = this.agents.filter((a) => a.side === "T" && a.alive).length;
      const remCT = this.agents.filter((a) => a.side === "CT" && a.alive).length;
      if (remCT === 0) this._finishRound("T", "DEFENDERS ELIMINATED", this.bomb.state === "planted");
      else if (remT === 0 && this.bomb.state !== "planted") this._finishRound("CT", "ATTACKERS ELIMINATED", false);
      else if (this.roundClock > 23) this._finishRound(this.bomb.state === "planted" ? "T" : "CT", "TIME EXPIRED", this.bomb.state === "planted");
    }

    _resolveSkirmish(myAgent, oppAgent, dist) {
      const wMy = WEAPONS[myAgent.weapon] || WEAPONS.pistol;
      const wOpp = WEAPONS[oppAgent.weapon] || WEAPONS.pistol;
      myAgent.muzzle = 0.14; oppAgent.muzzle = 0.14;

      const rangeEdge = (w, d) => {
        if (w.key === "awp") return d > 150 ? 10 : d < 95 ? -11 : 2;
        if (w.key === "smg") return d < 120 ? 7 : d > 180 ? -9 : 0;
        if (w.key === "pistol") return d > 165 ? -6 : 0;
        return 0;
      };

      const perks = this.ctx.perks || [];
      const noise = () => (Math.random() * 2 - 1) * this.aiProfile.aimNoise;
      let myPwr = myAgent.aim * 0.55 + myAgent.sense * 0.35 + wMy.power + rangeEdge(wMy, dist) + this.myTacBonus + (myAgent.isMe ? 0 : noise()) - (myAgent.blinded > 0 ? 12 : 0);
      let oppPwr = oppAgent.aim * 0.55 + oppAgent.sense * 0.35 + wOpp.power + rangeEdge(wOpp, dist) + noise() - (oppAgent.blinded > 0 ? 12 : 0);

      if (myAgent.isMe) {
        if (perks.includes("Read the Rotate")) myPwr += 4;
        if (this.personalStyle === "aggressive") myPwr += 4;
        if (this.personalStyle === "lurk") {
          const left = this.agents.filter((x) => x.team === "my" && x.alive).length;
          if (left <= 2) myPwr += perks.includes("Clutch Comms") ? 13 : 9;
        }
      }

      const prob = Math.max(0.18, Math.min(0.82, 0.5 + (myPwr - oppPwr) * 0.015));
      const myHits = Math.random() < prob;
      const killer = myHits ? myAgent : oppAgent;
      const victim = myHits ? oppAgent : myAgent;
      const wK = WEAPONS[killer.weapon] || WEAPONS.pistol;

      this.tracers.push({
        x1: killer.x, y1: killer.y, x2: victim.x, y2: victim.y,
        color: wK.key === "awp" ? "#F2B644" : killer.isMe ? "#C5D65C" : killer.team === "my" ? "#3B7CF6" : "#E04A45",
        thick: wK.key === "awp" ? 3.8 : 2.4,
        life: wK.key === "awp" ? 0.32 : 0.2,
        maxLife: wK.key === "awp" ? 0.32 : 0.2,
      });

      const hsBonus = killer.isMe && perks.includes("Crisp First Bullet") ? 0.05 : 0;
      const baseHs = killer.isMe ? 0.24 + killer.aim * 0.0025 : this.aiProfile.hsBase + (killer.aim - 45) * 0.002;
      const isHS = Math.random() < Math.max(0.08, Math.min(0.55, baseHs + hsBonus));
      const rangeArr = isHS ? wK.hsDmg : wK.dmg;
      let dmg = Math.floor(rangeArr[0] + Math.random() * (rangeArr[1] - rangeArr[0]));
      if (victim.armor && wK.key !== "awp") dmg = Math.round(dmg * 0.72);
      victim.hp -= dmg;
      this.stats[killer.id].dmg += Math.min(100, dmg);

      for (let i = 0; i < 4; i++) {
        const ang = Math.random() * Math.PI * 2, spd = 35 + Math.random() * 55;
        this.sparks.push({ x: victim.x, y: victim.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, life: 0.24, color: wK.key === "awp" ? "#F2B644" : "#FFF8E1" });
      }
      this.popups.push({
        x: victim.x, y: victim.y - 12,
        text: wK.key === "awp" ? `AWP -${dmg}` : isHS ? `HS -${dmg}` : `-${dmg}`,
        color: wK.key === "awp" ? "#F2B644" : isHS ? "#C5D65C" : "#FFFFFF",
        life: 0.65,
      });

      if (victim.hp <= 0) {
        victim.alive = false;
        if (this.bomb.defuserId === victim.id) this.bomb.defuserId = null;
        this.deaths.push({ x: victim.x, y: victim.y, team: victim.team, age: 0 });
        this.stats[killer.id].kills += 1;
        this.stats[victim.id].deaths += 1;

        if (this.loadouts[killer.id]) this.loadouts[killer.id].money = Math.min(16000, this.loadouts[killer.id].money + wK.killBonus);

        if (Math.random() < this.aiProfile.tradeChance) {
          const trader = this.agents.find((x) => x.team === victim.team && x.alive && !x.isMe && x.weapon !== "awp" && Math.hypot(x.x - victim.x, x.y - victim.y) < 165);
          if (trader) { trader.path = [{ x: killer.x, y: killer.y }]; trader.pathIdx = 0; }
        }
        const assister = this.agents.find((x) => x.team === killer.team && x.id !== killer.id && x.alive && Math.hypot(x.x - victim.x, x.y - victim.y) < 175);
        if (assister && Math.random() < 0.45) this.stats[assister.id].assists += 1;

        this._pushFeed(`${killer.handle} [${wK.tag}${isHS ? " HS" : ""}] ${victim.handle}`, killer.team);
        if (killer.isMe) {
          this.casterLine = wK.key === "awp"
            ? `BOOM! ${killer.handle} picks off ${victim.handle} with the AWP!`
            : isHS ? `CLEAN HEADSHOT! ${killer.handle} deletes ${victim.handle}!` : `${killer.handle} eliminates ${victim.handle}!`;
          this.highlights.push(`R${this.round}: ${killer.handle} (${wK.tag}) eliminates ${victim.handle} on ${this.ctx.map.name}!`);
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

    _finishRound(winningSide, reason, bombPlanted) {
      if (this.rafId) { cancelAnimationFrame(this.rafId); this.rafId = null; }
      const myWon = winningSide === this.mySide;
      if (myWon) this.myScore += 1; else this.oppScore += 1;
      this._awardRoundEconomy(myWon, bombPlanted);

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
        this.myLossStreak = 0; this.oppLossStreak = 0;
        Object.values(this.loadouts).forEach((ld) => { ld.money = 800; ld.weapon = "pistol"; ld.armor = false; ld.util = false; });
        this.roundBanner += ` · HALFTIME PISTOL ROUND (${this.mySide}-SIDE)`;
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
        this.bakedMap = bakeSimpleRadarCanvas(this.mapDef, dpr);
        this.bakedDpr = dpr;
      }

      const c = this.canvas.getContext("2d");
      c.save();
      c.scale(dpr, dpr);

      // 1. Blit pre-baked SimpleRadar map in 1 draw call!
      if (this.bakedMap) {
        c.drawImage(this.bakedMap, 0, 0, W, H);
      }

      // 2. Pre-Round Tactical Route Previews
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
      }

      // 3. Molotov Fire Pools
      this.molotovs.forEach((m) => {
        const fl = 0.85 + Math.sin(this.roundClock * 18 + m.x) * 0.15;
        const g = c.createRadialGradient(m.x, m.y, 4, m.x, m.y, m.r * fl);
        g.addColorStop(0, "rgba(255, 165, 50, 0.7)"); g.addColorStop(0.6, "rgba(218, 60, 36, 0.45)"); g.addColorStop(1, "rgba(218, 60, 36, 0)");
        c.fillStyle = g; c.beginPath(); c.arc(m.x, m.y, m.r * fl, 0, Math.PI * 2); c.fill();
      });

      // 4. Floor Death Markers
      this.deaths.forEach((d) => {
        if (d.age < 0.6) {
          c.strokeStyle = d.team === "my" ? `rgba(28, 92, 224, ${1 - d.age / 0.6})` : `rgba(214, 48, 44, ${1 - d.age / 0.6})`;
          c.lineWidth = 2.5; c.beginPath(); c.arc(d.x, d.y, 8 + d.age * 34, 0, Math.PI * 2); c.stroke();
        }
        c.strokeStyle = d.team === "my" ? "#1E4EB8" : "#B82925";
        c.lineWidth = 2.4;
        c.beginPath(); c.moveTo(d.x - 5, d.y - 5); c.lineTo(d.x + 5, d.y + 5); c.moveTo(d.x + 5, d.y - 5); c.lineTo(d.x - 5, d.y + 5); c.stroke();
      });

      // 5. Thrown Grenades
      this.nades.forEach((n) => {
        if (n.t < 0) return;
        const p = Math.min(1, n.t / n.dur), arc = Math.sin(p * Math.PI) * 24;
        const x = n.sx + (n.tx - n.sx) * p, y = n.sy + (n.ty - n.sy) * p - arc;
        c.save(); c.setLineDash([3, 3]); c.strokeStyle = "#16181E"; c.lineWidth = 1.6;
        c.beginPath(); c.moveTo(n.sx, n.sy); c.lineTo(x, y); c.stroke(); c.restore();
        c.fillStyle = n.type === "molly" ? "#EB6824" : n.type === "flash" ? "#FFFFFF" : "#C5D65C";
        c.strokeStyle = "#12141A"; c.lineWidth = 1.5;
        c.beginPath(); c.arc(x, y, 4.5, 0, Math.PI * 2); c.fill(); c.stroke();
      });

      // 6. FOV Vision Cones (Crisp contrast against sandstone ground!)
      this.agents.forEach((a) => {
        if (!a.alive) return;
        const isAwp = a.weapon === "awp";
        const coneLen = isAwp ? 118 : a.isMe ? 62 : 46;
        const spread = isAwp ? 0.15 : 0.42;
        const grad = c.createRadialGradient(a.x, a.y, 4, a.x, a.y, coneLen);
        if (isAwp) { grad.addColorStop(0, "rgba(235, 152, 24, 0.45)"); grad.addColorStop(1, "rgba(235, 152, 24, 0)"); }
        else if (a.isMe) { grad.addColorStop(0, "rgba(182, 206, 48, 0.48)"); grad.addColorStop(1, "rgba(182, 206, 48, 0)"); }
        else if (a.team === "my") { grad.addColorStop(0, "rgba(38, 102, 232, 0.34)"); grad.addColorStop(1, "rgba(38, 102, 232, 0)"); }
        else { grad.addColorStop(0, "rgba(216, 54, 50, 0.34)"); grad.addColorStop(1, "rgba(216, 54, 50, 0)"); }
        c.fillStyle = grad;
        c.beginPath(); c.moveTo(a.x, a.y); c.arc(a.x, a.y, coneLen, a.angle - spread, a.angle + spread); c.closePath(); c.fill();
      });

      // 7. Bullet Tracers & Sparks
      this.tracers.forEach((t) => {
        c.strokeStyle = t.color; c.globalAlpha = Math.max(0, t.life / t.maxLife); c.lineWidth = t.thick || 2.6;
        c.beginPath(); c.moveTo(t.x1, t.y1); c.lineTo(t.x2, t.y2); c.stroke(); c.globalAlpha = 1;
      });
      this.sparks.forEach((sp) => {
        c.fillStyle = sp.color; c.globalAlpha = Math.max(0, sp.life * 4); c.fillRect(sp.x - 1.5, sp.y - 1.5, 3, 3); c.globalAlpha = 1;
      });

      // 8. Planted C4 Beacon & Defuse Progress Ring
      if (this.bomb.state === "planted") {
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

      // 9. Pro Broadcast Player Tokens with Real Handles!
      this.agents.forEach((a) => {
        if (!a.alive) return;
        const r = a.isMe ? 11 : 9.5;
        if (a.isMe) {
          const halo = 15 + Math.sin(this.roundClock * 5) * 2.5;
          c.strokeStyle = "#16181E"; c.lineWidth = 3.2; c.beginPath(); c.arc(a.x, a.y, halo, 0, Math.PI * 2); c.stroke();
          c.strokeStyle = "#C5D65C"; c.lineWidth = 2; c.beginPath(); c.arc(a.x, a.y, halo, 0, Math.PI * 2); c.stroke();
        }
        if (a.muzzle > 0) {
          const mx = a.x + Math.cos(a.angle) * (r + 7), my = a.y + Math.sin(a.angle) * (r + 7);
          c.fillStyle = "#FFF3C4"; c.beginPath(); c.arc(mx, my, 4.5, 0, Math.PI * 2); c.fill();
        }
        c.beginPath(); c.arc(a.x, a.y, r, 0, Math.PI * 2);
        c.fillStyle = a.isMe ? "#C5D65C" : a.team === "my" ? "#2962E0" : "#D13834";
        c.fill(); c.lineWidth = 2.2; c.strokeStyle = "#101218"; c.stroke();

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

        const tag = a.weapon === "awp" ? `${a.handle.slice(0, 6)}*` : a.handle.slice(0, 8);
        const tw = Math.max(30, tag.length * 6 + 8);
        c.fillStyle = a.isMe ? "#12141A" : "rgba(14, 16, 22, 0.86)";
        c.fillRect(a.x - tw / 2, a.y - r - 16, tw, 12);
        c.fillStyle = a.isMe ? "#C5D65C" : a.team === "my" ? "#9EC0FF" : "#FFA8A5";
        c.font = "800 8.5px 'JetBrains Mono', monospace";
        c.fillText(tag, a.x, a.y - r - 10);
      });

      // 10. Billowing Smokes
      this.smokes.forEach((s) => {
        const fade = Math.min(1, s.life / 1.5);
        c.save(); c.globalAlpha = 0.72 * fade;
        s.puffs.forEach((pf) => {
          const drift = Math.sin(this.roundClock * 1.4 + pf.phase) * 2;
          c.fillStyle = "#DCE2EC"; c.beginPath(); c.arc(s.x + pf.ox * s.scale + drift, s.y + pf.oy * s.scale, pf.r * s.scale, 0, Math.PI * 2); c.fill();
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
        c.lineWidth = 3; c.strokeStyle = "#12141A"; c.font = "800 10px 'JetBrains Mono', monospace"; c.textAlign = "center";
        c.strokeText(pp.text, pp.x, pp.y); c.fillStyle = pp.color; c.fillText(pp.text, pp.x, pp.y); c.globalAlpha = 1;
      });

      // 12. Top-Right Broadcast Watermark Pill
      c.fillStyle = "rgba(12, 14, 18, 0.88)"; c.fillRect(10, 10, 260, 22);
      c.fillStyle = "#C5D65C"; c.fillRect(10, 10, 4, 22);
      c.fillStyle = "#E9E6DD"; c.font = "800 10px 'JetBrains Mono', monospace"; c.textAlign = "left"; c.textBaseline = "middle";
      c.fillText(`${this.ctx.map.name.toUpperCase()} · R${this.round} · ${(this.ctx.rankLabel || "LOCAL").toUpperCase()}`, 20, 21);

      c.restore();
    }
  }

  global.TacticalMatch = {
    WEAPONS,
    ARMOR_COST,
    UTIL_COST,
    T_TACTICS: TEAM_T_TACTICS,
    CT_TACTICS: TEAM_CT_TACTICS,
    SOLO_LANES,
    PERSONAL_STYLES,
    LiveTacticalMatch,
  };
})(window);
