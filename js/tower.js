if (typeof screens !== "undefined" && !screens.includes("td-screen")) screens.push("td-screen");

const TD = { W: 800, H: 480, T: 40, COLS: 20, ROWS: 12, BASE_HP: 20, WAVES: 10, GOLD: 60, TRIES: 5, BEST: "towerDefenseBest" };

const TD_ROUTE = [[0, 2], [15, 2], [15, 5], [3, 5], [3, 8], [16, 8], [16, 10], [19, 10]];

const TOWERS = {
  arrow:  { name: "ARROW",  icon: "🏹", cost: 50,  range: 120, dmg: 11, rate: 0.55, color: "#8bdc8b", info: "Fast and cheap" },
  cannon: { name: "CANNON", icon: "💣", cost: 100, range: 105, dmg: 34, rate: 1.5,  splash: 52, color: "#e0a050", info: "Splash damage" },
  frost:  { name: "FROST",  icon: "❄️", cost: 80,  range: 100, dmg: 4,  rate: 0.8,  slow: 0.5, slowT: 1.6, color: "#7ad0ff", info: "Slows enemies" },
  sniper: { name: "SNIPER", icon: "🎯", cost: 140, range: 240, dmg: 70, rate: 2.2,  color: "#ee7a94", info: "Long range, big hit" }
};
const TOWER_MAX_LEVEL = 3;

const ABILITIES = {
  freeze: { icon: "❄️", name: "FREEZE",    cost: 80,  unlock: 2, cd: 25, info: "Freeze every enemy for 3 seconds" },
  repair: { icon: "❤️", name: "REPAIR",    cost: 100, unlock: 3, cd: 20, info: "Restore 5 base health" },
  strike: { icon: "☄️", name: "AIRSTRIKE", cost: 120, unlock: 4, cd: 30, info: "Hit every enemy for 60 damage" }
};

const ENEMIES = {
  grunt:    { hp: 48,   speed: 56, dmg: 1, size: 11, color: "#d9663f" },
  runner:   { hp: 30,   speed: 100, dmg: 1, size: 9,  color: "#e3c04a" },
  tank:     { hp: 210,  speed: 36, dmg: 3, size: 14, color: "#6a7fd0" },
  miniboss: { hp: 1100, speed: 32, dmg: 6, size: 18, color: "#8a6fc0", crown: true },
  boss:     { hp: 4200, speed: 30, dmg: 12, size: 22, color: "#b3374a", crown: true }
};

const tdPts = [{ x: -20, y: TD_ROUTE[0][1] * TD.T + TD.T / 2 }].concat(TD_ROUTE.map(([c, r]) => ({ x: c * TD.T + TD.T / 2, y: r * TD.T + TD.T / 2 })));
const tdSegs = [];
let tdPathLen = 0;
for (let i = 1; i < tdPts.length; i++) {
  const a = tdPts[i - 1], b = tdPts[i], len = Math.hypot(b.x - a.x, b.y - a.y);
  tdSegs.push({ a, b, len, start: tdPathLen });
  tdPathLen += len;
}
const tdPathCells = new Set();
for (let i = 1; i < TD_ROUTE.length; i++) {
  const [c1, r1] = TD_ROUTE[i - 1], [c2, r2] = TD_ROUTE[i];
  for (let c = Math.min(c1, c2); c <= Math.max(c1, c2); c++) for (let r = Math.min(r1, r2); r <= Math.max(r1, r2); r++) tdPathCells.add(c + "," + r);
}
const TD_BASE_CELL = TD_ROUTE[TD_ROUTE.length - 1];
function tdPosAt(d) {
  const s = tdSegs.find(seg => d <= seg.start + seg.len) || tdSegs[tdSegs.length - 1];
  const k = Math.max(0, Math.min(1, (d - s.start) / s.len));
  return { x: s.a.x + (s.b.x - s.a.x) * k, y: s.a.y + (s.b.y - s.a.y) * k };
}

const tdCanvas = $("td-canvas");
const tdCtx = tdCanvas.getContext("2d");
let td = null, tdRaf = 0, tdLast = 0, tdNextTimer = 0;
const tdBg = tdMakeBackground();

function tdBest() { try { return Number(localStorage.getItem(TD.BEST)) || 0; } catch { return 0; } }

function tdNewRun(cat) {
  return {
    state: "ready", cat: cat || "all", t: 0, wave: 0, baseHp: TD.BASE_HP, gold: TD.GOLD,
    enemies: [], towers: [], shots: [], fx: [], spawnList: [], spawnT: 0, spawnGap: 0.9, speed: 1,
    selBuild: null, selTower: null, hover: null, banner: null, cd: {},
    tries: TD.TRIES, used: new Set(), q: null, qDone: false, qCorrect: 0, qTotal: 0, streak: 0, bestStreak: 0, missed: [],
    kills: 0, cleared: 0, uid: 0
  };
}

