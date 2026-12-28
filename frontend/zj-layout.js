import './zj-layout.css';

const one = (sel, root = document) => root.querySelector(sel);
function element(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text) n.textContent = text;
  return n;
}
function link(href, text, cls) {
  const a = element('a', cls, text);
  a.href = href;
  return a;
}
function toggle(target, title) {
  const btn = element('button', 'dd-toggle', title + ' ▾');
  btn.type = 'button';
  btn.setAttribute('aria-expanded', 'false');
  btn.onclick = () => {
    const open = target.classList.toggle('dd-open');
    btn.setAttribute('aria-expanded', String(open));
    window.dispatchEvent(new Event('resize'));
  };
  return btn;
}

function navbar(menu, base) {
  const nav = element('nav', 'dd-nav');
  const home = link(base, 'DDJ', 'dd-brand');
  home.title = 'DandanJudge';
  nav.append(home);
  for (const [path, label] of [['p','Problems'],['record','Submissions'],['ranking','Rank'],['discuss','Forum'],['contest','Contest']]) {
    const item = one('a[href="' + base + path + '"], a[href^="' + base + path + '?"]', menu);
    if (!item) continue;
    nav.append(link(item.getAttribute('href'), label, item.classList.contains('nav--active') ? 'current' : ''));
  }
  const search = element('form');
  search.action = base + 'p';
  const input = element('input');
  input.name = 'q';
  input.placeholder = '搜尋題目關鍵字、題號';
  const button = element('button', 'icon icon-search');
  button.setAttribute('aria-label','搜尋');
  search.append(input, button);
  if (document.documentElement.dataset.page === 'problem_main') {
    input.value = new URLSearchParams(location.search).get('q') || '';
    const mobile = search.cloneNode(true);
    mobile.className = 'dd-mobile-search';
    one('.header--mobile .columns')?.append(mobile);
  }
  nav.append(search);
  const account = one('.nav__list--secondary a.nav__item[href*="/user/"],[name=nav_login]', menu);
  if (account) nav.append(link(account.href, account.textContent.trim(), 'dd-account'));
  nav.append(toggle(menu, '更多'));
  if (document.documentElement.dataset.page === 'homepage') {
    const banner = element('header','dd-banner');
    const inner = link(base, '');
    const logo = element('img');
    logo.src = '/ddj-v1_banner.svg';
    logo.alt = '旦旦解題農場';
    inner.append(logo,'Fudan Coder Club');
    banner.append(inner);
    menu.before(banner);
  }
  menu.before(nav);
  menu.classList.add('dd-menu');
}

function sidebar(row, page) {
  const side = one(':scope > .medium-3',row);
  const primary = one(':scope > .medium-9',row);
  if (!side || !primary) return;
  row.classList.add('dd-wide');
  const bar = element('div','dd-actions');
  const submit = one('a[href$="/submit"]',side);
  if (submit) bar.append(link(submit.href,'送出解答','dd-primary'));
  const create = one('a[href*="/create"]',side);
  if (create) bar.append(link(create.href,create.textContent.trim(),'dd-primary'));
  bar.append(toggle(side, ({problem_detail:'題目操作', problem_main:'進階搜尋',contest_main:'競賽管理'})[page] || '討論節點'));
  row.prepend(bar);
  bar.after(side);
}

function statement(row) {
  const body = one('.problem-content [data-fragment-id="problem-description"] > .typo',row);
  if (!body) return;
  let panel;
  for (const child of [...body.childNodes]) {
    if (child.matches?.('h2,h3')) {
      panel = element('section','dd-statement');
      body.insertBefore(panel,child);
      panel.append(child);
    } else if (panel) panel.append(child);
  }
}

