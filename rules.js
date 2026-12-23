// 세 게임의 규칙(화면 없음). node 시험에서도 그대로 불러 씁니다.
(function (root) {
"use strict";
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const pick = (r, a) => a[Math.floor(r() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ───────── 트렁크 짐싣기 ───────── */
const GEAR = [
  { name: "랜턴", max: 1, color: "#f2b233", rows: ["x"] },
  { name: "코펠", max: 1, color: "#9fb1b8", rows: ["xx"] },
  { name: "의자", max: 2, color: "#e2703a", rows: ["xxx"] },
  { name: "폴대", max: 2, color: "#8a8fd1", rows: ["xxxx"] },
  { name: "화로대", max: 1, color: "#7d8790", rows: ["xx", "x."] },
  { name: "침낭", max: 2, color: "#5aa9c9", rows: ["xx", "xx"] },
  { name: "테이블", max: 1, color: "#c8935a", rows: ["xxx", "x.."] },
  { name: "매트", max: 1, color: "#79b06b", rows: ["xxx", "..x"] },
  { name: "타프", max: 1, color: "#d9a5b5", rows: ["xxx", ".x."] },
  { name: "버너", max: 1, color: "#d8574b", rows: ["xx.", ".xx"] },
  { name: "텐트", max: 1, color: "#3f8f6b", rows: ["xxx", "xx."] },
  { name: "쿨러", max: 1, color: "#4b7fd0", rows: ["xxx", "xxx"] },
];
const cellsOf = (rows) => rows.flatMap((r, y) => [...r].flatMap((c, x) => c === "x" ? [[x, y]] : []));
function turn(cells, n) {
  let c = cells;
  for (let i = 0; i < ((n % 4) + 4) % 4; i++) { const h = Math.max(...c.map((p) => p[1])); c = c.map(([x, y]) => [h - y, x]); }
  return c.slice().sort((a, b) => a[1] - b[1] || a[0] - b[0]);
}
function stageSpec(n) {
  if (n <= 3) return { w: 5, h: 4, arch: false, gap: 4 };
  if (n <= 8) return { w: 6, h: 4, arch: true, gap: 3 };
  if (n <= 15) return { w: 6, h: 5, arch: true, gap: 3 };
  if (n <= 24) return { w: 7, h: 5, arch: true, gap: 2 };
  return { w: 7, h: 6, arch: true, gap: 2 };
}
function makeTrunk(n) {
  const sp = stageSpec(n);
  for (let tryNo = 0; ; tryNo++) {
    const r = rng(n * 7919 + tryNo * 104729 + 17), { w, h } = sp;
    const wall = new Set(sp.arch ? [`0,${h - 1}`, `${w - 1},${h - 1}`] : []);   // 바퀴 자리
    const used = new Set(wall);
    for (let g = 0; g < sp.gap;) { const k = `${Math.floor(r() * w)},${Math.floor(r() * h)}`; if (!used.has(k)) { used.add(k); g++; } }
    const cnt = GEAR.map(() => 0), out = []; let nodes = 0;
    const fill = () => {
      if (++nodes > 3000) return false;
      let fx = -1, fy = -1;
      for (let y = 0; y < h && fx < 0; y++) for (let x = 0; x < w; x++) if (!used.has(`${x},${y}`)) { fx = x; fy = y; break; }
      if (fx < 0) return true;
      const opts = [];
      GEAR.forEach((g, i) => { if (cnt[i] < g.max) for (let q = 0; q < 4; q++) opts.push([i, q, r() + g.rows.join("").length * .06]); });
      opts.sort((a, b) => b[2] - a[2]);
      for (const [i, q] of opts) {
        const c = turn(cellsOf(GEAR[i].rows), q), ox = fx - c[0][0], oy = fy - c[0][1];
        const ks = c.map(([x, y]) => [x + ox, y + oy]);
        if (!ks.every(([x, y]) => x >= 0 && y >= 0 && x < w && y < h && !used.has(`${x},${y}`))) continue;
        ks.forEach(([x, y]) => used.add(`${x},${y}`)); cnt[i]++; out.push({ gear: i, sol: { x: ox, y: oy, rot: q } });
        if (fill()) return true;
        ks.forEach(([x, y]) => used.delete(`${x},${y}`)); cnt[i]--; out.pop();
      }
      return false;
    };
    if (!fill()) continue;
    const items = out.map((o) => ({ ...o, k: r() })).sort((a, b) => a.k - b.k)
      .map((o, id) => ({ id, gear: o.gear, sol: o.sol, rot: Math.floor(r() * 4), at: null, lock: false }));
    return { n, w, h, wall, items, hints: 0 };
  }
}
const itemCells = (it, rot = it.rot) => turn(cellsOf(GEAR[it.gear].rows), rot);
function trunkFits(t, it, x, y, rot = it.rot) {
  const busy = new Set(t.wall);
  t.items.forEach((o) => { if (o !== it && o.at) itemCells(o).forEach(([a, b]) => busy.add(`${a + o.at.x},${b + o.at.y}`)); });
  return itemCells(it, rot).every(([a, b]) => { const X = a + x, Y = b + y; return X >= 0 && Y >= 0 && X < t.w && Y < t.h && !busy.has(`${X},${Y}`); });
}
function trunkPlace(t, it, x, y) { if (it.lock || !trunkFits(t, it, x, y)) return false; it.at = { x, y }; return true; }
const trunkDone = (t) => t.items.every((i) => i.at);
function trunkHint(t) {
  const it = t.items.filter((i) => !i.lock).sort((a, b) => itemCells(b).length - itemCells(a).length)[0];
  if (!it) return null;
  it.rot = it.sol.rot; it.at = { x: it.sol.x, y: it.sol.y }; it.lock = true; t.hints++;
  const mine = new Set(itemCells(it).map(([a, b]) => `${a + it.at.x},${b + it.at.y}`));
  t.items.forEach((o) => { if (o !== it && o.at && itemCells(o).some(([a, b]) => mine.has(`${a + o.at.x},${b + o.at.y}`))) o.at = null; });
  return it;
}
const trunkStars = (t) => t.hints === 0 ? 3 : t.hints === 1 ? 2 : 1;

/* ───────── 불멍 지키기 ───────── */
const WOOD = {
  twig: { name: "잔가지", dur: 9, heat: 26, need: 0, up: .9 },
  log: { name: "장작", dur: 26, heat: 28, need: 18, up: .28 },
  big: { name: "굵은 장작", dur: 52, heat: 34, need: 45, up: .13 },
};
const ZONE = [40, 75];
const NIGHTS = [
  { name: "바람 없는 밤", tip: "불을 초록 구간에 두세요.", wind: 0, rain: 0, twig: 9, log: 9, big: 3 },
  { name: "산들바람", tip: "바람이 불어오는 쪽에 바람막이를 세우세요.", wind: 15, rain: 0, twig: 9, log: 9, big: 3 },
  { name: "이슬비", tip: "비가 오는 동안에는 불이 잘 식어요.", wind: 20, rain: 1, twig: 9, log: 10, big: 4 },
  { name: "강풍 주의보", tip: "바람이 자주 방향을 바꿔요.", wind: 9, rain: 0, twig: 9, log: 9, big: 4 },
  { name: "겨울 산속", tip: "장작이 모자라요. 아껴 쓰세요.", wind: 11, rain: 1, twig: 8, log: 8, big: 4 },
];
const NIGHT_LEN = 150;
function newFire(n, r) {
  const N = NIGHTS[n];
  return { n, r, t: 0, heat: 55, fuel: [{ k: "log", left: 22, lit: 1 }, { k: "log", left: 14, lit: 1 }],
    stock: { twig: N.twig, log: N.log, big: N.big }, shield: 0, wind: null, nextWind: N.wind ? 8 + r() * 5 : 1e9,
    rain: N.rain ? { from: 45 + r() * 25, len: 28 } : null, good: 0, sparks: 0, sparkT: 0, potato: null, potatoes: 0, over: null, ev: [] };
}
const raining = (s) => !!s.rain && s.t > s.rain.from && s.t < s.rain.from + s.rain.len;
function addWood(s, k) {
  if (s.over || !s.stock[k] || s.fuel.length >= 6) return false;
  s.stock[k]--; s.fuel.push({ k, left: WOOD[k].dur, lit: 0 }); return true;
}
function potatoTap(s) {
  if (s.over) return null;
  if (!s.potato) { s.potato = { t: 0 }; return "in"; }
  const p = s.potato.t; s.potato = null;
  if (p < 14) return "raw";
  if (p > 22) return "burnt";
  s.potatoes++; return "good";
}
function stepFire(s, dt) {
  if (s.over) return;
  s.t += dt;
  // 바람: 1.8초 예고 뒤 5~7초 붑니다. dir -1 = 왼쪽에서
  if (!s.wind && s.t > s.nextWind && s.t < NIGHT_LEN - 8) { s.wind = { dir: s.r() < .5 ? -1 : 1, t: -1.8, len: 5 + s.r() * 2 }; s.ev.push("warn"); }
  if (s.wind) { const b = s.wind.t; s.wind.t += dt; if (b < 0 && s.wind.t >= 0) s.ev.push("gust"); if (s.wind.t > s.wind.len) { s.wind = null; s.nextWind = s.t + NIGHTS[s.n].wind * (.7 + s.r() * .6); } }
  const blowing = s.wind && s.wind.t >= 0, open = blowing && s.shield !== s.wind.dir, stuffy = !blowing && s.shield !== 0;
  let target = 0;
  for (const f of s.fuel) {
    const w = WOOD[f.k];
    if (s.heat >= w.need) f.lit = Math.min(1, f.lit + w.up * dt); else f.lit = Math.max(0, f.lit - .05 * dt);
    f.left -= dt * f.lit * (open ? 1.6 : 1);
    target += w.heat * f.lit * Math.min(1, f.left / 3);
  }
  s.fuel = s.fuel.filter((f) => f.left > 0);
  if (open) target *= .5;
  if (stuffy) target *= .85;
  if (raining(s)) target -= 12;
  target = clamp(target, 0, 110);
  s.heat = clamp(s.heat + (target - s.heat) * (target > s.heat ? .3 : open ? .22 : .13) * dt, 0, 100);
  if (s.heat >= ZONE[0] && s.heat <= ZONE[1]) s.good += dt;
  if (s.heat > 90) { s.sparkT += dt; if (s.sparkT > 4.5) { s.sparkT = 0; s.sparks++; s.ev.push("spark"); } } else s.sparkT = Math.max(0, s.sparkT - dt);
  if (s.potato) { const b = s.potato.t; s.potato.t += dt * clamp(s.heat / 55, .3, 1.5); if (b < 14 && s.potato.t >= 14) s.ev.push("potato"); }
  if (s.heat < 6) s.over = "out";
  else if (s.sparks >= 3) s.over = "hole";
  else if (s.t >= NIGHT_LEN) s.over = "win";
}
function fireResult(s) {
  const pct = Math.round(s.good / NIGHT_LEN * 100), win = s.over === "win";
  return { win, pct, score: Math.round(s.good * 10) + s.potatoes * 100 + (win ? 300 : 0), stars: !win ? 0 : pct >= 85 ? 3 : pct >= 60 ? 2 : 1 };
}

/* ───────── 캠핑장 사장님 (돈 단위: 천 원) ───────── */
const GUESTS = {
  couple: { name: "커플", want: ["강가", "조용"], fee: 45, quiet: 1, say: "둘이서 물소리 듣고 싶어요" },
  family: { name: "아이 가족", want: ["화장실", "그늘"], fee: 55, loud: 1, say: "아이가 화장실을 자주 가요" },
  solo: { name: "솔로 캠퍼", want: ["조용", "그늘"], fee: 35, quiet: 1, say: "혼자 책 읽을 자리요" },
  club: { name: "동호회", want: ["강가", "전기"], fee: 60, loud: 1, say: "앰프 꽂을 데 있죠?" },
  camper: { name: "캠핑카", want: ["전기", "화장실"], fee: 60, say: "전기만 되면 다 좋아요" },
  dog: { name: "댕댕이네", want: ["그늘", "강가"], fee: 45, loud: 1, say: "우리 애가 물을 좋아해요" },
  elder: { name: "어르신", want: ["화장실", "조용"], fee: 45, quiet: 1, say: "푹 자고 갈 거라네" },
  newbie: { name: "캠린이", want: ["전기", "그늘"], fee: 40, say: "오늘 처음 쳐 봐요!" },
};
const SITE_TAGS = [["강가", "조용"], ["강가", "그늘"], ["강가", "전기"], ["그늘", "조용"], ["화장실", "그늘"], ["화장실", "전기"], ["조용", "전기"], ["그늘", "전기"], ["화장실", "조용"]];
const ASK = {
  wood: { name: "장작 주세요", left: 8 }, ice: { name: "얼음 주세요", left: 8 }, light: { name: "랜턴이 나갔어요", left: 8 },
  noise: { name: "너무 시끄러워요", left: 7 }, peg: { name: "팩이 뽑혀요", left: 7 }, rain: { name: "비가 새요", left: 8 },
};
const UPS = [
  { id: "store", name: "매점", desc: "부탁을 들어주면 팁 두 배", cost: 500, max: 1 },
  { id: "power", name: "전기 공사", desc: "전기 없는 자리 하나에 전기", cost: 450, max: 4 },
  { id: "tree", name: "나무 심기", desc: "그늘 없는 자리 하나에 그늘", cost: 450, max: 4 },
  { id: "site", name: "새 자리", desc: "자리 하나 늘리기", cost: 900, max: 3 },
  { id: "shower", name: "온수 샤워장", desc: "모든 손님 별점 +0.5", cost: 1500, max: 1 },
  { id: "staff", name: "알바생", desc: "떠난 자리를 알아서 청소", cost: 1200, max: 1 },
];
const GRADES = [[0, "동네 공터"], [25, "아는 사람만 아는 곳"], [70, "주말 예약 필수"], [140, "전국구 캠핑장"], [240, "캠퍼들의 성지"]];
const newProfile = () => ({ day: 1, money: 0, happy: 0, ups: {} });
const grade = (p) => GRADES.filter((g) => p.happy >= g[0]).pop()[1];
const upCost = (p, u) => Math.round(u.cost * (1 + .4 * (p.ups[u.id] || 0)));
function buy(p, id) {
  const u = UPS.find((x) => x.id === id), n = p.ups[id] || 0, c = upCost(p, u);
  if (n >= u.max || p.money < c) return false;
  p.money -= c; p.ups[id] = n + 1; return true;
}
function siteTags(p) {
  const s = SITE_TAGS.slice(0, 6 + (p.ups.site || 0)).map((t) => t.slice());
  const add = (tag, n) => { for (const t of s) { if (!n) break; if (!t.includes(tag)) { t.push(tag); n--; } } };
  add("전기", p.ups.power || 0); add("그늘", p.ups.tree || 0);
  return s;
}
const DAY_LEN = 90;
const dayGoal = (d) => 560 + Math.min(d, 12) * 65;
function newDay(p, r) {
  const ev = p.day < 2 ? null : p.day === 2 ? "noise" : p.day === 3 ? "peg" : p.day === 4 ? "rain" : pick(r, ["noise", "peg", "rain"]);
  return { p, r, t: 0, closed: false, over: false, queue: [], nextIn: 1, id: 1, earned: 0, stars: [], left: 0, happy: 0, ev: [],
    event: ev, eventAt: 38 + r() * 25, sites: siteTags(p).map((tags) => ({ tags, g: null, dirty: false, clean: 0 })) };
}
const near = (s, i) => [i - 3, i + 3, i % 3 ? i - 1 : -1, i % 3 < 2 ? i + 1 : -1].filter((j) => j >= 0 && j < s.sites.length);
function seat(s, gid, i) {
  const q = s.queue.findIndex((g) => g.id === gid), st = s.sites[i];
  if (q < 0 || !st || st.g || st.dirty) return false;
  const g = s.queue.splice(q, 1)[0], T = GUESTS[g.type];
  const hit = T.want.filter((w) => st.tags.includes(w)).length;
  g.hit = hit; g.stars = [1.5, 3, 4.5][hit] - (g.wait > g.patience * .6 ? .5 : 0) + (s.p.ups.shower ? .5 : 0);
  g.stay = 15 + s.r() * 7; g.t = 0; g.tip = 0; g.noisy = false; g.ask = null;
  g.askAt = s.r() < .65 ? 4 + s.r() * 5 : 1e9; st.g = g; return hit;
}
function setAsk(g, k) { g.ask = { k, left: ASK[k].left }; }
function tapSite(s, i) {
  const st = s.sites[i]; if (!st) return null;
  if (st.dirty) { if (!st.clean) { st.clean = 1.2; return "clean"; } return null; }
  if (st.g && st.g.ask) { const k = st.g.ask.k; st.g.ask = null; st.g.stars += .25; if (ASK[k].left === 8 && k !== "rain") st.g.tip += s.p.ups.store ? 10 : 5; return k; }
  return null;
}
function stepDay(s, dt) {
  if (s.over) return;
  s.t += dt;
  if (!s.closed && s.t >= DAY_LEN) { s.closed = true; s.queue = []; s.ev.push({ k: "close" }); }
  if (!s.closed) {
    s.nextIn -= dt;
    if (s.nextIn <= 0) {
      if (s.queue.length < 3) { s.queue.push({ id: s.id++, type: pick(s.r, Object.keys(GUESTS)), wait: 0, patience: 18 }); s.ev.push({ k: "come" }); }
      s.nextIn = Math.max(3.4, 6 - s.p.day * .25) * (.8 + s.r() * .4);
    }
    for (const g of s.queue) g.wait += dt;
    s.queue = s.queue.filter((g) => { if (g.wait < g.patience) return true; s.stars.push(1); s.left++; s.ev.push({ k: "left" }); return false; });
    if (s.event && s.t > s.eventAt) {
      const k = s.event, on = s.sites.filter((x) => x.g && (k === "noise" ? GUESTS[x.g.type].loud : k === "rain" ? !x.tags.includes("그늘") : true));
      if (on.length || s.t > 80) { (k === "noise" ? on.slice(0, 1) : on).forEach((x) => { x.g.stay = Math.max(x.g.stay, x.g.t + 9); setAsk(x.g, k); }); s.event = null; if (on.length) s.ev.push({ k: "event", e: k }); }
    }
  }
  s.sites.forEach((st, i) => {
    if (st.dirty) { if (s.p.ups.staff && !st.clean) st.clean = 2.5; if (st.clean) { st.clean -= dt; if (st.clean <= 0) { st.clean = 0; st.dirty = false; } } return; }
    const g = st.g; if (!g) return;
    g.t += dt;
    const T = GUESTS[g.type];
    if (T.quiet && !g.noisy && near(s, i).some((j) => s.sites[j].g && GUESTS[s.sites[j].g.type].loud)) { g.noisy = true; g.stars -= 1; s.ev.push({ k: "noisy", i }); }
    if (!g.ask && g.t > g.askAt) { g.askAt = 1e9; setAsk(g, pick(s.r, ["wood", "ice", "light"])); }
    if (g.ask) { g.ask.left -= dt; if (g.ask.left <= 0) { const k = g.ask.k; g.ask = null; g.stars -= .75; if (k === "noise") near(s, i).forEach((j) => { if (s.sites[j].g) s.sites[j].g.stars -= .75; }); s.ev.push({ k: "miss", i }); } }
    if (g.t >= g.stay && !g.ask) {
      const stars = clamp(Math.round(g.stars * 2) / 2, 1, 5), pay = Math.round(T.fee * (.2 + stars * .2)) + g.tip;
      s.earned += pay; s.stars.push(stars); if (stars >= 4) s.happy++;
      st.g = null; st.dirty = true; st.clean = 0; s.ev.push({ k: "out", i, pay, stars });
    }
  });
  if (s.closed && s.sites.every((x) => !x.g)) s.over = true;
}
function closeDay(s) {
  const avg = s.stars.length ? s.stars.reduce((a, b) => a + b, 0) / s.stars.length : 0, goal = dayGoal(s.p.day), ok = s.earned >= goal, bonus = ok ? 100 : 0;
  s.p.money += s.earned + bonus; s.p.happy += s.happy; s.p.day++;
  return { avg, goal, ok, bonus, earned: s.earned, guests: s.stars.length - s.left, left: s.left, happy: s.happy };
}
const api = { rng, clamp, GEAR, cellsOf, turn, stageSpec, makeTrunk, itemCells, trunkFits, trunkPlace, trunkDone, trunkHint, trunkStars, STAGES: 40,
  WOOD, ZONE, NIGHTS, NIGHT_LEN, newFire, addWood, potatoTap, stepFire, fireResult, raining,
  GUESTS, ASK, UPS, DAY_LEN, newProfile, grade, upCost, buy, siteTags, dayGoal, newDay, near, seat, tapSite, stepDay, closeDay };
if (typeof module !== "undefined") module.exports = api; else root.R = api;
})(typeof window !== "undefined" ? window : globalThis);
