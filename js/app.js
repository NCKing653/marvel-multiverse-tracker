/* ==========================================================================
   MARVEL MULTIVERSE TRACKER — Motore GitHub Pages (Smart Merge + Admin API)
   ========================================================================== */

const USER_STORAGE_KEY = 'marvel_multiverse_user_v3';
const POSTER_CACHE_KEY = 'marvel_multiverse_poster_cache_v3';
const TMDB_KEY_STORAGE = 'marvel_tracker_tmdb_key';
const ADMIN_CONFIG_KEY = 'marvel_tracker_github_admin';

const EARTHS = {
  'Terra-616': {
    name: 'MCU — Sacra Linea Temporale',
    desc: 'Film Marvel Studios, serie Disney+ live-action, Special, Marvel One-Shots e Defenders Saga',
    color: '#e62429',
    order: 1
  },
  'Multiverso MCU': {
    name: 'Ramificazioni MCU & TVA',
    desc: 'Serie Marvel Studios ambientate nella TVA o in linee temporali alternative (Loki, What If...?, Zombies...)',
    color: '#a855f7',
    order: 2
  },
  'Terra-828': {
    name: 'MCU — Fantastici 4 (Retro-futuristica)',
    desc: 'Universo ufficiale di The Fantastic Four: First Steps, collegato ad Avengers: Doomsday',
    color: '#38bdf8',
    order: 3
  },
  'Marvel TV Legacy': {
    name: 'Marvel Television Legacy (ABC / Hulu / Freeform)',
    desc: 'Agents of S.H.I.E.L.D., Agent Carter, Inhumans, Runaways, Cloak & Dagger, Helstrom',
    color: '#06b6d4',
    order: 4
  },
  'Terra-10005': {
    name: 'Universo Fox (X-Men & Deadpool)',
    desc: 'Saga X-Men, Wolverine, Logan, New Mutants e trilogia di Deadpool',
    color: '#f59e0b',
    order: 5
  },
  'Universi X-Men TV': {
    name: 'Serie X-Men Fox (Legion & The Gifted)',
    desc: 'Serie live-action ambientate in linee temporali mutanti alternative',
    color: '#d97706',
    order: 6
  },
  'Terra-92131': {
    name: "X-Men '97 (Animazione)",
    desc: 'Universo animato classico Marvel Animation',
    color: '#eab308',
    order: 7
  },
  'Terra-96283': {
    name: 'Spider-Man (Trilogia Raimi)',
    desc: "Trilogia di Tobey Maguire, collegata all'MCU in No Way Home",
    color: '#ef4444',
    order: 8
  },
  'Terra-120703': {
    name: 'The Amazing Spider-Man',
    desc: "Dittico di Andrew Garfield, collegato all'MCU in No Way Home",
    color: '#3b82f6',
    order: 9
  },
  'Terra-688B': {
    name: "Sony's Spider-Man Universe (SSU)",
    desc: 'Venom, Morbius, Kraven il Cacciatore (+ Madame Web come standalone Sony)',
    color: '#10b981',
    order: 10
  },
  'Terra-1610B': {
    name: 'Spider-Verse (Animazione Sony)',
    desc: 'Saga animata di Miles Morales, collegata al Multiverso live-action',
    color: '#ec4899',
    order: 11
  },
  'Terra-121698': {
    name: 'Fantastici 4 (Fox 2005–2007)',
    desc: 'Dittico originale Fox (Torcia Umana apparsa in Deadpool & Wolverine)',
    color: '#0ea5e9',
    order: 12
  },
  'Terra-26320': {
    name: 'Blade (Trilogia New Line)',
    desc: 'Trilogia con Wesley Snipes (Blade ritornato in Deadpool & Wolverine)',
    color: '#dc2626',
    order: 13
  },
  'Terra-701306': {
    name: 'Daredevil / Elektra (Fox 2003–2005)',
    desc: 'Universo Fox con Ben Affleck e Jennifer Garner (Elektra apparsa in Deadpool & Wolverine)',
    color: '#f43f5e',
    order: 14
  },
  'Terra-400083': {
    name: 'Hulk (2003 — Ang Lee)',
    desc: 'Film standalone diretto da Ang Lee con Eric Bana',
    color: '#16a34a',
    order: 15
  },
  'Terra-58732': {
    name: 'The Punisher (Film Legacy)',
    desc: 'The Punisher (2004) e Punisher: Zona di guerra (2008)',
    color: '#71717a',
    order: 16
  },
  'Terra-15866': {
    name: 'Fantastic 4 (Reboot 2015)',
    desc: 'Universo reboot Fox indipendente',
    color: '#64748b',
    order: 17
  },
  'Terra-121347': {
    name: 'Ghost Rider (Sony)',
    desc: 'Dittico con Nicolas Cage, universo indipendente',
    color: '#f97316',
    order: 18
  }
};

const STATUSES = {
  visto: { label: 'Visto', short: 'Visti', color: '#22c55e', icon: '✅' },
  in_corso: { label: 'In corso', short: 'In corso', color: '#38bdf8', icon: '▶️' },
  da_vedere: { label: 'Da vedere', short: 'Da vedere', color: '#f59e0b', icon: '📌' },
  da_riguardare: { label: 'Da riguardare', short: 'Da riguardare', color: '#a855f7', icon: '🔁' },
  in_uscita: { label: 'In uscita', short: 'In uscita', color: '#64748b', icon: '⏳' }
};

let publicCatalog = [];
let userState = { progress: {}, customItems: [], catalogOverrides: {}, deletedIds: [] };
let posterCache = {};
let items = [];
let currentView = 'earths';
let activeWatchlistTab = 'da_vedere';
let collapsedEarths = new Set();
let activeDetailId = null;
let editModalRating = 0;
let isSyncingPosters = false;
let uploadTarget = 'detail';
const tvmazeShowCache = new Map();
const sessionPosterPreview = new Map();

// --- Admin Config ---
function getAdminConfig() {
  try {
    const raw = localStorage.getItem(ADMIN_CONFIG_KEY);
    if (!raw) return null;
    const cfg = JSON.parse(raw);
    if (cfg && cfg.owner && cfg.repo && cfg.token) return cfg;
  } catch (_) {}
  return null;
}

function isAdminActive() {
  return Boolean(getAdminConfig());
}

function hasPendingCatalogChanges() {
  return (
    Object.keys(userState.catalogOverrides || {}).length > 0 ||
    (userState.customItems || []).length > 0 ||
    (userState.deletedIds || []).length > 0
  );
}

function updateAdminUI() {
  const active = isAdminActive();
  document.getElementById('adminBadge').style.display = active ? 'inline-block' : 'none';
  document.getElementById('adminPublishBtn').style.display = active ? 'inline-flex' : 'none';
  document.getElementById('adminPendingBadge').style.display =
    active && hasPendingCatalogChanges() ? 'inline-block' : 'none';
}

// --- Load & Smart Merge ---
function loadLocalUserState() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      userState = {
        progress: parsed.progress || {},
        customItems: Array.isArray(parsed.customItems) ? parsed.customItems : [],
        catalogOverrides: parsed.catalogOverrides || {},
        deletedIds: Array.isArray(parsed.deletedIds) ? parsed.deletedIds : []
      };
    }
  } catch (e) {
    console.warn('Errore lettura stato utente:', e);
  }

  try {
    const rawCache = localStorage.getItem(POSTER_CACHE_KEY);
    if (rawCache) posterCache = JSON.parse(rawCache) || {};
  } catch (_) {
    posterCache = {};
  }
}

function saveUserState(msg = null) {
  try {
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(userState));
  } catch (e) {
    if (e.name === 'QuotaExceededError') {
      alert('Memoria del browser piena! Se sei Admin, pubblica le locandine su GitHub per liberare spazio; altrimenti usa un URL web o esporta il backup JSON.');
      return false;
    }
    console.warn('Errore salvataggio localStorage:', e);
  }
  updateAdminUI();
  if (msg) showToast(msg);
  return true;
}

function savePosterCache() {
  try {
    localStorage.setItem(POSTER_CACHE_KEY, JSON.stringify(posterCache));
  } catch (_) {}
}

function buildMergedItems() {
  const deletedSet = new Set(userState.deletedIds || []);
  const merged = [];

  const mergeOne = (baseObj, isCustom = false) => {
    const ov = !isCustom && userState.catalogOverrides ? userState.catalogOverrides[baseObj.id] : null;
    const cat = ov ? { ...baseObj, ...ov } : { ...baseObj };
    const prog = userState.progress[cat.id] || {};
    const totalEpisodes = Number(cat.totalEpisodes) || 0;
    const defaultStatus = STATUSES[cat.defaultStatus] ? cat.defaultStatus : 'da_vedere';
    const status = STATUSES[prog.status] ? prog.status : defaultStatus;

    let watchedEpisodes = Array.isArray(prog.watchedEpisodes) ? prog.watchedEpisodes.map(Number) : null;
    if (watchedEpisodes === null) {
      watchedEpisodes = (totalEpisodes > 0 && status === 'visto')
        ? Array.from({ length: totalEpisodes }, (_, i) => i + 1)
        : [];
    } else {
      watchedEpisodes = [...new Set(watchedEpisodes.filter(n => n >= 1 && n <= totalEpisodes))].sort((a, b) => a - b);
    }

    const poster = sessionPosterPreview.has(Number(cat.id))
      ? sessionPosterPreview.get(Number(cat.id))
      : (prog.customPoster !== undefined
        ? prog.customPoster
        : (cat.poster || posterCache[cat.id] || ''));

    return {
      id: Number(cat.id),
      title: cat.title || '',
      year: Number(cat.year) || 2026,
      format: cat.format || 'Film',
      earth: cat.earth || 'Terra-616',
      saga: cat.saga || '',
      defaultStatus,
      status,
      mcu: cat.mcu || 'Sì',
      rating: Number(prog.rating) || 0,
      notes: prog.notes || '',
      plot: cat.plot || '',
      poster,
      catalogPoster: cat.poster || '',
      totalEpisodes,
      watchedEpisodes,
      seasonNum: cat.seasonNum ?? null,
      searchQuery: cat.searchQuery || cat.title || '',
      isCustom
    };
  };

  publicCatalog.forEach(c => {
    if (!deletedSet.has(Number(c.id))) merged.push(mergeOne(c, false));
  });

  (userState.customItems || []).forEach(c => {
    merged.push(mergeOne(c, true));
  });

  items = merged;
}

async function fetchPublicCatalog() {
  try {
    const res = await fetch('data/catalog.json?v=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (!Array.isArray(data)) throw new Error('catalog.json non valido');
    publicCatalog = data;
    buildMergedItems();
    updateAdminUI();
    render();
  } catch (err) {
    console.error('Errore caricamento data/catalog.json:', err);
    document.getElementById('mainContent').innerHTML = `
      <div class="empty-state">
        <h3 style="color:#fff; margin-bottom:10px;">⚠️ Impossibile caricare <code>data/catalog.json</code></h3>
        <p style="max-width:560px; margin:0 auto 12px;">
          Dettaglio errore: <code>${escapeHtml(err.message)}</code>
        </p>
        <p style="font-size:0.82rem; color:var(--text-muted); max-width:560px; margin:0 auto;">
          Controlla su GitHub che il file <code>data/catalog.json</code> esista, sia chiamato esattamente così (tutto minuscolo) e finisca con <code>]</code>.
        </p>
      </div>
    `;
  }
}

// --- Helpers ---
function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getEarthInfo(code) {
  return EARTHS[code] || { name: code, desc: 'Altro universo', color: '#94a3b8', order: 99 };
}

function getNextEpisode(it) {
  if (!it.totalEpisodes) return null;
  const set = new Set(it.watchedEpisodes || []);
  for (let i = 1; i <= it.totalEpisodes; i++) {
    if (!set.has(i)) return i;
  }
  return null;
}

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove('show'), 3000);
}

