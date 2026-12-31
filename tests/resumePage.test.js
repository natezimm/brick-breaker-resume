import { renderResume } from '../src/resumePage.js';

describe('résumé page', () => {
  test('each part of the résumé gets its own element', () => {
    document.body.innerHTML = renderResume([
      { tag: 'p', text: 'Ada Lovelace' },
      {
        tag: 'p',
        text: 'ada@example.com',
        links: [{ text: 'ada@example.com', href: 'mailto:ada@example.com' }],
      },
      { tag: 'p', text: 'WORK HISTORY' },
      { tag: 'p', text: 'Analyst, Engine\t1842 – 1843' },
      { tag: 'li', text: 'Wrote notes.' },
      { tag: 'li', text: 'Found a use.' },
      { tag: 'p', text: 'SKILLS' },
      { tag: 'p', text: 'Mathematics' },
    ]);

    const text = (selector) =>
      [...document.querySelectorAll(selector)].map((el) => el.textContent);
    expect(text('h1')).toEqual(['Ada Lovelace']);
    expect(text('.contact li a')).toEqual(['ada@example.com']);
    expect(text('h2')).toEqual(['WORK HISTORY', 'SKILLS']);
    expect(text('.role h3')).toEqual(['Analyst, Engine']);
    expect(text('.role .date')).toEqual(['1842 – 1843']);
    expect(text('ul:not(.contact) li')).toEqual([
      'Wrote notes.',
      'Found a use.',
    ]);
    expect(text('body > p')).toEqual(['Mathematics']);
  });

  test('text is escaped, and only web and email links are kept', () => {
    document.body.innerHTML = renderResume([
      { tag: 'p', text: '<img src=x> & "Co"' },
      {
        tag: 'li',
        text: 'Site and trap',
        links: [
          { text: 'Site', href: 'https://example.com/?a=1&b="2"' },
          { text: 'trap', href: 'javascript:alert(1)' },
        ],
      },
    ]);

    expect(document.querySelector('img')).toBeNull();
    expect(document.querySelector('h1').textContent).toBe('<img src=x> & "Co"');
    const links = document.querySelectorAll('a');
    expect(links).toHaveLength(1);
    expect(links[0].getAttribute('href')).toBe(
      'https://example.com/?a=1&b="2"'
    );
    expect(document.querySelector('li').textContent).toBe('Site and trap');
  });
});
