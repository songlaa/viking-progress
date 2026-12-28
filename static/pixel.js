// Pixel art for the songlaa viking progress app. Everything is drawn at a low resolution on a
// canvas and scaled up with "image-rendering: pixelated". Shapes are procedural (sizes grow with
// the progress), details are small character sprites.
"use strict";

const PAL = {
  o: "#1a1c2c", w: "#f4f4f4", i: "#f4e4c1", cream: "#f0e2c0",
  g: "#94b0c2", G: "#566c86",
  D: "#38b764", d: "#257179", L: "#a7f070",
  y: "#ffcd75", Y: "#e8a33d", gold: "#ffd34d",
  r: "#b13e53", R: "#ef7d57", B: "#3b5dc9",
  S: "#f2c49b", k: "#1a1c2c",
  b: "#5e3a1f", m: "#8b5a2b", l: "#c58a4a",
  sky1: "#5fb3ec", sky2: "#8fd3ff", sky3: "#b9e7ff",
  sea1: "#29366f", sea2: "#3b5dc9", sea3: "#41a6f6", foam: "#73eff7",
  mtn1: "#566c86", mtn2: "#333c57",
  sand: "#f4d28a", sandD: "#d9a95f", grass: "#38b764", grassD: "#257179",
  thatch: "#d9a95f", thatchD: "#a6743a", stone: "#94b0c2", stoneD: "#566c86",
};

const SPRITES = {
  // dragon head of the prow, facing right; the neck starts at the bottom left
  dragon: [
    ".y...oooo....",
    "..y.oDDDDoo..",
    "...oDDwkDDDo.",
    "...oDDDDDDDDo",
    "...oDDDDDoooo",
    "...oDDDDo.rr.",
    "..oDDDDo.....",
    "..oDDdo......",
    ".oDDdDo......",
    ".oDdDo.......",
    "oDDdDo.......",
    "oDdDo........",
  ],
  // curled stern post, curling up and to the left (flip for the prow)
  curl: [
    "..ooo..",
    ".oDDDo.",
    "oDo.oDo",
    "oDo..o.",
    "oDo....",
    ".oDo...",
    ".oDDo..",
    "..oDDo.",
    "...oDDo",
    "...oDDo",
  ],
  curlSmall: [
    ".oo..",
    "oDDo.",
    "oDo.o",
    "oDo..",
    ".oDo.",
    "..oDo",
    "..oDo",
  ],
  viking: [
    "i.....i",
    ".i...i.",
    ".oGGGo.",
    "oGgggGo",
    "oSSSSSo",
    "oSkSkSo",
    "oySSSyo",
    ".oyyyo.",
  ],
  shield: [
    ".ooo.",
    "oACAo",
    "oCyCo",
    "oACAo",
    ".ooo.",
  ],
  pine: [
    "...o...",
    "..odo..",
    "..odo..",
    ".oddDo.",
    ".odDdo.",
    "oddDDdo",
    "odDdDdo",
    "ooooooo",
    "...b...",
    "...b...",
  ],
  raven: ["k.k", ".k."],
  barrel: [".ooo.", "obmbo", "ollll", "obmbo", ".ooo."],
  gull: ["w.w", ".w."],
};

function px(c, x, y, col) {
  c.fillStyle = col;
  c.fillRect(Math.round(x), Math.round(y), 1, 1);
}

function rect(c, x, y, w, h, col) {
  c.fillStyle = col;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

// sprite draws a character grid; colors come from `map` first, then from PAL.
function sprite(c, rows, x, y, opts = {}) {
  const map = opts.map || {};
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const ch = row[opts.flip ? row.length - 1 - i : i];
      if (ch === ".") continue;
      px(c, x + i, y + j, map[ch] || PAL[ch] || ch);
    }
  });
}

// blob draws a set of cells ("x,y" -> color) with a 1px dark outline on its border.
function blob(c, cells) {
  for (const [key, col] of cells) {
    const [x, y] = key.split(",").map(Number);
    const edge = !cells.has(`${x + 1},${y}`) || !cells.has(`${x - 1},${y}`) ||
      !cells.has(`${x},${y + 1}`) || !cells.has(`${x},${y - 1}`);
    px(c, x, y, edge ? PAL.o : col);
  }
}

