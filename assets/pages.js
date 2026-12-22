'use strict';
// Shared behaviour for the inner pages: header, search, chat assistant, reveals, filters, tabs and forms,
// plus the page tools (events calendar, donation picker, Zakat calculator, Musalla picker, volunteer sign-up).
const SITE = {
  donateUrl: 'https://donorchoice.ca/embedded/madinaseminary',
  officeEmail: 'info@madinainstitute.ca',
  prayerUrl: 'https://masjidbox.com/prayer-times/madina-institute-and-masjid',
  // Musalla campaign. Add sponsored mats to `taken` as "saff-mat", e.g. "1-4".
  musalla: { saffs: 8, perSaff: 16, monthly: 250, taken: [] }
};
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const money = n => '$' + Math.round(n).toLocaleString('en-CA');
function toast(text) {
  const t = $('#pg-toast'); if (!t) return;
  (document.querySelector('dialog[open]') || document.body).append(t);
  t.textContent = text; t.hidden = false;
  clearTimeout(toast.timer); toast.timer = setTimeout(() => { t.hidden = true; }, 5200);
}
function openExternal(url) { window.open(url, '_blank', 'noopener'); }

document.addEventListener('DOMContentLoaded', () => {
  // Header: mobile menu, scroll state and progress.
  (() => {
    const button = $('#menu-toggle'); const nav = $('#main-navigation');
    const header = $('.site-header'); const bar = header && $('.scroll-progress', header);
    function setOpen(open) {
      nav.classList.toggle('is-open', open);
      button.setAttribute('aria-expanded', String(open));
      button.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
      $('use', button).setAttribute('href', open ? '#i-close' : '#i-menu');
    }
    button.addEventListener('click', () => setOpen(button.getAttribute('aria-expanded') !== 'true'));
    document.addEventListener('click', e => { if (!nav.contains(e.target) && !button.contains(e.target)) setOpen(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });
    let ticking = false;
    function update() {
      ticking = false; const y = scrollY;
      header.classList.toggle('is-scrolled', y > 12);
      const max = document.documentElement.scrollHeight - innerHeight;
      if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
    }
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
    const yr = $('#fx-year'); if (yr) yr.textContent = new Date().getFullYear();
  })();

  // Site search across pages.
  (() => {
    const dialog = $('#search-dialog'); const input = $('#site-search');
    const list = $('#search-results'); const status = $('#search-status');
    const entries = [
      ['Home', '/', 'welcome prayer times events services'],
      ['About Madina Institute', '/about', 'vision history founder shaykh ninowy methodology compassion women leadership'],
      ['Programs', '/programs', 'quran sunday school moheb seerah building bridges kahf classes'],
      ['Sunday School', '/programs#sunday-school', 'children kids ages 4-17 weekend'],
      ['Moheb Quran Program', '/programs#moheb-quran', 'hifz tajweed memorization'],
      ['Foundational Islamic Studies', '/programs#foundational', 'seminary weekend apply curriculum fees'],
      ['Curriculum', '/programs#curriculum', 'subjects arabic leadership chaplaincy contemporary'],
      ['Madina Mercy Food Bank', '/programs#food-bank', 'food box friday help'],
      ['Events & calendar', '/events', 'calendar schedule upcoming'],
      ['Khutbahs & lectures', '/events#lectures', 'jumuah live youtube video'],
      ['Donate', '/donate', 'give charity tax receipt'],
      ['Qard Hasan', '/donate#qard-hasan', 'loan property campaign'],
      ['Zakat calculator', '/donate#zakat', 'zakat nisab calculate'],
      ['Sponsor a Musalla', '/musalla', 'prayer mat sadaqah jariyah dedicate'],
      ['Volunteer', '/volunteer', 'help serve sign up'],
      ['Job board', '/volunteer#jobs', 'careers work hiring'],
      ['Contact & directions', '/contact', 'address phone email map oakville'],
      ['Ask the Imam', '/contact#ask', 'question guidance'],
      ['Prayer times', SITE.prayerUrl, 'salah fajr dhuhr asr maghrib isha jummah']
    ];
    function render() {
      const term = input.value.trim().toLowerCase();
      const hits = entries.filter(([t, , k]) => (t + ' ' + k).toLowerCase().includes(term));
      list.replaceChildren(...hits.map(([t, href]) => {
        const li = document.createElement('li'); const a = document.createElement('a');
        a.href = href; a.textContent = t; a.addEventListener('click', () => dialog.close()); li.append(a); return li;
      }));
      status.textContent = hits.length ? hits.length + (hits.length === 1 ? ' result' : ' results') : 'Nothing matched. Try another word.';
    }
    $('#search-open').addEventListener('click', () => { input.value = ''; render(); dialog.showModal(); input.focus(); });
    $('#search-close').addEventListener('click', () => dialog.close());
    $('#search-form').addEventListener('submit', e => { e.preventDefault(); const a = $('a', list); if (a) location.href = a.href; });
    input.addEventListener('input', render);
  })();

  // Chat assistant (same widget as the homepage, answers link to the new pages).
  (() => {
    const fab = $('#ask-open'); const panel = $('#ask-panel'); const log = $('#ask-log');
    const form = $('#ask-form'); const input = $('#ask-input'); const bubble = $('#ask-bubble');
    if (!fab) return;
    const replies = [
      [/musalla|mat|sponsor/i, '<p>You can choose your own Musalla in the prayer hall and sponsor it for $250 a month.</p><a href="/musalla">Sponsor a Musalla →</a>'],
      [/zakat/i, '<p>Our Zakat calculator works out what you owe and lets you pay it securely.</p><a href="/donate#zakat">Zakat calculator →</a>'],
      [/donat|qard|give|charit/i, '<p>Donations are tax deductible. You can also offer a Qard Hasan (minimum $50k) toward owning our Oakville home.</p><a href="/donate">Ways to give →</a>'],
      [/volunt|help out|job|career/i, '<p>We welcome volunteers of all ages for events, the food bank, programs and admin.</p><a href="/volunteer">Volunteer with us →</a>'],
      [/food/i, '<p>The Madina Mercy Food Bank gives food boxes every Friday from 4:00 PM at 520 Speers Rd.</p><a href="/programs#food-bank">Food Bank →</a>'],
      [/contact|call|email|visit|address|oakville|where/i, '<p>We are at 520 Speers Rd, Oakville, ON L6K 2G3. Call +1 647-535-0896 or email info@madinainstitute.ca.</p><a href="/contact">Contact &amp; directions →</a>'],
      [/prayer|salah|fajr|dhuhr|asr|maghrib|isha|jumm?ah/i, '<p>Daily prayer and Jummah times are published on our prayer times page.</p><a href="' + SITE.prayerUrl + '" target="_blank" rel="noopener">Prayer times →</a>'],
      [/imam|question|fatwa|advice/i, '<p>You can send a private question to our Imam.</p><a href="/contact#ask">Ask the Imam →</a>'],
      [/program|school|quran|class|learn|study|seerah/i, '<p>We run Sunday School, the Moheb Quran Program, Quran Academy, Foundational Islamic Studies, Seerah classes and more.</p><a href="/programs">Our programs →</a>'],
      [/event|lecture|khutbah|calendar|live/i, '<p>See this month’s calendar and watch Jumu’ah and lectures on our YouTube channel.</p><a href="/events">Events &amp; lectures →</a>'],
      [/about|founder|ninowy|history/i, '<p>Madina Institute was founded by Shaykh Muhammad bin Yahya al-Ninowy.</p><a href="/about">About us →</a>']
    ];
    const fallback = '<p>I can help with programs, events, prayer times, donations, the Musalla campaign, volunteering and how to reach us.</p>';
    function add(cls, html) { const n = document.createElement('div'); n.className = 'ask-msg ' + cls; n.innerHTML = html; log.append(n); log.scrollTop = log.scrollHeight; }
    function ask(text) {
      add('ask-msg-user', text.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])));
      const typing = document.createElement('div'); typing.className = 'ask-msg ask-msg-bot ask-typing';
      typing.innerHTML = '<span></span><span></span><span></span>'; log.append(typing);
      setTimeout(() => { typing.remove(); const hit = replies.find(([re]) => re.test(text)); add('ask-msg-bot', hit ? hit[1] : fallback); }, 650);
    }
    function setOpen(open) { panel.hidden = !open; fab.setAttribute('aria-expanded', String(open)); if (open) { if (bubble) bubble.hidden = true; input.focus(); } }
    fab.addEventListener('click', () => setOpen(panel.hidden));
    $('#ask-close').addEventListener('click', () => { setOpen(false); fab.focus(); });
    $('#ask-chips').addEventListener('click', e => { const b = e.target.closest('button'); if (b) ask(b.textContent.trim()); });
    form.addEventListener('submit', e => { e.preventDefault(); const t = input.value.trim(); if (!t) return; input.value = ''; ask(t); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { setOpen(false); fab.focus(); } });
    let dismissed = false; try { dismissed = sessionStorage.getItem('askBubbleDismissed') === '1'; } catch (_) {}
    if (bubble && !dismissed) setTimeout(() => { if (panel.hidden) { bubble.hidden = false; setTimeout(() => { bubble.hidden = true; }, 12000); } }, 3000);
    const close = $('#ask-bubble-close');
    if (close) close.addEventListener('click', () => { bubble.hidden = true; try { sessionStorage.setItem('askBubbleDismissed', '1'); } catch (_) {} });
  })();

  // Reveal on scroll and animated progress bars.
  (() => {
    const els = $$('.rv, .bar i[data-v]');
    if (location.search.includes('static')) { els.forEach(el => { if (el.dataset.v) { el.style.transition = 'none'; el.style.setProperty('--v', el.dataset.v); } }); return; }
    document.documentElement.classList.add('js-rv');
    const show = el => { if (el.dataset.v) el.style.setProperty('--v', el.dataset.v); else el.classList.add('in'); };
    if (!('IntersectionObserver' in window)) { els.forEach(show); return; }
    const io = new IntersectionObserver(items => items.forEach(it => { if (it.isIntersecting) { show(it.target); io.unobserve(it.target); } }), { rootMargin: '0px 0px -8% 0px' });
    els.forEach(el => io.observe(el));
  })();

  // Filter chips: <div class="chips" data-filter="target-id"><button data-cat="x">, items carry data-cats="x y".
  $$('.chips[data-filter]').forEach(group => {
    const target = document.getElementById(group.dataset.filter);
    group.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      $$('button', group).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      const cat = b.dataset.cat;
      $$('[data-cats]', target).forEach(item => item.classList.toggle('is-hidden', cat !== 'all' && !item.dataset.cats.split(' ').includes(cat)));
    });
  });

  // Tabs.
  $$('.tabs').forEach(list => {
    const tabs = $$('[role=tab]', list);
    function select(tab) {
      tabs.forEach(t => { const on = t === tab; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; document.getElementById(t.getAttribute('aria-controls')).hidden = !on; });
    }
    list.addEventListener('click', e => { const t = e.target.closest('[role=tab]'); if (t) select(t); });
    list.addEventListener('keydown', e => {
      const i = tabs.indexOf(document.activeElement); if (i < 0) return;
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (step) { e.preventDefault(); const n = tabs[(i + step + tabs.length) % tabs.length]; select(n); n.focus(); }
    });
  });

  // Week at a glance: highlight today's column.
  $$('[data-week]').forEach(w => {
    const d = w.children[new Date().getDay()]; if (!d) return;
    d.classList.add('today'); $('h3', d).insertAdjacentHTML('beforeend', ' · Today');
  });

  // Forms that send through the visitor's email app to the office (no data is stored on the site).
  $$('form[data-mail]').forEach(form => {
    form.addEventListener('submit', e => {
      e.preventDefault();
      let ok = true;
      $$('[required]', form).forEach(f => {
        const bad = f.type === 'email' ? !/^\S+@\S+\.\S+$/.test(f.value) : !f.value.trim();
        f.setAttribute('aria-invalid', String(bad)); if (bad && ok) { f.focus(); ok = false; }
      });
      if (!ok) { toast('Please fill in the highlighted fields.'); return; }
      const lines = $$('[name]', form).filter(f => f.type !== 'checkbox' || f.checked)
        .map(f => f.name + ': ' + (f.type === 'checkbox' ? 'Yes' : f.value.trim())).filter(l => !/: $/.test(l));
      const subjectField = $('[data-subject-field]', form);
      const subject = form.dataset.subject + (subjectField && subjectField.value ? ' – ' + subjectField.value : '');
      location.href = 'mailto:' + (form.dataset.mail || SITE.officeEmail) + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines.join('\n') + '\n\nSent from madina-institute website');
      const done = $('.form-ok', form.parentElement);
      if (done) { done.hidden = false; done.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
      form.dispatchEvent(new Event('sent'));
    });
    $$('[required]', form).forEach(f => f.addEventListener('input', () => f.removeAttribute('aria-invalid')));
  });

  // Simple modals: [data-open="dialog-id"] opens, [data-close] closes.
  document.addEventListener('click', e => {
    const opener = e.target.closest('[data-open]');
    if (opener) {
      const d = document.getElementById(opener.dataset.open);
      const preset = opener.dataset.preset; const sel = d && $('[data-preset-target]', d);
      if (sel && preset) sel.value = preset;
      const ok = d && $('.form-ok', d); if (ok) ok.hidden = true;
      d.showModal();
    }
    const closer = e.target.closest('[data-close]'); if (closer) closer.closest('dialog').close();
  });
  $$('dialog.pg-modal').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));

  // Buttons that open the secure donation form.
  $$('[data-donate]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); openExternal(SITE.donateUrl); toast(b.dataset.donate || 'The secure donation form opened in a new tab.'); }));

  const page = document.body.dataset.page;
  if (page === 'events') initEvents();
  if (page === 'donate') initDonate();
  if (page === 'musalla') initMusalla();
});

