// Chibi style art for the songlaa viking progress app. Scenes are drawn with canvas paths in
// scene units (e.g. 160x90) and scaled to the display resolution, so they stay sharp.
"use strict";

const C = {
  ol: "#2b2340",
  skin: "#ffd7b5", blush: "rgba(255,120,140,0.45)",
  helmet: "#c3cfe0", helmetD: "#93a3bd", horn: "#fff4dc",
  beard: "#f4a64e", beardD: "#e0862f",
  wood: "#c98a4b", woodL: "#e2ab6c", woodD: "#8b5a2b",
  sail: "#fff6e5", red: "#e75a68", yellow: "#ffd166", blue: "#5aa9e6", green: "#62cc8f", greenD: "#3fa872",
  gold: "#ffcf40", goldD: "#e0a91c",
  sky1: "#86c8f5", sky2: "#d8f1ff", sea1: "#3a7bd0", sea2: "#58a6e8", sea3: "#a8dcff",
  mtn: "#9db1cf", mtnD: "#7a90b5", snow: "#ffffff",
  sand: "#ffe2a1", sandD: "#efc275", grass: "#86d97f", grassD: "#5fbf61",
  thatch: "#f4c86f", thatchD: "#d79a3d", stone: "#cdd4df", stoneD: "#9ea8b8",
  pine: "#4fbf83", pineD: "#2f9a66",
};
const OL = 0.5;

// shape fills a path and draws the cartoon outline
function shape(c, path, fill, opts = {}) {
  c.beginPath();
  path(c);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (opts.stroke !== false) {
    c.lineWidth = opts.lw || OL;
    c.strokeStyle = opts.color || C.ol;
    c.lineJoin = "round";
    c.lineCap = "round";
    c.stroke();
  }
}

// thick draws an outlined thick line (necks, posts, oars)
function thick(c, path, color, width) {
  for (const [w, col] of [[width + OL * 2, C.ol], [width, color]]) {
    c.beginPath();
    path(c);
    c.lineWidth = w;
    c.strokeStyle = col;
    c.lineCap = "round";
    c.lineJoin = "round";
    c.stroke();
  }
}

// shade darkens (f < 1) or lightens (f > 1) a #rrggbb color
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${ch(n >> 16)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
}

// sign: small wooden board on a post with a name
function sign(c, x, groundY, text) {
  c.font = "bold 2.4px sans-serif";
  const w = c.measureText(text).width + 2.4;
  thick(c, (p) => { p.moveTo(x, groundY); p.lineTo(x, groundY - 4); }, C.woodD, 0.6);
  shape(c, rrect(x - w / 2, groundY - 7.4, w, 3.6, 0.8), C.woodL);
  c.fillStyle = C.ol;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(text, x, groundY - 5.5);
}

const circle = (x, y, r) => (c) => c.arc(x, y, r, 0, Math.PI * 2);
const ellipse = (x, y, rx, ry, rot = 0) => (c) => c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
const rrect = (x, y, w, h, r) => (c) => c.roundRect(x, y, w, h, r);

function dot(c, x, y, r, col) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = col;
  c.fill();
}

function eyes(c, x, y, gap, r) {
  for (const s of [-1, 1]) {
    dot(c, x + s * gap, y, r, C.ol);
    dot(c, x + s * gap + r * 0.35, y - r * 0.4, r * 0.38, "#fff");
  }
}

// ---------------------------------------------------------------------------------------------
// characters

// The crew: every character has an own face, hair, headgear, clothes and item. The ConfigMap key
// "vikings" switches all of them to the male or female variant, "mixed" (default) uses the field
// mixed of each character.
const CREW = [
  { // 0 captain
    name: { m: "Ragnar", f: "Freydis" }, role: { m: "Captain", f: "Captain" },
    skin: "#ffd7b5", hairC: "#e8743b", head: "horned", gold: true, eyes: "round", brows: "bold", mouth: "grin",
    tunic: "#5aa9e6", trim: C.gold, cape: "#e75a68", fur: "#efe2c8", pendant: true, item: "axe",
    m: { beard: "long" }, f: { hair: "braids", earrings: true }, mixed: "m",
  },
  { // 1 young navigator
    name: { m: "Leif", f: "Sigrid" }, role: { m: "Navigator", f: "Navigator" },
    skin: "#f6c9a0", hairC: "#ffd166", head: "band", band: "#5aa9e6", eyes: "happy", brows: "soft", mouth: "smile",
    freckles: true, tunic: "#62cc8f", trim: "#fff6e5",
    m: { beard: "none" }, f: { hair: "ponytail" }, mixed: "f",
  },
  { // 2 warrior
    name: { m: "Bjorn", f: "Lagertha" }, role: { m: "Warrior", f: "Shieldmaiden" },
    skin: "#a8673f", hairC: "#3a2f4a", head: "winged", eyes: "round", brows: "angry", mouth: "smirk", scar: true,
    tunic: "#b8434f", trim: "#4a4458", fur: "#6b5b4b", pendant: true, item: "spear", shield: true,
    m: { beard: "full" }, f: { hair: "long", paint: true, earrings: true }, mixed: "m",
  },
  { // 3 elder
    name: { m: "Ulf", f: "Gudrun" }, role: { m: "Elder", f: "Elder" },
    skin: "#f2c4a0", hairC: "#ececf2", head: "hood", hood: "#7f9a6a", eyes: "sleepy", brows: "bushy", mouth: "smile",
    tunic: "#a77bd9", trim: C.gold, item: "staff",
    m: { beard: "long" }, f: { hair: "long", earrings: true }, mixed: "f",
  },
  { // 4 scout
    name: { m: "Erik", f: "Ingrid" }, role: { m: "Scout", f: "Scout" },
    skin: "#d9a172", hairC: "#7a4a24", head: "nasal", eyes: "patch", brows: "bold", mouth: "o",
    tunic: "#c98a4b", trim: "#62cc8f", item: "spyglass",
    m: { beard: "stache" }, f: { hair: "pigtails" }, mixed: "m",
  },
  { // 5 farmer
    name: { m: "Olaf", f: "Helga" }, role: { m: "Farmer", f: "Farmer" },
    skin: "#8d5a3b", hairC: "#c0532e", head: "fur", eyes: "wink", brows: "soft", mouth: "laugh",
    tunic: "#3cc4c4", trim: "#ffd166", item: "mug",
    m: { beard: "short" }, f: { hair: "braids", flower: true }, mixed: "f",
  },
];

// crew returns character i in the variant chosen with custom.vikings
function crew(i, custom = {}) {
  const ch = CREW[i % CREW.length];
  const g = custom.vikings === "male" ? "m" : custom.vikings === "female" ? "f" : ch.mixed;
  return { ...ch, ...ch[g], female: g === "f", id: i, name: ch.name[g], role: ch.role[g] };
}

// characters on the boat: the captain sails alone until the crew lab, the longship has room for more
function boatCrew(parts) {
  return !parts.has("crew") ? [0] : parts.has("longship") ? [0, 2, 3, 1] : [0, 1];
}

// sceneCrew lists the characters visible in a scene (for the crew cards)
function sceneCrew(view, parts) {
  if (view === "village") return [[5, true], [3, parts.has("extension")], [2, parts.has("tower")], [1, parts.has("well")]].filter((v) => v[1]).map((v) => v[0]);
  if (!parts.has("hull")) return [1];
  const ids = boatCrew(parts);
  return parts.has("mast") && parts.has("lookout") ? [...ids, 4] : ids;
}

// portrait draws a character large on a card of w x h scene units
function portrait(c, w, h, id, t, custom) {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#e8f6ff");
  g.addColorStop(1, "#c9ead0");
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  shape(c, ellipse(w * 0.45, h - 2.6, w * 0.3, 1.5), "rgba(43,35,64,0.15)", { stroke: false });
  standingViking(c, w * 0.45, h - 2.6, h / 16, t, { ch: crew(id, custom) });
}

const line = (c, path, color, w) => {
  c.beginPath();
  path(c);
  c.lineWidth = w;
  c.strokeStyle = color;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.stroke();
};

// standing viking with the feet on groundY
function standingViking(c, x, groundY, s, t, opts = {}) {
  viking(c, x, groundY - 7.2 * s, s, t, { ...opts, body: true });
}

// viking: chibi character, (x, y) is the head center; opts: ch (from crew), body, wave, item
function viking(c, x, y, s, t, opts = {}) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  drawViking(c, 0, 0, 1, t, opts);
  c.restore();
}

function drawViking(c, x, y, s, t, opts) {
  const ch = opts.ch || crew(0);
  const r = 2.6 * s;
  const item = opts.wave ? null : "item" in opts ? opts.item : ch.item;
  backHair(c, x, y, r, ch, t);
  if (opts.body) body(c, x, y, r, s, ch, t, item, !!opts.wave);
  if (ch.head === "hood") shape(c, ellipse(x, y - 0.05 * r, 1.3 * r, 1.32 * r), ch.hood);
  shape(c, circle(x, y, r), ch.skin);
  face(c, x, y, r, ch, t);
  beard(c, x, y, r, ch);
  mouth(c, x, y, r, ch);
  sideHair(c, x, y, r, ch);
  headgear(c, x, y, r, ch, t);
  frontHair(c, x, y, r, ch);
  if (item === "spyglass") spyglass(c, x, y, r, ch);
  if (opts.body && (item === "spear" || item === "staff")) drawPole(c, x, y, r, s, ch, item);
}

