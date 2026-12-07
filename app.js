'use strict';
/* Dhikr — personal offline app. Data: Qur'an (Uthmani, Hafs), athkar and du'as (sahih/hasan only). */

// ---------- storage ----------
const store = {
  get(k, d) { try { const v = localStorage.getItem('dk_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('dk_' + k, JSON.stringify(v)); } catch (e) {} },
};
const S = Object.assign({ showTr: true, showEn: true, fs: 1, vibrate: true, autoNext: true, loc: null }, store.get('settings', {}));
const saveS = () => store.set('settings', S);
document.documentElement.style.setProperty('--fs', S.fs);

// ---------- data ----------
const D = {};
async function load(name) {
  if (!D[name]) D[name] = await (await fetch(name + '.json')).json();
  return D[name];
}

// ---------- helpers ----------
const $ = (s, r = document) => r.querySelector(s);
const app = $('#app');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const arNum = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const aya = n => `<span class="aya-n">${arNum(n)}</span>`;
const arHtml = t => esc(t).replace(/\s*﴿([٠-٩]+)﴾/g, (m, d) => ' <span class="aya-n">' + d + '</span>').replace(/([،ﷺ•])/g, '<span class="cm">$1</span>');
const pad = n => String(n).padStart(2, '0');
const todayKey = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
const buzz = (ms = 15) => { if (S.vibrate && navigator.vibrate) navigator.vibrate(ms); };
function toast(msg) {
  let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 1800);
}
let timers = [];
const every = (fn, ms) => { fn(); timers.push(setInterval(fn, ms)); };
function swipe(el, onLeft, onRight) {
  let x0, y0;
  el.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  el.addEventListener('touchend', e => {
    if (x0 == null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 60 && Math.abs(dy) < 60) (dx < 0 ? onLeft : onRight)();
    x0 = null;
  }, { passive: true });
}

// ---------- icons ----------
const I = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/></svg>',
  starF: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 8l5-5 5 5M5 13v7h14v-7"/></svg>',
  grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="3" width="8" height="8"/><rect x="13" y="3" width="8" height="8"/><rect x="3" y="13" width="8" height="8"/><rect x="13" y="13" width="8" height="8"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>',
  compass: '<svg viewBox="0 0 24 24" fill="none" stroke="#4ade80" stroke-width="1.6" stroke-linejoin="round" width="22" height="22"><circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>',
  bookmark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
  repeat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12"/><path d="M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/></svg>',
  bookmarkF: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
};
const hdr = (title, right = '<span class="sp"></span>', backTo = '#/') =>
  `<div class="top"><a class="circ" href="${backTo}" aria-label="Back">${I.back}</a><h1>${esc(title)}</h1>${right}</div>`;
const navBar = cur => `<nav class="bar">
  <a href="#/" class="${cur === 'home' ? 'on' : ''}" aria-label="Home">${I.grid}</a>
  <a href="#/favs" class="${cur === 'favs' ? 'on' : ''}" aria-label="Favourites">${I.star}</a>
  <a href="#/search" class="${cur === 'search' ? 'on' : ''}" aria-label="Search">${I.search}</a>
  <a href="#/settings" class="${cur === 'settings' ? 'on' : ''}" aria-label="Settings">${I.gear}</a></nav>`;

// ---------- prayer times ----------
const CITIES = [['Ilford', 51.559, 0.0741], ['London', 51.5074, -0.1278], ['Birmingham', 52.4862, -1.8904], ['Manchester', 53.4808, -2.2426], ['Riyadh', 24.7136, 46.6753], ['Makkah', 21.4225, 39.8262], ['Madinah', 24.4672, 39.6111], ['Jeddah', 21.4858, 39.1925], ['Dubai', 25.2048, 55.2708]];
const PNAMES = [['fajr', 'Fajr', 'الفجر'], ['sunrise', 'Sunrise', 'الشروق'], ['dhuhr', 'Dhuhr', 'الظهر'], ['asr', 'Asr', 'العصر'], ['maghrib', 'Maghrib', 'المغرب'], ['isha', 'Isha', 'العشاء']];
function times(date = new Date()) {
  if (!S.loc || !window.adhan) return null;
  const p = new adhan.PrayerTimes(new adhan.Coordinates(S.loc.lat, S.loc.lng), date, adhan.CalculationMethod.UmmAlQura());
  return p;
}
function nextPrayer() {
  const now = new Date(), t = times(now); if (!t) return null;
  for (const [k, n] of PNAMES) { if (k === 'sunrise') continue; if (t[k] > now) return { key: k, name: n, at: t[k] }; }
  const tm = new Date(now); tm.setDate(tm.getDate() + 1);
  return { key: 'fajr', name: 'Fajr', at: times(tm).fajr };
}
const fmt = d => d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
function until(d) {
  let s = Math.max(0, Math.floor((d - new Date()) / 1000));
  const h = Math.floor(s / 3600); s -= h * 3600; const m = Math.floor(s / 60); s -= m * 60;
  return { h, m, s, text: (h ? h + 'h ' : '') + m + 'm', clock: pad(h) + ':' + pad(m) + ':' + pad(s) };
}
function locate(done) {
  if (!navigator.geolocation) { toast('Location is not available on this device'); return; }
  toast('Finding your location…');
  navigator.geolocation.getCurrentPosition(p => {
    S.loc = { lat: +p.coords.latitude.toFixed(4), lng: +p.coords.longitude.toFixed(4), name: S.loc && S.loc.name || '' };
    saveS(); if (typeof syncPush === 'function') syncPush(); toast('Location saved'); done && done();
  }, () => toast('Location was not allowed. You can type it in Settings.'), { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 });
}

// ---------- hijri + fasting ----------
function hijri(d = new Date(), opts = { day: 'numeric', month: 'long', year: 'numeric' }) {
  try { return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', opts).format(d).replace(/ AH$/, ' AH'); } catch (e) { return ''; }
}
function hParts(d) {
  try {
    const p = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric' }).formatToParts(d);
    return { day: +p.find(x => x.type === 'day').value, month: +p.find(x => x.type === 'month').value };
  } catch (e) { return null; }
}
function fastingNote() {
  const tm = new Date(); tm.setDate(tm.getDate() + 1);
  const h = hParts(tm), notes = [];
  if (h) {
    if (h.month === 12 && h.day === 9) notes.push('Tomorrow is the Day of ʿArafah. Fasting it expiates the sins of the year before and the year after (Muslim 1162).');
    if (h.month === 1 && h.day === 10) notes.push('Tomorrow is ʿĀshūrā\'. Fasting it expiates the sins of the year before (Muslim 1162).');
    if (h.month === 1 && h.day === 9) notes.push('Tomorrow is 9 Muḥarram. The Prophet ﷺ intended to fast the 9th with ʿĀshūrā\' (Muslim 1134).');
    if (h.month !== 9 && [13, 14, 15].includes(h.day)) notes.push('Tomorrow is one of the white days (13–15). The Prophet ﷺ advised fasting three days each month (al-Bukhārī 1981).');
    if (h.month === 9) return 'Ramaḍān Mubārak.';
  }
  const wd = tm.getDay();
  if (wd === 1 || wd === 4) notes.push(`Tomorrow is ${wd === 1 ? 'Monday' : 'Thursday'}, a Sunnah fast. Deeds are presented to Allah on Mondays and Thursdays (at-Tirmidhī 747, sahih).`);
  return notes[0] || '';
}

// Friday: from Thursday maghrib (or 6pm without a location) until Friday maghrib
function fridayNote() {
  const now = new Date(), wd = now.getDay();
  const maghrib = d => { const t = times(d); if (t) return t.maghrib; const x = new Date(d); x.setHours(18, 0, 0, 0); return x; };
  const on = (wd === 4 && now >= maghrib(now)) || (wd === 5 && now < maghrib(now));
  return on ? { text: (wd === 4 ? 'Tonight begins Friday. ' : 'It is Friday. ') + 'Read Sūrat al-Kahf: whoever reads it on Friday has a light shining for him between the two Fridays (al-Ḥākim, sahih, al-Albānī, Ṣaḥīḥ al-Jāmiʿ 6470). And send plenty of ṣalawāt on the Prophet ﷺ (Abū Dāwūd 1047, sahih).' } : null;
}

// ---------- art for tiles ----------
const ART = {
  morning: '<svg viewBox="0 0 170 124" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="gm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c2816"/><stop offset=".6" stop-color="#235335"/><stop offset="1" stop-color="#5a4a3a"/></linearGradient></defs><rect width="170" height="124" fill="url(#gm)"/><circle cx="110" cy="92" r="22" fill="#b07a45" opacity=".85"/><circle cx="110" cy="92" r="34" fill="#b07a45" opacity=".15"/><path d="M0 96Q40 80 80 92T170 86V124H0z" fill="#07120b"/></svg>',
  evening: '<svg viewBox="0 0 170 124" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="ge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#040e08"/><stop offset="1" stop-color="#19472a"/></linearGradient></defs><rect width="170" height="124" fill="url(#ge)"/><path d="M118 22a20 20 0 1 0 14 34a16 16 0 1 1-14-34z" fill="#a3c8b1" opacity=".85"/><g fill="#74b08a"><circle cx="30" cy="20" r="1.2"/><circle cx="58" cy="40" r="1"/><circle cx="20" cy="62" r="1"/><circle cx="80" cy="16" r="1.3"/><circle cx="150" cy="70" r="1"/><circle cx="92" cy="58" r=".9"/></g></svg>',
  duas: '<svg viewBox="0 0 170 124" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><radialGradient id="gd" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#3a3020"/><stop offset=".45" stop-color="#132f1d"/><stop offset="1" stop-color="#07120b"/></radialGradient></defs><rect width="170" height="124" fill="url(#gd)"/><path d="M85 0V18" stroke="#4e705b" stroke-width="1.2"/><path d="M76 18H94L98 26H72z" fill="#2e513b"/><path d="M72 26H98L94 58H76z" fill="#d2a25e" opacity=".8"/><path d="M78 30H92L90 54H80z" fill="#f0c987" opacity=".6"/><path d="M74 58H96L90 66H80z" fill="#2e513b"/></svg>',
  words: '<svg viewBox="0 0 170 124" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="170" height="124" fill="#0d2315"/><g font-family="Amiri,serif" text-anchor="middle"><text x="40" y="52" font-size="34" fill="#34724b">عِلْم</text><text x="120" y="40" font-size="26" fill="#265c3a">قَلْب</text><text x="96" y="80" font-size="40" fill="#4aad6f">كِتَاب</text><text x="28" y="88" font-size="20" fill="#265c3a">نُور</text></g></svg>',
  prayer: '<svg viewBox="0 0 170 124" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="gp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0e2c19"/><stop offset="1" stop-color="#337049"/></linearGradient></defs><rect width="170" height="124" fill="url(#gp)"/><g fill="#07120b"><rect x="30" y="30" width="7" height="70"/><path d="M28 30L33.5 16L39 30z"/><rect x="133" y="30" width="7" height="70"/><path d="M131 30L136.5 16L142 30z"/><path d="M60 72Q85 30 110 72z"/><rect x="50" y="72" width="70" height="30"/><path d="M42 84Q50 70 58 84z"/><path d="M112 84Q120 70 128 84z"/><rect x="0" y="96" width="170" height="28"/></g></svg>',
  quran: '<svg viewBox="0 0 358 124" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><radialGradient id="gq" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#255f3b"/><stop offset="1" stop-color="#07120b"/></radialGradient></defs><rect width="358" height="124" fill="url(#gq)"/><g fill="none" stroke="#2c6a43" stroke-width="1"><circle cx="70" cy="50" r="13"/><circle cx="70" cy="50" r="9"/><circle cx="288" cy="50" r="13"/><circle cx="288" cy="50" r="9"/></g><g font-family="Hafs,Amiri,serif" font-size="11" fill="#3f8a5c" text-anchor="middle"><text x="70" y="54">١</text><text x="288" y="54">٢</text></g><path d="M179 40Q155 28 131 33V71Q155 66 179 78z" fill="#c8b48a" opacity=".85"/><path d="M179 40Q203 28 227 33V71Q203 66 179 78z" fill="#d8c69e" opacity=".85"/><g stroke="#6b5a3a" stroke-width=".8" opacity=".7"><path d="M139 42H171M139 49H171M139 56H171M139 63H171M187 42H219M187 49H219M187 56H219M187 63H219"/></g><path d="M150 80L208 104M208 80L150 104" stroke="#3a2a1a" stroke-width="5" stroke-linecap="round"/></svg>',
  names: '<svg viewBox="0 0 170 124" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><radialGradient id="gn" cx=".5" cy=".38" r=".7"><stop offset="0" stop-color="#235937"/><stop offset="1" stop-color="#07120b"/></radialGradient></defs><rect width="170" height="124" fill="url(#gn)"/><path d="M85 8L104 27L131 27L131 54L104 54L85 73L66 54L39 54L39 27L66 27z" fill="none" stroke="#34724b"/><text x="85" y="50" text-anchor="middle" font-family="Amiri,serif" font-size="24" fill="#86efac">ٱللَّه</text><g font-family="Amiri,serif" font-size="13" fill="#265c3a" text-anchor="middle"><text x="22" y="20">ٱلرَّحِيم</text><text x="150" y="18">ٱلْمَلِك</text><text x="20" y="74">ٱلسَّلَام</text><text x="152" y="72">ٱلْحَكِيم</text></g></svg>',
};

// ---------- sets of adhkar ----------
const SETS = {
  morning: { title: 'Morning Athkar', src: d => d.athkar.morning },
  evening: { title: 'Evening Athkar', src: d => d.athkar.evening },
  after: { title: 'After Prayer', src: d => d.duas.after },
  sleep: { title: 'Before Sleep', src: d => d.duas.sleep },
  waking: { title: 'On Waking', src: d => d.duas.waking },
  quran: { title: "Du'as from the Qur'an", src: d => d.duas.quran },
  daily: { title: "Daily Du'as", src: d => d.duas.daily },
  travel: { title: 'Travel & Weather', src: d => d.duas.travel },
  illness: { title: 'Illness & Ruqyah', src: d => d.duas.illness },
};
async function setItems(set) {
  const d = { athkar: await load('athkar'), duas: await load('duas') };
  if (set === 'favs') return favList(d);
  return SETS[set].src(d);
}
function favList(d) {
  return store.get('favs', []).map(id => { const [s, i] = id.split(':'); const it = SETS[s] && SETS[s].src(d)[+i]; return it ? Object.assign({ _id: id, _set: s }, it) : null; }).filter(Boolean);
}
const counts = set => store.get('c_' + set + '_' + todayKey(), {});
const setCount = (set, c) => store.set('c_' + set + '_' + todayKey(), c);

// ---------- screens ----------
const R = {};

R.home = async () => {
  const note = fastingNote(), fri = fridayNote();
  const mc = counts('morning'), ec = counts('evening');
  const a = await load('athkar');
  const doneM = a.morning.filter((x, i) => (mc[i] || 0) >= x.count).length, doneE = a.evening.filter((x, i) => (ec[i] || 0) >= x.count).length;
  app.innerHTML = `<div class="screen">
    <div class="brand"><h1>DHIKR</h1><span class="ar">ذِكْر</span></div>
    <div class="row">
      <a class="strip" href="#/prayer" id="np"><div><small>NEXT PRAYER</small><b>${S.loc ? '…' : 'Set your location'}</b></div><span class="cd"></span></a>
      <a class="qbtn" href="#/qibla">${I.compass}<span>Qibla</span></a>
    </div>
    <div class="date"><span>${esc(hijri())}</span><span>${new Date().toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'short' })}</span></div>
    ${fri ? `<a class="banner fri" href="#/p/293">${esc(fri.text)}<span class="go">Open Sūrat al-Kahf ›</span></a>` : ''}
    ${note ? `<div class="banner">${esc(note)}</div>` : ''}
    <div class="grid">
      <a class="tile" href="#/r/morning/0">${ART.morning}${doneM ? `<span class="badge">${doneM}/${a.morning.length}</span>` : ''}<span>MORNING ATHKAR</span></a>
      <a class="tile" href="#/r/evening/0">${ART.evening}${doneE ? `<span class="badge">${doneE}/${a.evening.length}</span>` : ''}<span>EVENING ATHKAR</span></a>
      <a class="tile" href="#/duas">${ART.duas}<span>ADHKAR &amp; DU'AS</span></a>
      <a class="tile" href="#/cards/words">${ART.words}<span>QURAN WORDS</span></a>
      <a class="tile" href="#/prayer">${ART.prayer}<span>PRAYER TIMES</span></a>
      <a class="tile" href="#/cards/names">${ART.names}<span>NAMES OF ALLAH</span></a>
      <a class="tile wide" href="#/quran">${ART.quran}<span>READ QURAN</span></a>
    </div></div>${navBar('home')}`;
  if (!S.loc) $('#np').addEventListener('click', e => { e.preventDefault(); locate(() => route()); });
  else every(() => {
    const n = nextPrayer(); if (!n || !$('#np')) return;
    $('#np b').textContent = n.name + ' · ' + fmt(n.at);
    $('#np .cd').textContent = 'in ' + until(n.at).text;
  }, 15000);
};

R.duas = async () => {
  const d = await load('duas');
  const rows = [['after', 'After Prayer', 'أذكار بعد الصلاة', d.after.length], ['sleep', 'Before Sleep', 'أذكار النوم', d.sleep.length], ['waking', 'On Waking', 'أذكار الاستيقاظ', d.waking.length],
    ['quran', "Du'as from the Qur'an", 'أدعية من القرآن', d.quran.length], ['daily', "Daily Du'as", 'أدعية يومية', d.daily.length],
    ['travel', 'Travel & Weather', 'السفر والمطر', d.travel.length], ['illness', 'Illness & Ruqyah', 'المرض والرقية', d.illness.length]];
  app.innerHTML = `<div class="screen">${hdr("Adhkar & Du'as")}<div class="tlist">
    ${rows.map(([k, t, ar, n]) => `<a class="trow" href="#/l/${k}">${ORN}<span class="tt">${t}<small class="tar">${ar}</small></span><span class="tc">(${n})</span></a>`).join('')}
  </div><p class="muted">Only narrations graded sahih or hasan are included. Each one shows its source and grading.</p></div>${navBar()}`;
};

R.r = async (set, idx) => {
  idx = +idx || 0;
  const items = await setItems(set);
  if (!items.length) { app.innerHTML = `<div class="screen">${hdr('Favourites', undefined, '#/favs')}<p class="muted">Nothing here yet.</p></div>`; return; }
  idx = Math.min(Math.max(idx, 0), items.length - 1);
  const it = items[idx], realSet = it._set || set, realIdx = it._id ? +it._id.split(':')[1] : idx;
  const title = set === 'favs' ? 'Favourites' : SETS[set].title;
  const c = counts(realSet); const n = c[realIdx] || 0;
  const favs = store.get('favs', []), fid = realSet + ':' + realIdx, isFav = favs.includes(fid);
  const backTo = set === 'favs' ? '#/favs' : ['morning', 'evening'].includes(set) ? '#/' : '#/l/' + set;
  app.innerHTML = `<div class="screen" id="rd">
    ${hdr(title, `<div class="row" style="gap:8px"><button class="circ ${S.showTr || S.showEn ? 'on' : ''}" id="eye" aria-label="Show or hide transliteration and translation">${I.eye}</button><a class="circ" href="#/l/${set}" aria-label="All items">${I.list}</a></div>`, backTo)}
    <div class="prog"><i style="width:${((idx + 1) / items.length) * 100}%"></i></div>
    ${it.title ? `<div class="dhikr-title">${esc(it.title)}</div>` : ''}
    <p class="ar big-ar qf">${arHtml(it.ar)}</p>
    ${S.showTr ? `<div><div class="lbl">TRANSLITERATION</div><p class="body">${esc(it.tr)}</p></div>` : ''}
    ${S.showEn ? `<div><div class="lbl">TRANSLATION</div><p class="body">${esc(it.en)}</p></div>` : ''}
    <div class="reward">${it.reward ? `<div class="lbl">REWARD</div><p>${esc(it.reward)}</p>` : ''}
      <div class="src"><span>${esc(it.ref)}${it.grader && it.grader !== it.ref ? ' · ' + esc(it.grader) : ''}</span><span class="pill">${it.grade.toUpperCase()}</span></div></div>
    <div class="pos"><span>${idx + 1} | ${items.length}</span><span>${it.count > 1 ? 'Say ' + it.count + ' times' : ''}</span></div>
    <div class="pager"><button class="btn" id="pv" ${idx <= 0 ? 'disabled' : ''}>‹ Previous</button><button class="btn pri" id="nx" ${idx >= items.length - 1 ? 'disabled' : ''}>Next ›</button></div>
  </div>
  <div class="dock"><div class="inner">
    <button class="circ" id="share" aria-label="Share">${I.share}</button>
    <button class="counter ${n >= it.count ? 'done' : ''}" id="cnt">${n >= it.count ? 'Done ✓' : 'Tap · ' + n + ' / ' + it.count}</button>
    <button class="circ ${isFav ? 'on' : ''}" id="fav" aria-label="Favourite" style="color:${isFav ? 'var(--accent)' : 'inherit'}">${isFav ? I.starF : I.star}</button>
  </div></div>`;
  const go = i => { if (i >= 0 && i < items.length) { slideDir = i > idx ? 'fwd' : 'back'; location.replace('#/r/' + set + '/' + i); } };
  swipe($('#rd'), () => go(idx + 1), () => go(idx - 1)); // swipe left for the next one, like the Next button on the right
  $('#nx').onclick = () => go(idx + 1); $('#pv').onclick = () => go(idx - 1);
  $('#eye').onclick = () => { const on = !(S.showTr || S.showEn); S.showTr = on; S.showEn = on; saveS(); route(); };
  $('#cnt').onclick = () => {
    const cc = counts(realSet); let v = (cc[realIdx] || 0);
    if (v >= it.count) { go(idx + 1); return; }
    v++; cc[realIdx] = v; setCount(realSet, cc); buzz();
    const b = $('#cnt');
    if (v >= it.count) {
      b.textContent = 'Done ✓'; b.classList.add('done'); buzz(60);
      if (S.autoNext && idx + 1 < items.length) setTimeout(() => go(idx + 1), 450);
      else if (idx + 1 >= items.length) toast('All done. May Allah accept it from you.');
    } else b.textContent = 'Tap · ' + v + ' / ' + it.count;
  };
  $('#fav').onclick = () => {
    let f = store.get('favs', []); f = f.includes(fid) ? f.filter(x => x !== fid) : f.concat(fid); store.set('favs', f);
    toast(f.includes(fid) ? 'Added to favourites' : 'Removed from favourites'); route();
  };
  $('#share').onclick = async () => {
    const text = it.ar + '\n\n' + it.en + '\n\n' + it.ref + ' (' + it.grade + ')';
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); toast('Copied'); } } catch (e) {}
  };
};

