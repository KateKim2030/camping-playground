(() => {
  const { save, store, sfx, noise, panel, stars, screen } = App; let s, root, cv, g, W, H, parts, say, sayT, free, crack, T, padH = 0;
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const STAR = Array.from({ length: 70 }, (_, i) => { const r = R.rng(i + 5); return [r(), r() * .55, .6 + r() * 1.3]; });
  const PUFF = ["255,190,80", "255,120,30", "215,60,25"].map((c) => { const k = document.createElement("canvas"); k.width = k.height = 64; const x = k.getContext("2d"), q = x.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, `rgba(${c},.9)`); q.addColorStop(.45, `rgba(${c},.4)`); q.addColorStop(1, `rgba(${c},0)`); x.fillStyle = q; x.fillRect(0, 0, 64, 64); return k; });
  function list() {
    s = null; const open = (i) => i === 0 || (save.fire[i - 1] && save.fire[i - 1].stars);
    root = screen("불멍 지키기", `<div class="levels" style="grid-template-columns:1fr;background:#1a2740;color:#fff"><p>장작을 넣어 불을 초록 구간에 두고 아침 6시까지 버티세요.</p>${R.NIGHTS.map((n, i) => { const v = save.fire[i]; return `<button class="up" style="color:var(--ink)" data-n="${i}" ${open(i) ? "" : "disabled"}><b>${i + 1}번째 밤 · ${n.name}</b><span>${open(i) ? n.tip : "앞의 밤을 넘기면 열려요"}</span><em>${v && v.stars ? "★".repeat(v.stars) : ""}</em></button>`; }).join("")}<button class="up" style="color:var(--ink);background:var(--sun)" id="free"><b>그냥 불멍</b><span style="color:var(--ink)">꺼지지 않는 불과 장작 소리만</span></button></div>`, ["처음", App.home]);
    root.querySelectorAll("[data-n]").forEach((b) => b.onclick = () => { sfx.tap(); play(+b.dataset.n); });
    root.querySelector("#free").onclick = () => play(0, true);
  }
  function play(n, fr) {
    free = !!fr; s = R.newFire(n, R.rng(Date.now() & 0xffffff)); parts = []; say = free ? "" : R.NIGHTS[n].tip; sayT = 5; crack = 0; T = 0;
    root = screen(free ? "그냥 불멍" : `${n + 1}번째 밤`, `<div class="fr"><canvas aria-hidden="true"></canvas>${free ? "" : `<div class="top"><div class="line"><b id="clk"></b><span id="lf"></span></div><div class="meter" role="img" aria-label="불 세기"><i class="z"></i><i class="h"></i><i class="n"></i></div></div><div class="say disp" aria-live="polite"></div><div class="pad">
<button class="fb" data-w="twig"></button><button class="fb" data-w="log"></button><button class="fb" data-w="big"></button><button class="fb w" data-s="-1">◀ 왼쪽<br>바람막이</button><button class="fb" id="pot"></button><button class="fb w" data-s="1">오른쪽 ▶<br>바람막이</button></div>`}</div>`, ["멈춤", pause]);
    cv = root.querySelector("canvas"); g = cv.getContext("2d"); size();
    root.querySelectorAll("[data-w]").forEach((b) => b.onclick = () => { const k = b.dataset.w; if (R.addWood(s, k)) { sfx.tap(); if (s.heat < R.WOOD[k].need) tell(k === "big" ? "불이 약해서 굵은 장작에 안 붙어요" : "불이 너무 약해요. 잔가지부터!"); } });
    root.querySelectorAll("[data-s]").forEach((b) => b.onclick = () => { const d = +b.dataset.s; s.shield = s.shield === d ? 0 : d; sfx.tap(); });
    if (!free) root.querySelector("#pot").onclick = () => { const r = R.potatoTap(s); if (r === "good") { sfx.win(); tell("군고구마 완성! +100점"); } else if (r === "raw") { sfx.bad(); tell("아직 덜 익었어요"); } else if (r === "burnt") { sfx.bad(); tell("새까맣게 탔어요"); } else sfx.tap(); };
    App.run(tick);
  }
  const tell = (m) => { say = m; sayT = 2.6; };
  function size() { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; const pd = root.querySelector(".pad"); padH = pd ? pd.offsetHeight : 0; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); }
  function tick(dt) {
    T += dt;
    if (free) { s.heat = 60 + Math.sin(T * .3) * 8; s.fuel = [{ k: "log", left: 20, lit: 1 }, { k: "log", left: 20, lit: 1 }, { k: "big", left: 20, lit: 1 }]; }
    else R.stepFire(s, dt);
    s.ev.splice(0).forEach((e) => { if (e === "warn") { tell(s.wind.dir < 0 ? "◀ 왼쪽에서 바람이 와요!" : "오른쪽에서 바람이 와요! ▶"); sfx.bad(); } if (e === "gust") noise(420, 3, .22); if (e === "spark") { tell(`불똥이 튀어 텐트에 구멍! (${s.sparks}/3)`); sfx.bad(); } if (e === "potato") { tell("고구마가 다 익었어요. 꺼내세요!"); sfx.good(); } });
    crack -= dt; if (crack < 0) { crack = .08 + Math.random() * .5; noise(900 + Math.random() * 2600, .03 + Math.random() * .05, .05 + s.heat / 900); if (Math.random() < .3) noise(180, .8, .05); }
    paint(dt); if (!free) hud(dt); if (s.over) end();
  }
  function hud(dt) {
    const q = (x) => root.querySelector(x), m = 22 * 60 + s.t / R.NIGHT_LEN * 480, hh = Math.floor(m / 60) % 24, mm = Math.floor(m % 60 / 10) * 10;
    q("#clk").textContent = `${hh >= 12 ? "밤" : hh < 5 ? "새벽" : "아침"} ${hh > 12 ? hh - 12 : hh || 12}시 ${mm || "00"}분`;
    q("#lf").textContent = `불똥 ${s.sparks}/3 · 고구마 ${s.potatoes}개`; q(".n").style.left = s.heat + "%";
    sayT -= dt; const auto = R.raining(s) ? "비가 와요. 불이 빨리 식어요" : s.heat < 28 ? "불이 꺼져 가요!" : s.heat > 82 ? "불이 너무 세요!" : "";
    const line = sayT > 0 ? say : auto; if (q(".say").textContent !== line) q(".say").textContent = line;
    root.querySelectorAll("[data-w]").forEach((b) => { const k = b.dataset.w, v = `${R.WOOD[k].name}<b>${s.stock[k]}</b>`; if (b.dataset.v !== v) { b.dataset.v = v; b.innerHTML = v; } b.disabled = !s.stock[k] || s.fuel.length >= 6; });
    root.querySelectorAll("[data-s]").forEach((b) => b.setAttribute("aria-pressed", s.shield === +b.dataset.s));
    const p = s.potato, lab = !p ? "고구마<b>넣기</b>" : `고구마<b>${p.t < 14 ? "굽는 중" : p.t <= 22 ? "꺼내기!" : "탔어요"}</b>`, pb = q("#pot"); if (pb.dataset.v !== lab) { pb.dataset.v = lab; pb.innerHTML = lab; } pb.classList.toggle("ready", !!p && p.t >= 14 && p.t <= 22);
  }
  function paint(dt) {
    const k = free ? .3 : s.t / R.NIGHT_LEN, dawn = Math.max(0, (k - .72) / .28), mix = (a, b) => a.map((v, i) => Math.round(v + (b[i] - v) * dawn)), rgb = (c) => `rgb(${c})`;
    const x0 = W / 2, y0 = free ? H * .74 : Math.min(H * .7, H - padH - 34), S = Math.min(W * .9, H * .8, 480) / 400;
    let gr = g.createLinearGradient(0, 0, 0, y0); gr.addColorStop(0, rgb(mix([9, 14, 30], [84, 120, 175]))); gr.addColorStop(1, rgb(mix([27, 40, 68], [246, 176, 130]))); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = "#e8edff"; STAR.forEach(([x, y, r], i) => { g.globalAlpha = (1 - dawn) * (.5 + .4 * Math.sin(T * 1.3 + i)); g.beginPath(); g.arc(x * W, y * H, r, 0, 7); g.fill(); });
    g.globalAlpha = 1 - dawn; g.fillStyle = "#f7ecc2"; g.beginPath(); g.arc(W * (.12 + k * .76), H * (.32 - Math.sin(k * 3.1) * .1), 15, 0, 7); g.fill(); g.globalAlpha = 1;
    g.fillStyle = rgb(mix([17, 28, 40], [58, 84, 88])); for (let i = 0; i < 15; i++) { const x = i / 14 * W, h = (90 + (i * 53 % 70)) * S * 1.3, w = 36 * S * 1.2; g.beginPath(); g.moveTo(x - w, y0 - 26 * S); g.lineTo(x, y0 - 26 * S - h); g.lineTo(x + w, y0 - 26 * S); g.fill(); }
    g.fillStyle = rgb(mix([24, 30, 28], [78, 92, 62])); g.fillRect(0, y0 - 28 * S, W, H);
    const F = s.heat / 60, glow = g.createRadialGradient(x0, y0, 5, x0, y0, 230 * S * (.6 + F * .5)); glow.addColorStop(0, `rgba(255,150,60,${Math.min(.6, .5 * F)})`); glow.addColorStop(1, "rgba(255,120,40,0)");
    // 텐트
    const tx = x0 - 135 * S, ty = y0 - 14 * S; g.fillStyle = "#b4532f"; g.beginPath(); g.moveTo(tx - 62 * S, ty); g.lineTo(tx, ty - 86 * S); g.lineTo(tx + 62 * S, ty); g.fill(); g.fillStyle = "#3a1a10"; g.beginPath(); g.moveTo(tx - 10 * S, ty); g.lineTo(tx + 6 * S, ty - 60 * S); g.lineTo(tx + 28 * S, ty); g.fill();
    g.fillStyle = "#170a06"; for (let i = 0; i < s.sparks; i++) { g.beginPath(); g.arc(tx + (-28 + i * 13) * S, ty - (18 + i * 16) * S, 5 * S, 0, 7); g.fill(); }
    // 의자
    const cx = x0 + 140 * S; g.strokeStyle = "#8b9a93"; g.lineWidth = 4 * S; g.beginPath(); g.moveTo(cx - 22 * S, y0 + 8 * S); g.lineTo(cx + 18 * S, y0 - 28 * S); g.moveTo(cx + 22 * S, y0 + 8 * S); g.lineTo(cx - 18 * S, y0 - 28 * S); g.stroke(); g.fillStyle = "#3f7f8f"; g.fillRect(cx - 24 * S, y0 - 34 * S, 46 * S, 9 * S); g.fillRect(cx + 15 * S, y0 - 76 * S, 9 * S, 46 * S);
    g.fillStyle = glow; g.fillRect(0, 0, W, H);
    // 돌·장작
    for (let i = 0; i < 9; i++) { const a = Math.PI * i / 8; g.fillStyle = i % 2 ? "#59605f" : "#6d7472"; g.beginPath(); g.ellipse(x0 + Math.cos(a) * 66 * S, y0 + 8 * S + Math.sin(a) * 17 * S, 13 * S, 9 * S, 0, 0, 7); g.fill(); }
    g.lineCap = "round"; s.fuel.forEach((f, i) => { const w = R.WOOD[f.k], wd = { twig: 5, log: 12, big: 19 }[f.k] * S, a = (i % 2 ? 1 : -1) * (.2 + i * .07), L = (34 + (f.k === "big" ? 8 : 0)) * S * (.5 + .5 * f.left / w.dur), y = y0 - i * 3 * S; g.lineWidth = wd; g.strokeStyle = f.lit > .5 ? "#5b2a16" : "#8a5a34"; g.beginPath(); g.moveTo(x0 - Math.cos(a) * L, y - Math.sin(a) * L); g.lineTo(x0 + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); if (f.lit > .2) { g.globalAlpha = f.lit; g.lineWidth = wd * .3; g.strokeStyle = "#ff7a2c"; g.stroke(); g.globalAlpha = 1; } });
    if (s.potato) { g.fillStyle = s.potato.t > 22 ? "#1d1512" : "#a24a63"; g.beginPath(); g.ellipse(x0 + 34 * S, y0 + 9 * S, 13 * S, 8 * S, -.3, 0, 7); g.fill(); }
    // 불꽃
    const wind = s.wind && s.wind.t >= 0 ? -s.wind.dir * (s.shield === s.wind.dir ? .15 : 1) : 0, rate = (calm ? 30 : 75) * Math.min(1.5, F);
    for (let n = rate * dt + Math.random(); n >= 1; n--) parts.push({ x: x0 + (Math.random() - .5) * 52 * S * Math.min(1.3, .5 + F * .5), y: y0 - 4 * S, l: 0, d: .6 + Math.random() * .8, r: (14 + Math.random() * 16) * S * (.5 + F * .5), v: (85 + Math.random() * 95) * S * (.55 + F * .6), s: Math.random() < .06 });
    g.globalCompositeOperation = "lighter"; parts = parts.filter((p) => (p.l += dt) < p.d * (p.s ? 2.2 : 1));
    for (const p of parts) { const q = p.l / p.d; p.y -= p.v * dt * (p.s ? 1.6 : 1); p.x += ((x0 - p.x) * (p.s ? -.3 : .9) + wind * 150 * S * q + Math.sin(T * 5 + p.d * 40) * 14 * S) * dt; if (p.s) { g.fillStyle = "#ffb14a"; g.fillRect(p.x, p.y, 2, 2); continue; } const r = p.r * (1 - q * .75); g.globalAlpha = (1 - q) * .6; g.drawImage(PUFF[q < .2 ? 0 : q < .5 ? 1 : 2], p.x - r * 1.5, p.y - r * 2.4, r * 3, r * 4.8); }
    g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
    if (s.shield) { const x = x0 + s.shield * 88 * S; g.fillStyle = "#c9d3d6"; g.beginPath(); g.moveTo(x - 6 * S, y0 - 62 * S); g.lineTo(x + 8 * S, y0 - 74 * S); g.lineTo(x + 8 * S, y0 + 14 * S); g.lineTo(x - 6 * S, y0 + 24 * S); g.fill(); }
    if (wind || (s.wind && s.wind.t < 0)) { g.strokeStyle = "rgba(220,235,255,.55)"; g.lineWidth = 2; const d = -s.wind.dir; for (let i = 0; i < 8; i++) { const x = ((T * 420 + i * 173) % (W + 120)) - 60, X = d > 0 ? x : W - x, y = y0 - (30 + i * 27) * S; g.beginPath(); g.moveTo(X, y); g.lineTo(X - d * 48, y); g.stroke(); } }
    if (R.raining(s) && !free) { g.strokeStyle = "rgba(170,200,235,.5)"; g.lineWidth = 1.2; g.beginPath(); for (let i = 0; i < 70; i++) { const x = (i * 97.3) % W, y = (T * 520 + i * 71) % H; g.moveTo(x, y); g.lineTo(x - 3, y + 13); } g.stroke(); }
  }
  function end() {
    App.stop(); const r = R.fireResult(s), o = save.fire[s.n] || { stars: 0, score: 0 }, n = s.n;
    save.fire[n] = { stars: Math.max(o.stars, r.stars), score: Math.max(o.score, r.score) }; store(); r.win ? sfx.win() : sfx.bad();
    const b = [["밤 고르기", list, 1]]; b.unshift([r.win ? "이 밤 다시" : "다시 해 보기", () => play(n), r.win && n < 4 ? 1 : 0]); if (r.win && n < 4) b.unshift(["다음 밤", () => play(n + 1)]);
    panel(`<h2>${r.win ? "아침이 밝았어요" : s.over === "out" ? "불이 꺼졌어요" : "텐트에 구멍이 났어요"}</h2>${r.win ? stars(r.stars) : `<p>${s.over === "out" ? "불이 약해지면 잔가지로 먼저 살린 뒤 장작을 넣으세요." : "불이 빨간 구간에 오래 있으면 불똥이 튀어요. 장작을 나눠 넣으세요."}</p>`}<div class="kv"><span>좋은 불을 지킨 시간</span><b>${r.pct}%</b><span>군고구마</span><b>${s.potatoes}개</b><span>점수</span><b>${r.score}</b><span>최고 점수</span><b>${save.fire[n].score}</b></div>`, b);
  }
  function pause() { if (!s || s.over) return; panel(`<h2>잠깐 멈춤</h2>${free ? "" : "<p>바람이 없을 때는 바람막이를 내려야 불이 잘 타요. 굵은 장작은 불이 셀 때만 붙어요.</p>"}`, [["계속하기", () => {}], ["밤 고르기", list, 1]]); }
  addEventListener("resize", () => { if (s && cv && cv.isConnected) size(); });
  App.games.fire = { open: list, pause: () => { if (cv && cv.isConnected) pause(); } };
})();