function backHair(c, x, y, r, ch, t) {
  if (!ch.female) return;
  if (ch.hair === "long") {
    shape(c, (p) => {
      p.moveTo(x - 1.05 * r, y - 0.2 * r);
      p.lineTo(x - 1.25 * r, y + 1.5 * r);
      p.quadraticCurveTo(x, y + 2.0 * r, x + 1.25 * r, y + 1.5 * r);
      p.lineTo(x + 1.05 * r, y - 0.2 * r);
      p.closePath();
    }, ch.hairC);
  }
  if (ch.hair === "ponytail") {
    const sw = Math.sin(t * 2.5 + ch.id) * 0.25 * r;
    shape(c, (p) => {
      p.moveTo(x - 0.75 * r, y - 0.75 * r);
      p.quadraticCurveTo(x - 2.0 * r, y - 0.7 * r, x - 1.7 * r + sw, y + 1.3 * r);
      p.quadraticCurveTo(x - 1.35 * r, y + 0.2 * r, x - 0.95 * r, y - 0.1 * r);
      p.closePath();
    }, ch.hairC);
  }
}

function body(c, x, y, r, s, ch, t, item, wave) {
  const top = y + r * 0.7, feet = y + 7.2 * s, sy = top + 0.7 * s;
  if (ch.cape) {
    const fl = Math.sin(t * 2 + ch.id) * 0.25 * s;
    shape(c, (p) => {
      p.moveTo(x - 1.6 * s, top + 0.2 * s);
      p.lineTo(x - 2.7 * s - fl, feet - 0.9 * s);
      p.quadraticCurveTo(x, feet - 0.2 * s, x + 2.7 * s + fl, feet - 0.9 * s);
      p.lineTo(x + 1.6 * s, top + 0.2 * s);
      p.closePath();
    }, ch.cape);
  }
  // long items stand behind the character
  const pole = item === "spear" || item === "staff";
  const [hx, hy] = poleHand(x, top, s);
  // legs and boots
  const legTop = ch.female ? feet - 1.4 * s : feet - 2 * s;
  for (const sd of [-1, 1]) {
    thick(c, (p) => { p.moveTo(x + sd * 0.95 * s, legTop); p.lineTo(x + sd * 0.95 * s, feet - 0.5 * s); }, "#8a6a4a", 0.95 * s);
    shape(c, ellipse(x + sd * 1.15 * s, feet - 0.35 * s, 0.8 * s, 0.42 * s), C.woodD, { lw: 0.3 });
  }
  // left arm (behind the clothes) with the hand
  thick(c, (p) => { p.moveTo(x - 1.5 * s, sy); p.lineTo(x - 2.5 * s, top + 2.9 * s); }, ch.tunic, 0.9 * s);
  if (ch.female) {
    // linen underdress, apron dress with straps, oval brooches and a string of beads
    shape(c, (p) => { p.moveTo(x - 1.8 * s, top); p.lineTo(x - 2.4 * s, feet - 1.1 * s); p.lineTo(x + 2.4 * s, feet - 1.1 * s); p.lineTo(x + 1.8 * s, top); p.closePath(); }, "#fff1d6");
    const apron = (p) => { p.moveTo(x - 1.55 * s, top + 0.9 * s); p.lineTo(x - 2.05 * s, feet - 1.3 * s); p.lineTo(x + 2.05 * s, feet - 1.3 * s); p.lineTo(x + 1.55 * s, top + 0.9 * s); p.closePath(); };
    shape(c, apron, ch.tunic);
    c.save();
    c.beginPath();
    apron(c);
    c.clip();
    c.fillStyle = ch.trim;
    c.fillRect(x - 3 * s, feet - 1.9 * s, 6 * s, 0.45 * s);
    c.restore();
    shape(c, apron, null);
    for (const sd of [-1, 1]) line(c, (p) => { p.moveTo(x + sd * 1.1 * s, top + 0.9 * s); p.lineTo(x + sd * 1.1 * s, top); }, ch.tunic, 0.45 * s);
    const beads = ["#e75a68", "#ffd166", "#5aa9e6", "#62cc8f", "#ffd166", "#e75a68"];
    beads.forEach((col, k) => {
      const u = (k + 0.5) / beads.length;
      dot(c, x - 1.1 * s + u * 2.2 * s, top + 1.05 * s + Math.sin(u * Math.PI) * 0.8 * s, 0.22 * s, col);
    });
    for (const sd of [-1, 1]) shape(c, ellipse(x + sd * 1.1 * s, top + 0.85 * s, 0.42 * s, 0.55 * s), C.gold, { lw: 0.3 });
  } else {
    // tunic with a trim, belt and buckle
    const tunic = (p) => { p.moveTo(x - 1.8 * s, top); p.lineTo(x - 2.25 * s, feet - 1.6 * s); p.lineTo(x + 2.25 * s, feet - 1.6 * s); p.lineTo(x + 1.8 * s, top); p.closePath(); };
    shape(c, tunic, ch.tunic);
    c.save();
    c.beginPath();
    tunic(c);
    c.clip();
    c.fillStyle = ch.trim;
    c.fillRect(x - 3 * s, feet - 2.15 * s, 6 * s, 0.55 * s);
    c.fillRect(x - 0.25 * s, top, 0.5 * s, 1.4 * s);
    c.restore();
    shape(c, tunic, null);
    shape(c, rrect(x - 2.05 * s, top + 2.2 * s, 4.1 * s, 0.6 * s, 0.2 * s), C.woodD, { lw: 0.3 });
    shape(c, rrect(x - 0.4 * s, top + 2.12 * s, 0.8 * s, 0.76 * s, 0.15 * s), C.gold, { lw: 0.3 });
  }
  if (ch.pendant) {
    // Thor's hammer
    line(c, (p) => { p.moveTo(x - 0.7 * s, top + 0.1 * s); p.quadraticCurveTo(x, top + 1.1 * s, x + 0.7 * s, top + 0.1 * s); }, C.ol, 0.15 * s);
    shape(c, (p) => { p.moveTo(x - 0.15 * s, top + 0.75 * s); p.lineTo(x + 0.15 * s, top + 0.75 * s); p.lineTo(x + 0.15 * s, top + 1.2 * s); p.lineTo(x + 0.45 * s, top + 1.2 * s); p.lineTo(x + 0.45 * s, top + 1.6 * s); p.lineTo(x - 0.45 * s, top + 1.6 * s); p.lineTo(x - 0.45 * s, top + 1.2 * s); p.lineTo(x - 0.15 * s, top + 1.2 * s); p.closePath(); }, C.gold, { lw: 0.2 });
  }
  if (ch.head === "hood") {
    // mantle of the hood over the shoulders
    shape(c, (p) => { p.moveTo(x - 2.1 * s, top + 1.4 * s); p.quadraticCurveTo(x - 1.6 * s, top - 0.2 * s, x, top - 0.1 * s); p.quadraticCurveTo(x + 1.6 * s, top - 0.2 * s, x + 2.1 * s, top + 1.4 * s); p.quadraticCurveTo(x, top + 2.3 * s, x - 2.1 * s, top + 1.4 * s); p.closePath(); }, ch.hood);
  }
  if (ch.fur) {
    for (let k = 0; k < 5; k++) shape(c, circle(x - 1.7 * s + k * 0.85 * s, top + 0.25 * s + Math.abs(k - 2) * -0.1 * s, 0.6 * s), ch.fur, { lw: 0.3 });
  }
  dot(c, x - 2.5 * s, top + 2.9 * s, 0.5 * s, ch.skin);
  if (ch.shield) {
    const bx = x - 2.4 * s, by = top + 2.5 * s, br = 1.75 * s;
    shape(c, circle(bx, by, br), "#e75a68");
    c.beginPath();
    c.moveTo(bx, by);
    c.arc(bx, by, br - 0.25, 0, Math.PI / 2);
    c.moveTo(bx, by);
    c.arc(bx, by, br - 0.25, Math.PI, Math.PI * 1.5);
    c.fillStyle = "#fff6e5";
    c.fill();
    shape(c, circle(bx, by, br * 0.3), C.helmet, { lw: 0.3 });
  }
  // right arm with the item
  const wv = wave ? Math.sin(t * 6) * 0.8 * s : 0;
  const hand = wave ? [x + 3.2 * s, top - 0.3 * s - wv] : item === "spyglass" ? [x + 2.5 * s, top + 2.9 * s]
    : pole ? [hx, hy] : item ? [x + 3 * s, top + 0.6 * s] : [x + 2.5 * s, top + 2.9 * s];
  thick(c, (p) => { p.moveTo(x + 1.5 * s, sy); p.lineTo(hand[0], hand[1]); }, ch.tunic, 0.9 * s);
  if (item === "axe") {
    const [ax, ay] = hand;
    thick(c, (p) => { p.moveTo(ax - 0.2 * s, ay + 1.2 * s); p.lineTo(ax + 0.3 * s, ay - 3 * s); }, C.woodD, 0.45 * s);
    shape(c, (p) => { p.moveTo(ax + 0.2 * s, ay - 2.1 * s); p.quadraticCurveTo(ax + 1.4 * s, ay - 2.2 * s, ax + 1.9 * s, ay - 1.4 * s); p.quadraticCurveTo(ax + 2.1 * s, ay - 2.7 * s, ax + 1.6 * s, ay - 3.8 * s); p.quadraticCurveTo(ax + 1.2 * s, ay - 3 * s, ax + 0.3 * s, ay - 3 * s); p.closePath(); }, C.helmet, { lw: 0.35 });
  }
  if (item === "mug") {
    const [mx, my] = hand;
    shape(c, rrect(mx - 0.1 * s, my - 1.7 * s, 1.5 * s, 1.9 * s, 0.25 * s), C.wood, { lw: 0.35 });
    line(c, (p) => { p.moveTo(mx - 0.1 * s, my - 1.15 * s); p.lineTo(mx + 1.4 * s, my - 1.15 * s); p.moveTo(mx - 0.1 * s, my - 0.35 * s); p.lineTo(mx + 1.4 * s, my - 0.35 * s); }, C.woodD, 0.18 * s);
    for (const [fx, fr] of [[0.15, 0.45], [0.7, 0.55], [1.2, 0.42]]) dot(c, mx + fx * s, my - 1.8 * s, fr * s, "#fffaf0");
  }
  dot(c, hand[0], hand[1], 0.5 * s, ch.skin);
}

