const pw = require('playwright'),
  assert = require('node:assert/strict');
async function run(engine) {
  const b = await pw[engine].launch();
  const p = await b.newPage({ viewport: { width: 320, height: 680 }, hasTouch: true, isMobile: true });
  await p.route('https://**', (r) => r.abort());
  p.setDefaultTimeout(12000);
  const at = (s) => p.locator(s).first(),
    tap = (s) => at(s).tap(),
    go = async (path) => {
      await p.goto('http://127.0.0.1:4174/it-academy/' + path);
      await at('main > :not([role=status])').waitFor();
    };
  async function snap(name) {
    await p.waitForTimeout(650);
    await p.screenshot({ path: 'mobile-results/flows/' + engine + '/' + name + '.png' });
    let issues = await p.evaluate(() =>
      [...document.querySelectorAll('main, main *, .fixed *, dialog *')]
        .filter(
          (e) =>
            e.clientWidth &&
            e.scrollWidth > e.clientWidth + 2 &&
            !e.matches(
              'svg *,pre,.overflow-x-auto,.truncate,[class*=line-clamp],.overflow-hidden:has(>.absolute)',
            ),
        )
        .map((e) => String(e.className).slice(0, 50)),
    );
    assert.deepEqual(issues, [], engine + ' ' + name);
  }
  for (const [path, fn] of Object.entries({
    '': async () => {
      await tap('header button');
      await snap('drawer');
      await tap('dialog a[href*="/chapter/"]');
      await tap('.lesson-row');
      await tap('[aria-label="הגדלת טקסט"]');
      await tap('.reader-tools button');
      await p.reload();
      await at('.lesson[data-focus=true]').waitFor();
      assert.equal(await at('.prose-rtl').evaluate((e) => getComputedStyle(e).fontSize), '20px');
      await snap('reader');
      await tap('.reader-tools button');
      await tap('.lesson button[title]');
      await at('.lesson select').selectOption('in-progress');
      for (const btn of await p.locator('.lesson-tabs button').all()) {
        await btn.tap();
        await p.waitForTimeout(90);
      }
      await tap('.lesson-tabs button:has-text("הערות")');
      await at('textarea').fill('test note');
      await p.waitForTimeout(950);
      await tap('.lesson-links button');
      await p.waitForTimeout(300);
      assert.equal(await at('main').evaluate((e) => e.scrollTop), 0);
      await tap('.lesson-links button');
      await tap('.lesson-tabs button:has-text("הערות")');
      assert.equal(await at('textarea').inputValue(), 'test note');
      await tap('header [aria-label="חיפוש"]');
      await at('.fixed input').fill('SSD');
      await snap('search');
      await tap('.fixed li button');
    },
    'play/flashcards': async () => {
      await tap('main button:nth-of-type(2).w-full,main button.w-full');
      await tap('.flashcard-container');
      await snap('flip');
      await tap('main .grid button');
    },
    'play/troubleshooting': async () => {
      await tap('button:has-text("שחק")');
      await tap('main button.items-start');
      await snap('game');
      await tap('button:has-text("הגש אבחנה")');
      await snap('diagnosis');
    },
    'work/helpdesk': async () => {
      await tap('button:has-text("משמרת קצרה")');
      await snap('queue');
      await tap('main button.w-full');
      await snap('ticket');
      await p.locator('main button').nth(2).tap();
      await snap('tools');
    },
    'play/challenge': async () => {
      await p.locator('main button').nth(1).tap();
      await snap('daily');
    },
    'play/battle': async () => {
      await tap('main button');
      await p.waitForTimeout(3850);
      await snap('battle');
      await p.locator('main button').nth(1).tap();
    },
    profile: async () => {
      await p.locator('main button').nth(1).tap();
      await snap('achievements');
    },
    media: async () => {
      await tap('button:has-text("העלה פרק")');
      await snap('upload');
      await p.setViewportSize({ width: 844, height: 390 });
      await snap('landscape');
      await p.setViewportSize({ width: 320, height: 680 });
    },
    'import-export': async () => {
      await Promise.all([p.waitForEvent('download'), tap('main button')]);
    },
    'chapter/modern-hardware': async () => {
      await tap('header button:last-child');
      await tap('main button');
      await at('[role=dialog] input').fill('Preview');
      await snap('edit');
      assert(
        await at('[role=dialog]').evaluate(
          (e) =>
            e.getBoundingClientRect().top >= 0 && e.getBoundingClientRect().bottom <= innerHeight + 1,
        ),
      );
      await tap('[aria-label=סגירה]');
    },
  })) {
    try {
      await go(path);
      await fn();
      console.log(engine, path, 'PASS');
    } catch (e) {
      console.log(engine, path, 'FAIL', e.message.slice(0, 240));
      process.exitCode = 1;
      await snap('fail' + path.split('/').pop());
    }
  }
  await b.close();
}
Promise.all(['chromium', 'webkit'].map(run));