function tdMakeWave(n) {
  const list = [];
  const runners = n >= 2 ? n + 1 : 0, tanks = n >= 3 ? Math.floor(n * 0.7) : 0;
  for (let i = 0; i < 6 + 3 * n; i++) list.push("grunt");
  for (let i = 0; i < runners; i++) list.push("runner");
  for (let i = 0; i < tanks; i++) list.push("tank");
  const mixed = shuffle(list);
  if (n === 5) mixed.splice(Math.floor(mixed.length * 0.6), 0, "miniboss");
  if (n === TD.WAVES) mixed.splice(Math.floor(mixed.length * 0.75), 0, "boss");
  return mixed;
}
function tdSpawn(type) {
  const def = ENEMIES[type], mul = (type === "boss" || type === "miniboss") ? 1 : 1 + 0.35 * (td.wave - 1);
  const hp = Math.round(def.hp * mul);
  td.enemies.push({ id: ++td.uid, type, hp, max: hp, d: 0, slow: 0, slowF: 0, freeze: 0, dead: false, ...{ size: def.size, color: def.color, dmg: def.dmg, speed: def.speed, crown: !!def.crown } });
}
function tdStartWave() {
  if (!td || td.state !== "build") return;
  td.wave++;
  td.spawnList = tdMakeWave(td.wave);
  td.spawnGap = Math.max(0.35, 0.85 - 0.05 * td.wave);
  td.spawnT = 0.3;
  td.state = "wave";
  td.banner = { text: td.wave === TD.WAVES ? "FINAL WAVE!" : `WAVE ${td.wave}`, sub: td.wave === TD.WAVES ? "Here comes the boss" : "Enemies incoming", t: 2.2 };
  sfx.combo();
  tdBuildUi();
}

function tdStats(t) {
  const d = TOWERS[t.type], l = t.lvl;
  return { range: d.range * (1 + 0.08 * (l - 1)), dmg: d.dmg * (1 + 0.5 * (l - 1)), rate: d.rate * (1 - 0.1 * (l - 1)), splash: d.splash, slow: d.slow, slowT: d.slowT };
}
function tdUpgradeCost(t) { return Math.round(TOWERS[t.type].cost * (t.lvl === 1 ? 0.7 : 1.0)); }
function tdSellValue(t) { return Math.round(t.spent * 0.6); }
function tdBuildable(c, r) {
  if (c < 0 || r < 0 || c >= TD.COLS || r >= TD.ROWS) return false;
  if (tdPathCells.has(c + "," + r)) return false;
  return !td.towers.some(t => t.c === c && t.r === r);
}
function tdPlace(c, r) {
  const def = TOWERS[td.selBuild];
  if (!def || !tdBuildable(c, r)) return;
  if (td.gold < def.cost) { toast("Not enough coins. Answer a question to earn more!"); return; }
  td.gold -= def.cost;
  const tower = { id: ++td.uid, type: td.selBuild, c, r, x: c * TD.T + TD.T / 2, y: r * TD.T + TD.T / 2, lvl: 1, cd: 0.2, spent: def.cost, ang: 0 };
  td.towers.push(tower);
  td.selTower = tower;
  td.fx.push({ kind: "ring", x: tower.x, y: tower.y, r: 6, max: 28, life: 0.35, color: def.color });
  sfx.correct();
  if (td.gold < def.cost) td.selBuild = null;
  tdBuildUi();
}
function tdUpgrade() {
  const t = td.selTower;
  if (!t || t.lvl >= TOWER_MAX_LEVEL) return;
  const cost = tdUpgradeCost(t);
  if (td.gold < cost) { toast("Not enough coins to upgrade."); return; }
  td.gold -= cost; t.spent += cost; t.lvl++;
  td.fx.push({ kind: "ring", x: t.x, y: t.y, r: 8, max: 36, life: 0.4, color: "#ffd166" });
  sfx.combo();
  tdBuildUi();
}
function tdSell() {
  const t = td.selTower;
  if (!t) return;
  td.gold += tdSellValue(t);
  td.towers = td.towers.filter(x => x !== t);
  td.selTower = null;
  sfx.click();
  tdBuildUi();
}

