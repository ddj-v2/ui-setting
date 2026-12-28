import { layout } from './zj-layout';
import { initLists } from './zj-lists';
import './zerojudge.css';
import './zj-auth.css';

// ui-default populates UiContext before calling _hydroLoad, including on custom hosts.
function syncTheme() {
  document.documentElement.classList.toggle('zj-ddjv1', window.UiContext?.domainId === 'ddj_v1');
}

syncTheme();
window.addEventListener('pageshow', syncTheme);
document.addEventListener('vjContentNew', syncTheme);

// Read the rendered, permission-filtered list before Hydro converts it into tabs.
// The created-problems plugin uses identical link markup, so require the title too.
function addAcceptedPanel() {
  const root = document.documentElement;
  if (!root.matches('.zj-ddjv1.page--user_detail[data-mantine-color-scheme="light"]')) return;
  const content = document.querySelector('#panel .main > .row > .medium-9 > .section > .profile-content');
  if (!content || content.querySelector('.zj-accepted')) return;

  const title = window.LOCALES?.['Accepted Problems'] || 'Accepted Problems';
  const tab = Array.from(content.querySelectorAll('.section__tabs > .section__tab-item'))
    .find(item => item.querySelector(':scope > .section__tab-title')?.textContent.trim() === title);
  const links = tab?.querySelectorAll(':scope > .section__tab-main > .no-media > .row > .columns > ul > li > a[href]');
  if (!links?.length) return;

  const panel = document.createElement('section');
  panel.className = 'zj-accepted';
  const heading = document.createElement('h2');
  heading.textContent = title + '（' + links.length + '）';
  const body = document.createElement('div');
  for (const link of links) {
    const a = document.createElement('a');
    a.href = link.href;
    a.title = link.dataset.tooltip || '';
    a.textContent = link.textContent.trim();
    body.append(a, ' ');
  }
  const footer = document.createElement('footer');
  footer.textContent = '綠色粗體代表已通過，點選題號可查看題目。';
  panel.append(heading, body, footer);
  content.prepend(panel);
}

addAcceptedPanel();

const verdicts = document.querySelector('.profile-content > .zj-verdicts');
if (verdicts) verdicts.closest('.section').querySelector('.profile-header__content')?.append(verdicts);
initLists(window.UiContext);
layout(window.UiContext);
