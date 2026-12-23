(() => {
  const { save, store, sfx, panel, screen } = App; let s, root, sel = null, msg = "", msgT = 0;
  const won = (n) => (n * 1000).toLocaleString("ko-KR") + "원";
  const LOOK = { couple: ["#e0577a", "#5b3a29", 2], family: ["#f0a02b", "#2d2320", 3], solo: ["#4d7f6a", "#3a2c22", 1], club: ["#7a5cc0", "#1f1b22", 3], camper: ["#3f86c9", "#6b4a2d", 2], dog: ["#c77b3b", "#4a3222", 1], elder: ["#8a8f6a", "#d7d9d6", 2], newbie: ["#35a6a0", "#7a4a2a", 1] };
  function face(t) {
    const [c, hair, n] = LOOK[t], P = (x, y, k, cl) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-15 34Q-15 14 0 14T15 34Z" fill="${cl}"/><circle r="12" fill="#f3c9a2"/><path d="M-12 1Q-13-13 0-13T12 1Q6-5 0-5T-12 1Z" fill="${hair}"/><circle cx="-4" cy="3" r="1.5" fill="#222"/><circle cx="4" cy="3" r="1.5" fill="#222"/><path d="M-3 7Q0 9 3 7" stroke="#8a3b2a" stroke-width="1.4" fill="none"/></g>`;
    let b = n === 1 ? P(35, 16, 1, c) : n === 2 ? P(22, 17, .95, c) + P(48, 17, .95, "#4b6a88") : P(16, 17, .85, c) + P(54, 17, .85, "#4b6a88") + P(35, t === "family" ? 29 : 19, t === "family" ? .6 : .9, t === "family" ? "#ffd84f" : "#c04f3f");
    if (t === "solo") b += `<path d="M22 8h26l-5-8H27z" fill="#c9a24b"/>`;
    if (t === "newbie") b += `<path d="M22 8h32v3H22zM25 8Q26-2 35-2T45 8Z" fill="#ff6a4a"/>`;
    if (t === "dog") b += `<g transform="translate(58 34)"><circle r="8" fill="#e7cfa6"/><path d="M-8-3-10 6-5 2ZM8-3 10 6 5 2Z" fill="#8a5a34"/><circle cx="-3" r="1.2"/><circle cx="3" r="1.2"/><circle cy="3" r="1.8"/></g>`;
    return `<svg viewBox="0 -4 70 54" aria-hidden="true">${b}</svg>`;
  }
  function tent(t) {
    const c = LOOK[t][0];
    if (t === "camper") return `<svg viewBox="0 0 100 60" aria-hidden="true"><path d="M8 48V18Q8 10 16 10H72L90 30V48Z" fill="#f7f7f2"/><path d="M8 34H90V40H8Z" fill="${c}"/><rect x="18" y="17" width="20" height="12" rx="2" fill="#6fa9c4"/><path d="M66 16 82 30H66Z" fill="#6fa9c4"/><circle cx="26" cy="49" r="7" fill="#2a2f31"/><circle cx="74" cy="49" r="7" fill="#2a2f31"/></svg>`;
    const wide = LOOK[t][2] > 2; return `<svg viewBox="0 0 100 60" aria-hidden="true"><path d="${wide ? "M6 52Q10 12 50 10T94 52Z" : "M14 52 50 8 86 52Z"}" fill="${c}"/><path d="M40 52 50 24 60 52Z" fill="#22302b"/><path d="M50 24 60 52H66Z" fill="#fff" opacity=".6"/><path d="M4 54H96" stroke="#6f9a45" stroke-width="3"/></svg>`;
  }
  const EMPTY = `<svg viewBox="0 0 100 60" aria-hidden="true"><path d="M18 40H82L92 54H8Z" fill="#a08a5c"/><path d="M26 44H76" stroke="#8a744a" stroke-width="2"/></svg>`, DIRTY = `<svg viewBox="0 0 100 60" aria-hidden="true"><path d="M18 40H82L92 54H8Z" fill="#8a744a"/><rect x="30" y="30" width="10" height="16" rx="2" fill="#d2553f"/><path d="M54 48Q50 34 60 30L64 26 68 30Q78 34 74 48Z" fill="#3d4744"/></svg>`;
  function office() {
    s = null; const p = save.owner = save.owner || R.newProfile(); store();
    root = screen("캠핑장 사장님", `<div class="levels" style="display:block;background:var(--paper)"><h2 style="margin:0;font-size:28px">${p.day}일째 · ${R.grade(p)}</h2><p>가진 돈 <b>${won(p.money)}</b> · 만족한 손님 <b>${p.happy}팀</b></p><p>오늘 목표 <b>${won(R.dayGoal(p.day))}</b></p><button class="btn" id="go" style="width:100%;margin:8px 0">문 열기</button>${p.day === 1 ? "<p>손님을 누르고, 원하는 것이 있는 자리를 누르세요. 조용한 걸 좋아하는 손님을 시끄러운 손님 옆에 두면 별점이 깎여요.</p>" : ""}<div class="shop">${R.UPS.map((u) => { const n = p.ups[u.id] || 0, full = n >= u.max, c = R.upCost(p, u); return `<button class="up" data-u="${u.id}" ${full || p.money < c ? "disabled" : ""}><b>${u.name}${u.max > 1 ? ` ${n}/${u.max}` : ""}</b><span>${u.desc}</span><em>${full ? "완료" : won(c)}</em></button>`; }).join("")}</div>${p.day > 1 ? '<button class="btn sub" id="reset" style="margin-top:20px;font-size:17px;min-height:44px">처음부터 새로 하기</button>' : ""}</div>`, ["처음", App.home]);
    root.querySelector("#go").onclick = open;
    root.querySelectorAll("[data-u]").forEach((b) => b.onclick = () => { if (R.buy(p, b.dataset.u)) { store(); sfx.coin(); office(); } });
    const r = root.querySelector("#reset"); if (r) r.onclick = () => panel("<h2>새로 시작할까요?</h2><p>지금까지 키운 캠핑장이 사라져요.</p>", [["계속 키우기", () => {}], ["새로 하기", () => { save.owner = null; office(); }, 1]]);
  }
  function open() {
    s = R.newDay(save.owner, R.rng(Date.now() & 0xffffff)); sel = null; sfx.good(); tell("손님을 기다리는 중이에요");
    root = screen(`${save.owner.day}일째 영업`, `<div class="ow"><div class="info"><span>번 돈 <b id="e"></b></span><span>목표 <b>${won(R.dayGoal(save.owner.day))}</b></span></div><div class="tbar"><i></i></div><div class="queue"></div><div class="owsay" aria-live="polite"></div><div class="river">강</div><div class="sites">${s.sites.map((_, i) => `<button class="st" data-i="${i}"></button>`).join("")}</div></div>`, ["멈춤", pause]);
    root.querySelector(".queue").onclick = (e) => { const b = e.target.closest(".gu"); if (!b) return; const id = +b.dataset.id; sel = sel === id ? null : id; const g = s.queue.find((x) => x.id === id); if (sel && g) tell(`“${R.GUESTS[g.type].say}”`); sfx.tap(); view(); };
    root.querySelector(".sites").onclick = (e) => { const b = e.target.closest(".st"); if (b) site(+b.dataset.i); };
    App.run(tick);
  }
  const tell = (m) => { msg = m; msgT = 4; };
  function site(i) {
    const st = s.sites[i], k = R.tapSite(s, i);
    if (k === "clean") sfx.tap(); else if (k) { sfx.good(); tell({ noise: "조용히 해 달라고 부탁했어요", peg: "팩을 단단히 박았어요", rain: "방수포를 덮어 줬어요" }[k] || "고맙습니다! 팁을 받았어요"); }
    else if (!st.g && !st.dirty) {
      if (sel == null) { if (s.queue.length) tell("먼저 위에서 손님을 고르세요"); }
      else { const h = R.seat(s, sel, i); if (h !== false) { tell(["원하던 게 하나도 없대요…", "그럭저럭 괜찮대요", "딱 원하던 자리래요!"][h]); h ? sfx.good() : sfx.bad(); sel = null; } }
    }
    view();
  }
  function tick(dt) {
    R.stepDay(s, dt); msgT -= dt;
    s.ev.splice(0).forEach((e) => {
      if (e.k === "come") sfx.tap();
      if (e.k === "left") { sfx.bad(); tell("기다리던 손님이 그냥 가 버렸어요 (별 1개)"); }
      if (e.k === "noisy") { sfx.bad(); tell("옆자리가 시끄러워서 별점이 깎였어요"); }
      if (e.k === "miss") { sfx.bad(); tell("부탁을 못 들어줘서 별점이 깎였어요"); }
      if (e.k === "event") { sfx.bad(); tell({ noise: "밤늦게 노래하는 팀이 있어요!", peg: "돌풍이에요! 텐트마다 팩을 박아 주세요", rain: "소나기! 그늘 없는 텐트에 비가 새요" }[e.e]); }
      if (e.k === "close") tell("접수 마감! 남은 손님만 챙기면 끝나요");
      if (e.k === "out") { sfx.coin(); const d = document.createElement("span"); d.className = "pay disp"; d.textContent = `+${e.pay}천원 ★${e.stars}`; const b = root.querySelector(`[data-i="${e.i}"]`); b.append(d); setTimeout(() => d.remove(), 1200); }
    });
    view(); if (s.over) end();
  }
  // 바뀐 곳만 다시 그려서 누르는 도중에 버튼이 사라지지 않게 함
  const put = (el, html) => { if (el._h !== html) { el._h = html; el.innerHTML = html; } };
  function view() {
    if (!s.queue.some((g) => g.id === sel)) sel = null;
    root.querySelector("#e").textContent = won(s.earned); root.querySelector(".tbar i").style.width = Math.min(100, s.t / R.DAY_LEN * 100) + "%";
    const say = root.querySelector(".owsay"), m = msgT > 0 ? msg : ""; if (say.textContent !== m) say.textContent = m;
    const q = root.querySelector(".queue");
    put(q, s.queue.map((g) => { const T = R.GUESTS[g.type]; return `<button class="gu" data-id="${g.id}" aria-pressed="${sel === g.id}">${face(g.type)}<b>${T.name}</b><span class="wants">${T.want.map((w) => `<i class="tag hit" style="font-style:normal">${w}</i>`).join("")}</span><span style="font-size:12px">${T.loud ? "시끌벅적" : T.quiet ? "조용한 손님" : "무던한 손님"}</span><span class="pt"><i></i></span></button>`; }).join(""));
    s.queue.forEach((g, i) => { const b = q.children[i].querySelector(".pt i"), r = 1 - g.wait / g.patience; b.style.width = r * 100 + "%"; b.className = r < .4 ? "low" : ""; });
    const pick = s.queue.find((g) => g.id === sel), want = pick ? R.GUESTS[pick.type].want : [];
    s.sites.forEach((st, i) => {
      const b = root.querySelector(`[data-i="${i}"]`), g = st.g, pay = b.querySelector(".pay"), T = g && R.GUESTS[g.type];
      const h = `${g ? tent(g.type) : st.dirty ? DIRTY : EMPTY}<span class="nm">${g ? `${T.name}${T.loud ? " · 시끌" : T.quiet ? " · 조용" : ""}` : st.dirty ? (st.clean ? "청소 중…" : "눌러서 청소") : "빈자리"}</span><span class="tags">${st.tags.map((t) => `<span class="tag ${want.includes(t) && !g && !st.dirty ? "hit" : ""}">${t}</span>`).join("")}</span>${g && g.ask ? `<span class="ask">${R.ASK[g.ask.k].name}</span>` : ""}`;
      put(b, h); if (pay && !pay.isConnected) b.append(pay);
      b.className = "st" + (st.dirty ? " dirty" : "") + (pick && !g && !st.dirty ? " can" : "");
    });
  }
  function end() {
    App.stop(); const before = R.grade(save.owner), r = R.closeDay(s); store(); r.ok ? sfx.win() : sfx.bad(); const now = R.grade(save.owner);
    panel(`<h2>${r.ok ? "목표 달성!" : "오늘 영업 끝"}</h2>${now !== before ? `<p><b>이제 우리 캠핑장은 ‘${now}’!</b></p>` : ""}<div class="kv"><span>번 돈</span><b>${won(r.earned)}</b><span>목표</span><b>${won(r.goal)}</b>${r.ok ? `<span>목표 보너스</span><b>+${won(r.bonus)}</b>` : ""}<span>평균 별점</span><b>★ ${r.avg.toFixed(1)}</b><span>다녀간 손님</span><b>${r.guests}팀</b><span>그냥 간 손님</span><b>${r.left}팀</b></div>`, [["사무실로", office]]);
  }
  function pause() { panel("<h2>잠깐 멈춤</h2><p>그만두면 오늘 번 돈은 사라지고 이 날을 다시 시작해요.</p>", [["계속하기", () => {}], ["오늘은 그만두기", office, 1]]); }
  App.games.owner = { open: office, pause: () => { if (s && !s.over && root.querySelector(".ow")) pause(); } };
})();
