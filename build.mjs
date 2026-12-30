// content/<과목>/*.md → app/src/main/assets/<과목>.js 변환 + 형식 검사.  실행: node build.mjs
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';

const errors = [];
const cellsOf = l => l.trim().replace(/^\||(?<!\\)\|$/g, '').split(/(?<!\\)\|/).map(s => s.trim().replace(/\\\|/g, '|'));

for (const course of ['security', 'bigdata']) {
  const dir = `content/${course}`, days = [];
  for (const f of readdirSync(dir).filter(f => f.endsWith('.md')).sort()) {
    let day, con, table, code;
    readFileSync(`${dir}/${f}`, 'utf8').split('\n').forEach((line, i) => {
      const fail = m => errors.push(`${course}/${f}:${i + 1} ${m}: ${line}`);
      if (code) { if (line.startsWith('```')) code = null; else code.lines.push(line); return; }
      if (line.startsWith('```')) { table = null; code = { t: 'code', lines: [] }; con ? con.b.push(code) : fail('개념 밖의 코드'); return; }
      if (!line.trim()) { table = null; return; }
      let m;
      if (m = line.match(/^# (\d+) \| (.+?) \| (.+)$/)) { day = { n: +m[1], s: m[2], t: m[3], c: [], q: [], m: [] }; con = table = null; days.push(day); return; }
      if (m = line.match(/^## (.+?) \*([123])$/)) { con = { t: m[1], p: +m[2], b: [] }; table = null; day.c.push(con); return; }
      if (m = line.match(/^\? (.+?) :: (.+)$/)) { day.q.push([m[1], m[2]]); return; }
      if (line.startsWith('* ')) {
        const p = line.slice(2).split(' :: '), c = (p[1] || '').split(' ;; ');
        if (p.length !== 4 || c.length !== 4 || !(+p[2] >= 1 && +p[2] <= 4)) return fail('문제 형식 오류');
        day.m.push({ id: `${day.n}m${day.m.length}`, q: p[0], c, a: +p[2], e: p[3] }); return;
      }
      if (line.startsWith('> ')) { day.g = line.slice(2); return; }
      if (line.startsWith('r: ')) { day.r = line.slice(3); return; }
      if (!con) return fail('개념 밖의 내용');
      if (line.startsWith('= ')) { con.d = line.slice(2); return; }
      if (line.startsWith(': ')) { con.x = line.slice(2); return; }
      if (line.startsWith('|')) {
        const cells = cellsOf(line);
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
  const bank = `${dir}/questions.json`;
  if (existsSync(bank)) for (const { day, id, q, code, c, a, e } of JSON.parse(readFileSync(bank, 'utf8')).questions) days[day - 1].m.push({ id, q, code, c, a, e });
  days.forEach((d, i) => {
    const at = `${course} Day ${d.n}`;
    if (d.n !== i + 1) errors.push(`${at}: 번호 오류`);
    if (!d.g || !d.r || d.q.length < 3 || d.m.length < 3) errors.push(`${at}: 목표/기준/퀴즈/문제 부족`);
    for (const c of d.c) {
      if (!c.d || !c.x) errors.push(`${at} "${c.t}": 정의 또는 설명 누락`);
      for (const b of c.b) if (b.t === 'table' && b.rows.length < 2) errors.push(`${at} "${c.t}": 한 줄짜리 표 (열 수 확인)`);
    }
    // 정보보안은 직접 쓴 문제와 문제은행을 합치므로 id 중복을 확인한다
    if (new Set(d.m.map(m => m.id)).size !== d.m.length) errors.push(`${at}: 문제 id 중복`);
  });
  if (days.length !== 40) errors.push(`${course}: 40일이 아님 (${days.length})`);
  if (!errors.length) {
    writeFileSync(`app/src/main/assets/${course}.js`, `(window.DATA=window.DATA||{}).${course}=${JSON.stringify(days)};\n`);
    const sum = k => days.reduce((a, d) => a + d[k].length, 0);
    console.log(`${course}: ${days.length}일 / 개념 ${sum('c')} / 퀴즈 ${sum('q')} / 문제 ${sum('m')}`);
  }
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