function populateEarthSelects() {
  const codes = Object.keys(EARTHS).sort((a, b) => EARTHS[a].order - EARTHS[b].order);
  document.getElementById('filterEarth').innerHTML =
    '<option value="">Tutte le Terre</option>' +
    codes.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)} — ${escapeHtml(EARTHS[c].name)}</option>`).join('');

  document.getElementById('fEarth').innerHTML =
    codes.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)} — ${escapeHtml(EARTHS[c].name)}</option>`).join('');
}

function ensureUserProgress(id) {
  if (!userState.progress[id]) userState.progress[id] = {};
  return userState.progress[id];
}

// --- Compressione & Gestione Copia/Incolla Locandine ---
function compressImageBlob(blob, maxWidth = 380, quality = 0.84) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Impossibile leggere l'immagine"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato immagine non supportato'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#0d111d';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        const kb = Math.round((dataUrl.length * 0.75) / 1024);
        resolve({ dataUrl, kb });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(blob);
  });
}

async function applyCustomPosterImage(blob, target = 'detail') {
  try {
    const { dataUrl, kb } = await compressImageBlob(blob);
    if (target === 'edit' && document.getElementById('editBackdrop').classList.contains('open')) {
      document.getElementById('fPoster').value = dataUrl;
      showToast(`🖼️ Immagine pronta (${kb} KB)! Premi "Salva Scheda".`);
    } else if (activeDetailId !== null) {
      const it = items.find(x => x.id === activeDetailId);
      if (!it) return;
      sessionPosterPreview.delete(it.id);
      ensureUserProgress(it.id).customPoster = dataUrl;
      it.poster = dataUrl;
      if (saveUserState(`🖼️ Locandina incollata (${kb} KB)!${isAdminActive() ? ' Clicca "☁️ Salva locandina su GitHub".' : ''}`)) {
        updateCardPosterDOM(it.id, dataUrl);
        renderDetailModal(it.id);
      }
    }
  } catch (err) {
    showToast('Errore immagine: ' + err.message);
  }
}

function applyCustomPosterUrl(id, urlStr) {
  const clean = (urlStr || '').trim();
  const it = items.find(x => x.id === id);
  if (!it) return;
  sessionPosterPreview.delete(id);
  const prog = ensureUserProgress(id);
  if (clean) {
    prog.customPoster = clean;
    it.poster = clean;
  } else {
    prog.customPoster = '';
    delete posterCache[id];
    savePosterCache();
    it.poster = '';
  }
  saveUserState(clean ? '🖼️ Locandina aggiornata!' : 'Locandina rimossa');
  updateCardPosterDOM(id, it.poster);
  if (activeDetailId === id) renderDetailModal(id);
}

async function pasteFromClipboard(target = 'detail') {
  if (navigator.clipboard && navigator.clipboard.read) {
    try {
      const clipItems = await navigator.clipboard.read();
      for (const clipItem of clipItems) {
        const imgType = clipItem.types.find(t => t.startsWith('image/'));
        if (imgType) {
          const blob = await clipItem.getType(imgType);
          await applyCustomPosterImage(blob, target);
          return;
        }
      }
      if (navigator.clipboard.readText) {
        const txt = (await navigator.clipboard.readText()).trim();
        if (/^https?:\/\//i.test(txt)) {
          if (target === 'edit') {
            document.getElementById('fPoster').value = txt;
            showToast('🔗 URL locandina incollato!');
          } else if (activeDetailId !== null) {
            applyCustomPosterUrl(activeDetailId, txt);
          }
          return;
        }
      }
      showToast("Negli appunti non c'è un'immagine o un link valido.");
      return;
    } catch (_) {
      showToast('Premi direttamente Ctrl+V (o Cmd+V su Mac) sulla tastiera!');
      return;
    }
  }
  showToast('Premi direttamente Ctrl+V (o Cmd+V su Mac) sulla tastiera!');
}

function triggerPosterUpload(target = 'detail') {
  uploadTarget = target;
  document.getElementById('posterUploadInput').click();
}

async function handlePosterFileUpload(event) {
  const file = event.target.files?.[0];
  event.target.value = '';
  if (!file) return;
  await applyCustomPosterImage(file, uploadTarget);
}

window.addEventListener('paste', async e => {
  const editOpen = document.getElementById('editBackdrop').classList.contains('open');
  const detailOpen = document.getElementById('detailBackdrop').classList.contains('open');
  if (!editOpen && !detailOpen) return;

  const cd = e.clipboardData;
  if (!cd) return;

  const imgItem = Array.from(cd.items || []).find(it => it.type && it.type.startsWith('image/'));
  if (imgItem) {
    e.preventDefault();
    const blob = imgItem.getAsFile();
    if (blob) await applyCustomPosterImage(blob, editOpen ? 'edit' : 'detail');
    return;
  }

  const activeTag = document.activeElement?.tagName;
  const isTyping = activeTag === 'INPUT' || activeTag === 'TEXTAREA';
  if (!isTyping && detailOpen && !editOpen && activeDetailId !== null) {
    const text = (cd.getData('text/plain') || '').trim();
    if (/^https?:\/\/.+/i.test(text)) {
      e.preventDefault();
      applyCustomPosterUrl(activeDetailId, text);
    }
  }
});

function handlePosterDragOver(e) {
  e.preventDefault();
  e.currentTarget.classList.add('drag-over');
}

function handlePosterDragLeave(e) {
  e.currentTarget.classList.remove('drag-over');
}

async function handlePosterDrop(e) {
  e.preventDefault();
  e.currentTarget.classList.remove('drag-over');
  const file = e.dataTransfer?.files?.[0];
  if (file && file.type.startsWith('image/')) {
    await applyCustomPosterImage(file, 'detail');
  } else {
    const url = (e.dataTransfer?.getData('text/uri-list') || e.dataTransfer?.getData('text/plain') || '').trim();
    if (/^https?:\/\/.+/i.test(url) && activeDetailId !== null) {
      applyCustomPosterUrl(activeDetailId, url);
    }
  }
}

