import { withShareCard } from './share-cards.mjs';
// Refresh the static public site from an already built, trusted glossary checkout.
// The app and old bookmarks continue to use the original publication.
import {existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, copyFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';

if (!process.argv[2]) throw new Error('Pass the path of the built glossary checkout.');
const src=resolve(process.argv[2]);
const dest=resolve(import.meta.dirname,'../glossary');
if(src===dest || !existsSync(resolve(src,'glossary-he.html')))
  throw new Error('Expected a separate bilingual glossary checkout.');

const oldURL='https://kilejones-alt.github.io/TheAntizionistGlossary/';
const newURL='https://kilejones.com/glossary/';
const files=readdirSync(src,{recursive:true,withFileTypes:true})
  .filter(file=>file.isFile())
  .map(file=>resolve(file.parentPath,file.name).slice(src.length+1).replaceAll('\\','/'))
  .filter(path=>!path.includes('/') || /^(fonts|vendor|og)\/[^/]+$/.test(path));
const pages=files.filter(p=>p.endsWith('.html'));
const texts=new Map();
function include(path) {
  if(texts.has(path))return;
  if(!files.includes(path))throw new Error('Missing source file '+path);
  let text=readFileSync(resolve(src,path),'utf8')
    .replaceAll(oldURL+'index.html',newURL)
    .replaceAll(oldURL,newURL)
    .replaceAll('/TheAntizionistGlossary/','/glossary/');
  if (path.endsWith('.html')) {
    // Only the github.io copies need forwarding. Keep genuine old-name aliases.
    text=text.replace(/\n?<!-- az:legacy:start -->[\s\S]*?<!-- az:legacy:end -->/g,'');
    const here = newURL + (path === 'index.html' ? '' : path);
    const to = text.match(/<meta\b[^>]*content="0;\s*url=([^"]+)"[^>]*>/i)?.[1];
    if (text.includes('az:legacy:') || (to && new URL(to, here).href === here))
      throw new Error('Refusing to publish a self-redirect at '+here);
  }
  texts.set(path,text);
}
for(const path of [...pages,'manifest.webmanifest','sitemap.xml',
  'glossary-reader.js','vendor/lenis-1.3.4.min.js',
  ...files.filter(p=>/^(fonts|vendor)\/LICENSE.*\.txt$/.test(p))])include(path);
const html=pages.map(p=>texts.get(p)).join('\n');
for(const path of files)if(/\.(css|js)$/.test(path) && html.includes(path))include(path);
const allText=[...texts.values()].join('\n');
if(!texts.get('index.html')?.includes(newURL) || !texts.get('glossary.html')?.includes(newURL))
  throw new Error('Check the upstream publication URL.');
const media=files.filter(p=>/\.(png|jpe?g|webp|woff2?|svg|ico|mp3|pdf)$/i.test(p) && allText.includes(p));
const output=new Set([...texts.keys(),...media]);
for(const page of pages) {
  for(const [,raw] of texts.get(page).matchAll(/\b(?:href|src)=["']([^"']+)["']/gi)){
    const path=decodeURIComponent(raw.split(/[?#]/,1)[0]).replace(/^\/glossary\//,'').replace(/^\.\//,'');
    if(!path || /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(path))continue;
    if(!output.has(path))throw new Error(page+' refers to a missing file '+path);
  }
}
for(const path of output){
  const target=resolve(dest,path);
  mkdirSync(dirname(target),{recursive:true});
  if (path.endsWith('.html') && path !== '404.html') {
    let html = texts.get(path);
    // Preserve the main site's existing tab icon on a glossary refresh.
    if (path === 'index.html' && existsSync(target)) {
      const icon = readFileSync(target,'utf8').match(/<link id="kj-tab-icon"[^>]*>\s*<script defer src="[^"]*tab-icons[^"]*"><\/script>/)?.[0];
      if (icon) html = html.replace(/<link\b[^>]*\brel="icon"[^>]*>/, () => icon);
    }
    const alias = html.match(/<meta\b[^>]*content="0;\s*url=([^"]+)"[^>]*>/i)?.[1];
    const source = alias ? texts.get(alias.replace(newURL,'').split(/[?#]/)[0]) : '';
    const palette = path === 'index.html' ? 'glossary-home' : path === 'privacy.html' ? 'contact' : 'glossary';
    writeFileSync(target, withShareCard(html, palette, source));
  } else if(texts.has(path))writeFileSync(target,texts.get(path));
  else copyFileSync(resolve(src,path),target);
}
console.log('Updated '+pages.length+' pages and '+(output.size-pages.length)+' supporting files.');
