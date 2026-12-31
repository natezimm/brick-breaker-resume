import { classifyElements } from './brickLayout.js';

/*
 * Turns the résumé data into the plain page at resume.html. vite.config.js
 * runs this at build time, so the page needs no script to be read.
 */

const ESCAPES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

function escapeHtml(text) {
  return text.replace(/[&<>"']/g, (character) => ESCAPES[character]);
}

/** Escapes a line, with the Word document's own links put back in place. */
function renderText(text, links = []) {
  let html = '';
  let rest = text;
  links.forEach(({ text: label, href }) => {
    const start = rest.indexOf(label);
    if (start < 0 || !/^(https?:\/\/|mailto:)/.test(href)) return;
    html += escapeHtml(rest.slice(0, start));
    html += `<a href="${escapeHtml(href)}">${escapeHtml(label)}</a>`;
    rest = rest.slice(start + label.length);
  });
  return html + escapeHtml(rest);
}

function renderRole({ text, links }) {
  const [role, ...dates] = text.split('\t');
  const date = dates.join(' ').trim();
  const title = `<h3>${renderText(role.trim(), links)}</h3>`;
  return `<div class="role">${title}${
    date ? `<p class="date">${escapeHtml(date)}</p>` : ''
  }</div>`;
}

/** @param {Array<{tag: string, text: string, links?: {text: string, href: string}[]}>} elements */
export function renderResume(elements) {
  const html = [];
  let list = null;

  const openList = (name, tag) => {
    if (list === name) return;
    if (list) html.push('</ul>');
    if (name) html.push(tag);
    list = name;
  };

  classifyElements(elements).forEach((element) => {
    const { kind, text, links } = element;
    const line = renderText(text, links);

    if (kind === 'contact') openList('contact', '<ul class="contact">');
    else if (kind === 'bullet') openList('bullets', '<ul>');
    else openList(null);

    if (list) html.push(`<li>${line}</li>`);
    else if (kind === 'name') html.push(`<h1>${line}</h1>`);
    else if (kind === 'heading') html.push(`<h2>${line}</h2>`);
    else if (kind === 'role') html.push(renderRole(element));
    else html.push(`<p>${line}</p>`);
  });
  openList(null);

  return html.join('\n');
}