function tdUseAbility(id) {
  const a = ABILITIES[id];
  if (!td || !["build", "wave"].includes(td.state)) return;
  if (td.wave < a.unlock) { toast(`${a.name} unlocks at wave ${a.unlock}.`); return; }
  if ((td.cd[id] || 0) > 0) { toast(`${a.name} is recharging.`); return; }
  if (td.gold < a.cost) { toast("Not enough coins."); return; }
  if (id === "repair" && td.baseHp >= TD.BASE_HP) { toast("Your base is already at full health."); return; }
  td.gold -= a.cost; td.cd[id] = a.cd;
  if (id === "freeze") { td.enemies.forEach(e => { e.freeze = 3; }); td.fx.push({ kind: "flash", life: 0.5, color: "#7ad0ff" }); }
  if (id === "strike") { td.enemies.forEach(e => { tdHit(e, 60); td.fx.push({ kind: "ring", x: e.x || 0, y: e.y || 0, r: 6, max: 40, life: 0.4, color: "#ff9f4a" }); }); td.fx.push({ kind: "flash", life: 0.5, color: "#ff9f4a" }); }
  if (id === "repair") { td.baseHp = Math.min(TD.BASE_HP, td.baseHp + 5); td.fx.push({ kind: "flash", life: 0.5, color: "#78d68b" }); }
  sfx.win();
  tdBuildUi();
}

function tdHit(e, dmg) {
  if (e.dead) return;
  e.hp -= dmg;
  if (e.hp <= 0) {
    e.dead = true; td.kills++;
    const p = tdPosAt(e.d);
    td.fx.push({ kind: "ring", x: p.x, y: p.y, r: 4, max: 18, life: 0.3, color: e.color });
  }
}
function tdUpdate(dt) {
  td.t += dt;
  if (td.banner) { td.banner.t -= dt; if (td.banner.t <= 0) td.banner = null; }
  Object.keys(td.cd).forEach(k => { if (td.cd[k] > 0) td.cd[k] = Math.max(0, td.cd[k] - dt); });

  if (td.state === "wave") {
    td.spawnT -= dt;
    while (td.spawnList.length && td.spawnT <= 0) { tdSpawn(td.spawnList.shift()); td.spawnT += td.spawnGap; }
  }

  td.enemies.forEach(e => {
    if (e.dead) return;
    if (e.freeze > 0) e.freeze -= dt;
    if (e.slow > 0) e.slow -= dt;
    const f = e.freeze > 0 ? 0 : (e.slow > 0 ? 1 - e.slowF : 1);
    e.d += e.speed * f * dt;
    const p = tdPosAt(e.d); e.x = p.x; e.y = p.y;
    if (e.d >= tdPathLen) {
      e.dead = true; td.baseHp -= e.dmg;
      td.fx.push({ kind: "flash", life: 0.3, color: "#ff5a5a" });
      sfx.wrong();
    }
  });

  td.towers.forEach(t => {
    t.cd -= dt;
    if (t.cd > 0) return;
    const s = tdStats(t);
    let target = null;
    td.enemies.forEach(e => {
      if (e.dead || e.x === undefined) return;
      if (Math.hypot(e.x - t.x, e.y - t.y) <= s.range && (!target || e.d > target.d)) target = e;
    });
    if (!target) return;
    t.cd = s.rate;
    t.ang = Math.atan2(target.y - t.y, target.x - t.x);
    td.shots.push({ x: t.x, y: t.y, target, lx: target.x, ly: target.y, dmg: s.dmg, splash: s.splash, slow: s.slow, slowT: s.slowT, color: TOWERS[t.type].color, speed: t.type === "sniper" ? 700 : 380 });
  });

  td.shots.forEach(s => {
    if (!s.target.dead) { s.lx = s.target.x; s.ly = s.target.y; }
    const dx = s.lx - s.x, dy = s.ly - s.y, dist = Math.hypot(dx, dy), step = s.speed * dt;
    if (dist <= step + 4) {
      s.done = true;
      if (s.splash) {
        td.enemies.forEach(e => { if (!e.dead && e.x !== undefined && Math.hypot(e.x - s.lx, e.y - s.ly) <= s.splash) tdHit(e, s.dmg); });
        td.fx.push({ kind: "ring", x: s.lx, y: s.ly, r: 8, max: s.splash, life: 0.3, color: "#ffb35a" });
      } else if (!s.target.dead) {
        tdHit(s.target, s.dmg);
        if (s.slow) { s.target.slow = s.slowT; s.target.slowF = s.slow; }
      }
    } else { s.x += dx / dist * step; s.y += dy / dist * step; }
  });
  td.shots = td.shots.filter(s => !s.done);
  td.enemies = td.enemies.filter(e => !e.dead);

  td.fx.forEach(f => { f.life -= dt; if (f.kind === "ring") f.r += (f.max - f.r) * Math.min(1, dt * 12); });
  td.fx = td.fx.filter(f => f.life > 0);

  if (td.baseHp <= 0) { td.baseHp = 0; tdEnd(false); return; }
  if (td.state === "wave" && !td.spawnList.length && !td.enemies.length) {
    td.cleared = td.wave;
    if (td.wave >= TD.WAVES) { tdEnd(true); return; }
    const bonus = 20 + 5 * td.wave;
    td.gold += bonus; td.state = "build";
    td.tries = TD.TRIES;
    if (!td.q || td.qDone) tdNextQuestion(); else tdTriesLabel();
    td.banner = { text: `WAVE ${td.wave} CLEARED`, sub: `+${bonus} bonus coins`, t: 2.4 };
    sfx.levelUp();
    tdBuildUi();
  }
}