const ORN = '<svg class="orn" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 .8l4.4 4.4L12 9.6 7.6 5.2zM12 14.4l4.4 4.4-4.4 4.4-4.4-4.4zM5.2 7.6L9.6 12l-4.4 4.4L.8 12zM18.8 7.6l4.4 4.4-4.4 4.4-4.4-4.4z"/></svg>';
R.l = async set => {
  const items = await setItems(set);
  const title = set === 'favs' ? 'Favourites' : SETS[set].title;
  app.innerHTML = `<div class="screen">${hdr(title, undefined, ['morning', 'evening'].includes(set) ? '#/' : set === 'favs' ? '#/favs' : '#/duas')}<div class="tlist">
    ${items.map((it, i) => { const s = it._set || set, ri = it._id ? +it._id.split(':')[1] : i, done = (counts(s)[ri] || 0) >= it.count;
      return `<a class="trow ${done ? 'done' : ''}" href="#/r/${set}/${i}">${done ? '<span class="orn ok">✓</span>' : ORN}<span class="tt">${esc(it.title || it.en.split(/[.,;]/)[0])}</span><span class="tc">(${it.count > 1 ? '×' + it.count : 1})</span></a>`; }).join('')}
  </div></div>`;
};

R.favs = async () => {
  const items = await setItems('favs');
  app.innerHTML = `<div class="screen"><div class="top"><h1>Favourites</h1></div>
    ${items.length ? `<div class="list">${items.map((it, i) => `<a class="item" href="#/r/favs/${i}"><div style="flex:1;min-width:0"><div class="ar" style="font-size:18px;color:var(--hi);overflow:hidden;white-space:nowrap;text-overflow:ellipsis">${esc(it.ar.split('\n')[0])}</div><div class="s">${esc(SETS[it._set].title)}</div></div></a>`).join('')}</div>`
      : '<p class="muted">Tap the star on any dhikr or du\'a to keep it here.</p>'}</div>${navBar('favs')}`;
};