function homePage(row) {
  for (const pager of row.querySelectorAll(".section.page--discussion_main > .pager-bottom")) {
    const more = one("a.next[href]", pager);
    if (!more) continue;
    const footer = element("div", "dd-discussion-more");
    more.classList.remove("pager__item", "next", "link");
    more.textContent = "more...";
    more.setAttribute("aria-label", "更多討論");
    footer.append(more);
    pager.replaceWith(footer);
  }
  const main = one('.large-9',row);
  const side = one('.large-3',row);
  if (!main || !side) return;
  const top = one('.dd-intro');
  if (!top) return;
  const notice = one(".section__body.richmedia",main)?.closest(".section");
  if (notice) notice.prepend(element("h3","dd-caption","系統公告"));
  for (const block of side.querySelectorAll('.section')) {
    if (one('[name=hitokoto]',block)) {
      const check = () => { block.hidden = block.textContent.includes('Cannot get hitokoto'); };
      check();
      new MutationObserver(check).observe(block,{childList:true, subtree:true});
    }
  }
}

function checkmark(href) {
  const a = link(href,'✓','dd-check');
  a.title = '已成功解出';
  a.setAttribute('aria-label','已成功解出，查看提交紀錄');
  return a;
}

// RecordList supplies a next link, but no total. Preserve the native permission check.
function recordPager(row) {
  const next = one('.pager a.next[href]',row);
  const current = new URL(location.href);
  const page = Number(current.searchParams.get('page') || 1);
  const empty = one('.nothing-placeholder',row);
  if (!next && !(empty && page > 1)) return;
  const nav = element('nav','pager dd-pager');
  nav.setAttribute('aria-label','提交紀錄分頁');
  if (page > 1) {
    current.searchParams.set('page','1');
    nav.append(link(current.href,'第一頁','pager__item first link'),' | 《- ');
    current.searchParams.set('page',String(page - 1));
    nav.append(link(current.href,'上一頁','pager__item previous link'),' | ');
  }
  const label = element('span',null,'第 ' + page + ' 頁');
  label.setAttribute('aria-current','page');
  nav.append(label);
  if (next) {
    next.closest('.pager').replaceWith(nav);
    current.searchParams.set('page',String(page + 1));
    next.href = current.href;
    next.textContent = '下一頁';
    nav.append(' | ',next,' -》');
  } else empty.after(nav);
}

function recordTable(ctx) {
  const table = one('.record_main__table');
  if (!table) return;
  const header = one('th.col--status',table);
  if (!header) return;
  header.textContent = '序號';
  table.classList.add('dd-records');
  function update() {
    for (const row of table.tBodies[0].rows) {
      const cell = one('td.col--status',row);
      const original = one('a.record-status--text',row);
      if (!cell || !original) continue;
      const number = String((ctx.ddRecordOffset || 0) + row.sectionRowIndex + 1);
      const verdict = original.lastChild?.textContent.trim() || original.textContent.trim();
      const key = number + ':' + verdict + ':' + original.href;
      if (cell.dataset.ddKey === key && one('.dd-result',cell)) continue;
      cell.dataset.ddKey = key;
      const item = element('span','dd-result');
      const codes = { 'Wrong Answer':'WA', 'Time Exceeded':'TLE', 'Memory Exceeded':'MLE',
        'Output Exceeded':'OLE', 'Runtime Error':'RE', 'Compile Error':'CE', 'System Error':'SE',
        'Time Limit Exceeded':'TLE', 'Memory Limit Exceeded':'MLE', 'Output Limit Exceeded':'OLE' };
      const badge = cell.classList.contains('pass') ? checkmark(original.href)
        : link(original.href,codes[verdict] || verdict,'dd-verdict');
      if (!badge.title) badge.title = original.textContent.trim();
      item.append(number,badge);
      one('.dd-result',cell)?.remove();
      cell.prepend(item);
    }
  }
  update();
  // Hydro replaces rows as judging results arrive.
  new MutationObserver(update).observe(table,{childList:true,subtree:true});
}

function problemTable() {
  const syncQuery = () => {
    for (const field of document.querySelectorAll('.dd-nav input[name=q], .dd-mobile-search input[name=q]')) {
      field.value = new URLSearchParams(location.search).get('q') || '';
    }
  };
  syncQuery();
  document.addEventListener('vjContentNew', syncQuery);
  window.addEventListener('popstate', syncQuery);
}

