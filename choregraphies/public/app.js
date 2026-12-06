/* Nos idées de danses · Maxime & Habeeshana (vanilla JS, sans dépendance). */
(() => {
  /* ——— Réglages ——— */
  const CONFIG = { names: ['Maxime', 'Habeeshana'], target: new Date('2027-08-21T14:00:00+02:00') };
  const CATS = { couple: ['💞', 'Couple'], filles: ['💃', 'Filles'], garcons: ['🕺', 'Garçons'], groupe: ['👯', 'Groupe'] };
  const CRIT = [['music', '🎵', 'Musique', 'La musique'], ['dance', '💃', 'Choré', 'La choré'], ['vibe', '✨', 'Vibe', 'La vibe']];

  const $app = document.getElementById('app');
  const store = { get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  const S = {
    user: null, members: [], reels: [], demo: false, authTab: 'login',
    view: 'list', id: null, editMusic: false, listY: 0,
    tab: store.get('choreo_tab3', 'todo'), cat: 'all', sort: 'recent', open: new Set(), newIds: new Set(), onlyNew: false, push: { supported: false, configured: false, perm: 'default', on: false, hide: store.get('choreo_push_hide', 0) },
  };

  /* ——— Utilitaires ——— */
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); if (m < 1) return 'à l’instant'; if (m < 60) return `${m} min`; const h = Math.round(m / 60); if (h < 24) return `${h} h`; const d = Math.round(h / 24); return d < 7 ? `${d} j` : new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }); };
  const dec = (s) => String(s ?? '').replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&');
  const escd = (s) => esc(dec(s));
  const handle = (r) => !r.author ? '' : /\s/.test(r.author) ? escd(r.author) : '@' + escd(r.author);
  const MOCK = !!window.__CHOREO_MOCK;
  const thumbSrc = (r) => `/api/thumb?id=${encodeURIComponent(r.id)}`;
  const POS = ['radial-gradient(120% 90% at 20% 10%,#a8304f 0%,#4d1225 45%,#120a0d 100%)', 'radial-gradient(110% 90% at 80% 0%,#d6b685 0%,#7a1d34 40%,#140b0e 100%)', 'radial-gradient(120% 100% at 50% 0%,#e27590 0%,#6b1a33 45%,#0f090b 100%)', 'radial-gradient(130% 90% at 0% 100%,#8b4a7e 0%,#3b1530 45%,#0d090b 100%)'];
  const listFr = (a) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' et ' + a[a.length - 1];
  const haptic = () => { try { navigator.vibrate?.(10); } catch {} };
  const hash = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
  const plat = (r) => ({ instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube' }[r.platform] || r.platform);
  const byId = (id) => S.reels.find((r) => r.id === id);
  const me = () => S.user.pseudo;
  const AVG = ['#962744,#5e1528', '#e27590,#962744', '#d6b685,#8a4b3b', '#8b4a7e,#3e1d3e', '#c2566f,#4a1a2c', '#b98552,#6e2b3a'];
  const av = (p, cls = '') => `<span class="av ${cls}" style="background:linear-gradient(135deg,${AVG[hash(p) % AVG.length]})"><span class="avl">${esc(String(p)[0] || '?')}</span></span>`;

  /* ——— Icônes ——— */
  const sv = (d, x = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ${x}>${d}</svg>`;
  const I = {
    up: sv('<path d="M7 10v11H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1h3Zm0 0 4-8a3 3 0 0 1 3 3v4h5.3a2 2 0 0 1 2 2.3l-1.4 8.4a2 2 0 0 1-2 1.7H7"/>'),
    mid: sv('<circle cx="12" cy="12" r="9"/><path d="M8.5 15h7"/><path d="M9 9.5h.01M15 9.5h.01" stroke-width="2.6"/>'),
    down: sv('<path d="M17 14V3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-3Zm0 0-4 8a3 3 0 0 1-3-3v-4H4.7a2 2 0 0 1-2-2.3l1.4-8.4a2 2 0 0 1 2-1.7H17"/>'),
    plus: sv('<path d="M12 5v14M5 12h14"/>', 'stroke-width="2.2"'),
    back: sv('<path d="m15 18-6-6 6-6"/>', 'stroke-width="2.2"'),
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.6v14.8a.9.9 0 0 0 1.4.8l11.6-7.4a.9.9 0 0 0 0-1.6L8.4 3.8A.9.9 0 0 0 7 4.6Z"/></svg>',
    note: sv('<path d="M9 17.5V5.2l11-2.2v12.5"/><circle cx="6" cy="17.5" r="3"/><circle cx="17" cy="15.5" r="3"/>'),
    bubble: sv('<path d="M20.5 11.5a8.5 8.5 0 0 1-12.6 7.4L3.5 20.5l1.6-4.2A8.5 8.5 0 1 1 20.5 11.5Z"/>'),
    send: sv('<path d="M5 12h14M13 6l6 6-6 6"/>', 'stroke-width="2.2"'),
    edit: sv('<path d="M4 20h4L19 9l-4-4L4 16v4ZM14 6l4 4"/>'),
    star: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="m12 2.8 2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3-4.6-4.4 6.3-.9L12 2.8Z"/></svg>',
    sort: sv('<path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4"/>'),
    chev: sv('<path d="m6 9 6 6 6-6"/>'),
    users: sv('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.6M18 14.8c1.8.8 3 2.6 3.5 5.2"/>'),
  };
  const MONO = () => `<svg class="mono" viewBox="0 0 100 100" aria-label="M&H"><text x="50" y="66" text-anchor="middle" font-size="46" letter-spacing="-1.5">M<tspan font-style="italic" fill="#e27590" font-size="32" dx="-2" dy="-1.5">&amp;</tspan><tspan dx="-2" dy="1.5">H</tspan></text></svg>`;

  /* ——— API ——— */
  async function api(path, { method = 'GET', data } = {}) {
    if (method !== 'GET') { S.mut = (S.mut || 0) + 1; S.inflight = (S.inflight || 0) + 1; }
    try { return await api0(path, method, data); } finally { if (method !== 'GET') { S.inflight--; S.mut++; } }
  }
  async function api0(path, method, data) {
    const r = await fetch(path, { method, credentials: 'same-origin', cache: 'no-store', headers: data ? { 'Content-Type': 'application/json' } : {}, body: data ? JSON.stringify(data) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.error || 'Erreur réseau'), { status: r.status });
    return j;
  }
  let toastT;
  function toast(msg) {
    let d = document.querySelector('.toast');
    if (!d) { d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); document.body.appendChild(d); }
    d.textContent = msg; requestAnimationFrame(() => d.classList.add('show'));
    clearTimeout(toastT); toastT = setTimeout(() => d.classList.remove('show'), 2800);
  }
  async function load() {
    const q = new URLSearchParams(location.search);
    if (q.get('reset')) { S.resetCode = q.get('reset'); S.authTab = 'reset'; history.replaceState({ view: 'list' }, '', location.pathname); S.user = null; return renderAuth(); }
    const m = await api('/api/auth');
    S.user = m.user; S.members = m.members || []; S.demo = m.demo;
    if (S.user) { const rl0 = await api('/api/reels'); S.reels = rl0.reels; S.rev = rl0.rev; await flushPending(); computeNew(true); }
    render();
    if (S.user) {
      pushInit();
      const qs = new URLSearchParams(location.search);
      if (qs.get('admin') === 'reset' && S.user.admin && qs.get('pseudo')) { history.replaceState({ view: 'list' }, '', location.pathname); go('me'); resetLink(qs.get('pseudo')); }
      const id = qs.get('idea');
      if (id) { history.replaceState({ view: 'list' }, '', location.pathname); if (byId(id)) go('idea', id); }
    }
  }
  // « Nouveau » = jamais affiché à cet utilisateur. Le badge reste pendant toute la visite.
  function computeNew(reset) {
    if (reset) { S.newIds = new Set(); S.onlyNew = false; }
    for (const r of S.reels) if (!r.seen) S.newIds.add(r.id);
    for (const id of [...S.newIds]) if (!byId(id)) S.newIds.delete(id);
  }
  async function refresh() {
    if (!S.user) return load();
    const [rl, m] = await Promise.all([api('/api/reels'), api('/api/auth')]);
    S.reels = rl.reels; S.rev = rl.rev; S.members = m.members || S.members; computeNew(false); render();
  }
  /* ——— Actualisation automatique : toutes les 5 s, on demande au serveur si quelque chose a changé ——— */
  let busyPtr = () => false;
  async function livePoll() {
    if (!S.user || document.visibilityState !== 'visible' || S.inflight || S.polling) return;
    S.polling = true; const mut0 = S.mut || 0;
    try {
      const rl = await api(`/api/reels?since=${S.rev ?? ''}`);
      if (rl.same || !rl.reels) { S.rev = rl.rev; return; }
      // pas pendant une action en cours, ni pendant que quelqu'un écrit ou tire pour rafraîchir
      const typing = document.activeElement?.matches('input,textarea') && document.activeElement.value;
      if (S.inflight || (S.mut || 0) !== mut0 || typing || S.touching || busyPtr()) return;
      const known = new Set(S.members); const fresh = rl.reels.some((r) => r.proposers.some((p) => !known.has(p.pseudo)));
      S.reels = rl.reels; S.rev = rl.rev; computeNew(false);
      if (fresh) { try { S.members = (await api('/api/auth')).members || S.members; } catch {} }
      if (S.view === 'list' || S.view === 'idea') keepY(render);
      const w = document.querySelector('.bwrap'); if (w) w.innerHTML = bellPanel(); else document.querySelector('.bell')?.replaceWith(Object.assign(document.createElement('div'), { innerHTML: bell() }).firstElementChild);
    } catch {} finally { S.polling = false; }
  }
  setInterval(livePoll, 5000);
  window.addEventListener('touchstart', () => { S.touching = true; }, { passive: true, capture: true });
  ['touchend', 'touchcancel'].forEach((t) => window.addEventListener(t, (e) => { if (!e.touches.length) setTimeout(() => { S.touching = false; }, 400); }, { passive: true, capture: true }));
  async function flushPending() {
    let p = null; try { p = localStorage.getItem('choreo_pending'); localStorage.removeItem('choreo_pending'); } catch {}
    if (!p) return;
    try { const r = await api('/api/submit', { method: 'POST', data: { text: p } }); toast(r.message); const rl1 = await api('/api/reels'); S.reels = rl1.reels; S.rev = rl1.rev; } catch (e) { toast(e.message); }
  }

  /* ——— Compte à rebours ——— */
  const two = (n) => String(n).padStart(2, '0');
  const cd = () => { const s = Math.max(0, Math.floor((CONFIG.target - Date.now()) / 1000)); return { d: Math.floor(s / 86400), h: Math.floor(s % 86400 / 3600), m: Math.floor(s % 3600 / 60), s: s % 60 }; };
  function tick() {
    const c = cd();
    document.querySelectorAll('[data-cd=d]').forEach((e) => { e.textContent = c.d; });
    document.querySelectorAll('[data-cd=j]').forEach((e) => { e.textContent = `J-${c.d}`; });
    document.querySelectorAll('[data-cd=hms]').forEach((e) => { e.textContent = `${two(c.h)} h ${two(c.m)} min ${two(c.s)} s`; });
  }
  setInterval(tick, 1000);

  /* ——— Dérivés ——— */
  const isMine = (r) => r.proposers.some((p) => p.pseudo === me());
  const ratedAll = (r) => CRIT.every(([k]) => r.votes.mine[k]);
  const canEditType = (r) => isMine(r) || S.user.admin;
  const visible = (r) => r.status !== 'rejected' || S.user.admin || isMine(r);

  /* ——— Navigation ——— */
  function go(view, id, { push = true } = {}) {
    if (S.view === 'list') S.listY = window.scrollY;
    S.view = view; S.id = id || null; S.editMusic = false;
    if (push) history.pushState({ view, id }, '');
    render();
    window.scrollTo(0, view === 'list' ? S.listY : 0);
  }
  window.addEventListener('popstate', (e) => { const st = e.state || { view: 'list' }; if (S.user) go(st.view || 'list', st.id, { push: false }); });
  history.replaceState({ view: 'list' }, '');

  async function resetLink(pseudo) {
    try { const r = await api('/api/admin', { method: 'POST', data: { action: 'resetlink', pseudo } }); S.resetFor = r; if (S.view === 'me') keepY(render); }
    catch (e) { toast(e.message); }
  }

  /* ——— Cloche : dernières idées + état des notifications ——— */
  const BELL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 8.5 3 8.5H3S6 15 6 8Z"/><path d="M10.3 20a1.9 1.9 0 0 0 3.4 0"/></svg>';
  const bellItems = () => [...S.reels].filter((r) => visible(r) && !r.proposers.some((x) => x.pseudo === me()) && r.createdAt > (S.user.bellClearedAt || 0) && !(S.user.bellHidden || []).includes(r.id)).sort((a, b) => b.createdAt - a.createdAt).slice(0, 15);
  function bell() {
    const n = bellItems().filter((r) => S.newIds.has(r.id)).length;
    return `<button class="bell" data-a="bell" aria-label="Notifications${n ? ` (${n} nouvelles)` : ''}">${BELL}${n ? `<span class="bd">${n > 9 ? '9+' : n}</span>` : !S.push.on && S.push.supported && S.push.configured ? '<span class="bd dot"></span>' : ''}</button>`;
  }
  function bellPanel() {
    const P = S.push;
    const recent = bellItems();
    const status = MOCK ? '' : P.on ? '<div class="bstat ok">🔔 Notifications activées sur ce téléphone</div>'
      : P.iosNeedsHome ? '<div class="bstat">Pour recevoir les notifications sur iPhone : Safari → Partager → « Sur l’écran d’accueil », puis ouvre le site depuis l’icône.</div>'
      : P.perm === 'denied' ? '<div class="bstat">Notifications bloquées : autorise-les dans les réglages du téléphone.</div>'
      : P.supported && P.configured ? '<button class="bstat go" data-a="pushon">🔔 Activer les notifications sur ce téléphone</button>' : '';
    return `<div class="bpanel" role="dialog" aria-label="Notifications"><div class="bhead"><b>Notifications</b><button class="bx" data-a="bellclose" aria-label="Fermer">✕</button></div>${recent.length ? `<div class="bbar"><span>${recent.length} notification${recent.length > 1 ? 's' : ''}</span><button class="bclear" data-a="bellclear">Tout effacer</button></div>` : ''}${status}
      ${recent.length ? recent.map((r) => { const isNew = S.newIds.has(r.id); const who = r.proposers.map((p) => p.pseudo); const cat = CATS[r.category];
        return `<div class="brow ${isNew ? 'new' : ''}"><button class="bitem" data-a="bellopen" data-id="${r.id}">${av(who[0], 'sm')}<span><b>${esc(listFr(who))}</b> ${who.length > 1 ? 'ont proposé' : 'a proposé'} ${r.music ? `<i>${escd(r.music)}</i>` : r.author ? `une vidéo de ${escd(r.author)}` : 'une vidéo'}${cat ? ` · ${cat[0]}` : ''}<small>${ago(r.createdAt)}${isNew ? ' · <em>Nouveau</em>' : ''}</small></span></button><button class="bdel" data-a="bellhide" data-id="${r.id}" aria-label="Supprimer cette notification">✕</button></div>`; }).join('')
        : '<div class="bempty">✨ Aucune notification.<br>Tu seras prévenu·e dès qu’une idée arrive.</div>'}
    </div>`;
  }

  /* ——— Notifications push ——— */
  const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent);
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
  const b64 = (s) => { const p = '='.repeat((4 - (s.length % 4)) % 4); const r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...r].map((c) => c.charCodeAt(0))); };
  async function pushInit() {
    const P = S.push;
    P.supported = !MOCK && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
    P.iosNeedsHome = !MOCK && isIOS && !standalone;
    if (!P.supported) return;
    try {
      const info = await api('/api/push'); P.configured = info.configured; P.key = info.publicKey;
      P.perm = Notification.permission;
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      // Autorisation déjà donnée : on (ré)abonne ce téléphone sans rien demander
      if (P.configured && P.perm === 'granted' && !sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(P.key) });
      if (sub && P.configured) { const rs = await api('/api/push', { method: 'POST', data: { action: 'subscribe', sub: sub.toJSON() } }); if (rs.bellClearedAt) S.user.bellClearedAt = rs.bellClearedAt; }
      P.on = !!sub && P.perm === 'granted';
    } catch (e) { console.warn('push', e); }
    render();
  }
  async function pushEnable() {
    const P = S.push;
    try {
      const perm = await Notification.requestPermission(); P.perm = perm;
      if (perm === 'denied') { toast('Notifications refusées. Tu peux les réactiver dans les réglages du téléphone.'); return render(); }
      if (perm !== 'granted') return render(); // fenêtre fermée sans choisir : on redemandera à la prochaine visite
      const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(P.key) });
      const rs = await api('/api/push', { method: 'POST', data: { action: 'subscribe', sub: sub.toJSON() } });
      if (rs.bellClearedAt) S.user.bellClearedAt = rs.bellClearedAt; // première activation : cloche vide
      P.on = true; render();
      await api('/api/push', { method: 'POST', data: { action: 'test' } });
      toast('🔔 Notifications activées');
    } catch (e) { toast('Impossible d’activer : ' + e.message); }
  }
  async function pushDisable() {
    try { const reg = await navigator.serviceWorker.ready; const sub = await reg.pushManager.getSubscription(); if (sub) { await api('/api/push', { method: 'POST', data: { action: 'unsubscribe', endpoint: sub.endpoint } }); await sub.unsubscribe(); } } catch {}
    S.push.on = false; render(); toast('Notifications désactivées sur ce téléphone');
  }
  // Le téléphone exige un geste de l'utilisateur : on demande l'autorisation au tout premier toucher dans l'appli.
  let asked = false;
  document.addEventListener('click', () => {
    const P = S.push;
    if (asked || !S.user || !P.supported || !P.configured || P.on || P.iosNeedsHome || Notification.permission !== 'default') return;
    asked = true; pushEnable();
  }, true);
  function pushBanner() {
    const P = S.push;
    if (!P.iosNeedsHome) return ''; // ailleurs : demande automatique au premier toucher
    if (P.on || Date.now() - P.hide < 3 * 86400000) return '';
    if (P.iosNeedsHome) return `<div class="pushbar"><span>🔔</span><p><b>Reçois une notification à chaque nouvelle idée</b>Sur iPhone : Partager → « Sur l’écran d’accueil », puis ouvre le site depuis l’icône.</p><button data-a="pushhide" aria-label="Plus tard">✕</button></div>`;
    if (!P.supported || !P.configured || P.perm === 'denied') return '';
    return `<div class="pushbar"><span>🔔</span><p><b>Sois prévenu·e des nouvelles idées</b>Une notification dès qu’une vidéo est ajoutée.</p><button class="go" data-a="pushon">Activer</button><button data-a="pushhide" aria-label="Plus tard">✕</button></div>`;
  }
  // Clic sur une notification : ouvrir l'idée concernée
  navigator.serviceWorker?.addEventListener('message', (e) => { if (e.data?.type === 'open') openFromUrl(e.data.url); });
  function openFromUrl(url) {
    try {
      const id = new URL(url, location.href).searchParams.get('idea'); if (!id || !S.user) return;
      const show = () => { if (byId(id)) go('idea', id); };
      byId(id) ? show() : refresh().then(show);
    } catch {}
  }

  /* ——— Marquer comme « vu » ——— */
  const toMark = new Set(); let markT = null;
  function markSeen(id) {
    const r = byId(id); if (!r || r.seen) return;
    r.seen = true; toMark.add(id);
    clearTimeout(markT); markT = setTimeout(flushSeen, 1200);
  }
  function flushSeen() { if (!toMark.size) return; const ids = [...toMark]; toMark.clear(); api('/api/seen', { method: 'POST', data: { ids } }).catch(() => ids.forEach((i) => toMark.add(i))); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) flushSeen(); });
  const timers = new Map();
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((ents) => {
    for (const e of ents) {
      const id = e.target.dataset.id;
      if (e.isIntersecting) { if (!timers.has(id)) timers.set(id, setTimeout(() => { markSeen(id); timers.delete(id); }, 1000)); }
      else { clearTimeout(timers.get(id)); timers.delete(id); }
    }
  }, { threshold: 0.5 }) : null;
  function observeCards() {
    if (!io) return; io.disconnect(); timers.forEach(clearTimeout); timers.clear();
    document.querySelectorAll('.card[data-id]').forEach((c) => { if (!byId(c.dataset.id)?.seen) io.observe(c); });
  }

  /* Mise à jour « chirurgicale » du DOM : seuls les morceaux qui ont changé sont modifiés.
     Les images ne se rechargent pas, les animations ne se rejouent pas → l'écran ne saute pas. */
  function morph(from, to) {
    if (from.nodeType !== to.nodeType || from.nodeName !== to.nodeName) { from.replaceWith(to.cloneNode(true)); return; }
    if (from.nodeType === 3 || from.nodeType === 8) { if (from.nodeValue !== to.nodeValue) from.nodeValue = to.nodeValue; return; }
    if (from.nodeType !== 1) return;
    if (from === document.activeElement && from.matches('input,textarea,select')) return; // ne touche pas à ce qu'on est en train de taper
    for (const { name } of [...from.attributes]) if (!to.hasAttribute(name)) from.removeAttribute(name);
    for (const { name, value } of [...to.attributes]) if (from.getAttribute(name) !== value) from.setAttribute(name, value);
    const a = [...from.childNodes], b = [...to.childNodes];
    // listes à clés (cartes, commentaires…) : on fait correspondre par data-id pour ne pas tout décaler quand une idée arrive en haut
    const keyOf = (n) => n.nodeType === 1 && n.dataset.id && n.matches('.card') ? n.dataset.id : null;
    if (b.some(keyOf)) {
      const byKey = new Map(a.filter(keyOf).map((n) => [keyOf(n), n]));
      b.forEach((nb, i) => {
        const k = keyOf(nb); const cur = from.childNodes[i];
        let src = k ? byKey.get(k) : (cur && !keyOf(cur) ? cur : null);
        if (k) byKey.delete(k);
        if (!src) { from.insertBefore(nb.cloneNode(true), cur || null); return; }
        if (src !== cur) from.insertBefore(src, cur || null);
        morph(src, nb);
      });
      byKey.forEach((n) => n.remove());
      while (from.childNodes.length > b.length) from.lastChild.remove();
      return;
    }
    b.forEach((nb, i) => { if (i < a.length) morph(a[i], nb); else from.appendChild(nb.cloneNode(true)); });
    for (let i = a.length - 1; i >= b.length; i--) a[i].remove();
  }
  let lastView = '';
  function render() {
    if (!S.user) return renderAuth();
    const V = { list: viewList, idea: viewIdea, add: viewAdd, me: viewMe }[S.view] || viewList;
    if (S.view === 'idea' && !byId(S.id)) { S.view = 'list'; }
    const html = (S.view === 'idea' && !byId(S.id)) ? viewList() : V();
    const vk = `${S.view}:${S.id || ''}`;
    if (vk === lastView && $app.firstChild) { const t = $app.cloneNode(false); t.innerHTML = html; morph($app, t); }
    else $app.innerHTML = html;
    lastView = vk;
    tick();
    if (S.view === 'list') observeCards();
    if (S.view === 'idea') markSeen(S.id);
  }

  /* ——— Liste ——— */
  function gauge(r, k, label) {
    const y = r.votes[k].up.length, m = (r.votes[k].mid || []).length, n = r.votes[k].down.length, t = y + m + n;
    return `<div class="g"><span class="l">${label}</span><span class="track">${t ? `<span class="y" style="width:${(y / t) * 100}%"></span><span class="m" style="width:${(m / t) * 100}%"></span><span class="n" style="width:${(n / t) * 100}%"></span>` : ''}</span><span class="c ${t ? '' : 'empty'}">${t ? `<b>${y}</b> 👍 ${m} 😐 ${n} 👎` : 'pas d’avis'}</span></div>`;
  }
  const domain = (r) => ({ instagram: 'instagram.com', tiktok: 'tiktok.com', youtube: 'youtube.com' }[r.platform] || '');
  const pvTitle = (r) => r.author ? `${escd(r.author)}${r.platform === 'instagram' ? ' sur Instagram' : ''}` : `Reel ${esc(plat(r))}`;
  // Aperçu façon « lien partagé » (comme dans Messages / WhatsApp)
  function preview(r, big) {
    const img = MOCK ? window.__mockImg?.(r) : thumbSrc(r);
    return `<a class="lp ${big ? 'big' : ''}" href="${esc(r.url)}" target="_blank" rel="noopener" aria-label="Ouvrir dans ${esc(plat(r))}">
      <span class="lpi" style="background:${POS[hash(r.id) % POS.length]}">${img ? `<img src="${img}" alt="" loading="lazy" onerror="this.remove()">` : ''}<span class="lpplay">${I.play}</span></span>
      <span class="lpt"><b>${pvTitle(r)}</b>${r.caption ? `<span class="lpd">${escd(r.caption)}</span>` : ''}<small>${domain(r)}</small></span>
    </a>`;
  }
  const thumb = (r) => preview(r, true);
  function musicLine(r) {
    return `<div class="mline ${r.music ? '' : 'none'}">${I.note}<span>${r.music ? escd(r.music) : 'Musique à préciser'}</span>${r.music ? '' : `<button data-a="open" data-id="${r.id}" data-edit="1">Ajouter</button>`}</div>`;
  }
  const SUPER_MAX = 3;
  const superUsed = () => S.reels.filter((x) => (x.superLikes || []).includes(me())).length;
  function superRow(r) {
    const L = r.superLikes || [], on = L.includes(me()), left = SUPER_MAX - superUsed();
    return `<div class="slr ${L.length ? 'has' : ''}">
      <button class="slb ${on ? 'on' : ''} ${!on && left <= 0 ? 'off' : ''}" data-a="superlike" data-id="${r.id}" aria-pressed="${on}">${I.star}<span>${on ? 'Super liké' : 'Super like'}</span></button>
      ${L.length ? `<span class="slw"><span class="stack">${L.slice(0, 4).map((p) => av(p, 'xs')).join('')}</span><span class="slt">${esc(listFr(L))}</span></span>` : `<span class="sll">${left > 0 ? `${left} sur ${SUPER_MAX} à utiliser` : 'Tes 3 super likes sont utilisés'}</span>`}
    </div>`;
  }
  function voteRows(r) {
    return CRIT.map(([k, e, l]) => {
      const v = r.votes.mine[k], y = r.votes[k].up, m = r.votes[k].mid || [], n = r.votes[k].down;
      const key = `${r.id}:${k}`, open = S.open.has(key);
      const waiting = S.members.filter((x) => !y.includes(x) && !m.includes(x) && !n.includes(x));
      return `<div class="vrow ${open ? 'open' : ''}">
        <button class="vl" data-a="expand" data-v="${key}" aria-expanded="${open}"><span class="e">${e}</span>${l}${I.chev}</button>
        <button class="vb yes ${v === 1 ? 'on' : ''}" data-a="vote" data-id="${r.id}" data-k="${k}" data-v="${v === 1 ? 0 : 1}" aria-label="J’aime ${l}">${I.up}<b>${y.length}</b></button>
        <button class="vb mid ${v === 2 ? 'on' : ''}" data-a="vote" data-id="${r.id}" data-k="${k}" data-v="${v === 2 ? 0 : 2}" aria-label="Sans plus ${l}">${I.mid}<b>${m.length}</b></button>
        <button class="vb no ${v === -1 ? 'on' : ''}" data-a="vote" data-id="${r.id}" data-k="${k}" data-v="${v === -1 ? 0 : -1}" aria-label="Pas fan ${l}">${I.down}<b>${n.length}</b></button>
        ${open ? `<div class="vdet">${[['y', 'J’aime', y], ['m', 'Sans plus', m], ['n', 'Pas fan', n], ['w', 'Pas encore voté', waiting]].filter(([, , L]) => L.length).map(([c, t, L]) => `<div class="vg ${c}"><div class="vgt">${t}<b>${L.length}</b></div><div class="vgl">${L.map((p) => `<span class="vp">${av(p, 'xs')}${esc(p)}</span>`).join('')}</div></div>`).join('') || '<div class="vg w"><div class="vgt">Personne n’a encore voté</div></div>'}</div>` : ''}
      </div>`;
    }).join('');
  }
  const HEART = (on) => on ? '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 20.5s-8-4.9-9.7-9.8C1 6.9 3.4 3.5 7 3.5c2.1 0 3.6 1.1 5 3 1.4-1.9 2.9-3 5-3 3.6 0 6 3.4 4.7 7.2C20 15.6 12 20.5 12 20.5Z"/></svg>' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 20.5s-8-4.9-9.7-9.8C1 6.9 3.4 3.5 7 3.5c2.1 0 3.6 1.1 5 3 1.4-1.9 2.9-3 5-3 3.6 0 6 3.4 4.7 7.2C20 15.6 12 20.5 12 20.5Z"/></svg>';
  function commentLine(r, c, compact) {
    const likes = c.likes || [], mine = likes.includes(me());
    const canDel = !compact && c.id && (c.pseudo === me() || S.user.admin);
    return `<div class="cm ${compact ? 'compact' : ''} ${c.note ? 'note' : ''}">${av(c.pseudo, 'sm')}<div class="b">
      <div class="h"><b>${esc(c.pseudo)}</b><small>${ago(c.at)}</small>${canDel ? `<button class="cdel" data-a="delcom" data-v="${c.id}">Supprimer</button>` : ''}</div>
      <p>${escd(c.text)}</p></div>
      ${c.id && !c.note ? `<button class="clike ${mine ? 'on' : ''}" data-a="likecom" data-id="${r.id}" data-v="${c.id}" aria-label="${mine ? 'Je n’aime plus' : 'J’aime'} ce commentaire" title="${esc(likes.join(', '))}">${HEART(mine)}${likes.length ? `<span>${likes.length}</span>` : ''}</button>` : ''}
    </div>`;
  }
  function card(r) {
    const todo = !ratedAll(r) && r.status !== 'rejected';
    const cms = r.comments || [];
    const last = cms[cms.length - 1];
    const props = r.proposers.map((p) => p.pseudo);
    const cat = CATS[r.category];
    const isNew = S.newIds.has(r.id);
    return `<article class="card ${todo ? 'todo' : ''} ${isNew ? 'new' : ''} ${r.status === 'rejected' ? 'rej' : ''}" data-id="${r.id}">
      <button class="cwho" data-a="open" data-id="${r.id}">
        <span class="stack">${props.slice(0, 3).map((p) => av(p, 'sm')).join('')}</span>
        <span class="cw"><b>${esc(listFr(props))}</b> ${props.length > 1 ? 'ont proposé' : 'a proposé'}<small>${ago(r.createdAt)}</small></span>
        ${isNew ? '<span class="pill new">✨ Nouveau</span>' : ''}
        ${r.status === 'validated' ? `<span class="pill kept">${I.star} Retenue</span>` : r.status === 'rejected' ? '<span class="pill rej">Écartée</span>' : ''}
      </button>
      ${preview(r)}
      ${musicLine(r)}
      <div class="ctags">${cat ? `<span class="type">${cat[0]} ${cat[1]}</span>` : (isMine(r) || S.user.admin) ? `<button class="type none" data-a="open" data-id="${r.id}">👉 Choisir le type</button>` : '<span class="type none">Type à préciser</span>'}${props.length > 1 ? `<span class="pill multi">${I.users} Proposée ${props.length}×</span>` : ''}</div>
      ${superRow(r)}
      <div class="votes">${voteRows(r)}</div>
      <div class="ccoms">
        <button class="cch" data-a="open" data-id="${r.id}" data-anchor="comments">${I.bubble}<b>${cms.length ? `${cms.length} commentaire${cms.length > 1 ? 's' : ''}` : 'Commenter'}</b><em>${todo ? '<i class="dot"></i>' : ''}Détails ›</em></button>
        ${cms.slice(-2).map((c) => commentLine(r, c, true)).join('')}
        ${cms.length > 2 ? `<button class="cmore" data-a="open" data-id="${r.id}" data-anchor="comments">Voir les ${cms.length} commentaires</button>` : ''}
      </div>
    </article>`;
  }
  function viewList() {
    const base = S.reels.filter(visible);
    const T = { todo: (r) => !ratedAll(r) && r.status !== 'rejected', all: () => true, mine: isMine, others: (r) => !isMine(r), kept: (r) => r.status === 'validated' };
    const n = (k) => base.filter(T[k]).length;
    const inCat = (r) => S.cat === 'all' || (S.cat === 'none' ? !r.category : r.category === S.cat);
    let list = (S.onlyNew ? base.filter((r) => S.newIds.has(r.id)) : base.filter(T[S.tab] || T.all)).filter(inCat);
    list = list.sort(S.sort === 'top' ? (a, b) => b.votes.score - a.votes.score || b.createdAt - a.createdAt : (a, b) => b.createdAt - a.createdAt);
    const tab = (k, l) => `<button class="${S.tab === k && !S.onlyNew ? 'on' : ''}" data-a="tab" data-v="${k}">${l}${k === 'todo' && n(k) ? `<i>${n(k)}</i>` : ''}</button>`;
    const tcount = (k) => base.filter(T[S.tab] || T.all).filter((r) => k === 'none' ? !r.category : r.category === k).length;
    const tchip = (k, l) => `<button class="tchip ${S.cat === k ? 'on' : ''}" data-a="cat" data-v="${k}">${l}${k !== 'all' ? ` <small>${tcount(k)}</small>` : ''}</button>`;
    const c = cd();
    const empty = { todo: ['🎉', 'Tout est noté', 'Tu as donné ton avis sur toutes les idées.'], all: ['💡', 'Aucune idée pour l’instant', 'Partage un reel depuis Instagram ou touche « Ajouter ».'], mine: ['✨', 'Pas encore d’idée de ta part', 'Touche « Ajouter une idée ».'], others: ['👀', 'Rien des autres pour l’instant', 'Les idées proposées par le reste du groupe apparaîtront ici.'], kept: ['⭐️', 'Rien de retenu pour l’instant', S.user.admin ? 'Ouvre une idée et choisis « Retenue ».' : 'Maxime choisira les danses retenues.'] }[S.tab];
    return `
      <div class="top">${MONO()}<div class="t"><small>${esc(CONFIG.names[0])} & ${esc(CONFIG.names[1])}</small><b>Nos idées de danses</b></div>${bell()}<button data-a="me" aria-label="Mon profil">${av(me())}</button></div>
      ${S.demo ? '<div class="banner">Mode démo : aucune base connectée, rien n’est conservé.</div>' : ''}
      <div class="count"><div class="d"><span data-cd="d">${c.d}</span><small>jours</small></div><div class="x">avant le 21 août 2027 💍<span data-cd="hms"></span></div></div>
      ${pushBanner()}
      ${(() => { const nn = base.filter((r) => S.newIds.has(r.id)).length; if (!nn) return ''; return S.onlyNew
        ? `<button class="newbar on" data-a="onlynew">✨ <span><b>${nn} nouveauté${nn > 1 ? 's' : ''}</b> affichée${nn > 1 ? 's' : ''}</span><em>Tout afficher</em></button>`
        : `<button class="newbar" data-a="onlynew">✨ <span><b>${nn} nouvelle${nn > 1 ? 's' : ''} idée${nn > 1 ? 's' : ''}</b> depuis ta dernière visite</span><em>Voir</em></button>`; })()}
      <div class="seg">${tab('todo', 'À noter')}${tab('all', 'Toutes')}${tab('mine', 'De moi')}${tab('others', 'Des autres')}${tab('kept', 'Retenues')}</div>
      <div class="types">${tchip('all', 'Tous les types')}${Object.entries(CATS).map(([k, [e, l]]) => tchip(k, `${e} ${l}`)).join('')}${tchip('none', 'Sans type')}</div>
      <div class="bar"><span>${list.length} idée${list.length > 1 ? 's' : ''}</span><button class="sort" data-a="sort">${I.sort}${S.sort === 'top' ? 'Les mieux notées' : 'Les plus récentes'}</button></div>
      <div class="list">${list.length ? list.map(card).join('') : `<div class="void"><div class="e">${empty[0]}</div><h3>${empty[1]}</h3>${empty[2]}</div>`}</div>
      <button class="fab" data-a="add">${I.plus}Ajouter une idée</button>`;
  }

  /* ——— Page d'une idée ——— */
  function viewIdea() {
    const r = byId(S.id);
    const cat = CATS[r.category];
    const props = r.proposers;
    const notRated = S.members.filter((m) => !r.votes.voters.includes(m));
    const cms = r.comments || [];
    const notes = props.filter((p) => p.note).map((p) => ({ id: null, pseudo: p.pseudo, text: p.note, at: p.at, note: true }));
    const others = S.reels.filter((x) => x.id !== r.id);
    const watchLabel = { instagram: 'Regarder sur Instagram', tiktok: 'Regarder sur TikTok', youtube: 'Regarder sur YouTube' }[r.platform] || 'Regarder la vidéo';
    return `
      <div class="nav"><button class="back" data-a="back">${I.back}Idées</button><div class="ttl">${r.music ? escd(r.music) : 'Idée de danse'}</div></div>
      <div class="page">
        ${thumb(r, 'big')}
        <section class="hero">
          <div class="ctop">${cat ? `<span class="type">${cat[0]} ${cat[1]}</span>` : '<span class="type none">Type à préciser</span>'}
            ${r.status === 'validated' ? `<span class="pill kept">${I.star} Retenue</span>` : r.status === 'rejected' ? '<span class="pill rej">Écartée</span>' : ''}</div>
          ${S.editMusic
            ? `<form class="musicform" data-form="music"><input type="text" name="music" value="${esc(r.music || '')}" placeholder="Titre — Artiste" autocomplete="off" enterkeyhint="done" autofocus><button>OK</button></form>`
            : `<h1 class="${r.music ? '' : 'tbd'}">${r.music ? esc(r.music) : 'Musique à préciser'}</h1>
               <div class="meta">${handle(r) ? `Reel de ${handle(r)} · ` : ''}${esc(plat(r))}</div>
               <button class="edit" data-a="editmusic">${I.edit}${r.music ? 'Corriger la musique' : 'Indiquer la musique'}</button>`}
          <div class="props"><span class="stack">${props.slice(0, 3).map((p) => av(p.pseudo, 'sm')).join('')}</span>
            <p>${props.length > 1 ? `Proposée par <b>${props.length} personnes</b><small>${esc(listFr(props.map((p) => p.pseudo)))}</small>` : `Proposée par <b>${esc(props[0].pseudo)}</b><small>${ago(props[0].at)}</small>`}</p></div>
          <a class="watch" href="${esc(r.url)}" target="_blank" rel="noopener">${I.play}${watchLabel}</a>
        </section>

        <section class="blk"><h2>Ton avis</h2>
          ${superRow(r)}
          <div class="rate">${CRIT.map(([k, e, , L]) => { const v = r.votes.mine[k]; return `<div class="rrow"><div class="rl"><span class="e">${e}</span>${L}${v ? '' : '<small>à noter</small>'}</div><div class="yn">
            <button class="yes ${v === 1 ? 'on' : ''}" data-a="vote" data-id="${r.id}" data-k="${k}" data-v="${v === 1 ? 0 : 1}">${I.up}J’aime</button>
            <button class="mid ${v === 2 ? 'on' : ''}" data-a="vote" data-id="${r.id}" data-k="${k}" data-v="${v === 2 ? 0 : 2}">${I.mid}Bof</button>
            <button class="no ${v === -1 ? 'on' : ''}" data-a="vote" data-id="${r.id}" data-k="${k}" data-v="${v === -1 ? 0 : -1}">${I.down}Pas fan</button></div></div>`; }).join('')}</div>
        </section>

        <section class="blk"><h2>L’avis du groupe <small>${r.votes.voters.length}/${S.members.length}</small></h2>
          <div class="grp">${CRIT.map(([k, e, , L]) => { const y = r.votes[k].up, m = r.votes[k].mid || [], n = r.votes[k].down, t = y.length + m.length + n.length; return `<div class="gr"><div class="gh"><span class="e">${e}</span>${L}<span class="c">${t ? `${y.length} 👍 · ${m.length} 😐 · ${n.length} 👎` : 'pas encore d’avis'}</span></div>
            ${t ? `<div class="track"><span class="y" style="width:${(y.length / t) * 100}%"></span><span class="m" style="width:${(m.length / t) * 100}%"></span><span class="n" style="width:${(n.length / t) * 100}%"></span></div><div class="who">${y.map((p) => `<span class="y">👍 ${esc(p)}</span>`).join('')}${m.map((p) => `<span class="m">😐 ${esc(p)}</span>`).join('')}${n.map((p) => `<span class="n">👎 ${esc(p)}</span>`).join('')}</div>` : ''}</div>`; }).join('')}</div>
          ${notRated.length ? `<div class="waiting">Pas encore donné son avis : ${esc(notRated.join(', '))}</div>` : '<div class="waiting">Tout le monde a donné son avis ✓</div>'}
        </section>

        <section class="blk"><h2>Type de danse</h2>${canEditType(r) ? '' : '<p class="sub">Choisi par la personne qui a proposé l’idée.</p>'}
          <div class="cats">${Object.entries(CATS).map(([k, [e, l]]) => `<button class="cat ${r.category === k ? 'on' : ''}" data-a="setcat" data-v="${k}" ${canEditType(r) ? '' : 'disabled'}><span class="e">${e}</span>${l}</button>`).join('')}</div>
        </section>

        <section class="blk"><h2>Commentaires <small>${cms.length}</small></h2>
          <div class="cms">${[...notes, ...cms].map((c) => commentLine(r, c, false)).join('') || '<div class="cnone">Aucun commentaire. Lance la discussion !</div>'}</div>
          <form class="cform" data-form="comment"><input type="text" name="text" placeholder="Écrire un commentaire…" autocomplete="off" enterkeyhint="send" maxlength="500"><button aria-label="Envoyer" disabled>${I.send}</button></form>
          <div class="quick">${['🔥 Validé !', '😍 J’adore', '🤔 Trop dur ?', '👌 Pour l’entrée', '🎶 Bonne musique'].map((q) => `<button data-a="quick" data-v="${esc(q)}">${q}</button>`).join('')}</div>
        </section>

        ${S.user.admin ? `<section class="blk"><h2>Admin</h2><div class="adm">
          <div class="st3">${[['pending', 'En attente'], ['validated', '⭐️ Retenue'], ['rejected', 'Écartée']].map(([k, l]) => `<button class="${r.status === k ? 'on' : ''}" data-a="status" data-v="${k}">${l}</button>`).join('')}</div>
          ${others.length ? `<select data-a="merge"><option value="">C’est un doublon de…</option>${others.map((o) => `<option value="${o.id}">${esc((o.music || o.author || o.code) + ' · ' + o.proposers.map((p) => p.pseudo).join(', '))}</option>`).join('')}</select>` : ''}
          <button class="del" data-a="delete">Supprimer cette idée</button></div></section>` : ''}
      </div>`;
  }

  /* ——— Ajouter ——— */
  function viewAdd() {
    return `<div class="nav"><button class="back" data-a="back">${I.back}Idées</button><div class="ttl">Nouvelle idée</div></div>
      <div class="page"><form data-form="add">
        <p class="sub" style="color:var(--muted);margin:4px 0 0">Le plus simple : dans Instagram, TikTok ou YouTube, touche <b style="color:var(--text);font-weight:500">Partager</b> puis ton Raccourci. Sinon, colle le lien ici.</p>
        <div class="field"><label for="a-u">Lien de la vidéo (Instagram, TikTok ou YouTube)</label><div class="pastebox"><input id="a-u" type="url" name="url" placeholder="Colle le lien ici" inputmode="url" autocapitalize="none" autocorrect="off" required>${navigator.clipboard?.readText ? '<button type="button" data-a="paste">Coller</button>' : ''}</div></div>
        <div class="field"><label>Type de danse</label><div class="cats" style="margin-top:0">${Object.entries(CATS).map(([k, [e, l]]) => `<button type="button" class="cat" data-a="pickcat" data-v="${k}"><span class="e">${e}</span>${l}</button>`).join('')}</div><input type="hidden" name="category"></div>
        <div class="field"><label for="a-m">Musique <span style="color:var(--faint)">(facultatif)</span></label><input id="a-m" type="text" name="music" placeholder="Titre — Artiste" autocomplete="off"></div>
        <div class="field"><label for="a-n">Pourquoi cette idée ? <span style="color:var(--faint)">(facultatif)</span></label><input id="a-n" type="text" name="note" placeholder="Parfait pour l’entrée des mariés…" autocomplete="off"></div>
        <div class="err" id="err"></div>
        <div class="row2" style="margin-top:8px"><button class="btn">Ajouter l’idée</button></div>
      </form></div>`;
  }

  /* ——— Profil ——— */
  function viewMe() {
    const mine = S.reels.filter(isMine);
    const rated = S.reels.filter((r) => r.votes.voters.includes(me())).length;
    const base = location.origin, tok = S.user.token;
    return `<div class="nav"><button class="back" data-a="back">${I.back}Idées</button><div class="ttl">Profil</div></div>
      <div class="page">
        <div class="me">${av(me(), 'lg')}<div><h1>@${esc(me())}</h1><p>${S.user.admin ? 'Admin du groupe' : 'Membre du groupe'}</p></div></div>
        <div class="stats"><div><b>${mine.length}</b><span>idées proposées</span></div><div><b>${rated}</b><span>idées notées</span></div><div><b>${superUsed()}/${SUPER_MAX}</b><span>super likes</span></div><div><b>${mine.filter((r) => r.status === 'validated').length}</b><span>retenues</span></div></div>
        <section class="blk"><h2>Le groupe <small>${S.members.length}</small></h2>
          ${S.user.admin ? '<p class="sub">Quelqu’un a oublié son mot de passe ? Touche son nom pour lui créer un lien.</p>' : ''}
          <div class="mem">${S.members.map((m) => S.user.admin && m !== me() ? `<button class="m" data-a="resetlink" data-v="${esc(m)}">${av(m, 'sm')}${esc(m)}<i>🔑</i></button>` : `<span>${av(m, 'sm')}${esc(m)}</span>`).join('')}</div>
          ${S.resetFor ? `<div class="resetbox"><b>Lien pour @${esc(S.resetFor.pseudo)}</b> (valable 48 h, une seule fois)<div class="copy"><span>${esc(S.resetFor.url)}</span><button data-a="copy" data-v="${esc(S.resetFor.url)}">Copier</button></div><button class="btn sm" data-a="share" data-v="${esc(`Voici ton lien pour choisir un nouveau mot de passe sur le site des danses : ${S.resetFor.url}`)}">Envoyer le lien…</button></div>` : ''}
        </section>
        <section class="blk"><h2>Notifications</h2>
          ${(() => { const P = S.push;
            if (MOCK) return '<p class="sub">Disponibles sur le vrai site.</p>';
            if (P.iosNeedsHome) return '<p class="sub">Sur iPhone, ajoute d’abord le site à l’écran d’accueil (Safari → Partager → « Sur l’écran d’accueil »), puis ouvre-le depuis l’icône.</p>';
            if (!P.supported) return '<p class="sub">Ce navigateur ne gère pas les notifications.</p>';
            if (!P.configured) return '<p class="sub">Pas encore configurées sur le serveur (clés VAPID).</p>';
            if (P.perm === 'denied') return '<p class="sub">Refusées sur ce téléphone : autorise-les dans les réglages du téléphone (Notifications), puis reviens ici.</p>';
            return P.on ? `<p class="sub">✅ Activées sur ce téléphone : tu reçois une notification à chaque nouvelle vidéo.</p><div class="row2" style="grid-template-columns:1fr 1fr;margin-top:12px"><button class="btn ghost sm" data-a="pushtest">Envoyer un test</button><button class="btn ghost sm" data-a="pushoff">Désactiver</button></div>`
              : `<p class="sub">Reçois une notification dès qu’une vidéo est ajoutée.</p><div class="row2" style="margin-top:12px"><button class="btn sm" data-a="pushon">🔔 Activer sur ce téléphone</button></div>`; })()}
        </section>
        <section class="blk"><h2>Partager depuis Instagram</h2>
          <details><summary>📱 iPhone · Raccourci ${I.chev}</summary><ol>
            <li>App <b>Raccourcis</b> → <b>+</b>, ajoute <b>Obtenir le contenu de l’URL</b>, puis ⓘ → <b>Afficher dans la feuille de partage</b> (Texte et URL).</li>
            <li>URL <div class="copy"><span>${esc(base)}/api/submit</span><button data-a="copy" data-v="${esc(base)}/api/submit">Copier</button></div>Méthode <b>POST</b>.</li>
            <li>En-tête <code>x-token</code> = ton jeton <div class="copy"><span>${esc(tok)}</span><button data-a="copy" data-v="${esc(tok)}">Copier</button></div></li>
            <li>Corps <b>JSON</b> : champ <code>text</code> = <b>Entrée du raccourci</b>.</li>
            <li><b>Obtenir la valeur du dictionnaire</b> pour <code>message</code>, puis <b>Afficher la notification</b>.</li></ol></details>
          <details><summary>🤖 Android ${I.chev}</summary><ol>
            <li>Ouvre ce site dans <b>Chrome</b> → ⋮ → <b>Ajouter à l’écran d’accueil</b> → <b>Installer</b>.</li>
            <li>Dans Instagram : <b>Partager</b> → <b>Chorés</b>.</li></ol></details>
          <details><summary>🏠 Écran d’accueil iPhone ${I.chev}</summary><ol>
            <li>Dans Safari : <b>Partager</b> → <b>Sur l’écran d’accueil</b>.</li>
            <li>Tire la liste vers le bas pour la rafraîchir.</li></ol></details>
        </section>
        ${S.user.admin && S.fails?.length ? `<section class="blk"><h2>Partages refusés <small>${S.fails.length}</small></h2><p class="sub">Ce que les téléphones ont envoyé quand le lien n’a pas été reconnu.</p>
          ${S.fails.slice(0, 5).map((f) => `<div class="fail"><div><b>${esc(f.pseudo)}</b> · ${ago(f.at)}</div><code>${esc(f.received || '(rien reçu)')}</code>${f.resolved ? `<small>après redirection : ${esc(f.resolved.slice(0, 160))}</small>` : ''}</div>`).join('')}</section>` : ''}
        <div class="row2" style="margin-top:30px"><button class="btn ghost" data-a="logout">Se déconnecter</button></div>
      </div>`;
  }

  /* ——— Connexion ——— */
  function renderAuth() {
    lastView = '';
    const t = S.authTab, reg = t === 'register';
    let form;
    if (t === 'reset') form = `<form data-form="reset"><p class="sub" style="text-align:center;margin:0 0 4px">Choisis ton nouveau mot de passe.</p>
        <div class="field"><input type="password" name="password" placeholder="Nouveau mot de passe" aria-label="Nouveau mot de passe" autocomplete="new-password" required minlength="4"></div>
        <div class="err" id="err"></div><button class="btn">Enregistrer et me connecter</button></form>`;
    else if (t === 'forgot') form = S.forgotSent
      ? `<div class="okbox">🔑 C’est noté ! Maxime a reçu une notification : il va t’envoyer un lien pour choisir un nouveau mot de passe.</div>`
      : `<form data-form="forgot"><p class="sub" style="text-align:center;margin:0 0 4px">Indique ton pseudo : Maxime recevra une notification et t’enverra un lien pour changer ton mot de passe.</p>
        <div class="field"><input type="text" name="pseudo" placeholder="Pseudo Instagram" aria-label="Pseudo Instagram" autocapitalize="none" autocorrect="off" autocomplete="username" required></div>
        <div class="err" id="err"></div><button class="btn">Prévenir Maxime</button></form>`;
    else form = `<form data-form="auth">
        <div class="field"><input type="text" name="pseudo" placeholder="Pseudo Instagram" aria-label="Pseudo Instagram" autocapitalize="none" autocorrect="off" autocomplete="username" required></div>
        <div class="field"><input type="password" name="password" placeholder="Mot de passe" aria-label="Mot de passe" autocomplete="${reg ? 'new-password' : 'current-password'}" required></div>
        ${reg ? `<div class="field"><input type="text" name="invite" placeholder="Code d’invitation" aria-label="Code d’invitation" autocapitalize="none" autocorrect="off"></div>` : ''}
        <div class="err" id="err"></div>
        <button class="btn">${reg ? 'Créer mon compte' : 'Se connecter'}</button>
        ${reg ? '' : '<button type="button" class="forgot" data-a="authtab" data-v="forgot">Mot de passe oublié ?</button>'}
      </form>`;
    const sw = t === 'reset' ? '' : t === 'forgot' ? '<div class="switch"><button data-a="authtab" data-v="login">← Retour à la connexion</button></div>'
      : `<div class="switch">${reg ? 'Déjà un compte ?' : 'Pas encore de compte ?'}<button data-a="authtab" data-v="${reg ? 'login' : 'register'}">${reg ? 'Se connecter' : 'Créer un compte'}</button></div>`;
    $app.innerHTML = `<section class="auth">${MONO()}
      <h1>${esc(CONFIG.names[0])} <span class="amp">&amp;</span><br>${esc(CONFIG.names[1])}</h1>
      <div class="sub">Nos idées de danses pour le mariage 💃🕺</div>
      <span class="jd"><span data-cd="j">J-…</span>&nbsp;·&nbsp;21 août 2027</span>
      ${S.demo ? '<div class="banner" style="margin:14px 0 0">Mode démo : aucune base connectée.</div>' : ''}
      ${form}${sw}
    </section>`;
    tick();
  }

  /* ——— Tirer pour rafraîchir ——— */
  const ptr = document.createElement('div'); ptr.className = 'ptr';
  ptr.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="#e27590" stroke-width="2.2" stroke-linecap="round"><path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 3v5h-5"/></svg>';
  document.body.appendChild(ptr);
  const PULL = 70; let py0 = null, pd = 0, busy = false;
  busyPtr = () => busy;
  const setPtr = (d, anim) => { ptr.classList.toggle('anim', !!anim); ptr.style.transform = `translateY(${Math.min(d, 110) - 70}px)`; ptr.style.opacity = Math.min(1, d / PULL); ptr.firstChild.style.transform = `rotate(${d * 3}deg)`; };
  window.addEventListener('touchstart', (e) => { py0 = !busy && window.scrollY <= 0 && e.touches.length === 1 && !e.target.closest('input') ? e.touches[0].clientY : null; pd = 0; }, { passive: true });
  window.addEventListener('touchmove', (e) => {
    if (py0 === null) return;
    const dy = e.touches[0].clientY - py0;
    if (dy <= 0 || window.scrollY > 0) { if (!pd) py0 = null; pd = 0; setPtr(0); return; }
    pd = dy * 0.5; if (e.cancelable) e.preventDefault(); setPtr(pd);
  }, { passive: false });
  window.addEventListener('touchend', async () => {
    if (py0 === null) return; py0 = null;
    if (pd < PULL) return setPtr(0, true);
    busy = true; haptic(); setPtr(PULL, true); ptr.classList.add('spin');
    const t0 = Date.now();
    try { await refresh(); } catch (e) { toast(e.message); }
    setTimeout(() => { ptr.classList.remove('spin'); setPtr(0, true); busy = false; }, Math.max(0, 500 - (Date.now() - t0)));
  });
  // Retour depuis Instagram : on rafraîchit pour voir les nouveaux avis
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (S.user && hiddenAt && Date.now() - hiddenAt > 30 * 60000) load().catch(() => {}); // nouveau passage : on repart de zéro
    else if (S.user && Date.now() - hiddenAt > 10000 && !document.activeElement?.matches('input')) refresh().catch(() => {});
  });

  /* ——— Actions ——— */
  function applyVote(r, k, val) {
    const p = me(), t = r.votes[k];
    t.mid = t.mid || [];
    t.up = t.up.filter((x) => x !== p); t.mid = t.mid.filter((x) => x !== p); t.down = t.down.filter((x) => x !== p);
    if (val === 1) t.up.push(p); if (val === 2) t.mid.push(p); if (val === -1) t.down.push(p);
    r.votes.mine[k] = val;
    r.votes.voters = r.votes.voters.filter((x) => x !== p); if (CRIT.some(([c]) => r.votes.mine[c])) r.votes.voters.push(p);
    r.votes.score = CRIT.reduce((s, [c]) => s + r.votes[c].up.length - r.votes[c].down.length, 0) + 2 * (r.superLikes || []).length;
  }
  const keepY = (fn) => { const y = window.scrollY; fn(); window.scrollTo(0, y); };

  document.addEventListener('click', async (e) => {
    const el = e.target.closest('[data-a]');
    if (!el || el.tagName === 'SELECT') return;
    const a = el.dataset.a, v = el.dataset.v;
    const r = S.id ? byId(S.id) : null;
    try {
      switch (a) {
        case 'authtab': S.authTab = v; S.forgotSent = false; return renderAuth();
        case 'resetlink': return resetLink(v);
        case 'share': try { await navigator.share({ text: v }); } catch { try { await navigator.clipboard.writeText(v); toast('Lien copié ✓'); } catch {} } return;
        case 'bell': { const open = !document.querySelector('.bpanel'); document.querySelector('.bwrap')?.remove(); if (open) { const w = document.createElement('div'); w.className = 'bwrap'; w.dataset.a = 'bellclose'; w.innerHTML = bellPanel(); document.body.appendChild(w); } return; }
        case 'bellclose': if (e.target === el || el.tagName === 'BUTTON') document.querySelector('.bwrap')?.remove(); return;
        case 'bellclear': {
          if (!el.dataset.confirm) { el.dataset.confirm = '1'; el.textContent = 'Confirmer ?'; return; }
          S.user.bellClearedAt = Date.now();
          S.reels.forEach((r) => { r.seen = true; }); S.newIds.clear(); S.onlyNew = false;
          const w = document.querySelector('.bwrap'); if (w) w.innerHTML = bellPanel();
          keepY(render);
          // efface aussi les notifications affichées sur le téléphone
          try { const reg = await navigator.serviceWorker?.ready; (await reg?.getNotifications?.() || []).forEach((n) => n.close()); } catch {}
          try { navigator.clearAppBadge?.(); } catch {}
          await api('/api/seen', { method: 'POST', data: { clearAll: true } });
          return toast('Notifications effacées');
        }
        case 'bellhide': {
          const id = el.dataset.id; S.user.bellHidden = [...(S.user.bellHidden || []), id]; S.newIds.delete(id);
          const row = el.closest('.brow'); row?.classList.add('gone');
          setTimeout(() => { const w = document.querySelector('.bwrap'); if (w) w.innerHTML = bellPanel(); keepY(render); }, 220);
          api('/api/seen', { method: 'POST', data: { hide: id } }).catch(() => {});
          return;
        }
        case 'bellopen': document.querySelector('.bwrap')?.remove(); return go('idea', el.dataset.id);
        case 'pushon': document.querySelector('.bwrap')?.remove(); return pushEnable();
        case 'pushoff': return pushDisable();
        case 'pushtest': { const r = await api('/api/push', { method: 'POST', data: { action: 'test' } }); return toast(r.sent ? 'Test envoyé 🔔' : 'Aucun téléphone abonné'); }
        case 'pushhide': S.push.hide = Date.now(); store.set('choreo_push_hide', S.push.hide); return keepY(render);
        case 'onlynew': S.onlyNew = !S.onlyNew; window.scrollTo(0, 0); return render();
        case 'tab': {
          S.onlyNew = false; S.tab = v; store.set('choreo_tab3', v); keepY(render);
          // garde l'onglet choisi visible dans la barre (défilement horizontal seulement)
          const seg = document.querySelector('.seg'), on = seg?.querySelector('.on');
          if (seg && on && seg.scrollWidth > seg.clientWidth) seg.scrollLeft = on.offsetLeft - (seg.clientWidth - on.offsetWidth) / 2;
          return;
        }
        case 'cat': S.cat = v; return keepY(render);
        case 'sort': S.sort = S.sort === 'top' ? 'recent' : 'top'; return keepY(render);
        case 'open': go('idea', el.dataset.id); if (el.dataset.anchor) requestAnimationFrame(() => document.querySelector('.cms')?.closest('.blk')?.scrollIntoView({ behavior: 'smooth', block: 'start' })); if (el.dataset.edit) { S.editMusic = true; render(); document.querySelector('[data-form=music] input')?.focus(); } return;
        case 'expand': S.open.has(v) ? S.open.delete(v) : S.open.add(v); haptic(); return keepY(render);
        case 'add': return go('add');
        case 'me': go('me'); if (S.user.admin) api('/api/debug').then((d) => { S.fails = d.fails; if (S.view === 'me') keepY(render); }).catch(() => {}); return;
        case 'back': return history.length > 1 && history.state?.view !== 'list' ? history.back() : go('list', null, { push: false });
        case 'editmusic': S.editMusic = true; keepY(render); document.querySelector('[data-form=music] input')?.focus(); return;
        case 'vote': {
          haptic(); const k = el.dataset.k, val = +v, rr = byId(el.dataset.id || S.id);
          const was = ratedAll(rr);
          applyVote(rr, k, val); keepY(render);
          document.querySelector(`[data-a=vote][data-id="${rr.id}"][data-k=${k}].${val === -1 ? 'no' : 'yes'}`)?.classList.add('pop');
          if (!was && ratedAll(rr)) toast('Merci pour ton avis ✨');
          await api('/api/vote', { method: 'POST', data: { id: rr.id, kind: k, value: val } }); return;
        }
        case 'setcat': {
          if (!canEditType(r)) return;
          haptic(); r.category = r.category === v ? null : v; keepY(render);
          await api('/api/reels', { method: 'PATCH', data: { id: r.id, category: r.category } }); return;
        }
        case 'pickcat': { const f = el.closest('form'); const cur = f.category.value === v ? '' : v; f.category.value = cur; f.querySelectorAll('[data-a=pickcat]').forEach((b) => b.classList.toggle('on', b.dataset.v === cur)); haptic(); return; }
        case 'quick': { const i = document.querySelector('[data-form=comment] input'); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); i.focus(); return; }
        case 'superlike': {
          const rr = byId(el.dataset.id); if (!rr) return;
          const L = new Set(rr.superLikes || []), had = L.has(me());
          if (!had && superUsed() >= SUPER_MAX) return toast(`Tu as déjà utilisé tes ${SUPER_MAX} super likes ⭐ Retire-en un pour le mettre ici.`);
          haptic(); had ? L.delete(me()) : L.add(me()); rr.superLikes = [...L]; rr.votes.score += had ? -2 : 2; keepY(render);
          if (!had) { document.querySelector(`.card[data-id="${rr.id}"] .slb, .slb[data-id="${rr.id}"]`)?.classList.add('pop'); const left = SUPER_MAX - superUsed(); toast(left ? `⭐ Super like ! Il t’en reste ${left}` : '⭐ Super like ! C’était ton dernier'); }
          try { const res = await api('/api/superlike', { method: 'POST', data: { id: rr.id } }); rr.superLikes = res.superLikes; }
          catch (err) { had ? L.add(me()) : L.delete(me()); rr.superLikes = [...L]; rr.votes.score += had ? 2 : -2; keepY(render); throw err; }
          return;
        }
        case 'likecom': {
          const rr = byId(el.dataset.id); const c = rr?.comments?.find((x) => x.id === v); if (!c) return;
          haptic(); const L = new Set(c.likes || []); L.has(me()) ? L.delete(me()) : L.add(me()); c.likes = [...L]; keepY(render);
          document.querySelector(`[data-a=likecom][data-v="${v}"]`)?.classList.add('pop');
          try { const res = await api('/api/comments', { method: 'POST', data: { action: 'like', id: rr.id, cid: v } }); rr.comments = res.comments; } catch (err) { L.has(me()) ? L.delete(me()) : L.add(me()); c.likes = [...L]; keepY(render); throw err; }
          return;
        }
        case 'delcom': { r.comments = r.comments.filter((c) => c.id !== v); keepY(render); await api('/api/comments', { method: 'POST', data: { action: 'delete', id: r.id, cid: v } }); return; }
        case 'status': { haptic(); r.status = v; r.statusAt = Date.now(); keepY(render); await api('/api/admin', { method: 'POST', data: { action: 'status', id: r.id, status: v } }); return toast(v === 'validated' ? '⭐️ Idée retenue' : v === 'rejected' ? 'Idée écartée' : 'Remise en attente'); }
        case 'delete':
          if (!el.dataset.confirm) { el.dataset.confirm = '1'; el.textContent = 'Touche encore pour confirmer'; return; }
          await api('/api/admin', { method: 'POST', data: { action: 'delete', id: r.id } }); toast('Idée supprimée'); S.reels = S.reels.filter((x) => x.id !== r.id); go('list', null, { push: false }); return refresh();
        case 'paste': try { document.querySelector('[name=url]').value = (await navigator.clipboard.readText()).trim(); } catch { toast('Colle le lien à la main'); } return;
        case 'copy': try { await navigator.clipboard.writeText(v); toast('Copié ✓'); } catch { toast('Sélectionne le texte pour le copier'); } return;
        case 'logout': await api('/api/auth?action=logout', { method: 'POST' }); S.user = null; S.reels = []; S.view = 'list'; return render();
      }
    } catch (err) { toast(err.message); refresh().catch(() => {}); }
  });

  document.addEventListener('input', (e) => {
    const f = e.target.closest('[data-form=comment]'); if (f) f.querySelector('button').disabled = !e.target.value.trim();
  });

  document.addEventListener('change', async (e) => {
    const el = e.target;
    if (el.dataset.a !== 'merge' || !el.value) return;
    try { const res = await api('/api/admin', { method: 'POST', data: { action: 'merge', id: S.id, into: el.value } }); toast('Doublons regroupés ✓'); await refresh(); go('idea', res.reel.id, { push: false }); } catch (err) { toast(err.message); }
  });

  document.addEventListener('submit', async (e) => {
    const f = e.target; e.preventDefault();
    const d = Object.fromEntries(new FormData(f));
    const btn = f.querySelector('button:not([type=button])'); if (btn) btn.disabled = true;
    const r = S.id ? byId(S.id) : null;
    try {
      if (f.dataset.form === 'forgot') { await api('/api/auth?action=forgot', { method: 'POST', data: d }); S.forgotSent = true; return renderAuth(); }
      if (f.dataset.form === 'reset') { const res = await api('/api/auth?action=reset', { method: 'POST', data: { code: S.resetCode, password: d.password } }); S.user = res.user; S.authTab = 'login'; toast('Mot de passe changé ✓'); await load(); return; }
      if (f.dataset.form === 'auth') { const res = await api(`/api/auth?action=${S.authTab}`, { method: 'POST', data: d }); S.user = res.user; await load(); window.scrollTo(0, 0); return; }
      if (f.dataset.form === 'add') {
        const res = await api('/api/submit', { method: 'POST', data: { text: d.url, music: d.music, note: d.note, category: d.category || undefined } });
        toast(res.message); await refresh(); history.replaceState({ view: 'idea', id: res.reel.id }, ''); go('idea', res.reel.id, { push: false }); return;
      }
      if (f.dataset.form === 'music') { r.music = d.music.trim() || null; S.editMusic = false; keepY(render); await api('/api/reels', { method: 'PATCH', data: { id: r.id, music: d.music } }); return; }
      if (f.dataset.form === 'comment') {
        const text = d.text.trim(); if (!text) return;
        r.comments = [...(r.comments || []), { id: 'tmp', pseudo: me(), text, at: Date.now() }];
        keepY(render);
        const res = await api('/api/comments', { method: 'POST', data: { action: 'add', id: r.id, text } });
        r.comments = res.comments; keepY(render); return;
      }
    } catch (err) {
      const box = f.querySelector('#err'); if (box) box.textContent = err.message; else toast(err.message);
    } finally { if (btn?.isConnected && f.dataset.form !== 'comment') btn.disabled = false; }
  });

  window.__choreoReload = () => load(); window.__choreoToast = toast;
  load().catch((e) => { $app.innerHTML = `<section class="auth">${MONO()}<h1>Connexion impossible</h1><p class="sub">${esc(e.message)}<br>Tire vers le bas pour réessayer.</p></section>`; });
})();