async function downloadPosterForGitHub(id) {
  const it = items.find(x => x.id === id);
  if (!it || !it.poster) {
    showToast('Nessuna locandina presente da scaricare!');
    return;
  }
  try {
    let dataUrl = it.poster;
    if (!dataUrl.startsWith('data:image/')) {
      const resp = await fetch(dataUrl);
      const blob = await resp.blob();
      const compressed = await compressImageBlob(blob);
      dataUrl = compressed.dataUrl;
    }
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${id}.jpg`;
    a.click();
    showToast(`⬇️ Scaricata come "${id}.jpg" (caricala in posters/ su GitHub)`);
  } catch (_) {
    showToast('Impossibile scaricare direttamente questo URL (blocco CORS). Fai copia immagine + Ctrl+V e riprova!');
  }
}

// --- Aggiornamenti Chirurgici DOM (Zero Flicker) ---
function updateCardPosterDOM(id, posterUrl) {
  const card = document.querySelector(`.poster-card[data-id="${id}"] .poster-card-inner`);
  if (card) {
    let img = card.querySelector('.poster-img');
    if (!posterUrl) {
      if (img) img.remove();
    } else {
      if (!img) {
        img = document.createElement('img');
        img.className = 'poster-img';
        img.loading = 'lazy';
        const fallback = card.querySelector('.poster-fallback');
        fallback ? fallback.insertAdjacentElement('afterend', img) : card.prepend(img);
      }
      img.classList.remove('loaded');
      img.onload = () => img.classList.add('loaded');
      img.onerror = () => img.remove();
      img.src = posterUrl;
      if (img.complete && img.naturalWidth > 0) img.classList.add('loaded');
    }
  }

  document.querySelectorAll(`[data-thumb-id="${id}"]`).forEach(box => {
    let img = box.querySelector('img');
    if (!posterUrl) {
      if (img) img.remove();
    } else {
      if (!img) {
        img = document.createElement('img');
        img.loading = 'lazy';
        box.appendChild(img);
      }
      img.onerror = () => img.remove();
      img.src = posterUrl;
    }
  });
}

function refreshAfterSingleItemMutation(id) {
  renderDashboard();
  const fStatus = document.getElementById('filterStatus').value;
  const sort = document.getElementById('sortBy').value;
  if (currentView === 'earths' && !fStatus && sort !== 'rating-desc') {
    const it = items.find(x => x.id === id);
    const existingCard = document.querySelector(`.poster-card[data-id="${id}"]`);
    if (it && existingCard) {
      const temp = document.createElement('div');
      temp.innerHTML = renderPosterCard(it).trim();
      const newCard = temp.firstElementChild;
      const newImg = newCard.querySelector('.poster-img');
      if (newImg && newImg.complete) newImg.classList.add('loaded');
      existingCard.replaceWith(newCard);
      updateEarthHeaderStats(it.earth);
      return;
    }
  }
  render();
}

function updateEarthHeaderStats(earthCode) {
  const groupEl = document.querySelector(`.earth-group[data-earth="${CSS.escape(earthCode)}"]`);
  if (!groupEl) return;
  const filtered = getFilteredItems().filter(x => x.earth === earthCode);
  const released = filtered.filter(x => x.status !== 'in_uscita').length;
  const seen = filtered.filter(x => x.status === 'visto').length;
  const pct = released > 0 ? Math.round((seen / released) * 100) : 0;
  const label = groupEl.querySelector('.earth-stats-text');
  const fill = groupEl.querySelector('.mini-progress-fill');
  if (label) label.textContent = `${seen}/${released} visti (${pct}%)`;
  if (fill) fill.style.width = `${pct}%`;
}

// --- Episode Logic ---
function syncStatusFromEpisodes(it, silent = false) {
  if (!it.totalEpisodes) return;
  const count = it.watchedEpisodes.length;
  const prog = ensureUserProgress(it.id);

  if (count === it.totalEpisodes) {
    if (it.status !== 'visto') {
      it.status = 'visto';
      prog.status = 'visto';
      if (!silent) showToast(`🎉 "${it.title}" completata (${count}/${it.totalEpisodes}) → Visto!`);
    }
  } else if (count > 0) {
    if (it.status === 'da_vedere' || it.status === 'visto' || it.status === 'in_uscita') {
      it.status = 'in_corso';
      prog.status = 'in_corso';
      if (!silent) showToast(`▶️ "${it.title}" → In corso (Ep. ${count}/${it.totalEpisodes})`);
    }
  } else if (it.status === 'in_corso') {
    it.status = 'da_vedere';
    prog.status = 'da_vedere';
  }
}

function advanceNextEpisode(id, ev) {
  if (ev) ev.stopPropagation();
  const it = items.find(x => x.id === id);
  if (!it || !it.totalEpisodes) return;
  const next = getNextEpisode(it);
  if (!next) return;
  it.watchedEpisodes = [...new Set([...it.watchedEpisodes, next])].sort((a, b) => a - b);
  ensureUserProgress(id).watchedEpisodes = [...it.watchedEpisodes];
  syncStatusFromEpisodes(it, false);
  saveUserState();
  refreshAfterSingleItemMutation(id);
  if (activeDetailId === id) renderDetailModal(id);
}

function toggleEpisode(id, epNum) {
  const it = items.find(x => x.id === id);
  if (!it || !it.totalEpisodes) return;
  const set = new Set(it.watchedEpisodes);
  if (set.has(epNum)) set.delete(epNum);
  else set.add(epNum);
  it.watchedEpisodes = [...set].sort((a, b) => a - b);
  ensureUserProgress(id).watchedEpisodes = [...it.watchedEpisodes];
  syncStatusFromEpisodes(it, false);
  saveUserState();
  refreshAfterSingleItemMutation(id);
  if (activeDetailId === id) renderDetailModal(id);
}

function markEpisodesUpTo(id, upTo) {
  const it = items.find(x => x.id === id);
  if (!it || !it.totalEpisodes) return;
  const n = Math.max(0, Math.min(it.totalEpisodes, Number(upTo)));
  it.watchedEpisodes = Array.from({ length: n }, (_, i) => i + 1);
  ensureUserProgress(id).watchedEpisodes = [...it.watchedEpisodes];
  syncStatusFromEpisodes(it, false);
  saveUserState(n === 0 ? `Episodi azzerati per "${it.title}"` : `Segnati episodi 1–${n} di "${it.title}"`);
  refreshAfterSingleItemMutation(id);
  if (activeDetailId === id) renderDetailModal(id);
}

function startRewatch(id) {
  const it = items.find(x => x.id === id);
  if (!it) return;
  it.watchedEpisodes = [];
  it.status = 'in_corso';
  const prog = ensureUserProgress(id);
  prog.watchedEpisodes = [];
  prog.status = 'in_corso';
  saveUserState(`🔁 Rewatch avviato per "${it.title}" (0/${it.totalEpisodes})`);
  refreshAfterSingleItemMutation(id);
  if (activeDetailId === id) renderDetailModal(id);
}

// --- Status, Rating & Notes ---
function updateStatus(id, newStatus, ev) {
  if (ev) ev.stopPropagation();
  const it = items.find(x => x.id === id);
  if (!it) return;
  it.status = newStatus;
  const prog = ensureUserProgress(id);
  prog.status = newStatus;
  if (it.totalEpisodes > 0) {
    if (newStatus === 'visto') {
      it.watchedEpisodes = Array.from({ length: it.totalEpisodes }, (_, i) => i + 1);
      prog.watchedEpisodes = [...it.watchedEpisodes];
    } else if (newStatus === 'da_vedere') {
      it.watchedEpisodes = [];
      prog.watchedEpisodes = [];
    }
  }
  saveUserState(`"${it.title}" → ${STATUSES[newStatus].label}`);
  refreshAfterSingleItemMutation(id);
  if (activeDetailId === id) renderDetailModal(id);
}

function updateRating(id, newRating, ev) {
  if (ev) ev.stopPropagation();
  const it = items.find(x => x.id === id);
  if (!it) return;
  it.rating = newRating;
  ensureUserProgress(id).rating = newRating;
  saveUserState(newRating ? `Voto ${newRating}/5 salvato per "${it.title}"` : `Voto rimosso per "${it.title}"`);
  refreshAfterSingleItemMutation(id);
  if (activeDetailId === id) renderDetailModal(id);
}

function updateDetailNotes(id, val) {
  const it = items.find(x => x.id === id);
  if (!it) return;
  const clean = val.trim();
  if (it.notes === clean) return;
  it.notes = clean;
  ensureUserProgress(id).notes = clean;
  saveUserState('Nota personale salvata');
  refreshAfterSingleItemMutation(id);
}

// --- Filtering & Sorting ---
function getFilteredItems(ignoreStatusFilter = false) {
  const q = document.getElementById('searchInput').value.trim().toLowerCase();
  const fEarth = document.getElementById('filterEarth').value;
  const fFormat = document.getElementById('filterFormat').value;
  const fStatus = ignoreStatusFilter ? '' : document.getElementById('filterStatus').value;
  const fMcu = document.getElementById('filterMcu').value;
  const hideLegacy = document.getElementById('hideLegacyCheck').checked;
  const sort = document.getElementById('sortBy').value;

  let list = items.filter(it => {
    if (hideLegacy && (it.mcu === 'Legacy TV' || it.mcu === 'Standalone')) return false;
    if (fEarth && it.earth !== fEarth) return false;
    if (fFormat && it.format !== fFormat) return false;
    if (fStatus && it.status !== fStatus) return false;
    if (fMcu && it.mcu !== fMcu) return false;
    if (q) {
      const hay = `${it.title} ${it.year} ${it.earth} ${getEarthInfo(it.earth).name} ${it.saga} ${it.notes} ${it.plot}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  list.sort((a, b) => {
    if (sort === 'year-asc') return a.year - b.year || a.title.localeCompare(b.title);
    if (sort === 'year-desc') return b.year - a.year || a.title.localeCompare(b.title);
    if (sort === 'title-asc') return a.title.localeCompare(b.title);
    if (sort === 'rating-desc') return (b.rating || 0) - (a.rating || 0) || a.year - b.year;
    return 0;
  });
  return list;
}

// --- Dashboard & Earth Pills ---
function renderDashboard() {
  const hideLegacy = document.getElementById('hideLegacyCheck').checked;
  const scope = hideLegacy ? items.filter(it => it.mcu !== 'Legacy TV' && it.mcu !== 'Standalone') : items;

  const total = scope.length;
  const counts = { visto: 0, in_corso: 0, da_vedere: 0, da_riguardare: 0, in_uscita: 0 };
  const formats = {
    'Film': { seen: 0, released: 0 },
    'Serie TV': { seen: 0, released: 0 },
    'Special/Corti': { seen: 0, released: 0 }
  };
  let epSeen = 0, epTotalReleased = 0;

  scope.forEach(it => {
    if (counts[it.status] !== undefined) counts[it.status]++;
    if (formats[it.format] && it.status !== 'in_uscita') {
      formats[it.format].released++;
      if (it.status === 'visto') formats[it.format].seen++;
    }
    if (it.totalEpisodes > 0 && it.status !== 'in_uscita') {
      epTotalReleased += it.totalEpisodes;
      epSeen += (it.watchedEpisodes || []).length;
    }
  });

  const releasedTotal = total - counts.in_uscita;
  const pct = releasedTotal > 0 ? ((counts.visto / releasedTotal) * 100).toFixed(1) : '0.0';
  const activeStatusFilter = document.getElementById('filterStatus').value;

  document.getElementById('dashboard').innerHTML = `
    <div class="progress-header">
      <div class="progress-title">
        <span>Completamento ${hideLegacy ? 'MCU & Multiverso' : 'Multiverso Completo'} (già usciti)</span>
        <span style="color:var(--text-muted); font-weight:500; font-size:0.84rem;">
          ${counts.visto}/${releasedTotal} visti &bull; ${counts.in_uscita} in uscita &bull; ${total} totali
        </span>
      </div>
      <div class="progress-percent">${pct}%</div>
    </div>
    <div class="progress-bar-bg">
      <div class="progress-bar-fill" style="width:${pct}%"></div>
    </div>
    <div class="kpi-grid">
      ${Object.entries(STATUSES).map(([key, st]) => `
        <div class="kpi-card ${activeStatusFilter === key ? 'active' : ''}"
             style="--kpi-color:${st.color}"
             onclick="toggleStatusFilter('${key}')"
             title="Clicca per filtrare per ${st.label}">
          <div class="kpi-label">${st.icon} ${st.short}</div>
          <div class="kpi-value">${counts[key]}</div>
          <div class="kpi-sub">${total > 0 ? ((counts[key] / total) * 100).toFixed(1) : 0}% del catalogo</div>
        </div>
      `).join('')}
    </div>
    <div class="format-summary">
      <span><strong>Per formato:</strong></span>
      ${Object.entries(formats).map(([fmt, d]) => `
        <span class="format-pill">${fmt}: <strong>${d.seen}/${d.released}</strong></span>
      `).join('')}
      <span class="format-pill" style="border-color:rgba(56,189,248,0.35);">📺 Episodi visti: <strong>${epSeen}/${epTotalReleased}</strong></span>
    </div>
  `;

  const activeEarth = document.getElementById('filterEarth').value;
  const earthCounts = {};
  scope.forEach(it => earthCounts[it.earth] = (earthCounts[it.earth] || 0) + 1);
  const codes = Object.keys(EARTHS).filter(c => earthCounts[c]).sort((a, b) => EARTHS[a].order - EARTHS[b].order);

  document.getElementById('earthPills').innerHTML = `
    <button class="earth-chip ${!activeEarth ? 'active' : ''}" style="--chip-color:#e62429" onclick="setEarthFilter('')">
      🌌 Tutte le Terre (${total})
    </button>
    ${codes.map(c => `
      <button class="earth-chip ${activeEarth === c ? 'active' : ''}" style="--chip-color:${EARTHS[c].color}" onclick="setEarthFilter('${escapeHtml(c)}')">
        <span class="earth-dot"></span>${escapeHtml(c)} <span style="opacity:0.65;">(${earthCounts[c]})</span>
      </button>
    `).join('')}
  `;
}

function setEarthFilter(code) {
  const el = document.getElementById('filterEarth');
  el.value = el.value === code ? '' : code;
  render();
}

function toggleStatusFilter(statusKey) {
  const el = document.getElementById('filterStatus');
  if (currentView === 'kanban' && statusKey !== 'in_corso') {
    activeWatchlistTab = statusKey;
    el.value = '';
    render();
    return;
  }
  el.value = el.value === statusKey ? '' : statusKey;
  render();
}

function clearFilters() {
  document.getElementById('searchInput').value = '';
  document.getElementById('filterEarth').value = '';
  document.getElementById('filterFormat').value = '';
  document.getElementById('filterStatus').value = '';
  document.getElementById('filterMcu').value = '';
  document.getElementById('hideLegacyCheck').checked = false;
  document.getElementById('sortBy').value = 'year-asc';
  render();
}

// --- Rendering Components ---
function renderStatusSelect(item) {
  return `
    <select class="status-select status-${item.status}" onclick="event.stopPropagation()" onchange="updateStatus(${item.id}, this.value, event)">
      ${Object.entries(STATUSES).map(([k, st]) =>
        `<option value="${k}" ${item.status === k ? 'selected' : ''}>${st.icon} ${st.label}</option>`
      ).join('')}
    </select>
  `;
}

function renderStars(item, large = false) {
  const r = item.rating || 0;
  return `<div class="stars" onclick="event.stopPropagation()">${[1, 2, 3, 4, 5].map(n => `
    <button type="button" class="star-btn ${n <= r ? 'filled' : ''}"
      style="${large ? 'font-size:1.3rem;' : ''}"
      onclick="updateRating(${item.id}, ${n === r ? 0 : n}, event)">★</button>
  `).join('')}</div>`;
}

function renderFallbackPosterInner(it) {
  return `
    <div class="poster-fallback">
      <div class="poster-fallback-mark">${escapeHtml(it.earth)}</div>
      <div class="poster-fallback-title">${escapeHtml(it.title)}</div>
      <div class="poster-fallback-year">${it.year} &bull; ${escapeHtml(it.format)}</div>
    </div>
  `;
}

function renderPosterCard(it) {
  const earth = getEarthInfo(it.earth);
  const st = STATUSES[it.status];
  const hasEp = it.totalEpisodes > 0;
  const watchedCount = (it.watchedEpisodes || []).length;
  const epPct = hasEp ? Math.round((watchedCount / it.totalEpisodes) * 100) : 0;
  const nextEp = hasEp ? getNextEpisode(it) : null;
  const formatIcon = it.format === 'Film' ? '🎬' : (it.format === 'Serie TV' ? '📺' : '⚡');
  const starsStr = it.rating
    ? '★'.repeat(it.rating) + '<span style="opacity:0.25;">' + '★'.repeat(5 - it.rating) + '</span>'
    : '<span style="opacity:0.4; font-size:0.68rem;">Senza voto</span>';

  return `
    <div class="poster-card" data-id="${it.id}" style="--earth-color:${earth.color}" onclick="openDetail(${it.id})">
      <div class="poster-card-inner">
        ${renderFallbackPosterInner(it)}
        ${it.poster ? `<img class="poster-img" src="${escapeHtml(it.poster)}" alt="${escapeHtml(it.title)}" loading="lazy" onload="this.classList.add('loaded')" onerror="this.remove()" />` : ''}
        <div class="poster-scrim"></div>

        <div class="poster-top">
          <span class="status-pill status-${it.status}" title="${st.label}">${st.icon} ${st.label}</span>
          <span class="poster-year-pill">${formatIcon} ${it.year}</span>
        </div>

        <div class="poster-bottom">
          <div class="poster-title">${escapeHtml(it.title)}</div>
          <div class="poster-sub-row">
            <span class="poster-stars-mini">${starsStr}</span>
            <span style="font-size:0.69rem; opacity:0.85;">${escapeHtml(it.saga || it.format)}</span>
          </div>
          ${hasEp ? `
            <div class="ep-mini-wrap" onclick="event.stopPropagation()">
              <div class="ep-mini-top">
                <span>Ep. ${watchedCount}/${it.totalEpisodes}${nextEp ? ` &bull; Pros. ${nextEp}` : ' ✓'}</span>
                ${nextEp ? `<button class="ep-plus-btn" onclick="advanceNextEpisode(${it.id}, event)" title="Segna episodio ${nextEp} come visto">+1 Ep</button>` : ''}
              </div>
              <div class="ep-mini-bar"><div class="ep-mini-bar-fill" style="width:${epPct}%"></div></div>
            </div>
          ` : ''}
          ${it.notes ? `<div class="note-dot" title="${escapeHtml(it.notes)}">📝 ${escapeHtml(it.notes)}</div>` : ''}
        </div>
      </div>
    </div>
  `;
}

// --- Views ---
function renderEarthsView(list) {
  if (!list.length) return '<div class="empty-state">Nessun titolo trovato con i filtri attuali.</div>';

  const groups = {};
  list.forEach(it => {
    if (!groups[it.earth]) groups[it.earth] = [];
    groups[it.earth].push(it);
  });

  const sortedKeys = Object.keys(groups).sort((a, b) => getEarthInfo(a).order - getEarthInfo(b).order);

  return sortedKeys.map(code => {
    const info = getEarthInfo(code);
    const groupItems = groups[code];
    const released = groupItems.filter(x => x.status !== 'in_uscita').length;
    const seen = groupItems.filter(x => x.status === 'visto').length;
    const pct = released > 0 ? Math.round((seen / released) * 100) : 0;
    const isCollapsed = collapsedEarths.has(code);

    return `
      <div class="earth-group ${isCollapsed ? 'collapsed' : ''}" data-earth="${escapeHtml(code)}" style="--earth-color:${info.color}">
        <div class="earth-header" onclick="toggleEarth('${escapeHtml(code)}')">
          <div class="earth-title-wrap">
            <span class="earth-code">${escapeHtml(code)}</span>
            <div>
              <div class="earth-name">${escapeHtml(info.name)}</div>
              <div class="earth-desc">${escapeHtml(info.desc)}</div>
            </div>
          </div>
          <div class="earth-stats">
            <span class="earth-stats-text" style="font-size:0.84rem; font-weight:700; font-variant-numeric:tabular-nums;">
              ${seen}/${released} visti (${pct}%)
            </span>
            <div class="mini-progress">
              <div class="mini-progress-fill" style="width:${pct}%"></div>
            </div>
            <span style="color:var(--text-muted); font-size:0.9rem;">${isCollapsed ? '▸' : '▾'}</span>
          </div>
        </div>
        <div class="poster-grid">
          ${groupItems.map(it => renderPosterCard(it)).join('')}
        </div>
      </div>
    `;
  }).join('');
}

// --- Nuova Watchlist Hub (Continua a guardare + Schede ampie + Scelta Casuale) ---
function setWatchlistTab(tabKey) {
  activeWatchlistTab = tabKey;
  document.getElementById('filterStatus').value = '';
  render();
}

function pickRandomWatchlistItem() {
  const baseList = getFilteredItems(true);
  let pool = baseList.filter(it => it.status === activeWatchlistTab);
  if (activeWatchlistTab === 'visto' || activeWatchlistTab === 'in_uscita' || pool.length === 0) {
    pool = baseList.filter(it => it.status === 'da_vedere' || it.status === 'da_riguardare');
  }
  if (!pool.length) {
    showToast('Nessun titolo disponibile da pescare con i filtri attuali!');
    return;
  }
  const pick = pool[Math.floor(Math.random() * pool.length)];
  showToast(`🎲 Stasera potresti guardare: "${pick.title}" (${pick.year})!`);
  openDetail(pick.id);
}

function renderWatchlistCard(it) {
  const earth = getEarthInfo(it.earth);
  const hasEp = it.totalEpisodes > 0;
  const w = (it.watchedEpisodes || []).length;
  const epPct = hasEp ? Math.round((w / it.totalEpisodes) * 100) : 0;
  const nextEp = hasEp ? getNextEpisode(it) : null;

  let actionButtons = '';
  if (it.status === 'in_corso') {
    actionButtons = `
      ${hasEp && nextEp ? `<button class="btn btn-xs btn-primary" onclick="advanceNextEpisode(${it.id}, event)">+1 Ep (Ep. ${nextEp})</button>` : ''}
      <button class="btn btn-xs btn-success-soft" onclick="updateStatus(${it.id}, 'visto', event)">✅ Completa</button>
      <button class="btn btn-xs" onclick="updateStatus(${it.id}, 'da_vedere', event)" title="Rimetti in Da vedere">📌 Pausa</button>
    `;
  } else if (it.status === 'da_vedere') {
    actionButtons = `
      <button class="btn btn-xs btn-accent-soft" onclick="updateStatus(${it.id}, 'in_corso', event)">▶️ Inizia</button>
      <button class="btn btn-xs btn-success-soft" onclick="updateStatus(${it.id}, 'visto', event)">✅ Visto</button>
    `;
  } else if (it.status === 'da_riguardare') {
    actionButtons = `
      ${hasEp
        ? `<button class="btn btn-xs btn-purple-soft" onclick="event.stopPropagation(); startRewatch(${it.id})">▶️ Avvia Rewatch</button>`
        : `<button class="btn btn-xs btn-accent-soft" onclick="updateStatus(${it.id}, 'in_corso', event)">▶️ Inizia Rewatch</button>`
      }
      <button class="btn btn-xs btn-success-soft" onclick="updateStatus(${it.id}, 'visto', event)">✅ Fatto</button>
    `;
  } else if (it.status === 'in_uscita') {
    actionButtons = `
      <button class="btn btn-xs btn-accent-soft" onclick="updateStatus(${it.id}, 'da_vedere', event)">📌 Sposta in Da vedere</button>
    `;
  } else {
    actionButtons = `
      <button class="btn btn-xs btn-purple-soft" onclick="updateStatus(${it.id}, 'da_riguardare', event)">🔁 Metti in Rewatch</button>
    `;
  }

  return `
    <div class="wl-card" style="--earth-color:${earth.color}" onclick="openDetail(${it.id})">
      <div class="wl-poster" data-thumb-id="${it.id}">
        <div class="wl-poster-code">${escapeHtml(it.earth)}</div>
        <div class="wl-poster-name">${escapeHtml(it.title)}</div>
        ${it.poster ? `<img src="${escapeHtml(it.poster)}" alt="${escapeHtml(it.title)}" loading="lazy" onerror="this.remove()" />` : ''}
      </div>

      <div class="wl-body">
        <div class="wl-top-row">
          <div class="wl-title">${escapeHtml(it.title)}</div>
          <div class="wl-year">${it.year}</div>
        </div>

        <div class="wl-meta">
          <span class="badge badge-earth" style="--earth-color:${earth.color}">${escapeHtml(it.earth)}</span>
          <span class="badge badge-format">${escapeHtml(it.format)}</span>
          ${it.saga ? `<span class="badge badge-saga">${escapeHtml(it.saga)}</span>` : ''}
        </div>

        ${it.plot ? `<div class="wl-plot">${escapeHtml(it.plot)}</div>` : ''}

        ${it.notes ? `<div class="wl-note" title="${escapeHtml(it.notes)}">📝 ${escapeHtml(it.notes)}</div>` : ''}

        ${hasEp ? `
          <div class="wl-ep-box" onclick="event.stopPropagation()">
            <div class="wl-ep-row">
              <span>📺 Episodi: ${w}/${it.totalEpisodes} (${epPct}%)</span>
              <span>${nextEp ? `Prossimo: Ep. ${nextEp}` : '✅ Stagione conclusa'}</span>
            </div>
            <div class="ep-mini-bar" style="height:5px;"><div class="ep-mini-bar-fill" style="width:${epPct}%"></div></div>
          </div>
        ` : ''}

        <div class="wl-actions" onclick="event.stopPropagation()">
          <div class="wl-action-btns">${actionButtons}</div>
          ${renderStars(it)}
        </div>
      </div>
    </div>
  `;
}

function renderKanbanView() {
  // In Watchlist Hub usiamo tutti i filtri tranne lo stato (gestito dai tab dedicati!)
  const fStatus = document.getElementById('filterStatus').value;
  if (fStatus && fStatus !== 'in_corso') activeWatchlistTab = fStatus;

  const baseList = getFilteredItems(true);
  const inCorso = baseList.filter(it => it.status === 'in_corso');

  const tabsDef = [
    { key: 'da_vedere', label: 'Da vedere', icon: '📌', color: '#f59e0b' },
    { key: 'da_riguardare', label: 'Da riguardare', icon: '🔁', color: '#a855f7' },
    { key: 'in_uscita', label: 'In uscita', icon: '⏳', color: '#64748b' },
    { key: 'visto', label: 'Archivio Visti', icon: '✅', color: '#22c55e' }
  ];

  const grouped = {
    da_vedere: baseList.filter(it => it.status === 'da_vedere'),
    da_riguardare: baseList.filter(it => it.status === 'da_riguardare'),
    in_uscita: baseList.filter(it => it.status === 'in_uscita'),
    visto: baseList.filter(it => it.status === 'visto')
  };

  const activeItems = grouped[activeWatchlistTab] || [];

  return `
    <div class="watchlist-wrap">
      ${inCorso.length > 0 ? `
        <section class="wl-section wl-continue">
          <div class="wl-section-head">
            <div class="wl-section-title">
              <span>▶️ Continua a guardare</span>
              <span class="badge badge-saga">${inCorso.length} in corso</span>
            </div>
            <span style="font-size:0.8rem; color:var(--text-muted);">Riprendi subito da dove ti eri fermato</span>
          </div>
          <div class="wl-continue-grid">
            ${inCorso.map(it => renderWatchlistCard(it)).join('')}
          </div>
        </section>
      ` : ''}

      <section class="wl-section">
        <div class="wl-tabs-bar">
          <div class="wl-tabs">
            ${tabsDef.map(t => `
              <button class="wl-tab ${activeWatchlistTab === t.key ? 'active' : ''}"
                      style="--tab-color:${t.color}"
                      onclick="setWatchlistTab('${t.key}')">
                <span>${t.icon} ${t.label}</span>
                <span class="wl-tab-count">${grouped[t.key].length}</span>
              </button>
            `).join('')}
          </div>
          <button class="btn btn-primary btn-sm" onclick="pickRandomWatchlistItem()" title="Pesca un titolo a caso dalla tua coda da guardare">
            🎲 Scegli per me
          </button>
        </div>

        ${activeItems.length
          ? `<div class="wl-grid">${activeItems.map(it => renderWatchlistCard(it)).join('')}</div>`
          : `<div class="empty-state" style="padding:36px 20px;">Nessun titolo in questa sezione con i filtri attuali.</div>`
        }
      </section>
    </div>
  `;
}

function renderTableView(list) {
  if (!list.length) return '<div class="empty-state">Nessun titolo trovato con i filtri attuali.</div>';
  return `
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th></th>
            <th>Anno</th>
            <th>Titolo &amp; Note</th>
            <th>Formato</th>
            <th>Terra</th>
            <th>Episodi</th>
            <th>Stato</th>
            <th>Voto</th>
          </tr>
        </thead>
        <tbody>
          ${list.map(it => {
            const earth = getEarthInfo(it.earth);
            const hasEp = it.totalEpisodes > 0;
            const w = (it.watchedEpisodes || []).length;
            const nextEp = hasEp ? getNextEpisode(it) : null;
            return `
              <tr onclick="openDetail(${it.id})">
                <td>
                  <div class="table-thumb" data-thumb-id="${it.id}" style="--earth-color:${earth.color}">
                    ${it.poster ? `<img src="${escapeHtml(it.poster)}" loading="lazy" onerror="this.remove()" />` : ''}
                  </div>
                </td>
                <td style="font-weight:800; color:var(--text-muted); font-variant-numeric:tabular-nums;">${it.year}</td>
                <td>
                  <div style="font-weight:700;">${escapeHtml(it.title)}</div>
                  <div style="font-size:0.74rem; color:var(--text-muted);">${escapeHtml(it.saga || '')}${it.notes ? ` &bull; 📝 ${escapeHtml(it.notes)}` : ''}</div>
                </td>
                <td><span class="badge badge-format">${escapeHtml(it.format)}</span></td>
                <td><span class="badge badge-earth" style="--earth-color:${earth.color}">${escapeHtml(it.earth)}</span></td>
                <td onclick="event.stopPropagation()">
                  ${hasEp ? `
                    <div style="display:flex; align-items:center; gap:6px; white-space:nowrap;">
                      <span style="font-size:0.78rem; font-weight:700; color:#7dd3fc;">${w}/${it.totalEpisodes}</span>
                      ${nextEp ? `<button class="ep-plus-btn" onclick="advanceNextEpisode(${it.id}, event)">+1</button>` : '<span style="color:var(--visto); font-size:0.75rem;">✓</span>'}
                    </div>
                  ` : '<span style="color:var(--text-muted);">—</span>'}
                </td>
                <td>${renderStatusSelect(it)}</td>
                <td>${renderStars(it)}</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function setView(view) {
  currentView = view;
  document.querySelectorAll('.view-tab').forEach(b => b.classList.toggle('active', b.dataset.view === view));
  document.getElementById('toggleAllBtn').style.display = view === 'earths' ? 'inline-flex' : 'none';
  render();
}

function toggleEarth(code) {
  const groupEl = document.querySelector(`.earth-group[data-earth="${CSS.escape(code)}"]`);
  if (collapsedEarths.has(code)) {
    collapsedEarths.delete(code);
    if (groupEl) groupEl.classList.remove('collapsed');
  } else {
    collapsedEarths.add(code);
    if (groupEl) groupEl.classList.add('collapsed');
  }
  if (groupEl) {
    const arrow = groupEl.querySelector('.earth-stats span:last-child');
    if (arrow) arrow.textContent = collapsedEarths.has(code) ? '▸' : '▾';
  }
}

function toggleAllEarths() {
  const allCodes = Object.keys(EARTHS);
  const shouldCollapse = collapsedEarths.size < allCodes.length / 2;
  if (shouldCollapse) allCodes.forEach(c => collapsedEarths.add(c));
  else collapsedEarths.clear();
  document.querySelectorAll('.earth-group').forEach(el => {
    el.classList.toggle('collapsed', shouldCollapse);
    const arrow = el.querySelector('.earth-stats span:last-child');
    if (arrow) arrow.textContent = shouldCollapse ? '▸' : '▾';
  });
}

function render() {
  renderDashboard();
  const filtered = getFilteredItems();
  document.getElementById('resultsCount').textContent = `${filtered.length} di ${items.length} titoli`;
  const main = document.getElementById('mainContent');
  if (currentView === 'earths') main.innerHTML = renderEarthsView(filtered);
  else if (currentView === 'kanban') main.innerHTML = renderKanbanView();
  else main.innerHTML = renderTableView(filtered);

  main.querySelectorAll('.poster-img').forEach(img => {
    if (img.complete && img.naturalWidth > 0) img.classList.add('loaded');
  });
}

// --- Hero Detail Modal ---
function openDetail(id) {
  activeDetailId = id;
  renderDetailModal(id);
  document.getElementById('detailBackdrop').classList.add('open');
}

function closeDetail() {
  activeDetailId = null;
  document.getElementById('detailBackdrop').classList.remove('open');
}

function renderDetailModal(id) {
  const it = items.find(x => x.id === id);
  if (!it) return;
  const earth = getEarthInfo(it.earth);
  const hasEp = it.totalEpisodes > 0;
  const watchedSet = new Set(it.watchedEpisodes || []);
  const watchedCount = watchedSet.size;
  const nextEp = hasEp ? getNextEpisode(it) : null;
  const epPct = hasEp ? Math.round((watchedCount / it.totalEpisodes) * 100) : 0;
  const admin = isAdminActive();

  const heroStyle = it.poster
    ? `background-image:url('${it.poster.replace(/'/g, "\\'")}')`
    : `background:radial-gradient(circle at 30% 30%, ${earth.color}, #0d111d 70%)`;

  const isDataUrl = (it.poster || '').startsWith('data:');

  document.getElementById('detailModal').innerHTML = `
    <div class="detail-hero-bg" style="${heroStyle}"></div>
    <div class="detail-hero-fade"></div>
    <button class="detail-close" onclick="closeDetail()">✕</button>

    <div class="detail-content" style="--earth-color:${earth.color}">
      <div>
        <div class="detail-poster-box"
             ondragover="handlePosterDragOver(event)"
             ondragleave="handlePosterDragLeave(event)"
             ondrop="handlePosterDrop(event)"
             title="Trascina qui un'immagine o premi Ctrl+V per sostituire la locandina">
          ${renderFallbackPosterInner(it)}
          ${it.poster ? `<img src="${escapeHtml(it.poster)}" alt="${escapeHtml(it.title)}" onerror="this.remove()" />` : ''}
          <div class="poster-drop-hint">📋 Ctrl+V o trascina immagine qui</div>
        </div>

        <div class="poster-paste-panel">
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px;">
            <button class="btn btn-xs btn-accent-soft" style="justify-content:center;" onclick="pasteFromClipboard('detail')">📋 Incolla</button>
            <button class="btn btn-xs" style="justify-content:center;" onclick="triggerPosterUpload('detail')">📁 Dal PC</button>
          </div>
          <div class="poster-url-row">
            <input type="text" id="quickPosterUrl" value="${isDataUrl ? '' : escapeHtml(it.poster || '')}"
              placeholder="${isDataUrl ? 'Immagine personalizzata pronta' : 'Incolla URL immagine...'}"
              onkeydown="if(event.key==='Enter'){ event.preventDefault(); applyCustomPosterUrl(${it.id}, this.value); }" />
            <button class="btn btn-xs btn-primary" onclick="applyCustomPosterUrl(${it.id}, document.getElementById('quickPosterUrl').value)">OK</button>
          </div>
          <div style="display:flex; gap:6px;">
            <button class="btn btn-xs" style="flex:1; justify-content:center;" onclick="fetchSinglePoster(${it.id})">🔄 Cerca online</button>
            ${it.poster ? `<button class="btn btn-xs" onclick="downloadPosterForGitHub(${it.id})" title="Scarica già rinominata come ${it.id}.jpg">⬇️ ${it.id}.jpg</button>` : ''}
            ${it.poster ? `<button class="btn btn-xs btn-danger" onclick="applyCustomPosterUrl(${it.id}, '')" title="Rimuovi locandina">🗑</button>` : ''}
          </div>
          ${admin && it.poster ? `
            <button class="btn btn-xs btn-admin" style="justify-content:center; margin-top:2px;" onclick="uploadSinglePosterToGitHub(${it.id})">
              ☁️ Salva locandina su GitHub (per tutti)
            </button>
          ` : ''}
          <button class="btn btn-xs" style="justify-content:center; margin-top:2px;" onclick="openEditModal(${it.id})">✎ Modifica scheda completa</button>
        </div>
      </div>

      <div class="detail-info">
        <div class="detail-meta">
          <span class="badge badge-earth" style="--earth-color:${earth.color}">${escapeHtml(it.earth)} &bull; ${escapeHtml(earth.name)}</span>
          <span class="badge badge-format">${escapeHtml(it.format)}</span>
          ${it.saga ? `<span class="badge badge-saga">${escapeHtml(it.saga)}</span>` : ''}
          <span class="badge badge-format">${it.year}</span>
        </div>

        <div class="detail-title">${escapeHtml(it.title)}</div>

        <div class="detail-plot">
          <div style="font-size:0.72rem; font-weight:800; text-transform:uppercase; letter-spacing:0.06em; color:var(--text-muted); margin-bottom:4px;">Trama</div>
          ${escapeHtml(it.plot || 'Nessuna trama inserita. Clicca "Modifica scheda completa" per aggiungerla.')}
        </div>

        <div class="detail-controls">
          <div style="display:flex; align-items:center; gap:8px;">
            <span style="font-size:0.78rem; color:var(--text-muted); font-weight:700;">Stato:</span>
            ${renderStatusSelect(it)}
          </div>
          <div style="display:flex; align-items:center; gap:8px;">
            <span style="font-size:0.78rem; color:var(--text-muted); font-weight:700;">Voto:</span>
            ${renderStars(it, true)}
          </div>
          ${hasEp && it.status === 'da_riguardare' ? `
            <button class="btn btn-sm" style="border-color:var(--da-riguardare); color:#e9d5ff;" onclick="startRewatch(${it.id})">
              🔁 Avvia Rewatch (0/${it.totalEpisodes})
            </button>
          ` : ''}
        </div>

        ${hasEp ? `
          <div class="episodes-panel">
            <div class="episodes-head">
              <div>
                <div class="episodes-title">📺 Tracker Episodi: ${watchedCount} / ${it.totalEpisodes} (${epPct}%)</div>
                <div class="episodes-next">
                  ${nextEp ? `Prossimo episodio da guardare: Episodio ${nextEp}` : '✅ Tutti gli episodi di questa stagione sono stati visti!'}
                </div>
              </div>
              <div class="episodes-actions">
                ${nextEp ? `<button class="btn btn-xs btn-primary" onclick="advanceNextEpisode(${it.id})">+1 (Segna Ep. ${nextEp})</button>` : ''}
                <select class="filter-select" style="padding:4px 8px; font-size:0.74rem;" onchange="if(this.value) { markEpisodesUpTo(${it.id}, this.value); this.value=''; }">
                  <option value="">Segna fino a...</option>
                  ${Array.from({ length: it.totalEpisodes }, (_, i) => `<option value="${i + 1}">Episodi 1 → ${i + 1}</option>`).join('')}
                </select>
                <button class="btn btn-xs" onclick="markEpisodesUpTo(${it.id}, ${it.totalEpisodes})">Tutti</button>
                <button class="btn btn-xs" onclick="markEpisodesUpTo(${it.id}, 0)">Azzera</button>
              </div>
            </div>
            <div class="ep-mini-bar" style="height:6px;"><div class="ep-mini-bar-fill" style="width:${epPct}%"></div></div>
            <div class="episodes-grid">
              ${Array.from({ length: it.totalEpisodes }, (_, i) => {
                const num = i + 1;
                const isW = watchedSet.has(num);
                const isNext = num === nextEp;
                return `
                  <button type="button"
                    class="ep-tile ${isW ? 'watched' : ''} ${isNext ? 'next-up' : ''}"
                    onclick="toggleEpisode(${it.id}, ${num})"
                    title="${isW ? 'Visto — clicca per rimuovere' : (isNext ? 'Prossimo episodio — clicca per segnarlo visto' : 'Clicca per segnare visto')}">
                    Ep. ${num}${isW ? ' ✓' : ''}
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        ` : ''}

        <div class="detail-notes-box">
          <label style="display:block; font-size:0.76rem; font-weight:700; color:var(--text-muted); margin-bottom:5px;">
            📝 Note personali (visibili solo a te, salvate automaticamente)
          </label>
          <textarea rows="2" placeholder="Es. Minuto a cui ti sei fermato, scene post-credit, appunti..."
            onblur="updateDetailNotes(${it.id}, this.value)">${escapeHtml(it.notes || '')}</textarea>
        </div>
      </div>
    </div>
  `;
}

// --- Edit / Add Modal ---
function setEditRating(val) {
  editModalRating = val;
  document.getElementById('editModalStars').innerHTML = [1, 2, 3, 4, 5].map(n => `
    <button type="button" class="star-btn ${n <= editModalRating ? 'filled' : ''}" style="font-size:1.35rem;" onclick="setEditRating(${n})">★</button>
  `).join('');
}

function toggleEpisodesField() {
  const fmt = document.getElementById('fFormat').value;
  const epInput = document.getElementById('fTotalEp');
  if (fmt === 'Serie TV' && Number(epInput.value) === 0) epInput.value = 6;
  if (fmt === 'Film') epInput.value = 0;
}

function openEditModal(id = null) {
  const isEdit = id !== null;
  document.getElementById('editModalTitle').textContent = isEdit ? 'Modifica Scheda' : 'Aggiungi Nuovo Titolo';
  document.getElementById('deleteBtn').style.display = isEdit ? 'inline-flex' : 'none';

  if (isEdit) {
    const it = items.find(x => x.id === id);
    if (!it) return;
    document.getElementById('editId').value = it.id;
    document.getElementById('fTitle').value = it.title;
    document.getElementById('fYear').value = it.year;
    document.getElementById('fFormat').value = it.format;
    document.getElementById('fEarth').value = it.earth;
    document.getElementById('fSaga').value = it.saga || '';
    document.getElementById('fStatus').value = it.status;
    document.getElementById('fMcu').value = it.mcu || 'Sì';
    document.getElementById('fTotalEp').value = it.totalEpisodes || 0;
    document.getElementById('fSearchQuery').value = it.searchQuery || '';
    document.getElementById('fPoster').value = it.poster || '';
    document.getElementById('fPlot').value = it.plot || '';
    document.getElementById('fNotes').value = it.notes || '';
    setEditRating(it.rating || 0);
  } else {
    document.getElementById('editId').value = '';
    document.getElementById('fTitle').value = '';
    document.getElementById('fYear').value = 2027;
    document.getElementById('fFormat').value = 'Film';
    document.getElementById('fEarth').value = 'Terra-616';
    document.getElementById('fSaga').value = '';
    document.getElementById('fStatus').value = 'in_uscita';
    document.getElementById('fMcu').value = 'Sì';
    document.getElementById('fTotalEp').value = 0;
    document.getElementById('fSearchQuery').value = '';
    document.getElementById('fPoster').value = '';
    document.getElementById('fPlot').value = '';
    document.getElementById('fNotes').value = '';
    setEditRating(0);
  }

  document.getElementById('editBackdrop').classList.add('open');
  document.getElementById('fTitle').focus();
}

function closeEditModal() {
  document.getElementById('editBackdrop').classList.remove('open');
}

function saveEditForm(e) {
  e.preventDefault();
  const editId = document.getElementById('editId').value;
  const totalEpisodes = Math.max(0, parseInt(document.getElementById('fTotalEp').value, 10) || 0);
  const status = document.getElementById('fStatus').value;
  const title = document.getElementById('fTitle').value.trim();
  const posterVal = document.getElementById('fPoster').value.trim();

  const catalogFields = {
    title,
    year: parseInt(document.getElementById('fYear').value, 10) || 2027,
    format: document.getElementById('fFormat').value,
    earth: document.getElementById('fEarth').value,
    saga: document.getElementById('fSaga').value.trim(),
    defaultStatus: status === 'in_uscita' ? 'in_uscita' : 'da_vedere',
    mcu: document.getElementById('fMcu').value,
    totalEpisodes,
    searchQuery: document.getElementById('fSearchQuery').value.trim() || title,
    plot: document.getElementById('fPlot').value.trim()
  };

  let savedId;
  if (editId) {
    savedId = Number(editId);
    const existing = items.find(x => x.id === savedId);
    if (existing?.isCustom) {
      const cIdx = userState.customItems.findIndex(c => Number(c.id) === savedId);
      if (cIdx !== -1) {
        userState.customItems[cIdx] = { ...userState.customItems[cIdx], ...catalogFields };
        if (posterVal && !posterVal.startsWith('data:')) userState.customItems[cIdx].poster = posterVal;
      }
    } else {
      userState.catalogOverrides[savedId] = { ...(userState.catalogOverrides[savedId] || {}), ...catalogFields };
      if (posterVal && !posterVal.startsWith('data:')) userState.catalogOverrides[savedId].poster = posterVal;
    }

    const prog = ensureUserProgress(savedId);
    prog.status = status;
    prog.rating = editModalRating;
    prog.notes = document.getElementById('fNotes').value.trim();
    if (posterVal !== (existing?.poster || '')) prog.customPoster = posterVal;
    if (totalEpisodes > 0) {
      let eps = (existing?.watchedEpisodes || []).filter(n => n <= totalEpisodes);
      if (status === 'visto' && eps.length === 0) eps = Array.from({ length: totalEpisodes }, (_, i) => i + 1);
      prog.watchedEpisodes = eps;
    } else {
      prog.watchedEpisodes = [];
    }
    showToast(`Aggiornato "${title}"${isAdminActive() ? ' (clicca ☁️ Pubblica su GitHub per renderlo pubblico)' : ''}`);
  } else {
    const maxPub = publicCatalog.reduce((m, x) => Math.max(m, Number(x.id) || 0), 0);
    const maxCust = userState.customItems.reduce((m, x) => Math.max(m, Number(x.id) || 0), 0);
    savedId = Math.max(maxPub, maxCust) + 1;

    userState.customItems.push({
      id: savedId,
      ...catalogFields,
      seasonNum: null,
      poster: posterVal && !posterVal.startsWith('data:') ? posterVal : ''
    });

    const prog = ensureUserProgress(savedId);
    prog.status = status;
    prog.rating = editModalRating;
    prog.notes = document.getElementById('fNotes').value.trim();
    if (posterVal) prog.customPoster = posterVal;
    prog.watchedEpisodes = (totalEpisodes > 0 && status === 'visto')
      ? Array.from({ length: totalEpisodes }, (_, i) => i + 1)
      : [];

    showToast(`Aggiunto "${title}"${isAdminActive() ? ' — clicca ☁️ Pubblica su GitHub per tutti!' : ''}`);
  }

  saveUserState();
  buildMergedItems();
  closeEditModal();
  render();
  if (activeDetailId === savedId) renderDetailModal(savedId);
}

function deleteCurrentItem() {
  const id = Number(document.getElementById('editId').value);
  const it = items.find(x => x.id === id);
  if (!it) return;
  if (!confirm(`Vuoi davvero eliminare "${it.title}"?`)) return;

  if (it.isCustom) {
    userState.customItems = userState.customItems.filter(c => Number(c.id) !== id);
  } else {
    if (!userState.deletedIds.includes(id)) userState.deletedIds.push(id);
    delete userState.catalogOverrides[id];
  }
  delete userState.progress[id];
  saveUserState(`Eliminato "${it.title}"`);
  buildMergedItems();
  closeEditModal();
  if (activeDetailId === id) closeDetail();
  render();
}

// --- GitHub Admin API ---
function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

async function githubGetFileSha(cfg, path) {
  const url = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${path}?ref=${encodeURIComponent(cfg.branch || 'main')}`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      Accept: 'application/vnd.github+json'
    }
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `Errore GitHub HTTP ${res.status}`);
  }
  const data = await res.json();
  return data.sha;
}

async function githubPutFile(cfg, path, base64Content, commitMessage) {
  const sha = await githubGetFileSha(cfg, path);
  const url = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${path}`;
  const body = {
    message: commitMessage,
    content: base64Content,
    branch: cfg.branch || 'main'
  };
  if (sha) body.sha = sha;

  const res = await fetch(url, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `Errore salvataggio GitHub HTTP ${res.status}`);
  }
  return res.json();
}

async function githubDeleteFile(cfg, path, sha, commitMessage) {
  const url = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${path}`;
  const res = await fetch(url, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      message: commitMessage,
      sha,
      branch: cfg.branch || 'main'
    })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `Errore eliminazione GitHub HTTP ${res.status}`);
  }
  return res.json();
}