function tdTriesLabel() {
  const n = document.querySelector("#td-qpanel .td-tries");
  if (n && td) n.textContent = `TRIES ${td.tries}/${TD.TRIES}`;
}
function tdReward(q) { return 20 + Math.round((q.xp || 100) / 25); }
function tdPool() {
  const ok = q => q.type !== "matching" && (td.cat === "all" || q.cat === td.cat);
  return bank.questions.filter(ok);
}
function tdPick() {
  const pool = tdPool();
  let fresh = pool.filter(q => !td.used.has(q.uid));
  if (!fresh.length) { td.used.clear(); fresh = pool; }
  if (!fresh.length) return null;
  fresh.sort((a, b) => priority(b) - priority(a));
  const q = fresh[Math.floor(Math.random() * Math.min(8, fresh.length))];
  td.used.add(q.uid);
  return q;
}
function tdNextQuestion() {
  clearTimeout(tdNextTimer);
  if (!td || td.state === "won" || td.state === "lost") return;
  const panel = $("td-qpanel");
  panel.innerHTML = "";
  if (td.tries <= 0) {
    td.q = null; td.qDone = true;
    const lock = el("div", "td-locked");
    lock.append(el("h2", "td-qtext", "🔒 NO TRIES LEFT"),
      el("p", null, td.state === "wave" ? "You used all " + TD.TRIES + " question tries. Survive this wave to get " + TD.TRIES + " more." : "You used all " + TD.TRIES + " question tries. Start the next wave and clear it to get " + TD.TRIES + " more."));
    panel.appendChild(lock);
    return;
  }
  const q = tdPick();
  td.q = q; td.qDone = false;
  if (!q) { panel.appendChild(el("p", null, "No questions in this topic yet. Add some in EDIT QUESTIONS.")); return; }
  const cat = getCategory(q.cat);
  const meta = el("div", "question-meta");
  meta.append(el("span", "review-tag", `${cat ? cat.name : "MIX"} · ${labelFor(q)}`), el("span", null, `+${tdReward(q)} 🪙`), el("span", "td-tries", ""));
  tdTriesLabel();
  const text = el("h2", "td-qtext" + (q.question.length > 90 ? " long" : ""), q.question);
  panel.append(meta, text);
  if (q.image) {
    const wrap = el("div", "question-image-wrap"), img = el("img", "question-image");
    img.src = q.image; img.alt = "Question picture"; wrap.appendChild(img); panel.appendChild(wrap);
  }
  const area = el("div", "answer-area" + (q.image ? " letters" : "")); area.id = "td-answers";
  if (q.type === "identification") {
    const input = document.createElement("input");
    input.className = "answer-input"; input.id = "td-ident"; input.type = "text"; input.autocomplete = "off"; input.placeholder = "Type your answer...";
    input.addEventListener("keydown", e => { if (e.key === "Enter") tdAnswer(); });
    const go = el("button", "btn btn-primary", "SUBMIT →"); go.type = "button"; go.addEventListener("click", () => tdAnswer());
    area.append(input, go);
  } else {
    const options = q.type === "multiple" ? shuffleOptions(q) : shuffle(q.options);
    options.forEach((option, i) => {
      const b = el("button", "answer-option"); b.type = "button"; b.dataset.value = option;
      b.append(el("span", "key", String(i + 1)), el("span", "label", option));
      b.addEventListener("click", () => tdAnswer(option));
      area.appendChild(b);
    });
  }
  const fb = el("div", "feedback hidden"); fb.id = "td-feedback";
  const next = el("button", "btn btn-primary hidden", "CONTINUE → (ENTER)"); next.id = "td-continue"; next.type = "button";
  next.addEventListener("click", tdNextQuestion);
  panel.append(area, fb, next);
}
function tdAnswer(ans) {
  if (!td || !td.q || td.qDone || ["won", "lost", "ready"].includes(td.state)) return;
  const q = td.q;
  let value = ans;
  if (q.type === "identification" && ans === undefined) value = $("td-ident").value;
  if (String(value).trim() === "") { toast("Type an answer first!"); return; }
  td.qDone = true; td.qTotal++; td.tries = Math.max(0, td.tries - 1); tdTriesLabel();
  const ok = isCorrect(q, value);
  recordStat(q, ok);
  $("td-answers").querySelectorAll(".answer-option").forEach(b => {
    b.disabled = true;
    if (b.dataset.value === q.answer) b.classList.add("correct");
    else if (value === b.dataset.value) b.classList.add("incorrect");
  });
  const input = $("td-ident"); if (input) input.disabled = true;
  const fb = $("td-feedback");
  fb.classList.remove("hidden");
  if (ok) {
    td.streak++; td.qCorrect++; td.bestStreak = Math.max(td.bestStreak, td.streak);
    const gain = tdReward(q) + Math.min(3, td.streak - 1) * 8;
    td.gold += gain;
    fb.className = "feedback good";
    fb.textContent = `✓ Correct! +${gain} 🪙${td.streak >= 2 ? ` (🔥 streak x${td.streak})` : ""}. ${q.explanation || ""}`;
    sfx.correct();
    tdNextTimer = setTimeout(tdNextQuestion, q.explanation ? 2400 : 1200);
  } else {
    td.streak = 0;
    td.missed.push({ question: q.question, answer: formatCorrectAnswer(q) });
    fb.className = "feedback bad";
    fb.textContent = `✗ Not quite. Answer: ${formatCorrectAnswer(q)}. ${q.explanation || ""}`;
    sfx.wrong();
    $("td-continue").classList.remove("hidden");
  }
}

