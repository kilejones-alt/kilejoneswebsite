// Apply the same share image after the glossary import or a story rebuild.
// Page titles, descriptions, canonical links and editorial images stay independent.
const base = 'https://kilejones.com/';
const images = {
  "beware": "social-lab/beware-f61cbb1b20.gif",
  "home": "social-lab/home-de614305c4.gif",
  "unlikely-zionists": "social-lab/unlikely-zionists-e58c2cceff.gif",
  "unlikely-stories": "social-lab/unlikely-stories-99c8294850.gif",
  "glossary-home": "social-lab/glossary-df734b8633.gif",
  "glossary": "social-lab/glossary-d6d41ed3d1.gif",
  "media-guests": "social-lab/media-guests-1f627c6452.gif",
  "speaking": "social-lab/speaking-4c12a5fed4.gif",
  "the-left-arm": "social-lab/the-left-arm-1503022def.gif",
  "contact": "social-lab/contact-9e4423f68a.gif"
};
const mainTitles = {
  "unlikely-zionists": "Unlikely Zionists — That was unexpected.",
  "glossary-home": "Antizionism Glossary.",
  "the-left-arm": "The Left Arm.",
  "speaking": "Kile Jones — Speaking."
};
const sections = {
  "unlikely-stories": "Unlikely Zionists",
  "glossary": "Glossary"
};
function imageAlt(palette, isHebrew) {
  if (isHebrew) {
    const label = palette === 'glossary' ? 'הגלוסר' : 'נגד אנטי־ציונות';
    return 'קייל ג׳ונס — ' + label + '. האותיות מתפרקות ומתחברות מחדש בתלת־ממד.';
  }
  if (palette === 'beware') return 'White letters fly together on black to read “Beware: Antizionism!” and then “It takes 9 of 10.”';
  if (mainTitles[palette]) return mainTitles[palette] + ' The letters separate in 3D and reassemble.';
  const label = sections[palette] ?? 'Against Antizionism';
  return 'Kile Jones — ' + label + '. The letters separate in 3D and reassemble, with .COM inside the O.';
}

export function withShareCard(html, palette, target = '') {
  if (!Object.hasOwn(images, palette)) throw new Error('Unknown preview palette ' + palette);
  const end = html.indexOf('</head>');
  if (end === -1) throw new Error('Missing page head');
  let head = html.slice(0, end);
  const alt = imageAlt(palette, /<html[^>]+lang="he"/i.test(head));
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
