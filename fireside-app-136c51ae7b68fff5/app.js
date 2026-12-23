'use strict';
(() => {
  const cfg = window.FIRESIDE, $ = (s, el = document) => el.querySelector(s), view = $('#view');
  // 所有資料都經過 esc()，避免名單內容被當成程式執行
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  class Raw { constructor(s) { this.s = s; } }
  const out = (v) => (v instanceof Raw ? v.s : Array.isArray(v) ? v.map(out).join('') : v === false || v == null ? '' : esc(v));
  const html = (s, ...v) => new Raw(s.reduce((a, x, i) => a + x + (i < v.length ? out(v[i]) : ''), ''));
  const put = (el, r) => { el.innerHTML = out(r); };
  const STATUS = { none: '未回報', booked: '已約好', done: '已聚餐' }, REVIEW = { pending: '待核對', ok: '已核對', rejected: '不列入' };
  const tag = (s, names = STATUS) => html`<span class="tag ${s === 'ok' ? 'done' : s === 'pending' ? 'none' : s}">${names[s]}</span>`;
  const md = (d) => { const [, m, x] = d.split('-').map(Number); return `${m}/${x}`; };
  const tabs = (attr, items, cur) => html`<div class="tabs">${items.map(([k, v]) => html`<button type="button" data-${attr}="${k}" class="${k === cur ? 'on' : ''}" aria-pressed="${k === cur}">${v}</button>`)}</div>`;
  const each = (sel, fn, root = view) => root.querySelectorAll(sel).forEach(fn);

  let token = null, me = null, info = null, demo = null, who = '';
  let month = null, am = null, filter = 'none', tab = 'progress', trial = null;
  try { token = localStorage.getItem('fireside'); } catch { /* 無痕模式 */ }
  const keep = (t) => { token = t; try { if (t) localStorage.setItem('fireside', t); else localStorage.removeItem('fireside'); } catch { /* 同上 */ } };

  async function api(path, body) {
    let r;
    try {
      r = await fetch(`${cfg.api}/api/${path}`, {
        method: body ? 'POST' : 'GET',
        headers: { ...(token && { authorization: `Bearer ${token}` }), ...(body && { 'content-type': 'application/json' }) },
        body: body && JSON.stringify(body),
      });
    } catch { throw new Error('連線失敗，請檢查網路後再試'); }
    const d = await r.json().catch(() => ({}));
    if (r.status === 401) { keep(null); me = null; }
    if (!r.ok) throw new Error(d.error || '系統忙碌中，請稍後再試');
    return d;
  }
  const toast = (t) => { $('#toast').textContent = t; setTimeout(() => { $('#toast').textContent = ''; }, 2500); };
  const submit = (form, fn) => form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const b = $('button:not([type])', form), er = $('.err', form);
    er.textContent = ''; b.disabled = true;
    try { await fn(new FormData(form)); } catch (x) { er.textContent = x.message; } finally { b.disabled = false; }
  });

  // ---------- 首頁 ----------
  function home() {
    document.body.classList.add('wide');
    const card = token ? '<p><a class="btn" href="#/me">查看我的分組</a></p>' : `<div class="card"><p class="dim">用 LINE 登入就能報名和查分組，不用另外申請帳號。</p><button class="btn line full" id="login">用 LINE 登入</button><p class="err"></p><p class="small dim">報名期間：${md(info.signup.from)}–${md(info.signup.to)}</p></div>`;
    put(view, new Raw(window.fireHome({ login: card })));
    const b = $('#login');
    if (b) b.onclick = () => {
      if (demo || !cfg.lineLoginId) { $('.err').textContent = demo ? '測試版：請用畫面下方選擇身分' : 'LINE 登入尚未開放'; return; }
      b.disabled = true; toLine().catch(() => { b.disabled = false; $('.err').textContent = '無法開啟 LINE 登入，請再試一次'; });
    };
  }

  // ---------- LINE 登入 ----------
  const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const rand = () => b64(crypto.getRandomValues(new Uint8Array(32)));
  const here = () => location.origin + location.pathname.replace(/index\.html$/, '');
  async function toLine() {
    const s = { state: rand(), nonce: rand(), verifier: rand() };
    sessionStorage.setItem('line', JSON.stringify(s));
    const challenge = b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s.verifier)));
    location.href = `https://access.line.me/oauth2/v2.1/authorize?${new URLSearchParams({ response_type: 'code', client_id: cfg.lineLoginId, redirect_uri: here(), state: s.state, nonce: s.nonce, scope: 'openid profile', bot_prompt: 'aggressive', code_challenge: challenge, code_challenge_method: 'S256' })}`;
  }
  async function fromLine() { // 從 LINE 回來：網址帶有一次性代碼，用完立刻清掉
    const q = new URLSearchParams(location.search);
    if (!q.has('state')) return;
    let s = null; try { s = JSON.parse(sessionStorage.getItem('line')); sessionStorage.removeItem('line'); } catch { /* 沒有登入紀錄 */ }
    history.replaceState(null, '', `${location.pathname}#/`);
    if (q.has('error')) throw new Error('你取消了 LINE 登入');
    if (!s || s.state !== q.get('state')) throw new Error('登入沒有完成，請在同一個瀏覽器再登入一次');
    keep((await api('login', { code: q.get('code'), nonce: s.nonce, verifier: s.verifier })).token);
    history.replaceState(null, '', `${location.pathname}#/me`);
  }

  // ---------- 報名與個人資料 ----------
  const fields = (p, first) => html`
    ${first ? html`<label for="name">姓名</label><input id="name" name="name" autocomplete="name" maxlength="30">
      <div class="two"><div><label for="year">屆別</label><select id="year" name="year"><option value="">請選擇</option>${info.years.map((y) => html`<option value="${y}">${y} 屆</option>`)}</select></div>
      <div><label for="cls">班別</label><select id="cls" name="cls"><option value="">請選擇</option>${info.classes.map((c) => html`<option value="${c}">${c} 班</option>`)}</select></div></div>`
    : html`<p>${p.name}｜${p.year} 屆 ${p.cls} 班<br><span class="small dim">姓名、屆別、班別如需更正，請聯絡工作小組。</span></p>`}
    <label for="phone">手機</label><input id="phone" name="phone" type="tel" autocomplete="tel" placeholder="0912345678" value="${p.phone}">
    <label for="sharePhone">讓當月爐友看到我的手機？</label><select id="sharePhone" name="sharePhone"><option value="">請選擇</option><option value="1" ${p.sharePhone === true ? 'selected' : ''}>可以，只給當月爐友看</option><option value="0" ${p.sharePhone === false ? 'selected' : ''}>不要顯示</option></select>
    <label for="email">Email</label><input id="email" name="email" type="email" autocomplete="email" value="${p.email}">
    <label for="lineLink">LINE 好友連結 <span class="dim">（選填）</span></label><input id="lineLink" name="lineLink" type="url" placeholder="https://line.me/ti/p/…" value="${p.lineLink}">
    <details><summary>怎麼取得好友連結？</summary><ol class="small"><li>打開 LINE 的「聊天」，點右上角的加號。</li><li>點「我的行動條碼」。</li><li>點「複製連結」，回來貼上。</li></ol><p class="small dim">填了之後，當月爐友可以一鍵加你好友。</p></details>
    <label for="diet">飲食限制 <span class="dim">（選填，給當月爐友看）</span></label><input id="diet" name="diet" maxlength="100" placeholder="例如：素食、海鮮過敏" value="${p.diet}">`;
  const values = (f) => ({ ...Object.fromEntries(f), sharePhone: f.get('sharePhone') === '' ? null : f.get('sharePhone') === '1', commit: f.has('commit'), consent: f.has('consent') });

  function signup() {
    if (!info.signupOpen) {
      put(view, html`<h1>還沒有你的報名資料</h1><div class="card"><p>報名期間是 ${md(info.signup.from)}–${md(info.signup.to)}，目前不開放報名。</p><p class="dim">如果你已經報名，請聯絡工作小組。</p></div>`);
      return;
    }
    put(view, html`<h1>爐邊會報名</h1><form class="card" novalidate>${fields({}, true)}
      <label class="check"><input type="checkbox" name="commit"><span>我能全程參加 4 到 10 月共 7 次聚餐，並擔任一次爐主。名單確定後無法退出。</span></label>
      <label class="check"><input type="checkbox" name="consent"><span>我同意學生會為了辦理爐邊會使用以上資料。工作小組可以看到完整資料；當月爐友只會看到姓名、屆班、飲食限制、LINE 好友連結，以及我同意顯示的手機。資料在活動結束後 30 天刪除。</span></label>
      <p class="err" role="alert"></p><button class="btn full">送出報名</button></form>`);
    submit($('form'), async (f) => { await api('signup', values(f)); toast('報名完成'); location.hash = '#/me'; await refresh(); });
  }
  function profile() {
    put(view, html`<h1>我的資料</h1><form class="card" novalidate>${fields(me.me, false)}<p class="err" role="alert"></p><button class="btn full">儲存</button></form>`);
    submit($('form'), async (f) => { await api('profile', values(f)); toast('已儲存'); await refresh(); });
  }

  // ---------- 回報表單（爐主與工作小組共用） ----------
  const reportForm = (s, m) => {
    const p = `2027-${String(m).padStart(2, '0')}-`;
    return html`<form class="report" novalidate>
      <label for="status">回報狀態</label><select id="status" name="status">${Object.entries(STATUS).map(([k, v]) => html`<option value="${k}" ${s.status === k ? 'selected' : ''}>${v}</option>`)}</select>
      <div class="when"><label for="date">聚餐日期</label><input id="date" name="date" type="date" min="${p}01" max="${p}${[4, 6, 9].includes(m) ? 30 : 31}" value="${s.date}">
      <label for="place">聚餐地點</label><input id="place" name="place" maxlength="60" placeholder="餐廳名稱" value="${s.place}"></div>
      <p class="err" role="alert"></p><button class="btn full">送出回報</button></form>`;
  };
  function wireReport(root, m, stove, after) {
    const f = $('.report', root), sync = () => { $('.when', f).hidden = $('[name=status]', f).value === 'none'; };
    $('[name=status]', f).onchange = sync; sync();
    submit(f, async (d) => { await api('report', { ...Object.fromEntries(d), month: m, stove }); toast('已更新回報'); await after(); });
  }

  // ---------- 我的分組 ----------
  const mate = (p) => html`<div class="person">
    <div class="row"><span><b>${p.name}</b>${p.me && '（你）'}<br><span class="dim small">${p.year} 屆 ${p.cls} 班</span></span>${p.host && html`<span class="tag booked">爐主</span>`}</div>
    ${p.diet && html`<div class="small">飲食：${p.diet}</div>`}
    ${!p.me && html`<div class="acts">${p.phone ? html`<a class="btn alt sm" href="tel:${p.phone}">${p.phone}</a>` : html`<span class="dim small">未公開手機</span>`}${p.lineLink && html`<a class="btn alt sm" href="${p.lineLink}" target="_blank" rel="noopener noreferrer">加 LINE 好友</a>`}</div>`}</div>`;

  function mine() {
    if (!me.months.length) {
      put(view, html`<h1>${me.me.name}，你好</h1><div class="card"><h2>報名已收到</h2><p>4 月名單會在 ${md(me.publish[4])} 公布，到時候回來這裡查詢。</p></div><a class="btn alt full" href="#/profile">查看或修改我的資料</a>`);
      return;
    }
    const last = me.months[me.months.length - 1].month, now = Number(me.today.slice(5, 7));
    if (!me.months.some((x) => x.month === month)) month = me.months.some((x) => x.month === now) ? now : last;
    const s = me.months.find((x) => x.month === month);
    put(view, html`<h1>${me.me.name}，你好</h1>
      <p class="dim">你是 <b>${me.hostMonth} 月</b>的爐主。${last < 10 && `${last + 1} 月名單 ${md(me.publish[last + 1])} 公布。`}</p>
      ${tabs('m', me.months.map((x) => [x.month, `${x.month} 月`]), month)}
      <section class="card ${s.isHost ? 'hot' : ''}">
        <div class="row"><div><span class="dim">${month} 月</span><div class="big">第 ${s.stove} 爐</div></div><div>${s.isHost ? '你是爐主' : '你是成員'}</div></div>
        <p>${tag(s.status)} ${s.date && html`${md(s.date)}，${s.place}`}</p>
        ${s.link ? html`<a class="btn line full" href="${s.link}" target="_blank" rel="noopener noreferrer">加入本月 LINE 群</a>` : html`<p class="dim">${s.isHost ? '請建立 LINE 群，再把邀請連結貼在下面。' : '爐主還沒有提供 LINE 群連結。'}</p>`}
      </section>
      ${s.isHost && html`<section class="card hot"><h2>爐主專區</h2>
        <form class="link" novalidate><label for="link">LINE 群邀請連結</label><input id="link" name="link" type="url" placeholder="https://line.me/R/ti/g/…" value="${s.link}"><p class="err" role="alert"></p><button class="btn alt full">儲存群連結</button></form>
        ${reportForm(s, month)}</section>`}
      <section class="card"><h2>本月爐友（${s.members.length} 人）</h2>${s.members.map(mate)}</section>`);
    each('[data-m]', (b) => { b.onclick = () => { month = Number(b.dataset.m); mine(); }; });
    if (s.isHost) {
      submit($('.link'), async (f) => { await api('link', { month, stove: s.stove, link: f.get('link') }); toast('已儲存群連結'); await refresh(); });
      wireReport(view, month, s.stove, refresh);
    }
  }

  // ---------- 工作小組 ----------
  async function admin() {
    const head = html`<h1>工作小組</h1>${tabs('t', [['progress', '進度'], ['people', '名單'], ['group', '分爐']], tab)}`;
    if (tab === 'people') await people(head); else if (tab === 'group') await grouping(head); else await progress(head);
    each('[data-t]', (b) => { b.onclick = () => { tab = b.dataset.t; go(); }; });
  }

  async function progress(head) {
    const d = await api('admin/overview');
    if (!d.locked) { put(view, html`${head}<div class="card"><p>還沒有分爐。名單核對完後，到「分爐」產生 7 個月的分組。</p></div>`); return; }
    if (!am) am = Math.min(10, Math.max(4, Number(d.today.slice(5, 7))));
    const all = d.stoves.filter((s) => s.month === am), n = (k) => all.filter((s) => s.status === k).length;
    const list = all.filter((s) => (filter === 'all' ? true : filter === 'nolink' ? !s.link : s.status === filter));
    const names = [['none', '未回報'], ['booked', '已約好'], ['done', '已聚餐'], ['nolink', `缺群連結 ${all.filter((s) => !s.link).length}`], ['all', `全部 ${all.length}`]];
    put(view, html`${head}${tabs('m', [4, 5, 6, 7, 8, 9, 10].map((m) => [m, `${m} 月`]), am)}
      ${d.today < d.publish[am] ? html`<p class="dim">${am} 月名單 ${md(d.publish[am])} 公布，同學目前還看不到。</p>` : d.notified.includes(am) ? html`<p class="dim">已用 LINE 通知 ${am} 月爐主。</p>` : html`<div class="card"><p>還沒有用 LINE 通知 ${am} 月的 ${all.length} 位爐主。</p><button type="button" class="btn full" id="notify">通知 ${am} 月爐主</button><p class="small dim">會用掉 ${all.length} 則 LINE 免費訊息，只有加官方帳號好友的人收得到。</p></div>`}
      <div class="nums"><div><b>${n('none')}</b>未回報</div><div><b>${n('booked')}</b>已約好</div><div><b>${n('done')}</b>已聚餐</div></div>
      ${tabs('f', names, filter)}
      <section class="card">${list.length ? list.map((s) => html`<div class="person">
        <div class="row"><span><b>第 ${s.stove} 爐　${s.host.name}</b><br><span class="dim small">${s.host.year} 屆 ${s.host.cls} 班</span></span>${tag(s.status)}</div>
        ${s.date && html`<div class="small">${md(s.date)}，${s.place}</div>`}${!s.link && html`<div class="small dim">還沒有 LINE 群連結</div>`}
        <div class="acts"><a class="btn alt sm" href="tel:${s.host.phone}">打電話</a><button type="button" class="btn alt sm" data-copy="${s.stove}">複製提醒</button><button type="button" class="btn alt sm" data-edit="${s.stove}">代填</button></div>
        <div data-slot="${s.stove}"></div></div>`) : html`<p>沒有符合的爐。</p>`}</section>`);
    each('[data-m]', (b) => { b.onclick = () => { am = Number(b.dataset.m); go(); }; });
    if ($('#notify')) $('#notify').onclick = async (e) => {
      if (!window.confirm(`要傳 LINE 訊息給 ${am} 月的 ${all.length} 位爐主嗎？送出後無法收回。`)) return;
      e.target.disabled = true;
      try { const r = await api('admin/notify', { month: am }); toast(`已送出給 ${r.sent} 位爐主`); await go(); } catch (x) { toast(x.message); e.target.disabled = false; }
    };
    each('[data-f]', (b) => { b.onclick = () => { filter = b.dataset.f; go(); }; });
    each('[data-copy]', (b) => { b.onclick = async () => {
      const s = all.find((x) => x.stove === Number(b.dataset.copy));
      const need = [!s.link && '貼上 LINE 群連結', s.status === 'none' && '回報聚餐日期和地點', s.status === 'booked' && '聚餐後回報「已聚餐」'].filter(Boolean).join('，並');
      const t = `${s.host.name}你好，你是爐邊會 ${am} 月第 ${s.stove} 爐的爐主。${need ? `請到網站${need}，謝謝！` : '謝謝你完成回報！'}\n${location.origin}${location.pathname}`;
      try { await navigator.clipboard.writeText(t); toast('已複製提醒文字'); } catch { window.prompt('請複製這段文字', t); }
    }; });
    each('[data-edit]', (b) => { b.onclick = () => {
      const s = all.find((x) => x.stove === Number(b.dataset.edit)), slot = $(`[data-slot="${s.stove}"]`), open = slot.innerHTML;
      each('[data-slot]', (x) => { x.innerHTML = ''; });
      if (!open) { put(slot, reportForm(s, am)); wireReport(slot, am, s.stove, go); }
    }; });
  }

  // ---------- 試算表（CSV） ----------
  const COLS = [['id', '編號'], ['name', '姓名'], ['year', '屆別'], ['cls', '班別'], ['phone', '手機'], ['email', 'Email'], ['sharePhone', '公開手機'], ['lineLink', 'LINE好友連結'], ['diet', '飲食限制'], ['status', '名單狀態']];
  const dash = (v) => String(v || '').replace(/^(\d{4})(\d{3})(\d{3})$/, '$1-$2-$3'); // 加上 -，試算表才不會吃掉開頭的 0
  const cell = (v) => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; return `"${s.replace(/"/g, '""')}"`; }; // 避免內容被當成公式
  function download(name, rows) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([`\ufeff${rows.map((r) => r.map(cell).join(',')).join('\r\n')}`], { type: 'text/csv' }));
    a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }
  function parseCsv(t) {
    const rows = [[]]; let v = '', quoted = false;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (quoted) { if (c !== '"') v += c; else if (t[i + 1] === '"') { v += '"'; i++; } else quoted = false; }
      else if (c === '"' && v === '') quoted = true;
      else if (c === ',') { rows[rows.length - 1].push(v); v = ''; }
      else if (c === '\n') { rows[rows.length - 1].push(v.replace(/\r$/, '')); v = ''; rows.push([]); }
      else v += c;
    }
    rows[rows.length - 1].push(v.replace(/\r$/, ''));
    return rows.filter((r) => r.some((x) => x.trim()));
  }
  function readPeople(buf) {
    if (new Uint8Array(buf.slice(0, 2)).join() === '80,75') throw new Error('這是 Excel 檔，請先另存成 CSV 再匯入');
    let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { t = new TextDecoder('big5').decode(buf); }
    const [head = [], ...rows] = parseCsv(t.replace(/^\ufeff/, '')), at = COLS.map(([k, n]) => [k, head.findIndex((x) => x.trim() === n)]).filter(([k, i]) => i >= 0 && k !== 'sharePhone');
    if (!at.some(([k]) => k === 'id')) throw new Error('找不到「編號」欄，請用下載的名單修改');
    const back = Object.fromEntries(Object.entries(REVIEW).map(([k, v]) => [v, k]));
    return rows.map((r) => Object.fromEntries(at.map(([k, i]) => { const v = (r[i] || '').trim().replace(/^'(?=[=+\-@])/, ''); return [k, k === 'status' ? back[v] || v : v]; })));
  }

  async function people(head) {
    const d = await api('admin/people'), n = (k) => d.people.filter((p) => p.status === k).length;
    put(view, html`${head}<p id="sum"></p>
      <details class="card"><summary>匯出或匯入試算表</summary>
        <div class="acts"><button type="button" class="btn alt sm" id="xp">下載名單</button>${d.locked && html`<button type="button" class="btn alt sm" id="xg">下載分組</button>`}</div>
        <p class="small dim">下載的檔案有個資，請勿轉傳，用完刪除。</p>
        <label for="file">匯入修改後的名單</label><input id="file" type="file" accept=".csv,text/csv">
        <p class="small dim">先下載名單，在 Excel 或 Google 試算表修改後存成 CSV，再選這個檔案。請保留「編號」欄。「公開手機」只有本人能改，匯入時會略過。</p><div id="diff"></div></details>
      <label for="q">搜尋姓名、屆別或手機</label><input id="q" type="search"><section class="card" id="list"></section>`);
    $('#xp').onclick = () => download('爐邊會名單.csv', [COLS.map((c) => c[1]), ...d.people.map((p) => COLS.map(([k]) => (k === 'phone' ? dash(p[k]) : k === 'sharePhone' ? (p[k] ? '是' : '否') : k === 'status' ? REVIEW[p[k]] : p[k])))]);
    if ($('#xg')) $('#xg').onclick = async () => { try {
      const g = await api('admin/groups');
      download('爐邊會分組.csv', [['月份', '爐號', '角色', '姓名', '屆別', '班別', '手機', 'LINE群連結', '回報狀態', '聚餐日期', '聚餐地點'], ...g.rows.map((r) => [r.month, r.stove, r.host ? '爐主' : '成員', r.name, r.year, r.cls, dash(r.phone), r.link, STATUS[r.status], r.date, r.place])]);
    } catch (e) { toast(e.message); } };
    $('#file').onchange = async (e) => {
      const f = e.target.files[0], box = $('#diff'); if (!f) return;
      try {
        const rows = readPeople(await f.arrayBuffer()), r = await api('admin/import', { rows });
        const show = (k, v) => (k === 'status' ? REVIEW[v] : v) || '（空白）', label = Object.fromEntries(COLS);
        put(box, html`<p><b>共 ${r.total} 筆，會修改 ${r.changes.length} 人。</b></p>${r.errors.length > 0 && html`<p class="err">有 ${r.errors.length} 個錯誤，修正後才能匯入：</p><ul class="small">${r.errors.slice(0, 20).map((x) => html`<li>${x}</li>`)}</ul>`}
          <ul class="small">${r.changes.slice(0, 50).map((c) => html`<li>${c.name}：${Object.keys(c.patch).map((k) => `${label[k]} ${show(k, c.before[k])} → ${show(k, c.patch[k])}`).join('；')}</li>`)}</ul>${r.changes.length > 50 && html`<p class="small dim">只列出前 50 人。</p>`}
          ${!r.errors.length && r.changes.length > 0 && html`<button type="button" class="btn full" id="apply">確認修改 ${r.changes.length} 人</button>`}`);
        if ($('#apply')) $('#apply').onclick = async (ev) => { ev.target.disabled = true; try { const x = await api('admin/import', { rows, apply: true }); toast(`已修改 ${x.changes.length} 人`); await go(); } catch (x) { toast(x.message); ev.target.disabled = false; } };
      } catch (x) { put(box, html`<p class="err">${x.message}</p>`); }
      e.target.value = '';
    };
    const show = () => {
      const count = {}; d.people.filter((p) => p.status !== 'rejected').forEach((p) => { const k = `${p.name}|${p.year}`; count[k] = (count[k] || 0) + 1; });
      const twins = new Set(Object.keys(count).filter((k) => count[k] > 1));
      $('#sum').textContent = `共 ${d.people.length} 人：已核對 ${n('ok')}、待核對 ${n('pending')}、不列入 ${n('rejected')}`;
      const q = $('#q').value.trim();
      const l = d.people.filter((p) => !q || p.name.includes(q) || String(p.year) === q || p.phone.includes(q)).sort((a, b) => (b.status === 'pending') - (a.status === 'pending'));
      put($('#list'), html`${l.slice(0, 50).map((p) => html`<div class="person"><div class="row"><span><b>${p.name}</b><br><span class="dim small">${p.year} 屆 ${p.cls} 班｜${p.phone}</span></span>${tag(p.status, REVIEW)}</div>
        ${p.staff && html`<div class="small dim">工作小組</div>`}${twins.has(`${p.name}|${p.year}`) && html`<div class="small err">同屆有同名的報名，請確認是否重複</div>`}
        <div class="acts">${!d.locked && html`${p.status !== 'ok' && html`<button type="button" class="btn sm" data-id="${p.id}" data-s="ok">核對無誤</button>`}${p.status !== 'rejected' && html`<button type="button" class="btn alt sm" data-id="${p.id}" data-s="rejected">不列入</button>`}`}<button type="button" class="btn alt sm" data-who="${p.id}">修改</button></div><div data-slot="${p.id}"></div></div>`)}
        ${l.length > 50 && html`<p class="dim">只顯示前 50 筆，請用搜尋縮小範圍。</p>`}${!l.length && html`<p>找不到符合的人。</p>`}`);
      each('[data-id]', (b) => { b.onclick = async () => {
        b.disabled = true;
        try { await api('admin/person', { id: b.dataset.id, status: b.dataset.s }); d.people.find((p) => p.id === b.dataset.id).status = b.dataset.s; show(); toast('已更新'); } catch (e) { toast(e.message); b.disabled = false; }
      }; });
      each('[data-who]', (b) => { b.onclick = () => {
        const p = d.people.find((x) => x.id === b.dataset.who), slot = b.closest('.person').querySelector('[data-slot]'), open = slot.innerHTML;
        each('[data-slot]', (x) => { x.innerHTML = ''; }); if (open) return;
        put(slot, html`<form novalidate><label for="en">姓名</label><input id="en" name="name" maxlength="30" value="${p.name}">
          <div class="two"><div><label for="ey">屆別</label><select id="ey" name="year">${info.years.map((y) => html`<option value="${y}" ${y === p.year ? 'selected' : ''}>${y} 屆</option>`)}</select></div><div><label for="ec">班別</label><select id="ec" name="cls">${info.classes.map((c) => html`<option value="${c}" ${c === p.cls ? 'selected' : ''}>${c} 班</option>`)}</select></div></div>
          <label class="check"><input type="checkbox" name="staff" ${p.staff ? 'checked' : ''}><span>工作小組權限：可以看到全部同學的資料</span></label><p class="err" role="alert"></p><button class="btn full">儲存</button></form>`);
        submit($('form', slot), async (f) => {
          const v = { name: f.get('name'), year: Number(f.get('year')), cls: f.get('cls'), staff: f.has('staff') };
          await api('admin/person', { id: p.id, ...v }); Object.assign(p, v); toast('已儲存'); show();
        });
      }; });
    };
    $('#q').oninput = show; show();
  }

  async function grouping(head) {
    const d = await api('admin/overview');
    if (d.locked) { put(view, html`${head}<div class="card"><h2>分爐已鎖定</h2><p>7 個月共 ${d.stoves.length} 爐次，名單不能再更動。每月到公布日會自動開放給同學查看。</p></div>`); return; }
    const t = trial && trial.stats;
    put(view, html`${head}<div class="card"><h2>自動分爐</h2><p>用已核對的名單，一次產生 7 個月的分組和爐主輪值。試算不會影響任何人。</p><button type="button" class="btn full" id="try">${t ? '換一組再試算' : '開始試算'}</button><p class="err" role="alert"></p></div>
      ${t && html`<div class="card hot"><h2>試算結果</h2><ul><li>${t.people} 人，每人剛好當一次爐主</li><li>重複同爐：${t.repeats} 次</li><li>每爐人數：${Object.entries(t.sizes).map(([k, v]) => `${k} 人 × ${v} 爐次`).join('、')}</li><li>全爐都不同屆：${t.stovesAllDifferent}／${t.stoves} 爐次</li><li>同一爐最多 ${t.maxSameYear} 人同屆</li></ul>
      ${trial.pending ? html`<p class="err">還有 ${trial.pending} 人沒有核對，處理完才能鎖定。</p>` : html`<label class="check"><input type="checkbox" id="sure"><span>名單已確認。鎖定後不能重新分爐。</span></label><button type="button" class="btn full" id="lock" disabled>鎖定這組結果</button>`}</div>`}`);
    const er = $('.err');
    $('#try').onclick = async (e) => {
      e.target.disabled = true; e.target.textContent = '計算中…';
      try { const seed = 1 + Math.floor(Math.random() * 1e6); trial = { seed, ...await api('admin/preview', { seed }) }; await go(); } catch (x) { er.textContent = x.message; e.target.disabled = false; e.target.textContent = '開始試算'; }
    };
    if (!$('#lock')) return;
    $('#sure').onchange = (e) => { $('#lock').disabled = !e.target.checked; };
    $('#lock').onclick = async (e) => {
      e.target.disabled = true;
      try { await api('admin/lock', { seed: trial.seed, people: trial.stats.people }); trial = null; toast('分爐已鎖定'); await refresh(); } catch (x) { er.textContent = x.message; er.scrollIntoView(); }
    };
  }

  // ---------- 換頁 ----------
  const fail = (e) => { put(view, html`<div class="card"><p class="err">${e.message}</p><button type="button" class="btn" id="again">再試一次</button></div>`); $('#again').onclick = refresh; };
  async function go() {
    const p = location.hash.slice(2), reg = me && me.registered;
    document.body.classList.remove('wide');
    const links = token && me ? [reg && ['me', '我的分組'], reg && ['profile', '我的資料'], reg && me.me.staff && ['admin', '工作小組'], ['out', '登出']].filter(Boolean) : [];
    put($('#nav'), links.map(([k, v]) => html`<a href="#/${k}" class="${p === k ? 'on' : ''}">${v}</a>`));
    try {
      if (p === 'out') { keep(null); me = null; who = ''; demoBar(); location.hash = '#/'; return; }
      if (!token || !me) home();
      else if (!reg) signup();
      else if (p === 'profile') profile();
      else if (p === 'admin' && me.me.staff) await admin();
      else if (p === 'me') mine();
      else home();
    } catch (e) { fail(e); }
  }
  async function refresh() {
    try { info = await api('info'); if (token) me = await api('me'); } catch (e) { if (!info || token) { fail(e); return; } }
    await go();
  }

  // ---------- 測試列：只有本機測試伺服器會出現 ----------
  function demoBar() {
    if (!demo) return;
    put($('#demo'), html`<div><p>測試版｜假資料｜模擬今天 ${demo.today}｜<a href="/chat">試 LINE 小幫手</a></p>
      <select id="scene" aria-label="測試情境"><option value="event">活動進行中</option><option value="signup" ${demo.today < '2027-03' ? 'selected' : ''}>報名期間</option></select>
      <select id="who" aria-label="測試身分"><option value="">選擇身分登入</option>${demo.users.map((u) => html`<option value="${u.id}" ${u.id === who ? 'selected' : ''}>${u.label}</option>`)}</select></div>`);
    $('#scene').onchange = async (e) => {
      await api('demo/scene', { scene: e.target.value });
      keep(null); me = null; who = ''; month = null; am = null; trial = null; tab = 'progress';
      demo = await api('demo'); demoBar(); history.replaceState(null, '', '#/'); await refresh();
    };
    $('#who').onchange = async (e) => {
      who = e.target.value; if (!who) return;
      month = null; keep((await api('demo/login', { id: who })).token);
      history.replaceState(null, '', who === 'demo-1' ? '#/admin' : '#/me'); await refresh(); window.scrollTo(0, 0);
    };
  }
  window.addEventListener('hashchange', () => { window.scrollTo(0, 0); go(); });
  (async () => {
    if (cfg.demo) { try { demo = await api('demo'); demoBar(); } catch { /* 沒有測試資料 */ } }
    let failed = null; try { await fromLine(); } catch (e) { failed = e; }
    await refresh();
    if (failed && $('.err')) $('.err').textContent = failed.message;
  })();
})();