function tdEnd(won) {
  td.state = won ? "won" : "lost";
  clearTimeout(tdNextTimer);
  won ? sfx.win() : sfx.lose();
  const prevBest = tdBest(), reached = won ? TD.WAVES : Math.max(td.cleared, td.wave - 1);
  if (reached > prevBest) { try { localStorage.setItem(TD.BEST, String(reached)); } catch {  } }
  const xp = td.qCorrect * 60 + td.cleared * 40 + (won ? 300 : 0);
  const coins = td.cleared * 8 + (won ? 80 : 0);
  const before = save.level;
  save.xp += xp; save.coins += coins; save.level = levelFor(save.xp);
  persistSave();
  if (save.level > before) sfx.levelUp();
  $("td-best").textContent = `BEST WAVE ${Math.max(reached, prevBest)}`;
  $("td-qpanel").innerHTML = "";
  $("td-qpanel").appendChild(el("p", null, won ? "The kingdom is safe! 🏰" : "The base has fallen. Review the answers below and try again."));
  tdOverlay(box => {
    const stats = el("div", "result-stats");
    [["WAVES", `${td.cleared}/${TD.WAVES}`], ["CORRECT", `${td.qCorrect}/${td.qTotal}`], ["BEST STREAK", td.bestStreak], ["KILLS", td.kills]].forEach(([k, v]) => {
      const c = el("div", "result-card"); c.append(el("span", null, k), el("b", null, String(v))); stats.appendChild(c);
    });
    box.append(el("h2", null, won ? "🏆 VICTORY!" : "💥 BASE DESTROYED"), stats,
      el("p", null, `Earned +${xp} XP and +${coins} coins for your main adventure.`));
    if (td.missed.length) {
      box.appendChild(el("h3", null, "📖 Review these"));
      td.missed.slice(0, 6).forEach(m => box.appendChild(el("p", "mistake-item", `${m.question} → ${m.answer}`)));
    }
    const row = el("div", "button-row centered");
    row.append(tdButton("↻ PLAY AGAIN", "btn-primary", () => tdOpenStart(td.cat)), tdButton("MODE SELECT", "btn-secondary", () => showScreen("mode-screen")));
    box.appendChild(row);
  });
}

function tdOverlay(build) {
  const ov = $("td-overlay");
  ov.innerHTML = "";
  const box = el("div", "mm-box panel");
  build(box);
  ov.appendChild(box);
  ov.classList.remove("hidden");
}
function tdButton(label, cls, fn) {
  const b = el("button", "btn " + cls, label); b.type = "button"; b.addEventListener("click", fn); return b;
}
function tdOpenStart(cat) {
  clearTimeout(tdNextTimer);
  td = tdNewRun(cat);
  $("td-qpanel").innerHTML = "";
  tdBuildUi();
  tdOverlay(box => {
    box.appendChild(el("h2", null, "🗼 TOWER DEFENSE"));
    box.appendChild(el("p", null, "Monsters march toward your base. Answer questions to earn coins, build towers on the grass, and survive all 10 waves!"));
    const how = el("div", "td-how");
    ["❓ Correct answers = coins (only " + TD.TRIES + " question tries per wave)", "🏹 Coins buy and upgrade towers", "▶ Start each wave when you are ready", "⭐ Abilities unlock as you reach new waves"].forEach(t => how.appendChild(el("p", null, t)));
    box.appendChild(how);
    box.appendChild(el("h3", null, "Question topic"));
    const chips = el("div", "td-chips");
    const options = [["all", "🎲 ALL"], ...sortedCategories().filter(c => questionsOf(c.id).some(q => q.type !== "matching")).map(c => [c.id, `${c.icon || "📚"} ${c.name}`])];
    options.forEach(([id, label]) => {
      const b = el("button", "td-chip" + (id === td.cat ? " on" : ""), label); b.type = "button";
      b.addEventListener("click", () => { td.cat = id; chips.querySelectorAll(".td-chip").forEach(x => x.classList.toggle("on", x === b)); sfx.click(); });
      chips.appendChild(b);
    });
    box.appendChild(chips);
    const row = el("div", "button-row centered");
    row.append(tdButton("▶ BEGIN", "btn-primary", tdBegin), tdButton("← BACK", "btn-secondary", () => showScreen("mode-screen")));
    box.appendChild(row);
  });
}
function tdBegin() {
  if (!tdPool().length) { toast("That topic has no questions yet."); return; }
  $("td-overlay").classList.add("hidden");
  td.state = "build";
  td.banner = { text: "BUILD YOUR DEFENSES", sub: "Answer questions to earn coins, then start the wave", t: 3 };
  sfx.click();
  tdBuildUi();
  tdNextQuestion();
}