// Events calendar built from the institute's recurring programs.
function initEvents() {
  const rules = [
    { days: [0], time: '10:30 AM', name: 'Madina Islamic Sunday School', note: 'Ages 4–17 · until 1:30 PM', from: '2026-09-13', to: '2026-12-20' },
    { days: [1, 2, 3, 4], time: '5:30 PM', name: 'Moheb Quran Program', note: 'Ages 6+ · until 7:30 PM' },
    { days: [2], time: '8:00 PM', name: 'Life of the Prophet ﷺ (sisters)', note: 'With Dr Bano Murtuja' },
    { nth: [4, 2], time: '7:30 PM', name: 'Building Bridges', note: 'Muslim-Christian dialogue · free' },
    { days: [5], time: '11:30 AM', name: 'Recitation of Surah al-Kahf', note: 'Before Jummah prayer' },
    { days: [5], time: '4:00 PM', name: 'Madina Mercy Food Bank', note: 'Food boxes for families in need' },
    { days: [5], time: '6:30 PM', name: 'Seerah · Friday Family Night', note: 'Shaykh Mohammad Safar · potluck after' }
  ];
  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  function eventsOn(d) {
    const k = iso(d);
    return rules.filter(r => {
      if (r.from && (k < r.from || k > r.to)) return false;
      if (r.nth) return d.getDay() === r.nth[0] && Math.ceil(d.getDate() / 7) === r.nth[1];
      return r.days.includes(d.getDay());
    });
  }
  const grid = $('#cal'); const title = $('#cal-title'); const list = $('#cal-list'); const label = $('#cal-day');
  if (!grid) return;
  const today = new Date(); let view = new Date(today.getFullYear(), today.getMonth(), 1); let picked = today;
  const fmtMonth = new Intl.DateTimeFormat('en-CA', { month: 'long', year: 'numeric' });
  const fmtDay = new Intl.DateTimeFormat('en-CA', { weekday: 'long', month: 'long', day: 'numeric' });
  function showDay(d) {
    picked = d; label.textContent = fmtDay.format(d);
    const ev = eventsOn(d);
    list.replaceChildren(...(ev.length ? ev.map(r => {
      const el = document.createElement('div'); el.className = 'ag';
      el.innerHTML = '<time>' + r.time + '</time><div><b></b><small></small></div>';
      $('b', el).textContent = r.name; $('small', el).textContent = r.note; return el;
    }) : [Object.assign(document.createElement('p'), { className: 'form-note', textContent: 'No regular programs on this day. Check back or follow our WhatsApp channel for special events.' })]));
    $$('button', grid).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.d === iso(d))));
  }
  function render() {
    title.textContent = fmtMonth.format(view);
    const start = new Date(view); start.setDate(1 - view.getDay());
    const cells = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => Object.assign(document.createElement('span'), { className: 'dow', textContent: d }));
    for (let i = 0; i < 42; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i);
      const b = document.createElement('button'); b.type = 'button'; b.textContent = d.getDate(); b.dataset.d = iso(d);
      const n = eventsOn(d).length;
      b.setAttribute('aria-label', fmtDay.format(d) + (n ? ', ' + n + (n === 1 ? ' program' : ' programs') : ''));
      if (d.getMonth() !== view.getMonth()) b.classList.add('other');
      if (n) b.classList.add('has');
      if (iso(d) === iso(today)) b.classList.add('today');
      b.addEventListener('click', () => showDay(d));
      cells.push(b);
    }
    grid.replaceChildren(...cells);
    showDay(picked.getMonth() === view.getMonth() ? picked : new Date(view));
  }
  $('#cal-prev').addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); render(); });
  $('#cal-next').addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); render(); });
  render();

  const v = $('#live-video');
  if (v) $('.play', v).addEventListener('click', () => {
    v.insertAdjacentHTML('beforeend', '<iframe src="https://www.youtube.com/embed/live_stream?channel=UCvXifGJnPSR4rgBCZQzR2Gw&autoplay=1" title="Madina Institute live stream" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>');
  });
}