function line(c, x0, y0, x1, y1, col) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    px(c, x0, y0, col);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

// ---------------------------------------------------------------------------------------------
// boat (container training)

const CONTAINER_PARTS = ["hull", "oars", "mast", "sail", "dragon", "shields", "longship", "crew",
  "stripes", "raven", "lookout", "fleet", "gold"];

function boatLength(parts, mini) {
  const n = CONTAINER_PARTS.filter((p) => parts.has(p)).length;
  if (mini) return 12 + n + (parts.has("longship") ? 4 : 0);
  return 18 + n * 2 + (parts.has("longship") ? 10 : 0);
}

// drawBoat draws the boat centered at cx with the deck (gunwale) at deckY.
function drawBoat(c, cx, deckY, parts, t, opts = {}) {
  const mini = !!opts.mini;
  if (!parts.has("hull")) {
    drawRaft(c, cx, deckY);
    return;
  }
  const L = boatLength(parts, mini);
  const H = L > 40 ? 6 : L > 28 ? 5 : 4;
  const x0 = Math.round(cx - L / 2);
  const mx = x0 + Math.floor(L / 2);
  const mastH = mini ? 12 : parts.has("longship") ? 28 : 20;
  const mastTop = deckY - mastH;

  if (parts.has("fleet") && !mini && !opts.noFleet) {
    drawBoat(c, x0 - 24, deckY - 9, new Set(["hull", "mast", "sail", "dragon"]), t + 1.3, { mini: true, noFleet: true });
  }

  // mast and sail behind the hull
  if (parts.has("mast")) {
    rect(c, mx, mastTop, 1, mastH, PAL.b);
    rect(c, mx + 1, mastTop, 1, mastH, PAL.m);
    if (parts.has("sail")) drawSail(c, mx, mastTop + 3, L, mastH, parts, t, mini);
    if (parts.has("lookout") && !mini) {
      sprite(c, SPRITES.viking.slice(0, 5), mx - 2, mastTop - 3);
      const basket = new Map();
      for (let x = mx - 2; x <= mx + 3; x++) for (let y = mastTop + 1; y <= mastTop + 3; y++) basket.set(`${x},${y}`, (x % 2) ? PAL.m : PAL.l);
      blob(c, basket);
    }
    if (parts.has("raven")) drawFlag(c, mx + 2, mastTop - (parts.has("lookout") && !mini ? 6 : 1), t);
  }

  // crew peeking over the gunwale
  if (parts.has("crew") && !mini) {
    const n = Math.min(parts.has("longship") ? 4 : 2, Math.floor((L - 10) / 7));
    for (let k = 0; k < n; k++) {
      const vx = x0 + 6 + k * Math.floor((L - 12) / Math.max(n, 1));
      const bob = Math.round(Math.sin(t * 3 + k) * 0.6);
      sprite(c, SPRITES.viking, vx, deckY - 7 + bob);
    }
  }

  drawHull(c, x0, deckY, L, H, parts);

  // stern and prow
  const endTop = deckY - 3;
  const curl = L < 26 ? SPRITES.curlSmall : SPRITES.curl;
  const ch = curl.length - 1, cw = curl[0].length;
  if (parts.has("dragon")) {
    sprite(c, curl, x0 - cw + 3, endTop - ch + 1);
    sprite(c, SPRITES.dragon, x0 + L - 3, endTop - 11);
  } else {
    const wood = { map: { D: PAL.l, d: PAL.m } };
    sprite(c, curl, x0 - cw + 3, endTop - ch + 1, wood);
    sprite(c, curl, x0 + L - 3, endTop - ch + 1, { ...wood, flip: true });
  }

  if (parts.has("shields")) {
    const colors = parts.has("gold")
      ? [[PAL.gold, PAL.Y]]
      : [[PAL.r, PAL.y], [PAL.B, PAL.w], [PAL.D, PAL.y], [PAL.y, PAL.r]];
    let k = 0;
    for (let sx = x0 + 4; sx <= x0 + L - 9; sx += mini ? 5 : 6) {
      const [a, b] = colors[k++ % colors.length];
      sprite(c, SPRITES.shield, sx, deckY - 2, { map: { A: a, C: b } });
    }
  }

  if (parts.has("oars")) {
    const n = Math.max(2, Math.floor((L - 8) / 7));
    for (let k = 0; k < n; k++) {
      const ox = x0 + 5 + k * Math.floor((L - 10) / n);
      const swing = Math.round(Math.sin(t * 2.2) * 2);
      const ex = ox - 3 + swing, ey = deckY + H + 5;
      line(c, ox, deckY + 2, ex, ey, PAL.b);
      px(c, ex - 1, ey, PAL.l);
      px(c, ex, ey + 1, PAL.l);
    }
  }
}