function tdBuildUi() {
  const bar = $("td-towers");
  bar.innerHTML = "";
  Object.entries(TOWERS).forEach(([id, d]) => {
    const b = el("button", "td-tbtn" + (td.selBuild === id ? " on" : ""));
    b.type = "button"; b.dataset.id = id; b.title = d.info;
    b.append(el("span", "td-ticon", d.icon), el("b", null, d.name), el("small", null, `🪙 ${d.cost}`));
    b.addEventListener("click", () => { td.selBuild = td.selBuild === id ? null : id; td.selTower = null; tdBuildUi(); });
    bar.appendChild(b);
  });
  const ab = $("td-abilities");
  ab.innerHTML = "";
  Object.entries(ABILITIES).forEach(([id, a]) => {
    const b = el("button", "td-abtn"); b.type = "button"; b.dataset.id = id; b.title = a.info;
    b.append(el("span", "td-ticon", a.icon), el("b", null, a.name), el("small", null, ""));
    b.addEventListener("click", () => tdUseAbility(id));
    ab.appendChild(b);
  });
  const sel = $("td-selected");
  sel.innerHTML = "";
  const t = td.selTower;
  sel.classList.toggle("hidden", !t);
  if (t) {
    const d = TOWERS[t.type], s = tdStats(t);
    const title = el("div", "td-seltitle");
    title.append(el("b", null, `${d.icon} ${d.name} · LEVEL ${t.lvl}`), el("small", null, `Damage ${Math.round(s.dmg)} · Range ${Math.round(s.range)} · Shots/sec ${(1 / s.rate).toFixed(1)}`));
    const up = el("button", "btn btn-small btn-primary", t.lvl >= TOWER_MAX_LEVEL ? "MAX LEVEL" : `⬆ UPGRADE · 🪙 ${tdUpgradeCost(t)}`);
    up.type = "button"; up.id = "td-upgrade"; up.disabled = t.lvl >= TOWER_MAX_LEVEL; up.addEventListener("click", tdUpgrade);
    const sell = el("button", "btn btn-small btn-secondary", `SELL · 🪙 ${tdSellValue(t)}`);
    sell.type = "button"; sell.addEventListener("click", tdSell);
    sel.append(title, up, sell);
  }
  const start = $("td-start");
  start.disabled = td.state !== "build";
  start.textContent = td.state === "wave" ? `WAVE ${td.wave} IN PROGRESS...` : (td.wave >= TD.WAVES ? "ALL WAVES DONE" : `▶ START WAVE ${td.wave + 1}`);
  tdRefreshUi();
}

function tdRefreshUi() {
  if (!td) return;
  $("td-towers").querySelectorAll(".td-tbtn").forEach(b => b.classList.toggle("poor", td.gold < TOWERS[b.dataset.id].cost));
  $("td-abilities").querySelectorAll(".td-abtn").forEach(b => {
    const a = ABILITIES[b.dataset.id], locked = td.wave < a.unlock, cd = td.cd[b.dataset.id] || 0;
    b.classList.toggle("locked", locked);
    b.classList.toggle("poor", !locked && (td.gold < a.cost || cd > 0));
    b.lastChild.textContent = locked ? `🔒 WAVE ${a.unlock}` : (cd > 0 ? `${Math.ceil(cd)}s` : `🪙 ${a.cost}`);
  });
  const up = $("td-upgrade");
  if (up && td.selTower && td.selTower.lvl < TOWER_MAX_LEVEL) up.classList.toggle("poor", td.gold < tdUpgradeCost(td.selTower));
}
function tdHud() {
  if (!td) return;
  $("td-hp").textContent = `♥ ${Math.max(0, td.baseHp)}`;
  $("td-gold").textContent = Math.floor(td.gold);
  $("td-wave").textContent = `${td.wave}/${TD.WAVES}`;
  $("td-streak").textContent = td.streak >= 2 ? `🔥 x${td.streak}` : "x0";
  $("td-left").textContent = td.enemies.length + td.spawnList.length;
  const f = $("td-basebar");
  f.style.width = `${Math.max(0, td.baseHp / TD.BASE_HP) * 100}%`;
  f.classList.toggle("low", td.baseHp <= 6);
  tdRefreshUi();
}