function buildCleanPublicCatalogArray() {
  const deletedSet = new Set(userState.deletedIds || []);
  const cleanEntry = obj => ({
    id: Number(obj.id),
    title: obj.title,
    year: Number(obj.year),
    format: obj.format,
    earth: obj.earth,
    saga: obj.saga || '',
    defaultStatus: obj.defaultStatus === 'in_uscita' ? 'in_uscita' : 'da_vedere',
    mcu: obj.mcu || 'Sì',
    totalEpisodes: Number(obj.totalEpisodes) || 0,
    seasonNum: obj.seasonNum ?? null,
    searchQuery: obj.searchQuery || obj.title,
    poster: (obj.poster && !obj.poster.startsWith('data:')) ? obj.poster : '',
    plot: obj.plot || ''
  });

  const result = [];
  publicCatalog.forEach(c => {
    if (deletedSet.has(Number(c.id))) return;
    const ov = userState.catalogOverrides[c.id];
    result.push(cleanEntry(ov ? { ...c, ...ov } : c));
  });
  (userState.customItems || []).forEach(c => result.push(cleanEntry(c)));
  return result.sort((a, b) => a.id - b.id);
}

async function uploadSinglePosterToGitHub(id) {
  const cfg = getAdminConfig();
  if (!cfg) { openAdminModal(); return; }
  const it = items.find(x => x.id === id);
  if (!it || !it.poster) return;

  const instantPreview = it.poster;
  showToast(`☁️ Salvataggio locandina di "${it.title}" su GitHub...`);
  try {
    let finalPosterPath = it.poster;

    if (it.poster.startsWith('data:image/')) {
      const base64Raw = it.poster.split(',')[1];
      const filePath = `posters/${id}.jpg`;
      await githubPutFile(cfg, filePath, base64Raw, `Add/update poster for ${it.title} (#${id})`);
      finalPosterPath = filePath;
    }

    if (it.isCustom) {
      const cIdx = userState.customItems.findIndex(c => Number(c.id) === id);
      if (cIdx !== -1) userState.customItems[cIdx].poster = finalPosterPath;
    } else {
      userState.catalogOverrides[id] = { ...(userState.catalogOverrides[id] || {}), poster: finalPosterPath };
    }

    const updatedCatalog = buildCleanPublicCatalogArray();
    const jsonText = JSON.stringify(updatedCatalog, null, 2) + '\n';
    await githubPutFile(cfg, 'data/catalog.json', utf8ToBase64(jsonText), `Update catalog poster for ${it.title}`);

    publicCatalog = updatedCatalog;
    delete userState.catalogOverrides[id];
    if (userState.progress[id]) delete userState.progress[id].customPoster;

    sessionPosterPreview.set(id, instantPreview);

    saveUserState();
    buildMergedItems();
    updateCardPosterDOM(id, instantPreview);
    if (activeDetailId === id) renderDetailModal(id);

    showToast(`✅ Salvata su GitHub (${finalPosterPath})! Visibile a tutti tra ~40 secondi.`);
  } catch (err) {
    console.error(err);
    alert('Errore durante il salvataggio su GitHub:\n' + err.message);
  }
}

