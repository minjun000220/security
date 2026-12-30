'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const main = $('#main'), root = document.documentElement;

/* 과목 정보 */
const COURSES = {
  security: {
    name: '정보보안기사', title: '정보보안기사 개념 노트', intro: '2027~2029 출제기준 전 범위',
    past: ['comcbt 기출문제 (외부 사이트)', 'https://www.comcbt.com/xe/ccw'],
    pastNote: '시험 당일 문제 원문은 이용 허락을 확인할 수 없어 앱에 담지 않았습니다. 위 사이트에서 회차별로 풀 수 있습니다.',
    credit: '정보보안 문제 599개는 <a href="https://github.com/mmyonaa/quiz">mmyonaa/quiz</a>의 자체 제작 문항이며 <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.ko">CC BY-NC-SA 4.0</a> 조건으로 사용했습니다. 문항을 골라 학습일에 배정하고 강조 표기를 바꿨습니다.',
    note: ['법규는 이렇게 보세요', '법령 내용은 2026년 12월 기준입니다. 개인정보 보호법(2026.9.11)과 정보통신망법(2026.10.1)이 크게 바뀌었으니, 교재와 숫자가 다르면 <a href="https://www.law.go.kr">국가법령정보센터</a> 원문을 확인하세요.'],
    critIntro: '2027년 1월 1일부터 2029년 12월 31일까지 적용되는 기준의 모든 세부항목을 학습일과 연결했습니다.'
  },
  bigdata: {
    name: '빅데이터분석기사', title: '빅데이터분석기사 개념 노트', intro: '필기 4과목 전 범위와 실기 기초',
    past: ['SQLD패스 기출복원 (외부 사이트)', 'https://www.sqldpass.com/past-exams?cert=BIGDATA_ANALYST'],
    pastNote: '이 시험은 문제가 공개되지 않아 시중의 기출은 응시자 기억으로 복원한 것입니다. 원문과 다를 수 있어 앱에 담지 않고 링크로 연결했습니다.',
    credit: '',
    note: ['2027년 개정 기준 안내', '2027년부터 분석모형 설계가 1과목으로, 데이터 변환·품질 검증·분할이 2과목으로 옮겨지고 주성분분석이 3과목에 신설된 것으로 알려져 그 순서로 배치했습니다. 공식 문서를 직접 확인하지는 못했으니 <a href="https://www.dataq.or.kr">데이터자격검정</a>의 출제기준과 한 번 대조하세요.'],
    critIntro: '2027년 개정 내용을 반영한 과목 구성을 학습일과 연결했습니다.'
  }
};

/* 저장: 이 기기 안에만 남는다 */
const KEY = 'gisa40';
const blank = () => ({ done: {}, ok: {}, star: {}, wrong: {}, right: {}, mok: {}, mno: {}, mine: [], start: '' });
const load = o => ({ course: COURSES[o.course] ? o.course : 'security', size: o.size in [0, 1, 2, 3] ? +o.size : 1, theme: o.theme || '',
  c: Object.fromEntries(Object.keys(COURSES).map(k => [k, Object.assign(blank(), o.c?.[k])])) });
