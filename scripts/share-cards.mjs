// Apply the same share image after the glossary import or a story rebuild.
// Page titles, descriptions, canonical links and editorial images stay independent.
const base = 'https://kilejones.com/';
const images = {
  "home": "social-lab/home-de614305c4.gif",
  "unlikely-zionists": "social-lab/unlikely-zionists-7e92ca5a0c.gif",
  "unlikely-stories": "social-lab/unlikely-stories-c78c604669.gif",
  "glossary": "social-lab/glossary-8c4bc7cbc7.gif",
  "media-guests": "social-lab/media-guests-1f627c6452.gif",
  "speaking": "social-lab/speaking-05001cf383.gif",
  "the-left-arm": "social-lab/the-left-arm-3792cca04d.gif",
  "contact": "social-lab/contact-9e4423f68a.gif"
};
const english = 'Kile Jones — Against Antizionism. The letters separate in 3D and reassemble, with .COM inside the O.';
const hebrew = 'קייל ג׳ונס — נגד אנטי־ציונות. האותיות מתפרקות ומתחברות מחדש בתלת־ממד.';

export function withShareCard(html, palette, target = '') {
  if (!Object.hasOwn(images, palette)) throw new Error('Unknown preview palette ' + palette);
  const end = html.indexOf('</head>');
  if (end === -1) throw new Error('Missing page head');
  let head = html.slice(0, end);
  const alt = /<html[^>]+lang="he"/i.test(head) ? hebrew : english;
  const image = base + images[palette];
  const meta = (s, key) => [...s.matchAll(/<meta\b[^>]*>/gi)].map(m=>m[0])
    .find(t => t.includes('="'+key+'"'))?.match(/\bcontent="([^"]*)"/)?.[1];
  const title = meta(head,'og:title') || meta(target,'og:title') || head.match(/<title>(.*?)<\/title>/i)?.[1];
  const description = meta(head,'og:description') || meta(target,'og:description') || meta(head,'description');
  const url = meta(head,'og:url') || meta(target,'og:url') || head.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  let previous;
  const put = (key, value, overwrite = false) => {
    if (!value) return;
    const attr = key.startsWith('twitter:') ? 'name' : 'property';
    const tag = '<meta ' + attr + '="' + key + '" content="' + value + '">';
    const old = [...head.matchAll(/<meta\b[^>]*>/gi)].find(m=>m[0].includes(attr+'="'+key+'"'));
    if (old) {
      if (overwrite) head = head.replace(old[0], () => old[0].replace(/content="[^"]*"/, () => 'content="'+value+'"'));
    } else {
      const anchor = previous && [...head.matchAll(/<meta\b[^>]*>/gi)].find(m => m[0].includes('="'+previous+'"'));
      if (anchor) head = head.replace(anchor[0], () => anchor[0] + '\n' + tag);
      else head += '\n' + tag;
    }
    previous = key;
  };
  put('og:type',meta(target,'og:type') || 'website');
  put('og:url',url);
  put('og:title',title);
  put('og:description',description);
  put('og:image',image,true);
  put('og:image:secure_url',image,true);
  put('og:image:type','image/gif',true);
  put('og:image:width','600',true);
  put('og:image:height','315',true);
  put('og:image:alt',alt,true);
  put('twitter:card','summary_large_image');
  put('twitter:title',title);
  put('twitter:description',description);
  put('twitter:image',image,true);
  put('twitter:image:alt',alt,true);
  return head.trimEnd() + '\n' + html.slice(end);
}