async function publishCatalogToGitHub() {
  const cfg = getAdminConfig();
  if (!cfg) { openAdminModal(); return; }

  const pendingMsg = hasPendingCatalogChanges()
    ? 'Vuoi pubblicare su GitHub le modifiche al catalogo (nuovi titoli / trame / locandine)? I tuoi voti, note e film visti NON verranno pubblicati.'
    : 'Vuoi sincronizzare eventuali locandine incollate e data/catalog.json su GitHub?';

  if (!confirm(pendingMsg)) return;

  const pill = document.getElementById('posterSyncPill');
  const txt = document.getElementById('posterSyncText');
  pill.classList.add('active');
  txt.textContent = 'Pubblicazione su GitHub...';

  try {
    const toUpload = items.filter(it => {
      const prog = userState.progress[it.id];
      return prog?.customPoster && prog.customPoster.startsWith('data:image/');
    });

    for (let i = 0; i < toUpload.length; i++) {
      const it = toUpload[i];
      const prog = userState.progress[it.id];
      txt.textContent = `Upload locandine: ${i + 1}/${toUpload.length}`;
      const base64Raw = prog.customPoster.split(',')[1];
      const filePath = `posters/${it.id}.jpg`;
      await githubPutFile(cfg, filePath, base64Raw, `Add poster for ${it.title} (#${it.id})`);
      sessionPosterPreview.set(it.id, prog.customPoster);
      if (it.isCustom) {
        const c = userState.customItems.find(x => Number(x.id) === it.id);
        if (c) c.poster = filePath;
      } else {
        userState.catalogOverrides[it.id] = { ...(userState.catalogOverrides[it.id] || {}), poster: filePath };
      }
      delete prog.customPoster;
    }

    txt.textContent = 'Aggiornamento catalog.json...';
    const updatedCatalog = buildCleanPublicCatalogArray();
    const jsonText = JSON.stringify(updatedCatalog, null, 2) + '\n';
    await githubPutFile(cfg, 'data/catalog.json', utf8ToBase64(jsonText), `Update catalog (${updatedCatalog.length} titles)`);

    publicCatalog = updatedCatalog;
    userState.catalogOverrides = {};
    userState.customItems = [];
    userState.deletedIds = [];
    saveUserState();
    buildMergedItems();
    render();
    pill.classList.remove('active');
    showToast(`🎉 Pubblicato su GitHub (${toUpload.length} locandine + ${updatedCatalog.length} titoli)! Live tra ~40s.`);
  } catch (err) {
    pill.classList.remove('active');
    console.error(err);
    alert('Errore pubblicazione GitHub:\n' + err.message);
  }
}

