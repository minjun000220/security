// content/*.md → data.js 변환 + 형식 검사.  실행: node build.mjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const days = [], errors = [];
for (const f of readdirSync('content').filter(f => f.endsWith('.md')).sort()) {
  let day, con, table, code;
  readFileSync(`content/${f}`, 'utf8').split('\n').forEach((line, i) => {
    const fail = m => errors.push(`${f}:${i + 1} ${m}: ${line}`);
    if (code) { if (line.startsWith('```')) code = null; else code.lines.push(line); return; }
    if (line.startsWith('```')) { table = null; code = { t: 'code', lines: [] }; con ? con.b.push(code) : fail('개념 밖의 코드'); return; }
    if (!line.trim()) { table = null; return; }
    let m;
    if (m = line.match(/^# (\d+) \| (.+?) \| (.+)$/)) { day = { n: +m[1], s: m[2], t: m[3], c: [], q: [] }; con = table = null; days.push(day); return; }
    if (m = line.match(/^## (.+?) \*([123])$/)) { con = { t: m[1], p: +m[2], b: [] }; table = null; day.c.push(con); return; }
    if (m = line.match(/^\? (.+?) :: (.+)$/)) { day.q.push([m[1], m[2]]); return; }
    if (line.startsWith('> ')) { day.g = line.slice(2); return; }
    if (line.startsWith('r: ')) { day.r = line.slice(3); return; }
    if (!con) return fail('개념 밖의 내용');
    if (line.startsWith('= ')) { con.d = line.slice(2); return; }
    if (line.startsWith('|')) {
      const cells = line.trim().replace(/^\||\|$/g, '').split('|').map(s => s.trim());
      // 열 수가 달라지면 새 표로 본다
      if (!table || table.rows[0].length !== cells.length) { table = { t: 'table', rows: [] }; con.b.push(table); }
      table.rows.push(cells); return;
    }
    table = null;
    if (line.startsWith('- ')) {
      const last = con.b.at(-1);
      last?.t === 'ul' ? last.items.push(line.slice(2)) : con.b.push({ t: 'ul', items: [line.slice(2)] });
    } else if (line.startsWith('~ ')) con.b.push({ t: 'flow', items: line.slice(2).split(' » ') });
    else if (line.startsWith('! ')) con.b.push({ t: 'tip', x: line.slice(2) });
    else fail('알 수 없는 형식');
  });
}
days.sort((a, b) => a.n - b.n);
days.forEach((d, i) => {
  if (d.n !== i + 1) errors.push(`Day 번호 오류: ${d.n}`);
  if (!d.g || !d.r || d.q.length < 3) errors.push(`Day ${d.n}: 목표/기준/퀴즈 누락`);
  for (const c of d.c) {
    if (!c.d) errors.push(`Day ${d.n} "${c.t}": 한 줄 정의 누락`);
    for (const b of c.b) if (b.t === 'table' && b.rows.length < 2) errors.push(`Day ${d.n} "${c.t}": 한 줄짜리 표 (열 수 확인)`);
  }
});
if (days.length !== 40) errors.push(`40일이 아님: ${days.length}`);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
writeFileSync('data.js', 'window.DAYS=' + JSON.stringify(days) + ';\n');
console.log(`Day ${days.length} / 개념 ${days.reduce((a, d) => a + d.c.length, 0)} / 퀴즈 ${days.reduce((a, d) => a + d.q.length, 0)}`);