const poleHand = (x, top, s) => [x + 3.3 * s, top + 1.9 * s];

// staff and spear are held in front of the character
function drawPole(c, x, y, r, s, ch, item) {
  const top = y + r * 0.7, feet = y + 7.2 * s;
  const [hx, hy] = poleHand(x, top, s);
  if (item === "staff") {
    thick(c, (p) => { p.moveTo(hx, feet); p.lineTo(hx, top - 4.6 * s); }, C.woodD, 0.55 * s);
    shape(c, circle(hx, top - 4.9 * s, 0.65 * s), "#7fd1ff", { lw: 0.3 });
    dot(c, hx - 0.2 * s, top - 5.1 * s, 0.2 * s, "#fff");
  } else {
    thick(c, (p) => { p.moveTo(hx, feet - 0.3 * s); p.lineTo(hx, top - 5.4 * s); }, C.woodD, 0.45 * s);
    shape(c, (p) => { p.moveTo(hx - 0.6 * s, top - 5.3 * s); p.lineTo(hx, top - 7.3 * s); p.lineTo(hx + 0.6 * s, top - 5.3 * s); p.closePath(); }, C.helmet, { lw: 0.35 });
  }
  dot(c, hx, hy, 0.5 * s, ch.skin);
}

function eyeAt(c, ex, ey, er, style, ch, blink) {
  const lw = er * 0.55;
  if (style === "happy" || style === "closed" || (blink && style !== "patch-eye")) {
    const up = style === "happy" || style === "closed";
    line(c, (p) => {
      if (up) p.arc(ex, ey + er * 0.45, er * 0.95, Math.PI * 1.1, Math.PI * 1.9);
      else { p.moveTo(ex - er, ey); p.quadraticCurveTo(ex, ey + er * 0.6, ex + er, ey); }
    }, C.ol, lw);
    return;
  }
  dot(c, ex, ey, er, C.ol);
  dot(c, ex + er * 0.35, ey - er * 0.4, er * 0.4, "#fff");
  if (style === "sleepy") {
    c.beginPath();
    c.arc(ex, ey, er * 1.15, Math.PI, 0);
    c.closePath();
    c.fillStyle = ch.skin;
    c.fill();
    line(c, (p) => { p.moveTo(ex - er * 1.1, ey); p.lineTo(ex + er * 1.1, ey); }, C.ol, lw * 0.8);
  }
}

function face(c, x, y, r, ch, t) {
  const ey = y + 0.32 * r, gap = 0.42 * r, er = 0.19 * r;
  const blink = (t + ch.id * 1.37) % 4.3 < 0.14;
  if (!ch.beard || ch.beard === "none" || ch.beard === "stache") {
    dot(c, x - 0.68 * r, y + 0.58 * r, 0.2 * r, C.blush);
    dot(c, x + 0.68 * r, y + 0.58 * r, 0.2 * r, C.blush);
  }
  if (ch.freckles) {
    for (const sd of [-1, 1]) for (const [fx, fy] of [[0.5, 0.52], [0.62, 0.6], [0.72, 0.5]]) dot(c, x + sd * fx * r, y + fy * r, 0.045 * r, shade(ch.skin, 0.7));
  }
  if (ch.paint) {
    for (const sd of [-1, 1]) for (const dy of [0.56, 0.68]) line(c, (p) => { p.moveTo(x + sd * 0.3 * r, y + dy * r); p.lineTo(x + sd * 0.72 * r, y + dy * r); }, "#3a6fd8", 0.07 * r);
  }
  for (const sd of [-1, 1]) {
    const ex = x + sd * gap;
    let style = ch.eyes;
    if (style === "wink") style = sd > 0 ? "closed" : "round";
    if (style === "patch") style = sd < 0 ? "patch-eye" : "round";
    if (style === "patch-eye") {
      line(c, (p) => { p.moveTo(x - 0.98 * r, ey - 0.12 * r); p.lineTo(x + 0.9 * r, y - 0.45 * r); }, C.ol, 0.07 * r);
      shape(c, ellipse(ex, ey, er * 1.6, er * 1.35), C.ol, { lw: 0.2 });
      continue;
    }
    eyeAt(c, ex, ey, er, style, ch, blink);
    if (ch.female && style !== "closed" && style !== "happy" && !blink) {
      line(c, (p) => { p.moveTo(ex + sd * er * 0.8, ey - er * 0.6); p.lineTo(ex + sd * er * 1.5, ey - er * 1.1); p.moveTo(ex + sd * er * 0.2, ey - er * 0.95); p.lineTo(ex + sd * er * 0.6, ey - er * 1.6); }, C.ol, 0.05 * r);
    }
    // eyebrows
    const by = ey - 0.33 * r, bc = ch.brows === "bushy" ? ch.hairC : shade(ch.hairC, 0.55);
    if (ch.brows === "bushy") {
      shape(c, ellipse(ex + sd * 0.05 * r, by, 0.24 * r, 0.11 * r, sd * 0.2), bc, { lw: 0.2 });
    } else {
      const tilt = ch.brows === "angry" ? 0.12 : 0;
      const w = ch.brows === "bold" ? 0.1 * r : 0.06 * r;
      line(c, (p) => { p.moveTo(ex - sd * 0.15 * r, by + tilt * r); p.quadraticCurveTo(ex + sd * 0.05 * r, by - 0.08 * r, ex + sd * 0.22 * r, by - tilt * 0.5 * r); }, bc, w);
    }
  }
  if (ch.scar) {
    line(c, (p) => { p.moveTo(x + 0.62 * r, ey - 0.28 * r); p.lineTo(x + 0.8 * r, ey + 0.32 * r); }, "#e88f8f", 0.07 * r);
    for (const u of [0.3, 0.65]) line(c, (p) => { p.moveTo(x + (0.62 + 0.18 * u) * r - 0.08 * r, ey + (-0.28 + 0.6 * u) * r); p.lineTo(x + (0.62 + 0.18 * u) * r + 0.08 * r, ey + (-0.28 + 0.6 * u) * r - 0.03 * r); }, "#e88f8f", 0.04 * r);
  }
  // nose
  shape(c, ellipse(x, y + 0.5 * r, 0.13 * r, 0.1 * r), shade(ch.skin, 0.86), { stroke: false });
}

function beard(c, x, y, r, ch) {
  const b = ch.beard;
  if (!b || b === "none") return;
  const col = ch.hairC, dk = shade(ch.hairC, 0.78);
  if (b !== "stache") {
    const len = b === "long" ? 1.85 : b === "full" ? 1.45 : 1.15;
    const side = b === "short" ? 0.5 : 0.25;
    shape(c, (p) => {
      p.moveTo(x - 0.99 * r, y + side * r);
      p.quadraticCurveTo(x - 1.1 * r, y + (len * 0.7 + 0.2) * r, x, y + len * r);
      p.quadraticCurveTo(x + 1.1 * r, y + (len * 0.7 + 0.2) * r, x + 0.99 * r, y + side * r);
      p.quadraticCurveTo(x + 0.75 * r, y + 0.66 * r, x, y + 0.62 * r);
      p.quadraticCurveTo(x - 0.75 * r, y + 0.66 * r, x - 0.99 * r, y + side * r);
      p.closePath();
    }, col);
    for (const sd of [-1, 1]) {
      line(c, (p) => { p.moveTo(x + sd * 0.55 * r, y + 0.85 * r); p.quadraticCurveTo(x + sd * 0.5 * r, y + (len - 0.3) * r, x + sd * 0.25 * r, y + (len - 0.15) * r); }, dk, 0.06 * r);
    }
    if (b === "long") {
      for (const sd of [-1, 1]) {
        for (let k = 0; k < 3; k++) shape(c, ellipse(x + sd * 0.3 * r, y + (1.75 + k * 0.22) * r, 0.14 * r, 0.13 * r), col, { lw: 0.25 });
        shape(c, circle(x + sd * 0.3 * r, y + 2.45 * r, 0.12 * r), C.gold, { lw: 0.25 });
      }
    }
  }
  // moustache
  const big = b === "stache";
  for (const sd of [-1, 1]) {
    shape(c, (p) => {
      p.moveTo(x, y + 0.56 * r);
      p.quadraticCurveTo(x + sd * 0.4 * r, y + 0.46 * r, x + sd * (big ? 0.85 : 0.62) * r, y + (big ? 0.42 : 0.68) * r);
      p.quadraticCurveTo(x + sd * 0.35 * r, y + 0.8 * r, x, y + 0.66 * r);
      p.closePath();
    }, col, { lw: 0.3 });
  }
}