const G = load((() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })());
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(G)); } catch { say('진도를 저장할 수 없습니다'); } };
let S, DAYS, INFO, INDEX;
function setCourse(k) {
  G.course = k; S = G.c[k]; DAYS = window.DATA[k]; INFO = COURSES[k];
  INDEX = DAYS.flatMap(d => d.c.map((c, i) => ({
    d, i, c, text: plain([c.t, c.d, c.x, ...c.b.map(b => b.x || (b.items || b.lines || b.rows.map(r => r.join(' '))).join(' '))].join(' '))
  })));
  $$('[data-course]').forEach(b => b.setAttribute('aria-pressed', b.dataset.course === k));
}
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
      <h1>책 펴기 전에 보는<br>${INFO.title}</h1>
      <p class="sub">${INFO.intro}를 개념 ${DAYS.reduce((a, d) => a + d.c.length, 0)}개와 문제 ${DAYS.reduce((a, d) => a + d.m.length, 0)}개로 나눴습니다. 40일이면 한 바퀴를 끝냅니다.</p>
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
    return `<section class="sec"><header><h2>${esc(s)}</h2><span class="sub">Day ${ds[0].n}${ds.length > 1 ? `~${ds[ds.length - 1].n}` : ''}, ${ds.filter(d => S.done[d.n]).length}/${ds.length} 완료</span></header>
    <ul class="list">${ds.map(d => `<li><a href="#/day/${d.n}" class="${S.done[d.n] ? 'done' : ''}"><i>${d.n}</i><span>${esc(d.t)}</span><small>${S.done[d.n] ? '완료' : S.start ? md(dateOf(d.n)) : `개념 ${d.c.length}`}</small></a></li>`).join('')}</ul></section>`;
  }).join('')}
  <section class="how"><h2>하루 공부 순서</h2><ol>
    <li>개념 제목과 굵은 한 줄 정의만 먼저 훑습니다.</li>
    <li>풀이 설명과 표를 읽고, 이해한 개념은 '이해함', 헷갈리면 '별표'를 누릅니다.</li>
    <li>'빨간 시트'를 켜고 가려진 핵심어를 떠올린 뒤 눌러서 확인합니다.</li>
    <li>확인 퀴즈와 1·3·7일 전 내용을 묻는 복습 퀴즈를 말로 답합니다.</li>
    <li>마지막으로 그날 배운 내용의 기출 유형 문제를 풀고 해설을 읽습니다.</li>
  </ol></section>
  <section class="how"><h2>진도 백업</h2><p>진도는 이 기기에만 저장됩니다. 기기를 바꾸거나 앱을 지우기 전에 백업 코드를 복사해 메모장 등에 보관하세요.</p>
  <label for="bk" class="sub">백업 코드</label><textarea id="bk" rows="3" spellcheck="false" placeholder="불러올 때는 여기에 붙여 넣으세요"></textarea>
  <div class="row"><button class="btn" id="bkout" type="button">백업 코드 복사</button><button class="btn" id="bkin" type="button">붙여 넣은 코드 불러오기</button></div></section>
  ${INFO.credit ? `<p class="ref">${INFO.credit}</p>` : ''}`;
  $('#bkout').addEventListener('click', async () => {
    const t = $('#bk'); t.value = JSON.stringify(G); t.select();
    try { await navigator.clipboard.writeText(t.value); } catch { document.execCommand('copy'); }
    say('두 과목의 진도를 복사했습니다');
  });
  $('#bkin').addEventListener('click', () => {
    let o; try { o = JSON.parse($('#bk').value); } catch { /* 아래에서 안내 */ }
    if (!o?.c || typeof o.c !== 'object') { say('백업 코드가 올바르지 않습니다'); return; }
    if (!confirm('지금 진도를 백업 코드의 내용으로 바꿀까요?')) return;
    Object.assign(G, load(o)); setCourse(G.course); save(); look(); home(); say('진도를 불러왔습니다');
  });
  $('#start').addEventListener('change', e => { S.start = e.target.value; save(); home(); });
}

/* 하루 학습 */
const conHTML = (d, i, link) => {
  const c = d.c[i], id = `${d.n}-${i}`;
  return `<article class="con" id="c${i}" data-id="${id}"><header><div><span class="pri p${c.p}">${['', '참고', '중요', '매우 중요'][c.p]}</span>
    <h2>${link ? `<a href="#/day/${d.n}/${i}">${esc(c.t)}</a>` : esc(c.t)}</h2>${link ? `<span class="ref">Day ${d.n} ${esc(d.t)}</span>` : ''}</div>
    <div class="acts"><button type="button" data-act="ok" aria-pressed="${!!S.ok[id]}">이해함</button><button type="button" data-act="star" aria-pressed="${!!S.star[id]}">별표</button></div></header>
    <p class="def">${inline(c.d)}</p><p class="ex">${inline(c.x)}</p>${c.b.map(block).join('')}</article>`;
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
  main.innerHTML = `<div class="day"><nav class="toc" aria-label="오늘의 개념">${d.c.map((c, i) => `<a href="#/day/${n}/${i}" data-i="${i}" class="${S.ok[`${n}-${i}`] ? 'ok' : ''}">${esc(c.t)}</a>`).join('')}<a href="#/day/${n}/q" data-i="q">확인 퀴즈</a><a href="#/test/day/${n}">문제 풀기</a></nav>
  <div><span class="sub">Day ${n} · ${esc(d.s)}</span><h1>${esc(d.t)}</h1><p class="goal">${inline(d.g)}</p><p class="ref">출제기준: ${esc(d.r)}</p>
  ${d.c.map((_, i) => conHTML(d, i)).join('')}
  <section class="quiz" id="cq"><h2>확인 퀴즈</h2><p class="sub">먼저 답을 소리 내어 말해 본 뒤 눌러 보세요.</p>${d.q.map((_, i) => quizHTML(d, i)).join('')}</section>
  ${past.length ? `<section class="quiz"><h2>복습 퀴즈</h2><p class="sub">${past.map(p => `Day ${p.n}`).join(', ')}에서 다시 묻습니다.</p>${past.flatMap(p => p.q.map((_, i) => i).sort((a, b) => !!S.wrong[`${p.n}-${b}`] - !!S.wrong[`${p.n}-${a}`]).slice(0, 2).map(i => quizHTML(p, i, 1))).join('')}</section>` : ''}
  <section class="quiz go"><h2>기출 유형 문제</h2><p class="sub">Day ${n}에서 배운 내용으로 만든 4지선다 ${pool(n).length}문제입니다.</p><a class="btn main" href="#/test/day/${n}">Day ${n} 문제 풀기</a></section>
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
function searchView() {
  main.innerHTML = `<h1>개념 검색</h1><div class="find"><input type="search" id="q" placeholder="${G.course === 'security' ? '예: SYN Flooding, 과징금, CBC' : '예: 결정계수, 라쏘, 층화추출'}" aria-label="검색어" autocomplete="off" autocapitalize="off"></div><div id="hits"></div>`;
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
  main.innerHTML = `<h1>복습장</h1><p class="goal">별표한 개념과 틀린 문제만 모았습니다. 교재를 볼 때 이 부분을 더 꼼꼼히 읽으세요.</p>
  <section class="quiz go"><h2>틀린 기출 유형 문제 ${wrongs().length}개</h2>${wrongs().length ? '<a class="btn main" href="#/test/wrong">틀린 문제 다시 풀기</a>' : '<p class="empty">문제를 틀리면 자동으로 모이고, 다시 맞히면 빠집니다.</p>'}</section>
  <section class="quiz"><h2>틀린 퀴즈 ${wr.length}개</h2>${wr.map(([n, i]) => quizHTML(DAYS[n - 1], i, 1)).join('') || '<p class="empty">퀴즈에서 \'틀림\'을 누르면 여기에 모입니다. \'맞음\'을 누르면 빠집니다.</p>'}</section>
  <section class="quiz"><h2>별표한 개념 ${st.length}개</h2>${st.map(([n, i]) => conHTML(DAYS[n - 1], i, 1)).join('') || '<p class="empty">개념 옆의 \'별표\'를 누르면 여기에 모입니다.</p>'}</section>`;
}