// ----- prayer -----
R.prayer = () => {
  if (!S.loc) {
    app.innerHTML = `<div class="screen">${hdr('Prayer Times')}<div class="card hero"><b style="color:var(--hi);font-size:17px">Turn on location</b>
      <p class="muted" style="margin:0">Prayer times are worked out on your phone from your location, using the Umm al-Qura method. It is only asked once and works offline after that.</p>
      <button class="btn pri" id="loc" style="margin-top:8px">${I.pin} Use my location</button></div>
      <a class="btn" href="#/settings">Type it in instead</a></div>${navBar()}`;
    $('#loc').onclick = () => locate(route);
    return;
  }
  const t = times();
  app.innerHTML = `<div class="screen">${hdr('Prayer Times', `<button class="circ" id="loc" aria-label="Update location">${I.pin}</button>`)}
    <div class="card hero"><small class="muted" style="letter-spacing:1px">${esc((S.loc.name || (S.loc.lat + ', ' + S.loc.lng)).toUpperCase())}</small>
      <span style="font-size:13px;color:var(--body)">${esc(hijri())} · ${new Date().toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' })}</span>
      <span class="muted" style="margin-top:8px" id="nn"></span><span class="cdbig" id="cdbig">--:--:--</span>
      <span class="muted" style="font-size:12px">Method: Umm al-Qura</span></div>
    <div class="list" id="pl">${PNAMES.map(([k, n, ar]) => `<div class="item" data-k="${k}"><span class="t" style="width:80px">${n}</span><span class="ar" style="font-size:18px;color:var(--mute)">${ar}</span><span class="tm">${fmt(t[k])}</span></div>`).join('')}</div>
    <a class="btn" href="#/qibla">${I.compass} Find Qibla</a></div>${navBar()}`;
  $('#loc').onclick = () => locate(route);
  every(() => {
    const n = nextPrayer(); if (!n || !$('#cdbig')) return;
    $('#nn').textContent = n.name + ' in'; $('#cdbig').textContent = until(n.at).clock;
    document.querySelectorAll('#pl .item').forEach(el => el.classList.toggle('now', el.dataset.k === n.key && n.at.toDateString() === new Date().toDateString()));
  }, 1000);
};

// ----- qibla -----
R.qibla = () => {
  if (!S.loc) { R.prayer(); return; }
  const q = adhan.Qibla(new adhan.Coordinates(S.loc.lat, S.loc.lng));
  const labs = [['N', 50, 6], ['E', 94, 50], ['S', 50, 94], ['W', 6, 50]];
  app.innerHTML = `<div class="screen">${hdr('Qibla Direction')}
    <div style="text-align:center"><div style="font-size:44px;font-weight:600;color:var(--accent2)">${Math.round(q)}°</div><div class="muted">from North</div></div>
    <div class="compass"><div class="dial" id="dial">
      ${labs.map(([l, x, y]) => `<span class="lab" style="left:${x}%;top:${y}%;${l === 'N' ? 'color:#a4b5aa;font-weight:600' : ''}">${l}</span>`).join('')}
      <svg viewBox="0 0 300 300" style="position:absolute;inset:0;width:100%;height:100%" aria-hidden="true">
        <circle cx="150" cy="150" r="118" fill="none" stroke="#1f1f1f" stroke-dasharray="3 5"/>
        <g transform="rotate(${q} 150 150)"><path d="M150 52L160 150L150 160L140 150Z" fill="#4ade80"/><path d="M150 248L160 150L150 140L140 150Z" fill="#2a2a2a"/>
        <rect x="139" y="26" width="22" height="20" rx="2" fill="#060e09" stroke="#b8975a" stroke-width="1.5"/><path d="M139 33H161" stroke="#b8975a" stroke-width="2"/></g>
        <circle cx="150" cy="150" r="6" fill="#000" stroke="#555" stroke-width="1.5"/></svg></div>
      <svg viewBox="0 0 300 300" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none" aria-hidden="true"><path d="M150 0L158 14H142Z" fill="#a4b5aa"/></svg></div>
    <div id="qs" class="muted" style="text-align:center">Tap below, lay your phone flat, and turn until the gold Kaaba is at the top marker.</div>
    <button class="btn pri" id="start">Start compass</button></div>${navBar()}`;
  let lastOk = false;
  const onOri = e => {
    let h = e.webkitCompassHeading != null ? e.webkitCompassHeading : (e.absolute && e.alpha != null ? 360 - e.alpha : null);
    if (h == null || !$('#dial')) return;
    $('#dial').style.transform = `rotate(${-h}deg)`;
    const diff = Math.abs(((q - h + 540) % 360) - 180), ok = diff < 5;
    $('#qs').textContent = ok ? 'You are facing the Qibla' : `Turn ${((q - h + 360) % 360) < 180 ? 'right' : 'left'} ${Math.round(diff)}°`;
    $('#qs').style.color = ok ? 'var(--accent2)' : '';
    if (ok && !lastOk) buzz(80); lastOk = ok;
  };
  $('#start').onclick = async () => {
    try { if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) { const r = await DeviceOrientationEvent.requestPermission(); if (r !== 'granted') { toast('Compass permission was not given'); return; } } } catch (e) {}
    window.addEventListener('deviceorientationabsolute', onOri); window.addEventListener('deviceorientation', onOri);
    cleanups.push(() => { window.removeEventListener('deviceorientationabsolute', onOri); window.removeEventListener('deviceorientation', onOri); });
    $('#start').style.display = 'none';
  };
};

