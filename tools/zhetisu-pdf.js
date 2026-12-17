// Makes the files the Zhetysu page links to: the passports as PDF (site/zhetisu/pdf/) and the link preview (site/zhetisu/og.jpg).
// Run it again whenever the figures or the page change:  node tools/zhetisu-pdf.js   (needs the «playwright» package).
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');

const site = path.join(__dirname, '..', 'site'), out = path.join(site, 'zhetisu');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css' };
const IDS = ['region', 'all', 'taldykorgan', 'tekeli', 'aksu', 'alakol', 'eskeldi', 'kerbulak', 'koksu', 'karatal', 'panfilov', 'sarkan'];

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(site, p), (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(0, async () => {
  const base = 'http://localhost:' + server.address().port + '/zhetisu/';
  const browser = await chromium.launch();
  fs.mkdirSync(path.join(out, 'pdf'), { recursive: true });
  const page = await browser.newPage();
  for (const lang of ['kk', 'ru']) {
    for (const id of IDS) {
      await page.goto(base + '?print=' + id + '&lang=' + lang, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      await page.pdf({ path: path.join(out, 'pdf', 'zhetisu-' + id + '-' + lang + '.pdf'), preferCSSPageSize: true, printBackground: true });
    }
  }
  // The preview that messengers show beside the link: title and figures on the left, the map on the right, 1200 × 630.
  const og = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await og.goto(base + '?lang=kk', { waitUntil: 'networkidle' });
  await og.addStyleTag({ content: `
    .top, .chips, .dlist, #passport, .legend, .asof, main > section:not(#mapsec), footer { display: none !important; }
    body { overflow: hidden; } .wrap { max-width: none; padding: 0; }
    .hero { position: absolute; left: 56px; top: 150px; width: 410px; padding: 0; }
    .hero h1 { font-size: 64px; } .hero p { font-size: 18px; } .stats div b { font-size: 34px; } .stats { gap: 10px 26px; }
    #mapsec { position: absolute; right: 20px; top: 0; width: 680px; padding: 0; height: 630px; display: flex; align-items: center; }
    .grid { display: block; width: 100%; } .mapbox { border: 0; background: none; padding: 0; } #map .lbl { font-size: 15px; }
  ` });
  await og.evaluate(() => document.fonts.ready);
  await og.screenshot({ path: path.join(out, 'og.jpg'), type: 'jpeg', quality: 82 });
  await browser.close();
  server.close();
});