export function layout(ctx) {
  const root = document.documentElement;
  if (ctx?.domainId === 'ddj_v1' && root.dataset.mantineColorScheme === 'light' && root.dataset.page === 'author_ranking') {
    const rows = document.querySelectorAll('#ranking_author tbody tr.row--me');
    if (rows.length > 1) rows[0].remove();
    // The author's navigation interceptor resolves relative URLs against the site root.
    for (const a of document.querySelectorAll('#ranking_author .dd-pager a')) a.target = '_parent';
  }
  if (ctx?.domainId !== 'ddj_v1' || root.dataset.mantineColorScheme !== 'light') return;
  const auth = root.dataset.layout === 'immersive' && ['user_login','user_register','user_register_with_code','user_register_mail_sent'].includes(root.dataset.page);
  if (auth) root.classList.add('dd-auth');
  if (!auth && root.dataset.layout !== 'basic') return;
  const page = root.dataset.page;
  const menu = one('#menu');
  const base = location.pathname.startsWith('/d/ddjv1/') ? '/d/ddjv1/' : '/';
  if (menu) navbar(menu,base);
  if (auth) {
    const brand = one(".header--mobile__domain");
    if (brand) {
      brand.textContent = "DDJ";
      brand.href = base;
    }
    const form = one('#panel .main form');
    if (form) {
      const login = page === 'user_login';
      const action = link(base + (login ? 'register' : 'login'), login ? '註冊帳號' : '返回登入', 'dd-switch');
      if (!login || one('a[href*="/register"]',menu)) form.after(action);
    }
    return;
  }
  const row = one('#panel .main > .row:has(> .columns)');
  if (!row) return;
  if (['discussion_main','discussion_node','contest_main','problem_main','problem_detail','record_main'].includes(page)) sidebar(row,page);
  if (page === 'problem_detail') statement(row);
  if (page === 'record_main') {
    recordPager(row);
    recordTable(ctx);
    const form = one('form[method="get"]',row);
    if (form) {
      form.classList.add('dd-extra');
      form.before(toggle(form,'篩選提交紀錄'));
    }
  }
  if (page === 'ranking' && ctx.ddRanks) rankTable(row,ctx.ddRanks);
  if (page === 'homepage') homePage(row);
  if (page === 'problem_main') problemTable();
  if (page === 'user_detail') {
    const content = one('.profile-content',row);
    const tabs = one('.section__tab-container',row);
    const side = one(':scope > .medium-3',row);
    if (side && content && tabs && one('.zj-bank',content)) {
      side.classList.add('dd-extra');
      tabs.classList.add('dd-extra');
      const actions = element('div','dd-actions');
      actions.append(toggle(tabs,'簡介、出題與徽章'),toggle(side,'更多資訊'));
      content.append(actions);
    }
  }
}

function rankTable(row, users) {
  const native = one('[data-fragment-id="ranking"] table',row);
  if (!native) return;
  const rows = [...native.tBodies[0].rows].slice(-users.length);
  if (rows.length !== users.length) return;
  const box = element('div','dd-ranking');
  const top = element('div','dd-actions');
  const input = element('input');
  input.type = 'search';
  input.placeholder = '在本頁搜尋帳號';
  const wrapper = element('div','dd-original');
  native.before(box,wrapper);
  wrapper.append(native);
  const control = toggle(wrapper,'RP 排名明細');
  top.append('選擇使用者：',input,control);
  const table = element('table');
  const header = table.createTHead().insertRow();
  const codes = ['WA','TLE','MLE','RE','CE'];
  for (const title of ['名次','使用者','AC',...codes]) header.append(element('th',null,title));
  const body = table.createTBody();
  rows.forEach((source,i) => {
    const tr = body.insertRow();
    for (const key of ['rank','user','ac']) tr.append(one('.col--'+key,source).cloneNode(true));
    for (const code of codes) tr.insertCell().textContent = users[i].counts[code] || 0;
  });
  input.addEventListener('input',() => {
    users.forEach((u,i) => { body.rows[i].hidden = !u.name.toLowerCase().includes(input.value.trim().toLowerCase()); });
  });
  box.append(top,table);
}