async function wipeAllGitHubPosters() {
  const cfg = getAdminConfig();
  if (!cfg) { alert('Devi prima attivare la Modalità Admin.'); return; }
  if (!confirm('⚠️ ATTENZIONE ADMIN:\nVuoi eliminare TUTTE le locandine nella cartella posters/ su GitHub e azzerare le locandine in data/catalog.json?\n\n(I tuoi film visti, voti, episodi e note NON verranno toccati.)')) return;

  closeAdminModal();
  const pill = document.getElementById('posterSyncPill');
  const txt = document.getElementById('posterSyncText');
  pill.classList.add('active');
  txt.textContent = 'Lettura cartella posters/ su GitHub...';

  try {
    const listUrl = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/posters?ref=${encodeURIComponent(cfg.branch || 'main')}`;
    const listRes = await fetch(listUrl, {
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        Accept: 'application/vnd.github+json'
      }
    });

    let deletedCount = 0;
    if (listRes.ok) {
      const files = await listRes.json();
      if (Array.isArray(files)) {
        const toDelete = files.filter(f => f.type === 'file' && f.name !== '.gitkeep');
        for (let i = 0; i < toDelete.length; i++) {
          const f = toDelete[i];
          txt.textContent = `Eliminazione posters/: ${i + 1}/${toDelete.length}`;
          await githubDeleteFile(cfg, f.path, f.sha, `Remove poster ${f.name}`);
          deletedCount++;
        }
      }
    }

    txt.textContent = 'Azzeramento data/catalog.json...';
    publicCatalog.forEach(c => { c.poster = ''; });
    Object.values(userState.catalogOverrides || {}).forEach(ov => { if (ov) ov.poster = ''; });
    (userState.customItems || []).forEach(c => { c.poster = ''; });

    const cleanCatalog = buildCleanPublicCatalogArray().map(c => ({ ...c, poster: '' }));
    const jsonText = JSON.stringify(cleanCatalog, null, 2) + '\n';
    await githubPutFile(cfg, 'data/catalog.json', utf8ToBase64(jsonText), 'Clear all posters from catalog');

    publicCatalog = cleanCatalog;
    sessionPosterPreview.clear();
    posterCache = {};
    savePosterCache();
    Object.values(userState.progress || {}).forEach(p => { if (p) delete p.customPoster; });
    saveUserState();
    buildMergedItems();
    render();

    pill.classList.remove('active');
    showToast(`🧹 Svuotato tutto! ${deletedCount} file eliminati da posters/ e catalog.json azzerato.`);
  } catch (err) {
    pill.classList.remove('active');
    console.error(err);
    alert('Errore durante lo svuotamento su GitHub:\n' + err.message);
  }
}

function downloadCleanPublicCatalog() {
  const clean = buildCleanPublicCatalogArray();
  const blob = new Blob([JSON.stringify(clean, null, 2) + '\n'], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'catalog.json';
  a.click();
  URL.revokeObjectURL(url);
  showToast('⬇️ catalog.json pubblico (senza i tuoi voti/visti) scaricato!');
}

// --- Admin Modal ---
function openAdminModal() {
  const cfg = getAdminConfig();
  document.getElementById('ghOwner').value = cfg?.owner || '';
  document.getElementById('ghRepo').value = cfg?.repo || 'marvel-multiverse-tracker';
  document.getElementById('ghBranch').value = cfg?.branch || 'main';
  document.getElementById('ghToken').value = cfg?.token || '';
  document.getElementById('disableAdminBtn').style.display = cfg ? 'inline-flex' : 'none';
  document.getElementById('adminStatusBox').innerHTML = cfg
    ? `
      <div style="margin-bottom:10px;">
        ✅ <strong>Modalità Admin attiva</strong> su <code>${escapeHtml(cfg.owner)}/${escapeHtml(cfg.repo)}</code> (branch <code>${escapeHtml(cfg.branch || 'main')}</code>).
      </div>
      <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center; padding-top:8px; border-top:1px solid var(--border);">
        <button type="button" class="btn btn-danger btn-sm" onclick="wipeAllGitHubPosters()">
          🧹 Svuota TUTTE le locandine su GitHub (posters/ + catalog.json)
        </button>
      </div>
    `
    : `🔒 <strong>Modalità Admin non attiva.</strong> Inserisci i dati del tuo repository GitHub per abilitare il salvataggio diretto di locandine e nuovi titoli.`;
  document.getElementById('adminBackdrop').classList.add('open');
}

function closeAdminModal() {
  document.getElementById('adminBackdrop').classList.remove('open');
}

function saveAdminConfig(e) {
  e.preventDefault();
  const cfg = {
    owner: document.getElementById('ghOwner').value.trim(),
    repo: document.getElementById('ghRepo').value.trim(),
    branch: document.getElementById('ghBranch').value.trim() || 'main',
    token: document.getElementById('ghToken').value.trim()
  };
  localStorage.setItem(ADMIN_CONFIG_KEY, JSON.stringify(cfg));
  updateAdminUI();
  closeAdminModal();
  showToast('🔐 Modalità Admin attivata su questo browser!');
  if (activeDetailId) renderDetailModal(activeDetailId);
}

async function testAdminConnection() {
  const cfg = {
    owner: document.getElementById('ghOwner').value.trim(),
    repo: document.getElementById('ghRepo').value.trim(),
    branch: document.getElementById('ghBranch').value.trim() || 'main',
    token: document.getElementById('ghToken').value.trim()
  };
  if (!cfg.owner || !cfg.repo || !cfg.token) {
    alert('Compila Username, Nome Repository e Token prima di verificare.');
    return;
  }
  showToast('Verifica connessione con GitHub...');
  try {
    const sha = await githubGetFileSha(cfg, 'data/catalog.json');
    if (sha) showToast('✅ Connessione riuscita! data/catalog.json trovato.');
    else showToast('✅ Repository raggiungibile! (data/catalog.json pronto per essere creato)');
  } catch (err) {
    alert('❌ Connessione fallita:\n' + err.message);
  }
}

function disableAdminMode() {
  if (!confirm('Vuoi rimuovere il token Admin da questo browser?')) return;
  localStorage.removeItem(ADMIN_CONFIG_KEY);
  updateAdminUI();
  closeAdminModal();
  showToast('Modalità Admin disattivata');
  if (activeDetailId) renderDetailModal(activeDetailId);
}

// --- Poster Search Engine (Manuale / A richiesta) ---
function fetchJSONP(url, timeoutMs = 6000) {
  return new Promise((resolve, reject) => {
    const cbName = 'jsonp_cb_' + Math.random().toString(36).slice(2);
    const script = document.createElement('script');
    let done = false;
    const cleanup = () => {
      done = true;
      clearTimeout(timer);
      delete window[cbName];
      if (script.parentNode) script.parentNode.removeChild(script);
    };
    const timer = setTimeout(() => { if (!done) { cleanup(); reject(new Error('timeout')); } }, timeoutMs);
    window[cbName] = data => { if (!done) { cleanup(); resolve(data); } };
    script.onerror = () => { if (!done) { cleanup(); reject(new Error('script error')); } };
    script.src = url + (url.includes('?') ? '&' : '?') + 'callback=' + cbName;
    document.head.appendChild(script);
  });
}

async function fetchPosterFromTMDB(it, apiKey) {
  const isTv = it.format === 'Serie TV' || it.totalEpisodes > 0;
  const q = encodeURIComponent(it.searchQuery || it.title);
  try {
    if (isTv) {
      const r = await fetch(`https://api.themoviedb.org/3/search/tv?api_key=${encodeURIComponent(apiKey)}&language=it-IT&query=${q}`);
      const d = await r.json();
      const show = d.results?.[0];
      if (!show) return null;
      if (it.seasonNum) {
        try {
          const sr = await fetch(`https://api.themoviedb.org/3/tv/${show.id}/season/${it.seasonNum}?api_key=${encodeURIComponent(apiKey)}&language=it-IT`);
          const sd = await sr.json();
          if (sd.poster_path) return `https://image.tmdb.org/t/p/w500${sd.poster_path}`;
        } catch (_) {}
      }
      if (show.poster_path) return `https://image.tmdb.org/t/p/w500${show.poster_path}`;
    } else {
      const r = await fetch(`https://api.themoviedb.org/3/search/movie?api_key=${encodeURIComponent(apiKey)}&language=it-IT&query=${q}&year=${it.year}`);
      let d = await r.json();
      let movie = d.results?.[0];
      if (!movie) {
        const r2 = await fetch(`https://api.themoviedb.org/3/search/movie?api_key=${encodeURIComponent(apiKey)}&language=it-IT&query=${q}`);
        d = await r2.json();
        movie = d.results?.find(m => Math.abs((parseInt(m.release_date) || 0) - it.year) <= 2) || d.results?.[0];
      }
      if (movie?.poster_path) return `https://image.tmdb.org/t/p/w500${movie.poster_path}`;
    }
  } catch (_) {}
  return null;
}

