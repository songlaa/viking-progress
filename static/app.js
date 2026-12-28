// songlaa viking progress: trainee view (own boat and house) and teacher overview.
"use strict";

const PART_LABELS = {
  hull: "Hull", oars: "Oars", mast: "Mast", sail: "Sail", dragon: "Dragon head", shields: "Shields",
  longship: "Longship", crew: "Crew", stripes: "Striped sail", raven: "Raven banner",
  lookout: "Lookout", fleet: "Second ship", gold: "Golden trim",
  hut: "Hut", door: "Door and path", extension: "Longhouse", chimney: "Hearth fire",
  barn: "Storehouse", palisade: "Palisade", tower: "Watchtower", well: "Well", banner: "Banner",
};

const RANKS = {
  harbor: [[0, "Landlubber"], [1, "Deckhand"], [4, "Shipwright"], [8, "Sea jarl"]],
  village: [[0, "Wanderer"], [1, "Settler"], [3, "Farmer"], [6, "Chieftain"], [9, "Jarl of the isles"]],
};

const params = new URLSearchParams(location.search);
const isTeacherPage = location.pathname === "/teacher";
const hasLink = params.has("u") && params.has("t");
let view = params.get("view") || localStorage.getItem("viking-view") || "harbor";
let data = null;
const scenes = []; // {canvas, draw(ctx, t)}

function training(v) { return v === "harbor" ? "container" : "kubernetes"; }

function partsOf(progress, tr) {
  const parts = new Set();
  for (const c of data.checks) if (c.training === tr && progress.done[c.id]) parts.add(c.part);
  return parts;
}

function displayName(p) {
  return (p.custom && p.custom.player) || p.name || p.user;
}

// rank from the required milestones; the top rank of the harbor needs all bonus labs too
function rank(v, req, bonus, bonusTotal) {
  let title = "";
  for (const [min, t] of RANKS[v]) if (req >= min) title = t;
  if (v === "harbor" && req >= 8 && bonusTotal > 0 && bonus === bonusTotal) title = "Sea king";
  return title;
}

function counts(p, list) {
  const req = list.filter((c) => !c.optional), opt = list.filter((c) => c.optional);
  return {
    req: req.filter((c) => p.done[c.id]).length, reqTotal: req.length,
    bonus: opt.filter((c) => p.done[c.id]).length, bonusTotal: opt.length,
  };
}

function el(tag, attrs = {}, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") e.className = v;
    else if (k === "style") e.style.cssText = v;
    else e.setAttribute(k, v);
  }
  for (const ch of children) if (ch !== null && ch !== undefined) e.append(ch);
  return e;
}

// scenes are drawn in scene units (w x h) and scaled to the displayed size of the canvas
function sceneCanvas(w, h, draw) {
  const canvas = el("canvas", { width: w * 4, height: h * 4, style: `aspect-ratio:${w}/${h}` });
  scenes.push({ canvas, draw, w, h });
  return canvas;
}

function drawScene(v, w, h, progress) {
  return (ctx, t) => {
    const custom = progress.custom || {};
    if (v === "harbor") Art.drawHarbor(ctx, w, h, partsOf(progress, "container"), t, custom);
    else Art.drawVillage(ctx, w, h, partsOf(progress, "kubernetes"), partsOf(progress, "container"), t, custom);
  };
}

function renderTrainee(p) {
  const tr = training(view);
  const list = data.checks.filter((c) => c.training === tr);
  const n = counts(p, list);
  const next = list.find((c) => !c.optional && !p.done[c.id]) || list.find((c) => !p.done[c.id]);
  const item = (c) => {
    const isDone = !!p.done[c.id];
    const cls = isDone ? "done" : c === next ? "next" : "";
    return el("li", { class: cls },
      el("span", { class: "mark" }, isDone ? "\u2714" : c === next ? "\u25B6" : "\u00B7"),
      el("span", {}, c.lab,
        el("span", { class: "part" }, "\u2192 " + PART_LABELS[c.part]),
        !isDone && c === next ? el("span", { class: "hint" }, "Next: " + c.hint) : null));
  };
  const required = list.filter((c) => !c.optional), optional = list.filter((c) => c.optional);
  const title = view === "harbor" ? "Your boat" : "Your house";
  const custom = p.custom || {};
  const crewCards = Art.sceneCrew(view, partsOf(p, tr)).map((id) => {
    const ch = Art.crew(id, custom);
    return el("figure", { class: "member" },
      sceneCanvas(30, 36, (ctx, t) => Art.portrait(ctx, 30, 36, id, t, custom)),
      el("figcaption", {}, ch.name, el("small", {}, ch.role)));
  });
  return el("div", { class: "trainee" },
    el("div", {},
      el("div", { class: "scene" }, sceneCanvas(160, 90, drawScene(view, 160, 90, p))),
      el("h3", { class: "bonus" }, view === "harbor" ? "Your crew" : "Your villagers"),
      el("div", { class: "crew" }, ...crewCards)),
    el("div", { class: "box" },
      el("h2", {}, `${title} \u00B7 ${displayName(p)}`),
      p.custom && p.custom.boat && view === "harbor" ? el("div", {}, `\u26F5 ${p.custom.boat}`) : null,
      el("div", { class: "rank" }, rank(view, n.req, n.bonus, n.bonusTotal)),
      el("div", {}, `${n.req} of ${n.reqTotal} milestones` + (n.bonusTotal ? ` \u00B7 ${n.bonus} of ${n.bonusTotal} bonus` : "")),
      el("div", { class: "bar" }, el("div", { style: `width:${(100 * n.req) / n.reqTotal}%` })),
      el("ul", { class: "labs" }, ...required.map(item)),
      optional.length ? el("h3", { class: "bonus" }, "Bonus (optional labs)") : null,
      optional.length ? el("ul", { class: "labs" }, ...optional.map(item)) : null));
}