function drawHull(c, x0, deckY, L, H, parts) {
  const cells = new Map();
  for (let i = 0; i < L; i++) {
    const a = Math.abs((2 * i) / (L - 1) - 1);
    const rise = a > 0.78 ? Math.round(((a - 0.78) / 0.22) ** 2 * 3) : 0;
    const top = deckY - rise;
    const bottom = deckY + Math.max(1, Math.round(H * (1 - a ** 3)));
    for (let y = top; y <= bottom; y++) cells.set(`${x0 + i},${y}`, (y - deckY) % 2 ? PAL.m : PAL.l);
  }
  // painted band of the longship
  if (parts.has("longship")) {
    for (let i = 2; i < L - 2; i++) {
      const key = `${x0 + i},${deckY + 2}`;
      if (cells.has(key)) cells.set(key, i % 4 < 2 ? (parts.has("gold") ? PAL.gold : PAL.y) : PAL.r);
    }
  }
  blob(c, cells);
}

function drawSail(c, mx, top, L, mastH, parts, t, mini) {
  const w = Math.max(8, Math.min(mini ? 10 : 28, Math.round(L * 0.55)));
  const h = Math.max(5, mastH - (mini ? 5 : 9));
  const left = mx - Math.floor(w / 2);
  rect(c, left - 1, top - 1, w + 3, 1, PAL.b); // yard
  const amp = 2 + (Math.sin(t * 1.7) > 0 ? 1 : 0);
  const cells = new Map();
  for (let j = 0; j < h; j++) {
    const bulge = Math.round(amp * Math.sin((Math.PI * j) / (h - 1)));
    for (let x = left + Math.floor(bulge / 2); x <= left + w + bulge; x++) {
      let col = PAL.cream;
      if (parts.has("stripes")) col = Math.floor((x - left) / 3) % 2 ? PAL.w : PAL.r;
      cells.set(`${x},${top + j}`, col);
    }
  }
  blob(c, cells);
}

function drawFlag(c, x, y, t) {
  rect(c, x - 2, y, 1, 4, PAL.b);
  const cells = new Map();
  for (let i = 0; i < 8; i++) {
    const wave = Math.round(Math.sin(t * 4 + i * 0.9) * 0.8);
    const h = 5 - Math.floor(i / 2);
    for (let j = 0; j < h; j++) cells.set(`${x - 1 + i},${y + j + wave + Math.floor(i / 3)}`, PAL.r);
  }
  blob(c, cells);
  sprite(c, SPRITES.raven, x + 1, y + 1);
}

// before the first lab: a small raft of three logs, tied with rope
function drawRaft(c, cx, deckY) {
  const cells = new Map();
  for (let x = cx - 8; x <= cx + 8; x++) for (let y = deckY; y <= deckY + 4; y++) cells.set(`${x},${y}`, (y - deckY) % 2 ? PAL.m : PAL.l);
  blob(c, cells);
  for (const x of [cx - 4, cx + 4]) for (let y = deckY; y <= deckY + 4; y++) px(c, x, y, PAL.y);
}

// ---------------------------------------------------------------------------------------------
// house (Kubernetes training)

const KUBE_PARTS = ["hut", "door", "extension", "chimney", "barn", "palisade", "tower", "well", "banner"];

