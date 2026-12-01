/* StrikeZone — Built-In Visual Map Studio, Custom Image Uploader & JSON Map Importer/Exporter */
(function (global) {
  const TOOL_MODES = [
    { key: "select",   label: "SELECT / MOVE" },
    { key: "building", label: "+ BUILDING" },
    { key: "room",     label: "+ FLOOR" },
    { key: "access",   label: "+ ACCESS" },
    { key: "prop",     label: "+ PROP" },
    { key: "stairs",   label: "+ STAIRS" },
    { key: "door",     label: "+ DOOR" },
    { key: "callout",  label: "+ LABEL" },
  ];

  const PROP_TYPES = [
    { key: "crate",     label: "Wood Crate",     w: 20, h: 20 },
    { key: "milcrate",  label: "Military Crate", w: 24, h: 20 },
    { key: "container", label: "Blue Container", w: 28, h: 42 },
    { key: "car",       label: "Car",            w: 22, h: 38 },
    { key: "van",       label: "Van",            w: 26, h: 42 },
    { key: "fountain",  label: "B Fountain",     r: 22 },
    { key: "palm",      label: "Palm Tree",      r: 15 },
    { key: "tree",      label: "Olive Tree",     r: 15 },
    { key: "barrels",   label: "Barrels" },
    { key: "sandbags",  label: "Sandbags",       w: 28, h: 14 },
    { key: "awning",    label: "Awning / Canopy",w: 38, h: 26 },
    { key: "booth",     label: "Ticket Booth",   w: 30, h: 26 },
    { key: "pillar",    label: "Pillar",         r: 6 },
  ];

  const ROOF_STYLES = ["sandstone", "stucco", "terracotta", "tin", "parapet"];
  const FLOOR_TONES = ["ground", "plaza", "dirt", "elevated", "indoor"];

  const state = {
    container: null,
    callbacks: {},
    activeLayout: "dust2",
    displayName: "Dust II",
    draft: null,
    dirty: false,
    tool: "select",
    propType: "crate",
    showGuides: true,
    showRoutes: true,
    selected: null, // { kind, idx/key }
    undoStack: [],
    drag: null,
    baked: null,
    bakedDpr: 0,
  };

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function snap(v) {
    return Math.round(v / 2) * 2;
  }

  function pushUndo() {
    if (!state.draft) return;
    state.undoStack.push(TacticalMatch.deepClone(state.draft));
    if (state.undoStack.length > 30) state.undoStack.shift();
  }

  function undo() {
    if (!state.undoStack.length) {
      state.callbacks.onToast?.("Nothing to undo.");
      return;
    }
    state.draft = state.undoStack.pop();
    state.selected = null;
    state.dirty = true;
    invalidateBake();
    renderInspector();
    drawEditor();
  }

  function invalidateBake() {
    state.baked = null;
  }

  function loadLayoutIntoDraft(layoutKey) {
    const pool = TacticalMatch.getMapPool();
    const meta = pool.find((m) => m.layout === layoutKey) || pool[0];
    state.activeLayout = meta.layout;
    state.displayName = meta.name;
    state.draft = TacticalMatch.deepClone(TacticalMatch.MAPS[meta.layout] || TacticalMatch.MAPS.dust2);
    state.selected = null;
    state.dirty = false;
    state.undoStack = [];
    invalidateBake();
  }

  function getSelectedItem() {
    const s = state.selected;
    const d = state.draft;
    if (!s || !d) return null;
    if (s.kind === "building") return d.buildings[s.idx] || null;
    if (s.kind === "room") return d.rooms[s.idx] || null;
    if (s.kind === "access") return (d.accessPoints || [])[s.idx] || null;
    if (s.kind === "prop") return d.props[s.idx] || null;
    if (s.kind === "stairs") return d.stairs[s.idx] || null;
    if (s.kind === "door") return d.doors[s.idx] || null;
    if (s.kind === "callout") return d.callouts[s.idx] || null;
    if (s.kind === "site") return d.sites[s.key] || null;
    if (s.kind === "spawn") return d.spawns[s.key] || null;
    if (s.kind === "node") return d.nodes[s.key] || null;
    if (s.kind === "spawnPad") return d.spawnPads?.[s.side]?.[s.idx] || null;
    return null;
  }

  function getItemRect(kind, item) {
    if (!item) return null;
    if (kind === "building" || kind === "room" || kind === "stairs" || kind === "door" || kind === "site" || kind === "spawn") {
      return { x: item.x, y: item.y, w: item.w, h: item.h, resizable: true };
    }
    if (kind === "access") {
      const w = item.w || 6, h = item.h || 34;
      return { x: item.x - w * 0.5, y: item.y - h * 0.5, w, h, resizable: true };
    }
    if (kind === "prop") {
      if (item.w && item.h) return { x: item.x, y: item.y, w: item.w, h: item.h, resizable: true };
      const r = item.r || 14;
      return { x: item.x - r, y: item.y - r, w: r * 2, h: r * 2, resizable: false };
    }
    if (kind === "callout") {
      return { x: item.x - 28, y: item.y - 10, w: 56, h: 20, resizable: false };
    }
    if (kind === "node" || kind === "spawnPad") {
      return { x: item.x - 10, y: item.y - 10, w: 20, h: 20, resizable: false };
    }
    return null;
  }

  function hitTest(mx, my) {
    const d = state.draft;
    if (!d) return null;

    // 1. Check resize handle of currently selected rect first
    if (state.selected) {
      const curItem = getSelectedItem();
      const curRect = getItemRect(state.selected.kind, curItem);
      if (curRect && curRect.resizable) {
        const hx = curRect.x + curRect.w;
        const hy = curRect.y + curRect.h;
        if (Math.hypot(mx - hx, my - hy) <= 10) {
          return { ...state.selected, handle: "resize" };
        }
      }
    }

    // 2. Routes & Nodes (when overlay visible)
    if (state.showRoutes) {
      for (const side of ["T", "CT"]) {
        const pads = d.spawnPads?.[side] || [];
        for (let i = pads.length - 1; i >= 0; i--) {
          if (Math.hypot(mx - pads[i].x, my - pads[i].y) <= 10) {
            return { kind: "spawnPad", side, idx: i };
          }
        }
      }
      for (const [k, pt] of Object.entries(d.nodes || {})) {
        if (Math.hypot(mx - pt.x, my - pt.y) <= 11) {
          return { kind: "node", key: k };
        }
      }
    }

    // 3. Callouts
    for (let i = (d.callouts || []).length - 1; i >= 0; i--) {
      const co = d.callouts[i];
      if (Math.abs(mx - co.x) <= 30 && Math.abs(my - co.y) <= 11) {
        return { kind: "callout", idx: i };
      }
    }

    // 4. Access Points, Doors, Props & Stairs
    for (let i = (d.accessPoints || []).length - 1; i >= 0; i--) {
      const r = getItemRect("access", d.accessPoints[i]);
      if (mx >= r.x - 6 && mx <= r.x + r.w + 6 && my >= r.y - 6 && my <= r.y + r.h + 6) {
        return { kind: "access", idx: i };
      }
    }
    for (let i = (d.doors || []).length - 1; i >= 0; i--) {
      const dr = d.doors[i];
      if (mx >= dr.x - 5 && mx <= dr.x + dr.w + 5 && my >= dr.y - 5 && my <= dr.y + dr.h + 5) {
        return { kind: "door", idx: i };
      }
    }
    for (let i = (d.props || []).length - 1; i >= 0; i--) {
      const r = getItemRect("prop", d.props[i]);
      if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) {
        return { kind: "prop", idx: i };
      }
    }
    for (let i = (d.stairs || []).length - 1; i >= 0; i--) {
      const st = d.stairs[i];
      if (mx >= st.x && mx <= st.x + st.w && my >= st.y && my <= st.y + st.h) {
        return { kind: "stairs", idx: i };
      }
    }

    // 5. Sites & Spawns
    for (const key of ["A", "B"]) {
      const box = d.sites?.[key];
      if (box && mx >= box.x && mx <= box.x + box.w && my >= box.y && my <= box.y + box.h) {
        return { kind: "site", key };
      }
    }
    for (const key of ["CT", "T"]) {
      const sp = d.spawns?.[key];
      if (sp && mx >= sp.x && mx <= sp.x + sp.w && my >= sp.y && my <= sp.y + sp.h) {
        return { kind: "spawn", key };
      }
    }

    // 6. Buildings (Walls / Roofs)
    for (let i = (d.buildings || []).length - 1; i >= 0; i--) {
      const b = d.buildings[i];
      if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) {
        return { kind: "building", idx: i };
      }
    }

    // 7. Rooms / Floors
    for (let i = (d.rooms || []).length - 1; i >= 0; i--) {
      const r = d.rooms[i];
      if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) {
        return { kind: "room", idx: i };
      }
    }

    return null;
  }

  function deleteSelected() {
    const s = state.selected;
    const d = state.draft;
    if (!s || !d) return;
    if (["site", "spawn", "node", "spawnPad"].includes(s.kind)) {
      state.callbacks.onToast?.("Core sites, spawns, and nodes can be moved/resized, not deleted.", true);
      return;
    }
    pushUndo();
    if (s.kind === "building") d.buildings.splice(s.idx, 1);
    else if (s.kind === "room") d.rooms.splice(s.idx, 1);
    else if (s.kind === "access") (d.accessPoints || []).splice(s.idx, 1);
    else if (s.kind === "prop") d.props.splice(s.idx, 1);
    else if (s.kind === "stairs") d.stairs.splice(s.idx, 1);
    else if (s.kind === "door") d.doors.splice(s.idx, 1);
    else if (s.kind === "callout") d.callouts.splice(s.idx, 1);
    state.selected = null;
    state.dirty = true;
    invalidateBake();
    renderInspector();
    drawEditor();
  }

  function duplicateSelected() {
    const s = state.selected;
    const d = state.draft;
    const item = getSelectedItem();
    if (!s || !d || !item) return;
    if (!["building", "room", "access", "prop", "stairs", "door", "callout"].includes(s.kind)) return;
    pushUndo();
    if (!d.accessPoints) d.accessPoints = [];
    const copy = TacticalMatch.deepClone(item);
    copy.x = Math.min(TacticalMatch.W - 30, (copy.x || 0) + 18);
    copy.y = Math.min(TacticalMatch.H - 30, (copy.y || 0) + 18);
    const listMap = {
      building: d.buildings,
      room: d.rooms,
      access: d.accessPoints,
      prop: d.props,
      stairs: d.stairs,
      door: d.doors,
      callout: d.callouts,
    };
    const arr = listMap[s.kind];
    arr.push(copy);
    state.selected = { kind: s.kind, idx: arr.length - 1 };
    state.dirty = true;
    invalidateBake();
    renderInspector();
    drawEditor();
  }

  /* ---------- Image Upload & Compression (PNG / JPG / WebP) ---------- */

  function handleImageFile(file) {
    if (!file || !file.type.startsWith("image/")) {
      state.callbacks.onToast?.("Please choose a PNG, JPG, or WebP map image.", true);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        // Resize cleanly to max 1140x930 (1.5x canvas res) & compress to WebP/JPEG so it fits localStorage easily!
        const maxW = 1140, maxH = 930;
        const scale = Math.min(1, maxW / img.naturalWidth, maxH / img.naturalHeight);
        const tw = Math.max(1, Math.round(img.naturalWidth * scale));
        const th = Math.max(1, Math.round(img.naturalHeight * scale));
        const cv = document.createElement("canvas");
        cv.width = tw;
        cv.height = th;
        const ctx = cv.getContext("2d");
        ctx.drawImage(img, 0, 0, tw, th);
        let dataUrl = cv.toDataURL("image/webp", 0.84);
        if (!dataUrl.startsWith("data:image/webp") || dataUrl.length > 900000) {
          dataUrl = cv.toDataURL("image/jpeg", 0.82);
        }
        pushUndo();
        state.draft.customBgImage = dataUrl;
        state.draft.useCustomImageOnly = true;
        state.draft.customImageFit = "contain";
        state.draft.showMarkersOnCustom = true;
        state.showGuides = true; // Turn on collision/site guides so user can align walls onto their image!
        state.dirty = true;
        invalidateBake();
        renderInspector();
        drawEditor();
        state.callbacks.onToast?.(`Uploaded "${file.name}"! Drag walls, sites & nodes to align, then click SAVE TO GAME.`);
      };
      img.onerror = () => state.callbacks.onToast?.("Could not read that image file.", true);
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  /* ---------- JSON Export / Import ---------- */

  function exportMapJson() {
    const payload = {
      format: "strikezone_map_v1",
      layout: state.activeLayout,
      name: state.displayName,
      data: state.draft,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${state.activeLayout}_map.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    state.callbacks.onToast?.(`Exported ${state.displayName} (${state.activeLayout}_map.json).`);
  }

  function handleJsonFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""));
        const importedData = parsed.data && typeof parsed.data === "object" ? parsed.data : parsed;
        if (!importedData.buildings || !importedData.sites || !importedData.nodes) {
          state.callbacks.onToast?.("Invalid map JSON — missing buildings, sites, or nodes.", true);
          return;
        }
        const targetLayout = parsed.layout || state.activeLayout;
        const targetName = parsed.name || file.name.replace(/\.json$/i, "");
        const res = TacticalMatch.saveCustomMap(targetLayout, targetName, importedData);
        if (!res.ok) {
          state.callbacks.onToast?.(res.message || "Failed to import map JSON.", true);
          return;
        }
        loadLayoutIntoDraft(res.layout);
        renderStudioShell();
        state.callbacks.onToast?.(`Imported "${res.name}" and added it to your game!`);
      } catch (err) {
        state.callbacks.onToast?.("Could not parse JSON file — check syntax.", true);
      }
    };
    reader.readAsText(file);
  }

  /* ---------- Canvas Editor Rendering ---------- */

  function countRouteClips() {
    const d = state.draft;
    if (!d) return 0;
    const bldgs = d.buildings || [];
    let clips = 0;
    for (const [rk, keys] of Object.entries(d.routes || {})) {
      const start = rk.startsWith("T_") ? d.nodes.tSpawn : d.nodes.ctSpawn;
      if (!start) continue;
      const pts = [start, ...keys.map((k) => d.nodes[k]).filter(Boolean)];
      for (let i = 0; i < pts.length - 1; i++) {
        if (bldgs.some((b) => TacticalMatch.segmentIntersectsRect(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y, b))) {
          clips += 1;
        }
      }
    }
    return clips;
  }

  function drawEditor() {
    const canvas = document.getElementById("studio-canvas");
    if (!canvas || !state.draft) return;
    const W = TacticalMatch.W;
    const H = TacticalMatch.H;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
      canvas.width = W * dpr;
      canvas.height = H * dpr;
    }
    if (!state.baked || state.bakedDpr !== dpr) {
      state.baked = TacticalMatch.bakeSimpleRadarCanvas(state.draft, dpr, () => {
        state.baked = null;
        drawEditor();
      });
      state.bakedDpr = dpr;
    }

    const c = canvas.getContext("2d");
    c.save();
    c.scale(dpr, dpr);

    // 1. Pre-baked live map preview (exact same renderer as real matches!)
    if (state.baked) c.drawImage(state.baked, 0, 0, W, H);

    const d = state.draft;

    // 2. Collision Walls / Sites / Spawns Editor Guides (especially useful over uploaded images!)
    if (state.showGuides) {
      (d.buildings || []).forEach((b) => {
        c.fillStyle = d.customBgImage && d.useCustomImageOnly !== false ? "rgba(48, 172, 240, 0.24)" : "rgba(48, 172, 240, 0.06)";
        c.fillRect(b.x, b.y, b.w, b.h);
        c.strokeStyle = "rgba(86, 200, 255, 0.72)";
        c.lineWidth = 1.2;
        c.setLineDash([4, 3]);
        c.strokeRect(b.x, b.y, b.w, b.h);
        c.setLineDash([]);
      });
      Object.entries(d.spawns || {}).forEach(([side, sp]) => {
        c.strokeStyle = side === "CT" ? "rgba(96, 180, 255, 0.85)" : "rgba(240, 200, 74, 0.85)";
        c.lineWidth = 1.5;
        c.strokeRect(sp.x, sp.y, sp.w, sp.h);
      });
    }

    // 3. Tactical Routes, Nodes & Spawn Pads Overlay (red warning if route crosses a building!)
    if (state.showRoutes) {
      const bldgs = d.buildings || [];
      Object.entries(d.routes || {}).forEach(([rk, keys]) => {
        const start = rk.startsWith("T_") ? d.nodes.tSpawn : d.nodes.ctSpawn;
        if (!start) return;
        const pts = [start, ...keys.map((k) => d.nodes[k]).filter(Boolean)];
        for (let i = 0; i < pts.length - 1; i++) {
          const hits = bldgs.some((b) => TacticalMatch.segmentIntersectsRect(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y, b));
          c.save();
          c.setLineDash(hits ? [] : [5, 4]);
          c.strokeStyle = hits ? "#FF3B30" : rk.startsWith("T_") ? "rgba(235, 198, 72, 0.82)" : "rgba(74, 166, 255, 0.82)";
          c.lineWidth = hits ? 3 : 1.7;
          c.beginPath();
          c.moveTo(pts[i].x, pts[i].y);
          c.lineTo(pts[i + 1].x, pts[i + 1].y);
          c.stroke();
          c.restore();
        }
      });

      // Spawn Pads
      ["T", "CT"].forEach((side) => {
        (d.spawnPads?.[side] || []).forEach((pt, idx) => {
          c.beginPath(); c.arc(pt.x, pt.y, 6, 0, Math.PI * 2);
          c.fillStyle = side === "T" ? "#E6B93C" : "#4A9EFF"; c.fill();
          c.strokeStyle = "#12141A"; c.lineWidth = 1.5; c.stroke();
          c.fillStyle = "#12141A"; c.font = "800 8px 'JetBrains Mono', monospace";
          c.textAlign = "center"; c.textBaseline = "middle";
          c.fillText(String(idx + 1), pt.x, pt.y + 0.5);
        });
      });

      // Tactical Waypoint Nodes
      Object.entries(d.nodes || {}).forEach(([k, pt]) => {
        c.beginPath(); c.arc(pt.x, pt.y, 5.5, 0, Math.PI * 2);
        c.fillStyle = "#C5D65C"; c.fill();
        c.strokeStyle = "#12141A"; c.lineWidth = 1.6; c.stroke();
        c.font = "700 8px 'JetBrains Mono', monospace";
        c.textAlign = "center"; c.textBaseline = "bottom";
        c.lineJoin = "round"; c.lineWidth = 2.5; c.strokeStyle = "rgba(12,14,18,0.85)";
        c.strokeText(k, pt.x, pt.y - 7);
        c.fillStyle = "#EBF2B6";
        c.fillText(k, pt.x, pt.y - 7);
      });
    }

    // 4. Draft Drag-Create Box Preview (when drawing new building / floor / stairs)
    if (state.drag && state.drag.mode === "createRect") {
      const rx = Math.min(state.drag.x0, state.drag.x1);
      const ry = Math.min(state.drag.y0, state.drag.y1);
      const rw = Math.abs(state.drag.x1 - state.drag.x0);
      const rh = Math.abs(state.drag.y1 - state.drag.y0);
      c.fillStyle = "rgba(197, 214, 92, 0.25)";
      c.fillRect(rx, ry, rw, rh);
      c.strokeStyle = "#C5D65C";
      c.lineWidth = 2;
      c.strokeRect(rx, ry, rw, rh);
    }

    // 5. Active Selection Highlight + Resize Handle
    if (state.selected) {
      const item = getSelectedItem();
      const rect = getItemRect(state.selected.kind, item);
      if (rect) {
        c.save();
        c.strokeStyle = "#C5D65C";
        c.lineWidth = 2.4;
        c.strokeRect(rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4);
        if (rect.resizable) {
          c.fillStyle = "#C5D65C";
          c.strokeStyle = "#12141A";
          c.lineWidth = 1.8;
          c.fillRect(rect.x + rect.w - 5, rect.y + rect.h - 5, 10, 10);
          c.strokeRect(rect.x + rect.w - 5, rect.y + rect.h - 5, 10, 10);
        }
        c.restore();
      }
    }

    // 6. Status Badge in Top-Left
    const clips = countRouteClips();
    c.fillStyle = "rgba(12, 14, 18, 0.88)";
    c.fillRect(10, 10, 315, 22);
    c.fillStyle = clips > 0 ? "#E04843" : "#C5D65C";
    c.fillRect(10, 10, 4, 22);
    c.fillStyle = "#E9E6DD";
    c.font = "800 10px 'JetBrains Mono', monospace";
    c.textAlign = "left";
    c.textBaseline = "middle";
    const statusTxt = clips > 0 ? `${clips} ROUTE CLIP${clips > 1 ? "S" : ""} (DRAG NODES)` : "ROUTES CLEAR · READY";
    c.fillText(`${state.displayName.toUpperCase()} · ${statusTxt}`, 20, 21);

    c.restore();
  }

  /* ---------- Canvas Pointer Interaction ---------- */

  function getCanvasCoords(canvas, e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(4, Math.min(TacticalMatch.W - 4, ((e.clientX - rect.left) / rect.width) * TacticalMatch.W)),
      y: Math.max(4, Math.min(TacticalMatch.H - 4, ((e.clientY - rect.top) / rect.height) * TacticalMatch.H)),
    };
  }

  function wireCanvasEvents() {
    const canvas = document.getElementById("studio-canvas");
    if (!canvas) return;

    canvas.onmousedown = (e) => {
      const pt = getCanvasCoords(canvas, e);
      const d = state.draft;
      if (!d) return;

      if (state.tool === "select") {
        const hit = hitTest(pt.x, pt.y);
        if (!hit) {
          state.selected = null;
          renderInspector();
          drawEditor();
          return;
        }
        state.selected = { kind: hit.kind, idx: hit.idx, key: hit.key, side: hit.side };
        const item = getSelectedItem();
        pushUndo();
        if (hit.handle === "resize") {
          state.drag = { mode: "resize", startX: pt.x, startY: pt.y, origW: item.w, origH: item.h };
        } else {
          state.drag = { mode: "move", startX: pt.x, startY: pt.y, origX: item.x, origY: item.y };
        }
        renderInspector();
        drawEditor();
        return;
      }

      if (state.tool === "building" || state.tool === "room" || state.tool === "stairs") {
        state.drag = { mode: "createRect", kind: state.tool, x0: snap(pt.x), y0: snap(pt.y), x1: snap(pt.x), y1: snap(pt.y) };
        drawEditor();
        return;
      }

      if (state.tool === "prop") {
        const tpl = PROP_TYPES.find((p) => p.key === state.propType) || PROP_TYPES[0];
        pushUndo();
        const newProp = { type: tpl.key, x: snap(pt.x - (tpl.w ? tpl.w / 2 : 0)), y: snap(pt.y - (tpl.h ? tpl.h / 2 : 0)) };
        if (tpl.w) newProp.w = tpl.w;
        if (tpl.h) newProp.h = tpl.h;
        if (tpl.r) newProp.r = tpl.r;
        if (tpl.key === "car") newProp.color = "#8C95A2";
        if (tpl.key === "van") newProp.color = "#D4D2C8";
        if (tpl.key === "container") newProp.color = "#3B6594";
        if (tpl.key === "awning") newProp.color = "#7B6148";
        d.props.push(newProp);
        state.selected = { kind: "prop", idx: d.props.length - 1 };
        state.tool = "select";
        state.dirty = true;
        invalidateBake();
        renderToolbar();
        renderInspector();
        drawEditor();
        return;
      }

      if (state.tool === "access") {
        pushUndo();
        if (!d.accessPoints) d.accessPoints = [];
        d.accessPoints.push({ x: snap(pt.x), y: snap(pt.y), w: 6, h: 34 });
        state.selected = { kind: "access", idx: d.accessPoints.length - 1 };
        state.tool = "select";
        state.dirty = true;
        invalidateBake();
        renderToolbar();
        renderInspector();
        drawEditor();
        state.callbacks.onToast?.("Placed AI Building Access Doorway! Resize or drag to align.");
        return;
      }

      if (state.tool === "door") {
        pushUndo();
        d.doors.push({ x: snap(pt.x - 12), y: snap(pt.y - 4), w: 24, h: 8, angle: 0 });
        state.selected = { kind: "door", idx: d.doors.length - 1 };
        state.tool = "select";
        state.dirty = true;
        invalidateBake();
        renderToolbar();
        renderInspector();
        drawEditor();
        return;
      }

      if (state.tool === "callout") {
        pushUndo();
        d.callouts.push({ x: snap(pt.x), y: snap(pt.y), text: "CALLOUT", rot: 0 });
        state.selected = { kind: "callout", idx: d.callouts.length - 1 };
        state.tool = "select";
        state.dirty = true;
        invalidateBake();
        renderToolbar();
        renderInspector();
        drawEditor();
      }
    };

    canvas.onmousemove = (e) => {
      if (!state.drag) return;
      const pt = getCanvasCoords(canvas, e);
      if (state.drag.mode === "createRect") {
        state.drag.x1 = snap(pt.x);
        state.drag.y1 = snap(pt.y);
        drawEditor();
        return;
      }
      const item = getSelectedItem();
      if (!item) return;
      const dx = snap(pt.x - state.drag.startX);
      const dy = snap(pt.y - state.drag.startY);
      if (state.drag.mode === "move") {
        item.x = Math.max(4, Math.min(TacticalMatch.W - 12, state.drag.origX + dx));
        item.y = Math.max(4, Math.min(TacticalMatch.H - 12, state.drag.origY + dy));
        if (state.selected.kind === "site" || state.selected.kind === "spawn") {
          item.cx = Math.round(item.x + item.w / 2);
          item.cy = Math.round(item.y + item.h / 2);
        }
      } else if (state.drag.mode === "resize") {
        item.w = Math.max(12, state.drag.origW + dx);
        item.h = Math.max(12, state.drag.origH + dy);
        if (state.selected.kind === "site" || state.selected.kind === "spawn") {
          item.cx = Math.round(item.x + item.w / 2);
          item.cy = Math.round(item.y + item.h / 2);
        }
      }
      state.dirty = true;
      invalidateBake();
      drawEditor();
    };

    const endDrag = () => {
      if (!state.drag) return;
      const drag = state.drag;
      state.drag = null;
      if (drag.mode === "createRect") {
        const rx = Math.min(drag.x0, drag.x1);
        const ry = Math.min(drag.y0, drag.y1);
        const rw = Math.max(24, Math.abs(drag.x1 - drag.x0));
        const rh = Math.max(24, Math.abs(drag.y1 - drag.y0));
        const d = state.draft;
        pushUndo();
        if (drag.kind === "building") {
          const defaultRoof = d.style === "inferno" ? "terracotta" : d.style === "mirage" ? "stucco" : "sandstone";
          d.buildings.push({ x: rx, y: ry, w: rw, h: rh, roof: defaultRoof });
          state.selected = { kind: "building", idx: d.buildings.length - 1 };
        } else if (drag.kind === "room") {
          d.rooms.push({ x: rx, y: ry, w: rw, h: rh, tone: "ground" });
          state.selected = { kind: "room", idx: d.rooms.length - 1 };
        } else if (drag.kind === "stairs") {
          d.stairs.push({ x: rx, y: ry, w: rw, h: rh, dir: rw >= rh ? "h" : "v" });
          state.selected = { kind: "stairs", idx: d.stairs.length - 1 };
        }
        state.tool = "select";
        state.dirty = true;
        invalidateBake();
        renderToolbar();
        renderInspector();
        drawEditor();
        return;
      }
      renderInspector();
    };

    canvas.onmouseup = endDrag;
    canvas.onmouseleave = endDrag;

    // Drag & Drop PNG/JPG/WebP or JSON straight onto the canvas!
    canvas.ondragover = (e) => {
      e.preventDefault();
      canvas.classList.add("studio-drop-hover");
    };
    canvas.ondragleave = () => canvas.classList.remove("studio-drop-hover");
    canvas.ondrop = (e) => {
      e.preventDefault();
      canvas.classList.remove("studio-drop-hover");
      const file = e.dataTransfer?.files?.[0];
      if (!file) return;
      if (file.name.toLowerCase().endsWith(".json")) handleJsonFile(file);
      else handleImageFile(file);
    };
  }

  /* ---------- UI Rendering (Toolbar, Map Selector, Inspector) ---------- */

  function renderToolbar() {
    const el = document.getElementById("studio-toolbar");
    if (!el) return;
    el.innerHTML = `
      <div class="studio-tool-row">
        ${TOOL_MODES.map((t) => `
          <button type="button" class="btn btn-sm ${state.tool === t.key ? "btn-acid" : "btn-ink"}" data-studio-tool="${t.key}">
            ${t.label}
          </button>
        `).join("")}
        ${state.tool === "prop" ? `
          <select id="studio-prop-select" class="studio-select">
            ${PROP_TYPES.map((p) => `<option value="${p.key}" ${state.propType === p.key ? "selected" : ""}>${p.label}</option>`).join("")}
          </select>
        ` : ""}
      </div>
      <div class="studio-tool-row">
        <label class="studio-toggle"><input type="checkbox" id="studio-chk-guides" ${state.showGuides ? "checked" : ""} /> Wall Guides</label>
        <label class="studio-toggle"><input type="checkbox" id="studio-chk-routes" ${state.showRoutes ? "checked" : ""} /> Routes &amp; Nodes</label>
        <button type="button" class="btn btn-sm btn-ink" id="studio-btn-undo">UNDO (${state.undoStack.length})</button>
      </div>
    `;

    el.querySelectorAll("[data-studio-tool]").forEach((btn) => {
      btn.onclick = () => {
        state.tool = btn.dataset.studioTool;
        renderToolbar();
      };
    });
    const propSel = document.getElementById("studio-prop-select");
    if (propSel) propSel.onchange = () => { state.propType = propSel.value; };
    document.getElementById("studio-chk-guides").onchange = (e) => { state.showGuides = e.target.checked; drawEditor(); };
    document.getElementById("studio-chk-routes").onchange = (e) => { state.showRoutes = e.target.checked; drawEditor(); };
    document.getElementById("studio-btn-undo").onclick = () => undo();
  }

  function renderInspector() {
    const el = document.getElementById("studio-inspector");
    if (!el || !state.draft) return;
    const d = state.draft;
    const s = state.selected;
    const item = getSelectedItem();

    const uploadCard = `
      <div class="studio-box">
        <div class="studio-box-head">MAP SETTINGS &amp; UPLOADED IMAGE</div>
        <label class="studio-field">
          <span>MAP NAME</span>
          <input type="text" id="studio-map-name" value="${esc(state.displayName)}" maxlength="28" />
        </label>
        <div class="studio-btn-grid">
          <button type="button" class="btn btn-sm btn-cobalt" id="studio-btn-upload-img">UPLOAD IMAGE (PNG/JPG)</button>
          <button type="button" class="btn btn-sm btn-ink" id="studio-btn-upload-json">UPLOAD JSON</button>
          <button type="button" class="btn btn-sm btn-ghost" id="studio-btn-export-json">EXPORT JSON</button>
        </div>
        ${d.customBgImage ? `
          <div class="studio-img-controls">
            <div class="mono small text-acid">CUSTOM RADAR IMAGE ACTIVE</div>
            <label class="studio-toggle"><input type="checkbox" id="studio-img-only" ${d.useCustomImageOnly !== false ? "checked" : ""} /> Image Only (hide procedural roofs in match)</label>
            <label class="studio-toggle"><input type="checkbox" id="studio-img-markers" ${d.showMarkersOnCustom !== false ? "checked" : ""} /> Show A/B Site Outlines</label>
            <label class="studio-field" style="margin-top:6px">
              <span>IMAGE FIT</span>
              <select id="studio-img-fit" class="studio-select">
                <option value="contain" ${(d.customImageFit || "contain") === "contain" ? "selected" : ""}>Fit Whole Image (Contain)</option>
                <option value="cover" ${d.customImageFit === "cover" ? "selected" : ""}>Fill Entire Frame (Cover)</option>
              </select>
            </label>
            <button type="button" class="btn btn-sm btn-ghost" id="studio-btn-clear-img" style="margin-top:6px;width:100%">REMOVE UPLOADED IMAGE</button>
          </div>
        ` : `<div class="muted small" style="margin-top:6px">Tip: Drag &amp; drop any PNG/JPG radar image or .json map directly onto the canvas!</div>`}
      </div>
    `;

    let selHtml = `
      <div class="studio-box">
        <div class="studio-box-head">SELECTED ELEMENT</div>
        <div class="muted small">Click any building, floor, prop, bombsite, spawn, callout, or waypoint node on the map to move, resize, or edit it.</div>
      </div>
    `;

    if (s && item) {
      const labelTitle = `${s.kind.toUpperCase()} ${s.key != null ? s.key : `#${s.idx + 1}`}`;
      const canDelete = !["site", "spawn", "node", "spawnPad"].includes(s.kind);
      let specificFields = "";

      if (s.kind === "building") {
        specificFields = `
          <label class="studio-field">
            <span>ROOF STYLE</span>
            <select id="insp-roof" class="studio-select">
              ${ROOF_STYLES.map((r) => `<option value="${r}" ${(item.roof || "sandstone") === r ? "selected" : ""}>${r.toUpperCase()}</option>`).join("")}
            </select>
          </label>
          <div class="studio-check-grid">
            <label class="studio-toggle"><input type="checkbox" id="insp-dome" ${item.dome ? "checked" : ""} /> Dome</label>
            <label class="studio-toggle"><input type="checkbox" id="insp-ac" ${item.ac ? "checked" : ""} /> AC Unit</label>
            <label class="studio-toggle"><input type="checkbox" id="insp-rafters" ${item.rafters ? "checked" : ""} /> Rafters</label>
            <label class="studio-toggle"><input type="checkbox" id="insp-chimney" ${item.chimney ? "checked" : ""} /> Chimney</label>
          </div>
        `;
      } else if (s.kind === "room") {
        specificFields = `
          <label class="studio-field">
            <span>SURFACE TONE</span>
            <select id="insp-tone" class="studio-select">
              ${FLOOR_TONES.map((t) => `<option value="${t}" ${(item.tone || "ground") === t ? "selected" : ""}>${t.toUpperCase()}</option>`).join("")}
            </select>
          </label>
        `;
      } else if (s.kind === "prop") {
        specificFields = `
          <label class="studio-field">
            <span>PROP TYPE</span>
            <select id="insp-proptype" class="studio-select">
              ${PROP_TYPES.map((p) => `<option value="${p.key}" ${item.type === p.key ? "selected" : ""}>${p.label}</option>`).join("")}
            </select>
          </label>
          ${item.angle !== undefined || item.type === "car" || item.type === "van" ? `
            <label class="studio-field">
              <span>ROTATION (DEG)</span>
              <input type="number" id="insp-angle" value="${Math.round(((item.angle || 0) * 180) / Math.PI)}" step="15" />
            </label>
          ` : ""}
        `;
      } else if (s.kind === "stairs") {
        specificFields = `
          <label class="studio-field">
            <span>STEP DIRECTION</span>
            <select id="insp-dir" class="studio-select">
              <option value="h" ${item.dir === "h" ? "selected" : ""}>Horizontal Steps</option>
              <option value="v" ${item.dir === "v" ? "selected" : ""}>Vertical Steps</option>
            </select>
          </label>
        `;
      } else if (s.kind === "callout") {
        specificFields = `
          <label class="studio-field">
            <span>CALLOUT TEXT</span>
            <input type="text" id="insp-text" value="${esc(item.text || "")}" maxlength="22" />
          </label>
          <div class="studio-check-grid">
            <label class="studio-toggle"><input type="checkbox" id="insp-rot" ${item.rot ? "checked" : ""} /> Vertical Text</label>
            <label class="studio-toggle"><input type="checkbox" id="insp-big" ${item.big ? "checked" : ""} /> Large Label</label>
          </div>
        `;
      }

      selHtml = `
        <div class="studio-box">
          <div class="studio-box-head">${esc(labelTitle)}</div>
          <div class="studio-coord-grid">
            <label class="studio-field"><span>X</span><input type="number" id="insp-x" value="${Math.round(item.x || 0)}" /></label>
            <label class="studio-field"><span>Y</span><input type="number" id="insp-y" value="${Math.round(item.y || 0)}" /></label>
            ${item.w !== undefined ? `<label class="studio-field"><span>W</span><input type="number" id="insp-w" value="${Math.round(item.w)}" /></label>` : ""}
            ${item.h !== undefined ? `<label class="studio-field"><span>H</span><input type="number" id="insp-h" value="${Math.round(item.h)}" /></label>` : ""}
          </div>
          ${specificFields}
          ${canDelete ? `
            <div class="studio-btn-grid" style="margin-top:10px">
              <button type="button" class="btn btn-sm btn-ink" id="insp-btn-dup">DUPLICATE</button>
              <button type="button" class="btn btn-sm btn-vermilion" id="insp-btn-del">DELETE</button>
            </div>
          ` : ""}
        </div>
      `;
    }

    el.innerHTML = uploadCard + selHtml;

    // Bind Map Settings & Upload buttons
    document.getElementById("studio-map-name").oninput = (e) => {
      state.displayName = e.target.value;
      state.dirty = true;
      drawEditor();
    };
    document.getElementById("studio-btn-upload-img").onclick = () => document.getElementById("studio-file-img").click();
    document.getElementById("studio-btn-upload-json").onclick = () => document.getElementById("studio-file-json").click();
    document.getElementById("studio-btn-export-json").onclick = () => exportMapJson();

    const imgOnly = document.getElementById("studio-img-only");
    if (imgOnly) {
      imgOnly.onchange = (e) => { d.useCustomImageOnly = e.target.checked; state.dirty = true; invalidateBake(); drawEditor(); };
      document.getElementById("studio-img-markers").onchange = (e) => { d.showMarkersOnCustom = e.target.checked; state.dirty = true; invalidateBake(); drawEditor(); };
      document.getElementById("studio-img-fit").onchange = (e) => { d.customImageFit = e.target.value; state.dirty = true; invalidateBake(); drawEditor(); };
      document.getElementById("studio-btn-clear-img").onclick = () => {
        pushUndo();
        delete d.customBgImage;
        state.dirty = true;
        invalidateBake();
        renderInspector();
        drawEditor();
      };
    }

    // Bind Inspector fields
    if (s && item) {
      const bindNum = (id, key, min = 0) => {
        const inp = document.getElementById(id);
        if (!inp) return;
        inp.onchange = () => {
          pushUndo();
          item[key] = Math.max(min, Number(inp.value) || 0);
          if (s.kind === "site" || s.kind === "spawn") {
            item.cx = Math.round(item.x + item.w / 2);
            item.cy = Math.round(item.y + item.h / 2);
          }
          state.dirty = true;
          invalidateBake();
          drawEditor();
        };
      };
      bindNum("insp-x", "x", 0);
      bindNum("insp-y", "y", 0);
      bindNum("insp-w", "w", 10);
      bindNum("insp-h", "h", 10);

      const bindProp = (id, prop, transform = (v) => v, isCheck = false) => {
        const inp = document.getElementById(id);
        if (!inp) return;
        inp.onchange = () => {
          pushUndo();
          item[prop] = transform(isCheck ? inp.checked : inp.value);
          state.dirty = true;
          invalidateBake();
          drawEditor();
        };
      };
      bindProp("insp-roof", "roof");
      bindProp("insp-dome", "dome", Boolean, true);
      bindProp("insp-ac", "ac", Boolean, true);
      bindProp("insp-rafters", "rafters", Boolean, true);
      bindProp("insp-chimney", "chimney", Boolean, true);
      bindProp("insp-tone", "tone");
      bindProp("insp-dir", "dir");
      bindProp("insp-text", "text", (v) => String(v || "").toUpperCase());
      bindProp("insp-rot", "rot", (v) => (v ? Math.PI / 2 : 0), true);
      bindProp("insp-big", "big", Boolean, true);
      bindProp("insp-angle", "angle", (v) => ((Number(v) || 0) * Math.PI) / 180);

      const propSel = document.getElementById("insp-proptype");
      if (propSel) {
        propSel.onchange = () => {
          pushUndo();
          const tpl = PROP_TYPES.find((p) => p.key === propSel.value) || PROP_TYPES[0];
          item.type = tpl.key;
          if (tpl.w) { item.w = tpl.w; item.h = tpl.h; delete item.r; }
          else if (tpl.r) { item.r = tpl.r; delete item.w; delete item.h; }
          state.dirty = true;
          invalidateBake();
          renderInspector();
          drawEditor();
        };
      }

      const dupBtn = document.getElementById("insp-btn-dup");
      if (dupBtn) dupBtn.onclick = () => duplicateSelected();
      const delBtn = document.getElementById("insp-btn-del");
      if (delBtn) delBtn.onclick = () => deleteSelected();
    }
  }

  function renderStudioShell() {
    if (!state.container) return;
    if (!state.draft) loadLayoutIntoDraft(state.activeLayout);
    const pool = TacticalMatch.getMapPool();
    const activeMeta = pool.find((m) => m.layout === state.activeLayout);
    const isBuiltIn = Boolean(TacticalMatch.DEFAULT_MAPS[state.activeLayout]);

    state.container.innerHTML = `
      <div class="studio-wrap">
        <input type="file" id="studio-file-img" accept="image/png,image/jpeg,image/webp" class="hidden" />
        <input type="file" id="studio-file-json" accept="application/json,.json" class="hidden" />

        <div class="studio-header card">
          <div class="studio-header-left">
            <div class="card-title">MAP STUDIO &amp; UPLOADER</div>
            <div class="muted small">Edit Dust II, Mirage, or Inferno directly — or upload your own PNG/JPG radar image &amp; custom JSON maps.</div>
          </div>
          <div class="studio-header-actions">
            <button type="button" class="btn btn-sm btn-acid" id="studio-btn-save">SAVE TO GAME</button>
            <button type="button" class="btn btn-sm btn-cobalt" id="studio-btn-playtest">TEST MATCH &#9658;</button>
            <button type="button" class="btn btn-sm btn-ghost" id="studio-btn-reset">${isBuiltIn ? "RESET DEFAULT" : "DELETE MAP"}</button>
          </div>
        </div>

        <div class="studio-map-tabs">
          ${pool.map((m) => `
            <button type="button" class="studio-map-pill ${m.layout === state.activeLayout ? "active" : ""}" data-studio-map="${esc(m.layout)}">
              <span>${esc(m.name)}</span>
              ${m.hasImage ? `<span class="pill-tag pill-img">IMG</span>` : m.isCustom ? `<span class="pill-tag pill-custom">CUSTOM</span>` : m.isModified ? `<span class="pill-tag pill-mod">EDITED</span>` : ""}
            </button>
          `).join("")}
          <button type="button" class="studio-map-pill studio-map-new" id="studio-btn-new-map">+ NEW CUSTOM MAP</button>
        </div>

        <div class="studio-grid">
          <div class="map-panel">
            <div id="studio-toolbar" class="studio-toolbar"></div>
            <canvas id="studio-canvas" class="map-canvas" width="${TacticalMatch.W}" height="${TacticalMatch.H}"></canvas>
            <div class="map-status-bar">
              <span>DRAG TO MOVE · DRAG CORNER SQUARE TO RESIZE · DROP PNG/JPG OR JSON ONTO CANVAS</span>
              <span class="mono small">${activeMeta?.isModified ? "CUSTOMIZED" : "BUILT-IN"}</span>
            </div>
          </div>
          <div id="studio-inspector" class="studio-inspector"></div>
        </div>
      </div>
    `;

    // Wire Map Tabs
    state.container.querySelectorAll("[data-studio-map]").forEach((btn) => {
      btn.onclick = () => {
        loadLayoutIntoDraft(btn.dataset.studioMap);
        renderStudioShell();
      };
    });

    // New Custom Map
    document.getElementById("studio-btn-new-map").onclick = () => {
      const name = (window.prompt("Name your new custom map (e.g. Nuke, Anubis, Train):", "Custom Arena") || "").trim();
      if (!name) return;
      const key = "custom_" + name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") + "_" + String(Date.now()).slice(-3);
      const tpl = TacticalMatch.createMapTemplate(state.activeLayout);
      const res = TacticalMatch.saveCustomMap(key, name, tpl);
      if (!res.ok) {
        state.callbacks.onToast?.(res.message || "Could not create map.", true);
        return;
      }
      loadLayoutIntoDraft(res.layout);
      renderStudioShell();
      state.callbacks.onToast?.(`Created "${res.name}"! Edit it or drop a radar image onto the canvas.`);
    };

    // Save to Game
    document.getElementById("studio-btn-save").onclick = () => {
      const res = TacticalMatch.saveCustomMap(state.activeLayout, state.displayName, state.draft);
      if (!res.ok) {
        state.callbacks.onToast?.(res.message || "Failed to save map.", true);
        return;
      }
      state.dirty = false;
      renderStudioShell();
      state.callbacks.onToast?.(`Saved "${res.name}"! Live matches will now use your updated map.`);
    };

    // Playtest Live Match on this map!
    document.getElementById("studio-btn-playtest").onclick = () => {
      const res = TacticalMatch.saveCustomMap(state.activeLayout, state.displayName, state.draft);
      if (!res.ok) {
        state.callbacks.onToast?.(res.message || "Failed to save map before playtest.", true);
        return;
      }
      state.dirty = false;
      state.callbacks.onPlaytestMap?.(res.layout);
    };

    // Reset Default or Delete Custom
    document.getElementById("studio-btn-reset").onclick = () => {
      if (isBuiltIn) {
        if (!window.confirm(`Reset "${state.displayName}" back to its built-in default layout?`)) return;
        TacticalMatch.resetCustomMap(state.activeLayout);
        loadLayoutIntoDraft(state.activeLayout);
        renderStudioShell();
        state.callbacks.onToast?.("Restored built-in default map.");
      } else {
        if (!window.confirm(`Delete custom map "${state.displayName}"?`)) return;
        TacticalMatch.deleteCustomMap(state.activeLayout);
        loadLayoutIntoDraft("dust2");
        renderStudioShell();
        state.callbacks.onToast?.("Deleted custom map.");
      }
    };

    // Hidden File Inputs
    document.getElementById("studio-file-img").onchange = (e) => {
      const f = e.target.files?.[0];
      if (f) handleImageFile(f);
      e.target.value = "";
    };
    document.getElementById("studio-file-json").onchange = (e) => {
      const f = e.target.files?.[0];
      if (f) handleJsonFile(f);
      e.target.value = "";
    };

    renderToolbar();
    renderInspector();
    wireCanvasEvents();
    drawEditor();
  }

  // Delete / Backspace shortcut while Map Studio is active
  if (typeof document !== "undefined") {
    document.addEventListener("keydown", (e) => {
      const panel = document.getElementById("tab-studio");
      if (!panel || !panel.classList.contains("active")) return;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
      if ((e.key === "Delete" || e.key === "Backspace") && state.selected) {
        e.preventDefault();
        deleteSelected();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        undo();
      }
    });
  }

  global.MapStudio = {
    mount(containerEl, callbacks = {}) {
      state.container = containerEl;
      state.callbacks = callbacks;
      if (!state.draft) loadLayoutIntoDraft(state.activeLayout);
      renderStudioShell();
    },
    refresh() {
      if (state.container) renderStudioShell();
    },
  };
})(window);
