class HaremoteLabPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._filter = "";
    this._actionMessage = "";
    this._busy = new Set();
    this._areaFilter = "all";
    this._collapsedAreas = new Set();
    this._domainFilter = "all";
    this._favoritesOnly = false;
    try { this._favorites = new Set(JSON.parse(localStorage.getItem("haremotelab-favorites") || "[]")); }
    catch (_) { this._favorites = new Set(); }
  }

  set hass(hass) {
    this._hass = hass;
    this.render();
  }

  set narrow(value) {
    this._narrow = value;
    this.render();
  }

  async _control(entityId, domain, service) {
    if (!this._hass || this._busy.has(entityId)) return;
    this._busy.add(entityId);
    this._actionMessage = "Invio comando in corso…";
    this.render();
    try {
      await this._hass.callService(domain, service, {}, { entity_id: entityId });
      this._actionMessage = "Comando inviato a Home Assistant.";
    } catch (error) {
      this._actionMessage = "Comando non riuscito: " + (error?.message || "errore Home Assistant");
    } finally {
      this._busy.delete(entityId);
      this.render();
    }
  }

  async _setClimateMode(entityId, hvacMode) {
    if (!this._hass || this._busy.has(entityId)) return;
    this._busy.add(entityId);
    this._actionMessage = "Aggiornamento modalità clima…";
    this.render();
    try {
      await this._hass.callService("climate", "set_hvac_mode", { entity_id: entityId, hvac_mode: hvacMode });
      this._actionMessage = "Modalità clima aggiornata.";
    } catch (error) {
      this._actionMessage = "Modifica non riuscita: " + (error?.message || "errore Home Assistant");
    } finally {
      this._busy.delete(entityId);
      this.render();
    }
  }

  async _setCoverPosition(entityId, position) {
    if (!this._hass || this._busy.has(entityId)) return;
    this._busy.add(entityId);
    this._actionMessage = "Regolazione copertura…";
    this.render();
    try {
      await this._hass.callService("cover", "set_cover_position", { entity_id: entityId, position });
      this._actionMessage = "Posizione copertura aggiornata.";
    } catch (error) {
      this._actionMessage = "Modifica non riuscita: " + (error?.message || "errore Home Assistant");
    } finally {
      this._busy.delete(entityId);
      this.render();
    }
  }

  async _setTemperature(entityId, temperature) {
    if (!this._hass || this._busy.has(entityId)) return;
    this._busy.add(entityId);
    this._actionMessage = "Aggiornamento temperatura in corso…";
    this.render();
    try {
      await this._hass.callService("climate", "set_temperature", { entity_id: entityId, temperature });
      this._actionMessage = "Temperatura impostata.";
    } catch (error) {
      this._actionMessage = "Modifica non riuscita: " + (error?.message || "errore Home Assistant");
    } finally {
      this._busy.delete(entityId);
      this.render();
    }
  }

  render() {
    if (!this._hass) return;
    const hass = this._hass;
    const states = Object.values(hass.states || {});
    const areas = Object.values(hass.areas || {}).sort((a, b) => a.name.localeCompare(b.name));
    const entities = hass.entities || {};
    const devices = hass.devices || {};
    const query = this._filter.trim().toLowerCase();
    const controllable = new Set(["light", "switch", "input_boolean"]);
    const domainLabels = {
      alarm_control_panel: "Allarmi", automation: "Automazioni", binary_sensor: "Sensori binari",
      button: "Pulsanti", calendar: "Calendari", camera: "Telecamere", climate: "Clima",
      cover: "Tapparelle e coperture", device_tracker: "Tracciamento dispositivi",
      fan: "Ventilatori", humidifier: "Umidificatori", input_boolean: "Interruttori virtuali",
      input_button: "Pulsanti virtuali", input_number: "Valori numerici", input_select: "Selettori",
      light: "Luci", lock: "Serrature", media_player: "Lettori multimediali",
      number: "Numeri", person: "Persone", remote: "Telecomandi", scene: "Scene",
      script: "Script", select: "Selettori", sensor: "Sensori", siren: "Sirene",
      switch: "Interruttori", timer: "Timer", vacuum: "Aspirapolvere", water_heater: "Scaldacqua"
    };
    const stateLabels = {
      on: "Acceso", off: "Spento", unavailable: "Non disponibile",
      unknown: "Sconosciuto", open: "Aperto", closed: "Chiuso",
      opening: "In apertura", closing: "In chiusura", locked: "Bloccato",
      unlocked: "Sbloccato", home: "A casa", not_home: "Fuori casa"
    };
    const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);

    const enriched = states.map((item) => {
      const registry = entities[item.entity_id];
      const device = registry?.device_id ? devices[registry.device_id] : null;
      const areaId = registry?.area_id || device?.area_id || null;
      const area = areas.find((entry) => entry.area_id === areaId);
      return { item, areaId, areaName: area?.name || "Non assegnate" };
    });

    const filtered = enriched.filter(({ item, areaName }) => {
      const name = item.attributes?.friendly_name || item.entity_id;
      const matchesFavorite = !this._favoritesOnly || this._favorites.has(item.entity_id);
      const matchesText = !query || item.entity_id.toLowerCase().includes(query) ||
        String(name).toLowerCase().includes(query) ||
        item.entity_id.split(".")[0].includes(query) ||
        areaName.toLowerCase().includes(query);
      const matchesArea = this._areaFilter === "all" ||
        (this._areaFilter === "unassigned" ? !itemAreaId(item, entities, devices) :
          itemAreaId(item, entities, devices) === this._areaFilter);
      const domain = item.entity_id.split(".")[0];
      const matchesDomain = this._domainFilter === "all" ||
        (this._domainFilter === "controllable" ? controllable.has(domain) && ["on", "off"].includes(item.state) : domain === this._domainFilter);
      return matchesText && matchesArea && matchesDomain && matchesFavorite;
    }).sort((a, b) => a.areaName.localeCompare(b.areaName) || a.item.entity_id.localeCompare(b.item.entity_id));

    const domains = new Set(states.map((item) => item.entity_id.split(".")[0]));
    const activeLights = states.filter((item) => item.entity_id.startsWith("light.") && item.state === "on").length;
    const activeSwitches = states.filter((item) => ["switch.", "input_boolean."].some((prefix) => item.entity_id.startsWith(prefix)) && item.state === "on").length;
    const unavailableCount = states.filter((item) => item.state === "unavailable" || item.state === "unknown").length;
    const favoriteCount = states.filter((item) => this._favorites.has(item.entity_id)).length;
    const shown = filtered.slice(0, 150);
    const groups = new Map();
    for (const entry of shown) {
      if (!groups.has(entry.areaName)) groups.set(entry.areaName, []);
      groups.get(entry.areaName).push(entry.item);
    }
    const areaOptions = areas.map((area) => `<option value="${esc(area.area_id)}" ${this._areaFilter === area.area_id ? "selected" : ""}>${esc(area.name)}</option>`).join("");
    const renderEntity = (item) => {
      const name = item.attributes?.friendly_name || item.entity_id;
      const unit = item.attributes?.unit_of_measurement || "";
      const domain = item.entity_id.split(".")[0];
      const canControl = controllable.has(domain) && ["on", "off"].includes(item.state);
      const service = item.state === "on" ? "turn_off" : "turn_on";
      const busy = this._busy.has(item.entity_id);
      const favorite = this._favorites.has(item.entity_id);
      const stateLabel = stateLabels[item.state] || item.state.replaceAll("_", " ");
      const isClimate = domain === "climate" && !["unavailable", "unknown"].includes(item.state);
      const target = Number(item.attributes?.temperature);
      const step = Number(item.attributes?.target_temp_step) || 0.5;
      const min = Number(item.attributes?.min_temp);
      const max = Number(item.attributes?.max_temp);
      const down = Number.isFinite(target) ? Math.max(Number.isFinite(min) ? min : target - step, target - step) : null;
      const up = Number.isFinite(target) ? Math.min(Number.isFinite(max) ? max : target + step, target + step) : null;
      const isCover = domain === "cover" && !["unavailable", "unknown"].includes(item.state);
      const position = Number(item.attributes?.current_position);
      const hvacModes = Array.isArray(item.attributes?.hvac_modes) ? item.attributes.hvac_modes : [];
      const currentMode = item.attributes?.hvac_mode || item.state;
      const climateControls = isClimate ? `<div class="device-controls"><span class="state">Obiettivo: ${Number.isFinite(target) ? esc(target) + "°" : "—"}</span><button data-temp-entity="${esc(item.entity_id)}" data-temperature="${down}" ${busy || down === null || down === target ? "disabled" : ""}>−</button><button data-temp-entity="${esc(item.entity_id)}" data-temperature="${up}" ${busy || up === null || up === target ? "disabled" : ""}>+</button>${hvacModes.length ? `<select class="mode-select" data-climate-entity="${esc(item.entity_id)}" aria-label="Modalità clima" ${busy ? "disabled" : ""}>${hvacModes.map((mode) => `<option value="${esc(mode)}" ${mode === currentMode ? "selected" : ""}>${esc(mode.replaceAll("_", " "))}</option>`).join("")}</select>` : ""}</div>` : "";
      const supportsPosition = isCover && Number.isFinite(position) && item.attributes?.supported_features !== undefined;
      const coverControls = isCover ? `<div class="device-controls">${Number.isFinite(position) ? `<span class="state">${position}%</span>` : ""}<button data-entity="${esc(item.entity_id)}" data-domain="cover" data-service="open_cover" ${busy ? "disabled" : ""}>Apri</button><button data-entity="${esc(item.entity_id)}" data-domain="cover" data-service="stop_cover" ${busy ? "disabled" : ""}>Stop</button><button data-entity="${esc(item.entity_id)}" data-domain="cover" data-service="close_cover" ${busy ? "disabled" : ""}>Chiudi</button>${supportsPosition ? `<input class="position-input" type="range" min="0" max="100" step="1" value="${position}" data-cover-entity="${esc(item.entity_id)}" aria-label="Posizione copertura" ${busy ? "disabled" : ""}><span class="position-value">${position}%</span>` : ""}</div>` : "";
      return `<article class="entity"><div class="identity"><div class="name">${esc(name)}</div><div class="id">${esc(item.entity_id)}</div></div><div class="right"><div class="state">${esc(stateLabel)} ${esc(unit)}</div><button class="favorite ${favorite ? "active" : ""}" type="button" data-favorite="${esc(item.entity_id)}" aria-label="${favorite ? "Rimuovi dai preferiti" : "Aggiungi ai preferiti"}" aria-pressed="${favorite}">${favorite ? "★" : "☆"}</button>${canControl ? `<button data-entity="${esc(item.entity_id)}" data-domain="${esc(domain)}" data-service="${service}" ${busy ? "disabled" : ""}>${busy ? "Attendi…" : (item.state === "on" ? "Spegni" : "Accendi")}</button>` : ""}${climateControls}${coverControls}</div></article>`;
    };

    this.shadowRoot.innerHTML = `
      <style>
        :host { display:block; color:var(--primary-text-color); background:var(--primary-background-color); min-height:100%; }
        * { box-sizing:border-box; }
        .wrap { max-width:1180px; margin:0 auto; padding:28px 22px 48px; }
        header { display:flex; justify-content:space-between; align-items:center; gap:16px; flex-wrap:wrap; margin-bottom:22px; }
        h1 { margin:0; font-size:clamp(25px,4vw,34px); font-weight:650; }
        .sub { color:var(--secondary-text-color); margin-top:6px; }
        .stats { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:12px; margin:20px 0; }
        .stat,.entity { background:var(--card-background-color); border:1px solid var(--divider-color); border-radius:14px; }
        .stat { padding:17px; } .num { font-size:26px; font-weight:700; } .label { color:var(--secondary-text-color); font-size:13px; margin-top:4px; } .stat-detail { color:var(--secondary-text-color); font-size:11px; margin-top:5px; }
        .toolbar { display:grid; grid-template-columns:minmax(180px,1fr) minmax(160px,220px) minmax(180px,240px) auto; gap:10px; }
        .search,.filter,.domain-filter { width:100%; padding:13px 15px; color:var(--primary-text-color); font:inherit; outline:none; background:var(--card-background-color); border:1px solid var(--divider-color); border-radius:14px; }
        .area { margin-top:22px; } .area-title { width:100%; display:flex; align-items:center; justify-content:space-between; gap:12px; margin:0 0 10px; padding:10px 12px; border:1px solid var(--divider-color); border-radius:12px; background:var(--card-background-color); color:var(--primary-text-color); font:inherit; font-size:16px; font-weight:650; text-align:left; cursor:pointer; }
        .area-title .area-name { display:flex; align-items:center; gap:9px; min-width:0; } .chevron { color:var(--secondary-text-color); transition:transform .15s ease; } .area-title[aria-expanded="true"] .chevron { transform:rotate(90deg); }
        .count { color:var(--secondary-text-color); font-size:12px; font-weight:400; }
        .list { display:grid; gap:9px; }
        .entity { padding:13px 15px; display:flex; justify-content:space-between; gap:14px; align-items:center; }
        .identity { min-width:0; } .name { font-weight:600; overflow-wrap:anywhere; } .id { color:var(--secondary-text-color); font-size:12px; margin-top:4px; overflow-wrap:anywhere; }
        .right { display:flex; align-items:center; gap:8px; flex-wrap:wrap; justify-content:flex-end; }
        .device-controls { display:flex; align-items:center; gap:6px; flex-wrap:wrap; }
        .mode-select { max-width:130px; padding:8px; border:1px solid var(--divider-color); border-radius:9px; color:var(--primary-text-color); background:var(--card-background-color); }
        .position-input { width:110px; accent-color:var(--primary-color); }
        .position-value { font-size:12px; color:var(--secondary-text-color); }
        .state { background:var(--secondary-background-color); border-radius:999px; padding:6px 10px; font-size:13px; white-space:nowrap; }
        button { border:0; border-radius:10px; padding:8px 13px; font:inherit; font-size:13px; font-weight:600; color:var(--text-primary-color, var(--primary-text-color)); background:var(--primary-color); cursor:pointer; }
        button[disabled] { opacity:.55; cursor:wait; }
        .favorite { min-width:38px; padding:7px 10px; font-size:19px; line-height:1; background:var(--secondary-background-color); color:var(--secondary-text-color); }
        .favorite.active { color:var(--warning-color, #d99b24); }
        .empty { color:var(--secondary-text-color); padding:22px 4px; }
        .note,.message { color:var(--secondary-text-color); font-size:12px; margin-top:16px; min-height:18px; }
        @media(max-width:760px) { .stats{grid-template-columns:repeat(2,minmax(0,1fr));} }\n        @media(max-width:600px) { .wrap{padding:20px 14px 36px}.stats{gap:8px}.stat{padding:12px}.num{font-size:21px}.toolbar{grid-template-columns:1fr}.entity{align-items:flex-start;flex-direction:column}.right{justify-content:flex-start}.state{font-size:12px} }
      </style>
      <main class="wrap">
        <header><div><h1>HaremoteLab</h1><div class="sub">La tua casa, sotto controllo.</div></div></header>
        <section class="stats">
          <div class="stat"><div class="num">${states.length}</div><div class="label">Entità disponibili</div></div>
          <div class="stat"><div class="num">${areas.length}</div><div class="label">Aree configurate</div></div>
          <div class="stat"><div class="num">${activeLights}</div><div class="label">Luci accese</div><div class="stat-detail">In questo momento</div></div>
          <div class="stat"><div class="num">${activeSwitches}</div><div class="label">Interruttori attivi</div><div class="stat-detail">Switch e helper</div></div>
          <div class="stat"><div class="num">${unavailableCount}</div><div class="label">Non disponibili</div><div class="stat-detail">Entità da verificare</div></div>
          <div class="stat"><div class="num">${favoriteCount}</div><div class="label">Preferiti</div><div class="stat-detail">${filtered.length} risultati filtrati</div></div>
        </section>
        <div class="toolbar">
          <input class="search" type="search" placeholder="Cerca per nome, entità o stanza…" value="${esc(this._filter)}" aria-label="Cerca entità">
          <select class="domain-filter" aria-label="Filtra per tipo di entità">
            <option value="all" ${this._domainFilter === "all" ? "selected" : ""}>Tutti i tipi</option>
            <option value="controllable" ${this._domainFilter === "controllable" ? "selected" : ""}>Solo controllabili</option>
            ${[...domains].sort((a, b) => (domainLabels[a] || a).localeCompare(domainLabels[b] || b)).map((domain) => `<option value="${esc(domain)}" ${this._domainFilter === domain ? "selected" : ""}>${esc(domainLabels[domain] || domain.replaceAll("_", " "))}</option>`).join("")}
          </select>
          <button class="favorites-toggle ${this._favoritesOnly ? "active" : ""}" type="button" aria-pressed="${this._favoritesOnly}">★ Preferiti</button>
          <select class="filter" aria-label="Filtra per stanza">
            <option value="all" ${this._areaFilter === "all" ? "selected" : ""}>Tutte le stanze</option>
            ${areaOptions}
            <option value="unassigned" ${this._areaFilter === "unassigned" ? "selected" : ""}>Non assegnate</option>
          </select>
        </div>
        <div class="message" role="status" aria-live="polite">${esc(this._actionMessage)}</div>
        ${groups.size ? [...groups.entries()].map(([areaName, items]) => `
          <section class="area"><button class="area-title" type="button" data-area-toggle="${esc(areaName)}" aria-expanded="${!this._collapsedAreas.has(areaName)}"><span class="area-name"><span class="chevron">›</span><span>${esc(areaName)}</span></span><span class="count">${items.length} entità</span></button>
            ${this._collapsedAreas.has(areaName) ? "" : `<div class="list">${items.map(renderEntity).join("")}</div>`}
          </section>`).join("") : '<div class="empty">Nessuna entità trovata. Puoi assegnare le entità alle stanze in Home Assistant.</div>'}
        ${filtered.length > 150 ? '<p class="note">Mostrate le prime 150 entità. Usa la ricerca o il filtro per restringere i risultati.</p>' : ""}
        <p class="note">Le stanze e le assegnazioni provengono da Home Assistant. Comandi per luci, interruttori, helper, clima e coperture.</p>
      </main>`;
    const search = this.shadowRoot.querySelector(".search");
    search.addEventListener("input", (event) => {
      this._filter = event.target.value;
      const cursor = event.target.selectionStart;
      this.render();
      const next = this.shadowRoot.querySelector(".search");
      next.focus();
      next.setSelectionRange(cursor, cursor);
    });
    this.shadowRoot.querySelector(".domain-filter").addEventListener("change", (event) => {
      this._domainFilter = event.target.value;
      this.render();
    });
    this.shadowRoot.querySelector(".filter").addEventListener("change", (event) => {
      this._areaFilter = event.target.value;
      this.render();
    });
    this.shadowRoot.querySelector(".favorites-toggle").addEventListener("click", () => {
      this._favoritesOnly = !this._favoritesOnly;
      this.render();
    });
    this.shadowRoot.querySelectorAll("button[data-favorite]").forEach((button) => {
      button.addEventListener("click", () => {
        const entityId = button.dataset.favorite;
        if (this._favorites.has(entityId)) this._favorites.delete(entityId);
        else this._favorites.add(entityId);
        try { localStorage.setItem("haremotelab-favorites", JSON.stringify([...this._favorites])); } catch (_) { /* storage non disponibile */ }
        this.render();
      });
    });
    this.shadowRoot.querySelectorAll("button[data-area-toggle]").forEach((button) => {
      button.addEventListener("click", () => {
        const areaName = button.dataset.areaToggle;
        if (this._collapsedAreas.has(areaName)) this._collapsedAreas.delete(areaName);
        else this._collapsedAreas.add(areaName);
        this.render();
      });
    });
    this.shadowRoot.querySelectorAll("button[data-entity]").forEach((button) => {
      button.addEventListener("click", () => {
        this._control(button.dataset.entity, button.dataset.domain, button.dataset.service);
      });
    });
    this.shadowRoot.querySelectorAll("button[data-temp-entity]").forEach((button) => {
      button.addEventListener("click", () => this._setTemperature(button.dataset.tempEntity, Number(button.dataset.temperature)));
    });
    this.shadowRoot.querySelectorAll("select[data-climate-entity]").forEach((select) => {
      select.addEventListener("change", () => this._setClimateMode(select.dataset.climateEntity, select.value));
    });
    this.shadowRoot.querySelectorAll("input[data-cover-entity]").forEach((input) => {
      input.addEventListener("change", () => this._setCoverPosition(input.dataset.coverEntity, Number(input.value)));
    });
  }
}

function itemAreaId(item, entities, devices) {
  const registry = entities[item.entity_id];
  const device = registry?.device_id ? devices[registry.device_id] : null;
  return registry?.area_id || device?.area_id || null;
}

if (!customElements.get("haremotelab-panel")) {
  customElements.define("haremotelab-panel", HaremoteLabPanel);
}