// ----- quran -----
let PAGES = null;
async function quranIndex() {
  const q = await load('quran');
  if (!PAGES) { PAGES = []; q.forEach(s => s.v.forEach((v, i) => { (PAGES[v[1]] = PAGES[v[1]] || []).push([s.n, i]); })); }
  return q;
}
R.quran = async (tab = 'surah') => {
  const q = await quranIndex(); const last = store.get('lastPage', 0);
  const juzStart = []; q.forEach(s => s.v.forEach((v, i) => { if (!juzStart[v[2]]) juzStart[v[2]] = { page: v[1], s: s.n, a: i + 1 }; }));
  app.innerHTML = `<div class="screen">${hdr('Read Quran')}
    ${last ? `<a class="item now" href="#/p/${last}"><div><div class="t">Continue reading</div><div class="s">Page ${last}</div></div>${I.bookmark.replace('<svg', '<svg width="20" height="20"')}</a>` : ''}
    <div class="seg"><button class="${tab === 'surah' ? 'on' : ''}" onclick="location.replace('#/quran/surah')">Surah</button><button class="${tab === 'juz' ? 'on' : ''}" onclick="location.replace('#/quran/juz')">Juz</button></div>
    ${tab === 'surah' ? `<input class="search" id="qsrch" placeholder="Search surah name or number" autocomplete="off">` : ''}
    <div class="list" id="ql">${tab === 'surah'
      ? q.map(s => `<a class="item" href="#/p/${s.v[0][1]}" data-k="${esc((s.n + ' ' + s.en + ' ' + s.tr + ' ' + s.ar).toLowerCase())}"><span class="n">${s.n}</span><div style="flex:1"><div class="t">${esc(s.en)}</div><div class="s">${esc(s.tr)} · ${s.v.length} ayat</div></div><span class="ar qf">${esc(s.ar.replace(/^سُوْرَةُ\s*/, ''))}</span></a>`).join('')
      : juzStart.slice(1).map((j, i) => `<a class="item" href="#/p/${j.page}"><span class="n">${i + 1}</span><div style="flex:1"><div class="t">Juz ${i + 1}</div><div class="s">${esc(q[j.s - 1].en)} ${j.a} · page ${j.page}</div></div></a>`).join('')}</div>
  </div>${navBar()}`;
  const inp = $('#qsrch'); if (inp) inp.oninput = () => { const v = inp.value.trim().toLowerCase(); document.querySelectorAll('#ql .item').forEach(el => el.style.display = !v || el.dataset.k.includes(v) ? '' : 'none'); };
};
// ----- Qur'an audio (ayah by ayah, needs internet) -----
const RECITERS = [
  // [id, English name, Arabic name, everyayah folder (old), mp3quran timing id, full-surah folder]
  ['maher', 'Maher al-Muaiqly', 'ماهر المعيقلي', 'MaherAlMuaiqly128kbps', 133, 'maher-muaiqly/r3'],
  ['dossari', 'Yasser ad-Dossari', 'ياسر الدوسري', 'Yasser_Ad-Dussary_128kbps', 92, 'yasser-dosari/r1'],
  ['sudais', 'Abdur-Rahman as-Sudais', 'عبد الرحمن السديس', 'Abdurrahmaan_As-Sudais_192kbps', 54, 'abdulrahman-sudais/r1'],
  ['juhani', 'Abdullah Awad al-Juhani', 'عبد الله عواد الجهني', 'Abdullaah_3awwaad_Al-Juhaynee_128kbps', 62, 'abdullah-juhani/r1'],
];
const AU = Object.assign({ rec: 'maher', range: 'page', n: 10, rangeRep: 1, ayaRep: 1, delay: 0, speed: 1, pFrom: 1, pTo: 1, sur: 1, aFrom: 1, aTo: 7 }, store.get('audio', {}));
const TRS = [['off', 'Hide'], ['en.sahih', 'Saheeh International'], ['en.pickthall', 'Pickthall (1930)']];
if (!AU.tr) AU.tr = 'off';
// The whole translation is downloaded once (about 1 MB) and kept on the phone, so it works offline after that.
async function fullTr(ed) {
  const k = 'trall_' + ed; let all = store.get(k, null); if (all) return all;
  const r = await fetch(`https://api.alquran.cloud/v1/quran/${ed}`); if (!r.ok) throw new Error('fetch');
  const j = await r.json(); all = j.data.surahs.map(su => su.ayahs.map(a => a.text));
  store.set(k, all); Object.keys(localStorage).filter(x => x.startsWith('dk_tr_' + ed + '_')).forEach(x => localStorage.removeItem(x));
  return all;
}
async function loadTr(page) {
  const all = await fullTr(AU.tr);
  return PAGES[page].map(([s, i]) => [s, i + 1, all[s - 1][i]]);
}
async function showTr(page) {
  const box = $('#trs'); if (!box) return;
  try {
    const rows = await loadTr(page); if (!$('#trs')) return;
    box.innerHTML = `<div class="lbl">TRANSLATION · ${esc((TRS.find(t => t[0] === AU.tr) || TRS[1])[1])}</div>` + rows.map(([s, a, t]) => `<div class="tri" data-v="${s}:${a - 1}"><span class="trn">${s}:${a}</span><span>${esc(t)}</span></div>`).join('') + `<p class="muted" style="font-size:11px;margin:4px 0 0">Translation from the Tanzil project (tanzil.net), via alquran.cloud. Saved on your phone, so it works offline.</p>`;
    plMark();
  } catch (e) { box.innerHTML = '<p class="muted">The translation downloads once the first time you turn it on, so it needs internet that one time. It will appear when the app is online.</p>'; }
}
const CUSTOM = () => AU.range === 'pages' || AU.range === 'ayahs';
const saveAU = () => store.set('audio', AU);
const p3 = n => String(n).padStart(3, '0');
const ayaUrl = (s, a) => `https://everyayah.com/data/${(RECITERS.find(r => r[0] === AU.rec) || RECITERS[0])[3]}/${p3(s)}${p3(a)}.mp3`;
const PL = { els: [], el: null, queue: [], pos: 0, rep: 0, rrep: 0, playing: false, cur: null, t: null, qi: null, T: null, busy: false };
function plQueue(s, i, q) {
  const out = [];
  if (AU.range === 'pages') { const a = Math.min(AU.pFrom, AU.pTo), b = Math.max(AU.pFrom, AU.pTo); for (let pg = a; pg <= b; pg++) out.push(...PAGES[pg]); return out; }
  if (AU.range === 'ayahs') { const n = q[AU.sur - 1].v.length, a = Math.max(1, Math.min(AU.aFrom, n)), b = Math.max(a, Math.min(AU.aTo, n)); for (let k = a; k <= b; k++) out.push([AU.sur, k - 1]); return out; }
  const pageOf = (s, i) => q[s - 1].v[i][1], startPage = pageOf(s, i);
  let cs = s, ci = i;
  while (cs <= 114) {
    if (AU.range === 'page' && pageOf(cs, ci) !== startPage) break;
    if (AU.range === 'surah' && cs !== s) break;
    if (AU.range === 'n' && out.length >= AU.n) break;
    out.push([cs, ci]);
    ci++; if (ci >= q[cs - 1].v.length) { cs++; ci = 0; }
  }
  return out;
}
// The Qur'an plays from each sheikh's full-surah recording (mp3quran.net), exactly as he recited it,
// with ayah timings used to highlight, start from any ayah, repeat and stop. When the next ayah
// follows on, the recording simply keeps going, so the recitation flows with no added pauses.
// iPhones only allow audio that starts inside the tap itself, so the players are created and
// started (with a tiny silent sound) straight away, before anything is awaited.
const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
const recNow = () => RECITERS.find(r => r[0] === AU.rec) || RECITERS[0];
const surahUrl = s => `https://cdn.mp3quran.net/audio/${recNow()[5]}/${p3(s)}.mp3`;
async function timings(s) {
  const key = 'tm_' + AU.rec + '_' + s; let t = store.get(key, null);
  if (!t) {
    const j = await fetch(`https://mp3quran.net/api/v3/ayat_timing?surah=${s}&read=${recNow()[4]}`).then(r => r.json());
    t = []; j.filter(x => x.ayah >= 1).forEach(x => { t[x.ayah - 1] = [x.start_time, x.end_time]; });
    store.set(key, t);
  }
  return t;
}
function plMakeEl() {
  const el = new Audio(); el.preload = 'auto'; el.setAttribute('playsinline', '');
  el.addEventListener('ended', () => { if (el === PL.el && PL.playing) plAyahEnd(true); });
  el.addEventListener('timeupdate', () => { if (el === PL.el) plWatch(); });
  el.addEventListener('error', () => { if (el === PL.el && el.src && !el.src.startsWith('data:')) { toast('Audio needs an internet connection'); plStop(); } });
  return el;
}
function plUnlock() {
  if (!PL.els.length) { PL.els = [plMakeEl(), plMakeEl()]; PL.el = PL.els[0]; }
  if (!PL.unlocked) { PL.els.forEach(el => { try { el.src = SILENT; const p = el.play(); if (p) p.catch(() => {}); } catch (e) {} }); PL.unlocked = true; }
}
document.addEventListener('click', e => { if (e.target.closest('#play, .aya-b, #rgo, #aostart, #plp')) plUnlock(); }, true);
const elSurah = el => el.dataset.s ? +el.dataset.s : 0;
function loadSurah(el, s) { if (elSurah(el) !== s) { el.src = surahUrl(s); el.dataset.s = s; el.load(); } }
function seekWhenReady(el, ms) {
  return new Promise(res => {
    const go = () => { try { el.currentTime = ms / 1000; } catch (e) {} res(); };
    if (el.readyState >= 1) go(); else el.addEventListener('loadedmetadata', go, { once: true });
  });
}
async function plStart(s, i) {
  plUnlock();
  const q = await quranIndex(); PL.qi = q;
  PL.queue = plQueue(s, i, q); PL.pos = 0; PL.rep = 0; PL.rrep = 0; PL.playing = true; PL.busy = false;
  PL.els.forEach(el => { el.pause(); });
  await plJump(true);
}
// Jump to the ayah at PL.pos (switching surah file if needed) and play
async function plJump(fromRangeStart) {
  const [s, i] = PL.queue[PL.pos];
  PL.busy = true;
  let T; try { T = await timings(s); } catch (e) { toast('Audio needs an internet connection'); PL.busy = false; return plStop(); }
  PL.T = T;
  const other = PL.els.find(x => x !== PL.el);
  if (elSurah(PL.el) !== s && elSurah(other) === s) PL.el = other;
  PL.els.forEach(x => { if (x !== PL.el) x.pause(); });
  loadSurah(PL.el, s);
  const withBas = i === 0 && s !== 1 && s !== 9 && PL.rep === 0;
  await seekWhenReady(PL.el, withBas ? 0 : T[i][0]);
  PL.el.playbackRate = AU.speed; PL.el.defaultPlaybackRate = AU.speed;
  if (PL.playing) PL.el.play().catch(() => { toast('Tap play again to start audio'); PL.playing = false; plBar(); });
  PL.busy = false;
  plShow(); plPreload();
}
function plShow() {
  const [s, i] = PL.queue[PL.pos]; PL.cur = [s, i];
  if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: `Surah ${s}, ayah ${i + 1}`, artist: recNow()[1], album: 'Dhikr' });
  plFollow(); plBar();
}
// If the next ayah is in a different surah, start loading that surah in the other player
function plPreload() {
  const nx = PL.queue[PL.pos + 1]; if (!nx || nx[0] === PL.queue[PL.pos][0]) return;
  const other = PL.els.find(x => x !== PL.el); loadSurah(other, nx[0]); timings(nx[0]).catch(() => {});
}
function plMore() {
  if (AU.range !== 'all' || PL.pos + 2 < PL.queue.length || !PL.qi) return;
  const [ls, li] = PL.queue[PL.queue.length - 1], q = PL.qi;
  const ns = li + 1 < q[ls - 1].v.length ? [ls, li + 1] : ls < 114 ? [ls + 1, 0] : null;
  if (ns) PL.queue.push(...plQueue(ns[0], ns[1], q));
}
setInterval(() => { if (PL.playing && PL.el && !PL.el.paused) plWatch(); }, 60);
function plWatch() {
  if (!PL.playing || PL.busy || !PL.T || !PL.queue || !PL.queue[PL.pos]) return;
  const [s, i] = PL.queue[PL.pos];
  if (elSurah(PL.el) !== s || !PL.T[i]) return;
  if (PL.el.currentTime * 1000 >= PL.T[i][1] - 30) plAyahEnd(false);
}
function plAyahEnd(fileEnded) {
  if (PL.busy) return;
  const [s, i] = PL.queue[PL.pos];
  const after = act => { if (AU.delay) { PL.el.pause(); PL.busy = true; clearTimeout(PL.t); PL.t = setTimeout(() => { PL.busy = false; act(); }, AU.delay * 1000); } else act(); };
  if (PL.rep + 1 < AU.ayaRep) { PL.rep++; return after(() => plJump()); }
  PL.rep = 0; plMore();
  if (PL.pos + 1 >= PL.queue.length) {
    if (PL.rrep + 1 < AU.rangeRep) { PL.rrep++; PL.pos = 0; return after(() => plJump(true)); }
    return plStop();
  }
  const [ns, ni] = PL.queue[PL.pos + 1];
  PL.pos++;
  if (ns === s && ni === i + 1 && !AU.delay && !fileEnded) { plShow(); plPreload(); return; } // just keep playing: natural flow
  after(() => plJump());
}
function plToggle() {
  if (!PL.el || !PL.cur) return;
  if (PL.playing) { PL.el.pause(); clearTimeout(PL.t); PL.playing = false; } else { PL.playing = true; PL.busy = false; PL.el.play().catch(() => {}); }
  plBar();
}
function plStop() { PL.els.forEach(el => { el.pause(); }); clearTimeout(PL.t); PL.playing = false; PL.busy = false; PL.cur = null; plBar(); plMark(); }
async function plFollow() {
  if (!PL.cur) return;
  const q = await quranIndex(), pg = q[PL.cur[0] - 1].v[PL.cur[1]][1];
  const m = location.hash.match(/^#\/p\/(\d+)/);
  if (m && +m[1] !== pg) { slideDir = pg > +m[1] ? 'next' : 'prev'; location.replace('#/p/' + pg); return; }
  plMark();
}
function plMark() {
  document.querySelectorAll('.vs.play,.tri.play').forEach(x => x.classList.remove('play'));
  if (!PL.cur) return;
  const tr = document.querySelector(`.tri[data-v="${PL.cur[0]}:${PL.cur[1]}"]`); if (tr) tr.classList.add('play');
  const v = document.querySelector(`.vs[data-v="${PL.cur[0]}:${PL.cur[1]}"]`);
  if (v) { v.classList.add('play'); const r = v.getBoundingClientRect(); if (r.top < 80 || r.bottom > innerHeight - 170) v.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
}
function plBar() {
  const tp = $('#play'); if (tp) { tp.innerHTML = PL.playing ? '❚❚' : '▶'; tp.classList.toggle('on', PL.playing); }
  let b = $('#player');
  const onPage = /^#\/p\//.test(location.hash);
  if (!PL.cur || !onPage) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('div'); b.id = 'player'; document.body.appendChild(b); }
  const r = RECITERS.find(x => x[0] === AU.rec) || RECITERS[0];
  b.innerHTML = `<button class="circ pp" id="plp" aria-label="${PL.playing ? 'Pause' : 'Play'}">${PL.playing ? '❚❚' : '▶'}</button>
    <div class="pinfo"><b>Surah ${PL.cur[0]} · Ayah ${PL.cur[1] + 1}</b><small>${esc(r[1])}${AU.speed !== 1 ? ' · ' + AU.speed + 'x' : ''}${AU.rangeRep > 1 ? ` · round ${PL.rrep + 1}/${AU.rangeRep}` : ''}${AU.ayaRep > 1 ? ` · ${PL.rep + 1}/${AU.ayaRep}` : ''}</small></div>
    <a class="circ" href="#/audio" aria-label="Audio options">${I.gear}</a><button class="circ" id="plx" aria-label="Stop">✕</button>`;
  $('#plp').onclick = plToggle; $('#plx').onclick = plStop;
}
R.audio = async () => {
  await quranIndex(); D.quran = D.quran || (await load('quran'));
  const step = (k, label, sub, val, vals) => `<div class="card ao"><div class="aorow"><div><div class="t">${label}</div><div class="s">${sub}</div></div><b>${val}</b></div>
    <div class="aobtns"><button class="btn" data-k="${k}" data-d="-1" ${vals.indexOf(AU[k]) <= 0 ? 'disabled' : ''}>−</button><button class="btn" data-k="${k}" data-d="1" ${vals.indexOf(AU[k]) >= vals.length - 1 ? 'disabled' : ''}>+</button></div></div>`;
  const RANGE = [['page', 'This page'], ['surah', 'Whole surah'], ['n', 'Set number of ayahs'], ['all', 'Keep going'], ['pages', 'Pick pages'], ['ayahs', 'Pick ayahs']];
  const qq = D.quran || [];
  app.innerHTML = `<div class="screen">${hdr('Audio Options', undefined, store.get('lastPage', 0) ? '#/p/' + store.get('lastPage', 1) : '#/quran')}
    <div class="lbl" style="margin:4px 0 0">RECITER</div>
    <div class="list">${RECITERS.map(r => `<button class="item ${AU.rec === r[0] ? 'now' : ''}" data-rec="${r[0]}"><span class="n">${AU.rec === r[0] ? '✓' : ''}</span><div style="flex:1;text-align:left"><div class="t">${r[1]}</div></div><span class="ar" style="font-size:18px">${r[2]}</span></button>`).join('')}</div>
    <div class="lbl" style="margin:4px 0 0">TRANSLATION</div>
    <div class="seg" style="flex-wrap:wrap">${TRS.map(([k, t]) => `<button data-tr="${k}" class="${AU.tr === k ? 'on' : ''}">${t}</button>`).join('')}</div>
    <div class="lbl" style="margin:4px 0 0">RANGE</div>
    <div class="seg" style="flex-wrap:wrap">${RANGE.map(([k, t]) => `<button data-range="${k}" class="${AU.range === k ? 'on' : ''}">${t}</button>`).join('')}</div>
    ${AU.range === 'n' ? step('n', 'Number of ayahs', 'How many ayahs to play from where you start', AU.n + ' ayahs', AO.n) : ''}
    ${AU.range === 'pages' ? `<div class="card ao"><div class="t" style="font-weight:600;color:var(--hi)">Repeat these pages</div>
      <div class="row"><label class="fld">From page<input class="small" id="pf" type="number" inputmode="numeric" min="1" max="604" value="${AU.pFrom}"></label><label class="fld">To page<input class="small" id="pt" type="number" inputmode="numeric" min="1" max="604" value="${AU.pTo}"></label></div><div class="err" id="perr"></div></div>` : ''}
    ${AU.range === 'ayahs' ? `<div class="card ao"><div class="t" style="font-weight:600;color:var(--hi)">Repeat these ayahs</div>
      <label class="fld">Surah<select class="small" id="sur">${qq.map(x => `<option value="${x.n}" ${x.n === AU.sur ? 'selected' : ''}>${x.n}. ${esc(x.en)} (${x.v.length} ayahs)</option>`).join('')}</select></label>
      <div class="row"><label class="fld">From ayah<input class="small" id="af" type="number" inputmode="numeric" min="1" value="${AU.aFrom}"></label><label class="fld">To ayah<input class="small" id="at" type="number" inputmode="numeric" min="1" value="${AU.aTo}"></label></div><div class="err" id="aerr"></div></div>` : ''}
    ${step('rangeRep', 'Range repeat', 'Play the whole range this many times', AU.rangeRep + (AU.rangeRep === 1 ? ' time' : ' times'), AO.rangeRep)}
    ${step('ayaRep', 'Ayah repeat', 'Repeat every ayah this many times', AU.ayaRep + (AU.ayaRep === 1 ? ' time' : ' times'), AO.ayaRep)}
    ${step('delay', 'Pause between ayahs', 'A short gap after each ayah', AU.delay ? AU.delay + ' sec' : 'Continuous', AO.delay)}
    ${step('speed', 'Playback speed', 'How fast the recitation plays', AU.speed.toFixed(2).replace(/0$/, '') + 'x', AO.speed)}
    ${CUSTOM() ? '<button class="btn pri" id="aostart">▶ Start repeating</button>' : ''}
    <button class="btn" id="aodef">Reset to default</button>
    <p class="muted">Tap the play button on any Qur'an page, or tap an ayah number to start from that ayah. Audio streams each sheikh's full-surah recording from mp3quran.net, so it needs internet. Maher al-Muaiqly's recording here is his mujawwad (melodic) one.</p></div>${navBar('settings')}`;
  document.querySelectorAll('[data-rec]').forEach(b => b.onclick = () => { AU.rec = b.dataset.rec; saveAU(); PL.els.forEach(el => el.dataset.s = ''); route(); });
  document.querySelectorAll('[data-tr]').forEach(b => b.onclick = () => { AU.tr = b.dataset.tr; saveAU(); route(); });
  document.querySelectorAll('[data-range]').forEach(b => b.onclick = () => { AU.range = b.dataset.range; saveAU(); route(); });
  document.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k, v = AO[k], j = Math.max(0, Math.min(v.length - 1, v.indexOf(AU[k]) + +b.dataset.d)); AU[k] = v[j]; saveAU(); if (k === 'speed') PL.els.forEach(x => x.playbackRate = AU.speed); route(); });
  const num = (id, lo, hi) => { const v = parseInt($(id).value, 10); return isNaN(v) || v < lo || v > hi ? null : v; };
  const savePages = () => { const a = num('#pf', 1, 604), b = num('#pt', 1, 604); $('#perr').textContent = a && b ? '' : 'Enter pages from 1 to 604'; if (a && b) { AU.pFrom = Math.min(a, b); AU.pTo = Math.max(a, b); saveAU(); } return !!(a && b); };
  const saveAyahs = () => { AU.sur = +$('#sur').value; const n = qq[AU.sur - 1].v.length, a = num('#af', 1, n), b = num('#at', 1, n); $('#aerr').textContent = a && b ? '' : `This surah has ${n} ayahs. Enter numbers from 1 to ${n}`; if (a && b) { AU.aFrom = Math.min(a, b); AU.aTo = Math.max(a, b); saveAU(); } return !!(a && b); };
  if ($('#pf')) ['#pf', '#pt'].forEach(id => $(id).onchange = savePages);
  if ($('#sur')) { $('#sur').onchange = () => { AU.sur = +$('#sur').value; AU.aFrom = 1; AU.aTo = qq[AU.sur - 1].v.length; saveAU(); route(); }; ['#af', '#at'].forEach(id => $(id).onchange = saveAyahs); }
  if ($('#aostart')) $('#aostart').onclick = async () => {
    if (AU.range === 'pages' ? !savePages() : !saveAyahs()) return;
    const q = await quranIndex(), first = plQueue(0, 0, q)[0];
    location.hash = '#/p/' + q[first[0] - 1].v[first[1]][1]; setTimeout(() => plStart(first[0], first[1]), 400);
  };
  $('#aodef').onclick = () => { Object.assign(AU, { range: 'page', n: 10, rangeRep: 1, ayaRep: 1, delay: 0, speed: 1 }); saveAU(); route(); };
};
const AO = { n: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20, 25, 30, 40, 50], rangeRep: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 20, 30, 40, 50], ayaRep: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 20], delay: [0, 1, 2, 3, 4, 5, 6, 8, 10, 15, 20], speed: [0.5, 0.75, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2] };

