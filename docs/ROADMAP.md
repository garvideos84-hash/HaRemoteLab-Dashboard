# Roadmap

## Phase 1 — Integration foundation

- [x] Repository structure
- [x] HACS metadata and one-click repository link
- [x] Initial integration manifest and config flow
- [ ] Validate against supported Home Assistant releases
- [x] Automated smoke tests and CI workflow

## Phase 2 — Real Home Assistant data

- [x] Read-only WebSocket command for entity snapshots
- [x] Optional filter by entity domain
- [x] Return basic metadata and area assignment
- [ ] Verify runtime compatibility in a real Home Assistant instance
- [ ] Add automated tests for WebSocket behavior
- [ ] Add live-update client and automated tests
- [x] Basic service controls delegated to Home Assistant

## Phase 3 — Dashboard MVP

- [x] Opzione per mostrare o nascondere le entità non disponibili/sconosciute
- [x] Pulsante “Tutte le stanze” per tornare alla panoramica dalla vista di una stanza
- [x] First responsive sidebar panel
- [x] Show entity counts and domain count
- [x] Search entities by name, ID, or domain
- [x] Rooms, areas, and entity cards
- [x] Quick room shortcuts with entity counts
- [x] Room overview cards with live counts for lights, climate, open covers, and unavailable entities
- [x] Room-specific filtered heading and entity count
- [x] Room entity categories when viewing a specific area
- [x] Quick category filters inside each room
- [x] Controls for lights, switches, input booleans, and fans with percentage speed
- [ ] Dedicated live state updates and accessible controls

## Phase 4 — Advanced capabilities

- [ ] Italian natural-language assistant
- [ ] Proactive suggestions and notifications
- [ ] Energy and security views
- [ ] Optional 3D floor plans
- [x] Controllo umidificatori: accensione/spegnimento, modalità e umidità obiettivo.
- [x] Controlli base lettori multimediali: play/pausa, volume e silenziamento quando supportati.
- [x] Controlli base aspirapolvere robot: avvio, pausa, stop, ritorno alla base e batteria quando disponibile.
- [x] Attivazione manuale scene e script e abilitazione/disabilitazione automazioni dalla dashboard.
- [x] Attivazione manuale entità button e input_button tramite pulsante dedicato.
- [x] Regolazione entità number/input_number e scelta opzioni select/input_select.
- [x] Indicatore batterie scariche (soglia 20%) basato su sensori batteria di Home Assistant, con filtro rapido cliccabile.
- [x] Prima panoramica energia e potenza dai sensori Home Assistant, senza aggregazioni ambigue.

## Phase 5 — Everyday usability

- [x] Modalità famiglia/ospiti semplificata; i permessi restano gestiti da Home Assistant.
- [x] Avvisi per entità non disponibili/sconosciute, senza attribuire cause non verificate.
- [x] Promemoria aggiornamenti tramite entità `update.*` quando esposte da Home Assistant.
- [x] Pannello attività recente con gli ultimi cambiamenti di stato delle 24 ore.
- [x] Personalizzazione della plancia con visibilità e ordinamento delle sezioni, salvati localmente nel browser.
- [x] Icone automatiche per dominio e selezione manuale per singola entità (preferenze locali al browser).
- [ ] Sincronizzazione delle icone personalizzate tra dispositivi tramite storage lato integrazione.
- [x] Definito il modello account HaRemoteLab come unità di licenza, prova 48 ore senza carta, scadenza server-side, acquisto/riattivazione senza perdita dati e uso multi-dispositivo.
- [ ] Realizzare servizio account/API: registrazione email+password, verifica email, hashing password, sessioni e recupero account.
- [x] Redigere il contratto API preliminare per account, prova, sessioni ed entitlement (specifica, non servizio operativo).
- [x] Preparare lo scheletro API FastAPI e PostgreSQL isolato in Docker Compose (soli endpoint di salute).
- [ ] Integrare nella custom integration autenticazione HTTPS, refresh/revoca sessione e lettura entitlement dal server.
- [ ] Applicare i gate Premium senza bloccare controlli Home Assistant essenziali e senza cancellare preferenze alla scadenza.
- [ ] Integrare acquisto e ripristino licenza lato server; predisporre in futuro licenza una tantum associata all’account.
- [ ] Definire privacy policy, retention, sicurezza, limiti sessioni multi-dispositivo e procedure di supporto prima del lancio commerciale.
- [ ] Promemoria di riconfigurazione integrazioni basati su indicazioni attendibili di Home Assistant.