async function fetchPosterFromTVMaze(it) {
  const q = (it.searchQuery || it.title).trim();
  const cacheKey = q.toLowerCase();
  try {
    let showData = tvmazeShowCache.get(cacheKey);
    if (showData === undefined) {
      const r = await fetch(`https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(q)}&embed=seasons`);
      if (!r.ok) { tvmazeShowCache.set(cacheKey, null); return null; }
      showData = await r.json();
      tvmazeShowCache.set(cacheKey, showData);
    }
    if (!showData) return null;
    if (it.seasonNum && showData._embedded?.seasons) {
      const s = showData._embedded.seasons.find(x => x.number === it.seasonNum);
      if (s?.image?.original || s?.image?.medium) return s.image.original || s.image.medium;
    }
    return showData.image?.original || showData.image?.medium || null;
  } catch (_) {
    return null;
  }
}

async function fetchPosterFromITunes(it) {
  const q = encodeURIComponent(it.searchQuery || it.title);
  try {
    const data = await fetchJSONP(`https://itunes.apple.com/search?term=${q}&media=movie&entity=movie&limit=8&country=us`);
    const results = data?.results || [];
    if (!results.length) return null;
    const match =
      results.find(r => Math.abs(parseInt((r.releaseDate || '').slice(0, 4), 10) - it.year) <= 1) ||
      results.find(r => Math.abs(parseInt((r.releaseDate || '').slice(0, 4), 10) - it.year) <= 2) ||
      results[0];
    if (match?.artworkUrl100) return match.artworkUrl100.replace(/\/\d+x\d+bb\./, '/600x900bb.');
  } catch (_) {}
  return null;
}