// ----- tap a word in the Qur'an -----
const PRE_EN = { 'و': ['وَ', 'and'], 'ف': ['فَ', 'so, then'], 'ب': ['بِ', 'with, by, in'], 'ل': ['لِ', 'for, to'], 'ك': ['كَ', 'like'], 'ال': ['ٱلْ', 'the'], 'لل': ['لِلْ', 'for the'] };
const SUF_EN = { 'ه': ['ـهُ', 'him, his, it'], 'ها': ['ـهَا', 'her, it'], 'هم': ['ـهُمْ', 'them, their'], 'هما': ['ـهُمَا', 'them two'], 'هن': ['ـهُنَّ', 'them (women)'], 'ك': ['ـكَ', 'you, your'], 'كم': ['ـكُمْ', 'you all, your'], 'كما': ['ـكُمَا', 'you two'], 'كن': ['ـكُنَّ', 'you (women)'], 'نا': ['ـنَا', 'we, us, our'], 'ي': ['ـي', 'me, my'], 'ني': ['ـنِي', 'me'] };
const wnorm = w => w.replace(/[ً-ٰٟۖ-ۭـࣰ-ࣿ]/g, '').replace(/[ٱآأإ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[ؤئ]/g, 'ء').replace(/[^ء-ي]/g, '');
function wordLook(map, n) {
  if (map[n]) return map[n];
  const pres = ['', 'و', 'ف'], mids = ['', 'ب', 'ل', 'ك', 'ال', 'لل', 'بال', 'كال'];
  for (const a of pres) for (const b of mids) {
    const p = a + b; if (p && !n.startsWith(p)) continue;
    const rest = n.slice(p.length);
    for (const s of ['', ...Object.keys(SUF_EN).sort((x, y) => y.length - x.length)]) {
      if (s && !rest.endsWith(s)) continue;
      const core = s ? rest.slice(0, -s.length) : rest;
      if (core.length < 2 || !map[core]) continue;
      const pc = [a, b === 'بال' ? 'ب+ال' : b === 'كال' ? 'ك+ال' : b].filter(Boolean).join('+');
      return [map[core][0], pc, s];
    }
  }
  return null;
}
async function wordSheet(el) {
  document.querySelectorAll('.qw.on').forEach(x => x.classList.remove('on')); el.classList.add('on');
  const [map, cards] = await Promise.all([load('words'), load('cards')]);
  const raw = el.textContent, hit = wordLook(map, wnorm(raw));
  let body;
  if (!hit) body = `<p class="muted" style="margin:0">This word isn't in the 354-word list yet. The list covers the most common words, about 82% of the Qur'an.</p>`;
  else {
    const c = cards.words[hit[0]], parts = [];
    (hit[1] || '').split('+').filter(Boolean).forEach(p => PRE_EN[p] && parts.push(PRE_EN[p]));
    parts.push([c.ar.split(' / ')[0], c.en.split(';')[0]]);
    if (hit[2] && SUF_EN[hit[2]]) parts.push(SUF_EN[hit[2]]);
    body = `${parts.length > 1 ? `<div class="wparts">${parts.map(([a, e]) => `<div class="wp"><span class="ar qf">${esc(a)}</span><small>${esc(e)}</small></div>`).join('<span class="wplus">+</span>')}</div>` : ''}
      <div class="wcard"><span class="ar qf" style="font-size:30px">${esc(c.ar)}</span><b>${esc(c.en)}</b><small>About ${c.n.toLocaleString()} times in the Qur'an · Set ${Math.floor(hit[0] / 20) + 1}</small></div>
      <button class="btn" id="wgo">Practise this word</button>`;
  }
  let sh = $('#wsheet'); if (!sh) { sh = document.createElement('div'); sh.id = 'wsheet'; document.body.appendChild(sh); }
  sh.innerHTML = `<div class="wbg"></div><div class="wbox"><div class="wgrab"></div><div class="wtop"><span class="ar qf" style="font-size:38px;color:var(--hi)">${esc(raw)}</span><button class="circ" id="wx" aria-label="Close">✕</button></div>${body}</div>`;
  sh.classList.add('show');
  const close = () => { sh.classList.remove('show'); el.classList.remove('on'); };
  sh.querySelector('.wbg').onclick = close; $('#wx').onclick = close;
  const go = $('#wgo'); if (go) go.onclick = () => { const i = hit[0], s = Math.floor(i / 20); store.set('set_w80', s); const o = store.get('order_w80_' + s, null); store.set('pos_w80_' + s, o ? Math.max(0, o.indexOf(i)) : i - s * 20); close(); location.hash = '#/cards/words'; };
}

// quick repeat picker on a Qur'an page
function repeatSheet(page, refs, q) {
  const surs = [...new Set(refs.map(r => r[0]))];
  const pageAy = sn => refs.filter(r => r[0] === sn).map(r => r[1] + 1);
  if (AU.range !== 'ayahs' || !surs.includes(AU.sur)) { AU.sur = surs[0]; const a = pageAy(AU.sur); AU.aFrom = a[0]; AU.aTo = a[a.length - 1]; }
  let sh = $('#rsheet'); if (!sh) { sh = document.createElement('div'); sh.id = 'rsheet'; sh.className = 'sheet'; document.body.appendChild(sh); }
  const marked = store.get('marks', []).includes(page);
  const mini = (k, label, vals) => `<div class="mrow"><span>${label}</span><div class="mstep"><button data-k="${k}" data-d="-1" aria-label="Less">−</button><b>${k === 'delay' ? (AU[k] ? AU[k] + 's' : 'None') : k === 'speed' ? AU[k] + 'x' : AU[k] + '×'}</b><button data-k="${k}" data-d="1" aria-label="More">+</button></div></div>`;
  const opts = [['page', 'This page'], ['ayahs', 'Pick ayahs'], ['surah', 'Whole surah'], ['pages', 'Pick pages'], ['all', 'Keep going']];
  const draw = () => {
    const n = q[AU.sur - 1].v.length;
    sh.innerHTML = `<div class="sbg"></div><div class="sbox"><div class="wgrab"></div>
      <div class="stop"><b>Repeat</b><button class="circ" id="rx" aria-label="Close">✕</button></div>
      <div class="seg" style="flex-wrap:wrap">${opts.map(([k, t]) => `<button data-r="${k}" class="${AU.range === k ? 'on' : ''}">${t}</button>`).join('')}</div>
      ${AU.range === 'ayahs' ? `<div class="row">${surs.length > 1 ? `<label class="fld">Surah<select class="small" id="rs">${surs.map(x => `<option value="${x}" ${x === AU.sur ? 'selected' : ''}>${esc(q[x - 1].en)}</option>`).join('')}</select></label>` : ''}<label class="fld">From ayah<input class="small" id="ra" type="number" inputmode="numeric" min="1" max="${n}" value="${AU.aFrom}"></label><label class="fld">To ayah<input class="small" id="rb" type="number" inputmode="numeric" min="1" max="${n}" value="${AU.aTo}"></label></div>` : ''}
      ${AU.range === 'pages' ? `<div class="row"><label class="fld">From page<input class="small" id="ra" type="number" inputmode="numeric" min="1" max="604" value="${AU.pFrom}"></label><label class="fld">To page<input class="small" id="rb" type="number" inputmode="numeric" min="1" max="604" value="${AU.pTo}"></label></div>` : ''}
      <div class="err" id="rerr"></div>
      ${mini('ayaRep', 'Repeat each ayah', AO.ayaRep)}${mini('rangeRep', 'Repeat the whole range', AO.rangeRep)}${mini('delay', 'Pause between ayahs', AO.delay)}${mini('speed', 'Speed', AO.speed)}
      <label class="fld">Reciter<select class="small" id="rr">${RECITERS.map(r => `<option value="${r[0]}" ${AU.rec === r[0] ? 'selected' : ''}>${r[1]}</option>`).join('')}</select></label>
      <label class="fld">Translation<select class="small" id="rt">${TRS.map(t => `<option value="${t[0]}" ${AU.tr === t[0] ? 'selected' : ''}>${t[1]}</option>`).join('')}</select></label>
      <button class="btn pri" id="rgo">▶ Play</button>
      <div class="row"><button class="btn" id="rmk" style="flex:1">${marked ? I.bookmarkF + ' Bookmarked' : I.bookmark + ' Bookmark page'}</button><a class="btn" href="#/audio" style="flex:1">More options</a></div></div>`;
    requestAnimationFrame(() => sh.classList.add('show'));
    const close = () => sh.classList.remove('show');
    sh.querySelector('.sbg').onclick = close; $('#rx').onclick = close;
    sh.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { readFields(); AU.range = b.dataset.r; if (AU.range === 'pages' && AU.pFrom === 1 && AU.pTo === 1) AU.pFrom = AU.pTo = page; saveAU(); draw(); });
    sh.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { readFields(); const k = b.dataset.k, v = AO[k], j = Math.max(0, Math.min(v.length - 1, v.indexOf(AU[k]) + +b.dataset.d)); AU[k] = v[j]; saveAU(); if (k === 'speed') PL.els.forEach(x => x.playbackRate = AU.speed); draw(); });
    $('#rr').onchange = () => { AU.rec = $('#rr').value; saveAU(); PL.els.forEach(el => el.dataset.s = ''); };
    $('#rt').onchange = () => { AU.tr = $('#rt').value; saveAU(); const y = scrollY; route().then(() => scrollTo(0, y)); };
    if ($('#rs')) $('#rs').onchange = () => { AU.sur = +$('#rs').value; const a = pageAy(AU.sur); AU.aFrom = a[0]; AU.aTo = a[a.length - 1]; saveAU(); draw(); };
    $('#rmk').onclick = () => { let m = store.get('marks', []); m = m.includes(page) ? m.filter(x => x !== page) : m.concat(page); store.set('marks', m); toast(m.includes(page) ? 'Page bookmarked' : 'Bookmark removed'); close(); };
    $('#rgo').onclick = async () => {
      if (!readFields(true)) return;
      saveAU(); close();
      const list = plQueue(refs[0][0], refs[0][1], q), first = list[0];
      if (AU.range === 'page' || AU.range === 'surah' || AU.range === 'all') return plStart(refs[0][0], refs[0][1]);
      const pg = q[first[0] - 1].v[first[1]][1];
      if (pg !== page) { location.hash = '#/p/' + pg; setTimeout(() => plStart(first[0], first[1]), 400); } else plStart(first[0], first[1]);
      const rp = $('#rp'); if (rp) rp.classList.add('on');
    };
  };
  const readFields = strict => {
    const a = $('#ra'), b = $('#rb'); if (!a) return true;
    const hi = AU.range === 'pages' ? 604 : q[AU.sur - 1].v.length, x = parseInt(a.value, 10), y = parseInt(b.value, 10);
    const ok = x >= 1 && x <= hi && y >= 1 && y <= hi;
    if (!ok) { if (strict) $('#rerr').textContent = AU.range === 'pages' ? 'Enter pages from 1 to 604' : `Enter ayahs from 1 to ${hi}`; return false; }
    if (AU.range === 'pages') { AU.pFrom = Math.min(x, y); AU.pTo = Math.max(x, y); } else { AU.aFrom = Math.min(x, y); AU.aTo = Math.max(x, y); }
    return true;
  };
  draw();
}

