// node tools/test.js — 규칙 시험 + 자동 플레이로 난이도 확인
const R = require("../rules.js"); let n = 0, bad = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log("실패:", m); } };
// 트렁크: 모든 단계가 정답대로 다 실리는지, 힌트만 눌러도 끝나는지
for (let i = 1; i <= R.STAGES; i++) {
  const t = R.makeTrunk(i);
  t.items.forEach((it) => { it.rot = it.sol.rot; ok(R.trunkPlace(t, it, it.sol.x, it.sol.y), `단계 ${i} 정답 놓기`); });
  ok(R.trunkDone(t), `단계 ${i} 완료`);
  const h = R.makeTrunk(i); let k = 0; while (!R.trunkDone(h) && k++ < 30) R.trunkHint(h); ok(R.trunkDone(h), `단계 ${i} 힌트`);
  const a = R.makeTrunk(i); ok(JSON.stringify(a.items) === JSON.stringify(R.makeTrunk(i).items), "같은 단계는 같은 문제");
  if ([1, 4, 9, 16, 25, 40].includes(i)) console.log(`트렁크 ${i}: 짐 ${t.items.length}개`);
  if (i > 3) ok(!R.trunkFits(t, { gear: 0, rot: 0 }, 0, t.h - 1), "바퀴 자리 금지");
}
{ const t = R.makeTrunk(1), [a, b] = t.items; a.rot = a.sol.rot; R.trunkPlace(t, a, a.sol.x, a.sol.y); ok(!R.trunkPlace(t, b, -1, 0), "밖 금지"); }
for (const g of R.GEAR) ok(JSON.stringify(R.turn(R.cellsOf(g.rows), 4)) === JSON.stringify(R.turn(R.cellsOf(g.rows), 0)), "네 번 돌리면 제자리");
// 불멍: 가만히 두면 꺼짐, 마구 넣으면 불똥, 적당히 하면 아침
const fire = (n, seed, bot) => { const s = R.newFire(n, R.rng(seed)); let c = 0; while (!s.over) { if (c++ % 10 === 0) bot(s); R.stepFire(s, .05); } return R.fireResult(s).win ? R.fireResult(s).pct : s.over; };
const careful = (skill) => (s) => {
  if (s.r() > skill) return;
  s.shield = s.wind ? s.wind.dir : 0;
  const future = s.fuel.reduce((a, f) => a + (f.left > 6 ? R.WOOD[f.k].heat : 0), 0);
  if (s.heat < 32 && s.stock.twig) R.addWood(s, "twig");
  if (future < 54) { if (s.heat > 48 && s.stock.big && future < 40) R.addWood(s, "big"); else if (s.stock.log) R.addWood(s, "log"); else if (s.stock.big && s.heat > 46) R.addWood(s, "big"); else R.addWood(s, "twig"); }
};
for (let k = 0; k < 5; k++) {
  const run = (b) => Array.from({ length: 40 }, (_, i) => fire(k, i + 1, b));
  ok(run(() => {}).every((x) => x === "out"), "가만히 두면 꺼짐");
  const good = run(careful(.5)), slow = run(careful(.1)), nos = run((s) => { careful(.5)(s); s.shield = 0; });
  const w = (a) => a.filter((x) => typeof x === "number"), av = (a) => w(a).length ? Math.round(w(a).reduce((p, q) => p + q, 0) / w(a).length) : 0;
  console.log(`밤 ${k + 1}: 잘함 ${w(good).length}/40 평균 ${av(good)}%, 느림 ${w(slow).length}/40 ${av(slow)}%, 바람막이 안 씀 ${w(nos).length}/40 ${av(nos)}%`);
  ok(w(good).length >= 32, `밤 ${k + 1} 깰 수 있음`);
}
ok(Array.from({ length: 20 }, (_, i) => fire(0, i, (s) => { R.addWood(s, "log"); R.addWood(s, "twig"); R.addWood(s, "big"); })).every((x) => typeof x !== "number"), "마구 넣으면 실패");
{ const s = R.newFire(0, R.rng(1)); R.potatoTap(s); s.potato.t = 15; ok(R.potatoTap(s) === "good" && s.potatoes === 1, "고구마 익음"); R.potatoTap(s); ok(R.potatoTap(s) === "raw", "덜 익음"); R.potatoTap(s); s.potato.t = 30; ok(R.potatoTap(s) === "burnt", "탐"); }
// 사장님: 봇 두 종류로 날마다 수입 확인
const day = (p, seed, smart) => {
  const s = R.newDay(p, R.rng(seed)); let c = 0;
  while (!s.over && c < 9000) {
    if (c++ % (smart ? 14 : 26) === 0) {
      const a = s.sites.findIndex((x) => x.g && x.g.ask), d = s.sites.findIndex((x) => x.dirty && !x.clean), g = s.queue[0];
      if (a >= 0) R.tapSite(s, a);
      else if (g && s.sites.some((x) => !x.g && !x.dirty)) {
        const T = R.GUESTS[g.type];
        const v = s.sites.map((x, i) => x.g || x.dirty ? -99 : !smart ? s.r() : T.want.filter((w) => x.tags.includes(w)).length * 2 - R.near(s, i).filter((j) => s.sites[j].g && ((T.quiet && R.GUESTS[s.sites[j].g.type].loud) || (T.loud && R.GUESTS[s.sites[j].g.type].quiet))).length);
        ok(R.seat(s, g.id, v.indexOf(Math.max(...v))) !== false, "앉히기");
      } else if (d >= 0) R.tapSite(s, d);
    }
    R.stepDay(s, .05);
  }
  ok(s.over, "하루가 끝남"); ok(s.stars.every((x) => x >= 1 && x <= 5), "별점 범위"); return R.closeDay(s);
};
for (const smart of [true, false]) {
  const p = R.newProfile(), line = [];
  for (let d = 1; d <= 12; d++) { const r = day(p, d * 31, smart); line.push(`${r.earned}/${r.goal}(${r.avg.toFixed(1)}★)`); for (const id of ["store", "power", "site", "tree", "staff", "shower"]) R.buy(p, id); ok(p.money >= 0, "돈은 0 이상"); }
  console.log(smart ? "사장님 잘함:" : "사장님 아무 데나:", line.join(" "), JSON.stringify(p.ups), R.grade(p));
}
{ const p = R.newProfile(); ok(!R.buy(p, "store"), "돈 없으면 못 삼"); p.money = 9999; ok(R.buy(p, "site") && R.siteTags(p).length === 7, "새 자리"); }
console.log(`${n - bad}/${n} 통과`); process.exit(bad ? 1 : 0);