function drawHouse(c, cx, groundY, parts, t) {
  if (!parts.has("hut")) {
    drawTent(c, cx, groundY, t);
    return;
  }
  const W = 18 + (parts.has("extension") ? 14 : 0);
  const wallH = 7 + (parts.has("extension") ? 2 : 0);
  const roofH = 8 + (parts.has("extension") ? 2 : 0);
  const left = Math.round(cx - W / 2);
  const wallTop = groundY - wallH;

  if (parts.has("barn")) drawBarn(c, left - 13, groundY);
  if (parts.has("tower")) drawTower(c, left + W + 10, groundY, t);

  // walls
  const walls = new Map();
  for (let x = left; x < left + W; x++) for (let y = wallTop; y <= groundY; y++) walls.set(`${x},${y}`, x % 2 ? PAL.m : PAL.l);
  blob(c, walls);
  if (parts.has("extension")) {
    for (let x = left + 4; x < left + W - 4; x += 8) {
      if (Math.abs(x + 1 - cx) < 4) continue;
      rect(c, x, wallTop + 3, 2, 2, PAL.y); // warm windows
    }
  }
  if (parts.has("door")) {
    rect(c, cx - 2, groundY - 5, 4, 5, PAL.o);
    rect(c, cx - 1, groundY - 4, 2, 4, PAL.b);
    px(c, cx, groundY - 2, PAL.y);
  }

  // thatched roof (long side faces us)
  const roof = new Map();
  for (let j = 0; j < roofH; j++) {
    const inset = roofH - 1 - j;
    for (let x = left - 3 + inset; x <= left + W + 2 - inset; x++) {
      roof.set(`${x},${wallTop - roofH + j + 1}`, (x + j) % 4 === 0 ? PAL.thatchD : PAL.thatch);
    }
  }
  blob(c, roof);
  const ridgeY = wallTop - roofH + 1;
  if (parts.has("extension")) {
    // crossed gable boards at both ends of the ridge
    const l = left - 3 + roofH - 1, r = left + W + 2 - (roofH - 1);
    line(c, l, ridgeY, l - 2, ridgeY - 3, PAL.b);
    line(c, l + 1, ridgeY, l + 3, ridgeY - 3, PAL.b);
    line(c, r, ridgeY, r + 2, ridgeY - 3, PAL.b);
    line(c, r - 1, ridgeY, r - 3, ridgeY - 3, PAL.b);
  }
  if (parts.has("chimney")) {
    rect(c, cx + 3, ridgeY - 1, 2, 2, PAL.o);
    for (let k = 0; k < 4; k++) {
      const p = (t * 3 + k * 3.5) % 14;
      const sx = cx + 4 + Math.round(Math.sin(t + k) * 1.5) + Math.round(p / 5);
      const sy = ridgeY - 3 - p;
      rect(c, sx, sy, 2, 2, p > 9 ? PAL.g : PAL.w);
    }
  }
  if (parts.has("banner")) drawFlag(c, left + 2, ridgeY - 4, t + 0.5);
  if (parts.has("palisade")) drawPalisade(c, left - 6, left + W + 6, groundY + 4, parts.has("door") ? cx : null);
  if (parts.has("well")) drawWell(c, left - 10, groundY + 7);
}

function drawTent(c, cx, groundY, t) {
  const cells = new Map();
  for (let j = 0; j < 9; j++) for (let x = cx - j; x <= cx + j; x++) cells.set(`${x},${groundY - 8 + j}`, j % 3 ? PAL.cream : PAL.i);
  blob(c, cells);
  line(c, cx, groundY - 4, cx, groundY, PAL.o);
  // campfire
  const fx = cx + 14;
  line(c, fx - 2, groundY, fx + 2, groundY - 1, PAL.b);
  line(c, fx - 2, groundY - 1, fx + 2, groundY, PAL.b);
  const flicker = Math.floor(t * 8) % 3;
  px(c, fx, groundY - 2, PAL.R);
  px(c, fx - 1 + (flicker % 2), groundY - 3, PAL.y);
  px(c, fx, groundY - 4 + (flicker === 2 ? 1 : 0), PAL.r);
}

function drawBarn(c, left, groundY) {
  const walls = new Map();
  for (let x = left; x < left + 10; x++) for (let y = groundY - 6; y <= groundY; y++) walls.set(`${x},${y}`, y % 2 ? PAL.b : PAL.m);
  blob(c, walls);
  const roof = new Map();
  for (let j = 0; j < 5; j++) for (let x = left - 1 + (4 - j); x <= left + 10 - (4 - j); x++) roof.set(`${x},${groundY - 11 + j}`, PAL.thatchD);
  blob(c, roof);
  sprite(c, SPRITES.barrel, left - 4, groundY - 4);
  sprite(c, SPRITES.barrel, left + 10, groundY - 4);
}

