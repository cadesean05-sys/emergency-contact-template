/* Emergency contact page. No third-party scripts, no tracking.
   All editable content lives in /content.json. */
(function () {
  'use strict';

  var SESSION_MS = 15 * 60 * 1000;
  var STORE_KEY = 'contactPage.expiresAt';
  var TIERS = [
    { key: 'primary', label: 'Primary' },
    { key: 'alternate', label: 'Alternate' },
    { key: 'contingency', label: 'Contingency' }
  ];
  var SOCIAL = [
    { key: 'venmo', label: 'Venmo', url: function (h) { return 'https://venmo.com/u/' + h; }, prefix: '@' },
    { key: 'instagram', label: 'Instagram', url: function (h) { return 'https://www.instagram.com/' + h + '/'; }, prefix: '@' },
    { key: 'facebook', label: 'Facebook', url: function (h) { return 'https://www.facebook.com/' + h; }, prefix: '' },
    { key: 'tiktok', label: 'TikTok', url: function (h) { return 'https://www.tiktok.com/@' + h; }, prefix: '@' },
    { key: 'snapchat', label: 'Snapchat', url: function (h) { return 'https://www.snapchat.com/add/' + h; }, prefix: '' },
    { key: 'cashApp', label: 'Cash App', url: function (h) { return 'https://cash.app/$' + h; }, prefix: '$' }
  ];

  var $ = function (id) { return document.getElementById(id); };
  var data = null;
  var photoDataUrl = null;
  var expired = false;

  /* ---------- storage (falls back to memory in private mode) ---------- */
  var store = (function () {
    try {
      localStorage.setItem('__t', '1'); localStorage.removeItem('__t');
      return localStorage;
    } catch (e) {
      var m = {};
      return { getItem: function (k) { return k in m ? m[k] : null; }, setItem: function (k, v) { m[k] = String(v); } };
    }
  })();

  /* ---------- timer ----------
     The 15:00 countdown starts on the first visit and is saved, so reloading
     the page does not reset it. Once it runs out, a reload stays expired.
     A fresh visit (scanning the code again) after it expired starts a new 15:00. */
  function navigationType() {
    try {
      var e = performance.getEntriesByType('navigation')[0];
      return e ? e.type : 'navigate';
    } catch (err) { return 'navigate'; }
  }
  function getDeadline() {
    var now = Date.now();
    var d = parseInt(store.getItem(STORE_KEY), 10);
    var freshVisit = navigationType() === 'navigate';
    if (!isFinite(d) || d - now > SESSION_MS || (d <= now && freshVisit)) {
      d = now + SESSION_MS;
      store.setItem(STORE_KEY, String(d));
    }
    return d;
  }
  var deadline = getDeadline();

  function fmt(ms) {
    var s = Math.max(0, Math.ceil(ms / 1000));
    var m = Math.floor(s / 60); s = s % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }
  var timerId = null;
  function tick() {
    var left = deadline - Date.now();
    var t = $('timer');
    t.textContent = fmt(left);
    t.classList.toggle('low', left <= 60000);
    if (left <= 0) expire();
  }
  function expire() {
    if (expired) return;
    expired = true;
    clearInterval(timerId);
    // Remove contact details from the page, not just hide them.
    ['contact-list', 'social-list', 'tiers', 'person-name', 'avatar', 'vcf-fields', 'footer'].forEach(function (id) {
      var el = $(id); if (el) el.textContent = '';
    });
    var sheet = $('vcf-sheet'); if (sheet.open) sheet.close();
    data = null; photoDataUrl = null;
    $('main').hidden = true; $('tabbar').hidden = true; $('status').hidden = true;
    $('expired').hidden = false;
    $('timer').textContent = '00:00';
  }
  timerId = setInterval(tick, 250);
  document.addEventListener('visibilitychange', tick);
  tick();

  /* ---------- helpers ---------- */
  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'class') n.className = attrs[k];
      else n.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }
  function clean(v) { return typeof v === 'string' ? v.trim() : ''; }
  function telHref(phone) {
    var p = clean(phone);
    var digits = p.replace(/[^\d]/g, '');
    if (!digits) return '';
    if (p.charAt(0) === '+') return '+' + digits;
    if (digits.length === 10) return '+1' + digits;          // US number without country code
    if (digits.length === 11 && digits.charAt(0) === '1') return '+' + digits;
    return digits;
  }
  function prettyPhone(phone) {
    var t = telHref(phone);
    var m = /^\+1(\d{3})(\d{3})(\d{4})$/.exec(t);
    return m ? m[1] + '-' + m[2] + '-' + m[3] : clean(phone);
  }
  function prettyDate(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(clean(s));
    if (!m) return clean(s);
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  }
  var toastTimer;
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 1600);
  }
  function copy(text) {
    function fallback() {
      var ta = el('textarea', { readonly: '' }); ta.value = text;
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
      ta.remove();
      toast(ok ? 'Copied' : 'Copy failed');
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { toast('Copied'); }, fallback);
    } else fallback();
  }
  function actionRow(label, value, href, copyText) {
    var btn = el('button', { class: 'btn btn-copy', type: 'button', text: 'Copy', 'aria-label': 'Copy ' + label.toLowerCase() });
    btn.addEventListener('click', function () { copy(copyText); });
    return el('li', { class: 'row' }, [
      el('a', { class: 'row-main', href: href }, [
        el('span', { class: 'row-label', text: label }),
        el('span', { class: 'row-value', text: value })
      ]),
      btn
    ]);
  }

  /* ---------- tabs ---------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
  function selectTab(name, focus) {
    tabs.forEach(function (b) {
      var on = b.dataset.tab === name;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
      $('tab-' + b.dataset.tab).hidden = !on;
      if (on && focus) b.focus();
    });
    window.scrollTo(0, 0);
  }
  tabs.forEach(function (b, i) {
    b.addEventListener('click', function () { selectTab(b.dataset.tab); });
    b.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) selectTab(tabs[(i + d + tabs.length) % tabs.length].dataset.tab, true);
    });
  });

  /* ---------- render ---------- */
  function emails(p) { return (Array.isArray(p.emails) ? p.emails : []).map(clean).filter(Boolean); }
  function phoneShown(p) { return clean(p.phoneDisplay) || prettyPhone(p.phone); }

  function renderContact(p) {
    var name = clean(p.name);
    $('person-name').textContent = name;
    document.title = name ? name + ' – Contact' : 'Contact';
    var av = $('avatar');
    av.textContent = name.split(/\s+/).filter(Boolean).map(function (w) { return w[0]; }).slice(0, 2).join('').toUpperCase();
    if (photoDataUrl) { av.textContent = ''; av.appendChild(el('img', { src: photoDataUrl, alt: '' })); }

    var list = $('contact-list');
    var tel = telHref(p.phone);
    if (tel) list.appendChild(actionRow('Phone', phoneShown(p), 'tel:' + tel, phoneShown(p)));
    emails(p).forEach(function (e, i, all) {
      list.appendChild(actionRow(all.length > 1 ? 'Email ' + (i + 1) : 'Email', e, 'mailto:' + e, e));
    });
  }

  function renderSocial(s) {
    var list = $('social-list');
    SOCIAL.forEach(function (item) {
      var raw = clean(s[item.key]);
      if (!raw) return;                       // empty handles are hidden
      var href, shown;
      if (/^https?:\/\//i.test(raw)) {        // a full link is used as-is
        href = raw; shown = raw.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');
      } else {
        var h = raw.replace(/^[@$]+/, '');
        href = item.url(encodeURIComponent(h)); shown = item.prefix + h;
      }
      // Plain https links: on iPhone and Android these open the installed app
      // (universal links / app links); without the app, the website opens.
      list.appendChild(el('li', {}, [
        el('a', { class: 'row row-link', href: href, rel: 'noopener noreferrer' }, [
          el('span', { class: 'row-main' }, [
            el('span', { class: 'row-label', text: item.label }),
            el('span', { class: 'row-value', text: shown })
          ])
        ])
      ]));
    });
    $('social-empty').hidden = list.children.length > 0;
  }

  function renderEmergency(em) {
    var wrap = $('tiers');
    TIERS.forEach(function (t) {
      var c = em[t.key] || {};
      var name = clean(c.name), rel = clean(c.relationship), tel = telHref(c.phone);
      if (!name && !tel) {
        wrap.appendChild(el('article', { class: 'tier empty' }, [
          el('div', { class: 'tier-label', text: t.label }),
          el('div', { class: 'tier-name', text: 'Not set yet' })
        ]));
        return;
      }
      var shown = prettyPhone(c.phone);
      var row = tel ? el('ul', { class: 'list' }, [actionRow('Call ' + (name || t.label), shown, 'tel:' + tel, shown)]) : null;
      wrap.appendChild(el('article', { class: 'tier', 'aria-label': t.label + ' emergency contact' }, [
        el('div', { class: 'tier-label', text: t.label }),
        name ? el('div', { class: 'tier-name', text: name }) : null,
        rel ? el('div', { class: 'tier-rel', text: rel }) : null,
        row
      ]));
    });
  }

  /* ---------- vCard (person only; emergency contacts are never included) ---------- */
  function vEsc(s) { return String(s).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;'); }
  function fold(line) {
    var out = [];
    while (line.length > 74) { out.push(line.slice(0, 74)); line = ' ' + line.slice(74); }
    out.push(line);
    return out.join('\r\n');
  }
  function buildVcard(p, opts) {
    var name = clean(p.name);
    var parts = name.split(/\s+/).filter(Boolean);
    var family = parts.length > 1 ? parts.pop() : '';
    var given = parts.join(' ');
    var lines = ['BEGIN:VCARD', 'VERSION:3.0'];
    if (opts.name && name) {
      lines.push('N:' + vEsc(family) + ';' + vEsc(given) + ';;;');
      lines.push('FN:' + vEsc(name));
    } else {
      lines.push('N:;;;;', 'FN:');
    }
    if (opts.phone && telHref(p.phone)) lines.push('TEL;TYPE=CELL,VOICE:' + telHref(p.phone));
    var es = emails(p);
    if (opts.email1 && es[0]) lines.push('EMAIL;TYPE=INTERNET:' + vEsc(es[0]));
    if (opts.email2 && es[1]) lines.push('EMAIL;TYPE=INTERNET:' + vEsc(es[1]));
    if (opts.photo && photoDataUrl) lines.push('PHOTO;ENCODING=b;TYPE=JPEG:' + photoDataUrl.split(',')[1]);
    lines.push('END:VCARD');
    return lines.map(fold).join('\r\n') + '\r\n';
  }
  function openSheet() {
    var p = data.person, es = emails(p);
    var fields = [
      { id: 'name', label: 'Name', detail: clean(p.name), show: !!clean(p.name) },
      { id: 'phone', label: 'Phone', detail: phoneShown(p), show: !!telHref(p.phone) },
      { id: 'email1', label: 'Email 1', detail: es[0], show: !!es[0] },
      { id: 'email2', label: 'Email 2', detail: es[1], show: !!es[1] },
      { id: 'photo', label: 'Photo', detail: '', show: !!photoDataUrl }
    ];
    var fs = $('vcf-fields'); fs.textContent = '';
    fields.forEach(function (f) {
      if (!f.show) return;
      var input = el('input', { type: 'checkbox', name: f.id });
      input.checked = true;
      fs.appendChild(el('label', { class: 'check' }, [
        input,
        el('span', {}, [document.createTextNode(f.label), f.detail ? el('small', { text: f.detail }) : null])
      ]));
    });
    var sheet = $('vcf-sheet');
    if (typeof sheet.showModal === 'function') sheet.showModal(); else sheet.setAttribute('open', '');
  }
  function selectedOptions() {
    var form = $('vcf-form'), opts = {};
    ['name', 'phone', 'email1', 'email2', 'photo'].forEach(function (k) {
      opts[k] = !!(form.elements[k] && form.elements[k].checked);
    });
    return opts;
  }
  function downloadVcard() {
    var opts = selectedOptions();
    if (!opts.name && !opts.phone && !opts.email1 && !opts.email2 && !opts.photo) { toast('Pick at least one item'); return false; }
    var blob = new Blob([buildVcard(data.person, opts)], { type: 'text/vcard;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var slug = (opts.name && clean(data.person.name) || 'contact').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '');
    var a = el('a', { href: url, download: slug + '.vcf' });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    return true;
  }
  $('save-contact').addEventListener('click', function () { if (data && !expired) openSheet(); });
  $('vcf-form').addEventListener('submit', function (e) {
    var action = e.submitter ? e.submitter.value : 'download';
    if (action === 'download' && (expired || !downloadVcard())) e.preventDefault();
  });

  /* ---------- load ---------- */
  function loadPhoto(src) {
    if (!clean(src)) return Promise.resolve(null);
    return fetch('/' + clean(src).replace(/^\/+/, ''), { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('photo'); return r.blob(); })
      .then(function (b) {
        return new Promise(function (res) {
          var fr = new FileReader();
          fr.onload = function () { res(fr.result); };
          fr.onerror = function () { res(null); };
          fr.readAsDataURL(b);
        });
      })
      .catch(function () { return null; });
  }

  if (!expired) {
    fetch('/content.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (json) {
        // The photo is held in memory, so the page (and Save contact) keeps
        // working after load even if the connection drops.
        return loadPhoto(json.person && json.person.photo).then(function (img) {
          if (img) img = img.replace(/^data:[^;,]*/, 'data:image/jpeg');
          photoDataUrl = img;
          return json;
        });
      })
      .then(function (json) {
        if (expired) return;
        data = json;
        renderContact(json.person || {});
        renderSocial(json.social || {});
        renderEmergency(json.emergency || {});
        var lu = clean(json.lastUpdated);
        $('footer').textContent = lu ? 'Last updated ' + prettyDate(lu) : '';
        var start = (location.hash || '').replace('#', '');
        selectTab(['contact', 'social', 'emergency'].indexOf(start) >= 0 ? start : 'emergency');
        $('status').hidden = true; $('main').hidden = false; $('tabbar').hidden = false;
      })
      .catch(function () {
        if (!expired) $('status').textContent = 'Could not load contact details. Check your connection and try again.';
      });
  }
})();
