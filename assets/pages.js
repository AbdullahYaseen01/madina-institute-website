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
      ['Food Bank', '/services#food-bank', 'food box friday help hamper hardship'],
      ['Community services', '/services', 'seniors meals on wheels support help elderly'],
      ['Madina Seniors', '/services#seniors', 'elders seniors forum wellness'],
      ['Events & calendar', '/events', 'calendar schedule upcoming'],
      ['Khutbahs & lectures', '/lectures', 'jumuah live youtube video audio listen'],
      ['Ramadan', '/ramadan', 'taraweh iftar sponsor kids roll of honor'],
      ['News & announcements', '/news', 'sunday school summer camp eid registration'],
      ['Donate', '/donate', 'give charity tax receipt'],
      ['Qard Hasan', '/qard-hasan', 'loan property campaign ansar club building'],
      ['Zakat calculator', '/donate#zakat', 'zakat nisab calculate'],
      ['Sponsor a Musalla', '/musalla', 'prayer mat sadaqah jariyah dedicate'],
      ['Volunteer', '/volunteer', 'help serve sign up'],
      ['Job board', '/volunteer#jobs', 'careers work hiring'],
      ['Contact & directions', '/contact', 'address phone email map oakville'],
      ['Ask the Imam', '/contact#ask', 'question guidance'],
      ['Prayer times', '/prayer-times', 'salah fajr dhuhr asr maghrib isha jummah qibla timetable']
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
      [/qard|loan|property|building/i, '<p>Help us move from leasing to owning our Oakville home: $4.4M to go. A Qard Hasan starts at $50k and is repaid within 3 years.</p><a href="/qard-hasan">Qard Hasan →</a>'],
      [/ramadan|taraweh|tarawih|iftar/i, '<p>In Ramadan we pray Taraweh every night at 9 PM with a Qari from Madina Munawara, and hold family and kids’ iftars.</p><a href="/ramadan">Ramadan at Madina →</a>'],
      [/senior|elder/i, '<p>Madina Seniors offers social gatherings, health seminars, spiritual sessions and Halal Meals on Wheels.</p><a href="/services#seniors">Madina Seniors →</a>'],
      [/donat|give|charit/i, '<p>Donations are tax deductible. You can also offer a Qard Hasan (minimum $50k) toward owning our Oakville home.</p><a href="/donate">Ways to give →</a>'],
      [/volunt|help out|job|career/i, '<p>We welcome volunteers of all ages for events, the food bank, programs and admin.</p><a href="/volunteer">Volunteer with us →</a>'],
      [/food/i, '<p>The Madina Mercy Food Bank gives food boxes every Friday from 4:00 PM at 520 Speers Rd, with drop-off for seniors.</p><a href="/services#food-bank">Food Bank →</a>'],
      [/contact|call|email|visit|address|oakville|where/i, '<p>We are at 520 Speers Rd, Oakville, ON L6K 2G3. Call +1 647-535-0896 or email info@madinainstitute.ca.</p><a href="/contact">Contact &amp; directions →</a>'],
      [/prayer|salah|fajr|dhuhr|asr|maghrib|isha|jumm?ah/i, '<p>Today’s prayer times, the monthly timetable and the Qibla direction are on our prayer times page.</p><a href="/prayer-times">Prayer times →</a>'],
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

