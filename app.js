// 공통: 저장, 소리, 화면 바꾸기, 창
const App = (() => {
  const $ = (id) => document.getElementById(id), KEY = "campplay-v1";
  let save = { snd: true, trunk: {}, fire: {}, owner: null }, cur = null, loop = 0, turnNo = 0, last = 0, paused = false;
  try { save = { ...save, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch (e) {}
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
  const games = {};
  let ac = null;
  const audio = () => { if (!save.snd) return null; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); } catch (e) { ac = null; } return ac; };
  function tone(f, d = .1, type = "triangle", v = .12, at = 0) {
    const a = audio(); if (!a) return; const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + at;
    o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(a.destination); o.start(t); o.stop(t + d);
  }
  let nb = null;
  function noise(f, d, v) {   // 장작 타는 소리·바람 소리
    const a = audio(); if (!a) return;
    if (!nb) { nb = a.createBuffer(1, a.sampleRate * 2, a.sampleRate); const c = nb.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = Math.random() * 2 - 1; }
    const s = a.createBufferSource(), b = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime;
    s.buffer = nb; b.type = "bandpass"; b.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
    s.connect(b).connect(g).connect(a.destination); s.start(t, Math.random()); s.stop(t + d);
  }
  const sfx = { tap: () => tone(520, .06), good: () => { tone(660, .1); tone(880, .16, "triangle", .12, .08); }, bad: () => tone(170, .22, "sawtooth", .07),
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .2, "triangle", .12, i * .1)), coin: () => { tone(990, .07, "square", .04); tone(1320, .14, "square", .04, .06); } };
  function panel(html, buttons) {
    $("panel").innerHTML = html + '<div class="row"></div>'; const row = $("panel").querySelector(".row:last-child");
    buttons.forEach(([label, fn, sub]) => { const b = document.createElement("button"); b.className = "btn" + (sub ? " sub" : ""); b.textContent = label; b.onclick = () => { sfx.tap(); close(); fn(); }; row.append(b); });
    $("veil").hidden = false; paused = true; $("panel").scrollTop = 0; $("panel").focus();
  }
  const close = () => { $("veil").hidden = true; paused = false; last = performance.now(); };
  const stars = (n) => `<div class="stars" role="img" aria-label="별 ${n}개"><b>${"★".repeat(n)}</b>${"★".repeat(3 - n)}</div>`;
  function run(step) { stop(); const me = turnNo; last = performance.now(); const f = (t) => { if (me !== turnNo) return; loop = requestAnimationFrame(f); const dt = Math.max(0, Math.min(.1, (t - last) / 1000)); last = t; if (!paused) step(dt); }; loop = requestAnimationFrame(f); }
  const stop = () => { turnNo++; cancelAnimationFrame(loop); };
  function screen(title, html, back) { stop(); $("title").textContent = title; $("stage").innerHTML = html; $("back").hidden = !back; if (back) { $("back").textContent = back[0]; $("back").onclick = () => { sfx.tap(); back[1](); }; } return $("stage"); }
  function home() {
    cur = null; const o = save.owner, tr = Object.keys(save.trunk).length, fi = Object.values(save.fire).filter((x) => x.stars).length;
    const st = screen("캠핑 놀이터", `<div class="home">
<button class="card" data-g="owner"><svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice"><rect width="400" height="200" fill="#9ed8ec"/><circle cx="330" cy="40" r="20" fill="#ffd45e"/><path d="M0 95 90 40 170 90 260 30 400 100V200H0Z" fill="#4f8f64"/><rect y="92" width="400" height="108" fill="#8fbf5f"/><path d="M0 108h400v-14H0z" fill="#3f9ec4"/><path d="M60 150 100 100 140 150Z" fill="#f0592b"/><path d="M92 150 100 122 110 150Z" fill="#6d2010"/><path d="M165 150 205 96 245 150Z" fill="#ffc53d"/><path d="M197 150 205 120 214 150Z" fill="#7a5200"/><path d="M275 150 315 100 355 150Z" fill="#5c6fc0"/><path d="M307 150 315 122 324 150Z" fill="#232c5c"/></svg><span class="cap"><span class="big">캠핑장 사장님</span><small>${o ? `${o.day}일째 · ${R.grade(o)}` : "손님에게 딱 맞는 자리를 골라 주세요"}</small></span></button>
<button class="card" data-g="trunk"><svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice"><rect width="400" height="200" fill="#c5d3da"/><path d="M90 200V60Q90 18 135 18H265Q310 18 310 60V200Z" fill="#d3543a"/><rect x="118" y="36" width="164" height="112" rx="8" fill="#2b3338"/><rect x="122" y="104" width="78" height="40" rx="5" fill="#4b7fd0"/><rect x="204" y="124" width="74" height="20" rx="5" fill="#e2703a"/><rect x="204" y="80" width="40" height="40" rx="5" fill="#5aa9c9"/><rect x="248" y="60" width="30" height="60" rx="5" fill="#8a8fd1"/><rect x="122" y="62" width="58" height="38" rx="5" fill="#3f8f6b"/></svg><span class="cap"><span class="big">트렁크 짐싣기</span><small>${tr ? `${tr} / ${R.STAGES}단계 완료` : "캠핑 짐을 남김없이 실어 보세요"}</small></span></button>
<button class="card" data-g="fire"><svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice"><rect width="400" height="200" fill="#10192c"/><g fill="#dfe7ff"><circle cx="50" cy="34" r="2"/><circle cx="110" cy="62" r="1.6"/><circle cx="290" cy="28" r="2"/><circle cx="350" cy="70" r="1.6"/><circle cx="240" cy="50" r="1.4"/></g><ellipse cx="200" cy="140" rx="150" ry="34" fill="#4a2a1c"/><path d="M200 30Q250 80 232 118 224 142 200 142 176 142 168 118 158 86 186 74 200 62 200 30Z" fill="#f0592b"/><path d="M202 74Q226 104 214 128 208 140 200 140 188 138 184 122 184 104 202 74Z" fill="#ffc53d"/><path d="M150 136 250 152M250 134 150 152" stroke="#6a3f22" stroke-width="12" stroke-linecap="round"/></svg><span class="cap"><span class="big">불멍 지키기</span><small>${fi ? `다섯 밤 중 ${fi}밤 성공` : "아침까지 모닥불을 살려 두세요"}</small></span></button></div>`);
    st.querySelectorAll(".card").forEach((b) => b.onclick = () => { sfx.tap(); cur = b.dataset.g; games[cur].open(); });
  }
  function pause() { if (!$("veil").hidden || !games[cur] || !games[cur].pause) return; games[cur].pause(); }
  function start() {
    const lab = () => { $("snd").textContent = save.snd ? "소리 켬" : "소리 끔"; $("snd").setAttribute("aria-pressed", save.snd); };
    $("snd").onclick = () => { save.snd = !save.snd; store(); lab(); sfx.tap(); }; lab();
    document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
    addEventListener("keydown", (e) => { if (e.key === "Escape") pause(); });
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
    home();
  }
  return { $, save, store, games, sfx, noise, panel, stars, run, stop, screen, home, start };
})();