function tdMakeBackground() {
  const c = document.createElement("canvas");
  c.width = TD.W; c.height = TD.H;
  const g = c.getContext("2d");
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let r = 0; r < TD.ROWS; r++) for (let col = 0; col < TD.COLS; col++) {
    const path = tdPathCells.has(col + "," + r);
    g.fillStyle = path ? ((col + r) % 2 ? "#a8845a" : "#9b784f") : ((col + r) % 2 ? "#3f7a4b" : "#3a7044");
    g.fillRect(col * TD.T, r * TD.T, TD.T, TD.T);
    if (path) { g.fillStyle = "rgba(0,0,0,.12)"; g.fillRect(col * TD.T, r * TD.T + TD.T - 3, TD.T, 3); }
    else if (rnd() < 0.16) { g.fillStyle = rnd() < .5 ? "#2e5d3a" : "#d96c8e"; const s = rnd() < .5 ? 6 : 4; g.fillRect(col * TD.T + 6 + rnd() * 24, r * TD.T + 6 + rnd() * 24, s, s); }
  }
  return c;
}
function tdDraw() {
  const g = tdCtx;
  g.drawImage(tdBg, 0, 0);
  if (!td) return;

  g.font = "34px serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("🏰", TD_BASE_CELL[0] * TD.T + TD.T / 2, TD_BASE_CELL[1] * TD.T + TD.T / 2);

  if (td.hover && td.selBuild) {
    const { c, r } = td.hover, ok = tdBuildable(c, r), d = TOWERS[td.selBuild];
    g.fillStyle = ok ? "rgba(255,255,255,.22)" : "rgba(255,80,80,.3)";
    g.fillRect(c * TD.T, r * TD.T, TD.T, TD.T);
    if (ok) { g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 2; g.beginPath(); g.arc(c * TD.T + 20, r * TD.T + 20, d.range, 0, 7); g.stroke(); }
  }

  td.towers.forEach(t => {
    const sel = t === td.selTower;
    if (sel) { g.strokeStyle = "rgba(255,209,102,.8)"; g.lineWidth = 2; g.beginPath(); g.arc(t.x, t.y, tdStats(t).range, 0, 7); g.stroke(); }
    g.fillStyle = "#26364a"; g.fillRect(t.x - 17, t.y - 17, 34, 34);
    g.strokeStyle = sel ? "#ffd166" : TOWERS[t.type].color; g.lineWidth = 3; g.strokeRect(t.x - 17, t.y - 17, 34, 34);
    g.font = "22px serif"; g.fillStyle = "#fff"; g.fillText(TOWERS[t.type].icon, t.x, t.y + 1);
    g.fillStyle = "#ffd166";
    for (let i = 0; i < t.lvl; i++) g.fillRect(t.x - 14 + i * 8, t.y + 12, 6, 4);
  });

  td.enemies.forEach(e => {
    if (e.x === undefined) return;
    const s = e.size;
    g.fillStyle = "rgba(0,0,0,.28)"; g.beginPath(); g.ellipse(e.x, e.y + s, s, s * 0.4, 0, 0, 7); g.fill();
    g.fillStyle = e.color; g.fillRect(e.x - s, e.y - s, s * 2, s * 2);
    if (e.freeze > 0) { g.fillStyle = "rgba(160,225,255,.6)"; g.fillRect(e.x - s, e.y - s, s * 2, s * 2); }
    else if (e.slow > 0) { g.strokeStyle = "#7ad0ff"; g.lineWidth = 2; g.strokeRect(e.x - s, e.y - s, s * 2, s * 2); }
    g.fillStyle = "#fff"; g.fillRect(e.x - s * .55, e.y - s * .4, s * .38, s * .38); g.fillRect(e.x + s * .17, e.y - s * .4, s * .38, s * .38);
    g.fillStyle = "#111"; g.fillRect(e.x - s * .42, e.y - s * .3, s * .2, s * .2); g.fillRect(e.x + s * .3, e.y - s * .3, s * .2, s * .2);
    if (e.crown) { g.font = `${Math.round(s)}px serif`; g.fillText("👑", e.x, e.y - s - 6); }
    if (e.hp < e.max) {
      g.fillStyle = "#300"; g.fillRect(e.x - s, e.y - s - 7, s * 2, 4);
      g.fillStyle = "#78d68b"; g.fillRect(e.x - s, e.y - s - 7, s * 2 * Math.max(0, e.hp / e.max), 4);
    }
  });

  td.shots.forEach(s => { g.fillStyle = s.color; g.beginPath(); g.arc(s.x, s.y, s.splash ? 5 : 3, 0, 7); g.fill(); });

  td.fx.forEach(f => {
    if (f.kind === "ring") { g.strokeStyle = f.color; g.globalAlpha = Math.max(0, f.life * 3); g.lineWidth = 3; g.beginPath(); g.arc(f.x, f.y, f.r, 0, 7); g.stroke(); g.globalAlpha = 1; }
    if (f.kind === "flash") { g.fillStyle = f.color; g.globalAlpha = Math.max(0, f.life * .5); g.fillRect(0, 0, TD.W, TD.H); g.globalAlpha = 1; }
  });

  if (td.banner) {
    const a = Math.min(1, td.banner.t * 1.5);
    g.globalAlpha = a; g.fillStyle = "rgba(10,16,30,.7)"; g.fillRect(0, 190, TD.W, 100);
    g.fillStyle = "#ffd166"; g.font = "26px 'Press Start 2P', monospace"; g.fillText(td.banner.text, TD.W / 2, 224);
    g.fillStyle = "#f8f0d8"; g.font = "13px 'Press Start 2P', monospace"; g.fillText(td.banner.sub, TD.W / 2, 260);
    g.globalAlpha = 1;
  }
}