R.p = async page => {
  const q = await quranIndex(); page = Math.min(604, Math.max(1, +page || 1));
  store.set('lastPage', page);
  const refs = PAGES[page]; const [fs, fi] = refs[0]; const fv = q[fs - 1].v[fi];
  const marks = store.get('marks', []); const marked = marks.includes(page);
  let html = '', open = false;
  refs.forEach(([s, i]) => {
    const v = q[s - 1].v[i];
    if (i === 0) {
      if (open) { html += '</p>'; open = false; }
      html += `<div class="sh ar qf" style="text-align:center">سُورَةُ ${esc(q[s - 1].ar.replace(/^سُوْرَةُ\s*/, ''))}</div>`;
      if (s !== 1 && s !== 9) html += `<div class="bas ar qf" style="text-align:center">بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ</div>`;
    }
    if (!open) { html += '<p class="page qf">'; open = true; }
    html += `<span class="vs" data-v="${s}:${i}">${v[0].split(' ').map(w => `<span class="qw">${esc(w)}</span>`).join(' ')} <button class="aya-b" data-s="${s}" data-i="${i}" aria-label="Play from ayah ${i + 1}">${aya(i + 1)}</button></span> `;
  });
  if (open) html += '</p>';
  app.innerHTML = `<div class="screen" id="pg" style="gap:10px">
    <div class="top"><a class="circ" href="#/quran" aria-label="Back">${I.back}</a>
      <a class="rhead" href="#/quran"><span><b>${esc(q[fs - 1].en)}</b><small>Page ${page} | Juz ${fv[2]} | Hizb ${Math.ceil(fv[3] / 4)}</small></span></a>
      <button class="circ ${PL.playing ? 'on' : ''}" id="play" aria-label="Play audio">${PL.playing ? '❚❚' : '▶'}</button>
      <button class="circ ${CUSTOM() || AU.ayaRep > 1 || AU.rangeRep > 1 ? 'on' : ''}" id="rp" aria-label="Repeat options">${I.repeat}</button></div>
    <div>${html}</div>
    ${AU.tr !== 'off' ? `<div class="trs" id="trs"><p class="muted">${store.get('trall_' + AU.tr, null) ? 'Loading…' : 'Downloading the translation (one time only)…'}</p></div>` : ''}
  </div>
  <div class="dock"><div class="inner"><button class="btn pri" id="nx" ${page >= 604 ? 'disabled' : ''}>‹ Next page</button><span class="muted">${page} / 604</span><button class="btn" id="pv" ${page <= 1 ? 'disabled' : ''}>Previous ›</button></div></div>`;
  window.scrollTo(0, 0);
  const go = p => { if (p >= 1 && p <= 604) { slideDir = p > page ? 'next' : 'prev'; location.replace('#/p/' + p); } };
  $('#nx').onclick = () => go(page + 1); $('#pv').onclick = () => go(page - 1);
  swipe($('#pg'), () => go(page - 1), () => go(page + 1)); // Arabic order: swipe right for next page
  $('#play').onclick = () => { if (PL.cur && PL.queue.length) { plToggle(); $('#play').innerHTML = PL.playing ? '❚❚' : '▶'; } else plStart(fs, fi); };
  document.querySelectorAll('.aya-b').forEach(b => b.onclick = () => plStart(+b.dataset.s, +b.dataset.i));
  plBar(); plMark(); if (AU.tr !== 'off') showTr(page);
  $('#rp').onclick = () => repeatSheet(page, refs, q);
  $('#pg').addEventListener('click', e => { const w = e.target.closest('.qw'); if (w) wordSheet(w); });
};