async function resolvePosterForItem(it, tmdbKey) {
  if (tmdbKey) {
    const url = await fetchPosterFromTMDB(it, tmdbKey);
    if (url) return url;
  }
  const isSeriesLike = it.format === 'Serie TV' || it.format === 'Special/Corti' || it.totalEpisodes > 0;
  if (isSeriesLike) return (await fetchPosterFromTVMaze(it)) || (await fetchPosterFromITunes(it));
  return (await fetchPosterFromITunes(it)) || (await fetchPosterFromTVMaze(it));
}

async function fetchSinglePoster(id, silent = false) {
  const it = items.find(x => x.id === id);
  if (!it) return;
  const tmdbKey = localStorage.getItem(TMDB_KEY_STORAGE) || '';
  if (!silent) showToast(`Ricerca locandina per "${it.title}"...`);
  const url = await resolvePosterForItem(it, tmdbKey);
  if (url) {
    sessionPosterPreview.delete(id);
    posterCache[id] = url;
    savePosterCache();
    if (userState.progress[id]?.customPoster !== undefined) {
      userState.progress[id].customPoster = url;
      saveUserState();
    }
    it.poster = url;
    updateCardPosterDOM(id, url);
    if (activeDetailId === id) renderDetailModal(id);
    if (!silent) showToast(`Locandina trovata per "${it.title}"!`);
  } else if (!silent) {
    showToast('Nessuna locandina trovata online — puoi incollarla con Ctrl+V!');
  }
}

async function startPosterSync(overwriteAll = false) {
  if (isSyncingPosters) {
    showToast('Scaricamento locandine già in corso...');
    return;
  }
  const tmdbKey = localStorage.getItem(TMDB_KEY_STORAGE) || '';
  const queue = items.filter(it => overwriteAll || !it.poster);
  if (!queue.length) {
    showToast('Tutte le locandine sono già presenti!');
    return;
  }

  closePosterSettings();
  isSyncingPosters = true;
  const pill = document.getElementById('posterSyncPill');
  const txt = document.getElementById('posterSyncText');
  pill.classList.add('active');

  let done = 0;
  let found = 0;

  for (const it of queue) {
    done++;
    const pct = Math.round((done / queue.length) * 100);
    txt.innerHTML = `Locandine: ${done}/${queue.length} (${pct}%) <span style="display:inline-block;width:54px;height:6px;background:rgba(255,255,255,0.14);border-radius:99px;overflow:hidden;vertical-align:middle;margin-left:4px;"><span style="display:block;height:100%;width:${pct}%;background:#38bdf8;"></span></span>`;
    const url = await resolvePosterForItem(it, tmdbKey);
    if (url) {
      sessionPosterPreview.delete(it.id);
      posterCache[it.id] = url;
      if (overwriteAll && userState.progress[it.id]?.customPoster !== undefined) {
        delete userState.progress[it.id].customPoster;
      }
      it.poster = url;
      found++;
      updateCardPosterDOM(it.id, url);
      if (activeDetailId === it.id) renderDetailModal(it.id);
      if (found % 8 === 0) savePosterCache();
    }
    await new Promise(r => setTimeout(r, tmdbKey ? 120 : 180));
  }

  isSyncingPosters = false;
  pill.classList.remove('active');
  savePosterCache();
  if (overwriteAll) saveUserState();
  showToast(`Locandine aggiornate: ${found} trovate su ${queue.length}!`);
}

// --- Poster Settings & Info Modals ---
function openPosterSettings() {
  const loaded = items.filter(it => it.poster).length;
  const official = items.filter(it => it.catalogPoster).length;
  document.getElementById('posterStatsText').textContent =
    `${loaded} locandine visibili su ${items.length} titoli (${official} ufficiali salvate su GitHub).`;
  document.getElementById('tmdbKeyInput').value = localStorage.getItem(TMDB_KEY_STORAGE) || '';
  document.getElementById('posterSettingsBackdrop').classList.add('open');
}

function closePosterSettings() {
  document.getElementById('posterSettingsBackdrop').classList.remove('open');
}

function saveTmdbAndSync(overwriteAll) {
  const key = document.getElementById('tmdbKeyInput').value.trim();
  if (!key) { alert('Inserisci prima una TMDB API Key v3 valida.'); return; }
  localStorage.setItem(TMDB_KEY_STORAGE, key);
  startPosterSync(overwriteAll);
}

function clearPosterCache() {
  if (!confirm('Vuoi svuotare le locandine nella cache del tuo browser? (Le locandine ufficiali su GitHub e i tuoi voti restano intatti)')) return;
  sessionPosterPreview.clear();
  posterCache = {};
  savePosterCache();
  Object.values(userState.progress).forEach(p => { if (p) delete p.customPoster; });
  saveUserState('Cache locandine svuotata');
  buildMergedItems();
  closePosterSettings();
  render();
}

function openInfoModal() {
  document.getElementById('infoBackdrop').classList.add('open');
}

function closeInfoModal() {
  document.getElementById('infoBackdrop').classList.remove('open');
}

function resetUserProgress() {
  if (!confirm('Vuoi azzerare TUTTI i tuoi film visti, episodi, voti e note personali su questo dispositivo?')) return;
  userState = { progress: {}, customItems: [], catalogOverrides: {}, deletedIds: [] };
  saveUserState('Progressi personali azzerati');
  buildMergedItems();
  closeInfoModal();
  render();
}

// --- Backup JSON & CSV ---
function exportJSON() {
  const payload = {
    version: 3,
    exportedAt: new Date().toISOString(),
    progress: userState.progress,
    customItems: userState.customItems
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `marvel-tracker-progressi-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('💾 Backup dei tuoi progressi scaricato!');
}

function importJSON(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const parsed = JSON.parse(e.target.result);
      let importedCount = 0;

      if (Array.isArray(parsed)) {
        const pubIds = new Set(publicCatalog.map(x => Number(x.id)));
        parsed.forEach(old => {
          const id = Number(old.id);
          if (!id) return;
          const prog = ensureUserProgress(id);
          if (STATUSES[old.status]) prog.status = old.status;
          if (old.rating !== undefined) prog.rating = Number(old.rating) || 0;
          if (old.notes !== undefined) prog.notes = old.notes || '';
          if (Array.isArray(old.watchedEpisodes)) prog.watchedEpisodes = old.watchedEpisodes;
          if (old.poster) prog.customPoster = old.poster;
          if (!pubIds.has(id) && !userState.customItems.some(c => Number(c.id) === id)) {
            userState.customItems.push({
              id,
              title: old.title || 'Titolo',
              year: Number(old.year) || 2026,
              format: old.format || 'Film',
              earth: old.earth || 'Terra-616',
              saga: old.saga || '',
              defaultStatus: 'da_vedere',
              mcu: old.mcu || 'Sì',
              totalEpisodes: Number(old.totalEpisodes) || 0,
              seasonNum: old.seasonNum ?? null,
              searchQuery: old.searchQuery || old.title || '',
              poster: '',
              plot: old.plot || ''
            });
          }
          importedCount++;
        });
      } else if (parsed && typeof parsed === 'object' && parsed.progress) {
        userState.progress = { ...userState.progress, ...parsed.progress };
        if (Array.isArray(parsed.customItems)) {
          const existingIds = new Set([...publicCatalog.map(x => Number(x.id)), ...userState.customItems.map(x => Number(x.id))]);
          parsed.customItems.forEach(c => {
            if (!existingIds.has(Number(c.id))) userState.customItems.push(c);
          });
        }
        importedCount = Object.keys(parsed.progress).length;
      } else {
        throw new Error('Formato JSON non riconosciuto');
      }

      saveUserState(`📂 Importati progressi per ${importedCount} titoli!`);
      buildMergedItems();
      render();
    } catch (err) {
      alert('Errore importazione JSON: ' + err.message);
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

function exportCSV() {
  const headers = ['Titolo', 'Anno', 'Formato', 'Terra', 'Universo', 'Fase/Saga', 'Stato', 'Episodi Visti', 'Episodi Totali', 'Categoria', 'Voto', 'Note', 'Trama'];
  const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = [...items]
    .sort((a, b) => a.year - b.year || a.title.localeCompare(b.title))
    .map(it => [
      it.title,
      it.year,
      it.format,
      it.earth,
      getEarthInfo(it.earth).name,
      it.saga,
      STATUSES[it.status]?.label || it.status,
      it.totalEpisodes ? (it.watchedEpisodes || []).length : '',
      it.totalEpisodes || '',
      it.mcu,
      it.rating || '',
      it.notes,
      it.plot
    ].map(esc).join(';'));

  const csv = '\uFEFF' + headers.map(esc).join(';') + '\n' + rows.join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `marvel-multiverse-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('📊 File CSV esportato!');
}

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (document.getElementById('editBackdrop').classList.contains('open')) closeEditModal();
    else if (document.getElementById('posterSettingsBackdrop').classList.contains('open')) closePosterSettings();
    else if (document.getElementById('adminBackdrop').classList.contains('open')) closeAdminModal();
    else if (document.getElementById('infoBackdrop').classList.contains('open')) closeInfoModal();
    else if (document.getElementById('detailBackdrop').classList.contains('open')) closeDetail();
  }
});

// Init
populateEarthSelects();
loadLocalUserState();
fetchPublicCatalog();
