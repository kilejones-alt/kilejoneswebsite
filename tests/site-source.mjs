import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';

const read = name => readFileSync(name, 'utf8');
const home = read('index.html');
const media = read('media.html');
const guests = read('guests.html');
const css = read('media.css');
const js = read('media.js');
const hero = read('hero-ink.js');
const script = read('script.js');

const drawer = home.slice(home.indexOf('<aside class="mobile-drawer"'), home.indexOf('</aside>'));
const links = [...drawer.matchAll(/<a href="([^"]+)"/g)].map(match => match[1]);
assert.deepEqual(links, [
  'https://kilejones.substack.com/',
  'https://play.google.com/store/apps/details?id=com.kilejones.antizionismdetector',
  '/theleftarm/',
  '/beware/',
  'https://kilejones.com/glossary/',
  '/speaking/',
  'media.html#articles',
  'guests.html',
  'https://kilejones-alt.github.io/the-unlikely-zionists/'
]);
assert.equal((home.match(/href="\/beware\/"/g) || []).length, 1, 'Keep Beware in the menu only');
for (const page of [home, media, guests]) {
  assert.ok(page.includes('href="https://kilejones.com/glossary/"'));
}
for (const name of ['index.html', 'index-he.html', 'glossary.html', 'glossary-he.html', 'sitemap.xml']) {
  const page = read('glossary/' + name);
  assert.ok(page.includes('https://kilejones.com/glossary/'), 'Missing official glossary URL in ' + name);
  assert.ok(!page.includes('github.io/TheAntizionistGlossary/'), 'Old glossary URL in ' + name);
}
// Each menu destination on this site has its own tab image and shares the motion script.
const icons = [
  ['index.html', 'portrait'], ['media.html', 'flower'], ['guests.html', 'qa'],
  ['theleftarm/index.html', 'arm'], ['glossary/index.html', 'eclipse'],
  ['speaking/index.html', 'speaking'], ['unlikely-zionists/index.html', 'uz'],
  ['beware/index.html', 'beware']
];
const iconRoot = 'assets/tab-icons-v1/';
assert.ok(existsSync(iconRoot + 'motion.js'));
for (const [path, name] of icons) {
  const page = read(path);
  const root = (path.includes('/') ? '../' : '') + iconRoot;
  assert.ok(page.includes('data-tab="' + name + '" href="' + root + name + '.png"'), path);
  assert.ok(page.includes('src="' + root + 'motion.js"'), path);
  assert.ok(existsSync(iconRoot + name + '.png'), name);
}
assert.match(drawer, />Inverted World<\/a>/);
assert.match(home, /class="book-feature"/);
assert.match(home, /class="home-portrait"/);
assert.match(home, /hero-ink\.js\?v=20261224perf/);
assert.match(hero, /uniform vec2 texel,offset/);
assert.match(hero, /letterUv=uv-vec2\(offset\.x,-offset\.y\)/);
assert.match(script, /x:state\.cleanX,y:state\.cleanY/);