// ----- flashcards -----
// Quran words come in sets of 20 (like pages of a book); Names of Allah run as one deck.
const SET = 20;
const fcKey = kind => kind === 'words' ? 'w80' : kind;
function deck(kind, all) {
  const k = fcKey(kind), learned = new Set(store.get('learned_' + k, []));
  if (kind !== 'words') return { k, learned, ids: all.map((_, i) => i), set: 0, sets: 1 };
  const sets = Math.ceil(all.length / SET);
  let set = store.get('set_' + k, null);
  if (set == null) { set = 0; while (set < sets - 1 && all.slice(set * SET, set * SET + SET).every((_, j) => learned.has(set * SET + j))) set++; }
  set = Math.max(0, Math.min(sets - 1, set));
  const ids = []; for (let i = set * SET; i < Math.min(all.length, set * SET + SET); i++) ids.push(i);
  return { k, learned, ids, set, sets };
}
R.cards = async kind => {
  const all = (await load('cards'))[kind]; const title = kind === 'words' ? 'Quran Words' : 'Names of Allah';
  const { k, learned, ids, set, sets } = deck(kind, all);
  const ok = 'order_' + k + (kind === 'words' ? '_' + set : ''), pk = 'pos_' + k + (kind === 'words' ? '_' + set : '');
  let order = store.get(ok, null);
  if (!order || order.length !== ids.length || order.some(i => !ids.includes(i))) { order = ids.slice(); store.set(ok, order); }
  let pos = store.get(pk, 0) % order.length, shown = false;
  const goSet = d => { store.set('set_' + k, set + d); R.cards(kind); };
  const draw = () => {
    const i = order[pos], c = all[i], inSet = ids.filter(j => learned.has(j)).length;
    app.innerHTML = `<div class="screen" id="fc">${hdr(title, `<a class="circ" href="#/cl/${kind}" aria-label="All cards">${I.list}</a>`)}
      ${kind === 'words' ? `<div class="setbar"><button class="circ" id="sp" aria-label="Previous set" ${set === 0 ? 'disabled' : ''}>${I.back}</button><div class="setmid"><b>Set ${set + 1} of ${sets}</b><span>${inSet} of ${ids.length} learned · ${learned.size} / ${all.length} total</span></div><button class="circ flip-x" id="sn" aria-label="Next set" ${set === sets - 1 ? 'disabled' : ''}>${I.back}</button></div>
        <div class="prog"><i style="width:${inSet / ids.length * 100}%"></i></div>`
      : `<div><div class="pos" style="margin-bottom:6px"><span>Learned</span><span>${learned.size} / ${all.length}</span></div><div class="prog"><i style="width:${learned.size / all.length * 100}%"></i></div></div>`}
      <button class="flash" id="flip">
        <span class="ar w" style="text-align:center;${kind === 'names' ? 'font-size:56px' : c.ar.length > 14 ? 'font-size:40px' : c.ar.length > 8 ? 'font-size:50px' : ''}">${esc(c.ar)}</span>
        ${c.tr ? `<span style="font-size:16px;color:var(--body)">${esc(c.tr)}</span>` : ''}
        ${shown ? `<span class="m">${esc(c.en)}</span>${c.ref ? `<span class="h">${esc(c.ref)}</span>` : ''}${c.n ? `<span class="h">About ${c.n.toLocaleString()} times in the Qur'an</span>` : ''}` : '<span class="h">Tap to show the meaning</span>'}
        ${learned.has(i) ? '<span class="pill">LEARNED</span>' : ''}
      </button>
      <div class="pos"><span>Card ${pos + 1} of ${order.length}</span><span>${kind === 'words' && inSet === ids.length && set < sets - 1 ? '<button class="linkbtn" id="nx">Set done · next set ›</button>' : ''}</span></div>
      <div class="row"><button class="btn" id="again" style="flex:1">Again</button><button class="btn pri" id="got" style="flex:1">Got it</button></div></div>`;
    $('#flip').onclick = () => { shown = !shown; draw(); };
    const next = () => { pos = (pos + 1) % order.length; store.set(pk, pos); shown = false; draw(); };
    $('#got').onclick = () => { learned.add(i); store.set('learned_' + k, [...learned]); buzz(); next(); };
    $('#again').onclick = () => { learned.delete(i); store.set('learned_' + k, [...learned]); const j = order.splice(pos, 1)[0]; order.splice(Math.min(order.length, pos + 4), 0, j); store.set(ok, order); shown = false; draw(); };
    if (kind === 'words') { $('#sp').onclick = () => goSet(-1); $('#sn').onclick = () => goSet(1); const nx = $('#nx'); if (nx) nx.onclick = () => goSet(1); }
    swipe($('#fc'), next, () => { pos = (pos - 1 + order.length) % order.length; store.set(pk, pos); shown = false; draw(); });
  };
  draw();
};
R.cl = async kind => {
  const all = (await load('cards'))[kind]; const { k, learned } = deck(kind, all);
  const row = (c, i) => `<button class="item ${learned.has(i) ? 'now' : ''}" data-i="${i}"><span class="n">${learned.has(i) ? '✓' : i + 1}</span><div style="flex:1"><div class="t">${esc(c.en)}</div>${c.tr ? `<div class="s">${esc(c.tr)}${c.ref ? ' · ' + esc(c.ref) : ''}</div>` : ''}</div><span class="ar" style="font-size:22px">${esc(c.ar)}</span></button>`;
  let body;
  if (kind === 'words') {
    body = '';
    for (let s = 0; s * SET < all.length; s++) {
      const part = all.slice(s * SET, s * SET + SET), done = part.filter((_, j) => learned.has(s * SET + j)).length;
      body += `<div class="sethead"><span>Set ${s + 1}</span><span>${done} / ${part.length}</span></div><div class="list">${part.map((c, j) => row(c, s * SET + j)).join('')}</div>`;
    }
  } else body = `<div class="list">${all.map(row).join('')}</div>`;
  app.innerHTML = `<div class="screen">${hdr(kind === 'words' ? 'All Quran Words' : 'All Names of Allah', undefined, '#/cards/' + kind)}
    ${kind === 'names' ? '<p class="muted" style="margin:0">Each name is taken from the Qur\'an or a sahih hadith, with its source.</p>' : `<p class="muted" style="margin:0">The ${all.length} most common words in the Qur'an, most frequent first. Together they make up about 82% of all the words you recite.</p>`}
    ${body}</div>`;
  document.querySelectorAll('[data-i]').forEach(b => b.onclick = () => {
    const i = +b.dataset.i;
    if (kind === 'words') { const s = Math.floor(i / SET); store.set('set_' + k, s); const o = store.get('order_' + k + '_' + s, null); store.set('pos_' + k + '_' + s, o ? Math.max(0, o.indexOf(i)) : i - s * SET); }
    else { const o = store.get('order_' + k, all.map((_, j) => j)); store.set('pos_' + k, o.indexOf(i)); }
    location.hash = '#/cards/' + kind;
  });
};

// ----- search -----
R.search = async () => {
  const [q, a, d] = await Promise.all([quranIndex(), load('athkar'), load('duas')]);
  const pool = [];
  Object.keys(SETS).forEach(k => SETS[k].src({ athkar: a, duas: d }).forEach((it, i) => pool.push({ href: `#/r/${k}/${i}`, t: it.title || it.en.slice(0, 80), s: SETS[k].title, k: (it.en + ' ' + it.tr + ' ' + (it.title || '') + ' ' + it.ar).toLowerCase() })));
  q.forEach(s => pool.push({ href: '#/p/' + s.v[0][1], t: 'Surah ' + s.en + ' (' + s.n + ')', s: s.tr, k: (s.n + ' ' + s.en + ' ' + s.tr + ' ' + s.ar).toLowerCase() }));
  app.innerHTML = `<div class="screen"><div class="top"><h1>Search</h1></div><input class="search" id="sq" placeholder="Surah, dhikr or du'a…" autocomplete="off"><div class="list" id="sr"></div></div>${navBar('search')}`;
  const inp = $('#sq'); inp.focus();
  inp.oninput = () => {
    const v = inp.value.trim().toLowerCase();
    $('#sr').innerHTML = v.length < 2 ? '' : pool.filter(p => p.k.includes(v)).slice(0, 40).map(p => `<a class="item" href="${p.href}"><div><div class="t">${esc(p.t)}</div><div class="s">${esc(p.s)}</div></div></a>`).join('') || '<p class="muted">No results.</p>';
  };
};

