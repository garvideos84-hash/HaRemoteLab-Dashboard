# HaremoteLab

[![Apri in Home Assistant e aggiungi HaremoteLab a HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=garvideos84-hash&repository=HaRemoteLab-Dashboard&category=integration)

HaremoteLab è un progetto in italiano per estendere Home Assistant con una dashboard smart home responsive e funzioni di controllo sicuro.

> **Stato del progetto: anteprima iniziale.** La prima schermata dedicata è in sola lettura e mostra le entità già presenti in Home Assistant. Il progetto non è ancora una versione stabile.

## Installazione

1. Assicurati di avere HACS installato.
2. Premi il pulsante qui sopra e conferma l'aggiunta del repository.
3. In HACS apri Integrazioni, cerca HaremoteLab e installalo.
4. Riavvia Home Assistant.
5. Vai in **Impostazioni → Dispositivi e servizi → Aggiungi integrazione**, cerca HaremoteLab e completa la configurazione.
6. Dopo il riavvio, apri **HaremoteLab** dalla barra laterale.

Repository: `https://github.com/garvideos84-hash/HaRemoteLab-Dashboard`

## Funzionalità presenti

- Configurazione dell'integrazione.
- Pannello dedicato nella barra laterale di Home Assistant.
- Conteggio delle entità e delle categorie.
- Elenco delle entità e ricerca per nome, ID o dominio.
- API WebSocket in sola lettura per snapshot delle entità.

**Questa versione non controlla ancora luci, prese o altri dispositivi.** Assistente AI, automazioni avanzate e visualizzazione 3D sono ancora da sviluppare.

## Principi

- Home Assistant resta la fonte autorevole per dispositivi, entità, stati, servizi, automazioni e autorizzazioni.
- Le future azioni di controllo saranno esplicite e validate.
- Non inserire token, password o configurazioni personali nel repository.
- L'uso di servizi AI cloud sarà facoltativo e documentato.

## Documentazione

- [Architettura](docs/ARCHITECTURE.md)
- [Roadmap](docs/ROADMAP.md)
- [API WebSocket](docs/WEBSOCKET_API.md)
- [Test](docs/TESTING.md)