function mouth(c, x, y, r, ch) {
  const bearded = ch.beard && ch.beard !== "none" && ch.beard !== "stache";
  const my = bearded || ch.beard === "stache" ? y + 0.8 * r : y + 0.7 * r;
  const lip = ch.female ? "#c4506a" : C.ol;
  const m = ch.mouth;
  if (m === "smile" || m === "smirk") {
    line(c, (p) => {
      if (m === "smile") p.arc(x, my - 0.16 * r, 0.2 * r, Math.PI * 0.2, Math.PI * 0.8);
      else { p.moveTo(x - 0.18 * r, my); p.quadraticCurveTo(x + 0.05 * r, my + 0.1 * r, x + 0.26 * r, my - 0.1 * r); }
    }, lip, 0.08 * r);
  } else if (m === "o") {
    shape(c, ellipse(x, my, 0.09 * r, 0.11 * r), "#7a2a3a", { lw: 0.2 });
  } else {
    const w = m === "laugh" ? 0.3 : 0.24;
    const d = (p) => { p.moveTo(x - w * r, my - 0.06 * r); p.quadraticCurveTo(x, my + 0.42 * r, x + w * r, my - 0.06 * r); p.closePath(); };
    shape(c, d, "#7a2a3a", { lw: 0.25 });
    c.save();
    c.beginPath();
    d(c);
    c.clip();
    c.fillStyle = "#fff";
    c.fillRect(x - r, my - 0.1 * r, 2 * r, 0.1 * r);
    dot(c, x, my + 0.22 * r, 0.14 * r, "#ff8fa3");
    c.restore();
  }
}

function sideHair(c, x, y, r, ch) {
  for (const sd of [-1, 1]) {
    const long = ch.female && ch.hair !== "pigtails";
    shape(c, (p) => {
      p.moveTo(x + sd * 0.7 * r, y - 0.35 * r);
      p.quadraticCurveTo(x + sd * 1.15 * r, y - 0.2 * r, x + sd * 1.08 * r, y + (long ? 0.85 : 0.35) * r);
      p.quadraticCurveTo(x + sd * 0.92 * r, y + 0.1 * r, x + sd * 0.78 * r, y - 0.05 * r);
      p.closePath();
    }, ch.hairC, { lw: 0.3 });
  }
  if (ch.earrings) {
    for (const sd of [-1, 1]) {
      line(c, (p) => { p.moveTo(x + sd * 0.98 * r, y + 0.4 * r); p.lineTo(x + sd * 0.98 * r, y + 0.55 * r); }, C.goldD, 0.05 * r);
      shape(c, circle(x + sd * 0.98 * r, y + 0.64 * r, 0.1 * r), C.gold, { lw: 0.2 });
    }
  }
}

function headgear(c, x, y, r, ch, t) {
  const hy = y - 0.12 * r;
  const h = ch.head;
  if (h === "horned" || h === "winged") {
    if (h === "horned") {
      for (const sd of [-1, 1]) {
        shape(c, (p) => {
          p.moveTo(x + sd * r * 0.85, hy - r * 0.35);
          p.quadraticCurveTo(x + sd * r * 2.0, hy - r * 0.4, x + sd * r * 1.55, hy - r * 1.65);
          p.quadraticCurveTo(x + sd * r * 1.35, hy - r * 0.85, x + sd * r * 0.65, hy - r * 0.85);
          p.closePath();
        }, C.horn);
        line(c, (p) => { p.moveTo(x + sd * r * 1.25, hy - r * 0.45); p.quadraticCurveTo(x + sd * r * 1.45, hy - r * 0.7, x + sd * r * 1.3, hy - r * 0.9); }, "#e6d3ae", 0.06 * r);
      }
    } else {
      const flap = Math.sin(t * 3 + ch.id) * 0.06;
      for (const sd of [-1, 1]) {
        for (let k = 0; k < 3; k++) {
          const a = -Math.PI / 2 + sd * (0.35 + k * 0.32 + flap);
          shape(c, ellipse(x + sd * 0.95 * r + Math.cos(a) * 0.45 * r, hy - 0.5 * r + Math.sin(a) * 0.45 * r, 0.5 * r - k * 0.06 * r, 0.16 * r, a), "#fff", { lw: 0.3 });
        }
      }
    }
    shape(c, (p) => { p.arc(x, hy - r * 0.15, r * 1.05, Math.PI, 0); p.closePath(); }, C.helmet);
    line(c, (p) => { p.arc(x - 0.2 * r, hy - 0.2 * r, r * 0.75, Math.PI * 1.2, Math.PI * 1.45); }, "#eef3fa", 0.12 * r);
    shape(c, rrect(x - r * 1.1, hy - r * 0.3, r * 2.2, r * 0.42, r * 0.2), ch.gold ? C.gold : C.helmetD);
    for (let k = -2; k <= 2; k++) dot(c, x + k * 0.4 * r, hy - 0.09 * r, 0.06 * r, ch.gold ? C.goldD : "#eef3fa");
    if (ch.gold) shape(c, circle(x, hy - r * 0.72, r * 0.2), "#e75a68", { lw: 0.3 });
    else dot(c, x, hy - r * 0.75, r * 0.18, C.gold);
  } else if (h === "nasal") {
    shape(c, (p) => {
      p.moveTo(x - 1.06 * r, hy - 0.15 * r);
      p.quadraticCurveTo(x - 1.0 * r, hy - 1.15 * r, x, hy - 1.5 * r);
      p.quadraticCurveTo(x + 1.0 * r, hy - 1.15 * r, x + 1.06 * r, hy - 0.15 * r);
      p.closePath();
    }, C.helmet);
    line(c, (p) => { p.moveTo(x, hy - 1.45 * r); p.lineTo(x, hy - 0.3 * r); }, C.helmetD, 0.18 * r);
    shape(c, rrect(x - r * 1.1, hy - r * 0.3, r * 2.2, r * 0.36, r * 0.15), C.helmetD);
    shape(c, rrect(x - 0.08 * r, hy - 0.05 * r, 0.16 * r, 0.52 * r, 0.06 * r), C.helmetD, { lw: 0.25 });
  } else if (h === "band") {
    shape(c, (p) => {
      p.arc(x, y - 0.05 * r, 1.04 * r, Math.PI * 1.02, Math.PI * 1.98);
      p.closePath();
    }, ch.hairC);
    for (const [dx, a] of [[-0.25, -0.5], [0.05, -0.1], [0.3, 0.4]]) {
      shape(c, (p) => { p.moveTo(x + (dx - 0.18) * r, y - 0.95 * r); p.quadraticCurveTo(x + (dx + a * 0.4) * r, y - 1.45 * r, x + (dx + a * 0.6) * r, y - 1.35 * r); p.quadraticCurveTo(x + (dx + 0.1) * r, y - 1.15 * r, x + (dx + 0.18) * r, y - 0.95 * r); p.closePath(); }, ch.hairC, { lw: 0.3 });
    }
    shape(c, rrect(x - 1.03 * r, y - 0.42 * r, 2.06 * r, 0.26 * r, 0.1 * r), ch.band, { lw: 0.3 });
    const fl = Math.sin(t * 4 + ch.id) * 0.12 * r;
    for (const k of [0, 1]) shape(c, (p) => { p.moveTo(x + 1.0 * r, y - 0.3 * r); p.lineTo(x + 1.55 * r, y - (0.05 + k * 0.4) * r + fl); p.lineTo(x + 1.45 * r, y - (0.25 + k * 0.4) * r + fl); p.closePath(); }, ch.band, { lw: 0.25 });
  } else if (h === "hood") {
    shape(c, (p) => {
      p.moveTo(x - 1.12 * r, y + 0.3 * r);
      p.bezierCurveTo(x - 1.3 * r, y - 1.4 * r, x + 1.3 * r, y - 1.4 * r, x + 1.12 * r, y + 0.3 * r);
      p.quadraticCurveTo(x + 0.95 * r, y - 0.38 * r, x, y - 0.45 * r);
      p.quadraticCurveTo(x - 0.95 * r, y - 0.38 * r, x - 1.12 * r, y + 0.3 * r);
      p.closePath();
    }, ch.hood);
    line(c, (p) => { p.moveTo(x - 1.0 * r, y + 0.1 * r); p.quadraticCurveTo(x - 0.9 * r, y - 0.32 * r, x, y - 0.38 * r); p.quadraticCurveTo(x + 0.9 * r, y - 0.32 * r, x + 1.0 * r, y + 0.1 * r); }, shade(ch.hood, 0.75), 0.1 * r);
  } else if (h === "fur") {
    shape(c, (p) => {
      p.moveTo(x - 0.95 * r, hy - 0.25 * r);
      p.quadraticCurveTo(x - 0.95 * r, hy - 1.45 * r, x, hy - 1.45 * r);
      p.quadraticCurveTo(x + 0.95 * r, hy - 1.45 * r, x + 0.95 * r, hy - 0.25 * r);
      p.closePath();
    }, "#c0504d");
    line(c, (p) => { p.moveTo(x, hy - 1.4 * r); p.lineTo(x, hy - 0.4 * r); }, "#a03c3a", 0.1 * r);
    for (let k = 0; k < 7; k++) shape(c, circle(x - 1.02 * r + k * 0.34 * r, hy - 0.2 * r + (k % 2) * 0.05 * r, 0.24 * r), "#8b6a4a", { lw: 0.25 });
    shape(c, circle(x, hy - 1.5 * r, 0.2 * r), "#8b6a4a", { lw: 0.25 });
  }
}

