(() => {
  const { save, store, sfx, panel, stars, screen } = App; let t, C = 40, sec = 0, root;
  const DARK = "#1b2226";
  function art(it, c) {
    const g = R.GEAR[it.gear], cs = R.itemCells(it), w = Math.max(...cs.map((p) => p[0])) + 1, h = Math.max(...cs.map((p) => p[1])) + 1, m = c * .05;
    const has = (x, y) => cs.some((p) => p[0] === x && p[1] === y);
    // 칸마다 안쪽으로 줄인 네모 + 이웃 사이를 잇는 네모(안쪽 모서리까지 깔끔하게)
    const box = (e, fill) => { const i = m + e, r = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`, k = c - 2 * i;
      return cs.map(([x, y]) => { const X = x * c + i, Y = y * c + i, R1 = has(x + 1, y), D = has(x, y + 1); return r(X, Y, k, k) + (R1 ? r(X + k - 1, Y, 2 * i + 2, k) : "") + (D ? r(X, Y + k - 1, k, 2 * i + 2) : "") + (R1 && D && has(x + 1, y + 1) ? r(X + k - 1, Y + k - 1, 2 * i + 2, 2 * i + 2) : ""); }).join(""); };
    // 이름은 가로로 두 칸 이어진 곳이 있으면 그 가운데에
    const two = cs.find(([x, y]) => has(x + 1, y)), three = cs.find(([x, y]) => has(x + 1, y) && has(x + 2, y));
    const [px, py] = three ? [three[0] + 1.5, three[1] + .5] : two ? [two[0] + 1, two[1] + .5] : [cs[Math.floor((cs.length - 1) / 2)][0] + .5, cs[Math.floor((cs.length - 1) / 2)][1] + .5];
    const fs = Math.min(c * .42, (two ? c * 1.6 : c * .84) / g.name.length);
    const deco = cs.map(([x, y]) => x === Math.floor(px) && y === Math.floor(py) || (two && Math.abs(x + .5 - px) < 1.1 && y === Math.floor(py)) ? "" : `<circle cx="${(x + .5) * c}" cy="${(y + .5) * c}" r="${c * .1}" fill="${DARK}" opacity=".28"/>`).join("");
    return { w, h, svg: `<svg width="${w * c}" height="${h * c}" aria-hidden="true">${box(0, DARK)}${box(c * .05, g.color)}${deco}<text x="${px * c}" y="${py * c}" text-anchor="middle" dominant-baseline="central" font-family="Do Hyeon,Malgun Gothic,sans-serif" font-size="${fs}" fill="#10181b">${g.name}</text>${it.lock ? `<circle cx="${(cs[0][0] + .18) * c}" cy="${(cs[0][1] + .18) * c}" r="${c * .09}" fill="#fff"/>` : ""}</svg>` };
  }
  function list() {
    const max = Math.max(0, ...Object.keys(save.trunk).map(Number)) + 1;
    root = screen("트렁크 짐싣기", `<div class="levels"><p>짐을 끌어다 트렁크에 모두 실으세요. 톡 누르면 돌아가요.</p>${Array.from({ length: R.STAGES }, (_, i) => { const n = i + 1, s = save.trunk[n]; return `<button class="lv disp" data-n="${n}" ${n > max ? "disabled" : ""} aria-label="${n}단계${s ? ` 별 ${s.stars}개` : ""}">${n}<small>${s ? "★".repeat(s.stars) : ""}</small></button>`; }).join("")}</div>`, ["처음", App.home]);
    root.querySelectorAll(".lv").forEach((b) => b.onclick = () => { sfx.tap(); play(+b.dataset.n); }); mode = "list";
  }
  let mode = "list";
  function play(n) {
    t = R.makeTrunk(n); sec = 0; mode = "play";
    root = screen(`트렁크 ${n}단계`, `<div class="tk"><div class="info"><span id="tkm"></span><button class="btn" id="hint" style="min-height:42px;font-size:18px">힌트</button></div><div class="play"><div class="car"><div class="bed"></div></div><div class="tray"></div></div></div>`, ["멈춤", pause]);
    root.querySelector("#hint").onclick = () => { if (R.trunkHint(t)) { sfx.good(); draw(); check(); } };
    draw(); App.run((dt) => { sec += dt; });
  }
  function draw() {
    const bed = root.querySelector(".bed"), tray = root.querySelector(".tray"), box = root.querySelector(".play").getBoundingClientRect(), side = getComputedStyle(root.querySelector(".play")).flexDirection === "row";
    C = Math.floor(Math.min(((side ? box.width * .5 : box.width) - 60) / t.w, (side ? box.height - 50 : box.height * .52 - 36) / t.h, 76));
    bed.style.width = t.w * C + "px"; bed.style.height = t.h * C + "px"; bed.innerHTML = "";
    for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) { const i = document.createElement("i"); i.dataset.k = `${x},${y}`; if (t.wall.has(`${x},${y}`)) i.className = "wall"; i.style.cssText = `left:${x * C}px;top:${y * C}px;width:${C}px;height:${C}px`; bed.append(i); }
    const mk = (it, c) => { const b = document.createElement("button"), a = art(it, c); b.className = "pc"; b.innerHTML = a.svg; b.setAttribute("aria-label", `${R.GEAR[it.gear].name} ${it.at ? "꺼내기" : "돌리기"}`); b.onpointerdown = (e) => grab(e, it, b); b.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(it); } }; return b; };
    t.items.filter((i) => i.at).forEach((it) => { const b = mk(it, C); b.style.left = it.at.x * C + "px"; b.style.top = it.at.y * C + "px"; bed.append(b); });
    const rest = t.items.filter((i) => !i.at);
    for (let c = Math.floor(C * .85); c >= 12; c -= 2) { tray.innerHTML = ""; rest.forEach((it) => tray.append(mk(it, c))); const r = tray.getBoundingClientRect(); if ([...tray.children].every((k) => { const q = k.getBoundingClientRect(); return q.top >= r.top && q.bottom <= r.bottom && q.left >= r.left && q.right <= r.right; })) break; }
    root.querySelector("#tkm").textContent = `남은 짐 ${rest.length}개 · 힌트 ${t.hints}번`;
  }
  function tap(it) { if (it.lock) return; if (it.at) it.at = null; else it.rot = (it.rot + 1) % 4; sfx.tap(); draw(); }
  function grab(e, it, el) {
    if (it.lock || e.button > 0) return; e.preventDefault();
    const sx = e.clientX, sy = e.clientY, id = e.pointerId, touch = e.pointerType !== "mouse"; let g = null, a, spot = null;
    const bed = root.querySelector(".bed"), clear = () => bed.querySelectorAll(".ok").forEach((x) => x.classList.remove("ok"));
    const move = (ev) => {
      if (ev.pointerId !== id) return;
      if (!g) { if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 7) return; a = art(it, C); g = document.createElement("div"); g.className = "pc ghost"; g.innerHTML = a.svg; document.body.append(g); el.classList.add("drag"); }
      const x = ev.clientX - a.w * C / 2, y = ev.clientY - a.h * C / 2 - (touch ? a.h * C / 2 + 24 : 0), r = bed.getBoundingClientRect();
      g.style.left = x + "px"; g.style.top = y + "px"; clear();
      const cx = Math.round((x - r.left) / C), cy = Math.round((y - r.top) / C);
      spot = R.trunkFits(t, it, cx, cy) ? [cx, cy] : null;
      if (spot) R.itemCells(it).forEach(([p, q]) => bed.querySelector(`[data-k="${p + cx},${q + cy}"]`).classList.add("ok"));
    };
    const up = (ev) => {
      if (ev.pointerId !== id) return;
      removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up);
      if (!g) { if (ev.type === "pointerup") tap(it); return; }
      const r = bed.getBoundingClientRect(), q = g.getBoundingClientRect(); g.remove(); clear();
      if (spot && ev.type === "pointerup") { R.trunkPlace(t, it, ...spot); sfx.good(); }
      else if (it.at && (q.top > r.bottom || q.bottom < r.top || q.left > r.right || q.right < r.left)) it.at = null;
      else sfx.bad();
      draw(); check();
    };
    addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up);
  }
  function check() {
    if (!R.trunkDone(t)) return;
    const s = R.trunkStars(t), old = save.trunk[t.n], tm = Math.round(sec);
    save.trunk[t.n] = { stars: Math.max(s, old ? old.stars : 0), sec: old ? Math.min(old.sec, tm) : tm }; store(); sfx.win(); App.stop();
    const b = [["단계 고르기", list, 1]]; if (t.n < R.STAGES) b.unshift(["다음 단계", () => play(t.n + 1)]);
    panel(`<h2>다 실었어요!</h2>${stars(s)}<div class="kv"><span>걸린 시간</span><b>${tm}초</b><span>가장 빠른 기록</span><b>${save.trunk[t.n].sec}초</b><span>힌트</span><b>${t.hints}번</b></div>`, b);
  }
  function pause() { if (mode !== "play") return; panel("<h2>잠깐 멈춤</h2><p>짐을 톡 누르면 돌아가고, 실은 짐을 톡 누르면 다시 내려와요.</p>", [["계속하기", () => {}], ["처음부터 다시", () => play(t.n), 1], ["단계 고르기", list, 1]]); }
  addEventListener("resize", () => { if (mode === "play" && root && root.querySelector(".bed")) draw(); });
  App.games.trunk = { open: list, pause: () => { if (root.querySelector(".bed")) pause(); } };
})();
