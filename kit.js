/* Shared frame: top bar, level picker, tools, win/lose cards, saving, sound. See tools/BRIEF.md */
{
  const $ = (i) => document.getElementById(i),
    E = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const svg = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const ICON = {
    home: '<path d="M4 11l8-7 8 7M6 10v10h12V10"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 113.500 2.300c-.7.4-1 .8-1 1.700M12 17v.01"/>',
    undo: '<path d="M8 5L4 9l4 4M4 9h10a5 5 0 010 10h-3"/>',
    restart: '<path d="M19 12a7 7 0 11-2-5l2 2M19 4v5h-5"/>',
    hint: '<path d="M9 17h6M10 21h4M9 17c0-3-3-4-3-8a6 6 0 0112 0c0 4-3 5-3 8"/>',
    check: '<path d="M5 13l5 5L20 7"/>',
    rotate: '<path d="M5 12a7 7 0 0112-5l2 2M19 4v5h-5M19 14a7 7 0 01-7 5"/>',
    clear: '<path d="M6 6l12 12M18 6L6 18"/>',
    sound: '<path d="M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 010 6M19.500 6a8 8 0 010 12"/>',
  };
  let G,
    S,
    ac,
    over = false,
    card;
  const key = () => 'arcade-' + G.id;
  const store = () => {
    try {
      localStorage.setItem(key(), JSON.stringify(S));
    } catch {}
    try {
      if (parent !== window)
        parent.postMessage(
          { arcade: 'progress', id: G.id, level: S.level, won: S.won.length, levels: G.levels, save: S },
          '*',
        );
    } catch {}
  };
  const go = (n, st) => {
    clearTimeout(card);
    over = false;
    ['k-win', 'k-pick', 'k-help'].forEach((i) => ($(i).hidden = true));
    S.level = n;
    S.state = st ?? null;
    $('k-lvl').firstChild.textContent = 'Level ' + n;
    Kit.say('');
    Kit.stat('');
    G.start(n, st ?? null);
    store();
  };
  const open = (n) => n >= 1 && n <= G.levels && n <= S.max;
  const veil = (id, html) => {
    const v = $(id);
    v.innerHTML = html;
    v.hidden = false;
    v.scrollTop = 0;
    return v;
  };
  const Kit = (window.Kit = {
    stage: null,
    init(g) {
      G = g;
      const T = g.tools || [];
      document.body.insertAdjacentHTML(
        'beforeend',
        `<div id="k"><header id="k-top"><button class="kb" id="k-home" aria-label="All games">${svg(ICON.home)}</button><button class="kb" id="k-lvl" aria-label="Choose a level"><b>Level 1</b><span></span></button><button class="kb" id="k-q" aria-label="How to play">${svg(ICON.help)}</button></header><div id="k-mid"><div id="stage"></div><p id="k-msg" role="status"></p><div class="k-veil" id="k-win" hidden></div><div class="k-veil" id="k-pick" hidden></div><div class="k-veil" id="k-help" hidden></div></div><footer id="k-tools">${T.map((t) => `<button class="kb" id="t-${t.id}" aria-label="${E(t.label)}">${svg(t.icon || ICON[t.id] || '')}<span>${E(t.label)}</span></button>`).join('')}<button class="kb" id="t-sound" aria-label="Sound" aria-pressed="false">${svg(ICON.sound)}<span>Sound</span></button></footer></div>`,
      );
      this.stage = $('stage');
      T.forEach(
        (t) =>
          ($('t-' + t.id).onclick = () => {
            if (!over) t.on();
          }),
      );
      $('t-sound').onclick = () => {
        S.snd = !S.snd;
        $('t-sound').setAttribute('aria-pressed', S.snd);
        store();
        Kit.beep(520);
      };
      $('k-home').onclick = () => {
        store();
        if (parent !== window) parent.postMessage({ arcade: 'home' }, '*');
        else location.href = '../index.html';
      };
      $('k-lvl').onclick = () => {
        veil(
          'k-pick',
          `<h2>${E(G.title)}</h2><div id="k-grid">${Array.from({ length: G.levels }, (_, i) => `<button data-n="${i + 1}" class="${S.won.includes(i + 1) ? 'won' : ''}" ${open(i + 1) ? '' : 'disabled'} ${i + 1 === S.level ? 'aria-current="true"' : ''}>${i + 1}</button>`).join('')}</div><button class="k-alt" data-x="skip">${S.max < G.levels ? 'Stuck? Unlock level ' + (S.max + 1) : ''}</button><button class="k-go" data-x="close">Back to game</button>`,
        );
      };
      $('k-pick').onclick = (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.n) return go(+b.dataset.n);
        if (b.dataset.x === 'skip') {
          if (S.max < G.levels) {
            S.max++;
            store();
            $('k-lvl').onclick();
          }
        } else $('k-pick').hidden = true;
      };
      const help = () => {
        veil(
          'k-help',
          `<h2>${E(G.title)}</h2>${[]
            .concat(G.how)
            .map((x) => `<p>${E(x)}</p>`)
            .join('')}<button class="k-go">Play</button>`,
        ).querySelector('button').onclick = () => ($('k-help').hidden = true);
      };
      $('k-q').onclick = help;
      const boot = (d) => {
        const s = d && d.won ? d : null;
        S = Object.assign({ level: 1, max: 1, won: [], state: null, snd: false, seen: false }, s);
        S.level = Math.min(S.level, G.levels);
        $('t-sound').setAttribute('aria-pressed', S.snd);
        try {
          go(S.level, S.state);
        } catch (e) {
          console.warn('saved game dropped', e);
          go(S.level);
        }
        if (!S.seen) {
          S.seen = true;
          store();
          help();
        }
        new ResizeObserver(() => {
          if ($('stage').clientWidth > 50 && $('stage').clientHeight > 50) G.resize?.();
        }).observe($('stage'));
        window.kitReady = true;
      };
      let d = null;
      try {
        d = JSON.parse(localStorage.getItem(key()));
      } catch {}
      if (d || parent === window) return boot(d);
      let done = false;
      const fin = (x) => {
        if (!done) {
          done = true;
          boot(x);
        }
      };
      addEventListener('message', (e) => {
        if (e.source === parent && e.data?.arcade === 'load') fin(e.data.save);
      });
      parent.postMessage({ arcade: 'hello', id: G.id }, '*');
      setTimeout(fin, 400);
    },
    get level() {
      return S.level;
    },
    get over() {
      return over;
    },
    get levels() {
      return G.levels;
    },
    save(st) {
      if (over) return;
      S.state = st;
      store();
    },
    say(t) {
      $('k-msg').textContent = t;
    },
    stat(t) {
      $('k-lvl').lastChild.textContent = t;
    },
    tool(id) {
      return $('t-' + id);
    },
    win(text = '', title = 'Solved!') {
      if (over) return;
      over = true;
      if (!S.won.includes(S.level)) S.won.push(S.level);
      S.max = Math.min(G.levels, Math.max(S.max, S.level + 1));
      S.state = null;
      store();
      [520, 660, 780].forEach((f, i) => Kit.beep(f, 0.2, i * 0.12));
      const last = S.level >= G.levels;
      card = setTimeout(
        () => {
          const v = veil(
            'k-win',
            `<h2>${E(title)}</h2><p>${E(text)}</p>${last ? '<p>That was the last level!</p>' : ''}<button class="k-go">${last ? 'Choose a level' : 'Next level'}</button><button class="k-alt">Play again</button>`,
          );
          const [a, b] = v.querySelectorAll('button');
          a.onclick = () => (last ? $('k-lvl').onclick() : go(S.level + 1));
          b.onclick = () => go(S.level);
          a.focus({ preventScroll: true });
        },
        matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 650,
      );
    },
    lose(text = '', title = 'Not this time') {
      if (over) return;
      over = true;
      S.state = null;
      store();
      Kit.beep(220, 0.3);
      card = setTimeout(() => {
        const v = veil('k-win', `<h2>${E(title)}</h2><p>${E(text)}</p><button class="k-go">Try again</button>`);
        v.querySelector('button').onclick = () => go(S.level);
      }, 500);
    },
    rng(seed) {
      let s = (seed * 7919 + 13) | 0;
      const f = () => {
        s = (s + 0x6d2b79f5) | 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      f.int = (n) => (f() * n) | 0;
      f.pick = (a) => a[f.int(a.length)];
      f.shuffle = (a) => {
        a = a.slice();
        for (let i = a.length - 1; i > 0; i--) {
          const j = f.int(i + 1);
          [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
      };
      return f;
    },
    beep(f = 440, d = 0.12, w = 0) {
      if (!S?.snd) return;
      try {
        ac ??= new AudioContext();
        ac.resume();
        const o = ac.createOscillator(),
          g = ac.createGain(),
          t = ac.currentTime + w;
        o.frequency.value = f;
        g.gain.setValueAtTime(0.12, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + d);
        o.connect(g).connect(ac.destination);
        o.start(t);
        o.stop(t + d);
      } catch {}
    },
    esc: E,
    test: {
      go: (n) => {
        S.max = Math.max(S.max, n);
        go(n);
      },
      solve: () => G.solve(),
    },
  });
}