// Donation amount picker and Zakat calculator.
function initDonate() {
  const seg = $('#give-freq'); const amts = $('#give-amounts'); const other = $('#give-other'); const go = $('#give-go');
  let freq = 'one-time'; let amount = 100;
  function sync() { go.textContent = 'Give ' + money(amount) + (freq === 'monthly' ? ' monthly' : '') + ' →'; go.disabled = !(amount > 0); }
  seg.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; freq = b.dataset.v; $$('button', seg).forEach(x => x.setAttribute('aria-pressed', String(x === b))); sync(); });
  amts.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; amount = +b.dataset.v; other.value = ''; $$('button', amts).forEach(x => x.setAttribute('aria-pressed', String(x === b))); sync(); });
  other.addEventListener('input', () => { amount = Math.max(0, +other.value || 0); $$('button', amts).forEach(x => x.setAttribute('aria-pressed', 'false')); sync(); });
  go.addEventListener('click', () => { openExternal(SITE.donateUrl); toast('Enter ' + money(amount) + (freq === 'monthly' ? ' as a monthly gift' : '') + ' on the secure form that just opened.'); });
  sync();

  const form = $('#zakat-form'); if (!form) return;
  const NISAB_SILVER_G = 612.36;
  function calc() {
    const v = n => Math.max(0, +(form.elements[n].value || 0));
    const net = v('cash') + v('gold') + v('invest') + v('business') + v('owed') - v('debts');
    const silver = v('silver');
    const nisab = silver * NISAB_SILVER_G;
    const due = net > 0 && (!silver || net >= nisab) ? net * 0.025 : 0;
    $('#zk-net').textContent = money(Math.max(0, net));
    $('#zk-due').textContent = money(due);
    const note = $('#zk-nisab');
    note.className = 'nisab';
    if (!silver) note.innerHTML = 'Enter today’s silver price to check the nisab (612.36 g of silver).';
    else if (net >= nisab) { note.classList.add('ok'); note.innerHTML = 'Nisab: <b>' + money(nisab) + ' CAD</b>. Your wealth is above nisab, so Zakat is due.'; }
    else { note.classList.add('low'); note.innerHTML = 'Nisab: <b>' + money(nisab) + ' CAD</b>. Your wealth is below nisab, so no Zakat is due.'; }
    return { net, due, nisab, silver };
  }
  form.addEventListener('input', calc); calc();
  $('#zk-pay').addEventListener('click', () => { const r = calc(); openExternal(SITE.donateUrl); toast('Enter ' + money(r.due) + ' and mark it as Zakat on the secure form.'); });
  $('#zk-mail').addEventListener('click', () => {
    const r = calc(); const f = n => money(+(form.elements[n].value || 0));
    const body = ['My Zakat summary (Madina Institute calculator)', '', 'Cash & savings: ' + f('cash'), 'Gold & silver: ' + f('gold'), 'Investments: ' + f('invest'), 'Business stock: ' + f('business'), 'Money owed to me: ' + f('owed'), 'Debts due now: ' + f('debts'), '', 'Net zakatable wealth: ' + money(Math.max(0, r.net)), 'Zakat due (2.5%): ' + money(r.due), '', 'Pay online: ' + SITE.donateUrl].join('\n');
    location.href = 'mailto:?subject=' + encodeURIComponent('My Zakat summary') + '&body=' + encodeURIComponent(body);
  });
}

