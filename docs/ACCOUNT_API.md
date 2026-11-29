# HaRemoteLab Account API

Stato: prima implementazione backend account e trial disponibile in staging; non ancora pronta per apertura al pubblico. Il collegamento UI di verifica email sul sito e i test end-to-end devono essere completati prima di abilitare la registrazione agli utenti.

## Regole prodotto
- L'account HaRemoteLab è l'identità di licenza, non la singola installazione HA.
- Trial Premium di 48 ore, una sola volta per account, senza carta.
- Email verificata prima del login e dell'attivazione trial.
- Più dispositivi possono usare lo stesso account; ogni sessione ha refresh token distinto.
- Scadenza trial disabilita Premium, non cancella preferenze e non blocca controlli Home Assistant essenziali.
- Nessun dato di entità, stato, cronologia o token Home Assistant viene inviato all'API.

## Endpoint implementati
- `POST /v1/accounts`: email + password (minimo 12 caratteri), invio link verifica.
- `POST /v1/accounts/verify-email`: token monouso, scadenza 24 ore.
- `POST /v1/sessions`: login, access token 15 minuti e refresh token rotante 30 giorni.
- `POST /v1/sessions/refresh`: rotazione refresh token; riuso di token revocato invalida la famiglia sessione.
- `DELETE /v1/sessions/current`: revoca sessione corrente.
- `POST /v1/trials`: trial di 48 ore, idempotente e unico per account.
- `GET /v1/me/entitlement`: stato licenza lato server.
- `GET /health/live`, `GET /health/ready`: health check.

Le password sono hash Argon2id; i refresh e i token di verifica sono conservati solo come hash SHA-256. Gli access token sono JWT firmati. Rate limit di base per IP è applicato agli endpoint pubblici; prima della produzione serve anche protezione per proxy/IP fidati, monitoraggio abuso e test indipendenti.

## Configurazione
Aggiungere in `account-api/.env` una chiave nuova e casuale:
`ACCOUNT_TOKEN_SECRET=$(openssl rand -hex 32)`
Non inviare o committare il valore. Conservare tutte le variabili già presenti. `PUBLIC_WEB_BASE_URL` deve essere `https://haremotelab.it`.

## Passi ancora necessari prima della produzione
1. Implementare sul sito la pagina `/verify-email`, che legge il parametro `token` e invia `POST https://api.haremotelab.it/v1/accounts/verify-email` con JSON `{"verification_token":"..."}`.
2. Eseguire test automatici e di sicurezza (concorrenza trial, refresh-token reuse, abuso/rate limit, email failure, password policy).
3. Definire recupero password, cancellazione account, privacy/retention e periodo di tolleranza offline.
4. Aggiungere UI di registrazione/login nell'integrazione solo dopo test end-to-end.
5. Il pagamento resta fuori scope finché non vengono scelti provider e regole fiscali/rimborsi.

Non abilitare pubblicamente la registrazione finché la pagina di verifica e la suite di test non sono pronte.
