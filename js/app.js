/* ============================================================
   Справочник ОГЭ по математике — логика приложения
   ============================================================ */
(function () {
  'use strict';

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Вспомогательные функции ---------- */

  function plural(n, forms) {
    const n10 = n % 10;
    const n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return forms[0];
    if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return forms[1];
    return forms[2];
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (m) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]
    ));
  }

  function stripHtml(html) {
    const div = document.createElement('div');
    div.innerHTML = String(html || '')
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<\/(td|th|tr|div|li|p)>/gi, ' ');
    return (div.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function norm(str) {
    return String(str).toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  const QUIZ_ROUND_SIZE = 10;

  function animateNumber(el, target, duration, format) {
    if (!el) return;
    const fmt = format || ((n) => String(n));
    if (reduceMotion || !window.requestAnimationFrame) {
      el.textContent = fmt(target);
      return;
    }
    const start = performance.now();
    el.textContent = fmt(0);

    function tick(now) {
      const t = Math.min(1, (now - start) / Math.max(1, duration));
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = fmt(Math.round(target * eased));
      if (t < 1) window.requestAnimationFrame(tick);
      else el.textContent = fmt(target);
    }

    window.requestAnimationFrame(tick);
  }

  function findCard(id) {
    for (const s of SECTIONS) {
      for (const g of s.groups) {
        for (const c of g.cards) {
          if (c.id === id) return { card: c, group: g, section: s };
        }
      }
    }
    return null;
  }

  /* ---------- Курсив для латинских букв в формулах ---------- */

  const UPRIGHT = new Set(['sin', 'cos', 'tg', 'ctg', 'arcsin', 'arccos', 'arctg', 'max', 'min', 'log', 'ln', 'lg']);

  function italicizeMath(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);

    nodes.forEach((node) => {
      const text = node.nodeValue;
      if (!/[A-Za-z]/.test(text)) return;

      const frag = document.createDocumentFragment();
      const re = /[A-Za-z]+/g;
      let last = 0;
      let changed = false;
      let m;

      while ((m = re.exec(text))) {
        if (UPRIGHT.has(m[0].toLowerCase())) continue;
        changed = true;
        if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
        for (const ch of m[0]) {
          const i = document.createElement('i');
          i.textContent = ch;
          frag.appendChild(i);
        }
        last = m.index + m[0].length;
      }

      if (!changed) return;
      if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
      node.parentNode.replaceChild(frag, node);
    });
  }

  /* ---------- Отрисовка справочника ---------- */

  function cardTemplate(card, index) {
    const parts = [];
    if (card.f) parts.push('<div class="formula">' + card.f + '</div>');
    if (card.list && card.list.length) {
      parts.push('<ul class="rules">' + card.list.map((li) => '<li>' + li + '</li>').join('') + '</ul>');
    }
    if (card.note) parts.push('<p class="card__note">' + card.note + '</p>');

    const delay = (index % 6) * 45;
    return '<article class="card reveal' + (card.wide ? ' card--wide' : '') + '" id="card-' + card.id + '" style="--reveal-delay:' + delay + 'ms">' +
      '<h4 class="card__title">' + card.title + '</h4>' +
      parts.join('') +
    '</article>';
  }

  function groupTemplate(group, section) {
    const countText = group.cards.length + ' ' + plural(group.cards.length, ['карточка', 'карточки', 'карточек']);
    return '<section class="group" id="g-' + group.id + '" data-spy="group" data-spy-id="g-' + group.id + '" data-section="' + section.id + '" aria-labelledby="h-' + group.id + '">' +
      '<div class="group__head reveal">' +
        '<h3 class="group__title" id="h-' + group.id + '">' + group.title + '</h3>' +
        '<span class="group__count">' + countText + '</span>' +
      '</div>' +
      '<div class="cards">' + group.cards.map((card, i) => cardTemplate(card, i)).join('') + '</div>' +
    '</section>';
  }

  function renderContent() {
    const content = $('#content');
    content.innerHTML = SECTIONS.map((section) => {
      return '<section class="section theme-' + section.theme + '" id="' + section.id + '" data-spy="section" data-spy-id="' + section.id + '" aria-labelledby="h-' + section.id + '">' +
        '<header class="section__head reveal">' +
          '<div class="section__glyph" aria-hidden="true">' + section.glyph + '</div>' +
          '<div class="section__head-text">' +
            '<h2 id="h-' + section.id + '">' + section.title + '</h2>' +
            '<p>' + section.intro + '</p>' +
          '</div>' +
        '</header>' +
        section.groups.map((g) => groupTemplate(g, section)).join('') +
      '</section>';
    }).join('');

    $$('.formula', content).forEach(italicizeMath);
  }

  function renderSidebar() {
    const nav = $('#sidebarNav');
    let html = '';

    SECTIONS.forEach((section) => {
      const count = section.groups.reduce((sum, g) => sum + g.cards.length, 0);
      html += '<div class="nav-section theme-' + section.theme + '">' +
        '<a class="nav-link nav-link--section" href="#' + section.id + '" data-spy-link="' + section.id + '">' +
          '<span class="nav-glyph" aria-hidden="true">' + section.glyph + '</span>' +
          '<span class="nav-label">' + section.title + '</span>' +
          '<span class="nav-count">' + count + '</span>' +
        '</a>' +
        '<div class="nav-groups">' +
          section.groups.map((g) => '<a class="nav-link nav-link--group" href="#g-' + g.id + '" data-spy-link="g-' + g.id + '">' + g.title + '</a>').join('') +
        '</div>' +
      '</div>';
    });

    html += '<div class="nav-section nav-section--quiz theme-violet">' +
      '<a class="nav-link nav-link--section" href="#quiz" data-spy-link="quiz">' +
        '<span class="nav-glyph" aria-hidden="true">✓</span>' +
        '<span class="nav-label">Проверь себя</span>' +
        '<span class="nav-count" title="' + Math.min(QUIZ_ROUND_SIZE, QUIZ.length) + ' вопросов из ' + QUIZ.length + '">' + Math.min(QUIZ_ROUND_SIZE, QUIZ.length) + '</span>' +
      '</a>' +
    '</div>';

    nav.innerHTML = html;
  }

  function renderHeroStats() {
    const totalCards = SECTIONS.reduce((sum, s) => sum + s.groups.reduce((acc, g) => acc + g.cards.length, 0), 0);
    const totalGroups = SECTIONS.reduce((sum, s) => sum + s.groups.length, 0);
    const quizRound = Math.min(QUIZ_ROUND_SIZE, QUIZ.length);
    const stats = [
      [totalCards, 'карточек с формулами и правилами'],
      [totalGroups, 'тематических блоков'],
      [quizRound, 'вопросов в тренажёре']
    ];
    const list = $('#heroStats');
    list.innerHTML = stats.map((st) =>
      '<li class="hero__stat"><span class="hero__stat-num" data-count="' + st[0] + '">' + st[0] + '</span><span class="hero__stat-label">' + st[1] + '</span></li>'
    ).join('');
    $$('.hero__stat-num', list).forEach((el) => {
      animateNumber(el, Number(el.dataset.count) || 0, 750);
    });
  }

  /* ---------- Появление блоков при прокрутке ---------- */

  function initReveal() {
    const quizHead = $('#quiz .quiz__head');
    if (quizHead) quizHead.classList.add('reveal');

    const els = $$('.reveal');
    if (!els.length) return;

    if (reduceMotion || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-in'));
      return;
    }

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -5% 0px', threshold: 0.05 });

    els.forEach((el) => io.observe(el));
  }

  /* ---------- Тема ---------- */

  function initTheme() {
    const btn = $('#themeToggle');
    const meta = document.querySelector('meta[name="theme-color"]');

    function syncMeta() {
      if (!meta) return;
      const dark = document.documentElement.getAttribute('data-theme') !== 'light';
      meta.setAttribute('content', dark ? '#040807' : '#f1f6f3');
    }

    syncMeta();
    if (!btn) return;

    btn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem('oge-theme', next); } catch (e) {}
      syncMeta();
      document.dispatchEvent(new CustomEvent('oge-theme'));
    });
  }

  /* ---------- Мобильное меню ---------- */

  function initSidebar() {
    const btn = $('#menuBtn');
    const sidebar = $('#sidebar');
    const overlay = $('#sidebarOverlay');
    if (!btn || !sidebar || !overlay) return;

    function setOpen(open) {
      sidebar.classList.toggle('is-open', open);
      document.body.classList.toggle('menu-open', open);
      overlay.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    }

    btn.addEventListener('click', () => setOpen(!sidebar.classList.contains('is-open')));
    overlay.addEventListener('click', () => setOpen(false));
    $('#sidebarNav').addEventListener('click', (e) => {
      if (e.target.closest('a')) setOpen(false);
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && sidebar.classList.contains('is-open')) setOpen(false);
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth > 1024 && sidebar.classList.contains('is-open')) setOpen(false);
    });
  }

  /* ---------- Прокрутка: прогресс, активный пункт меню, кнопка «наверх» ---------- */

  const scrollState = { spy: null, progress: null, toTop: null };

  function initScroll() {
    const topbar = $('#topbar');
    const progressBar = $('#progressBar');
    const toTop = $('#toTop');
    const links = $$('[data-spy-link]');
    const linkById = new Map(links.map((l) => [l.dataset.spyLink, l]));
    const targets = $$('[data-spy]');
    const sidebar = $('#sidebar');
    let ticking = false;

    function updateSpy() {
      const line = topbar.offsetHeight + Math.min(window.innerHeight * 0.28, 220);
      let activeId = null;
      let activeType = null;

      for (const t of targets) {
        if (t.getBoundingClientRect().top <= line) {
          activeId = t.dataset.spyId;
          activeType = t.dataset.spy;
        } else {
          break;
        }
      }

      links.forEach((l) => l.classList.remove('is-active'));
      let activeLink = null;

      if (activeId) {
        activeLink = linkById.get(activeId) || null;
        if (activeLink) activeLink.classList.add('is-active');

        if (activeType === 'group') {
          const t = document.getElementById(activeId);
          const sectionLink = t ? linkById.get(t.dataset.section) : null;
          if (sectionLink) sectionLink.classList.add('is-active');
        }
      }

      if (activeLink && sidebar.scrollHeight > sidebar.clientHeight && window.innerWidth > 1024) {
        const sRect = sidebar.getBoundingClientRect();
        const lRect = activeLink.getBoundingClientRect();
        if (lRect.top < sRect.top + 12) sidebar.scrollTop -= (sRect.top + 12 - lRect.top);
        else if (lRect.bottom > sRect.bottom - 12) sidebar.scrollTop += (lRect.bottom - sRect.bottom + 12);
      }
    }

    function updateAll() {
      ticking = false;
      const doc = document.documentElement;
      const scrollTop = window.scrollY || doc.scrollTop || 0;
      const max = doc.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.min(100, Math.max(0, (scrollTop / max) * 100)) : 0;
      progressBar.style.width = pct + '%';
      toTop.hidden = scrollTop < 600;
      updateSpy();
    }

    function requestUpdate() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(updateAll);
    }

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);
    toTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });

    // Пересчитываем после полной загрузки (шрифты, изображения)
    window.addEventListener('load', requestUpdate);
    updateAll();
  }

  /* ---------- Поиск ---------- */

  const searchState = {
    index: [],
    results: [],
    selected: -1,
    modal: null,
    input: null,
    resultsEl: null,
    hintEl: null,
    lastFocused: null,
    hideTimer: null,
    isOpen: false
  };

  function buildSearchIndex() {
    searchState.index = [];
    SECTIONS.forEach((s) => {
      s.groups.forEach((g) => {
        g.cards.forEach((c) => {
          const formulaText = c.f ? stripHtml(c.f) : '';
          const listText = (c.list || []).map(stripHtml).join(' ');
          searchState.index.push({
            order: searchState.index.length,
            cardId: 'card-' + c.id,
            title: c.title,
            section: s.title,
            group: g.title,
            theme: s.theme,
            snippet: formulaText || listText,
            haystack: norm([
              c.title, c.title, formulaText, listText,
              stripHtml(c.note || ''), (c.tags || []).join(' '),
              g.title, s.title
            ].join(' '))
          });
        });
      });
    });
  }

  function findMatches(raw) {
    const q = norm(raw);
    if (!q) return [];
    const tokens = q.split(' ').filter(Boolean);
    const found = [];

    searchState.index.forEach((item) => {
      let ok = true;
      let score = 0;
      const titleNorm = norm(item.title);

      for (const tok of tokens) {
        if (!item.haystack.includes(tok)) { ok = false; break; }
        if (titleNorm.split(' ').some((w) => w.startsWith(tok))) score += 6;
        if (titleNorm.includes(tok)) score += 3;
        if (norm(item.group).includes(tok)) score += 1;
      }

      if (!ok) return;
      if (titleNorm === q) score += 10;
      found.push({ item, score });
    });

    found.sort((a, b) => b.score - a.score || a.item.order - b.item.order);
    return found.slice(0, 24).map((f) => f.item);
  }

  function highlight(text, tokens) {
    let html = escapeHtml(text);
    tokens.forEach((tok) => {
      if (!tok) return;
      const re = new RegExp(tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
      html = html.replace(re, (m) => '<mark>' + m + '</mark>');
    });
    return html;
  }

  function makeSnippet(text, tokens) {
    if (!text) return '';
    const maxLen = 96;
    if (text.length <= maxLen) return text;
    const lower = text.toLowerCase();
    let pos = -1;
    for (const tok of tokens) {
      const p = lower.indexOf(tok);
      if (p !== -1 && (pos === -1 || p < pos)) pos = p;
    }
    let start = pos > 34 ? pos - 34 : 0;
    let snip = text.slice(start, start + maxLen);
    if (start > 0) snip = '…' + snip;
    if (start + maxLen < text.length) snip = snip + '…';
    return snip;
  }

  const SEARCH_SUGGESTIONS = ['дискриминант', 'Виета', 'Пифагор', 'площадь', 'вероятность', 'сектор', 'проценты'];

  function renderSearchResults() {
    const { input, resultsEl, hintEl } = searchState;
    const raw = input.value;
    const q = norm(raw);
    const tokens = q.split(' ').filter(Boolean);
    searchState.selected = -1;

    if (!q) {
      searchState.results = [];
      resultsEl.innerHTML = '';
      hintEl.hidden = false;
      hintEl.innerHTML = '<span class="search-modal__hint-text">Начните вводить запрос или выберите популярную тему:</span>' +
        '<span class="search-chips">' + SEARCH_SUGGESTIONS.map((s) => '<button class="search-chip" type="button" data-suggest="' + s + '">' + s + '</button>').join('') + '</span>';
      return;
    }

    const items = findMatches(raw);
    searchState.results = items;
    hintEl.hidden = false;

    if (!items.length) {
      resultsEl.innerHTML = '';
      hintEl.innerHTML = '<span class="search-modal__hint-text">По запросу «' + escapeHtml(raw.trim()) + '» ничего не найдено. Попробуйте другое слово или проверьте раскладку клавиатуры.</span>';
      return;
    }

    hintEl.innerHTML = '<span class="search-modal__hint-text">Найдено: ' + items.length + ' ' + plural(items.length, ['материал', 'материала', 'материалов']) + '</span>' +
      '<span class="search-modal__keys"><kbd>↑</kbd><kbd>↓</kbd> выбрать <kbd>Enter</kbd> открыть <kbd>Esc</kbd> закрыть</span>';

    resultsEl.innerHTML = items.map((item, i) => {
      const snip = makeSnippet(item.snippet, tokens);
      return '<li role="presentation">' +
        '<a class="search-result theme-' + item.theme + '" role="option" aria-selected="false" href="#' + item.cardId + '" data-card="' + item.cardId + '" data-index="' + i + '">' +
          '<span class="search-result__crumb">' + highlight(item.section + ' · ' + item.group, tokens) + '</span>' +
          '<span class="search-result__title">' + highlight(item.title, tokens) + '</span>' +
          (snip ? '<span class="search-result__snippet">' + highlight(snip, tokens) + '</span>' : '') +
        '</a>' +
      '</li>';
    }).join('');

    searchState.selected = 0;
    applySearchSelection();
  }

  function applySearchSelection(scroll) {
    const links = $$('.search-result', searchState.resultsEl);
    links.forEach((link, i) => {
      const active = i === searchState.selected;
      link.classList.toggle('is-selected', active);
      link.setAttribute('aria-selected', String(active));
      if (active && scroll !== false) {
        const r = link.getBoundingClientRect();
        const p = searchState.resultsEl.getBoundingClientRect();
        if (r.top < p.top) searchState.resultsEl.scrollTop -= (p.top - r.top + 8);
        else if (r.bottom > p.bottom) searchState.resultsEl.scrollTop += (r.bottom - p.bottom + 8);
      }
    });
  }

  function moveSearchSelection(delta) {
    const n = searchState.results.length;
    if (!n) return;
    searchState.selected = (searchState.selected + delta + n) % n;
    applySearchSelection(true);
  }

  function openSearch() {
    const st = searchState;
    if (!st.modal) return;
    if (st.hideTimer) { clearTimeout(st.hideTimer); st.hideTimer = null; }
    st.lastFocused = document.activeElement;
    st.modal.hidden = false;
    st.isOpen = true;
    document.body.classList.add('search-open');
    st.input.value = '';
    renderSearchResults();
    window.requestAnimationFrame(() => {
      st.modal.classList.add('is-open');
      st.input.focus();
    });
  }

  function closeSearch(restoreFocus) {
    const st = searchState;
    if (!st.modal || !st.isOpen) return;
    st.isOpen = false;
    st.modal.classList.remove('is-open');
    document.body.classList.remove('search-open');
    const finish = () => {
      if (!st.isOpen) st.modal.hidden = true;
      st.hideTimer = null;
    };
    if (reduceMotion) finish();
    else st.hideTimer = setTimeout(finish, 190);
    if (restoreFocus !== false && st.lastFocused && st.lastFocused.focus) {
      st.lastFocused.focus();
    }
  }

  function initSearch() {
    searchState.modal = $('#searchModal');
    searchState.input = $('#searchInput');
    searchState.resultsEl = $('#searchResults');
    searchState.hintEl = $('#searchHint');
    if (!searchState.modal) return;
    buildSearchIndex();

    const { modal, input, resultsEl, hintEl } = searchState;

    $('#searchTrigger').addEventListener('click', openSearch);

    $$('[data-close-search]', modal).forEach((el) => {
      el.addEventListener('click', () => closeSearch(true));
    });

    input.addEventListener('input', renderSearchResults);

    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        moveSearchSelection(1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        moveSearchSelection(-1);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const link = $$('.search-result', resultsEl)[searchState.selected];
        if (link) openCard(link.dataset.card);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        closeSearch(true);
      }
    });

    resultsEl.addEventListener('click', (e) => {
      const link = e.target.closest('.search-result');
      if (!link) return;
      e.preventDefault();
      openCard(link.dataset.card);
    });

    hintEl.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-suggest]');
      if (!chip) return;
      input.value = chip.dataset.suggest;
      renderSearchResults();
      input.focus();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && searchState.isOpen) {
        closeSearch(true);
        return;
      }
      if (e.key === '/' && !searchState.isOpen) {
        const tag = (e.target && e.target.tagName) || '';
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && !(e.target && e.target.isContentEditable)) {
          e.preventDefault();
          openSearch();
        }
      }
    });
  }

  function openCard(cardId) {
    closeSearch(false);
    const el = document.getElementById(cardId);
    if (!el) return;
    el.classList.add('is-in');
    try { history.replaceState(null, '', '#' + cardId); } catch (e) {}
    el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    el.classList.remove('is-flash');
    void el.offsetWidth;
    el.classList.add('is-flash');
    window.setTimeout(() => el.classList.remove('is-flash'), 2300);
  }

  /* ---------- Тренажёр «Проверь себя» ---------- */

  function initQuiz() {
    const root = $('#quiz');
    if (!root || typeof QUIZ === 'undefined' || !QUIZ.length) return;

    const LETTERS = ['А', 'Б', 'В', 'Г', 'Д', 'Е'];
    const ROUND_SIZE = Math.min(QUIZ_ROUND_SIZE, QUIZ.length);
    const SEEN_KEY = 'oge-quiz-seen-v1';
    let deck = [];
    let index = 0;
    let score = 0;
    let answered = false;
    let mistakes = [];

    function loadSeen() {
      try {
        const parsed = JSON.parse(localStorage.getItem(SEEN_KEY) || '{}');
        return parsed && typeof parsed === 'object' ? parsed : {};
      } catch (e) {
        return {};
      }
    }

    function saveSeen(seen) {
      try {
        localStorage.setItem(SEEN_KEY, JSON.stringify(seen));
      } catch (e) {}
    }

    function pickQuestions() {
      const seen = loadSeen();
      // Сначала берём вопросы, которые показывались реже всего; внутри группы порядок случайный.
      const pool = shuffle(QUIZ.map((item) => ({ item: item, key: item.q }))).map((entry, i) => {
        entry.rnd = i;
        return entry;
      });
      pool.sort((a, b) => {
        const sa = Number(seen[a.key]) || 0;
        const sb = Number(seen[b.key]) || 0;
        return sa - sb || a.rnd - b.rnd;
      });
      const chosen = pool.slice(0, ROUND_SIZE);
      const fresh = {};
      QUIZ.forEach((item) => {
        if (seen[item.q]) fresh[item.q] = Number(seen[item.q]) || 0;
      });
      chosen.forEach((entry) => {
        fresh[entry.key] = (Number(fresh[entry.key]) || 0) + 1;
      });
      saveSeen(fresh);
      return shuffle(chosen.map((entry) => entry.item));
    }

    function buildDeck() {
      deck = pickQuestions().map((item) => {
        const options = shuffle(item.options.map((text, i) => ({ text: text, ok: i === item.correct })));
        return { q: item.q, explain: item.explain, ref: item.ref, options: options };
      });
    }

    function shell(inner) {
      root.innerHTML =
        '<div class="quiz__head">' +
          '<h2 id="quizTitle">Проверь себя</h2>' +
          '<p class="quiz__lead">Каждый раз — ' + Math.min(ROUND_SIZE, QUIZ.length) + ' вопросов из ' + QUIZ.length + ', порядок и варианты ответов меняются. После ответа сразу видно, верно ли, и есть пояснение.</p>' +
        '</div>' +
        '<div class="quiz__card">' + inner + '</div>';
    }

    function scrollQuizIntoView() {
      const rect = root.getBoundingClientRect();
      const headerH = ($('#topbar') ? $('#topbar').offsetHeight : 64) + 16;
      if (rect.top < headerH || rect.top > window.innerHeight * 0.55) {
        root.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      }
    }

    function renderQuestion() {
      answered = false;
      const item = deck[index];
      const pct = Math.round((index / deck.length) * 100);

      shell(
        '<div class="quiz__top">' +
          '<span class="quiz__counter">Вопрос <b>' + (index + 1) + '</b> из ' + deck.length + '</span>' +
          '<span class="quiz__score">Верно: <b>' + score + '</b></span>' +
        '</div>' +
        '<div class="quiz__progress" role="progressbar" aria-valuemin="0" aria-valuemax="' + deck.length + '" aria-valuenow="' + index + '" aria-label="Пройдено вопросов"><span style="width:' + pct + '%"></span></div>' +
        '<h3 class="quiz__question">' + item.q + '</h3>' +
        '<div class="quiz__options" id="quizOptions">' +
          item.options.map((o, i) =>
            '<button class="quiz-option" type="button" data-i="' + i + '">' +
              '<span class="quiz-option__letter">' + LETTERS[i] + '</span>' +
              '<span class="quiz-option__text">' + o.text + '</span>' +
              '<span class="quiz-option__mark" aria-hidden="true"></span>' +
            '</button>'
          ).join('') +
        '</div>' +
        '<div class="quiz__feedback" id="quizFeedback" hidden></div>'
      );

      root.querySelector('#quizOptions').addEventListener('click', onAnswer);
    }

    function onAnswer(e) {
      const btn = e.target.closest('.quiz-option');
      if (!btn || answered) return;
      answered = true;

      const item = deck[index];
      const chosen = Number(btn.dataset.i);
      const correctIndex = item.options.findIndex((o) => o.ok);
      const isRight = item.options[chosen].ok;
      if (isRight) score++;

      const buttons = $$('.quiz-option', root);
      buttons.forEach((b, i) => {
        b.disabled = true;
        if (i === correctIndex) b.classList.add('is-correct');
        if (i === chosen && !isRight) b.classList.add('is-wrong');
        if (i === chosen) b.classList.add('is-chosen');
      });

      const info = findCard(item.ref);
      const refTitle = info ? info.card.title : '';
      if (!isRight) mistakes.push({ ref: item.ref, title: refTitle || 'Повторите тему' });

      const fb = root.querySelector('#quizFeedback');
      const isLast = index === deck.length - 1;
      fb.hidden = false;
      fb.className = 'quiz__feedback ' + (isRight ? 'is-right' : 'is-wrong');
      fb.innerHTML =
        '<div class="quiz__feedback-title">' + (isRight ? 'Верно!' : 'Не совсем') + '</div>' +
        '<p>' + item.explain + '</p>' +
        (!isRight && refTitle ? '<button class="quiz__ref" type="button" data-open-card="card-' + item.ref + '">Открыть тему «' + refTitle + '» в справочнике</button>' : '') +
        '<div class="quiz__feedback-actions">' +
          '<button class="btn btn--primary btn--sm" type="button" id="quizNext">' + (isLast ? 'Показать результат' : 'Следующий вопрос') + '</button>' +
        '</div>';

      const scoreEl = root.querySelector('.quiz__score b');
      if (scoreEl) scoreEl.textContent = score;

      fb.querySelector('#quizNext').addEventListener('click', () => {
        if (isLast) {
          renderResult();
          scrollQuizIntoView();
        } else {
          index++;
          renderQuestion();
          scrollQuizIntoView();
        }
      });

      const refBtn = fb.querySelector('[data-open-card]');
      if (refBtn) refBtn.addEventListener('click', () => openCard(refBtn.dataset.openCard));

      fb.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
    }

    function renderResult() {
      const total = deck.length;
      const pct = Math.round((score / total) * 100);
      let title;
      let text;

      if (pct >= 90) {
        title = 'Отлично!';
        text = 'Почти всё верно. Можно переходить к вариантам ОГЭ.';
      } else if (pct >= 70) {
        title = 'Хорошо!';
        text = 'Основное вы помните. Посмотрите темы, где ошиблись, и попробуйте ещё раз.';
      } else if (pct >= 50) {
        title = 'Есть пробелы';
        text = 'Половина ответов верная. Повторите темы с ошибками и пройдите тренажёр ещё раз.';
      } else {
        title = 'Стоит повторить';
        text = 'Пройдитесь по справочнику и возвращайтесь к тренажёру.';
      }

      const mistakesHtml = mistakes.length
        ? '<div class="quiz-result__mistakes">' +
            '<h4>Что повторить</h4>' +
            '<ul>' + mistakes.map((m) => '<li><a href="#card-' + m.ref + '" data-open-card="card-' + m.ref + '">' + m.title + '</a></li>').join('') + '</ul>' +
          '</div>'
        : '<p class="quiz-result__perfect">Ни одной ошибки.</p>';

      shell(
        '<div class="quiz-result">' +
          '<div class="quiz-result__ring" id="quizResultRing">' +
            '<div class="quiz-result__ring-inner"><b id="quizResultPct">' + pct + '%</b><span>' + score + ' из ' + total + '</span></div>' +
          '</div>' +
          '<h3 class="quiz-result__title">' + title + '</h3>' +
          '<p class="quiz-result__text">' + text + '</p>' +
          mistakesHtml +
          '<div class="quiz__feedback-actions">' +
            '<button class="btn btn--primary" type="button" id="quizRestart">Пройти ещё раз</button>' +
            '<a class="btn btn--ghost" href="#algebra">К справочнику</a>' +
          '</div>' +
        '</div>'
      );

      const ringEl = root.querySelector('#quizResultRing');
      const pctEl = root.querySelector('#quizResultPct');
      if (ringEl) {
        ringEl.style.setProperty('--p', '0');
        void ringEl.offsetWidth;
        if (reduceMotion) {
          ringEl.style.setProperty('--p', String(pct));
          if (pctEl) pctEl.textContent = pct + '%';
        } else {
          window.requestAnimationFrame(() => ringEl.style.setProperty('--p', String(pct)));
          animateNumber(pctEl, pct, 850, (n) => n + '%');
        }
      }

      root.querySelector('#quizRestart').addEventListener('click', () => startQuiz(false));
      $$('[data-open-card]', root).forEach((a) => {
        a.addEventListener('click', (e) => {
          e.preventDefault();
          openCard(a.dataset.openCard);
        });
      });
    }

    function startQuiz(initial) {
      buildDeck();
      index = 0;
      score = 0;
      mistakes = [];
      renderQuestion();
      if (!initial) scrollQuizIntoView();
    }

    startQuiz(true);
  }

  /* ---------- Фоновая сеть «созвездий» ---------- */

  function initBackdrop() {
    const canvas = document.getElementById('bgNet');
    if (!canvas) return;
    const ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let nodes = [];
    let raf = 0;
    let running = false;
    let palette = null;

    function readPalette() {
      const light = document.documentElement.getAttribute('data-theme') === 'light';
      palette = light
        ? { line: [16, 138, 106], node: [16, 138, 106], bright: [12, 143, 114], aLine: 0.2, aNode: 0.5 }
        : { line: [86, 232, 187], node: [110, 240, 195], bright: [130, 255, 210], aLine: 0.2, aNode: 0.62 };
    }

    function seed() {
      const count = Math.max(22, Math.min(74, Math.round((w * h) / 26000)));
      nodes = [];
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 0.05 + Math.random() * 0.12;
        nodes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          r: 0.9 + Math.random() * 1.2,
          bright: Math.random() < 0.18
        });
      }
    }

    function draw() {
      if (!palette) readPalette();
      const p = palette;
      const maxD = Math.min(200, Math.max(120, Math.min(w, h) * 0.21));
      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > maxD * maxD) continue;
          const d = Math.sqrt(d2);
          const alpha = p.aLine * (1 - d / maxD);
          ctx.strokeStyle = 'rgba(' + p.line[0] + ',' + p.line[1] + ',' + p.line[2] + ',' + alpha.toFixed(3) + ')';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }

      for (const n of nodes) {
        if (n.bright) {
          const c = p.bright;
          ctx.shadowColor = 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',0.9)';
          ctx.shadowBlur = 10;
          ctx.fillStyle = 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + p.aNode + ')';
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.r + 0.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        } else {
          const c = p.node;
          ctx.fillStyle = 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (p.aNode * 0.72).toFixed(2) + ')';
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    function step() {
      for (const n of nodes) {
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < -20) n.x = w + 20;
        else if (n.x > w + 20) n.x = -20;
        if (n.y < -20) n.y = h + 20;
        else if (n.y > h + 20) n.y = -20;
      }
      draw();
      raf = window.requestAnimationFrame(step);
    }

    function start() {
      if (reduceMotion) { draw(); return; }
      if (running) return;
      running = true;
      raf = window.requestAnimationFrame(step);
    }

    function stop() {
      running = false;
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
      if (reduceMotion) draw();
    }

    readPalette();
    resize();
    start();

    let resizeTimer = 0;
    window.addEventListener('resize', () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 150);
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop();
      else start();
    });
    document.addEventListener('oge-theme', () => {
      readPalette();
      if (!running) draw();
    });
  }

  /* ---------- Старт ---------- */

  function init() {
    initBackdrop();
    renderContent();
    renderSidebar();
    renderHeroStats();
    initTheme();
    initSidebar();
    initSearch();
    initQuiz();
    initReveal();
    initScroll();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