function renderTeacher() {
  const tr = training(view);
  const list = data.checks.filter((c) => c.training === tr);
  const n = data.trainees.length;
  const summary = el("div", { class: "summary" }, ...list.map((c) => {
    const count = data.trainees.filter((p) => p.done[c.id]).length;
    return el("div", { class: "row" },
      el("span", {}, c.lab + (c.optional ? " (optional)" : "")), el("span", { style: "text-align:right" }, `${count}/${n}`),
      el("div", { class: "mini" }, el("div", { style: `width:${n ? (100 * count) / n : 0}%` })));
  }));
  const tiles = data.trainees.map((p) => {
    const k = counts(p, list);
    const link = (data.links && data.links[p.user]) ? data.links[p.user] + `&view=${view}` : "#";
    return el("div", { class: "box tile" },
      el("a", { href: link, target: "_blank", rel: "noopener", title: "open the trainee view" },
        sceneCanvas(112, 63, drawScene(view, 112, 63, p)),
        el("div", { class: "label" },
          el("span", { class: "who" }, displayName(p), el("small", {}, `${p.user} \u00B7 ${rank(view, k.req, k.bonus, k.bonusTotal)}`)),
          el("span", {}, `${k.req}/${k.reqTotal}` + (k.bonus ? ` +${k.bonus}` : "")))),
      p.error ? el("div", { class: "err" }, p.error) : null);
  });
  return el("div", {},
    el("div", { class: "box" }, el("h2", {}, `${view === "harbor" ? "Harbor" : "Village"} \u00B7 ${n} trainees`), summary),
    n ? el("div", { class: "grid" }, ...tiles) : el("p", {}, "No trainees found yet."));
}

function render() {
  scenes.length = 0;
  document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("active", b.dataset.view === view));
  const app = document.getElementById("app");
  app.replaceChildren(data.teacher ? renderTeacher() : renderTrainee(data.trainees[0]));
}

// celebrate parts that appeared since the last visit
function celebrate(p) {
  const key = `viking-parts-${p.user}`;
  const seen = new Set(JSON.parse(localStorage.getItem(key) || "[]"));
  const now = data.checks.filter((c) => p.done[c.id]).map((c) => c.part);
  const fresh = now.filter((x) => !seen.has(x));
  localStorage.setItem(key, JSON.stringify(now));
  if (seen.size === 0 && now.length > 0 && !localStorage.getItem(key + "-init")) {
    localStorage.setItem(key + "-init", "1");
    return;
  }
  if (fresh.length) {
    const toast = document.getElementById("toast");
    toast.textContent = "\u2728 New: " + fresh.map((x) => PART_LABELS[x]).join(", ") + "!";
    toast.classList.remove("hidden");
    setTimeout(() => toast.classList.add("hidden"), 6000);
  }
}

async function load() {
  const q = isTeacherPage && !hasLink ? "" : `?u=${encodeURIComponent(params.get("u") || "")}&t=${encodeURIComponent(params.get("t") || "")}`;
  const res = await fetch("/api/progress" + q, { credentials: "same-origin" });
  if (!res.ok) {
    if (isTeacherPage && !hasLink) {
      const input = el("input", { type: "password", name: "token", placeholder: "Teacher token", autocomplete: "current-password", required: "" });
      document.getElementById("app").replaceChildren(el("form", { class: "box login", method: "GET", action: "/teacher" },
        el("h2", {}, "Teacher overview"),
        el("p", {}, "Enter the teacher token from teacher.md."),
        input,
        el("button", { type: "submit", class: "tab" }, "Open")));
      input.focus();
    } else {
      document.getElementById("app").replaceChildren(el("p", { class: "box" },
        "Please open your personal link from the welcome page."));
    }
    return false;
  }
  data = await res.json();
  if (!data.teacher && data.trainees[0]) celebrate(data.trainees[0]);
  render();
  return true;
}

function animate(ms) {
  const t = ms / 1000;
  for (const s of scenes) {
    const k = Math.max(1, (s.canvas.clientWidth * (window.devicePixelRatio || 1)) / s.w);
    const width = Math.round(s.w * k), height = Math.round(s.h * k);
    if (s.canvas.width !== width || s.canvas.height !== height) {
      s.canvas.width = width;
      s.canvas.height = height;
    }
    const ctx = s.canvas.getContext("2d");
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.setTransform(width / s.w, 0, 0, height / s.h, 0, 0);
    s.draw(ctx, t);
  }
  setTimeout(() => requestAnimationFrame(animate), 50);
}

document.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => {
  view = b.dataset.view;
  localStorage.setItem("viking-view", view);
  if (data) render();
}));

load().then((ok) => {
  if (ok) setInterval(load, 20000);
  requestAnimationFrame(animate);
});
