const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('HTML links external stylesheet and script', () => {
  const html = read('index.html');
  assert.match(html, /href="styles\.css"/);
  assert.match(html, /src="app\.js"/);
  assert.doesNotMatch(html, /<style>/);
  assert.doesNotMatch(html, /<script>/);
});

test('user chat input is escaped before HTML rendering', () => {
  const js = read('app.js');
  assert.match(js, /replace\(\/&\/g,'&amp;'\)/);
  assert.match(js, /replace\(\/<\/g,'&lt;'\)/);
  assert.match(js, /S\.chat\.forEach\(function\(m\).*esc\(L\(m\.t\)\)/);
});

test('state storage is versioned and supports reload reset', () => {
  const js = read('app.js');
  assert.match(js, /politmicro\.state\.v1/);
  assert.match(js, /saved\.version!==1/);
  assert.match(js, /data-a="reset"/);
  assert.match(js, /localStorage\.removeItem\(STORAGE_KEY\)/);
});

test('navigation uses browser history and offline assets exist', () => {
  const js = read('app.js');
  const html = read('index.html');
  assert.match(js, /history\.pushState/);
  assert.match(js, /window\.addEventListener\('popstate'/);
  assert.match(js, /navigator\.serviceWorker\.register/);
  assert.match(html, /manifest\.webmanifest/);
  assert.ok(fs.existsSync(path.join(root, 'sw.js')));
  assert.ok(fs.existsSync(path.join(root, 'manifest.webmanifest')));
});

test('course contains only the four retained modules', () => {
  const js = read('app.js');
  const modules = js.match(/var MODS=\[([\s\S]*?)\n\];/);
  assert.ok(modules);
  assert.doesNotMatch(modules[1], /Выборы и партии|Идеологии|Гражданское общество и политическая культура|Международная политика/);
  assert.match(js, /4 модуля, 8 недель/);
  assert.match(js, /var TOTAL=MODS\.reduce/);
});

test('lesson supports keyboard steps, print layout, and no-JavaScript fallback', () => {
  const js = read('app.js');
  const css = read('styles.css');
  const html = read('index.html');
  assert.match(js, /e\.key==='ArrowRight'/);
  assert.match(js, /e\.key==='ArrowLeft'/);
  assert.match(css, /@media print/);
  assert.match(html, /<noscript>/);
});

test('lesson collects question difficulty feedback through Supabase', () => {
  const js = read('app.js');
  const css = read('styles.css');
  assert.match(js, /Насколько вопрос был сложным/);
  assert.match(js, /data-r=/);
  assert.match(js, /rest\/v1\/feedback/);
  assert.match(js, /S\.feedback/);
  assert.match(css, /\.difficulty-btn/);
});

test('server exposes feedback collection and summary endpoints', () => {
  const js = read('server.js');
  assert.match(js, /url\.pathname==='\/api\/feedback'/);
  assert.match(js, /url\.pathname==='\/api\/feedback\/summary'/);
  assert.match(js, /\['easy','medium','hard'\]/);
  assert.match(js, /feedback\.jsonl/);
});

test('feedback submissions use configured Supabase project', () => {
  const js = read('app.js');
  const sql = read('supabase-feedback.sql');
  assert.match(js, /snuatassqxtdtfuvbskj\.supabase\.co/);
  assert.match(js, /\/rest\/v1\/feedback/);
  assert.match(js, /feedback_summary/);
  assert.match(sql, /create table if not exists public\.feedback/);
  assert.match(sql, /create policy "Anyone can submit feedback"/);
  assert.match(sql, /rating in \('easy', 'medium', 'hard'\)/);
});

test('teacher view requires Supabase authentication', () => {
  const js = read('app.js');
  const css = read('styles.css');
  assert.match(js, /Авторизация преподавателя/);
  assert.match(js, /auth\/v1\/token\?grant_type=password/);
  assert.match(js, /politmicro\.supabase\.auth/);
  assert.match(js, /if\(!S\.auth\)/);
  assert.match(css, /\.auth-form/);
});
