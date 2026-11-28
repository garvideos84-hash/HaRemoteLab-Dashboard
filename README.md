# HaremoteLab

[![Apri in Home Assistant e aggiungi HaremoteLab a HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=garvideos84-hash&repository=HaRemoteLab-Dashboard&category=integration)

HaremoteLab è un progetto **in italiano** per estendere Home Assistant con una dashboard smart home responsive e funzioni di controllo sicuro.

> **Stato del progetto: sviluppo iniziale.** L'integrazione contiene lo scheletro HACS, il flusso di configurazione e un'API WebSocket in sola lettura per l'elenco delle entità. Non è ancora una versione stabile né un prodotto pronto per l'uso quotidiano.

## Installazione rapida

Il pulsante qui sopra apre la tua istanza Home Assistant e precompila il dialogo per aggiungere questo repository a HACS.

1. Assicurati di avere **HACS installato e funzionante**.
2. Premi **Apri in Home Assistant** qui sopra e conferma l'aggiunta del repository.
3. In HACS apri **Integrazioni**, cerca **HaremoteLab** e installalo.
4. Riavvia Home Assistant.
5. Vai in **Impostazioni → Dispositivi e servizi → Aggiungi integrazione**, cerca **HaremoteLab** e completa la configurazione.

Se il pulsante non apre Home Assistant, puoi aggiungere il repository manualmente in HACS:

- **Repository:** `https://github.com/garvideos84-hash/HaRemoteLab-Dashboard`
- **Categoria:** Integrazione

**Nota:** il pulsante aggiunge il repository a HACS; non installa né configura l'integrazione senza la conferma dell'utente. HACS deve essere già presente. Per ora non è disponibile un add-on Home Assistant separato.

## Funzionalità presenti

- Flusso di configurazione dell'integrazione.
- Comando WebSocket `haremotelab/entities` per ottenere uno snapshot in sola lettura delle entità e dei relativi stati.
- Filtro opzionale per dominio.
- Test di base e workflow di validazione automatica nel repository.

Il controllo dei dispositivi, la dashboard dedicata, l'assistente AI e la visualizzazione 3D sono attività future: non sono ancora implementate.

## Principi di progetto

- Home Assistant rimane la fonte autorevole per dispositivi, entità, stati, servizi, automazioni e autorizzazioni.
- Le azioni di controllo dovranno essere esplicite, validate e rispettare i permessi di Home Assistant.
- Non inserire mai token, password o configurazioni personali nel repository.
- L'uso di servizi AI cloud sarà facoltativo e accompagnato da informazioni chiare sui dati condivisi.
- Prima un MVP funzionante, poi funzioni avanzate come AI proattiva e visualizzazione 3D.

## Documentazione

- [Architettura](docs/ARCHITECTURE.md)
- [Roadmap](docs/ROADMAP.md)
- [API WebSocket](docs/WEBSOCKET_API.md)
- [Test](docs/TESTING.md)

## Sviluppo

I contributi e le segnalazioni sono benvenuti. Prima di aprire una segnalazione, indica la versione di Home Assistant, la versione di HaremoteLab e gli eventuali messaggi di errore, senza includere token o dati sensibili.