function frontHair(c, x, y, r, ch) {
  if (!ch.female) return;
  if (ch.hair === "braids") {
    for (const sd of [-1, 1]) {
      for (let k = 0; k < 5; k++) shape(c, ellipse(x + sd * (1.0 + (k % 2) * 0.06) * r, y + (0.55 + k * 0.28) * r, 0.17 * r, 0.18 * r), ch.hairC, { lw: 0.25 });
      shape(c, circle(x + sd * 1.03 * r, y + 1.95 * r, 0.11 * r), ch.flower ? "#ff8fb1" : C.gold, { lw: 0.2 });
    }
  }
  if (ch.hair === "pigtails") {
    for (const sd of [-1, 1]) {
      shape(c, ellipse(x + sd * 1.3 * r, y + 0.5 * r, 0.35 * r, 0.5 * r, sd * -0.3), ch.hairC, { lw: 0.3 });
      shape(c, circle(x + sd * 1.08 * r, y + 0.15 * r, 0.12 * r), "#e75a68", { lw: 0.2 });
    }
  }
  if (ch.flower) {
    const fx = x + 0.75 * r, fy = y - 0.45 * r;
    for (let k = 0; k < 5; k++) dot(c, fx + Math.cos(k * 1.256) * 0.17 * r, fy + Math.sin(k * 1.256) * 0.17 * r, 0.13 * r, "#ff8fb1");
    dot(c, fx, fy, 0.09 * r, C.yellow);
  }
}

function spyglass(c, x, y, r, ch) {
  const ey = y + 0.32 * r, sx = x + 0.3 * r;
  shape(c, rrect(sx, ey - 0.17 * r, 1.2 * r, 0.34 * r, 0.08 * r), C.goldD, { lw: 0.3 });
  shape(c, rrect(sx + 1.1 * r, ey - 0.24 * r, 0.9 * r, 0.48 * r, 0.1 * r), C.woodD, { lw: 0.3 });
  shape(c, rrect(sx + 1.95 * r, ey - 0.27 * r, 0.18 * r, 0.54 * r, 0.06 * r), C.gold, { lw: 0.3 });
  dot(c, sx + 0.9 * r, ey + 0.2 * r, 0.24 * r, ch.skin);
}

function dragonHead(c, x, y, t, green = C.green) {
  // neck from (x, y) curving up and forward
  const hx = x + 3.2, hy = y - 8.5 + Math.sin(t * 2) * 0.3;
  thick(c, (p) => { p.moveTo(x, y); p.quadraticCurveTo(x + 3.2, y - 3, hx - 0.6, hy + 1.2); }, green, 2.4);
  for (const sd of [-0.7, 0.7]) {
    shape(c, (p) => { p.moveTo(hx + sd - 0.6, hy - 1.6); p.lineTo(hx + sd - 1.2, hy - 3.8); p.lineTo(hx + sd + 0.4, hy - 2); p.closePath(); }, C.yellow);
  }
  shape(c, ellipse(hx + 2.4, hy + 0.6, 2.1, 1.45), green);
  shape(c, ellipse(hx, hy, 2.6, 2.3), green);
  shape(c, circle(hx + 0.2, hy - 0.4, 1.05), "#fff", { lw: 0.35 });
  dot(c, hx + 0.45, hy - 0.35, 0.55, C.ol);
  dot(c, hx + 0.65, hy - 0.6, 0.2, "#fff");
  dot(c, hx + 3.6, hy + 0.2, 0.22, C.ol);
  dot(c, hx - 0.8, hy + 1.1, 0.45, C.blush);
  c.beginPath();
  c.arc(hx + 2.2, hy + 1.2, 0.9, 0.2, Math.PI - 0.6);
  c.lineWidth = 0.35;
  c.strokeStyle = C.ol;
  c.stroke();
}

function curl(c, x, y, dir, color, k = 1) {
  // post rising from (x, y), curling outwards (dir -1 = left); k scales it
  thick(c, (p) => {
    p.moveTo(x, y);
    p.quadraticCurveTo(x + dir * 2.5 * k, y - 4 * k, x + dir * 2.2 * k, y - 7 * k);
    p.arc(x + dir * 0.9 * k, y - 7 * k, 1.3 * k, dir > 0 ? 0 : Math.PI, dir > 0 ? Math.PI * 1.6 : -Math.PI * 0.6, dir < 0);
  }, color, 1.5 * k);
}