// Musalla picker: choose one mat, dedicate it, then donate.
function initMusalla() {
  const cfg = SITE.musalla; const hall = $('#hall'); if (!hall) return;
  const half = cfg.perSaff / 2; let mine = null;
  try { mine = JSON.parse(localStorage.getItem('madina.musalla.mine') || 'null'); } catch (_) {}
  let html = '<div class="mihrab">QIBLA · MIHRAB</div>';
  for (let s = 1; s <= cfg.saffs; s++) {
    html += '<div class="saff"><span class="lbl">SAFF ' + s + '</span>';
    for (let m = 1; m <= cfg.perSaff; m++) {
      if (m === half + 1) html += '<span class="gap"></span>';
      const key = s + '-' + m; const taken = cfg.taken.includes(key);
      html += '<button type="button" class="mat' + (mine && mine.key === key ? ' mine' : '') + '" data-k="' + key + '" aria-pressed="false" aria-label="Saff ' + s + ', Musalla ' + m + (taken ? ', already sponsored' : ', available') + '"' + (taken ? ' disabled' : '') + '></button>';
    }
    html += '</div>';
  }
  hall.innerHTML = html;
  const scroller = hall.parentElement; scroller.scrollLeft = (scroller.scrollWidth - scroller.clientWidth) / 2;
  const free = cfg.saffs * cfg.perSaff - cfg.taken.length;
  $('#m-free').textContent = free; $('#m-total').textContent = cfg.saffs * cfg.perSaff;
  $$('.m-price').forEach(el => { el.textContent = money(cfg.monthly); });
  let sel = null; let ded = 'In memory of';
  const panel = $('#m-sel'); const empty = $('#m-empty');
  function where(s, m) {
    const row = s <= 2 ? 'Front rows, close to the Imam' : s <= 5 ? 'Middle of the hall' : 'Back of the hall';
    const side = m <= half ? (m > half - 3 ? 'left of centre' : 'left side') : (m < half + 4 ? 'right of centre' : 'right side');
    return row + ', ' + side;
  }
  function update() {
    empty.hidden = !!sel; panel.hidden = !sel;
    if (!sel) return;
    const [s, m] = sel.split('-').map(Number);
    $('#m-title').textContent = 'Saff ' + s + ' · Musalla ' + m;
    $('#m-where').textContent = where(s, m);
    const name = $('#m-name').value.trim();
    const plate = $('#m-plate');
    plate.hidden = ded === 'For myself' && !name;
    plate.innerHTML = '';
    plate.append(document.createTextNode(ded === 'For myself' ? 'Sponsored by' : ded), Object.assign(document.createElement('b'), { textContent: name || 'Name of your loved one' }));
    $('#m-ref').textContent = 'MUSALLA S' + s + '-M' + String(m).padStart(2, '0');
  }
  hall.addEventListener('click', e => {
    const b = e.target.closest('.mat'); if (!b || b.disabled) return;
    $$('.mat', hall).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    sel = b.dataset.k; update();
    if (innerWidth < 900) $('#m-card').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  $('#m-ded').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; ded = b.dataset.v;
    $$('button', $('#m-ded')).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    $('#m-name').placeholder = ded === 'For myself' ? 'Your name (optional)' : 'Their name';
    update();
  });
  $('#m-name').addEventListener('input', update);
  $('#m-clear').addEventListener('click', () => { sel = null; $$('.mat', hall).forEach(x => x.setAttribute('aria-pressed', 'false')); update(); });
  function details() {
    const [s, m] = sel.split('-');
    return ['Musalla sponsorship request', '', 'Reference: ' + $('#m-ref').textContent, 'Saff ' + s + ', Musalla ' + m + ' (' + $('#m-where').textContent + ')', 'Monthly sponsorship: ' + money(cfg.monthly) + ' CAD', 'Dedication: ' + ded + (($('#m-name').value.trim()) ? ' ' + $('#m-name').value.trim() : ''), $('#m-msg').value.trim() ? 'Dua / message: ' + $('#m-msg').value.trim() : '', $('#m-plate-show').checked ? 'Show the name plate in the masjid: Yes' : 'Show the name plate in the masjid: No'].filter(Boolean).join('\n');
  }
  $('#m-donate').addEventListener('click', () => {
    if (!sel) return;
    try { localStorage.setItem('madina.musalla.mine', JSON.stringify({ key: sel, ref: $('#m-ref').textContent, at: Date.now() })); } catch (_) {}
    $$('.mat', hall).forEach(x => x.classList.toggle('mine', x.dataset.k === sel));
    openExternal(SITE.donateUrl);
    $('#m-done-ref').textContent = $('#m-ref').textContent;
    $('#m-done').showModal();
  });
  $('#m-email').addEventListener('click', () => {
    if (!sel) return;
    location.href = 'mailto:' + SITE.officeEmail + '?subject=' + encodeURIComponent('Musalla sponsorship – ' + $('#m-ref').textContent) + '&body=' + encodeURIComponent(details());
  });
  update();
}