function drawTower(c, x, groundY, t) {
  rect(c, x, groundY - 16, 1, 16, PAL.b);
  rect(c, x + 6, groundY - 16, 1, 16, PAL.b);
  line(c, x, groundY - 2, x + 6, groundY - 10, PAL.m);
  line(c, x + 6, groundY - 2, x, groundY - 10, PAL.m);
  const deck = new Map();
  for (let i = -1; i <= 7; i++) for (let j = 0; j < 2; j++) deck.set(`${x + i},${groundY - 17 + j}`, PAL.l);
  blob(c, deck);
  const roof = new Map();
  for (let j = 0; j < 4; j++) for (let i = 3 - j; i <= 3 + j; i++) roof.set(`${x + i},${groundY - 24 + j}`, PAL.r);
  blob(c, roof);
  rect(c, x, groundY - 21, 1, 4, PAL.b);
  rect(c, x + 6, groundY - 21, 1, 4, PAL.b);
  sprite(c, SPRITES.shield, x + 1, groundY - 15, { map: { A: PAL.r, C: PAL.y } });
}

function drawPalisade(c, x0, x1, y, gapX) {
  for (let x = x0; x <= x1; x += 3) {
    if (gapX !== null && Math.abs(x - gapX) < 4) continue;
    rect(c, x, y - 5, 2, 6, PAL.m);
    px(c, x, y - 6, PAL.o);
    px(c, x + 1, y - 6, PAL.o);
    px(c, x, y - 5, PAL.l);
  }
}

function drawWell(c, x, y) {
  const stones = new Map();
  for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) stones.set(`${x + i},${y + j}`, (i + j) % 2 ? PAL.stone : PAL.stoneD);
  blob(c, stones);
  rect(c, x, y - 6, 1, 6, PAL.b);
  rect(c, x + 6, y - 6, 1, 6, PAL.b);
  line(c, x - 1, y - 6, x + 3, y - 9, PAL.r);
  line(c, x + 7, y - 6, x + 3, y - 9, PAL.r);
  rect(c, x + 3, y - 4, 1, 2, PAL.g);
}

// ---------------------------------------------------------------------------------------------
// scenes

function sky(c, W, horizon, t) {
  rect(c, 0, 0, W, horizon * 0.45, PAL.sky1);
  rect(c, 0, horizon * 0.45, W, horizon * 0.35, PAL.sky2);
  rect(c, 0, horizon * 0.8, W, horizon * 0.2 + 1, PAL.sky3);
  // sun
  const sx = Math.round(W * 0.82), sy = Math.round(horizon * 0.25);
  for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (x * x + y * y <= 17) px(c, sx + x, sy + y, x * x + y * y > 10 ? PAL.Y : PAL.y);
  // clouds
  for (let k = 0; k < 3; k++) {
    const cx = ((t * (1.5 + k * 0.4) + k * 61) % (W + 30)) - 15;
    const cy = 5 + k * 6;
    rect(c, cx, cy, 10, 2, PAL.w);
    rect(c, cx + 2, cy - 1, 5, 1, PAL.w);
    rect(c, cx - 1, cy + 1, 12, 1, PAL.w);
  }
  // gulls
  for (let k = 0; k < 2; k++) {
    const gx = ((t * 6 + k * 50) % (W + 10)) - 5;
    const gy = horizon * 0.35 + k * 5 + Math.round(Math.sin(t * 3 + k) * 1);
    sprite(c, SPRITES.gull, gx, gy, { map: { w: PAL.w } });
  }
}

function mountains(c, W, horizon) {
  for (let x = 0; x < W; x++) {
    const h1 = Math.round(9 + 6 * Math.sin(x * 0.09) + 3 * Math.sin(x * 0.23 + 1));
    const h2 = Math.round(5 + 4 * Math.sin(x * 0.13 + 2) + 2 * Math.sin(x * 0.31));
    for (let y = horizon - h1; y < horizon; y++) px(c, x, y, y < horizon - h1 + 2 && h1 > 13 ? PAL.w : PAL.mtn1);
    for (let y = horizon - h2; y < horizon; y++) px(c, x, y, PAL.mtn2);
  }
}

