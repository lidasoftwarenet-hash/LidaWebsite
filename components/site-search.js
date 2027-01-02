import { searchItems } from './site-search-index.js';

const GROUPS_WITHOUT_QUERY = ['AI tools', 'LiDa tools', 'Learning', 'Site pages', 'Services'];
const MAXIMUM_RESULTS = 20;
const SCORES = { exactTitle: 100, titleStart: 60, titleWord: 40, keywordWord: 18, keywordStart: 8, description: 5 };
const DIRECTORY_GROUP = 'Third-party tools';

const overlay = document.getElementById('cmdOverlay');
const trigger = document.getElementById('cmdTrigger');
const closeButton = document.getElementById('cmdClose');
const input = document.getElementById('cmdInput');
const results = document.getElementById('cmdResults');
const status = document.getElementById('cmdStatus');
let previousFocus = null;
let activeIndex = -1;

const splitWords = (text) => text.toLowerCase().split(/[^a-z0-9.+#]+/).filter(Boolean);

// "DockerLens" is found as "dockerlens", "docker" and "lens"
const splitTitle = (title) => splitWords(`${title} ${title.replace(/([a-z])([A-Z])/g, '$1 $2')}`);

const hasWordStart = (words, start) => words.some((word) => word.startsWith(start));

function scoreWord(word, item) {
  const keywords = splitWords(item.keywords);
  if (hasWordStart(splitTitle(item.title), word)) return SCORES.titleWord;
  if (keywords.includes(word)) return SCORES.keywordWord;
  if (hasWordStart(keywords, word)) return SCORES.keywordStart;
  if (hasWordStart(splitWords(`${item.description} ${item.group}`), word)) return SCORES.description;
  return 0;
}

// Every word of the query must match somewhere, so longer queries stay precise.
function scoreItem(query, item) {
  const wordScores = splitWords(query).map((word) => scoreWord(word, item));
  if (!wordScores.length || wordScores.includes(0)) return 0;
  const title = item.title.toLowerCase();
  let score = wordScores.reduce((total, wordScore) => total + wordScore, 0) / wordScores.length;
  if (title === query) score += SCORES.exactTitle;
  else if (title.startsWith(query)) score += SCORES.titleStart;
  if (` ${item.keywords} `.includes(` ${query} `)) score += SCORES.keywordWord;
  return score;
}

export function findItems(rawQuery) {
  const query = rawQuery.toLowerCase().trim();
  if (!query) return searchItems.filter((item) => GROUPS_WITHOUT_QUERY.includes(item.group));
  return searchItems
    .map((item) => ({ item, score: scoreItem(query, item) }))
    .filter(({ score }) => score > 0)
    .sort((first, second) => second.score - first.score)
    .slice(0, MAXIMUM_RESULTS)
    .map(({ item }) => item);
}

function createTextElement(className, text) {
  const element = document.createElement('span');
  element.className = className;
  element.textContent = text;
  return element;
}

function createResult(item, index) {
  const link = document.createElement('a');
  const isExternal = item.url.startsWith('https:');
  link.className = 'cmd-item';
  link.id = `cmd-result-${index}`;
  link.href = item.url;
  link.tabIndex = -1;
  link.setAttribute('role', 'option');
  link.setAttribute('aria-selected', 'false');
  if (isExternal) {
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  }
  const body = document.createElement('span');
  body.className = 'cmd-item-body';
  body.append(createTextElement('cmd-item-title', item.title), createTextElement('cmd-item-desc', item.description));
  link.append(body, createTextElement('cmd-item-tag', isExternal ? `${item.group} ↗` : item.group));
  link.addEventListener('click', closeSearch);
  return link;
}

function renderResults() {
  const query = input.value.trim();
  const items = findItems(query);
  const isEmpty = items.length === 0;
  if (query) {
    items.push({
      group: DIRECTORY_GROUP,
      title: `Search the directory for “${query}”`,
      description: 'Developer tools and services from other companies.',
      url: `/tools/toolSList/tools?q=${encodeURIComponent(query)}#directory`,
    });
  }
  results.replaceChildren(...items.map(createResult));
  if (isEmpty) results.prepend(createTextElement('cmd-empty', `Nothing on LiDa Software matches “${query}”.`));
  results.scrollTop = 0;
  status.textContent = isEmpty ? 'No results' : `${items.length} results`;
  setActive(query ? 0 : -1);
}

function setActive(index) {
  activeIndex = index;
  results.querySelectorAll('.cmd-item').forEach((element, position) => {
    const isActive = position === index;
    element.classList.toggle('active', isActive);
    element.setAttribute('aria-selected', String(isActive));
    if (isActive) element.scrollIntoView({ block: 'nearest' });
  });
  if (index >= 0) input.setAttribute('aria-activedescendant', `cmd-result-${index}`);
  else input.removeAttribute('aria-activedescendant');
}

function isOpen() {
  return overlay.classList.contains('open');
}

function openSearch() {
  if (isOpen()) return;
  previousFocus = document.activeElement;
  overlay.classList.add('open');
  trigger.setAttribute('aria-expanded', 'true');
  document.body.style.overflow = 'hidden';
  renderResults();
  input.focus();
}

function closeSearch() {
  if (!isOpen()) return;
  overlay.classList.remove('open');
  trigger.setAttribute('aria-expanded', 'false');
  document.body.style.overflow = '';
  input.value = '';
  previousFocus?.focus({ preventScroll: true });
}

function handleOpenKeys(event) {
  const items = results.querySelectorAll('.cmd-item');
  if (event.key === 'Escape') {
    closeSearch();
  } else if (event.key === 'ArrowDown') {
    setActive(Math.min(activeIndex + 1, items.length - 1));
  } else if (event.key === 'ArrowUp') {
    setActive(Math.max(activeIndex - 1, 0));
  } else if (event.key === 'Enter' && document.activeElement === input && items[activeIndex]) {
    items[activeIndex].click();
  } else if (event.key === 'Tab') {
    (document.activeElement === input ? closeButton : input).focus();
  } else {
    return;
  }
  event.preventDefault();
}

function isTypingTarget(element) {
  return element.isContentEditable || /^(?:INPUT|TEXTAREA|SELECT)$/.test(element.tagName);
}

function openFromAddress() {
  if (window.location.hash !== '#search') return;
  history.replaceState(null, '', window.location.pathname);
  openSearch();
}

trigger.addEventListener('click', openSearch);
closeButton.addEventListener('click', closeSearch);
input.addEventListener('input', renderResults);
overlay.addEventListener('click', (event) => {
  if (event.target === overlay) closeSearch();
});
document.addEventListener('lida:open-search', openSearch);
document.addEventListener('keydown', (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    if (isOpen()) closeSearch();
    else openSearch();
  } else if (isOpen()) {
    handleOpenKeys(event);
  } else if (event.key === '/' && !isTypingTarget(event.target)) {
    event.preventDefault();
    openSearch();
  }
});
window.addEventListener('hashchange', openFromAddress);

if (/Mac|iPhone|iPad|iPod/.test(navigator.platform)) document.getElementById('cmdKbHint').textContent = '⌘K';
openFromAddress();