const articleSlides = [...media.matchAll(/class="article-slide(?: is-active)?"/g)];
assert.equal(articleSlides.length, 4);
assert.ok(media.indexOf('id="articles"') < media.indexOf('id="interviews"'));
assert.match(media.slice(media.indexOf('class="article-slide')), /Gazology, Antizionism/);
assert.doesNotMatch(media, /I Was Wrong About Israel|Choose an article|rotation-toggle/);
assert.equal([...media.matchAll(/class="reel /g)].length, 10);
assert.doesNotMatch(media, /Melissa Brodsky/);
assert.match(js, /setTimeout\(\(\) => show\(current \+ 1\), 4000\)/);

assert.equal([...guests.matchAll(/class="reel /g)].length, 7);
for (const name of ['jonah-kile', 'tali-kile', 'debbie-kile', 'kara-kile', 'einat-kile']) {
  assert.match(guests, new RegExp('assets/media/' + name + '-cover\\.webp'));
  assert.ok(existsSync('assets/media/' + name + '-cover.webp'));
}
for (const name of ['jonah', 'debbie', 'kara', 'einat']) {
  const folder = 'assets/interviews/' + name + '/';
  assert.ok(guests.includes('href="guests.html#watch-' + name + '"'), name);
  const list = read(folder + 'index.m3u8');
  assert.match(list, /#EXT-X-ENDLIST/);
  const parts = list.split(/\r?\n/).filter(line => line && !line.startsWith('#'));
  assert.ok(parts.length > 50, name);
  for (const part of ['init.mp4', ...parts]) assert.ok(existsSync(folder + part), folder + part);
}
assert.ok(media.includes('href="guests.html#watch-jonah"'));
for (const page of [media, guests]) {
  assert.match(page, /interview-player\.js/);
  assert.match(page, /media-src 'self' blob:/);
}
for (const name of ['kile-pessin-still.jpg', 'andrew-pessin-conncoll.jpg', 'naya-interview-original.webp']) {
  assert.ok(guests.includes('assets/media/' + name));
  assert.ok(existsSync('assets/media/' + name));
}
for (const name of ['levine-kile-portrait.webp', 'kile-pessin-still.jpg', 'kile-future-still.jpg', 'kile-lucy-still.jpg']) {
  assert.equal([...(`${media}${guests}`).matchAll(new RegExp(name.replace('.', '\\.'), 'g'))].length, 1, `${name} must appear on only one card`);
}
assert.match(css, /conversation-cover/);
for (const page of [media, guests]) {
  assert.ok(page.indexOf('>Inverted World</a>') < page.indexOf('>Home</a>'));
}
assert.equal(read('CNAME').trim(), 'kilejones.com');
console.log('Current navigation, media, guest covers, and hero renderer validated.');

// Every conversation on either carousel has a distinct, crawlable destination.
// Repeated appearances of the same interview share a canonical page.
const list = read('interviews/index.html');
const sitemap = read('sitemap.xml');
const routes = new Set([...list.matchAll(/<li><a href="(\/interviews\/[a-z0-9-]+\/)"/g)].map(m => m[1]));
const cards = new Set([...(guests + media).matchAll(/data-episode="([^"]+)"/g)].map(m => m[1]));
assert.ok(routes.size >= 14);
assert.deepEqual(cards, routes);
const titles = new Set();
let recordings = 0;
for (const route of ['/interviews/', ...routes]) {
  const page = read(route.slice(1) + 'index.html');
  const url = 'https://kilejones.com' + route;
  assert.ok(page.includes('<link rel="canonical" href="' + url + '">'), route);
  assert.ok(sitemap.includes('<loc>' + url + '</loc>'), route);
  assert.equal((page.match(/<h1\b/g) || []).length, 1);
  assert.ok(page.includes('https://kilejones.substack.com/subscribe'));
  const title = page.match(/<title>([^<]+)<\/title>/)[1];
  assert.ok(!titles.has(title), title);
  titles.add(title);
  const graph = JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
  assert.ok(graph.some(node => node.url === url));
  const video = graph.find(node => node['@type'] === 'VideoObject');
  if (!video) continue;
  recordings++;
  assert.ok(existsSync(new URL(video.contentUrl).pathname.slice(1)));
  assert.ok(page.includes('id="transcript"') && page.includes('id="filter"'));
  const times = [...page.slice(page.indexOf('id="passages"')).matchAll(/data-cue="(\d+)"/g)].map(m => +m[1]);
  const [,m,s] = video.duration.match(/^PT(\d+)M(\d+)S$/);
  const seconds = Number(m)*60 + Number(s);
  assert.ok(times.length && times[0] === 0 && times.at(-1) >= seconds-60, route);
  assert.ok(times.every((t,i) => t <= seconds && (!i || t >= times[i-1])), route);
  for (const clip of video.hasPart) {
    assert.ok(clip.endOffset <= seconds && clip.startOffset < clip.endOffset);
    assert.ok(page.includes('href="?t=' + clip.startOffset + '#player"'), route);
  }
}
assert.ok(recordings >= 4);
console.log('Interview directory, metadata, transcripts and video links validated.');
