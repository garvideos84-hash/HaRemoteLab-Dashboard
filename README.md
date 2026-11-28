# HaRemoteLab

[![Versione 0.6.0](https://img.shields.io/badge/versione-0.10.7-176b68)](https://github.com/garvideos84-hash/HaRemoteLab-Dashboard/releases)

[![Apri in Home Assistant e aggiungi HaRemoteLab a HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=garvideos84-hash&repository=HaRemoteLab-Dashboard&category=integration)

HaRemoteLab è un progetto in italiano per estendere Home Assistant con una dashboard smart home responsive, con panoramica grafica, gestione per stanze e funzioni di controllo.

> **Stato del progetto: anteprima in sviluppo.** La dashboard legge le entità da Home Assistant e include filtri, preferiti, statistiche e comandi per dispositivi supportati. Le funzioni dipendono dalle capacità delle singole entità.

## Installazione

1. Assicurati di avere HACS installato.
2. Premi il pulsante qui sopra e conferma l'aggiunta del repository.
3. In HACS apri Integrazioni, cerca HaRemoteLab e installalo.
4. Riavvia Home Assistant.
5. Vai in **Impostazioni → Dispositivi e servizi → Aggiungi integrazione**, cerca HaRemoteLab e completa la configurazione.
6. Dopo il riavvio, apri **HaRemoteLab** dalla barra laterale.

Repository: `https://github.com/garvideos84-hash/HaRemoteLab-Dashboard`

## Funzionalità presenti

- Configurazione dell'integrazione.
- Pannello dedicato nella barra laterale di Home Assistant, con interfaccia grafica rinnovata, riepilogo visuale per stanza, indicatori di stato e scelta del colore.
- Sei temi colore selezionabili dall'utente, salvati nel browser in uso.
- Accesso rapido alle stanze e schede riepilogative per stanza con luci accese, clima, coperture aperte ed entità non disponibili.
- Conteggio delle entità e delle categorie.
- Elenco delle entità raggruppato per area/stanza, con ricerca e filtri.
- Preferiti e riepilogo di luci accese, interruttori attivi e entità non disponibili.
- Comandi per luci, interruttori e helper; regolazione della luminosità delle luci e della velocità dei ventilatori compatibili.
- Controlli per temperatura e modalità clima, apertura/arresto/chiusura e posizione delle coperture, se supportati.
- Avvisi per entità non disponibili/sconosciute e aggiornamenti esposti da Home Assistant.
- Attività recente: ultimi 8 cambiamenti di stato nelle 24 ore, con orario, data e stato leggibile.
- Personalizzazione della plancia: mostra/nascondi e riordina avvisi, panoramica, attività, preferiti, categorie ed energia; preferenze salvate nel browser.
- Icone automatiche per tipologia di entità e selezione manuale dell'icona, salvata nel browser.
- Modalità famiglia/ospiti semplificata con controlli più grandi; i permessi restano gestiti da Home Assistant.
- API WebSocket per snapshot delle entità.

Assistente AI, automazioni proattive, visualizzazione 3D e sistema account/licenze Premium sono ancora da sviluppare. Il modello commerciale previsto usa un account HaRemoteLab, prova Premium di 48 ore senza carta e licenza utilizzabile su più dispositivi; non è ancora attivo alcun sistema di registrazione o pagamento. È stato aggiunto uno scheletro tecnico separato FastAPI + PostgreSQL per preparare l'API account: al momento espone soltanto controlli di salute, non gestisce account o licenze.

## Principi

- Home Assistant resta la fonte autorevole per dispositivi, entità, stati, servizi, automazioni e autorizzazioni.
- Le future azioni di controllo saranno esplicite e validate.
- Non inserire token, password o configurazioni personali nel repository.
- L'uso di servizi AI cloud sarà facoltativo e documentato.

## Backend account (fondazione tecnica)

Il servizio iniziale è in `account-api/`. È progettato per essere avviato come progetto Docker Compose indipendente, con API pubblicata soltanto su `127.0.0.1:8089`, PostgreSQL non esposto sull'host e volume persistente dedicato. Non modifica i container o i database esistenti.

La procedura è documentata in [Deploy API account](docs/ACCOUNT_API_DEPLOYMENT.md). Non avviare registrazioni o prove Premium: gli endpoint di account non sono ancora implementati.

## Documentazione

- [Architettura](docs/ARCHITECTURE.md)
- [Roadmap](docs/ROADMAP.md)
- [API WebSocket](docs/WEBSOCKET_API.md)
- [API account e licenze](docs/ACCOUNT_API.md)
- [Deploy API account](docs/ACCOUNT_API_DEPLOYMENT.md)
- [Test](docs/TESTING.md)