function flag(c, x, y, t, color) {
  thick(c, (p) => { p.moveTo(x, y + 5); p.lineTo(x, y - 0.5); }, C.woodD, 0.5);
  shape(c, (p) => {
    p.moveTo(x, y);
    for (let i = 0; i <= 6; i++) p.lineTo(x + i, y + Math.sin(t * 4 + i * 0.9) * 0.4 + i * 0.12);
    for (let i = 6; i >= 0; i--) p.lineTo(x + i, y + 3.2 - i * 0.28 + Math.sin(t * 4 + i * 0.9) * 0.4);
    p.closePath();
  }, color);
  // raven
  shape(c, ellipse(x + 2.6, y + 1.5, 0.9, 0.55), C.ol, { stroke: false });
  shape(c, circle(x + 3.5, y + 1.1, 0.4), C.ol, { stroke: false });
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

function hullPath(x0, deckY, L, H) {
  return (p) => {
    p.moveTo(x0, deckY - 2);
    p.quadraticCurveTo(x0 + L * 0.12, deckY + H * 1.15, x0 + L * 0.5, deckY + H);
    p.quadraticCurveTo(x0 + L * 0.88, deckY + H * 1.15, x0 + L, deckY - 2);
    p.quadraticCurveTo(x0 + L * 0.5, deckY + 1.4, x0, deckY - 2);
    p.closePath();
  };
}

function drawBoat(c, cx, deckY, parts, t, opts = {}) {
  const mini = !!opts.mini;
  const custom = opts.custom || {};
  if (!parts.has("hull")) {
    drawRaft(c, cx, deckY, t, custom);
    return;
  }
  const L = boatLength(parts, mini);
  const H = L > 40 ? 6.5 : L > 28 ? 5.5 : 4.5;
  const x0 = cx - L / 2, x1 = x0 + L, mx = cx;
  const mastH = mini ? 12 : parts.has("longship") ? 27 : 20;
  const mastTop = deckY - mastH;

  if (parts.has("fleet") && !mini && !opts.noFleet) {
    c.save();
    c.translate(x0 - 14, deckY - 7);
    c.scale(0.7, 0.7);
    drawBoat(c, 0, 0, new Set(["hull", "mast", "sail", "dragon", "shields"]), t + 1.3, { mini: true, noFleet: true, custom });
    c.restore();
  }

  if (parts.has("mast")) {
    shape(c, rrect(mx - 0.7, mastTop, 1.4, mastH + 1, 0.5), C.woodD);
    if (parts.has("sail")) drawSail(c, mx, mastTop + 2.5, L, mastH, parts, t, mini, custom.sail || C.red);
    if (parts.has("lookout") && !mini) {
      viking(c, mx, mastTop - 1.8, 0.7, t, { ch: crew(4, custom), item: "spyglass" });
      shape(c, rrect(mx - 2.4, mastTop - 0.4, 4.8, 2.4, 0.8), C.wood);
    }
    if (parts.has("raven")) flag(c, mx + 0.1, mastTop - (parts.has("lookout") && !mini ? 9 : 4), t, C.red);
  }

  if (!mini) {
    const team = boatCrew(parts);
    team.forEach((id, k) => {
      const vx = team.length === 1 ? x0 + L * 0.3 : x0 + L * (0.2 + (0.6 * k) / (team.length - 1));
      standingViking(c, vx, deckY + 1.8 + Math.sin(t * 3 + k * 1.7) * 0.35, 0.85, t, { ch: crew(id, custom) });
    });
  }

  // stern and prow
  if (parts.has("dragon")) {
    curl(c, x0 + 0.6, deckY - 1.5, -1, custom.dragon || C.green);
    dragonHead(c, x1 - 0.6, deckY - 1.5, t, custom.dragon || C.green);
  } else {
    curl(c, x0 + 0.6, deckY - 1.5, -1, C.wood);
    curl(c, x1 - 0.6, deckY - 1.5, 1, C.wood);
  }

  // hull with planks and the painted band of the longship
  const hp = hullPath(x0, deckY, L, H);
  shape(c, hp, C.wood);
  c.save();
  c.beginPath();
  hp(c);
  c.clip();
  for (const [dy, col] of [[2.2, C.woodL], [4.2, C.woodD]]) {
    c.beginPath();
    c.moveTo(x0, deckY - 1 + dy);
    c.quadraticCurveTo(x0 + L / 2, deckY + dy + 1.2, x1, deckY - 1 + dy);
    c.lineWidth = 0.45;
    c.strokeStyle = col;
    c.stroke();
  }
  if (parts.has("longship")) {
    for (let x = x0 + 1; x < x1; x += 2.4) {
      shape(c, circle(x, deckY + 2.9, 0.75), parts.has("gold") ? C.gold : (Math.round((x - x0) / 2.4) % 2 ? C.yellow : C.red), { lw: 0.3 });
    }
  }
  c.restore();
  shape(c, hp, null);

  if (parts.has("shields")) {
    const r = mini ? 1.3 : 1.65;
    const colors = parts.has("gold") ? [[C.gold, C.goldD]]
      : custom.shields ? [[custom.shields, "#fff"], [custom.shields, C.yellow]]
        : [[C.red, C.yellow], [C.blue, "#fff"], [C.green, C.yellow], [C.yellow, C.red]];
    let k = 0;
    for (let sx = x0 + 3.5; sx <= x1 - 3.5; sx += r * 2.4) {
      const [a, b] = colors[k++ % colors.length];
      const sy = deckY + 0.3 + 0.9 * (1 - ((2 * (sx - x0)) / L - 1) ** 2);
      shape(c, circle(sx, sy, r), a);
      c.beginPath();
      c.moveTo(sx, sy);
      c.arc(sx, sy, r - 0.25, 0, Math.PI / 2);
      c.moveTo(sx, sy);
      c.arc(sx, sy, r - 0.25, Math.PI, Math.PI * 1.5);
      c.fillStyle = b;
      c.fill();
      shape(c, circle(sx, sy, r * 0.32), C.helmet, { lw: 0.3 });
    }
  }

  if (parts.has("oars")) {
    const n = Math.max(2, Math.floor(L / 8));
    const swing = Math.sin(t * 2.2) * 1.6;
    for (let k = 0; k < n; k++) {
      const ox = x0 + L * (0.2 + (0.6 * k) / Math.max(n - 1, 1));
      const ex = ox - 3 + swing, ey = deckY + H + 4.5;
      thick(c, (p) => { p.moveTo(ox, deckY + 2); p.lineTo(ex, ey); }, C.woodD, 0.55);
      shape(c, ellipse(ex - 0.3, ey + 0.4, 0.8, 1.6, 0.5), C.woodL, { lw: 0.35 });
    }
  }
}

function drawSail(c, mx, top, L, mastH, parts, t, mini, stripe) {
  const w = Math.max(9, Math.min(mini ? 11 : 27, L * 0.55));
  const h = Math.max(6, mastH - (mini ? 5 : 9));
  const left = mx - w / 2, right = mx + w / 2;
  const bulge = 2.2 + Math.sin(t * 1.7) * 0.6;
  shape(c, rrect(left - 1, top - 1.2, w + 2, 1.2, 0.6), C.woodD);
  const sp = (p) => {
    p.moveTo(left, top);
    p.lineTo(right, top);
    p.quadraticCurveTo(right + bulge, top + h / 2, right + 0.4, top + h);
    p.quadraticCurveTo(mx + bulge * 0.4, top + h + 1.2, left + 0.4, top + h);
    p.quadraticCurveTo(left + bulge * 0.5, top + h / 2, left, top);
    p.closePath();
  };
  shape(c, sp, C.sail);
  if (parts.has("stripes")) {
    c.save();
    c.beginPath();
    sp(c);
    c.clip();
    const sw = w / 7;
    c.fillStyle = stripe;
    for (let i = 0; i < 7; i += 2) c.fillRect(left + i * sw + sw * 0.5, top - 1, sw, h + 4);
    c.restore();
    shape(c, sp, null);
  }
}

function drawRaft(c, cx, deckY, t, custom) {
  for (let k = 0; k < 3; k++) shape(c, rrect(cx - 8, deckY + k * 1.6 - 1, 16, 1.8, 0.9), k % 2 ? C.wood : C.woodL, { lw: 0.4 });
  for (const x of [cx - 4.5, cx + 4.5]) thick(c, (p) => { p.moveTo(x, deckY - 1.2); p.lineTo(x, deckY + 4); }, C.yellow, 0.5);
  // a tiny viking waiting for the first lab
  standingViking(c, cx, deckY - 0.8 + Math.sin(t * 2) * 0.2, 0.62, t, { ch: crew(1, custom) });
}

// ---------------------------------------------------------------------------------------------
// house (Kubernetes training)

const KUBE_PARTS = ["hut", "door", "extension", "chimney", "barn", "palisade", "tower", "well", "banner"];

function drawHouse(c, cx, groundY, parts, t, custom = {}) {
  if (!parts.has("hut")) {
    drawTent(c, cx, groundY, t, custom);
    return;
  }
  const W = 18 + (parts.has("extension") ? 14 : 0);
  const wallH = 7 + (parts.has("extension") ? 2 : 0);
  const roofH = 8 + (parts.has("extension") ? 2 : 0);
  const left = cx - W / 2, right = cx + W / 2;
  const wallTop = groundY - wallH;

  if (parts.has("barn")) drawBarn(c, left - 12, groundY);
  if (parts.has("tower")) drawTower(c, right + 9, groundY, t, custom);

  // walls
  shape(c, rrect(left, wallTop, W, wallH, 1), C.wood);
  c.strokeStyle = C.woodD;
  c.lineWidth = 0.35;
  for (let x = left + 2; x < right - 1; x += 2.2) {
    c.beginPath();
    c.moveTo(x, wallTop + 0.6);
    c.lineTo(x, groundY - 0.4);
    c.stroke();
  }
  if (parts.has("extension")) {
    for (const wx of [left + 4, right - 7]) {
      shape(c, rrect(wx, wallTop + 2.4, 3, 2.6, 0.6), C.yellow, { lw: 0.4 });
      dot(c, wx + 1.5, wallTop + 3.7, 2.6, "rgba(255,209,102,0.18)");
    }
  }
  if (parts.has("door")) {
    shape(c, (p) => { p.moveTo(cx - 2, groundY); p.lineTo(cx - 2, groundY - 3.6); p.arc(cx, groundY - 3.6, 2, Math.PI, 0); p.lineTo(cx + 2, groundY); p.closePath(); }, C.woodD);
    dot(c, cx + 1, groundY - 2.2, 0.35, C.gold);
  }

  // thatched roof with soft overhang
  const ridgeY = wallTop - roofH + 1;
  const roof = (p) => {
    p.moveTo(left - 3, wallTop + 1);
    p.quadraticCurveTo(cx, wallTop + 2.4, right + 3, wallTop + 1);
    p.lineTo(right - roofH * 0.55, ridgeY);
    p.quadraticCurveTo(cx, ridgeY - 1, left + roofH * 0.55, ridgeY);
    p.closePath();
  };
  const thatch = custom.roof || C.thatch;
  shape(c, roof, thatch);
  c.save();
  c.beginPath();
  roof(c);
  c.clip();
  c.strokeStyle = custom.roof ? shade(custom.roof, 0.8) : C.thatchD;
  c.lineWidth = 0.4;
  for (let y = ridgeY + 2; y < wallTop + 1; y += 2.2) {
    c.beginPath();
    c.moveTo(left - 3, y);
    c.quadraticCurveTo(cx, y + 1, right + 3, y);
    c.stroke();
  }
  c.restore();
  if (parts.has("extension")) {
    // little dragon gables at both ends of the ridge
    curl(c, left + roofH * 0.55, ridgeY + 0.3, -1, C.woodD, 0.5);
    curl(c, right - roofH * 0.55, ridgeY + 0.3, 1, C.woodD, 0.5);
  }
  if (parts.has("chimney")) {
    // stone chimney on the roof, the smoke rises from its top
    shape(c, rrect(cx + 1.8, ridgeY - 2.8, 2.6, 4.2, 0.4), C.stone);
    c.strokeStyle = C.stoneD;
    c.lineWidth = 0.3;
    for (const y of [ridgeY - 1.4, ridgeY]) {
      c.beginPath();
      c.moveTo(cx + 2, y);
      c.lineTo(cx + 4.2, y);
      c.stroke();
    }
    shape(c, rrect(cx + 1.4, ridgeY - 3.4, 3.4, 1, 0.4), C.stoneD);
    for (let k = 0; k < 4; k++) {
      const p = (t * 2.5 + k * 3) % 12;
      dot(c, cx + 3.1 + Math.sin(t + k) * 0.8 + p * 0.3, ridgeY - 4.4 - p, 0.8 + p * 0.12, `rgba(255,255,255,${0.9 - p / 14})`);
    }
  }
  if (parts.has("banner")) flag(c, left + roofH * 0.55 + 2, ridgeY - 5, t + 0.5, C.blue);
  standingViking(c, cx - 6, groundY, 0.62, t, { wave: parts.has("door"), ch: crew(5, custom) });
  if (parts.has("extension")) standingViking(c, cx + 8, groundY, 0.62, t, { ch: crew(3, custom) });
}

// chicken walking left/right around baseX on the line y; s = size (chicks are small)
function chicken(c, baseX, y, range, speed, phase, t, s = 1) {
  const a = t * speed + phase;
  const x = baseX + Math.sin(a) * range;
  const dir = Math.cos(a) >= 0 ? 1 : -1;
  const peck = Math.abs(Math.cos(a)) < 0.25 ? 1 : 0; // pecks while turning
  const step = Math.sin(t * 12 + phase) * 0.4 * s * (1 - peck);
  c.save();
  c.translate(x, y);
  c.scale(dir * s, s);
  thick(c, (p) => { p.moveTo(-0.5, -0.8); p.lineTo(-0.5 + step, 0); p.moveTo(0.5, -0.8); p.lineTo(0.5 - step, 0); }, "#f5a623", 0.25);
  const chick = s < 0.8;
  const body = chick ? C.yellow : "#fff";
  if (!chick) shape(c, (p) => { p.moveTo(-1.8, -2.2); p.lineTo(-2.9, -3.6); p.lineTo(-2.2, -1.8); p.closePath(); }, body, { lw: 0.3 });
  shape(c, ellipse(0, -1.9, 2, 1.4), body, { lw: 0.3 });
  const hx = peck ? 1.9 : 1.5, hy = peck ? -1.4 : -3.3;
  if (!chick) shape(c, ellipse(hx - 0.1, hy - 1, 0.45, 0.55), C.red, { lw: 0.2 });
  shape(c, circle(hx, hy, 0.95), body, { lw: 0.3 });
  shape(c, (p) => { p.moveTo(hx + 0.8, hy - 0.2); p.lineTo(hx + 1.6, hy + 0.15); p.lineTo(hx + 0.8, hy + 0.45); p.closePath(); }, "#f5a623", { lw: 0.2 });
  dot(c, hx + 0.3, hy - 0.2, 0.18, C.ol);
  c.restore();
}

function drawTent(c, cx, groundY, t, custom) {
  const tent = (p) => { p.moveTo(cx - 8, groundY); p.quadraticCurveTo(cx - 2, groundY - 6, cx, groundY - 9); p.quadraticCurveTo(cx + 2, groundY - 6, cx + 8, groundY); p.closePath(); };
  shape(c, tent, C.sail);
  c.save();
  c.beginPath();
  tent(c);
  c.clip();
  c.fillStyle = C.red;
  for (let x = cx - 8; x < cx + 8; x += 4) c.fillRect(x, groundY - 10, 2, 11);
  c.restore();
  shape(c, tent, null);
  shape(c, (p) => { p.moveTo(cx - 1.6, groundY); p.lineTo(cx, groundY - 4); p.lineTo(cx + 1.6, groundY); p.closePath(); }, C.ol, { stroke: false });
  // campfire
  const fx = cx + 13;
  thick(c, (p) => { p.moveTo(fx - 2.2, groundY); p.lineTo(fx + 2.2, groundY - 1); }, C.woodD, 0.8);
  thick(c, (p) => { p.moveTo(fx - 2.2, groundY - 1); p.lineTo(fx + 2.2, groundY); }, C.woodD, 0.8);
  const f = 1 + Math.sin(t * 9) * 0.15;
  shape(c, (p) => { p.moveTo(fx - 1.6, groundY - 0.8); p.quadraticCurveTo(fx - 1.2, groundY - 3.5 * f, fx, groundY - 5 * f); p.quadraticCurveTo(fx + 1.2, groundY - 3.5 * f, fx + 1.6, groundY - 0.8); p.closePath(); }, "#ff9f43", { lw: 0.4 });
  shape(c, (p) => { p.moveTo(fx - 0.8, groundY - 0.8); p.quadraticCurveTo(fx, groundY - 3.2 * f, fx + 0.8, groundY - 0.8); p.closePath(); }, C.yellow, { stroke: false });
  standingViking(c, cx - 12, groundY, 0.62, t, { ch: crew(5, custom) });
}

function drawBarn(c, left, groundY) {
  shape(c, rrect(left, groundY - 6, 10, 6, 0.8), C.woodD);
  shape(c, (p) => { p.moveTo(left - 1.5, groundY - 5.5); p.lineTo(left + 5, groundY - 11); p.lineTo(left + 11.5, groundY - 5.5); p.closePath(); }, C.thatchD);
  for (const bx of [left - 2.5, left + 12.5]) {
    shape(c, rrect(bx - 1.6, groundY - 4, 3.2, 4, 1), C.wood, { lw: 0.4 });
    c.fillStyle = C.woodD;
    c.fillRect(bx - 1.6, groundY - 2.9, 3.2, 0.4);
    c.fillRect(bx - 1.6, groundY - 1.4, 3.2, 0.4);
  }
}

function drawTower(c, x, groundY, t, custom) {
  thick(c, (p) => { p.moveTo(x - 3, groundY); p.lineTo(x - 2.5, groundY - 15); }, C.woodD, 0.8);
  thick(c, (p) => { p.moveTo(x + 3, groundY); p.lineTo(x + 2.5, groundY - 15); }, C.woodD, 0.8);
  thick(c, (p) => { p.moveTo(x - 2.8, groundY - 3); p.lineTo(x + 2.7, groundY - 10); p.moveTo(x + 2.8, groundY - 3); p.lineTo(x - 2.7, groundY - 10); }, C.wood, 0.5);
  shape(c, rrect(x - 4, groundY - 16.5, 8, 2, 0.6), C.wood);
  viking(c, x, groundY - 18.8, 0.55, t, { ch: crew(2, custom), item: null });
  shape(c, (p) => { p.moveTo(x - 4.5, groundY - 21); p.lineTo(x, groundY - 25.5); p.lineTo(x + 4.5, groundY - 21); p.closePath(); }, C.red);
  shape(c, circle(x + 2.4, groundY - 12.5, 1.5), C.red);
  shape(c, circle(x + 2.4, groundY - 12.5, 0.5), C.yellow, { lw: 0.3 });
}

function drawPalisade(c, x0, x1, y, gapX) {
  for (let x = x0; x <= x1; x += 2.4) {
    if (gapX !== null && Math.abs(x - gapX) < 3.5) continue;
    shape(c, (p) => { p.moveTo(x - 0.9, y); p.lineTo(x - 0.9, y - 4); p.lineTo(x, y - 5.4); p.lineTo(x + 0.9, y - 4); p.lineTo(x + 0.9, y); p.closePath(); }, C.wood, { lw: 0.4 });
  }
}

function drawWell(c, x, y) {
  thick(c, (p) => { p.moveTo(x - 3, y); p.lineTo(x - 3, y - 6); p.moveTo(x + 3, y); p.lineTo(x + 3, y - 6); }, C.woodD, 0.6);
  shape(c, (p) => { p.moveTo(x - 4.5, y - 5.5); p.lineTo(x, y - 8.5); p.lineTo(x + 4.5, y - 5.5); p.closePath(); }, C.red);
  shape(c, ellipse(x, y, 4, 2.2), C.stone);
  shape(c, ellipse(x, y - 0.5, 2.8, 1.1), C.sea1, { lw: 0.35 });
}

// ---------------------------------------------------------------------------------------------
// scenes

function sky(c, W, horizon, t) {
  const g = c.createLinearGradient(0, 0, 0, horizon);
  g.addColorStop(0, C.sky1);
  g.addColorStop(1, C.sky2);
  c.fillStyle = g;
  c.fillRect(0, 0, W, horizon + 1);
  const sx = W * 0.84, sy = horizon * 0.28;
  dot(c, sx, sy, 7, "rgba(255,230,150,0.35)");
  shape(c, circle(sx, sy, 4.2), C.yellow, { color: "#f2a93b" });
  eyes(c, sx, sy, 1.3, 0.45);
  for (let k = 0; k < 3; k++) {
    const cx = ((t * (1.2 + k * 0.4) + k * 61) % (W + 30)) - 15;
    const cy = 6 + k * 5;
    c.fillStyle = "#fff";
    for (const [dx, dy, r] of [[0, 0, 2.5], [2.8, -1, 3.2], [5.8, 0, 2.6], [2.8, 1, 2.6]]) {
      c.beginPath();
      c.arc(cx + dx, cy + dy, r, 0, Math.PI * 2);
      c.fill();
    }
  }
  for (let k = 0; k < 2; k++) {
    const gx = ((t * 5 + k * 50) % (W + 10)) - 5;
    const gy = horizon * 0.4 + k * 5 + Math.sin(t * 3 + k);
    c.beginPath();
    c.moveTo(gx - 1.6, gy);
    c.quadraticCurveTo(gx - 0.8, gy - 1, gx, gy);
    c.quadraticCurveTo(gx + 0.8, gy - 1, gx + 1.6, gy);
    c.lineWidth = 0.4;
    c.strokeStyle = C.ol;
    c.stroke();
  }
}

function mountains(c, W, horizon) {
  const ridge = (amp, base, freq, ph) => (p) => {
    p.moveTo(0, horizon);
    for (let x = 0; x <= W; x += 2) {
      p.lineTo(x, horizon - base - amp * (0.5 + 0.5 * Math.sin(x * freq + ph)) * (0.6 + 0.4 * Math.sin(x * freq * 2.3 + ph)));
    }
    p.lineTo(W, horizon);
    p.closePath();
  };
  const back = ridge(14, 4, 0.06, 0);
  shape(c, back, C.mtn, { stroke: false });
  // snow caps: everything of the back range above a line
  c.save();
  c.beginPath();
  back(c);
  c.clip();
  c.fillStyle = C.snow;
  c.fillRect(0, 0, W, horizon - 13.5);
  c.restore();
  shape(c, ridge(8, 1, 0.09, 2), C.mtnD, { stroke: false });
}

function sea(c, W, top, bottom, t) {
  const g = c.createLinearGradient(0, top, 0, bottom);
  g.addColorStop(0, C.sea2);
  g.addColorStop(1, C.sea1);
  c.fillStyle = g;
  c.fillRect(0, top, W, bottom - top);
  c.strokeStyle = C.sea3;
  c.lineWidth = 0.45;
  c.lineCap = "round";
  for (let k = 0; k < Math.floor(W / 7); k++) {
    const x = ((k * 23 + t * (2 + (k % 3))) % (W + 6)) - 3;
    const y = top + 3 + ((k * 7) % Math.max(1, bottom - top - 4));
    c.beginPath();
    c.arc(x, y + 1, 1.2, Math.PI * 1.15, Math.PI * 1.85);
    c.stroke();
  }
}

function frontWater(c, W, y, H, t) {
  c.beginPath();
  c.moveTo(0, H);
  for (let x = 0; x <= W; x += 1) c.lineTo(x, y + Math.sin(x * 0.35 + t * 2.5) * 0.6);
  c.lineTo(W, H);
  c.closePath();
  c.fillStyle = "rgba(58,123,208,0.92)";
  c.fill();
  c.beginPath();
  for (let x = 0; x <= W; x += 1) c.lineTo(x, y + Math.sin(x * 0.35 + t * 2.5) * 0.6);
  c.lineWidth = 0.6;
  c.strokeStyle = "#fff";
  c.stroke();
}

function pier(c, x0, x1, y) {
  for (let x = x0 + 1.5; x <= x1; x += 6) shape(c, rrect(x, y + 1, 1.4, 9, 0.5), C.woodD, { lw: 0.4 });
  shape(c, rrect(x0 - 1, y, x1 - x0 + 1, 2, 0.8), C.wood);
}

function drawHarbor(c, W, H, parts, t, custom = {}) {
  const horizon = H * 0.5;
  sky(c, W, horizon, t);
  mountains(c, W, horizon);
  sea(c, W, horizon, H, t);
  const deckY = H * 0.72 + Math.sin(t * 1.5) * 0.5;
  pier(c, 0, W * 0.12, H * 0.7);
  if (custom.boat && parts.has("hull")) sign(c, W * 0.07, H * 0.7, custom.boat);
  const cx = W * (parts.has("fleet") ? 0.6 : 0.55);
  drawBoat(c, cx, deckY, parts, t, { mini: W < 110, custom });
  frontWater(c, W, H * 0.72 + (parts.has("longship") ? 5.5 : 4.5), H, t);
}

function island(c, cx, cy, rx, ry) {
  shape(c, ellipse(cx, cy, rx, ry), C.sand);
  shape(c, ellipse(cx, cy - ry * 0.12, rx * 0.84, ry * 0.7), C.grass, { color: C.grassD });
  for (let k = 0; k < 14; k++) {
    const a = k * 2.4, d = 0.3 + ((k * 37) % 50) / 100;
    const x = cx + Math.cos(a) * rx * 0.7 * d, y = cy - ry * 0.12 + Math.sin(a) * ry * 0.5 * d;
    if (k % 3 === 0) {
      dot(c, x, y, 0.55, k % 2 ? "#fff" : C.yellow);
    } else {
      c.beginPath();
      c.moveTo(x - 0.6, y);
      c.lineTo(x - 0.2, y - 1);
      c.moveTo(x + 0.2, y);
      c.lineTo(x + 0.6, y - 1);
      c.lineWidth = 0.35;
      c.strokeStyle = C.grassD;
      c.stroke();
    }
  }
}

function pine(c, x, y, s) {
  shape(c, rrect(x - 0.6 * s, y - 2 * s, 1.2 * s, 2.5 * s, 0.4), C.woodD, { lw: 0.35 });
  for (let k = 0; k < 3; k++) {
    const w = (3.6 - k * 0.8) * s, ty = y - 2 * s - k * 2.2 * s;
    shape(c, (p) => { p.moveTo(x - w, ty); p.quadraticCurveTo(x, ty + 0.8 * s, x + w, ty); p.lineTo(x, ty - 3.4 * s); p.closePath(); }, k % 2 ? C.pine : C.pineD, { lw: 0.4 });
  }
}

function drawVillage(c, W, H, parts, boatParts, t, custom = {}) {
  const horizon = H * 0.32;
  sky(c, W, horizon, t);
  mountains(c, W, horizon);
  sea(c, W, horizon, H, t);
  const cx = W * 0.6, cy = H * 0.66, rx = W * 0.34, ry = H * 0.3;
  island(c, cx, cy, rx, ry);
  for (const [dx, dy] of [[-0.78, -0.12], [-0.58, -0.45], [0.8, -0.18], [0.6, -0.5]]) pine(c, cx + dx * rx, cy + dy * ry, 0.9);
  const groundY = cy + ry * 0.05;
  const jx = cx - rx - 2, jy = cy + 1;
  const hasJetty = parts.has("door") || boatParts.has("hull");
  if (parts.has("door")) {
    // stepping stones from the jetty, in front of the palisade and through its gap to the door
    const P = [[jx + 6, jy + 1], [cx - rx * 0.45, groundY + 11], [cx, groundY + 10], [cx, groundY + 0.8]];
    const at = (u, i) => (1 - u) ** 3 * P[0][i] + 3 * (1 - u) ** 2 * u * P[1][i] + 3 * (1 - u) * u ** 2 * P[2][i] + u ** 3 * P[3][i];
    for (let k = 0; k <= 22; k++) {
      const u = k / 22;
      shape(c, ellipse(at(u, 0), at(u, 1), 1.05, 0.65), C.sandD, { lw: 0.3 });
    }
  }
  // Sort by ground/feet position, not sprite height or entity type. Keep foreground
  // props separate from the house so chickens can pass behind them and the villagers.
  const layers = [[groundY, () => drawHouse(c, cx, groundY, parts, t, custom)]];
  const houseW = 18 + (parts.has("extension") ? 14 : 0);
  if (parts.has("hut") && parts.has("palisade")) {
    layers.push([groundY + 5, () => drawPalisade(c, cx - houseW / 2 - 6, cx + houseW / 2 + 6, groundY + 5, parts.has("door") ? cx : null)]);
  }
  if (parts.has("hut") && parts.has("well")) {
    layers.push([groundY + 12, () => drawWell(c, cx + houseW * 0.25, groundY + 12)]);
    layers.push([groundY + 12.5, () => standingViking(c, cx + houseW * 0.25 + 5.5, groundY + 12.5, 0.62, t, { ch: crew(1, custom) })]);
  }
  const addChicken = (x, y, range, speed, phase, s = 1) => {
    layers.push([y, () => chicken(c, x, y, range, speed, phase, t, s)]);
  };
  // chickens bring life to the village as it grows
  if (parts.has("door")) addChicken(cx + 10, groundY + 9, 5, 0.5, 0);
  if (parts.has("barn")) {
    addChicken(cx - 20, groundY + 9, 4, 0.7, 1.5);
    addChicken(cx - 12, groundY + 13, 6, 0.4, 3);
  }
  if (parts.has("well")) {
    addChicken(cx + 20, groundY + 15, 7, 0.45, 2);
    for (let k = 1; k <= 3; k++) addChicken(cx + 20, groundY + 15.4, 7, 0.45, 2 - k * 0.42, 0.55);
  }
  layers.sort((a, b) => a[0] - b[0]);
  for (const [, draw] of layers) draw();
  if (hasJetty) pier(c, jx - 6, jx + 6, jy);
  if (boatParts.has("hull")) drawBoat(c, jx - 16, cy + 3 + Math.sin(t * 1.5) * 0.4, boatParts, t, { mini: true, noFleet: true, custom });
}

window.Art = { drawHarbor, drawVillage, standingViking, crew, sceneCrew, portrait, CONTAINER_PARTS, KUBE_PARTS };
