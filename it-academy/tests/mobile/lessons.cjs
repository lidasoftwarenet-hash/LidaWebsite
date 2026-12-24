const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 320, height: 720 },
      reducedMotion: 'reduce',
    });
    await p.route('https://**', (r) => r.abort());
    await p.addInitScript(() => localStorage.setItem('mit-reader-size', '26'));
    await p.goto(
      'http://127.0.0.1:4174/it-academy/chapter/modern-hardware/lesson/hw-storage-interfaces',
    );
    await p.waitForSelector('.lesson');
    const result = await p.evaluate(async () => {
      const chapters = new Set(),
        lessons = new Set(),
        issues = [];
      let tables = 0,
        blocks = 0;
      for (let i = 0; i < 80; i++) {
        const url = location.pathname;
        chapters.add(url.split('/')[3]);
        lessons.add(url);
        const main = document.querySelector('main');
        if (
          main.scrollWidth > main.clientWidth + 1 ||
          document.documentElement.scrollWidth > 320 ||
          !document.querySelector('.lesson h1')
        )
          issues.push(url);
        for (const el of document.querySelectorAll(
          '.lesson-panel,.prose-rtl,.lesson-links,.lesson-panel p,.lesson-panel li, .lesson-panel img',
        )) {
          if (el.scrollWidth > el.clientWidth + 2 || el.getBoundingClientRect().left < -1)
            issues.push([url, el.tagName, el.scrollWidth - el.clientWidth]);
        }
        tables += document.querySelectorAll('.prose-rtl table').length;
        blocks += document.querySelectorAll('.prose-rtl pre').length;
        const title = document.querySelector('.lesson h1').textContent;
        const next = document.querySelector('.lesson-links button:last-child');
        if (!next) break;
        next.click();
        for (
          let j = 0;
          j < 120 &&
          (location.pathname === url || title === document.querySelector('.lesson h1').textContent);
          j++
        )
          await new Promise(requestAnimationFrame);
        await new Promise(requestAnimationFrame);
      }
      return { chapters: chapters.size, lessons: lessons.size, tables, blocks, issues };
    });
    console.log(result);
    assert.equal(result.chapters, 11);
    assert.equal(result.lessons, 80);
    assert.deepEqual(result.issues, []);
  } finally {
    await b.close();
  }
})();