/* 출제기준 대조표: 2027.1.1~2029.12.31 */
const CRIT = { security: [
  ['1과목 시스템 보안', [['정보 시스템의 범위 및 이해', '단말 및 서버 시스템 (클라우드 신설)', [1]], ['', '운영체제', [2, 3, 4]], ['', '시스템 정보 (클라우드 메타데이터 신설)', [5]], ['시스템 보안위협 및 공격기법', '시스템 보안위협 (클라우드·컨테이너 신설)', [6]], ['', '시스템 공격기법', [6, 7]], ['예방과 대응', '시스템 보안 대응기술', [3, 4, 8]], ['', '시스템 분석 도구 (Trivy·ScoutSuite 신설)', [8]], ['', '시스템 보안 솔루션', [8]]]],
  ['2과목 네트워크 보안', [['네트워크 일반', '네트워크 개념 이해', [9, 10, 11]], ['', '네트워크의 활용', [11, 12]], ['네트워크 기반 공격', '서비스 거부(DoS·DDoS) 공격', [13]], ['', '스캐닝·스푸핑·스니핑·원격접속 공격', [14]], ['네트워크 보안 기술', '보안 프로토콜 이해', [15]], ['', '네트워크 보안 기술 및 응용 (SASE·ZTNA·XDR 신설)', [16, 17]]]],
  ['3과목 애플리케이션 보안', [['인터넷 응용 보안', 'FTP 보안, 메일 보안', [18]], ['', 'Web/App 보안', [20, 21, 22]], ['', 'DNS 보안', [19]], ['', 'DB 보안', [23]], ['전자상거래 보안', '전자상거래 보안 기술', [24]], ['애플리케이션 보안 취약점', '애플리케이션 보안 취약점 대응', [21, 22]], ['', '애플리케이션 개발 보안', [25]]]],
  ['4과목 정보보안 일반', [['보안요소 기술', '인증', [26]], ['', '접근통제', [27]], ['', '키 분배 프로토콜', [32]], ['', '디지털서명', [31]], ['암호학', '암호 알고리즘', [28, 29]], ['', '해시함수 (블록체인 신설)', [30]], ['최신 보안 동향', '양자내성암호, 딥페이크 AI, 표준화 (신설)', [32]]]],
  ['5과목 정보보안 관리 및 법규', [['정보보호 관리', '정보보호 관리 이해', [33]], ['', '정보보호 위험평가', [34]], ['', '정보보호 대책 구현 및 사고대응', [35]], ['', '정보보호 인증제도 이해 (클라우드 인증·기반시설 신설)', [36]], ['윤리 및 법규', '정보보안 윤리', [37]], ['', '정보보호 관련 법제', [37, 38]], ['', '개인정보보호 관련 법제', [39]]]],
  ['실기 정보보안 실무 (필답형 3시간)', [['시스템 및 네트워크 보안특성 파악', '운영체제·가상화, 프로토콜, 서비스, 보안장비', [1, 3, 4, 9, 11, 12, 16, 18, 20, 22]], ['취약점 점검 및 보완', '운영체제·서비스·장비 설정 점검, 이력 관리', [3, 4, 16, 19, 20, 23, 40]], ['보안 로그 수집·분석 및 침해 대응', '로그 모니터링, 분석, 탐지·대응', [5, 17, 35]], ['위험분석 및 정보보호 대책 수립', '자산 위협 분석, 위험평가, 이행계획', [34, 35]], ['최신 보안 동향', '양자내성암호, 동형암호, 경량암호 (신설)', [32]]]]
], bigdata: [
  ['1과목 빅데이터 분석기획', [['빅데이터의 이해와 법제', '빅데이터 개요·활용, 산업환경', [1, 2]], ['', '빅데이터 기술 트렌드(플랫폼·인공지능)', [2, 3]], ['', '빅데이터 관련 법제', [4]], ['데이터분석 계획', '분석방안 수립(우선순위·로드맵·방법론)', [5, 6]], ['', '분석 작업 계획, 분석모형 설계 (이동)', [6, 7]], ['데이터 수집 및 저장 계획', '데이터 수집', [8]], ['', '데이터 적재 및 저장', [9]]]],
  ['2과목 빅데이터 탐색', [['데이터 전처리', '데이터 정제(품질·결측·이상값)', [10, 11]], ['', '데이터 변환 (이동)', [12]], ['데이터 처리', '변수 선택·파생변수·불균형·분할 (이동)', [13]], ['', '차원축소', [14]], ['데이터 탐색', '탐색 기초(상관·기초 통계량)', [15, 16]], ['', '고급 탐색(시공간·다변량·비정형)', [16]], ['통계기법 이해', '기술통계(표본추출·확률분포·표본분포)', [17, 18, 19]], ['', '추론통계(점추정·구간추정·가설검정)', [19, 20]]]],
  ['3과목 빅데이터 모델링', [['기초 분석기법', '회귀분석, 로지스틱 회귀', [21, 22, 23]], ['', '의사결정나무, 인공신경망, 서포트벡터머신', [24, 25, 26]], ['', '연관성분석, 군집분석', [27]], ['', '주성분분석 (신설)', [28]], ['심화 분석기법', '범주형 자료, 다변량, 시계열', [29, 30]], ['', '베이지안, 비모수 통계', [31]], ['', '딥러닝, 앙상블, 비정형 데이터', [32, 33, 34]]]],
  ['4과목 빅데이터 결과 해석', [['분석모형 평가 및 개선', '평가 지표', [35, 36]], ['', '모형 진단, 교차 검증, 적합도 검정', [37]], ['', '분석모형 개선', [38]], ['분석결과 해석 및 활용', '시각화, 결과 해석과 활용', [39]]]],
  ['실기 (작업형)', [['데이터 전처리', '1유형', [10, 11, 12, 40]], ['예측 모형', '2유형', [13, 33, 36, 38, 40]], ['통계 검정', '3유형', [20, 21, 23, 29, 31, 40]]]]
] };
function examView() {
  main.innerHTML = `<h1>출제기준 대조표</h1><p class="goal">${INFO.critIntro}</p>
  ${CRIT[G.course].map(([s, rows]) => `<section class="sec crit"><h2>${s}</h2><div class="tw"><table><thead><tr><th>주요항목</th><th>세부항목</th><th>학습일</th></tr></thead><tbody>${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2].map(n => `<a href="#/day/${n}" aria-label="Day ${n}">${n}</a>`).join('')}</td></tr>`).join('')}</tbody></table></div></section>`).join('')}
  <section class="how"><h2>${INFO.note[0]}</h2><p>${INFO.note[1]}</p></section>`;
}

/* 기출 유형 문제 */
const pool = n => [...DAYS[n - 1].m, ...S.mine.filter(m => m.day === n)].map(m => ({ ...m, day: n }));
const every = f => DAYS.filter(d => f(d)).flatMap(d => pool(d.n));
const wrongs = () => every(() => 1).filter(m => S.mno[m.id]);
const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const subs = () => [...new Set(DAYS.map(d => d.s))].filter(s => s !== '총정리');
let T;
function testHome() {
  const done = DAYS.filter(d => S.done[d.n]).length, seen = Object.keys(S.mok).length + Object.keys(S.mno).length, ok = Object.keys(S.mok).length;
  main.innerHTML = `<h1>기출 유형 문제</h1><p class="goal">학습일마다 배운 내용에 맞춘 4지선다 문제 ${every(() => 1).length}개입니다. 고르면 바로 정답과 해설이 나옵니다.</p>
  <p class="sub">${seen ? `지금까지 ${seen}문제를 풀어 ${ok}문제(${Math.floor(ok / seen * 100)}%)를 맞혔습니다.` : '아직 푼 문제가 없습니다.'}</p>
  <section class="sec"><h2>모아 풀기</h2><div class="row">
    ${done ? `<a class="btn main" href="#/test/done">완료한 ${done}일 범위에서 20문제</a>` : `<a class="btn main" href="#/test/day/${nextDay().n}">Day ${nextDay().n} 문제부터 시작</a>`}
    ${wrongs().length ? `<a class="btn" href="#/test/wrong">틀린 문제 ${wrongs().length}개</a>` : ''}
    <a class="btn" href="#/test/all">과목별로 고루 모의고사 ${subs().length * 20}문제</a></div>
    <div class="row">${subs().map((s, i) => `<a class="btn" href="#/test/sub/${i}">${esc(s)} 20문제</a>`).join('')}</div></section>
  <section class="sec"><h2>학습일별로 풀기</h2><ul class="list">${DAYS.map(d => {
    const p = pool(d.n), k = p.filter(m => S.mok[m.id]).length;
    return `<li><a href="#/test/day/${d.n}" class="${k === p.length ? 'done' : ''}"><i>${d.n}</i><span>${esc(d.t)}</span><small>${k}/${p.length}</small></a></li>`;
  }).join('')}</ul></section>
  <section class="how"><h2>실제 기출문제</h2><p>${INFO.pastNote}</p><div class="row"><a class="btn" href="${INFO.past[1]}">${INFO.past[0]}</a></div></section>
  <section class="how"><h2>내 문제 추가</h2><p>가지고 있는 문제를 붙여 넣으면 고른 학습일의 문제에 섞여 나옵니다. 문제와 문제 사이는 한 줄을 비우세요.</p>
    <pre>문제 내용을 적습니다\n1) 보기 하나\n2) 보기 둘\n3) 보기 셋\n4) 보기 넷\n정답: 2\n해설: 없어도 됩니다</pre>
    <label for="myday">학습일 <select id="myday">${DAYS.map(d => `<option value="${d.n}" ${d === nextDay() ? 'selected' : ''}>Day ${d.n} ${esc(d.t)}</option>`).join('')}</select></label>
    <textarea id="mytext" rows="7" aria-label="추가할 문제"></textarea>
    <div class="row"><button class="btn" id="myadd" type="button">문제 추가</button>${S.mine.length ? `<button class="btn" id="mydel" type="button">내 문제 ${S.mine.length}개 모두 지우기</button>` : ''}</div></section>
  ${INFO.credit ? `<p class="ref">${INFO.credit}</p>` : ''}`;
  $('#myadd').addEventListener('click', () => {
    const got = parseMine($('#mytext').value), bad = $('#mytext').value.trim() ? got.bad : 0;
    if (!got.ok.length) { say(bad ? '형식을 확인해 주세요. 보기 4개와 정답이 필요합니다' : '문제를 먼저 붙여 넣으세요'); return; }
    const day = +$('#myday').value, now = Date.now();
    got.ok.forEach((m, i) => S.mine.push({ ...m, day, id: `my${now}-${i}` })); save(); testHome();
    if (bad) $('#mytext').value = got.rest;
    say(`${got.ok.length}문제를 추가했습니다${bad ? `. ${bad}개는 형식이 맞지 않아 남겨 두었습니다` : ''}`);
  });
  $('#mydel')?.addEventListener('click', () => { if (confirm('내가 추가한 문제를 모두 지울까요?')) { S.mine.forEach(m => { delete S.mok[m.id]; delete S.mno[m.id]; }); S.mine = []; save(); testHome(); } });
}
function parseMine(text) {
  const ok = [], rest = [];
  for (const part of text.replace(/\r/g, '').split(/\n\s*\n/).filter(p => p.trim())) {
    const m = { q: '', c: [], a: 0, e: '' }; let at = 'q';
    for (const l of part.split('\n').map(x => x.trim()).filter(Boolean)) {
      let k;
      if (k = l.match(/^(?:정답|답)\s*[:：]?\s*([1-4①②③④])/)) { m.a = '①②③④'.indexOf(k[1]) + 1 || +k[1]; at = 'x'; }
      else if (k = l.match(/^(?:해설|풀이)\s*[:：]?\s*(.*)/)) { m.e = k[1]; at = 'e'; }
      else if (at !== 'e' && (k = l.match(/^(?:([1-4])\s*[).]|([①②③④]))\s*(.+)/)) && (+k[1] || '①②③④'.indexOf(k[2]) + 1) === m.c.length + 1) { m.c.push(k[3]); at = 'c'; }
      else if (at === 'c') m.c[m.c.length - 1] += ' ' + l;
      else if (at === 'e') m.e += ' ' + l;
      else if (at === 'q') m.q += (m.q ? '\n' : '') + l;
    }
    m.q && m.c.length === 4 && m.a ? ok.push(m) : rest.push(part);
  }
  return { ok, bad: rest.length, rest: rest.join('\n\n') };
}
function testView(kind, arg) {
  if (!kind) { testHome(); return; }
  const s = subs()[arg];
  const set = {
    day: () => DAYS[arg - 1] && [`Day ${arg} ${DAYS[arg - 1].t}`, pool(+arg)],
    done: () => ['완료한 날 범위', mix(every(d => S.done[d.n])).slice(0, 20)],
    wrong: () => ['틀린 문제', mix(wrongs())],
    sub: () => s && [s, mix(every(d => d.s === s)).slice(0, 20)],
    all: () => ['모의고사', subs().flatMap(x => mix(every(d => d.s === x)).slice(0, 20))]
  }[kind]?.();
  if (!set || !set[1].length) { location.replace('#/test'); return; }
  T = { title: set[0], list: set[1], i: 0, pick: [], day: kind === 'day' ? +arg : 0 };
  ask();
}
function ask() {
  const { list, i } = T, m = list[i];
  if (!m) { result(); return; }
  const p = T.pick[i], d = DAYS[m.day - 1];
  main.innerHTML = `<div class="test"><div class="tbar"><span>${esc(T.title)}</span><span>${i + 1} / ${list.length}</span></div>
    <progress max="${list.length}" value="${i + (p ? 1 : 0)}" aria-label="진행"></progress>
    <h1 class="tq">${inline(m.q).replace(/\n/g, '<br>')}</h1>${m.code ? `<pre class="box" tabindex="0">${esc(m.code)}</pre>` : ''}
    <ol class="ch">${m.c.map((c, k) => {
      const n = k + 1, cls = !p ? '' : n === m.a ? 'yes' : n === p ? 'no' : '';
      return `<li><button type="button" data-pick="${n}" class="${cls}" ${p ? 'disabled' : ''}><i>${n}</i><span>${inline(c)}</span>${cls ? `<em>${cls === 'yes' ? '정답' : '내 답'}</em>` : ''}</button></li>`;
    }).join('')}</ol>
    ${p ? `<div class="tip" role="status"><strong>${p === m.a ? '맞았습니다' : '틀렸습니다'}</strong>${m.e ? inline(m.e) : `정답은 ${m.a}번입니다.`}<br><a href="#/day/${m.day}">Day ${m.day} ${esc(d.t)} 다시 보기</a></div>` : ''}
    <div class="end">${i ? '<button class="btn" type="button" data-go="-1">이전</button>' : ''}${p ? `<button class="btn main" type="button" data-go="1">${i + 1 < list.length ? '다음 문제' : '결과 보기'}</button>` : '<button class="btn" type="button" data-go="1">건너뛰기</button>'}</div></div>`;
}
function result() {
  const { list, pick, day } = T, right = list.filter((m, i) => pick[i] === m.a).length, miss = list.map((m, i) => [m, pick[i]]).filter(([m, p]) => p !== m.a);
  const by = [...new Set(list.map(m => DAYS[m.day - 1].s))].map(s => { const l = list.map((m, i) => [m, pick[i]]).filter(([m]) => DAYS[m.day - 1].s === s); return [s, l.filter(([m, p]) => p === m.a).length, l.length]; });
  main.innerHTML = `<h1>${list.length}문제 중 ${right}문제 정답</h1><p class="goal">${Math.round(right / list.length * 100)}점. ${esc(T.title)}</p>
  ${by.length > 1 ? `<div class="tw"><table><thead><tr><th>과목</th><th>정답</th><th>점수</th></tr></thead><tbody>${by.map(([s, a, b]) => { const v = Math.round(a / b * 100); return `<tr><td>${esc(s)}</td><td>${a}/${b}</td><td>${v}점${v < 40 ? ' (과락)' : ''}</td></tr>`; }).join('')}</tbody></table></div>` : ''}
  <div class="row"><button class="btn main" type="button" data-again>다시 풀기</button>${day ? `<a class="btn" href="#/day/${day}">Day ${day} 개념 보기</a>` : ''}<a class="btn" href="#/test">다른 문제 고르기</a></div>
  ${miss.length ? `<section class="quiz"><h2>다시 볼 문제 ${miss.length}개</h2>${miss.map(([m, p]) => `<div class="q miss"><p><b>${inline(m.q)}</b></p>${m.code ? `<pre class="box">${esc(m.code)}</pre>` : ''}<p>정답 ${m.a}번. ${inline(m.c[m.a - 1])}${p ? '' : ' <span class="sub">(풀지 않음)</span>'}</p>${m.e ? `<p class="sub">${inline(m.e)}</p>` : ''}<a href="#/day/${m.day}">Day ${m.day} 보기</a></div>`).join('')}</section>` : ''}`;
}

/* 공통 동작 */
main.addEventListener('click', e => {
  const pk = e.target.closest('[data-pick]');
  if (pk) {
    const m = T.list[T.i], n = +pk.dataset.pick;
    T.pick[T.i] = n; delete S.mok[m.id]; delete S.mno[m.id]; (n === m.a ? S.mok : S.mno)[m.id] = 1; save();
    ask(); $('.test .tip').scrollIntoView({ block: 'nearest' }); return;
  }
  const go = e.target.closest('[data-go]');
  if (go) { T.i += +go.dataset.go; ask(); scrollTo(0, 0); return; }
  if (e.target.closest('[data-again]')) { T.i = 0; T.pick = []; ask(); scrollTo(0, 0); return; }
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
  root.style.setProperty('--fs', SIZES[G.size] + 'px');
  root.dataset.theme = G.theme || (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light');
  $('#theme').textContent = root.dataset.theme === 'dark' ? '밝게' : '어둡게';
};
$('#size').addEventListener('click', () => { G.size = (G.size + 1) % SIZES.length; save(); look(); say(`글자 크기 ${G.size + 1}/${SIZES.length}`); });
$('#theme').addEventListener('click', () => { G.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'; save(); look(); });
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', look);

let shown;
function route() {
  const [, p = '', a, b] = location.hash.split('/');
  $$('[data-nav]').forEach(x => x.dataset.nav === p ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'));
  if (p === 'day' && shown === `day${a}` && b !== undefined) { document.getElementById('c' + b)?.scrollIntoView(); return; }
  spy?.disconnect(); shown = p + (p === 'day' ? a : '');
  main.classList.toggle('narrow', p === 'test' && !!a);
  document.title = INFO.title;
  scrollTo(0, 0);
  p === 'day' ? dayView(+a, b) : p === 'search' ? searchView() : p === 'note' ? noteView() : p === 'exam' ? examView() : p === 'test' ? testView(a, b) : home();
}
// 같은 개념을 목차에서 다시 눌러도 이동하도록
main.addEventListener('click', e => { const a = e.target.closest('.toc a'); if (a && a.hash === location.hash) { e.preventDefault(); route(); } });
addEventListener('hashchange', route);
$$('[data-course]').forEach(b => b.addEventListener('click', () => {
  if (b.dataset.course === G.course) return;
  setCourse(b.dataset.course); save();
  location.hash === '#/' || !location.hash ? route() : location.hash = '#/';
}));
setCourse(G.course); look(); route();
