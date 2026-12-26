import { withShareCard } from '../../scripts/share-cards.mjs';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const project = path.dirname(here);
const context = { window: {} };
for (const name of ['story-content.js', 'contributor-stories.js']) {
  vm.runInNewContext(fs.readFileSync(path.join(project, name), 'utf8'), context, { filename: name });
}
const profiles = [
  { key: 'kile', displayName: 'Kile B. Jones', ...context.window.UZStoryContent },
  ...context.window.UZContributorStories,
];
const canonicalRoot = 'https://kilejones.com/unlikely-zionists/stories/';
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const paragraphs = sections => (sections || []).map(section => [
  section.heading ? `<h3>${escape(section.heading)}</h3>` : '',
  ...(section.paragraphs || []).map(text => `<p>${escape(text)}</p>`),
].filter(Boolean).join('\n')).join('\n');
const sourcePhoto = profile => profile.photos?.[0]?.src || null;
const head = ({ title, description, canonical, image }) => `
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <meta name="theme-color" content="#ffffff">
  <title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  <link rel="canonical" href="${canonical}">
  <meta property="og:type" content="article">
  <meta property="og:site_name" content="The Unlikely Zionists">
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${image}">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${escape(title)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escape(title)}">
  <meta name="twitter:description" content="${escape(description)}">
  <meta name="twitter:image" content="${image}">
  <meta name="twitter:image:alt" content="${escape(title)}">
  <link rel="icon" type="image/png" sizes="128x128" href="../../favicon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=DM+Sans:wght@400;500;600;700&family=Fraunces:opsz,wght@9..144,500&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="../story.css?v=20261217b">
`;
for (const profile of profiles) {
  const directory = path.join(here, profile.key);
  fs.mkdirSync(directory, { recursive: true });
  const title = `${profile.displayName} — The Unlikely Zionists`;
  const canonical = `${canonicalRoot}${profile.key}/`;
  const image = `${canonical}share.png`;
  const photo = sourcePhoto(profile);
  const photoMarkup = photo
    ? `<img class="story-photo" src="../../${escape(photo)}" alt="Photograph supplied for ${escape(profile.displayName)}’s story" decoding="async" fetchpriority="high">`
    : `<div class="story-type-portrait" aria-hidden="true">${escape(profile.firstName)}</div>`;
  const schema = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Article',
    headline: `${profile.firstName} is an unlikely Zionist.`,
    author: { '@type': 'Person', name: profile.displayName },
    mainEntityOfPage: canonical, image });
  const storyBody = [
    profile.background ? `<p class="story-lead">${escape(profile.background)}</p>` : '',
    paragraphs(profile.backgroundSections),
    profile.reasonSections?.length ? `<h2>${escape(profile.reasonTitle || 'An unlikely story')}</h2>` : '',
    profile.reasonQuote ? `<blockquote class="story-inline-quote">“${escape(profile.reasonQuote)}”</blockquote>` : '',
    paragraphs(profile.reasonSections),
  ].filter(Boolean).join('\n');
  const html = `<!doctype html>
<html lang="en"><head>${head({ title, description: profile.introQuote, canonical, image })}
  <script type="application/ld+json">${schema.replaceAll('<', '\\u003c')}</script>
</head><body>
  <header class="site-header"><a class="site-name" href="../../">THE UNLIKELY ZIONISTS</a><nav aria-label="Page navigation"><a href="../">All stories</a><a href="../../speakers/">Speakers</a><a href="../../group/">Group</a></nav></header>
  <main>
    <article>
      <div class="story-opening">
        <div class="story-opening-copy"><p class="eyebrow">A PERSONAL STORY</p><h1>${escape(profile.firstName)} is an unlikely Zionist.</h1><blockquote>“${escape(profile.introQuote)}”</blockquote><p class="story-byline">${escape(profile.displayName)}</p></div>
        ${photoMarkup}
      </div>
      <div class="story-reading">
${storyBody}
      </div>
    </article>
    <nav class="story-bottom" aria-label="More stories"><a href="../">All stories</a><a href="../../#story-${escape(profile.key)}">View story presentation</a></nav>
  </main>
  <footer><a href="../../">The Unlikely Zionists</a><a href="../../#submit">Share your story</a></footer>
</body></html>
`;
  fs.writeFileSync(path.join(directory, 'index.html'), withShareCard(html, 'unlikely-stories'));
}

const cards = profiles.map(profile => {
  const photo = sourcePhoto(profile);
  const art = photo
    ? `<img src="../${escape(photo)}" alt="" loading="lazy" decoding="async">`
    : `<span class="story-list-initial" aria-hidden="true">${escape(profile.firstName[0])}</span>`;
  return `<a class="story-list-card" href="${escape(profile.key)}/"><span class="story-list-art">${art}</span><span class="story-list-name">${escape(profile.displayName)}</span><span class="story-list-quote">“${escape(profile.introQuote)}”</span></a>`;
}).join('\n');
const indexHtml = `<!doctype html><html lang="en"><head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <meta name="theme-color" content="#ffffff"><title>Stories — The Unlikely Zionists</title>
  <meta name="description" content="Firsthand stories of people whose views of Israel changed.">
  <link rel="canonical" href="${canonicalRoot}">
  <meta property="og:type" content="website"><meta property="og:site_name" content="The Unlikely Zionists"><meta property="og:title" content="Stories — The Unlikely Zionists"><meta property="og:description" content="Firsthand stories of people whose views of Israel changed."><meta property="og:url" content="${canonicalRoot}"><meta property="og:image" content="https://kilejones.com/unlikely-zionists/social-preview.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="Stories — The Unlikely Zionists"><meta name="twitter:description" content="Firsthand stories of people whose views of Israel changed."><meta name="twitter:image" content="https://kilejones.com/unlikely-zionists/social-preview.png">
  <link rel="icon" type="image/png" sizes="128x128" href="../favicon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=DM+Sans:wght@400;500;600;700&family=Fraunces:opsz,wght@9..144,500&display=swap" rel="stylesheet"><link rel="stylesheet" href="story.css?v=20261217b">
</head><body><header class="site-header"><a class="site-name" href="../">THE UNLIKELY ZIONISTS</a><nav aria-label="Page navigation"><a href="../">Home</a><a href="../speakers/">Speakers</a><a href="../group/">Group</a></nav></header>
<main class="stories-index"><p class="eyebrow">THE UNLIKELY ZIONISTS</p><h1>Stories</h1><div class="story-list">${cards}</div></main>
<footer><a href="../">The Unlikely Zionists</a><a href="../#submit">Share your story</a></footer></body></html>`;
fs.writeFileSync(path.join(here, 'index.html'), withShareCard(indexHtml, 'unlikely-stories'));
console.log(`Built ${profiles.length} story pages and an index.`);
