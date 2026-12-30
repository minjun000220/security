'use strict';
const DAYS = window.DAYS;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const main = $('#main'), root = document.documentElement;

/* 저장: 이 기기의 브라우저에만 남는다 */
const KEY = 'sec40';
const S = Object.assign({ done: {}, ok: {}, star: {}, wrong: {}, right: {}, start: '', size: 1, theme: '' }, (() => {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
})());
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { say('이 브라우저에서는 진도를 저장할 수 없습니다'); } };
const flip = (o, id) => { o[id] ? delete o[id] : o[id] = 1; save(); return !!o[id]; };
let sayT;
const say = m => { const e = $('#say'); e.textContent = m; e.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => e.classList.remove('on'), 1800); };

/* 글 → HTML */
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const inline = s => {
  const codes = [];
  return esc(s)
    .replace(/`([^`]+)`/g, (_, c) => `\u0001${codes.push(c) - 1}\u0002`)
    .replace(/\*\*(.+?)\*\*/g, '<b class="k">$1</b>')
    .replace(/\u0001(\d+)\u0002/g, (_, i) => `<code>${codes[i]}</code>`);
};
const plain = s => s.replace(/\*\*|`/g, '');
const block = b => ({
  ul: () => `<ul>${b.items.map(x => `<li>${inline(x)}</li>`).join('')}</ul>`,
  flow: () => `<ol class="flow">${b.items.map(x => `<li>${inline(x)}</li>`).join('')}</ol>`,
  tip: () => `<p class="tip"><strong>시험 포인트</strong>${inline(b.x)}</p>`,
  code: () => `<pre tabindex="0">${esc(b.lines.join('\n'))}</pre>`,
  table: () => `<div class="tw"><table class="${b.rows[0].length > 3 ? 'wide' : ''}"><thead><tr>${b.rows[0].map(x => `<th scope="col">${inline(x).replace(/<\/?b[^>]*>/g, '')}</th>`).join('')}</tr></thead><tbody>${b.rows.slice(1).map(r => `<tr>${r.map(x => `<td>${inline(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
}[b.t]());

/* 날짜 */
const dateOf = n => { const [y, m, d] = S.start.split('-').map(Number); return new Date(y, m - 1, d + n - 1); };
const md = d => `${d.getMonth() + 1}/${d.getDate()}(${'일월화수목금토'[d.getDay()]})`;
const nextDay = () => DAYS.find(d => !S.done[d.n]) || DAYS[39];
const planDay = () => { const t = new Date(); t.setHours(0, 0, 0, 0); return Math.round((t - dateOf(1)) / 864e5) + 1; };

/* 홈 */
function home() {
  const cnt = DAYS.filter(d => S.done[d.n]).length, now = nextDay();
  let pace = '시작일을 정하면 날짜별 계획이 표시됩니다.';
  if (S.start) {
    const p = planDay();
    pace = p < 1 ? `${md(dateOf(1))}에 시작합니다.` : p > 40 ? `계획한 40일이 ${md(dateOf(40))}에 끝났습니다.` :
      `계획상 오늘은 Day ${p}. ` + (cnt >= p ? '계획대로 가고 있어요.' : cnt === p - 1 ? '오늘 분량이 남았어요.' : `${p - 1 - cnt}일 밀렸어요.`);
  }
  const subs = [...new Set(DAYS.map(d => d.s))];
  main.innerHTML = `
  <section class="top">
    <div>
      <h1>책 펴기 전에 보는<br>정보보안기사 개념 노트</h1>
      <p class="sub">2027년 새 출제기준 전 범위를 개념 ${DAYS.reduce((a, d) => a + d.c.length, 0)}개로 나눴습니다. 하루 약 7개씩, 40일이면 끝납니다.</p>
      <div class="today">
        <span class="sub">${cnt === 40 ? '40일을 모두 마쳤습니다' : cnt ? '이어서 볼 차례' : '첫날'}</span>
        <strong>Day ${now.n}. ${esc(now.t)}</strong>
        <a class="btn main" href="#/day/${now.n}">Day ${now.n} ${cnt ? '이어 보기' : '시작하기'}</a>
      </div>
    </div>
    <div>
      <div class="cal">${DAYS.map(d => `<a href="#/day/${d.n}" class="${S.done[d.n] ? 'done' : ''} ${d === now ? 'now' : ''}" aria-label="Day ${d.n} ${esc(d.t)}${S.done[d.n] ? ' 완료' : ''}">${d.n}</a>`).join('')}</div>
      <div class="calinfo"><span><b>${cnt}일</b> 완료, ${40 - cnt}일 남음</span><label for="start">시작일 <input type="date" id="start" value="${esc(S.start)}"></label></div>
      <p class="sub" style="font-size:15px">${pace}</p>
    </div>
  </section>
  ${subs.map(s => {
    const ds = DAYS.filter(d => d.s === s);
    return `<section class="sec"><header><h2>${esc(s)}</h2><span class="sub">Day ${ds[0].n}${ds.length > 1 ? `~${ds.at(-1).n}` : ''}, ${ds.filter(d => S.done[d.n]).length}/${ds.length} 완료</span></header>
    <ul class="list">${ds.map(d => `<li><a href="#/day/${d.n}" class="${S.done[d.n] ? 'done' : ''}"><i>${d.n}</i><span>${esc(d.t)}</span><small>${S.done[d.n] ? '완료' : S.start ? md(dateOf(d.n)) : `개념 ${d.c.length}`}</small></a></li>`).join('')}</ul></section>`;
  }).join('')}
  <section class="how"><h2>하루 공부 순서</h2><ol>
    <li>개념 제목과 굵은 한 줄 정의만 먼저 훑습니다.</li>
    <li>표와 내용을 읽고, 이해한 개념은 '이해함', 헷갈리면 '별표'를 누릅니다.</li>
    <li>'빨간 시트'를 켜고 가려진 핵심어를 떠올린 뒤 눌러서 확인합니다.</li>
    <li>아래의 확인 퀴즈와, 1·3·7일 전 내용을 다시 묻는 복습 퀴즈를 풉니다.</li>
  </ol></section>`;
  $('#start').addEventListener('change', e => { S.start = e.target.value; save(); home(); });
}

/* 하루 학습 */
const conHTML = (d, i, link) => {
  const c = d.c[i], id = `${d.n}-${i}`;
  return `<article class="con" id="c${i}" data-id="${id}"><header><div><span class="pri p${c.p}">${['', '참고', '중요', '매우 중요'][c.p]}</span>
    <h2>${link ? `<a href="#/day/${d.n}/${i}">${esc(c.t)}</a>` : esc(c.t)}</h2>${link ? `<span class="ref">Day ${d.n} ${esc(d.t)}</span>` : ''}</div>
    <div class="acts"><button type="button" data-act="ok" aria-pressed="${!!S.ok[id]}">이해함</button><button type="button" data-act="star" aria-pressed="${!!S.star[id]}">별표</button></div></header>
    <p class="def">${inline(c.d)}</p>${c.b.map(block).join('')}</article>`;
};
const quizHTML = (d, i, from) => {
  const id = `${d.n}-${i}`, [q, a] = d.q[i];
  return `<div class="q" data-q="${id}"><button type="button" aria-expanded="false"><span>${from ? `<span class="from">Day ${d.n} ${esc(d.t)}</span>` : ''}${inline(q)}</span><span>답 보기</span></button>
  <div class="ans" hidden><p>${inline(a)}</p><div class="mark"><button type="button" data-m="right" aria-pressed="${!!S.right[id]}">맞음</button><button type="button" data-m="wrong" aria-pressed="${!!S.wrong[id]}">틀림</button></div></div></div>`;
};
let spy;
function dayView(n, at) {
  const d = DAYS[n - 1];
  if (!d) { location.hash = '#/'; return; }
  document.title = `Day ${n} ${d.t}`;
  const past = [1, 3, 7].map(k => DAYS[n - 1 - k]).filter(Boolean);
  main.innerHTML = `<div class="day"><nav class="toc" aria-label="오늘의 개념">${d.c.map((c, i) => `<a href="#/day/${n}/${i}" data-i="${i}" class="${S.ok[`${n}-${i}`] ? 'ok' : ''}">${esc(c.t)}</a>`).join('')}<a href="#/day/${n}/q" data-i="q">확인 퀴즈</a></nav>
  <div><span class="sub">Day ${n} · ${esc(d.s)}</span><h1>${esc(d.t)}</h1><p class="goal">${inline(d.g)}</p><p class="ref">출제기준: ${esc(d.r)}</p>
  ${d.c.map((_, i) => conHTML(d, i)).join('')}
  <section class="quiz" id="cq"><h2>확인 퀴즈</h2><p class="sub">먼저 답을 소리 내어 말해 본 뒤 눌러 보세요.</p>${d.q.map((_, i) => quizHTML(d, i)).join('')}</section>
  ${past.length ? `<section class="quiz"><h2>복습 퀴즈</h2><p class="sub">${past.map(p => `Day ${p.n}`).join(', ')}에서 다시 묻습니다.</p>${past.flatMap(p => p.q.map((_, i) => i).sort((a, b) => !!S.wrong[`${p.n}-${b}`] - !!S.wrong[`${p.n}-${a}`]).slice(0, 2).map(i => quizHTML(p, i, 1))).join('')}</section>` : ''}
  <div class="end">${n > 1 ? `<a class="btn" href="#/day/${n - 1}">이전 날</a>` : ''}<button class="btn main" id="fin" type="button">${S.done[n] ? '완료 취소' : `Day ${n} 완료하기`}</button>${n < 40 ? `<a class="btn" href="#/day/${n + 1}">다음 날</a>` : ''}</div></div></div>`;
  $('#fin').addEventListener('click', () => {
    const on = flip(S.done, n);
    $('#fin').textContent = on ? '완료 취소' : `Day ${n} 완료하기`;
    say(on ? `Day ${n} 완료. 수고했어요!` : '완료를 취소했습니다');
  });
  spy = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const i = e.target.id.slice(1);
    $$('.toc a').forEach(a => a.classList.toggle('on', a.dataset.i === i));
  }), { rootMargin: '-15% 0px -70% 0px' });
  $$('.con,#cq').forEach(x => spy.observe(x));
  if (at !== undefined) document.getElementById('c' + at)?.scrollIntoView();
}

/* 검색 */
const INDEX = DAYS.flatMap(d => d.c.map((c, i) => ({
  d, i, c, text: plain([c.t, c.d, ...c.b.map(b => b.x || (b.items || b.lines || b.rows.map(r => r.join(' '))).join(' '))].join(' '))
})));
function searchView() {
  main.innerHTML = `<h1>개념 검색</h1><div class="find"><input type="search" id="q" placeholder="예: SYN Flooding, 시행령, CBC" aria-label="검색어" autocomplete="off" autocapitalize="off"></div><div id="hits"></div>`;
  const run = () => {
    const words = $('#q').value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) { $('#hits').innerHTML = `<p class="empty">용어를 입력하면 40일치 개념에서 찾아 줍니다.</p>`; return; }
    const hits = INDEX.filter(x => words.every(w => x.text.toLowerCase().includes(w)))
      .sort((a, b) => b.c.t.toLowerCase().includes(words[0]) - a.c.t.toLowerCase().includes(words[0]));
    const re = new RegExp(`(${words.map(w => esc(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
    $('#hits').innerHTML = hits.length ? `<p class="sub">${hits.length}개 찾음</p>` + hits.slice(0, 60).map(x => {
      const p = Math.max(0, x.text.toLowerCase().indexOf(words[0], x.c.t.length) - 30);
      return `<a class="hit" href="#/day/${x.d.n}/${x.i}"><strong>${esc(x.c.t)}</strong>${esc(x.text.slice(p, p + 110)).replace(re, '<mark>$1</mark>')}<br><small>Day ${x.d.n} ${esc(x.d.t)}</small></a>`;
    }).join('') : `<p class="empty">찾는 내용이 없습니다. 다른 표기(영문·약어)로도 검색해 보세요.</p>`;
  };
  $('#q').addEventListener('input', run); run(); $('#q').focus({ preventScroll: true });
}

/* 복습장 */
function noteView() {
  const get = o => Object.keys(o).map(k => k.split('-').map(Number)).filter(([n, i]) => DAYS[n - 1]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const st = get(S.star).filter(([n, i]) => DAYS[n - 1].c[i]), wr = get(S.wrong).filter(([n, i]) => DAYS[n - 1].q[i]);
  main.innerHTML = `<h1>복습장</h1><p class="goal">별표한 개념과 틀린 퀴즈만 모았습니다. 교재를 볼 때 이 부분을 더 꼼꼼히 읽으세요.</p>
  <section class="quiz"><h2>틀린 퀴즈 ${wr.length}개</h2>${wr.map(([n, i]) => quizHTML(DAYS[n - 1], i, 1)).join('') || '<p class="empty">퀴즈에서 \'틀림\'을 누르면 여기에 모입니다. \'맞음\'을 누르면 빠집니다.</p>'}</section>
  <section class="quiz"><h2>별표한 개념 ${st.length}개</h2>${st.map(([n, i]) => conHTML(DAYS[n - 1], i, 1)).join('') || '<p class="empty">개념 옆의 \'별표\'를 누르면 여기에 모입니다.</p>'}</section>`;
}

/* 출제기준 대조표: 2027.1.1~2029.12.31 */
const CRIT = [
  ['1과목 시스템 보안', [['정보 시스템의 범위 및 이해', '단말 및 서버 시스템 (클라우드 신설)', [1]], ['', '운영체제', [2, 3, 4]], ['', '시스템 정보 (클라우드 메타데이터 신설)', [5]], ['시스템 보안위협 및 공격기법', '시스템 보안위협 (클라우드·컨테이너 신설)', [6]], ['', '시스템 공격기법', [6, 7]], ['예방과 대응', '시스템 보안 대응기술', [3, 4, 8]], ['', '시스템 분석 도구 (Trivy·ScoutSuite 신설)', [8]], ['', '시스템 보안 솔루션', [8]]]],
  ['2과목 네트워크 보안', [['네트워크 일반', '네트워크 개념 이해', [9, 10, 11]], ['', '네트워크의 활용', [11, 12]], ['네트워크 기반 공격', '서비스 거부(DoS·DDoS) 공격', [13]], ['', '스캐닝·스푸핑·스니핑·원격접속 공격', [14]], ['네트워크 보안 기술', '보안 프로토콜 이해', [15]], ['', '네트워크 보안 기술 및 응용 (SASE·ZTNA·XDR 신설)', [16, 17]]]],
  ['3과목 애플리케이션 보안', [['인터넷 응용 보안', 'FTP 보안, 메일 보안', [18]], ['', 'Web/App 보안', [20, 21, 22]], ['', 'DNS 보안', [19]], ['', 'DB 보안', [23]], ['전자상거래 보안', '전자상거래 보안 기술', [24]], ['애플리케이션 보안 취약점', '애플리케이션 보안 취약점 대응', [21, 22]], ['', '애플리케이션 개발 보안', [25]]]],
  ['4과목 정보보안 일반', [['보안요소 기술', '인증', [26]], ['', '접근통제', [27]], ['', '키 분배 프로토콜', [32]], ['', '디지털서명', [31]], ['암호학', '암호 알고리즘', [28, 29]], ['', '해시함수 (블록체인 신설)', [30]], ['최신 보안 동향', '양자내성암호, 딥페이크 AI, 표준화 (신설)', [32]]]],
  ['5과목 정보보안 관리 및 법규', [['정보보호 관리', '정보보호 관리 이해', [33]], ['', '정보보호 위험평가', [34]], ['', '정보보호 대책 구현 및 사고대응', [35]], ['', '정보보호 인증제도 이해 (클라우드 인증·기반시설 신설)', [36]], ['윤리 및 법규', '정보보안 윤리', [37]], ['', '정보보호 관련 법제', [37, 38]], ['', '개인정보보호 관련 법제', [39]]]],
  ['실기 정보보안 실무 (필답형 3시간)', [['시스템 및 네트워크 보안특성 파악', '운영체제·가상화, 프로토콜, 서비스, 보안장비', [1, 3, 4, 9, 11, 12, 16, 18, 20, 22]], ['취약점 점검 및 보완', '운영체제·서비스·장비 설정 점검, 이력 관리', [3, 4, 16, 19, 20, 23, 40]], ['보안 로그 수집·분석 및 침해 대응', '로그 모니터링, 분석, 탐지·대응', [5, 17, 35]], ['위험분석 및 정보보호 대책 수립', '자산 위협 분석, 위험평가, 이행계획', [34, 35]], ['최신 보안 동향', '양자내성암호, 동형암호, 경량암호 (신설)', [32]]]]
];
function examView() {
  main.innerHTML = `<h1>출제기준 대조표</h1><p class="goal">2027년 1월 1일부터 2029년 12월 31일까지 적용되는 기준의 모든 세부항목을 학습일과 연결했습니다.</p>
  ${CRIT.map(([s, rows]) => `<section class="sec crit"><h2>${s}</h2><div class="tw"><table><thead><tr><th>주요항목</th><th>세부항목</th><th>학습일</th></tr></thead><tbody>${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2].map(n => `<a href="#/day/${n}" aria-label="Day ${n}">${n}</a>`).join('')}</td></tr>`).join('')}</tbody></table></div></section>`).join('')}
  <section class="how"><h2>법규는 이렇게 보세요</h2><p>법령 내용은 2026년 12월 기준입니다. 개인정보 보호법(2026.9.11)과 정보통신망법(2026.10.1)이 크게 바뀌었으니, 교재와 숫자가 다르면 <a href="https://www.law.go.kr" target="_blank" rel="noopener">국가법령정보센터</a> 원문을 확인하세요.</p></section>`;
}

/* 공통 동작 */
main.addEventListener('click', e => {
  const k = e.target.closest('b.k');
  if (k && document.body.classList.contains('sheet') && k.closest('.con')) { k.classList.toggle('open'); return; }
  const act = e.target.closest('[data-act]');
  if (act) {
    const id = act.closest('.con').dataset.id, on = flip(S[act.dataset.act], id);
    act.setAttribute('aria-pressed', on);
    if (act.dataset.act === 'ok') $(`.toc a[data-i="${id.split('-')[1]}"]`)?.classList.toggle('ok', on);
    else say(on ? '복습장에 담았습니다' : '복습장에서 뺐습니다');
    return;
  }
  const m = e.target.closest('[data-m]');
  if (m) {
    const id = m.closest('.q').dataset.q, other = m.dataset.m === 'right' ? 'wrong' : 'right';
    delete S[other][id]; S[m.dataset.m][id] = 1; save();
    $$(`.q[data-q="${id}"] [data-m]`).forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m.dataset.m));
    if (m.dataset.m === 'wrong') say('복습장에 담았습니다');
    return;
  }
  const q = e.target.closest('.q>button');
  if (q) {
    const a = q.nextElementSibling; a.hidden = !a.hidden;
    q.setAttribute('aria-expanded', !a.hidden); q.lastElementChild.textContent = a.hidden ? '답 보기' : '닫기';
  }
});
$('#sheet').addEventListener('click', e => {
  const on = document.body.classList.toggle('sheet');
  e.currentTarget.setAttribute('aria-pressed', on);
  $$('b.k.open').forEach(b => b.classList.remove('open'));
  say(on ? '핵심어를 가렸습니다. 누르면 보입니다' : '핵심어를 다시 보여 줍니다');
});
const SIZES = [15.5, 17, 19, 21.5];
const look = () => {
  root.style.setProperty('--fs', SIZES[S.size] + 'px');
  root.dataset.theme = S.theme || (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light');
  $('#theme').textContent = root.dataset.theme === 'dark' ? '밝게' : '어둡게';
};
$('#size').addEventListener('click', () => { S.size = (S.size + 1) % SIZES.length; save(); look(); say(`글자 크기 ${S.size + 1}/${SIZES.length}`); });
$('#theme').addEventListener('click', () => { S.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'; save(); look(); });
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', look);

let shown;
function route() {
  const [, p = '', a, b] = location.hash.split('/');
  $$('[data-nav]').forEach(x => x.dataset.nav === p ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'));
  if (p === 'day' && shown === `day${a}` && b !== undefined) { document.getElementById('c' + b)?.scrollIntoView(); return; }
  spy?.disconnect(); shown = p + (p === 'day' ? a : '');
  document.title = '정보보안기사 40일 개념 노트';
  scrollTo(0, 0);
  p === 'day' ? dayView(+a, b) : p === 'search' ? searchView() : p === 'note' ? noteView() : p === 'exam' ? examView() : home();
}
// 같은 개념을 목차에서 다시 눌러도 이동하도록
main.addEventListener('click', e => { const a = e.target.closest('.toc a'); if (a && a.hash === location.hash) { e.preventDefault(); route(); } });
addEventListener('hashchange', route);
look(); route();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