function sea(c, W, top, bottom, t) {
  rect(c, 0, top, W, bottom - top, PAL.sea2);
  rect(c, 0, top, W, 2, PAL.sea3);
  for (let k = 0; k < Math.floor(W / 6); k++) {
    const x = Math.round((k * 23 + t * (3 + (k % 3))) % (W + 6)) - 3;
    const y = top + 3 + ((k * 7) % Math.max(1, bottom - top - 4));
    rect(c, x, y, 3, 1, k % 2 ? PAL.sea3 : PAL.foam);
  }
}

// front water over the lower part of the hull
function frontWater(c, W, y, H, t) {
  rect(c, 0, y, W, H - y, PAL.sea1);
  for (let x = 0; x < W; x++) {
    const crest = Math.sin(x * 0.5 + t * 3) > 0.6;
    px(c, x, y, crest ? PAL.foam : PAL.sea2);
  }
}

function pier(c, x0, x1, y) {
  for (let x = x0; x <= x1; x++) {
    px(c, x, y, PAL.o);
    px(c, x, y + 1, x % 4 ? PAL.l : PAL.b);
    px(c, x, y + 2, PAL.m);
  }
  for (let x = x0 + 2; x <= x1; x += 8) rect(c, x, y + 3, 2, 10, PAL.b);
}

// drawHarbor: the boat of one trainee in the fjord harbor
function drawHarbor(c, W, H, parts, t) {
  const horizon = Math.round(H * 0.5);
  sky(c, W, horizon, t);
  mountains(c, W, horizon);
  sea(c, W, horizon, H, t);
  const deckY = Math.round(H * 0.72) + Math.round(Math.sin(t * 1.5) * 0.7);
  pier(c, 0, Math.round(W * 0.12), Math.round(H * 0.7));
  const cx = Math.round(W * (parts.has("fleet") ? 0.6 : 0.55));
  drawBoat(c, cx, deckY, parts, t, { mini: W < 110 });
  frontWater(c, W, Math.round(H * 0.72) + (parts.has("longship") ? 6 : 5), H, t);
}

function island(c, cx, cy, rx, ry) {
  const sand = new Map(), grass = new Map();
  for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
    const d = (x * x) / (rx * rx) + (y * y) / (ry * ry);
    if (d <= 1) sand.set(`${cx + x},${cy + y}`, PAL.sand);
    if (d <= 0.72 && y < ry * 0.5) grass.set(`${cx + x},${cy + y}`, (x * 7 + y * 3) % 11 === 0 ? PAL.L : PAL.grass);
  }
  blob(c, sand);
  for (const [k, col] of grass) {
    const [x, y] = k.split(",").map(Number);
    px(c, x, y, col);
  }
}

// drawVillage: the house of one trainee on the island, with the boat at the jetty
function drawVillage(c, W, H, parts, boatParts, t) {
  const horizon = Math.round(H * 0.32);
  sky(c, W, horizon, t);
  mountains(c, W, horizon);
  sea(c, W, horizon, H, t);
  const cx = Math.round(W * 0.6), cy = Math.round(H * 0.66);
  const rx = Math.round(W * 0.34), ry = Math.round(H * 0.3);
  island(c, cx, cy, rx, ry);
  for (const [dx, dy] of [[-0.8, -0.15], [-0.62, -0.42], [0.78, -0.2], [0.6, -0.48]]) {
    sprite(c, SPRITES.pine, cx + Math.round(dx * rx) - 3, cy + Math.round(dy * ry) - 6);
  }
  const groundY = cy + Math.round(ry * 0.05);
  if (parts.has("door")) {
    for (let y = groundY + 1; y < cy + ry - 1; y += 2) px(c, cx + ((y >> 1) % 2), y, PAL.sandD);
  }
  drawHouse(c, cx, groundY, parts, t);
  if (boatParts.has("hull")) {
    const jx = cx - rx - 2;
    pier(c, jx - 6, jx + 6, cy + 1);
    drawBoat(c, jx - 16, cy + 3 + Math.round(Math.sin(t * 1.5) * 0.6), boatParts, t, { mini: true, noFleet: true });
  }
}

window.Pixel = { PAL, drawHarbor, drawVillage, CONTAINER_PARTS, KUBE_PARTS };