// Prayer time calculation (ISNA angles, Fajr and Isha at 15°) after the PrayTimes.org method.
// Returns UTC hours for one date; callers format them in the masjid's time zone.
const PT = (() => {
  const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
  const fix = (a, b) => { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; };
  function sun(jd) {
    const D = jd - 2451545, g = fix(357.529 + 0.98560028 * D, 360), q = fix(280.459 + 0.98564736 * D, 360);
    const L = fix(q + 1.915 * Math.sin(rad(g)) + 0.020 * Math.sin(rad(2 * g)), 360), e = 23.439 - 0.00000036 * D;
    const RA = fix(deg(Math.atan2(Math.cos(rad(e)) * Math.sin(rad(L)), Math.cos(rad(L)))) / 15, 24);
    return { dec: deg(Math.asin(Math.sin(rad(e)) * Math.sin(rad(L)))), eqt: q / 15 - RA };
  }
  function times(y, m, d, lat, lng, asrFactor = 1) {
    const a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    const jd0 = d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045 - 0.5;
    const noon = t => 12 - sun(jd0 + t / 24).eqt;
    const ha = (angle, t, dir) => {
      const s = sun(jd0 + t / 24), p = rad(lat), dd = rad(s.dec);
      const h = deg(Math.acos((-Math.sin(rad(angle)) - Math.sin(p) * Math.sin(dd)) / (Math.cos(p) * Math.cos(dd)))) / 15;
      return noon(t) + dir * h;
    };
    const asr = t => {
      const s = sun(jd0 + t / 24), p = rad(lat), dd = rad(s.dec);
      const ang = -deg(Math.atan(1 / (asrFactor + Math.tan(Math.abs(p - dd)))));
      return ha(ang, t, 1);
    };
    // Start from rough times (local solar hours) and refine twice.
    let t = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 13, maghrib: 18, isha: 18 };
    for (let i = 0; i < 2; i++) {
      t = { fajr: ha(15, t.fajr, -1), sunrise: ha(0.833, t.sunrise, -1), dhuhr: noon(t.dhuhr), asr: asr(t.asr), maghrib: ha(0.833, t.maghrib, 1), isha: ha(15, t.isha, 1) };
    }
    const out = {};
    for (const k in t) out[k] = t[k] - lng / 15; // local solar hours to UTC hours
    return out;
  }
  // Great-circle bearing to the Ka'bah, degrees clockwise from true north.
  function qibla(lat, lng) {
    const k = [rad(21.4225), rad(39.8262)], p = rad(lat), dl = k[1] - rad(lng);
    return fix(deg(Math.atan2(Math.sin(dl), Math.cos(p) * Math.tan(k[0]) - Math.sin(p) * Math.cos(dl))), 360);
  }
  return { times, qibla };
})();
if (typeof module !== 'undefined') module.exports = PT;

