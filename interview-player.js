// Plays the full interviews on the page. Links look like guests.html#watch-kara.
// Each video is stored as short parts because GitHub rejects files over 100 MB.
(() => {
  'use strict';
  const videos = {
    jonah: {title: 'Jonah Platt & Kile', poster: 'assets/media/jonah-kile-cover.webp'},
    debbie: {title: 'Debbie & Kile', poster: 'assets/media/debbie-kile-cover.webp'},
    kara: {title: 'Kara & Kile', poster: 'assets/media/kara-kile-cover.webp'},
    einat: {title: 'Einat & Kile', poster: 'assets/media/einat-kile-cover.webp'}
  };
  const AHEAD = 45, BEHIND = 60;
  let dialog, video, heading, problem, stop = () => {};

  function build() {
    dialog = document.createElement('dialog');
    dialog.className = 'interview-player';
    dialog.setAttribute('aria-labelledby', 'interview-player-title');
    const bar = document.createElement('div');
    heading = document.createElement('h2');
    heading.id = 'interview-player-title';
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = 'Close';
    close.addEventListener('click', () => dialog.close());
    bar.append(heading, close);
    video = document.createElement('video');
    video.controls = true;
    video.playsInline = true;
    video.preload = 'auto';
    problem = document.createElement('p');
    problem.setAttribute('role', 'alert');
    problem.hidden = true;
    dialog.append(bar, video, problem);
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => {
      stop();
      video.pause();
      video.removeAttribute('src');
      video.load();
      if (/^#watch-/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
    });
    document.body.append(dialog);
  }

  function fail() {
    problem.textContent = dialog ? 'The video could not load. Please close it and try again.' : 'The video could not load. Reload this page or open the original player below.';
    problem.hidden = false;
  }

  async function get(url, signal) {
    for (let attempt = 0; ; attempt++) {
      try {
        const response = await fetch(url, {signal});
        if (!response.ok) throw new Error(url + ' ' + response.status);
        return response;
      } catch (error) {
        if (signal.aborted || attempt === 2) throw error;
        await new Promise(done => setTimeout(done, 800 * (attempt + 1)));
      }
    }
  }

  function codecs(init) {
    const bytes = new Uint8Array(init);
    for (let i = 0; i < bytes.length - 8; i++) {
      if (bytes[i] === 97 && bytes[i + 1] === 118 && bytes[i + 2] === 99 && bytes[i + 3] === 67) {
        const profile = [...bytes.slice(i + 5, i + 8)].map(n => n.toString(16).padStart(2, '0')).join('');
        return 'video/mp4; codecs="avc1.' + profile + ', mp4a.40.2"';
      }
    }
    throw new Error('Unknown video format');
  }

  function buffered(time) {
    for (let i = 0; i < video.buffered.length; i++) {
      if (time >= video.buffered.start(i) - .1 && time <= video.buffered.end(i)) return true;
    }
    return false;
  }

  function stream(base) {
    const life = new AbortController();
    const source = new MediaSource();
    const address = URL.createObjectURL(source);
    let parts = [], buffer, busy = false, again = false, request;
    const settle = action => new Promise((resolve, reject) => {
      const done = () => { buffer.removeEventListener('error', bad); resolve(); };
      const bad = () => { buffer.removeEventListener('updateend', done); reject(new Error('Video data error')); };
      buffer.addEventListener('updateend', done, {once: true});
      buffer.addEventListener('error', bad, {once: true});
      try { action(); } catch (error) {
        buffer.removeEventListener('updateend', done);
        buffer.removeEventListener('error', bad);
        reject(error);
      }
    });
    async function trim(keep) {
      const limit = video.currentTime - keep;
      if (video.buffered.length && limit > video.buffered.start(0) + 1) await settle(() => buffer.remove(0, limit));
    }
    const needed = () => parts.find(part =>
      part.end > video.currentTime && part.start < video.currentTime + AHEAD && !buffered((part.start + part.end) / 2));

    async function fill() {
      if (!buffer) return;
      if (busy) { again = true; return; }
      busy = true;
      try {
        let part;
        while (!life.signal.aborted && (part = needed())) {
          request = new AbortController();
          const wanted = part;
          request.wanted = wanted;
          let data;
          try {
            data = await (await get(base + wanted.name, request.signal)).arrayBuffer();
          } catch (error) {
            if (request.signal.aborted) continue;
            throw error;
          }
          if (life.signal.aborted) return;
          await trim(BEHIND);
          try { await settle(() => buffer.appendBuffer(data)); }
          catch (error) {
            if (error.name !== 'QuotaExceededError') throw error;
            await trim(5);
            await settle(() => buffer.appendBuffer(data));
          }
          if (wanted === parts[parts.length - 1] && source.readyState === 'open') source.endOfStream();
        }
      } catch (error) {
        if (!life.signal.aborted) fail();
      } finally {
        busy = false;
        if (again && !life.signal.aborted) { again = false; fill(); }
      }
    }
    function seek() {
      const wanted = request && request.wanted;
      if (wanted && (wanted.end < video.currentTime || wanted.start > video.currentTime + AHEAD)) request.abort();
      fill();
    }
    source.addEventListener('sourceopen', async () => {
      URL.revokeObjectURL(address);
      try {
        const [list, init] = await Promise.all([
          get(base + 'index.m3u8', life.signal).then(r => r.text()),
          get(base + 'init.mp4', life.signal).then(r => r.arrayBuffer())
        ]);
        let time = 0;
        for (const [, length, name] of list.matchAll(/#EXTINF:([\d.]+),[^\n]*\r?\n([^\r\n#]+)/g)) {
          parts.push({name, start: time, end: time += Number(length)});
        }
        source.duration = time;
        buffer = source.addSourceBuffer(codecs(init));
        await settle(() => buffer.appendBuffer(init));
        fill();
      } catch (error) { if (!life.signal.aborted) fail(); }
    }, {once: true});
    video.addEventListener('timeupdate', fill, {signal: life.signal});
    video.addEventListener('seeking', seek, {signal: life.signal});
    video.src = address;
    return () => { life.abort(); if (request) request.abort(); };
  }

  function open(name) {
    if (!dialog) build();
    if (dialog.open) return;
    const item = videos[name], base = 'assets/interviews/' + name + '/';
    heading.textContent = item.title;
    video.poster = item.poster;
    problem.hidden = true;
    dialog.showModal();
    if ('MediaSource' in window) stop = stream(base);
    else { stop = () => {}; video.src = base + 'index.m3u8'; }
    const playing = video.play();
    if (playing) playing.catch(() => {});
  }

  // The standalone watch page shares the same local stream as the carousel.
  const inline = document.querySelector('video[data-episode]');
  if (inline && Object.hasOwn(videos, inline.dataset.episode)) {
    video = inline;
    problem = document.querySelector('[data-playback-error]');
    const base = '/assets/interviews/' + inline.dataset.episode + '/';
    if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = base + 'index.m3u8';
    } else if ('MediaSource' in window) {
      stop = stream(base);
    } else {
      fail();
    }
    video.addEventListener('error', fail);
    let requestedTime = null;
    function goTo(seconds, play) {
      if (!Number.isFinite(seconds) || seconds < 0) return;
      requestedTime = seconds;
      function applyTime() {
        if (requestedTime !== seconds) return;
        if (seconds < video.duration) video.currentTime = seconds;
        requestedTime = null;
      }
      if (video.readyState >= 1) applyTime();
      else video.addEventListener('loadedmetadata', applyTime, {once:true});
      if (play) video.play().catch(() => {});
    }
    const offset = new URLSearchParams(location.search).get('t');
    if (offset && /^\d{1,5}$/.test(offset)) goTo(Number(offset), false);
    document.querySelectorAll('[data-cue]').forEach(link => {
      link.addEventListener('click', event => {
        if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        goTo(Number(link.dataset.cue), true);
        history.replaceState(null, '', link.href);
        video.scrollIntoView({block:'center'});
        video.focus({preventScroll:true});
      });
    });
    return;
  }

  const named = hash => { const name = hash.replace(/^#watch-/, ''); return hash.startsWith('#watch-') && Object.hasOwn(videos, name) ? name : ''; };
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href*="#watch-"]');
    if (!link || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const name = named(link.hash);
    if (!name) return;
    event.preventDefault();
    open(name);
  });
  const fromAddress = () => { const name = named(location.hash); if (name) open(name); };
  addEventListener('hashchange', fromAddress);
  fromAddress();
})();
