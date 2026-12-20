# 🌌 Marvel Multiverse Tracker

Web app gratuita per tracciare tutti i **film, serie TV, episodi e special Marvel** organizzati per **Terre del Multiverso** (MCU Terra-616, Multiverso/TVA, Terra-828, X-Men & Deadpool Terra-10005, Spider-Man Multiverso, Marvel TV Legacy e film storici).

## ✨ Funzionalità principali
- **Catalogo completo (151+ titoli):** MCU (Fasi 1–6), Defenders Saga, Marvel TV Legacy (*Agents of S.H.I.E.L.D.*, *Agent Carter*, *Runaways*...), X-Men, Deadpool, Spider-Verse, SSU e Marvel One-Shots.
- **3 modalità di visualizzazione:** Griglia Locandine per Terre, Watchlist Kanban e Tabella Cronologica.
- **Tracker Episodi per Serie TV:** segna gli episodi uno per uno o con il pulsante rapido `+1 Ep`, con passaggio automatico `Da vedere → In corso → Visto`.
- **Trame senza spoiler, voti e note personali:** salvati in privato nel browser di ciascun utente (`localStorage`), con **Backup / Ripristino JSON** ed **Esportazione CSV (Excel)**.
- **Locandine intelligenti:** supporto a locandine fisse in `posters/`, caricamento automatico online, TMDB HD opzionale e Copia & Incolla (`Ctrl+V`) o Drag & Drop.
- **Aggiornamenti automatici senza perdita di dati:** i nuovi film aggiunti in `data/catalog.json` si fondono automaticamente coi progressi già salvati dagli utenti.

## 📁 Struttura del progetto
- `index.html` — Struttura dell'applicazione
- `css/style.css` — Tema Dark Cinema
- `js/app.js` — Logica dell'app, Smart Merge e Modalità Admin GitHub
- `data/catalog.json` — Catalogo pubblico condiviso
- `posters/` — Locandine personalizzate pubblicate sul repository