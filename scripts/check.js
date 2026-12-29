#!/usr/bin/env node
/* Little Playroom checks (no dependencies). Run: node scripts/check.js [--base origin/main]

   1. Every .js file passes `node --check`.
   2. Every file in games/list.js, every <script>/<link> in play/index.html and
      every entry in sw.js ASSETS exists on disk.
   3. Every folder in games/ is listed in games/list.js.
   4. play/index.html (the kids' page) has no outbound links.
   5. With --base: if any cached file changed since <base>, C in sw.js was bumped. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const errors = [];
const fail = m => errors.push(m);
const abs = p => path.join(ROOT, p);
const exists = p => fs.existsSync(abs(p));
const read = p => fs.readFileSync(abs(p), 'utf8');

/* 1. Syntax */
function jsFiles(dir){
 return fs.readdirSync(abs(dir), { withFileTypes: true }).flatMap(e => {
  const rel = path.posix.join(dir, e.name);
  if(e.isDirectory()) return ['.git', 'node_modules', 'audio'].includes(e.name) ? [] : jsFiles(rel);
  return e.name.endsWith('.js') ? [rel] : [];
 });
}
const allJs = jsFiles('.').concat(exists('audio/en/pack.js') ? ['audio/en/pack.js'] : []);
for(const f of allJs){
 try { execFileSync(process.execPath, ['--check', abs(f)], { stdio: 'pipe' }); }
 catch(e){ fail(`Syntax error in ${f}:\n${String(e.stderr).trim()}`); }
}

/* 2. Files exist */
const sandbox = { self: {}, window: undefined };
sandbox.window = sandbox.self;
vm.createContext(sandbox);
vm.runInContext(read('games/list.js'), sandbox, { filename: 'games/list.js' });
const Playroom = sandbox.self.Playroom;
const listed = Playroom.gameFiles();
const bare = f => f.replace(/\/$/, '');
for(const f of listed){
 if(!exists(f)) fail(`games/list.js: missing file ${f}`);
}
for(const f of Playroom.gameScripts()){
 if(!exists(f)) fail(`games/list.js: missing script ${f}`);
}

const swSrc = read('sw.js');
const assetsMatch = swSrc.match(/const ASSETS = \[([\s\S]*?)\];/);
const assets = assetsMatch ? [...assetsMatch[1].matchAll(/'([^']+)'/g)].map(m => m[1]) : [];
if(!assets.length) fail('sw.js: could not read ASSETS');
for(const f of assets){
 if(!exists(bare(f) || '.')) fail(`sw.js ASSETS: missing ${f}`);
}

const playHtml = read('play/index.html');
for(const m of playHtml.matchAll(/<(?:script|link)\b[^>]*?(?:src|href)="([^"]+)"/g)){
 const ref = m[1];
 if(/^(https?:)?\/\//.test(ref) || ref.startsWith('data:')) continue; // outbound handled below
 const target = path.posix.normalize(path.posix.join('play', ref.split(/[?#]/)[0]));
 if(!exists(target)) fail(`play/index.html: missing ${ref}`);
}

/* 3. Every game folder is on the shelf */
const listedIds = new Set(Playroom.gameList.map(g => g.id));
for(const e of fs.readdirSync(abs('games'), { withFileTypes: true })){
 if(e.isDirectory() && !listedIds.has(e.name)) fail(`games/${e.name}/ is not in games/list.js`);
}

/* 4. Kids' page: no outbound links */
for(const m of playHtml.matchAll(/(?:src|href|action)="((?:https?:)?\/\/[^"]+)"/g)){
 fail(`play/index.html: outbound link ${m[1]}`);
}

/* 5. Cache version bumped when cached files changed */
const baseIdx = process.argv.indexOf('--base');
if(baseIdx > -1){
 const base = process.argv[baseIdx + 1];
 const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' });
 try {
  const changed = git('diff', '--name-only', `${base}...HEAD`).split('\n').filter(Boolean);
  const cached = new Set(assets.map(bare).concat(listed.map(bare)));
  const packPath = 'audio/en/pack.js'; // lives in the audio submodule, so compare content, not the git path
  const hits = changed.filter(f => cached.has(f) && f !== packPath && f !== 'audio');
  let packBefore = null;
  try { packBefore = git('show', `${base}:${packPath}`); } catch(e){ /* was not in the base repo: now a submodule */ }
  if(packBefore !== null){
   if(exists(packPath) && packBefore !== read(packPath)) hits.push(packPath);
  } else if(changed.includes('audio')){
   hits.push('audio (submodule moved; pack.js may have changed)');
  }
  const getC = src => (src.match(/const C = '([^']+)'/) || [])[1];
  const before = getC(git('show', `${base}:sw.js`));
  const now = getC(swSrc);
  if(hits.length && before === now){
   fail(`Cached files changed but C in sw.js is still '${now}'. Bump it. Changed: ${hits.join(', ')}`);
  }
 } catch(e){
  fail(`Could not compare with ${base}: ${e.message.split('\n')[0]}`);
 }
}

if(errors.length){
 console.error(errors.map(e => '✗ ' + e).join('\n'));
 console.error(`\n${errors.length} problem(s) found.`);
 process.exit(1);
}
console.log(`✓ ${allJs.length} JS files parse, ${listed.length + assets.length} cached paths exist, shelf and kids' page look good.`);
