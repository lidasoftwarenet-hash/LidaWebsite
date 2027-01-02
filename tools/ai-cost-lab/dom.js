const ESCAPED_CHARACTERS = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const KEEPS_OPEN_STATE = new Set(['DETAILS', 'DIALOG']);
const LIVE_PROPERTIES = ['value', 'checked', 'disabled'];

class SafeHtml {
  constructor(text) {
    this.text = text;
  }
}

function toHtml(value) {
  if (value instanceof SafeHtml) return value.text;
  if (Array.isArray(value)) return value.map(toHtml).join('');
  if (value === null || value === undefined || value === false) return '';
  return String(value).replace(/[&<>"']/g, (character) => ESCAPED_CHARACTERS[character]);
}

export function html(strings, ...values) {
  return new SafeHtml(strings.reduce((text, part, index) => text + toHtml(values[index - 1]) + part));
}

export function render(container, content) {
  const template = document.createElement('template');
  template.innerHTML = toHtml(content);
  const focusedId = document.activeElement?.id;
  patchChildren(container, template.content);
  if (focusedId && document.activeElement?.id !== focusedId) document.getElementById(focusedId)?.focus({ preventScroll: true });
}

function patchChildren(parent, next) {
  const nextIds = new Set([...next.children].map(({ id }) => id));
  for (const child of [...parent.children]) {
    if (child.id && !nextIds.has(child.id)) child.remove();
  }
  const childrenById = new Map([...parent.children].filter(({ id }) => id).map((child) => [child.id, child]));
  let cursor = parent.firstChild;
  for (const nextNode of [...next.childNodes]) {
    const keyedMatch = nextNode.id ? childrenById.get(nextNode.id) : null;
    const match = keyedMatch ?? (cursor && isSameKind(cursor, nextNode) ? cursor : null);
    if (!match) {
      parent.insertBefore(nextNode, cursor);
      continue;
    }
    if (match === cursor) cursor = cursor.nextSibling;
    else parent.insertBefore(match, cursor);
    patchNode(match, nextNode);
  }
  while (cursor) {
    const following = cursor.nextSibling;
    cursor.remove();
    cursor = following;
  }
}

function isSameKind(current, next) {
  return current.nodeName === next.nodeName && !current.id && !next.id;
}

function patchNode(current, next) {
  if (current.nodeType === Node.TEXT_NODE) {
    if (current.data !== next.data) current.data = next.data;
    return;
  }
  if (current.nodeType !== Node.ELEMENT_NODE) return;
  patchAttributes(current, next);
  if (current.hasAttribute('data-unmanaged')) return;
  patchChildren(current, next);
  for (const property of LIVE_PROPERTIES) {
    if (property in current && property in next && current[property] !== next[property]) current[property] = next[property];
  }
}

function patchAttributes(current, next) {
  const keepsOpenState = KEEPS_OPEN_STATE.has(current.nodeName);
  for (const { name } of [...current.attributes]) {
    if (!next.hasAttribute(name) && !(keepsOpenState && name === 'open')) current.removeAttribute(name);
  }
  for (const { name, value } of [...next.attributes]) {
    if (current.getAttribute(name) !== value) current.setAttribute(name, value);
  }
}