// ----- settings -----
// ---------- notifications (sent by the Dhikr notification service) ----------
const PUSH_URL = 'PUSH_URL_HERE';
if (!S.notif) S.notif = { on: false, pre: 20, adhan: true, morning: true, evening: true, kahf: true, fast: true };
const pushReady = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const isInstalled = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const u8 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
async function pushSub(create) {
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub && create) {
    const { key } = await fetch(PUSH_URL + '/vapid').then(r => r.json());
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: u8(key) });
  }
  return sub;
}
async function syncPush() {
  if (PUSH_URL.includes('HERE') || !S.notif.on || !S.loc || !pushReady()) return;
  try {
    const sub = await pushSub(false); if (!sub) return;
    const N = S.notif;
    await fetch(PUSH_URL + '/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sub: sub.toJSON(), lat: S.loc.lat, lng: S.loc.lng, tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
      prefs: { pre: N.pre, adhan: N.adhan, morning: N.morning, evening: N.evening, kahf: N.kahf, fast: N.fast } }) });
  } catch (e) { console.warn('push sync', e); }
}
async function notifOn() {
  if (!pushReady() || !isInstalled()) { toast('Add Dhikr to your Home Screen first, then open it from there'); return false; }
  if (!S.loc) { toast('Set your location first, so the times are right'); return false; }
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') { toast('Notifications are off for Dhikr in your iPhone Settings'); return false; }
  try { await pushSub(true); S.notif.on = true; saveS(); await syncPush(); toast('Notifications are on'); return true; }
  catch (e) { toast('Could not turn on notifications. Check your internet and try again'); return false; }
}
async function notifOff() {
  try { const sub = await pushSub(false); if (sub) { await fetch(PUSH_URL + '/unsubscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) }); await sub.unsubscribe(); } } catch (e) {}
  S.notif.on = false; saveS(); toast('Notifications are off');
}

R.settings = () => {
  const sw = (id, on, t, s) => `<button class="set" id="${id}"><div style="text-align:left"><div class="t">${t}</div>${s ? `<div class="s">${s}</div>` : ''}</div><span class="sw ${on ? 'on' : ''}"></span></button>`;
  app.innerHTML = `<div class="screen"><div class="top"><h1>Settings</h1></div>
    <div class="lbl" style="margin:4px 0 0">LOCATION</div>
    <div class="card" style="display:flex;flex-direction:column;gap:10px">
      <div class="muted">${S.loc ? `Saved: ${S.loc.lat}, ${S.loc.lng}` : 'Not set yet'}</div>
      <button class="btn pri" id="gps">${I.pin} Use my current location</button>
      <div class="row"><input class="small" id="lat" placeholder="Latitude" inputmode="decimal" value="${S.loc ? S.loc.lat : ''}"><input class="small" id="lng" placeholder="Longitude" inputmode="decimal" value="${S.loc ? S.loc.lng : ''}"></div>
      <input class="small" id="lname" placeholder="Place name (optional, e.g. Ilford)" value="${esc(S.loc && S.loc.name || '')}">
      <button class="btn" id="saveloc">Save</button></div>
    <div class="muted" style="margin-top:-4px">Or pick a city:</div>
    <div class="seg" style="flex-wrap:wrap">${CITIES.map((c, i) => `<button data-city="${i}" class="${S.loc && S.loc.name === c[0] ? 'on' : ''}">${c[0]}</button>`).join('')}</div>
    ${PUSH_URL.includes('HERE') ? '' : `<div class="lbl" style="margin:4px 0 0">NOTIFICATIONS</div>
    <div class="card" style="display:flex;flex-direction:column;gap:10px">
      ${S.notif.on ? '<div class="t" style="color:var(--accent2)">Notifications are on</div>' : `<div class="muted">${isInstalled() ? 'Get reminders for prayer times and athkar, even when the app is closed.' : 'To get notifications, add Dhikr to your Home Screen (Share, then Add to Home Screen) and open it from there.'}</div>`}
      <button class="btn ${S.notif.on ? '' : 'pri'}" id="n_on">${S.notif.on ? 'Turn off notifications' : 'Turn on notifications'}</button>
      ${S.notif.on ? '<button class="btn" id="n_test">Send a test notification</button>' : ''}
    </div>
    <div class="set" style="flex-direction:column;align-items:stretch;gap:10px"><div style="text-align:left"><div class="t">Before each prayer</div><div class="s">A reminder before the adhan time</div></div><div class="seg">${[[0, 'Off'], [10, '10m'], [20, '20m'], [30, '30m']].map(([v, l]) => `<button data-pre="${v}" class="${S.notif.pre === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>
    ${sw('n_adhan', S.notif.adhan, 'At the adhan time', 'Your iPhone plays its normal notification sound, as web apps cannot play the adhan.')}
    ${sw('n_morning', S.notif.morning, 'Morning athkar', 'About 20 minutes after Fajr')}
    ${sw('n_evening', S.notif.evening, 'Evening athkar', '30 minutes after ʿAṣr')}
    ${sw('n_kahf', S.notif.kahf, 'Friday: Sūrat al-Kahf', 'Friday morning')}
    ${sw('n_fast', S.notif.fast, 'Sunnah fasting', 'The night before Mondays, Thursdays and the white days')}`}
    <div class="lbl" style="margin:4px 0 0">READING</div>
    ${sw('s_tr', S.showTr, 'Show transliteration')}
    ${sw('s_en', S.showEn, 'Show translation')}
    <div class="set"><div class="t">Text size</div><div class="seg">${[[.9, 'S'], [1, 'M'], [1.15, 'L'], [1.3, 'XL']].map(([v, l]) => `<button data-fs="${v}" class="${S.fs == v ? 'on' : ''}">${l}</button>`).join('')}</div></div>
    ${sw('s_auto', S.autoNext, 'Move to the next dhikr when the count is done')}
    ${sw('s_vib', S.vibrate, 'Vibrate on tap', 'Works on Android. iPhones do not allow it in web apps.')}
    <a class="btn" href="#/audio">Qur'an audio options</a>
    <div class="lbl" style="margin:4px 0 0">PROGRESS</div>
    <button class="btn" id="rw">Reset Quran words progress</button>
    <button class="btn" id="rn">Reset Names of Allah progress</button>
    <p class="muted">Prayer times use the Umm al-Qura method. The Qur'an text is the Uthmani script (Ḥafṣ). Athkar and du'as include only narrations graded sahih or hasan, with the source shown on each.</p>
  </div>${navBar('settings')}`;
  $('#gps').onclick = () => locate(route);
  document.querySelectorAll('[data-city]').forEach(b => b.onclick = () => { const c = CITIES[+b.dataset.city]; S.loc = { lat: c[1], lng: c[2], name: c[0] }; saveS(); syncPush(); toast('Location set to ' + c[0]); route(); });
  $('#saveloc').onclick = () => {
    const lat = parseFloat($('#lat').value), lng = parseFloat($('#lng').value);
    if (isNaN(lat) || isNaN(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) { toast('Check the latitude and longitude'); return; }
    S.loc = { lat, lng, name: $('#lname').value.trim() }; saveS(); syncPush(); toast('Location saved'); route();
  };
  const tog = (id, k) => $('#' + id).onclick = () => { S[k] = !S[k]; saveS(); route(); };
  tog('s_tr', 'showTr'); tog('s_en', 'showEn'); tog('s_auto', 'autoNext'); tog('s_vib', 'vibrate');
  if ($('#n_on')) ['adhan', 'morning', 'evening', 'kahf', 'fast'].forEach(k => $('#n_' + k).onclick = () => { S.notif[k] = !S.notif[k]; saveS(); syncPush(); route(); });
  document.querySelectorAll('[data-pre]').forEach(b => b.onclick = () => { S.notif.pre = +b.dataset.pre; saveS(); syncPush(); route(); });
  if ($('#n_on')) $('#n_on').onclick = async () => { if (S.notif.on) await notifOff(); else await notifOn(); route(); };
  if ($('#n_test')) $('#n_test').onclick = async () => { try { const sub = await pushSub(false); const r = await fetch(PUSH_URL + '/test', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sub: sub.toJSON() }) }).then(r => r.json()); toast(r.status < 300 ? 'Sent. It should arrive in a few seconds' : 'The test did not go through'); } catch (e) { toast('The test did not go through'); } };
  document.querySelectorAll('[data-fs]').forEach(b => b.onclick = () => { S.fs = +b.dataset.fs; saveS(); document.documentElement.style.setProperty('--fs', S.fs); route(); });
  $('#rw').onclick = () => { Object.keys(localStorage).filter(x => /^dk_(learned|pos|order|set)_w80/.test(x)).forEach(x => localStorage.removeItem(x)); toast('Reset'); };
  $('#rn').onclick = () => { ['learned_', 'pos_', 'order_'].forEach(p => store.set(p + 'names', null)); toast('Reset'); };
};

// ---------- router ----------
let cleanups = [];
let slideDir = '';
async function route() {
  if (location.hash && location.hash !== '#/') store.set('spot', { h: location.hash, y: 0, t: Date.now() }); else store.set('spot', null);
  timers.forEach(clearInterval); timers = []; cleanups.forEach(f => f()); cleanups = [];
  if (!/^#\/p\//.test(location.hash) && $('#player')) $('#player').remove();
  const parts = (location.hash.replace(/^#\/?/, '') || 'home').split('/');
  const fn = R[parts[0]] || R.home;
  // keep a picture of the Qur'an page we are leaving, for the page-turn animation
  const flip = slideDir && parts[0] === 'p' && $('#pg') && !matchMedia('(prefers-reduced-motion: reduce)').matches ? { dir: slideDir, node: $('.screen').cloneNode(true), y: scrollY } : null;
  if (flip) slideDir = '';
  try { await fn(...parts.slice(1)); } catch (e) { console.error(e); app.innerHTML = `<div class="screen">${hdr('Something went wrong')}<p class="muted">${esc(e.message)}</p></div>`; }
  if (!/^(cards)$/.test(parts[0])) window.scrollTo(0, 0);
  if (slideDir) { const sc = $('.screen'); if (sc) { sc.classList.add('slide-' + slideDir); } slideDir = ''; }
  if (flip) pageTurn(flip);
}
// Book-style page turn. The spine is on the right, as in a mushaf:
// next page = the current page lifts from its left edge and turns over to the right;
// previous page = the earlier page turns back over from the right.
function pageTurn({ dir, node, y }) {
  document.querySelectorAll('.flipov').forEach(x => x.remove());
  const layer = (n, top, cls) => { const ov = document.createElement('div'); ov.className = 'flipov ' + cls; ov.style.zIndex = top;
    const pg = document.createElement('div'); pg.className = 'flippg'; n.style.transform = `translateY(${-y}px)`; n.classList.remove('slide-next', 'slide-prev');
    pg.appendChild(n); const sh = document.createElement('div'); sh.className = 'flipshade'; pg.appendChild(sh); ov.appendChild(pg); document.body.appendChild(ov); return ov; };
  const done = els => setTimeout(() => els.forEach(e => e.remove()), 800);
  if (dir === 'next') done([layer(node, 45, 'turn-out')]);
  else { const under = layer(node, 44, 'still'), cur = $('.screen').cloneNode(true); y = 0; done([under, layer(cur, 45, 'turn-in')]); }
}
function saveSpot() { if (location.hash && location.hash !== '#/') store.set('spot', { h: location.hash, y: window.scrollY, t: Date.now() }); else store.set('spot', null); }
window.addEventListener('pagehide', saveSpot);
document.addEventListener('visibilitychange', () => { if (document.hidden) saveSpot(); });
window.addEventListener('scroll', () => { clearTimeout(window._sp); window._sp = setTimeout(saveSpot, 400); }, { passive: true });
window.addEventListener('hashchange', route);
setTimeout(() => syncPush(), 3000); // keep the notification service's copy of location and settings up to date
(async () => {
  const sp = store.get('spot', null);
  if ((!location.hash || location.hash === '#/') && sp && sp.h) { history.replaceState(null, '', sp.h); await route(); setTimeout(() => window.scrollTo(0, sp.y || 0), 60); }
  else route();
})();

// ---------- offline ----------
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  // When a new version has installed, reload once so the update shows straight away
  const hadSW = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadSW && !window._reloaded) { window._reloaded = true; saveSpot(); location.reload(); } });
  navigator.serviceWorker.register('sw.js').then(r => r.update()).catch(() => {});
}
// refresh countdowns when coming back to the app
document.addEventListener('visibilitychange', () => { if (!document.hidden && /^#?\/?(prayer)?$/.test(location.hash.replace('#/', '')) ) route(); });
