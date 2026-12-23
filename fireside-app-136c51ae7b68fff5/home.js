'use strict';
// 首頁內容（圖、規則、時程）。網站首頁和給管理團隊的預覽頁共用這一份。
((root) => {
  // ---------- 時程：要改日期改這裡（報名與公布日另外也要改 functions/lib/rules.js） ----------
  const PLAN = [
    { name: '網站開發', when: '12/23–1/10', from: '2026-12-23', to: '2027-01-10', text: '用假資料完成報名、分組、回報和 LINE 小幫手，並部署上線。' },
    { name: '小規模試用', when: '1/10–1/24', from: '2027-01-10', to: '2027-01-24', text: '工作小組和少數同學實際操作，修正問題。' },
    { name: '開放報名', when: '1/25–2/25', from: '2027-01-25', to: '2027-02-25', text: '同學用 LINE 登入，在網站上填報名表。', key: true },
    { name: '核對名單與分爐', when: '2/26–3/14', from: '2027-02-26', to: '2027-03-14', text: '工作小組核對名單，一次排好 7 個月的分組與爐主，之後不再更動。' },
    { name: '公布 4 月名單', when: '3/15', from: '2027-03-15', to: '2027-03-15', text: '同學上網站或問 LINE 小幫手，查自己的爐友。', key: true },
    { name: '每月聚餐，共 7 次', when: '4 月–10 月', from: '2027-04-01', to: '2027-10-31', text: '每月換一批爐友，由當月爐主約時間和地點。', key: true },
    { name: '公布下個月名單', when: '4 月到 9 月，每月 18 日', dots: ['2027-04-18', '2027-05-18', '2027-06-18', '2027-07-18', '2027-08-18', '2027-09-18'], text: '同時通知下個月爐主建立 LINE 群。' },
    { name: '學生會交接', when: '6/30', from: '2027-06-30', to: '2027-06-30', text: '活動還有 4 個月，帳號和工作小組要一起交接。' },
    { name: '刪除個人資料', when: '11/30 前', from: '2027-11-01', to: '2027-11-30', text: '活動結束後 30 天內刪除報名資料。' },
  ];
  const DAY = 864e5, START = Date.parse('2026-12-01'), SPAN = 365;
  const at = (d) => ((Date.parse(d) - START) / DAY / SPAN) * 100;
  const months = Array.from({ length: 12 }, (_, i) => { const y = i ? 2027 : 2026, m = i || 12; return { m, x: at(`${y}-${String(m).padStart(2, '0')}-01`) }; });
  const axis = `<div class="axis" aria-hidden="true">${months.map((o) => `<span style="left:${o.x.toFixed(2)}%">${o.m}月</span>`).join('')}</div>`;
  const mark = (a, b, key) => `<i class="${key ? 'key' : ''}" style="left:${at(a).toFixed(2)}%;width:${Math.max(0, at(b) - at(a) + 0.27).toFixed(2)}%"></i>`;
  const plan = () => `${axis}<ol class="plan">${PLAN.map((p) => `<li><div><b>${p.name}</b><span>${p.when}</span></div>
    <div class="track" aria-hidden="true">${months.slice(1).map((o) => `<u style="left:${o.x.toFixed(2)}%"></u>`).join('')}${p.dots ? p.dots.map((d) => mark(d, d, true)).join('') : mark(p.from, p.to, p.key)}</div><p>${p.text}</p></li>`).join('')}</ol>`;

  // ---------- 主視覺：俯視的圓桌，七個人圍著一鍋 ----------
  const COATS = ['#ff6b4a', '#6fa8a0', '#f2c14e', '#8b7fc7', '#e58fa3', '#5d8fc4', '#c98a5b'];
  const HAIR = ['#2a1a22', '#4a2f28', '#1f1a26', '#6b6470', '#33222a', '#251c2c', '#54382c'];
  const seat = (i) => `<g transform="rotate(${(i * 360) / 7} 320 320)">
    <path d="M262 92c4-34 28-46 58-46s54 12 58 46c-8 16-24 14-30 34l-10-4c0-18 2-20-18-20s-18 2-18 20l-10 4c-6-20-22-18-30-34z" fill="${COATS[i]}"/>
    <path d="M320 46c30 0 54 12 58 46-8 16-24 14-30 34l-10-4c0-18 2-20-18-20z" fill="#1a0820" opacity=".18"/>
    <circle cx="320" cy="68" r="25" fill="${HAIR[i]}"/><path d="M303 80a22 22 0 0 0 34 0" fill="none" stroke="#ffd9a0" stroke-width="3" opacity=".55" stroke-linecap="round"/>
    <circle cx="323" cy="169" r="25" fill="#6b2f1d" opacity=".45"/><circle cx="320" cy="164" r="25" fill="#fff4e2"/><circle cx="320" cy="164" r="18" fill="${i % 3 ? '#f3dcbc' : '#e9a37f'}"/>
    <path d="M356 142l-6 48M363 143l-6 48" stroke="#7a2c1e" stroke-width="3.5" stroke-linecap="round"/><circle cx="277" cy="172" r="10" fill="#ffe3ad"/><circle cx="277" cy="172" r="6.500" fill="#c4553a"/></g>`;
  const plate = (a, fill, bits) => `<g transform="rotate(${a} 320 320)"><ellipse cx="323" cy="217" rx="27" ry="17" fill="#6b2f1d" opacity=".4"/><ellipse cx="320" cy="213" rx="27" ry="17" fill="${fill}"/>${bits}</g>`;
  const greens = '<path d="M302 214q8-14 18-4 8-12 18 2-6 12-18 8-12 6-18-6z" fill="#5f9e55"/>';
  const meat = '<path d="M303 216q5-12 12-3 5-11 12-2 5-9 11 3-8 8-18 6-11 4-17-4z" fill="#e0655a"/><path d="M308 214q5-4 7 1M320 213q5-4 7 1" stroke="#ffd9d0" stroke-width="2.500" fill="none"/>';
  const corn = '<circle cx="310" cy="213" r="8" fill="#f4c542"/><circle cx="326" cy="211" r="8" fill="#f4c542"/><circle cx="310" cy="213" r="3" fill="#fff1c4"/><circle cx="326" cy="211" r="3" fill="#fff1c4"/>';
  const table = `<svg class="table" viewBox="0 0 640 640" role="img" aria-label="七個人圍坐圓桌吃火鍋，其中一位是這個月的爐主">
    <defs><radialGradient id="glow"><stop offset="0" stop-color="#ffb35c" stop-opacity=".75"/><stop offset=".55" stop-color="#ff6b4a" stop-opacity=".28"/><stop offset="1" stop-color="#ff6b4a" stop-opacity="0"/></radialGradient>
    <radialGradient id="wood"><stop offset=".25" stop-color="#f6b56c"/><stop offset="1" stop-color="#b8603a"/></radialGradient><clipPath id="pot"><circle cx="320" cy="320" r="66"/></clipPath></defs>
    <circle cx="320" cy="320" r="318" fill="url(#glow)"/>${COATS.map((_, i) => seat(i).replace(/<circle cx="323" cy="169"[\s\S]*$/, '</g>')).join('')}
    <circle cx="328" cy="332" r="204" fill="#14061a" opacity=".5"/><circle cx="320" cy="320" r="204" fill="#8a3f28"/><circle cx="320" cy="320" r="196" fill="url(#wood)"/>
    <g fill="none" stroke="#9c4c2e" stroke-opacity=".35" stroke-width="2"><circle cx="320" cy="320" r="178"/><circle cx="320" cy="320" r="112"/></g>
    ${COATS.map((_, i) => seat(i).replace(/<path d="M262[\s\S]*?(?=<circle cx="323" cy="169")/, '')).join('')}
    ${plate(26, '#fff4e2', greens)}${plate(77, '#f7d9c4', meat)}${plate(129, '#fff4e2', corn)}${plate(180, '#f7d9c4', greens)}${plate(232, '#fff4e2', meat)}${plate(284, '#f7d9c4', corn)}${plate(334, '#fff4e2', meat)}
    <circle cx="326" cy="329" r="80" fill="#6b2f1d" opacity=".5"/><path d="M236 306h168v28H236z" fill="#4d4452"/><circle cx="320" cy="320" r="76" fill="#cfc6cf"/><circle cx="320" cy="320" r="70" fill="#776c7c"/>
    <g clip-path="url(#pot)"><path d="M254 254h132v132H254z" fill="#fbe6c3"/><path d="M320 254a33 33 0 0 1 0 66 33 33 0 0 0 0 66h-70V254z" fill="#d93a24"/>
    <path d="M320 254a33 33 0 0 1 0 66 33 33 0 0 0 0 66" fill="none" stroke="#a59aa8" stroke-width="5"/>
    <g fill="#ff8a5c"><circle cx="284" cy="296" r="9"/><circle cx="300" cy="284" r="5"/><circle cx="276" cy="336" r="6"/></g><circle cx="293" cy="326" r="10" fill="#f8ead4"/><circle cx="284" cy="352" r="8" fill="#f8ead4"/>
    <path d="M340 336q12-14 24 0-4 14-14 10-10 4-10-10z" fill="#6bab5c"/><circle cx="362" cy="304" r="10" fill="#f4c542"/><circle cx="362" cy="304" r="4" fill="#fff1c4"/><circle cx="345" cy="362" r="8" fill="#e8a98c"/></g>
    <g class="steam" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".55"><path d="M296 300q-14-18 0-34t0-34"/><path d="M322 292q-14-18 0-34t0-34"/><path d="M348 300q-14-18 0-34t0-34"/></g>
    <g><path d="M388 34h148a20 20 0 0 1 20 20v8a20 20 0 0 1-20 20H388l-28-14z" fill="#fff4e2"/><text x="458" y="66" text-anchor="middle" font-size="23" font-weight="700" fill="#3b1230">這個月的爐主</text></g></svg>`;

  // ---------- 小插圖 ----------
  const head = (x, y, c, h = '#2a1a22') => `<path d="M${x - 17} ${y + 34}q0-20 17-20t17 20z" fill="${c}"/><circle cx="${x}" cy="${y}" r="12" fill="#ffd9b0"/><path d="M${x - 13} ${y}q0-14 13-14t13 14q-6-6-13-6t-13 6z" fill="${h}"/>`;
  const art = {
    shuffle: `<svg viewBox="0 0 280 150" aria-hidden="true"><ellipse cx="68" cy="104" rx="54" ry="20" fill="#c9713f"/><ellipse cx="68" cy="99" rx="54" ry="20" fill="#f6b56c"/><ellipse cx="212" cy="104" rx="54" ry="20" fill="#c9713f"/><ellipse cx="212" cy="99" rx="54" ry="20" fill="#f6b56c"/>${head(38, 48, '#6fa8a0')}${head(68, 40, '#ff6b4a')}${head(98, 48, '#f2c14e')}${head(182, 48, '#8b7fc7')}${head(212, 40, '#e58fa3', '#6b6470')}${head(242, 48, '#5d8fc4')}<path d="M112 22q28-20 56 0M168 128q-28 20-56 0" fill="none" stroke="#ffd58a" stroke-width="5" stroke-linecap="round"/><path d="M160 10l12 14-18 2zM120 140l-12-14 18-2z" fill="#ffd58a"/></svg>`,
    host: `<svg viewBox="0 0 280 150" aria-hidden="true"><path d="M20 126h240" stroke="#8d5b86" stroke-width="3"/>${[0, 1, 2, 3, 4, 5, 6].map((i) => (i === 2 ? '' : head(32 + i * 36, 88, ['#6fa8a0', '#f2c14e', '', '#8b7fc7', '#e58fa3', '#5d8fc4', '#c98a5b'][i], ['#2a1a22', '#4a2f28', '', '#6b6470', '#33222a', '#251c2c', '#54382c'][i]))).join('')}<g transform="translate(104 66) scale(1.450)">${head(0, 0, '#ff6b4a')}</g><path d="M84 40l6-22 14 12 14-12 6 22z" fill="#ffd58a"/></svg>`,
    report: `<svg viewBox="0 0 280 150" aria-hidden="true"><rect x="34" y="10" width="78" height="134" rx="13" fill="#170a1c"/><rect x="40" y="18" width="66" height="118" rx="8" fill="#fff4e2"/><rect x="48" y="28" width="50" height="22" rx="8" fill="#06c755"/><rect x="48" y="58" width="38" height="7" rx="3.500" fill="#d9b9a8"/><rect x="48" y="71" width="46" height="7" rx="3.500" fill="#d9b9a8"/><circle cx="73" cy="108" r="17" fill="#ff6b4a"/><path d="M65 108l6 7 11-13" fill="none" stroke="#fff" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/><path d="M126 76h34" stroke="#ffd58a" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 11"/><path d="M166 66l14 10-14 10z" fill="#ffd58a"/><rect x="190" y="34" width="72" height="84" rx="8" fill="#fff4e2"/><path d="M190 42a8 8 0 0 1 8-8h56a8 8 0 0 1 8 8v12h-72z" fill="#ff6b4a"/>${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<rect x="${199 + (i % 3) * 20}" y="${64 + Math.floor(i / 3) * 17}" width="14" height="11" rx="3" fill="${i === 4 ? '#06c755' : '#ecd3bf'}"/>`).join('')}</svg>`,
  };

  const phone = (title, body, note) => `<figure><div class="phone"><div class="screen">${body}</div></div><figcaption><b>${title}</b>${note}</figcaption></figure>`;
  const phones = `<div class="phones">
    ${phone('同學：我的分組', '<small>4 月</small><strong>第 11 爐</strong><em class="ok">已約好　4/28</em><a class="g">加入本月 LINE 群</a><p><b>曾美玲</b><i>爐主</i><br>113 屆 D 班</p><p><b>徐家豪</b><br>114 屆 C 班<span>加 LINE 好友</span></p><p><b>賴柏翰</b><br>90 屆 C 班<span>加 LINE 好友</span></p>', '用 LINE 登入，查爐號、爐友和群組。')}
    ${phone('LINE 小幫手', '<q>我這個月有哪些成員？</q><s>4 月第 11 爐<br>【爐主】曾美玲<br>・徐家豪　114 屆<br>・賴柏翰　90 屆<br>・還有 4 位爐友</s><q>已約好 4/28 示範餐廳</q><s>收到！網站已同步更新。</s>', '私訊查爐友；爐主可以在群組直接回報。')}
    ${phone('工作小組：進度', '<small>4 月，共 34 爐</small><div class="n"><b>4<br><u>未回報</u></b><b>5<br><u>已約好</u></b><b>25<br><u>已聚餐</u></b></div><p><b>第 12 爐　徐靜宜</b><br>還沒回報<span>複製提醒</span></p><p><b>第 23 爐　葉怡君</b><br>還沒回報<span>複製提醒</span></p>', '看哪幾爐還沒回報，直接提醒爐主。')}</div>`;

  const team = `<section class="band team" id="team"><div class="in"><h2>目前進度</h2><ul>
    <li>報名、查分組、爐主回報、進度總覽、自動分爐和 LINE 小幫手都已做出測試版。</li>
    <li>目前只用假資料測試，還沒有收集任何同學的資料。</li>
    <li>以 238 人試算，7 個月下來沒有人重複同爐，每人剛好當一次爐主。</li>
    <li>還要建立正式帳號、部署上線，再用真的 LINE 測試。</li></ul></div></section>`;

  // preview：給管理團隊的版本；login：登入區塊的 HTML（網站用）
  root.fireHome = ({ preview = false, login = '' } = {}) => `<div class="beta"><b>測試版</b><span>${preview ? '這是規劃草案，供管理團隊討論。尚未開放報名，' : '功能測試中，正式報名 1/25 開始。測試期間填的資料會在正式報名前清除，'}示範畫面裡的姓名和回報都是假資料。</span></div>
    <section class="hero"><div class="in"><div class="say"><h1>爐邊會</h1><p class="lead">每個月，和另外六位同學圍一張桌子。</p><p>2027 年 4 月到 10 月，每月聚餐一次，共 7 次。每次重新分爐，認識新的爐友。</p>${login || '<p><a class="btn" href="#plan">看整體時程</a></p>'}</div>${table}</div></section>
    <section class="band facts"><div class="in"><dl><div><dt>預計參加</dt><dd>238<small>人</small></dd></div><div><dt>每月分成</dt><dd>34<small>爐</small></dd></div><div><dt>每爐</dt><dd>7<small>人</small></dd></div><div><dt>每人當爐主</dt><dd>1<small>次</small></dd></div></dl></div></section>
    <section class="band how"><div class="in"><h2>怎麼進行</h2><div class="three">
      <div>${art.shuffle}<h3>每月換一批爐友</h3><p>系統一次排好 7 個月，盡量不重複同爐，也盡量安排不同屆。</p></div>
      <div>${art.host}<h3>輪流當爐主</h3><p>每人剛好當一次。爐主負責建 LINE 群、約時間和地點。</p></div>
      <div>${art.report}<h3>約好和聚餐後回報</h3><p>在網站或 LINE 群都能回報，兩邊同步，工作小組隨時看得到。</p></div></div>
      <p class="safe">電話只給當月同爐的人看，而且要本人同意。報名後名單確定，中途不加入也不退出。</p></div></section>
    <section class="band when" id="plan"><div class="in"><h2>整體時程</h2><p>2026 年 12 月到 2027 年 11 月</p>${plan()}</div></section>
    <section class="band see"><div class="in"><h2>三個主要畫面</h2>${phones}</div></section>
    ${preview ? team : ''}<footer class="foot">台大 EMBA 第23屆學生會　爐邊會工作小組</footer>`;
})(typeof window === 'undefined' ? module.exports : window);