// Khutbahs & lectures: one shared audio player, library filters, resume position per recording.
document.addEventListener('DOMContentLoaded', () => {
  const bar = $('#aplayer'); if (!bar) return;
  const aud = $('#aud'); const all = $$('.lec', $('#lec-list'));
  // Rows marked data-ext open on their source site; the rest stream here.
  const rows = all.filter(r => !r.dataset.ext);
  const range = $('#ap-range'); const speeds = [1, 1.25, 1.5, 2];
  const KEY = 'madina.lectures.pos';
  let cur = null; let pos = {};
  try { pos = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) {}
  const fmt = s => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0'); return h ? h + ':' + String(m).padStart(2, '0') + ':' + x : m + ':' + x; };
  const parse = t => t.split(':').reduce((a, n) => a * 60 + Number(n), 0);
  const save = () => { if (!cur) return; pos[cur.dataset.id] = Math.floor(aud.currentTime); try { localStorage.setItem(KEY, JSON.stringify(pos)); } catch (_) {} };
  const paintRow = (row, t) => { const d = (row === cur && aud.duration) || parse($('.lec-dur', row).textContent); $('.lec-bar i', row).style.width = Math.min(100, (t / d) * 100) + '%'; };
  rows.forEach(r => { if (pos[r.dataset.id]) paintRow(r, pos[r.dataset.id]); });

  function setPlaying(on) {
    bar.classList.toggle('is-playing', on);
    rows.forEach(r => r.classList.toggle('is-playing', on && r === cur));
    $$('[data-play]').forEach(b => { const live = on && cur && b.dataset.play === cur.dataset.id; b.setAttribute('aria-label', (live ? 'Pause ' : 'Play ') + $('.lec-tx b', $('.lec[data-id="' + b.dataset.play + '"]')).textContent); });
    rows.forEach(r => $('.lec-play', r).setAttribute('aria-label', (on && r === cur ? 'Pause ' : 'Play ') + $('.lec-tx b', r).textContent));
    $('#ap-toggle').setAttribute('aria-label', on ? 'Pause' : 'Play');
  }
  function load(row) {
    if (cur) save();
    cur = row; rows.forEach(r => r.classList.toggle('is-current', r === row));
    const title = $('.lec-tx b', row).textContent;
    const who = $('.lec-tx small', row).textContent.split(' · ')[0];
    $('#ap-title').textContent = title; $('#ap-who').textContent = who + ' · via ' + row.dataset.via;
    $('#ap-img').src = $('.lec-av', row).getAttribute('src');
    $('#ap-src').href = row.dataset.page; $('#ap-err-link').href = row.dataset.page; $('#ap-err').hidden = true;
    $('#ap-dur').textContent = $('.lec-dur', row).textContent; $('#ap-cur').textContent = fmt(pos[row.dataset.id]); range.value = 0;
    aud.src = row.dataset.src; aud.playbackRate = Number($('#ap-speed').dataset.rate || 1);
    const start = pos[row.dataset.id] || 0;
    if (start) aud.addEventListener('loadedmetadata', () => { if (start < aud.duration - 5) aud.currentTime = start; }, { once: true });
    bar.hidden = false; document.body.classList.add('has-player');
    if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title, artist: who, album: 'Madina Institute', artwork: [{ src: location.origin + $('.lec-av', row).getAttribute('src'), sizes: '400x400', type: 'image/webp' }] });
  }
  function play(id) {
    const row = rows.find(r => r.dataset.id === id); if (!row) return;
    if (row === cur) { aud.paused ? aud.play().catch(fail) : aud.pause(); return; }
    load(row); aud.play().catch(fail);
  }
  function fail(e) { if (e && e.name === 'AbortError') return; if (e && e.name === 'NotAllowedError') { setPlaying(false); return; } $('#ap-err').hidden = false; setPlaying(false); }

  document.addEventListener('click', e => {
    const p = e.target.closest('[data-play]'); if (p) { play(p.dataset.play); return; }
    const r = e.target.closest('button.lec-play'); if (r) play(r.closest('.lec').dataset.id);
  });
  $('#ap-toggle').addEventListener('click', () => { if (cur) play(cur.dataset.id); });
  $('#ap-back').addEventListener('click', () => { aud.currentTime = Math.max(0, aud.currentTime - 15); });
  $('#ap-fwd').addEventListener('click', () => { aud.currentTime = Math.min(aud.duration || 0, aud.currentTime + 30); });
  $('#ap-speed').addEventListener('click', e => { const b = e.currentTarget; const r = speeds[(speeds.indexOf(Number(b.dataset.rate || 1)) + 1) % speeds.length]; b.dataset.rate = r; b.textContent = r + '×'; aud.playbackRate = r; });
  $('#ap-close').addEventListener('click', () => { save(); aud.pause(); bar.hidden = true; document.body.classList.remove('has-player'); });
  range.addEventListener('input', () => { if (aud.duration) aud.currentTime = (range.value / 1000) * aud.duration; });
  aud.addEventListener('play', () => setPlaying(true));
  aud.addEventListener('pause', () => { setPlaying(false); save(); });
  // 'pause' fires before 'ended' and saves the end position, so reset it here.
  aud.addEventListener('ended', () => { pos[cur.dataset.id] = 0; try { localStorage.setItem(KEY, JSON.stringify(pos)); } catch (_) {} });
  aud.addEventListener('error', () => { if (aud.getAttribute('src')) fail(); });
  aud.addEventListener('loadedmetadata', () => { $('#ap-dur').textContent = fmt(aud.duration); });
  let last = 0;
  aud.addEventListener('timeupdate', () => {
    const t = aud.currentTime; $('#ap-cur').textContent = fmt(t);
    if (aud.duration) range.value = Math.round((t / aud.duration) * 1000);
    if (cur) paintRow(cur, t);
    if (Math.abs(t - last) > 5) { last = t; save(); }
  });
  addEventListener('pagehide', save);
  if ('mediaSession' in navigator) {
    navigator.mediaSession.setActionHandler('seekbackward', () => $('#ap-back').click());
    navigator.mediaSession.setActionHandler('seekforward', () => $('#ap-fwd').click());
  }

  // Library filters and search.
  const f = { cat: 'all', spk: 'all', q: '' };
  function filter() {
    let n = 0;
    all.forEach(r => {
      const ok = (f.cat === 'all' || r.dataset.cat === f.cat) && (f.spk === 'all' || r.dataset.spk === f.spk) && (!f.q || r.textContent.toLowerCase().includes(f.q));
      r.hidden = !ok; if (ok) n++;
    });
    $('#lec-empty').hidden = n > 0;
  }
  function chips(box, key) {
    box.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      f[key] = b.dataset[key]; $$('button', box).forEach(x => x.setAttribute('aria-pressed', String(x === b))); filter();
    });
  }
  chips($('#lec-cat'), 'cat'); chips($('#lec-spk'), 'spk');
  $('#lec-q').addEventListener('input', e => { f.q = e.target.value.trim().toLowerCase(); filter(); });
  $$('[data-spk-go]').forEach(b => b.addEventListener('click', () => {
    $('#lec-spk [data-spk="' + b.dataset.spkGo + '"]').click();
    $('#library').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
});