// Prayer times, Ramadan, Qard Hasan and News pages.
const MASJID = { lat: 43.43599, lng: -79.69936, tz: 'America/Toronto' };
const tzParts = (date, opts = {}) => Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: MASJID.tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', ...opts }).formatToParts(date).filter(p => p.type !== 'literal').map(p => [p.type, Number(p.value)]));
// The instant when the masjid's clock shows y-m-d hh:mm.
function masjidTime(y, m, d, hh = 0, mm = 0) {
  const guess = Date.UTC(y, m - 1, d, hh, mm); const p = tzParts(new Date(guess));
  return new Date(guess - (Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute) - guess));
}
const addDays = (y, m, d, n) => { const t = new Date(Date.UTC(y, m - 1, d + n)); return [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()]; };
const hijri = (date, opts) => { try { return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { timeZone: MASJID.tz, ...opts }).format(date); } catch (_) { return ''; } };
const hijriParts = date => { try { return Object.fromEntries(new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { timeZone: MASJID.tz, day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(date).filter(p => p.type !== 'literal').map(p => [p.type, parseInt(p.value, 10)])); } catch (_) { return null; } };
const span = ms => { const m = Math.max(1, Math.round(ms / 60000)); const h = Math.floor(m / 60); return h ? h + 'h ' + (m % 60) + 'm' : m + ' min'; };

document.addEventListener('DOMContentLoaded', () => {
  const cards = $('#pt-cards'); if (!cards) return;
  const NAMES = [['fajr', 'Fajr', 'الفجر'], ['sunrise', 'Sunrise', 'الشروق'], ['dhuhr', 'Dhuhr', 'الظهر'], ['asr', 'Asr', 'العصر'], ['maghrib', 'Maghrib', 'المغرب'], ['isha', 'Isha', 'العشاء']];
  const clock = new Intl.DateTimeFormat('en-CA', { timeZone: MASJID.tz, hour: 'numeric', minute: '2-digit', hour12: true });
  const fmt = d => clock.format(d).replace(/\s?([ap])\.?m\.?/i, (_, x) => ' ' + x.toUpperCase() + 'M');
  let asr = 1; try { asr = Number(localStorage.getItem('madina.asr')) || 1; } catch (_) {}
  let offset = 0, month = 0;
  const today = () => { const p = tzParts(new Date()); return [p.year, p.month, p.day]; };
  function day(y, m, d) {
    const t = PT.times(y, m, d, MASJID.lat, MASJID.lng, asr); const base = Date.UTC(y, m - 1, d);
    return Object.fromEntries(NAMES.map(([k]) => [k, new Date(base + Math.round(t[k] * 60) * 60000)]));
  }
  function nextPrayer(now) {
    const [y, m, d] = today();
    for (const [yy, mm, dd] of [[y, m, d], addDays(y, m, d, 1)]) {
      const t = day(yy, mm, dd);
      const k = NAMES.find(([key]) => key !== 'sunrise' && t[key] > now);
      if (k) return { key: k[0], name: k[1], at: t[k[0]] };
    }
  }
  function renderDay() {
    const now = new Date(); const [y, m, d] = addDays(...today(), offset); const t = day(y, m, d);
    const noon = masjidTime(y, m, d, 12); const friday = noon.getUTCDay() === 5;
    const nx = nextPrayer(now);
    $('#pt-day').textContent = offset === 0 ? 'Today in Oakville' : offset === 1 ? 'Tomorrow in Oakville' : offset === -1 ? 'Yesterday in Oakville' : new Intl.DateTimeFormat('en-CA', { timeZone: MASJID.tz, weekday: 'long' }).format(noon);
    $('#pt-date').textContent = new Intl.DateTimeFormat('en-CA', { timeZone: MASJID.tz, weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(noon) + ' · ' + hijri(noon, { day: 'numeric', month: 'long', year: 'numeric' });
    cards.replaceChildren(...NAMES.map(([k, en, ar]) => {
      const li = document.createElement('li'); const isNext = nx && nx.key === k && +nx.at === +t[k];
      li.className = (k === 'sunrise' ? 'sun ' : '') + (isNext ? 'next' : offset === 0 && t[k] < now ? 'past' : '');
      const label = k === 'dhuhr' && friday ? 'Dhuhr · Jumu’ah' : en;
      li.innerHTML = '<small></small><b></b><span></span>';
      li.children[0].textContent = label; li.children[1].textContent = fmt(t[k]);
      li.children[2].textContent = isNext ? 'Next · in ' + span(t[k] - now) : ar;
      if (k !== 'sunrise') li.children[2].lang = isNext ? 'en' : 'ar';
      return li;
    }));
    $('#pt-reset').disabled = offset === 0;
  }
  function renderRibbon() {
    const now = new Date(); const nx = nextPrayer(now);
    if (nx) { $('#pt-next-name').textContent = nx.name + ' ' + fmt(nx.at); $('#pt-next-in').textContent = 'Next prayer, in ' + span(nx.at - now); }
    $('#pt-hijri').textContent = hijri(now, { day: 'numeric', month: 'long' }) || '—';
  }
  function renderMonth() {
    const [ty, tm, td] = today(); let y = ty, m = tm + month; while (m > 12) { m -= 12; y++; } while (m < 1) { m += 12; y--; }
    $('#pt-mname').textContent = new Intl.DateTimeFormat('en-CA', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, 15)));
    const days = new Date(Date.UTC(y, m, 0)).getUTCDate(); const wd = new Intl.DateTimeFormat('en-CA', { weekday: 'short', timeZone: 'UTC' });
    const rows = [];
    for (let d = 1; d <= days; d++) {
      const t = day(y, m, d); const tr = document.createElement('tr'); const date = new Date(Date.UTC(y, m - 1, d, 12));
      if (y === ty && m === tm && d === td) tr.className = 'today'; else if (date.getUTCDay() === 5) tr.className = 'fri';
      tr.innerHTML = '<td>' + d + '<small>' + wd.format(date) + '</small></td>' + NAMES.map(([k]) => '<td>' + fmt(t[k]) + '</td>').join('');
      rows.push(tr);
    }
    $('#pt-table tbody').replaceChildren(...rows);
  }
  const all = () => { renderDay(); renderRibbon(); renderMonth(); };
  $$('#pt-asr button').forEach(b => { b.setAttribute('aria-pressed', String(Number(b.dataset.asr) === asr)); b.addEventListener('click', () => {
    asr = Number(b.dataset.asr); $$('#pt-asr button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    try { localStorage.setItem('madina.asr', asr); } catch (_) {} all();
  }); });
  $('#pt-prev').addEventListener('click', () => { offset--; renderDay(); });
  $('#pt-next').addEventListener('click', () => { offset++; renderDay(); });
  $('#pt-reset').addEventListener('click', () => { offset = 0; renderDay(); });
  $('#pt-mprev').addEventListener('click', () => { month--; renderMonth(); });
  $('#pt-mnext').addEventListener('click', () => { month++; renderMonth(); });
  $('#pt-print').addEventListener('click', () => print());
  all(); setInterval(() => { renderRibbon(); if (offset === 0) renderDay(); }, 30000);
});

// Ramadan: countdown to 1 Ramadan (Umm al-Qura calendar) and the Roll of Honor search.
document.addEventListener('DOMContentLoaded', () => {
  const box = $('#rm-count');
  if (box) {
    const [y, m, d] = (() => { const p = tzParts(new Date()); return [p.year, p.month, p.day]; })();
    let start = null, inRamadan = 0;
    for (let i = 0; i < 400 && !start; i++) {
      const [yy, mm, dd] = addDays(y, m, d, i); const h = hijriParts(new Date(Date.UTC(yy, mm - 1, dd, 12)));
      if (!h) break;
      if (i === 0 && h.month === 9) { inRamadan = h.day; start = { yy, mm, dd, h }; }
      else if (h.month === 9 && h.day === 1) start = { yy, mm, dd, h };
    }
    if (start) {
      const at = masjidTime(start.yy, start.mm, start.dd); const nice = new Intl.DateTimeFormat('en-CA', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(start.yy, start.mm - 1, start.dd, 12)));
      $('#rm-year').textContent = start.h.year;
      if (inRamadan) {
        $('h2', box).innerHTML = 'Ramadan Mubarak, <em>day ' + inRamadan + '</em>'; $('.rm-clock', box).hidden = true;
        $('#rm-date').textContent = 'Taraweh tonight at 9 PM at 520 Speers Rd.';
      } else {
        $('#rm-date').textContent = 'Expected to begin ' + nice + ', subject to the sighting of the moon.';
        const tick = () => { const ms = Math.max(0, at - new Date()); $('#rm-d').textContent = Math.floor(ms / 864e5); $('#rm-h').textContent = Math.floor(ms / 36e5) % 24; $('#rm-m').textContent = Math.floor(ms / 6e4) % 60; };
        tick(); setInterval(tick, 30000);
      }
    } else box.hidden = true;
  }
  const q = $('#rm-q');
  if (q) q.addEventListener('input', () => {
    const term = q.value.trim().toLowerCase(); let n = 0;
    $$('#rm-roll li').forEach(li => { const ok = !term || li.textContent.toLowerCase().includes(term); li.hidden = !ok; li.classList.toggle('hit', ok && !!term); if (ok) n++; });
    $('#rm-empty').hidden = n > 0;
  });
});

// Qard Hasan: how many square feet of the $5.4M, 20,000 sq ft centre a gift secures.
document.addEventListener('DOMContentLoaded', () => {
  const input = $('#qh-in'); if (!input) return;
  const PER_SQFT = 5400000 / 20000, LEFT = 4400000, grid = $('#qh-grid');
  grid.replaceChildren(...Array.from({ length: 200 }, () => document.createElement('i')));
  const cells = $$('i', grid);
  function update() {
    const amt = Math.max(0, Number(input.value) || 0); const sq = amt / PER_SQFT;
    $('#qh-sqft').textContent = sq < 10 ? sq.toFixed(1) : Math.round(sq).toLocaleString('en-CA');
    $('#qh-line').textContent = 'Your gift of ' + money(amt) + ' covers about ' + $('#qh-sqft').textContent + ' sq ft of prayer, classroom and community space.';
    const pct = amt / LEFT * 100;
    $('#qh-note').textContent = 'Each square is 1 sq ft. That is ' + (pct < 0.01 && amt ? '<0.01' : pct < 1 ? pct.toFixed(2) : pct.toFixed(1)) + '% of the $4.4M still to raise.';
    cells.forEach((c, i) => c.classList.toggle('on', i < Math.round(sq)));
    $$('#qh-amts button').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.a) === amt)));
  }
  $('#qh-amts').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; input.value = b.dataset.a; update(); });
  input.addEventListener('input', update); update();
});

// News: each post opens in a dialog, with a shareable #post link.
document.addEventListener('DOMContentLoaded', () => {
  if (document.body.dataset.page !== 'news') return;
  const open = id => { const d = document.getElementById('post-' + id); if (!d) return; if (!d.open) d.showModal(); history.replaceState(null, '', '#' + id); };
  document.addEventListener('click', e => { const b = e.target.closest('[data-post]'); if (b) open(b.dataset.post); });
  $$('.nw-modal').forEach(d => d.addEventListener('close', () => history.replaceState(null, '', location.pathname)));
  $$('[data-share]').forEach(b => b.addEventListener('click', async () => {
    const url = location.origin + '/news#' + b.dataset.share; const title = $('h2', b.closest('dialog')).textContent;
    try { if (navigator.share) await navigator.share({ title, url }); else { await navigator.clipboard.writeText(url); toast('Link copied. Share it with family and friends.'); } } catch (_) {}
  }));
  const id = location.hash.slice(1); if (id) open(id);
});
