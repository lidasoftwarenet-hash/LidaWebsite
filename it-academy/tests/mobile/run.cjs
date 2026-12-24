const pw = require('playwright');
const before = process.argv[2] === 'before';
async function run(engine) {
  const b = await pw[engine].launch();
  const p = await b.newPage({ isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  await p.route('https://**', (r) => r.abort());
  p.on('pageerror', (e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
  for (const path of [
    '',
    'chapter/modern-hardware',
    'chapter/modern-hardware/lesson/hw-storage-interfaces',
    'play',
    'play/troubleshooting',
    'play/challenge',
    'play/flashcards',
    'play/battle',
    'media',
    'work',
    'work/helpdesk',
    'profile',
    'import-export',
  ]) {
    await p.setViewportSize({ width: 390, height: 844 });
    await p.goto('http://127.0.0.1:' + (before ? 4173 : 4174) + '/it-academy/' + path);
    await p.waitForSelector('main > :not([role=status])', { timeout: 12000 });
    await p.waitForTimeout(330);
    const name = path.split('/').pop() || 'home';
    await p.screenshot({
      path: 'mobile-results/' + (before ? 'before' : 'after') + '/' + engine + '/' + name + '.png',
    });
    console.log(engine, name);
    for (const width of before ? [390] : [320, 360, 390, 412, 430, 768, 1024, 1440, 844]) {
      await p.setViewportSize({ width, height: width == 844 ? 390 : 820 });
      await p.waitForTimeout(55);
      let errors = await p.evaluate(() =>
        [...document.querySelectorAll('html,main,main *,header,header *')]
          .filter(
            (e) =>
              e.clientWidth &&
              e.scrollWidth > e.clientWidth + 2 &&
              !e.matches(
                'svg *, .truncate, [class*=line-clamp],pre,.overflow-x-auto, [class*=bg-][class*=overflow-hidden]:has(>.absolute)',
              ),
          )
          .map(
            (e) =>
              e.tagName + '.' + String(e.className).slice(0, 45) + '+' + (e.scrollWidth - e.clientWidth),
          ),
      );
      if (errors.length) process.exitCode = 1;
      if (errors.length) console.log(engine, name, width, [...new Set(errors)].slice(0, 5).join(' '));
    }
  }
  await b.close();
}
Promise.all((before ? ['chromium'] : ['chromium', 'webkit']).map(run)).catch((e) => {
  console.error(e);
  process.exit(1);
});
