(() => {
  const q = document.querySelector('#filter');
  if (!q) return;
  const output = document.querySelector('#result');
  const sections = Array.from(document.querySelectorAll('.speech'));
  const normalize = t => t.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9\u0590-\u05ff]+/g,' ').trim();
  const index = sections.map(s => normalize(Array.from(s.children, part => part.textContent).join(' ')));
  function filter() {
    const key = normalize(q.value);
    let n = 0;
    sections.forEach((s,i) => {
      s.hidden = !!key && !index[i].includes(key);
      if (!s.hidden) n++;
    });
    output.textContent = !key ? '' : n === 0 ? 'No matches. Try a shorter phrase.' : n + (n===1 ? ' passage' : ' passages');
  }
  q.addEventListener('input', filter);
  q.addEventListener('keydown', e => { if(e.key === 'Escape') {q.value='';filter();} });
  filter();
})();