function tdOpen() {
  showScreen("td-screen");
  $("td-best").textContent = `BEST WAVE ${tdBest()}`;
  tdOpenStart("all");
  cancelAnimationFrame(tdRaf);
  tdLast = performance.now();
  tdRaf = requestAnimationFrame(tdLoop);
}
function towerStop() {
  cancelAnimationFrame(tdRaf);
  tdRaf = 0;
  clearTimeout(tdNextTimer);
}
function tdLoop(now) {
  tdRaf = requestAnimationFrame(tdLoop);
  const dt = Math.min(0.05, (now - tdLast) / 1000 || 0);
  tdLast = now;
  if (td && (td.state === "build" || td.state === "wave")) tdUpdate(dt * td.speed);
  tdDraw();
  tdHud();
}
function tdCell(e) {
  const r = tdCanvas.getBoundingClientRect();
  const x = (e.clientX - r.left) * TD.W / r.width, y = (e.clientY - r.top) * TD.H / r.height;
  return { c: Math.floor(x / TD.T), r: Math.floor(y / TD.T) };
}
tdCanvas.addEventListener("pointermove", e => { if (td) td.hover = tdCell(e); });
tdCanvas.addEventListener("pointerleave", () => { if (td) td.hover = null; });
tdCanvas.addEventListener("pointerdown", e => {
  if (!td || !["build", "wave"].includes(td.state)) return;
  const { c, r } = tdCell(e);
  td.hover = { c, r };
  const tower = td.towers.find(t => t.c === c && t.r === r);
  if (tower) { td.selTower = tower; td.selBuild = null; sfx.click(); tdBuildUi(); return; }
  if (td.selBuild && tdBuildable(c, r)) { tdPlace(c, r); return; }
  td.selTower = null;
  tdBuildUi();
});
$("td-start").addEventListener("click", tdStartWave);
$("td-speed").addEventListener("click", () => {
  if (!td) return;
  td.speed = td.speed === 1 ? 2 : 1;
  $("td-speed").textContent = `⏩ x${td.speed}`;
});
$("td-exit").addEventListener("click", () => {
  if (td && ["build", "wave"].includes(td.state) && !confirm("Leave this game? Your progress and rewards for it will be lost.")) return;
  showScreen("mode-screen");
});
$("mode-tower").addEventListener("click", () => { sfx.click(); tdOpen(); });
document.addEventListener("keydown", e => {
  if (!$("mode-screen").classList.contains("hidden") && $("modal").classList.contains("hidden")) {
    if (e.key === "3") $("mode-tower").click();
    return;
  }
  if ($("td-screen").classList.contains("hidden") || !td) return;
  const tag = (e.target.tagName || "").toLowerCase();
  if (tag === "input" || tag === "textarea" || tag === "select") return;
  if (e.key === "Escape") { td.selBuild = null; td.selTower = null; tdBuildUi(); return; }
  if (td.state === "build" && (e.key === " " || e.key.toLowerCase() === "w")) { e.preventDefault(); tdStartWave(); return; }
  if (/^[1-9]$/.test(e.key) && td.q && !td.qDone && td.state !== "ready") {
    const b = $("td-answers") && $("td-answers").querySelectorAll(".answer-option")[Number(e.key) - 1];
    if (b) b.click();
  } else if ((e.key === "Enter") && td.qDone && $("td-continue") && !$("td-continue").classList.contains("hidden")) tdNextQuestion();
});

window.TowerDefense = { state: () => td, step: dt => td && tdUpdate(dt), open: tdOpen };