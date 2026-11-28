class HaremoteLabPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._filter = "";
    this._actionMessage = "";
    this._busy = new Set();
    this._areaFilter = "all";
    this._roomDomainFilter = "all";
    this._collapsedAreas = new Set();
    this._domainFilter = "all";
    this._favoritesOnly = false;
    this._lowBatteryOnly = false;
    this._manageCategories = false;
    this._manageFavorites = false;
    this._manageDashboard = false;
    try { this._dashboardOrder = JSON.parse(localStorage.getItem("haremotelab-dashboard-order") || "[]"); } catch (_) { this._dashboardOrder = []; }
    try { this._hiddenDashboardPanels = new Set(JSON.parse(localStorage.getItem("haremotelab-dashboard-hidden") || "[]")); } catch (_) { this._hiddenDashboardPanels = new Set(); }
    try { this._familyMode = localStorage.getItem("haremotelab-family-mode") === "true"; } catch (_) { this._familyMode = false; }
    try { this._favoriteOrder = JSON.parse(localStorage.getItem("haremotelab-favorite-order") || "[]"); } catch (_) { this._favoriteOrder = []; }
    try { this._hiddenFavorites = new Set(JSON.parse(localStorage.getItem("haremotelab-hidden-favorites") || "[]")); } catch (_) { this._hiddenFavorites = new Set(); }
    try { this._categoryOrder = JSON.parse(localStorage.getItem("haremotelab-category-order") || "[]"); } catch (_) { this._categoryOrder = []; }
    try { this._hiddenCategories = new Set(JSON.parse(localStorage.getItem("haremotelab-hidden-categories") || "[]")); } catch (_) { this._hiddenCategories = new Set(); }
    try { this._showUnavailable = localStorage.getItem("haremotelab-show-unavailable") !== "false"; } catch (_) { this._showUnavailable = true; }
    try { this._theme = localStorage.getItem("haremodelab-theme") || "ocean"; } catch (_) { this._theme = "ocean"; }
    try { this._favorites = new Set(JSON.parse(localStorage.getItem("haremotelab-favorites") || "[]")); }
    try { this._entityIcons = JSON.parse(localStorage.getItem("haremotelab-entity-icons") || "{}"); } catch (_) { this._entityIcons = {}; }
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

  async _setFanPercentage(entityId, percentage) {
    if (!this._hass || this._busy.has(entityId)) return;
    this._busy.add(entityId);
    this._actionMessage = "Regolazione velocità ventilatore…";
    this.render();
    try {
      await this._hass.callService("fan", "set_percentage", { entity_id: entityId, percentage });
      this._actionMessage = "Velocità ventilatore aggiornata.";
    } catch (error) {
      this._actionMessage = "Modifica non riuscita: " + (error?.message || "errore Home Assistant");
    } finally {
      this._busy.delete(entityId);
      this.render();
    }
  }

  async _setNumericValue(entityId, domain, value) {
    if (!this._hass || this._busy.has(entityId) || !Number.isFinite(value)) return;
    this._busy.add(entityId); this._actionMessage = "Aggiornamento valore…"; this.render();
    try {
      await this._hass.callService(domain, "set_value", { entity_id: entityId, value });
      this._actionMessage = "Valore aggiornato.";
    } catch (error) {
      this._actionMessage = "Modifica non riuscita: " + (error?.message || "errore Home Assistant");
    } finally { this._busy.delete(entityId); this.render(); }
  }

  async _setOption(entityId, domain, option) {
    if (!this._hass || this._busy.has(entityId)) return;
    this._busy.add(entityId); this._actionMessage = "Aggiornamento selezione…"; this.render();
    try {
      await this._hass.callService(domain, "select_option", { entity_id: entityId, option });
      this._actionMessage = "Selezione aggiornata.";
    } catch (error) {
      this._actionMessage = "Modifica non riuscita: " + (error?.message || "errore Home Assistant");
    } finally { this._busy.delete(entityId); this.render(); }
  }

  async _mediaControl(entityId, service, data = {}) {
    if (!this._hass || this._busy.has(entityId)) return;
    this._busy.add(entityId); this._actionMessage = "Invio comando al lettore multimediale…"; this.render();
    try { await this._hass.callService("media_player", service, { entity_id: entityId, ...data }); this._actionMessage = "Comando multimediale inviato."; }
    catch (error) { this._actionMessage = "Comando non riuscito: " + (error?.message || "errore Home Assistant"); }
    finally { this._busy.delete(entityId); this.render(); }
  }

  async _setMediaVolume(entityId, volumeLevel) {
    if (!this._hass || this._busy.has(entityId)) return;
    this._busy.add(entityId); this._actionMessage = "Regolazione volume…"; this.render();
    try { await this._hass.callService("media_player", "volume_set", { entity_id: entityId, volume_level: volumeLevel }); this._actionMessage = "Volume aggiornato."; }
    catch (error) { this._actionMessage = "Modifica non riuscita: " + (error?.message || "errore Home Assistant"); }
    finally { this._busy.delete(entityId); this.render(); }
  }

  async _setHumidifierMode(entityId, mode) {
    if (!this._hass || this._busy.has(entityId)) return;
    this._busy.add(entityId); this._actionMessage = "Aggiornamento modalità umidificatore…"; this.render();
    try { await this._hass.callService("humidifier", "set_mode", { entity_id: entityId, mode }); this._actionMessage = "Modalità umidificatore aggiornata."; }
    catch (error) { this._actionMessage = "Modifica non riuscita: " + (error?.message || "errore Home Assistant"); }
    finally { this._busy.delete(entityId); this.render(); }
  }

  async _setHumidifierHumidity(entityId, humidity) {
    if (!this._hass || this._busy.has(entityId)) return;
    this._busy.add(entityId); this._actionMessage = "Regolazione umidità obiettivo…"; this.render();
    try { await this._hass.callService("humidifier", "set_humidity", { entity_id: entityId, humidity }); this._actionMessage = "Umidità obiettivo aggiornata."; }
    catch (error) { this._actionMessage = "Modifica non riuscita: " + (error?.message || "errore Home Assistant"); }
    finally { this._busy.delete(entityId); this.render(); }
  }

  async _setBrightness(entityId, brightnessPct) {
    if (!this._hass || this._busy.has(entityId)) return;
    this._busy.add(entityId);
    this._actionMessage = "Regolazione luminosità…";
    this.render();
    try {
      await this._hass.callService("light", "turn_on", { entity_id: entityId, brightness_pct: brightnessPct });
      this._actionMessage = "Luminosità aggiornata.";
    } catch (error) {
      this._actionMessage = "Modifica non riuscita: " + (error?.message || "errore Home Assistant");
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

  async _loadEnergyHistory(entityId) {
    if (!this._hass || this._historyBusy) return;
    this._historyBusy = entityId;
    this._historyMessage = "Caricamento storico…";
    this.render();
    try {
      const end = new Date();
      const start = new Date(end.getTime() - 24 * 60 * 60 * 1000);
      const result = await this._hass.callWS({
        type: "recorder/statistics_during_period",
        start_time: start.toISOString(),
        end_time: end.toISOString(),
        statistic_ids: [entityId],
        period: "hour"
      });
      const records = result?.[entityId] || [];
      const values = records.map((row) => {
        const raw = [row.change, row.sum, row.state, row.mean].find((value) => value !== null && value !== undefined && Number.isFinite(Number(value)));
        return raw === undefined ? null : Number(raw);
      });
      const valid = values.filter((value) => value !== null);
      if (valid.length < 2) throw new Error("Storico non disponibile per questo sensore");
      this._historyData = { entityId, records, values };
      this._historyMessage = "";
    } catch (error) {
      this._historyData = { entityId, records: [], values: [] };
      this._historyMessage = error?.message || "Storico non disponibile. Verifica che il sensore abbia statistiche registrate.";
    } finally {
      this._historyBusy = null;
      this.render();
    }
  }

  render() {
    if (!this._hass) return;
    const hass = this._hass;
    const themes = {
      ocean: { label: "Oceano", primary: "#147d91", deep: "#142c46", mid: "#176b83", end: "#168b83" },
      violet: { label: "Viola", primary: "#7952b3", deep: "#30204f", mid: "#65439a", end: "#9566c8" },
      forest: { label: "Foresta", primary: "#36845b", deep: "#173d32", mid: "#28694d", end: "#45966a" },
      sunset: { label: "Tramonto", primary: "#d46a43", deep: "#512b38", mid: "#a84d4d", end: "#d88945" },
      rose: { label: "Rosa", primary: "#c0527b", deep: "#51263e", mid: "#a33f70", end: "#d16d8d" },
      graphite: { label: "Grafite", primary: "#687789", deep: "#202a36", mid: "#465568", end: "#718096" }
    };
    if (!themes[this._theme]) this._theme = "ocean";
    const theme = themes[this._theme];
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

    const lowBatteryIds = new Set(states.filter((item) => { const battery = item.attributes?.device_class === "battery" || /battery|batteria/i.test(item.entity_id) || /battery|batteria/i.test(item.attributes?.friendly_name || ""); const level = Number(item.state); return battery && Number.isFinite(level) && level <= 20 && !["unavailable", "unknown"].includes(item.state); }).map((item) => item.entity_id));

    const filtered = enriched.filter(({ item, areaName }) => {
      const name = item.attributes?.friendly_name || item.entity_id;
      const matchesFavorite = !this._favoritesOnly || this._favorites.has(item.entity_id);
      const isLowBattery = lowBatteryIds.has(item.entity_id);
      const matchesAvailability = this._showUnavailable || !["unavailable", "unknown"].includes(item.state);
      const matchesText = !query || item.entity_id.toLowerCase().includes(query) ||
        String(name).toLowerCase().includes(query) ||
        item.entity_id.split(".")[0].includes(query) ||
        areaName.toLowerCase().includes(query);
      const matchesArea = this._areaFilter === "all" ||
        (this._areaFilter === "unassigned" ? !itemAreaId(item, entities, devices) :
          itemAreaId(item, entities, devices) === this._areaFilter);
      const domain = item.entity_id.split(".")[0];
      const matchesRoomDomain = this._areaFilter === "all" || this._roomDomainFilter === "all" || domain === this._roomDomainFilter;
      const matchesDomain = matchesRoomDomain && (this._domainFilter === "all" ||
        (this._domainFilter === "controllable" ? controllable.has(domain) && ["on", "off"].includes(item.state) : domain === this._domainFilter));
      return matchesText && matchesArea && matchesDomain && matchesFavorite && matchesAvailability && (!this._lowBatteryOnly || isLowBattery);
    }).sort((a, b) => a.areaName.localeCompare(b.areaName) || a.item.entity_id.localeCompare(b.item.entity_id));

    const domains = new Set(states.map((item) => item.entity_id.split(".")[0]));
    const activeLights = states.filter((item) => item.entity_id.startsWith("light.") && item.state === "on").length;
    const lowBatteryEntities = states.filter((item) => {
      const deviceClass = item.attributes?.device_class;
      const isBattery = deviceClass === "battery" || /battery|batteria/i.test(item.entity_id) || /battery|batteria/i.test(item.attributes?.friendly_name || "");
      const level = Number(item.state);
      return isBattery && Number.isFinite(level) && level <= 20 && !["unavailable", "unknown"].includes(item.state);
    });
    const lowBatteryCount = lowBatteryEntities.length;
    const energyEntities = states.filter((item) => {
      const unit = String(item.attributes?.unit_of_measurement || "").toLowerCase().replace(/\s/g, "");
      const deviceClass = item.attributes?.device_class;
      return !["unknown", "unavailable"].includes(item.state) &&
        (deviceClass === "energy" || deviceClass === "power" || ["wh", "kwh", "mwh", "w", "kw"].includes(unit)) &&
        Number.isFinite(Number(item.state));
    }).sort((a, b) => {
      const rank = (item) => item.attributes?.device_class === "power" ? 0 : 1;
      return rank(a) - rank(b) || String(a.attributes?.friendly_name || a.entity_id).localeCompare(String(b.attributes?.friendly_name || b.entity_id));
    });
    const energyCards = energyEntities.slice(0, 8).map((item) => {
      const value = Number(item.state);
      const formatted = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 2 }).format(value);
      const kind = item.attributes?.device_class === "power" || ["w", "kw"].includes(String(item.attributes?.unit_of_measurement || "").toLowerCase().replace(/\s/g, "")) ? "Potenza" : "Energia";
      const historyOpen = this._historyData?.entityId === item.entity_id;
      const chartValues = historyOpen ? this._historyData.values : [];
      const validValues = chartValues.filter((value) => value !== null);
      const minValue = validValues.length ? Math.min(...validValues) : 0;
      const maxValue = validValues.length ? Math.max(...validValues) : 1;
      const points = chartValues.map((value, index) => value === null ? null : `${chartValues.length < 2 ? 0 : index * 100 / (chartValues.length - 1)},${64 - ((value - minValue) / (maxValue - minValue || 1)) * 56}`).filter(Boolean).join(" ");
      const chart = historyOpen ? (validValues.length >= 2 ? `<div class="history-chart"><svg viewBox="0 0 100 70" role="img" aria-label="Grafico storico ultime 24 ore"><polyline points="${points}" fill="none" stroke="var(--primary-color)" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg><div class="history-caption">Ultime 24 ore · ${validValues.length} rilevazioni</div></div>` : `<p class="history-caption">${esc(this._historyMessage || "Storico non disponibile.")}</p>`) : "";
      return `<article class="energy-card"><span class="energy-kind">${kind}</span><strong>${esc(formatted)} ${esc(item.attributes?.unit_of_measurement || "")}</strong><span class="energy-name">${esc(item.attributes?.friendly_name || item.entity_id)}</span><button class="history-button" type="button" data-energy-history="${esc(item.entity_id)}">${historyOpen ? "Aggiorna storico" : "Storico 24 ore"}</button>${chart}</article>`;
    }).join("");
    const activeSwitches = states.filter((item) => ["switch.", "input_boolean."].some((prefix) => item.entity_id.startsWith(prefix)) && item.state === "on").length;
    const unavailableItems = states.filter((item) => item.state === "unavailable" || item.state === "unknown");
    const unavailableCount = unavailableItems.length;
    const updateItems = states.filter((item) => item.entity_id.startsWith("update.") && item.state === "on");
    const diagnosticCards = unavailableItems.slice(0, 8).map((item) => `<div class="diagnostic-item"><strong>${esc(item.attributes?.friendly_name || item.entity_id)}</strong><span>${item.state === "unavailable" ? "Non disponibile" : "Stato sconosciuto"}</span></div>`).join("");
    const updateCards = updateItems.slice(0, 6).map((item) => `<div class="diagnostic-item"><strong>${esc(item.attributes?.friendly_name || item.entity_id)}</strong><span>Aggiornamento disponibile</span></div>`).join("");

    const recentItems = states.filter((item) => {
      const changed = new Date(item.last_changed).getTime();
      return Number.isFinite(changed) && Date.now() - changed >= 0 && Date.now() - changed <= 24 * 60 * 60 * 1000;
    }).sort((a, b) => new Date(b.last_changed) - new Date(a.last_changed)).slice(0, 8);
    const recentCards = recentItems.map((item) => {
      const changedAt = new Date(item.last_changed);
      const time = new Intl.DateTimeFormat("it-IT", { hour: "2-digit", minute: "2-digit" }).format(changedAt);
      const date = new Intl.DateTimeFormat("it-IT", { day: "2-digit", month: "2-digit" }).format(changedAt);
      const domain = item.entity_id.split(".")[0];
      const label = stateLabels[item.state] || item.state;
      return `<div class="activity-item"><span class="activity-time">${esc(time)}<small>${esc(date)}</small></span><span class="activity-copy"><strong>${esc(item.attributes?.friendly_name || item.entity_id)}</strong><small>${esc(domainLabels[domain] || domain)} · ${esc(label)}</small></span></div>`;
    }).join("");
    const favoriteCount = states.filter((item) => this._favorites.has(item.entity_id)).length;
    const favoriteItems = states.filter((item) => this._favorites.has(item.entity_id)).sort((a,b) => {
      const ai = this._favoriteOrder.indexOf(a.entity_id), bi = this._favoriteOrder.indexOf(b.entity_id);
      if (ai < 0 && bi < 0) return (a.attributes?.friendly_name || a.entity_id).localeCompare(b.attributes?.friendly_name || b.entity_id);
      if (ai < 0) return 1; if (bi < 0) return -1; return ai - bi;
    });
    const visibleFavoriteItems = favoriteItems.filter((item) => this._manageFavorites || !this._hiddenFavorites.has(item.entity_id));
    const categoryList = [...domains].sort((a,b) => {
      const ai = this._categoryOrder.indexOf(a), bi = this._categoryOrder.indexOf(b);
      if (ai < 0 && bi < 0) return (domainLabels[a] || a).localeCompare(domainLabels[b] || b);
      if (ai < 0) return 1; if (bi < 0) return -1; return ai - bi;
    });
    const categoryItems = categoryList.filter((domain) => this._manageCategories || !this._hiddenCategories.has(domain)).map((domain) => {
      const count = states.filter((item) => item.entity_id.startsWith(domain + ".")).length;
      return `<div class="category-entry"><button class="category-chip ${this._domainFilter === domain ? "selected" : ""}" type="button" data-category="${esc(domain)}"><span>${esc(domainLabels[domain] || domain.replaceAll("_"," "))}</span><b>${count}</b></button>${this._manageCategories ? `<div class="category-actions"><button type="button" data-category-move="${esc(domain)}" data-direction="-1" aria-label="Sposta su">↑</button><button type="button" data-category-move="${esc(domain)}" data-direction="1" aria-label="Sposta giù">↓</button><button type="button" data-category-hide="${esc(domain)}">${this._hiddenCategories.has(domain) ? "Mostra" : "Nascondi"}</button></div>` : ""}</div>`;
    }).join("");
    const shown = filtered.slice(0, 150);
    const groups = new Map();
    for (const entry of shown) {
      if (!groups.has(entry.areaName)) groups.set(entry.areaName, []);
      groups.get(entry.areaName).push(entry.item);
    }
    const roomDomainOptions = this._areaFilter === "all" ? [] : [...new Set(enriched.filter((entry) => (this._areaFilter === "unassigned" ? !entry.areaId : entry.areaId === this._areaFilter)).map((entry) => entry.item.entity_id.split(".")[0]))].sort();
    const roomDomainNav = roomDomainOptions.length ? `<nav class="room-domain-nav" aria-label="Categorie della stanza"><button type="button" class="room-domain-chip ${this._roomDomainFilter === "all" ? "selected" : ""}" data-room-domain="all">Tutte</button>${roomDomainOptions.map((domain) => `<button type="button" class="room-domain-chip ${this._roomDomainFilter === domain ? "selected" : ""}" data-room-domain="${esc(domain)}">${esc(domainLabels[domain] || domain.replaceAll("_", " "))}</button>`).join("")}</nav>` : "";
    const areaOptions = areas.map((area) => `<option value="${esc(area.area_id)}" ${this._areaFilter === area.area_id ? "selected" : ""}>${esc(area.name)}</option>`).join("");
    const areaCounts = new Map();
    for (const entry of filtered) areaCounts.set(entry.areaId || "unassigned", (areaCounts.get(entry.areaId || "unassigned") || 0) + 1);
    const roomShortcuts = areas.filter((area) => areaCounts.has(area.area_id)).map((area) =>
      `<button class="room-shortcut ${this._areaFilter === area.area_id ? "selected" : ""}" type="button" data-room-shortcut="${esc(area.area_id)}"><span class="room-shortcut-name">${esc(area.name)}</span><span class="room-shortcut-count">${areaCounts.get(area.area_id)} entità</span></button>`
    ).join("");
    const roomOverviewCards = areas.filter((area) => areaCounts.has(area.area_id)).map((area) => {
      const roomItems = enriched.filter((entry) => entry.areaId === area.area_id).map((entry) => entry.item);
      const lightsOn = roomItems.filter((item) => item.entity_id.startsWith("light.") && item.state === "on").length;
      const controllableCount = roomItems.filter((item) => ["light.", "switch.", "input_boolean."].some((prefix) => item.entity_id.startsWith(prefix))).length;
      const climateItems = roomItems.filter((item) => item.entity_id.startsWith("climate.") && !["unavailable", "unknown"].includes(item.state));
      const climateTemps = climateItems.map((item) => Number(item.attributes?.current_temperature)).filter(Number.isFinite);
      const openCovers = roomItems.filter((item) => item.entity_id.startsWith("cover.") && ["open", "opening"].includes(item.state)).length;
      const unavailable = roomItems.filter((item) => ["unavailable", "unknown"].includes(item.state)).length;
      const climateSummary = climateTemps.length === 1 ? `🌡️ ${esc(climateTemps[0])}°` : `🌡️ ${climateItems.length} clima`;
      return `<button class="room-card ${this._areaFilter === area.area_id ? "selected" : ""}" type="button" data-room-card="${esc(area.area_id)}"><span class="room-card-top"><span class="room-card-icon">⌂</span><span class="room-card-total">${roomItems.length} entità</span></span><span class="room-card-title">${esc(area.name)}</span><span class="room-card-details">💡 ${lightsOn} accese · ${controllableCount} controlli · ${climateSummary}</span><span class="room-card-details">🪟 ${openCovers} aperte · ⚠️ ${unavailable} non disponibili</span></button>`;
    }).join("");
    const unassignedShortcut = areaCounts.has("unassigned") ? `<button class="room-shortcut ${this._areaFilter === "unassigned" ? "selected" : ""}" type="button" data-room-shortcut="unassigned"><span class="room-shortcut-name">Non assegnate</span><span class="room-shortcut-count">${areaCounts.get("unassigned")} entità</span></button>` : "";
    const renderEntity = (item) => {
      const name = item.attributes?.friendly_name || item.entity_id;
      const unit = item.attributes?.unit_of_measurement || "";
      const domain = item.entity_id.split(".")[0];
      const canControl = (controllable.has(domain) || domain === "fan" || domain === "humidifier") && ["on", "off"].includes(item.state);
      const brightness = domain === "light" && item.state === "on" && Number.isFinite(Number(item.attributes?.brightness))
        ? Math.round(Number(item.attributes.brightness) / 255 * 100) : null;
      const brightnessControl = brightness !== null ? `<div class="device-controls brightness-control"><label for="brightness-${esc(item.entity_id)}">Luminosità ${brightness}%</label><input id="brightness-${esc(item.entity_id)}" class="brightness-input" type="range" min="1" max="100" step="1" value="${brightness}" data-brightness-entity="${esc(item.entity_id)}" aria-label="Luminosità luce" ${this._busy.has(item.entity_id) ? "disabled" : ""}></div>` : "";
      const fanPercentage = domain === "fan" && item.state === "on" && Number.isFinite(Number(item.attributes?.percentage)) ? Math.max(0, Math.min(100, Math.round(Number(item.attributes.percentage)))) : null;
      const fanControl = fanPercentage !== null ? `<div class="device-controls brightness-control"><label for="fan-${esc(item.entity_id)}">Velocità ${fanPercentage}%</label><input id="fan-${esc(item.entity_id)}" class="brightness-input" type="range" min="0" max="100" step="1" value="${fanPercentage}" data-fan-entity="${esc(item.entity_id)}" aria-label="Velocità ventilatore" ${this._busy.has(item.entity_id) ? "disabled" : ""}></div>` : "";
      const service = item.state === "on" ? "turn_off" : "turn_on";
      const busy = this._busy.has(item.entity_id);
      const favorite = this._favorites.has(item.entity_id);
      const iconByDomain = { light:"💡", switch:"🔌", input_boolean:"🔘", climate:"🌡️", cover:"🪟", fan:"🌀", humidifier:"💧", sensor:"📊", binary_sensor:"🚨", camera:"📷", lock:"🔒", alarm_control_panel:"🛡️", media_player:"🔊", vacuum:"🤖", person:"🧑", device_tracker:"📍", weather:"🌤️", sun:"☀️", button:"🔘", input_button:"🔘", scene:"🎬", script:"⚙️", automation:"🤖", number:"🎚️", input_number:"🎚️", select:"📋", input_select:"📋", update:"⬆️", water_heater:"🚿", valve:"🚰" };
      const entityIcon = this._entityIcons[item.entity_id] || iconByDomain[domain] || "🏠";
      const iconOptions = ["💡","🔌","🔘","🌡️","🪟","🌀","💧","📊","🚨","📷","🔒","🛡️","🔊","🤖","🧑","📍","🌤️","☀️","🎬","⚙️","🎚️","📋","⬆️","🚿","🚰","🏠","⭐","❤️","🌱","🚗","🛏️","🍳"];
      const iconControl = `<select class="entity-icon-picker" data-icon-entity="${esc(item.entity_id)}" aria-label="Cambia icona per ${esc(name)}" title="Cambia icona">${iconOptions.map((icon) => `<option value="${icon}" ${icon === entityIcon ? "selected" : ""}>${icon}</option>`).join("")}</select>`;
      const stateLabel = stateLabels[item.state] || item.state.replaceAll("_", " ");
      const numericDomain = ["number", "input_number"].includes(domain);
      const numericValue = Number(item.state);
      const numericMin = Number(item.attributes?.min);
      const numericMax = Number(item.attributes?.max);
      const numericStep = Number(item.attributes?.step) || 1;
      const numericControl = numericDomain && Number.isFinite(numericValue) && Number.isFinite(numericMin) && Number.isFinite(numericMax)
        ? `<div class="device-controls brightness-control"><label for="numeric-${esc(item.entity_id)}">Valore: ${numericValue} ${esc(unit)}</label><input id="numeric-${esc(item.entity_id)}" class="brightness-input" type="range" min="${numericMin}" max="${numericMax}" step="${numericStep}" value="${numericValue}" data-numeric-entity="${esc(item.entity_id)}" data-numeric-domain="${domain}" aria-label="Regola valore" ${busy ? "disabled" : ""}></div>` : "";
      const optionDomain = ["select", "input_select"].includes(domain);
      const options = Array.isArray(item.attributes?.options) ? item.attributes.options : [];
      const optionControl = optionDomain && options.length ? `<div class="device-controls"><select class="mode-select" data-option-entity="${esc(item.entity_id)}" data-option-domain="${domain}" aria-label="Seleziona opzione" ${busy ? "disabled" : ""}>${options.map((option) => `<option value="${esc(option)}" ${option === item.state ? "selected" : ""}>${esc(option)}</option>`).join("")}</select></div>` : "";
      const isPressable = ["button", "input_button"].includes(domain) && !["unavailable", "unknown"].includes(item.state);
      const pressControl = isPressable ? `<div class="device-controls"><button data-entity="${esc(item.entity_id)}" data-domain="${domain}" data-service="${domain === "button" ? "press" : "press"}" ${busy ? "disabled" : ""}>Premi</button></div>` : "";
      const isSceneOrScript = ["scene", "script"].includes(domain) && !["unavailable", "unknown"].includes(item.state);
      const sceneScriptControls = isSceneOrScript ? `<div class="device-controls"><button data-entity="${esc(item.entity_id)}" data-domain="${esc(domain)}" data-service="${domain === "scene" ? "turn_on" : "turn_on"}" ${busy ? "disabled" : ""}>${domain === "scene" ? "Attiva scena" : "Esegui script"}</button></div>` : "";
      const isAutomation = domain === "automation" && !["unavailable", "unknown"].includes(item.state);
      const automationControls = isAutomation ? `<div class="device-controls"><button data-entity="${esc(item.entity_id)}" data-domain="automation" data-service="${item.state === "on" ? "turn_off" : "turn_on"}" ${busy ? "disabled" : ""}>${item.state === "on" ? "Disattiva automazione" : "Attiva automazione"}</button></div>` : "";
      const isVacuum = domain === "vacuum" && !["unavailable", "unknown"].includes(item.state);
      const vacuumControls = isVacuum ? `<div class="device-controls"><button data-entity="${esc(item.entity_id)}" data-domain="vacuum" data-service="start" ${busy ? "disabled" : ""}>Avvia</button><button data-entity="${esc(item.entity_id)}" data-domain="vacuum" data-service="pause" ${busy ? "disabled" : ""}>Pausa</button><button data-entity="${esc(item.entity_id)}" data-domain="vacuum" data-service="stop" ${busy ? "disabled" : ""}>Stop</button><button data-entity="${esc(item.entity_id)}" data-domain="vacuum" data-service="return_to_base" ${busy ? "disabled" : ""}>Ritorna alla base</button>${item.attributes?.battery_level !== undefined ? `<span class="state">Batteria: ${esc(item.attributes.battery_level)}%</span>` : ""}</div>` : "";
      const isMediaPlayer = domain === "media_player" && !["unavailable", "unknown"].includes(item.state);
      const volumeLevel = Number(item.attributes?.volume_level);
      const isMuted = item.attributes?.is_volume_muted === true;
      const mediaPlayerControls = isMediaPlayer ? `<div class="device-controls"><button data-media-entity="${esc(item.entity_id)}" data-media-service="media_play_pause" ${busy ? "disabled" : ""}>▶ / ⏸</button>${Number.isFinite(volumeLevel) ? `<div class="brightness-control"><label for="volume-${esc(item.entity_id)}">Volume ${Math.round(volumeLevel * 100)}%</label><input id="volume-${esc(item.entity_id)}" class="brightness-input" type="range" min="0" max="1" step="0.01" value="${volumeLevel}" data-volume-entity="${esc(item.entity_id)}" aria-label="Volume lettore multimediale" ${busy ? "disabled" : ""}></div>` : ""}${item.attributes?.is_volume_muted !== undefined ? `<button data-media-entity="${esc(item.entity_id)}" data-media-service="volume_mute" data-media-muted="${!isMuted}" ${busy ? "disabled" : ""}>${isMuted ? "Attiva audio" : "Silenzia"}</button>` : ""}</div>` : "";
      const isHumidifier = domain === "humidifier" && !["unavailable", "unknown"].includes(item.state);
      const availableHumidifierModes = Array.isArray(item.attributes?.available_modes) ? item.attributes.available_modes : [];
      const humidifierMode = item.attributes?.mode;
      const targetHumidity = Number(item.attributes?.humidity);
      const minHumidity = Number(item.attributes?.min_humidity);
      const maxHumidity = Number(item.attributes?.max_humidity);
      const humidifierControls = isHumidifier ? `<div class="device-controls"><span class="state">Obiettivo: ${Number.isFinite(targetHumidity) ? esc(targetHumidity) + "%" : "—"}</span>${availableHumidifierModes.length ? `<select class="mode-select" data-humidifier-entity="${esc(item.entity_id)}" aria-label="Modalità umidificatore" ${busy ? "disabled" : ""}>${availableHumidifierModes.map((mode) => `<option value="${esc(mode)}" ${mode === humidifierMode ? "selected" : ""}>${esc(mode.replaceAll("_", " "))}</option>`).join("")}</select>` : ""}</div>${Number.isFinite(targetHumidity) ? `<div class="device-controls brightness-control"><label for="humidity-${esc(item.entity_id)}">Umidità obiettivo ${targetHumidity}%</label><input id="humidity-${esc(item.entity_id)}" class="brightness-input" type="range" min="${Number.isFinite(minHumidity) ? minHumidity : 0}" max="${Number.isFinite(maxHumidity) ? maxHumidity : 100}" step="1" value="${targetHumidity}" data-humidity-entity="${esc(item.entity_id)}" aria-label="Umidità obiettivo" ${busy ? "disabled" : ""}></div>` : ""} ` : "";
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
      return `<article class="entity"><div class="identity"><div class="entity-icon">${entityIcon}</div><div class="entity-title"><div class="name">${esc(name)}</div><div class="id">${esc(item.entity_id)}</div></div><div class="right"><div class="state">${esc(stateLabel)} ${esc(unit)}</div><button class="rename-button" type="button" data-rename="${esc(item.entity_id)}">Rinomina</button><button class="favorite ${favorite ? "active" : ""} type="button" data-favorite="${esc(item.entity_id)}" aria-label="${favorite ? "Rimuovi dai preferiti" : "Aggiungi ai preferiti"}" aria-pressed="${favorite}">${favorite ? "★" : "☆"}</button>${iconControl}${brightnessControl}${fanControl}${numericControl}${optionControl}${pressControl}${sceneScriptControls}${automationControls}${vacuumControls}${mediaPlayerControls}${humidifierControls}${canControl ? `<button data-entity="${esc(item.entity_id)}" data-domain="${esc(domain)}" data-service="${service}" ${busy ? "disabled" : ""}>${busy ? "Attendi…" : (item.state === "on" ? "Spegni" : "Accendi")}</button>` : ""}${climateControls}${coverControls}</div></article>`;
    };

    this.shadowRoot.innerHTML = `
      <style>
        :host{display:block;color:var(--primary-text-color);background:var(--primary-background-color);min-height:100%;font-family:var(--primary-font-family,Arial,sans-serif);--hr-accent:${theme.primary};--hr-deep:${theme.deep};--hr-mid:${theme.mid};--hr-end:${theme.end}}
        *{box-sizing:border-box}
        .entity-icon{width:42px;height:42px;flex:0 0 42px;display:grid;place-items:center;border-radius:13px;background:var(--secondary-background-color);font-size:22px}.entity-title{min-width:0}.entity-icon-picker{width:46px;min-width:46px;height:34px;padding:2px 4px;border:1px solid var(--divider-color);border-radius:9px;background:var(--card-background-color);color:var(--primary-text-color);font-size:19px;cursor:pointer}.identity{display:flex;align-items:center;gap:11px;min-width:0}
        .wrap{max-width:1320px;margin:0 auto;padding:30px 26px 56px}
        .hero{position:relative;overflow:hidden;display:flex;justify-content:space-between;align-items:center;gap:22px;padding:30px;border-radius:24px;background:linear-gradient(125deg,var(--hr-deep) 0%,var(--hr-mid) 55%,var(--hr-end) 100%);color:#fff;box-shadow:0 16px 38px rgba(10,35,55,.18)}
        .hero:after{content:"";position:absolute;width:270px;height:270px;border:1px solid rgba(255,255,255,.13);border-radius:50%;right:9%;top:-155px;box-shadow:0 0 0 32px rgba(255,255,255,.035),0 0 0 68px rgba(255,255,255,.025)}
        .brand{position:relative;z-index:1;display:flex;align-items:center;gap:17px}
        .brand-mark{width:58px;height:58px;display:grid;place-items:center;border-radius:18px;background:rgba(255,255,255,.15);font-size:30px;border:1px solid rgba(255,255,255,.2)}
        h1{margin:0;font-size:clamp(26px,4vw,36px);font-weight:750;letter-spacing:-.7px;color:#fff}
        .sub{margin-top:7px;color:rgba(255,255,255,.78);font-size:14px}
        .hero-tools{position:relative;z-index:2;display:flex;align-items:center;justify-content:flex-end;gap:9px;flex-wrap:wrap}.theme-label{font-size:11px;color:rgba(255,255,255,.82)}.theme-picker{max-width:145px;padding:9px 11px;border:1px solid rgba(255,255,255,.3);border-radius:10px;background:rgba(255,255,255,.13);color:#fff;font:inherit;font-size:12px}.theme-picker option{color:#222;background:#fff}.live{position:relative;z-index:1;display:flex;align-items:center;gap:9px;padding:10px 14px;border:1px solid rgba(255,255,255,.2);border-radius:999px;background:rgba(255,255,255,.1);font-size:12px;white-space:nowrap}
        .live-dot{width:8px;height:8px;border-radius:50%;background:#75e0a1;box-shadow:0 0 0 4px rgba(117,224,161,.15)}
        .back-dashboard{display:inline-flex;align-items:center;gap:8px;margin:18px 0 0;padding:10px 15px;border:1px solid var(--hr-accent);border-radius:11px;background:var(--card-background-color);color:var(--hr-accent);font-size:13px;font-weight:700;cursor:pointer}.back-dashboard:hover{background:var(--secondary-background-color)}\n        .section-heading{display:flex;align-items:end;justify-content:space-between;gap:12px;margin:28px 2px 13px}
        .section-heading h2{margin:0;font-size:17px;font-weight:700;letter-spacing:-.2px}
        .section-heading span{font-size:12px;color:var(--secondary-text-color)}
        .stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:13px;margin:0}
        .stat{position:relative;min-width:0;display:flex;align-items:center;gap:14px;padding:18px;background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:18px;box-shadow:0 3px 12px rgba(0,0,0,.035)}
        .stat-action{cursor:pointer;text-align:left;font:inherit;color:inherit;width:100%}.stat-action.active{border-color:var(--hr-accent);box-shadow:0 0 0 2px var(--hr-accent)}.stat-action:focus-visible{outline:2px solid var(--hr-accent);outline-offset:3px}
        .stat-icon{width:44px;height:44px;flex:0 0 44px;display:grid;place-items:center;border-radius:14px;background:var(--secondary-background-color);font-size:21px}
        .stat-copy{min-width:0}.num{font-size:27px;font-weight:760;line-height:1.05;letter-spacing:-.7px;font-variant-numeric:tabular-nums}
        .label{margin-top:6px;font-size:13px;font-weight:650}.stat-detail{margin-top:3px;color:var(--secondary-text-color);font-size:11px}
        .quick-panel,.category-panel{margin-top:18px;padding:18px;background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:18px}.quick-heading{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:12px}.quick-heading h2{margin:0;font-size:18px}.quick-heading p{margin:5px 0 0;color:var(--secondary-text-color);font-size:12px}.quick-list{display:grid;gap:8px}.quick-list .entity{margin:0}.quick-heading-actions{display:flex;align-items:center;gap:8px}.favorite-actions{display:flex;gap:5px;margin-top:-5px;margin-bottom:8px}.favorite-actions button{border:1px solid var(--divider-color);border-radius:8px;padding:5px 9px;background:var(--secondary-background-color);color:var(--primary-text-color);font-size:11px;cursor:pointer}.category-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:9px}.category-entry{min-width:0;display:grid;gap:5px}.category-actions{display:flex;gap:5px}.category-actions button,.category-manage{border:1px solid var(--divider-color);border-radius:8px;padding:5px 8px;background:var(--secondary-background-color);color:var(--primary-text-color);font-size:11px;cursor:pointer}.category-manage{white-space:nowrap;padding:8px 11px;font-weight:650}.category-chip{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:12px;border:1px solid var(--divider-color);border-radius:12px;background:var(--secondary-background-color);color:var(--primary-text-color);font:inherit;font-size:12px;text-align:left;cursor:pointer}.category-chip b{color:var(--hr-accent)}.category-chip.selected{background:var(--hr-accent);color:#fff;border-color:var(--hr-accent)}.category-chip.selected b{color:#fff}.rename-button{padding:7px 9px;border:1px solid var(--divider-color);border-radius:9px;background:var(--secondary-background-color);color:var(--primary-text-color);font-size:11px;cursor:pointer}.energy-panel{margin-top:22px;padding:20px;background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:18px}.energy-heading{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:14px}.energy-heading h2{margin:0;font-size:18px}.energy-heading p{margin:5px 0 0;color:var(--secondary-text-color);font-size:12px}.energy-count{white-space:nowrap;font-size:12px;color:var(--secondary-text-color)}.energy-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.energy-card{min-width:0;padding:13px;border:1px solid var(--divider-color);border-radius:13px;background:var(--secondary-background-color);display:flex;flex-direction:column;gap:5px}.energy-kind{font-size:10px;text-transform:uppercase;letter-spacing:.7px;color:var(--secondary-text-color)}.energy-card strong{font-size:20px;overflow-wrap:anywhere}.energy-name{font-size:11px;color:var(--secondary-text-color);overflow-wrap:anywhere}.history-button{align-self:flex-start;border:1px solid var(--divider-color);border-radius:9px;padding:6px 9px;background:var(--card-background-color);color:var(--primary-text-color);font-size:11px;cursor:pointer}.history-chart{margin-top:5px}.history-chart svg{display:block;width:100%;height:100px;overflow:visible}.history-caption{font-size:10px;color:var(--secondary-text-color);margin:4px 0 0}.energy-note,.energy-empty{font-size:11px;color:var(--secondary-text-color);margin:12px 0 0}.energy-empty{grid-column:1/-1}.toolbar-wrap{padding:15px;margin-top:24px;background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:18px}
        .toolbar-title{font-size:15px;font-weight:700;margin:0 0 12px}
        .toolbar{display:grid;grid-template-columns:minmax(180px,1fr) minmax(150px,210px) minmax(140px,180px) minmax(150px,200px);gap:10px}
        .search,.filter,.domain-filter,.favorites-toggle{width:100%;min-width:0;padding:12px 14px;color:var(--primary-text-color);font:inherit;font-size:13px;outline:none;background:var(--secondary-background-color);border:1px solid var(--divider-color);border-radius:12px}
        .search:focus,.filter:focus,.domain-filter:focus{border-color:var(--hr-accent);box-shadow:0 0 0 2px color-mix(in srgb,var(--hr-accent) 18%,transparent)}
        .favorites-toggle{font-weight:650;cursor:pointer}.favorites-toggle.active{background:var(--hr-accent);color:#fff;border-color:var(--hr-accent)}.availability-toggle{display:flex;align-items:center;gap:8px;padding:10px 12px;border:1px solid var(--divider-color);border-radius:12px;background:var(--secondary-background-color);font-size:12px;font-weight:650;cursor:pointer}.availability-toggle input{width:16px;height:16px;accent-color:var(--hr-accent);cursor:pointer}
        .room-domain-nav{display:flex;flex-wrap:wrap;gap:8px;margin:15px 0 4px}.room-domain-chip{padding:8px 12px;border:1px solid var(--divider-color);border-radius:999px;background:var(--card-background-color);color:var(--primary-text-color);font-size:12px;cursor:pointer}.room-domain-chip.selected{background:var(--hr-accent);border-color:var(--hr-accent);color:#fff}.room-overview{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:11px;margin:17px 0 5px}.room-card{display:flex;flex-direction:column;align-items:flex-start;gap:8px;padding:15px;border:1px solid var(--divider-color);border-radius:16px;background:var(--card-background-color);color:var(--primary-text-color);text-align:left;cursor:pointer;transition:transform .15s ease,border-color .15s ease}.room-card:hover{transform:translateY(-2px)}.room-card.selected{border-color:var(--hr-accent);box-shadow:0 0 0 2px color-mix(in srgb,var(--hr-accent) 15%,transparent)}.room-card-top{display:flex;align-items:center;justify-content:space-between;width:100%}.room-card-icon{display:grid;place-items:center;width:37px;height:37px;border-radius:12px;background:var(--secondary-background-color);font-size:20px}.room-card-total{font-size:11px;color:var(--secondary-text-color)}.room-card-title{font-size:15px;font-weight:720}.room-card-details{font-size:11px;color:var(--secondary-text-color)}.rooms-nav{display:flex;gap:9px;overflow-x:auto;padding:2px 1px 5px;margin:16px 0 2px;scrollbar-width:thin}.room-shortcut{flex:0 0 auto;min-width:120px;display:flex;flex-direction:column;align-items:flex-start;gap:5px;padding:12px 14px;border:1px solid var(--divider-color);border-radius:13px;background:var(--card-background-color);color:var(--primary-text-color);text-align:left;cursor:pointer}.room-shortcut.selected{border-color:var(--hr-accent);box-shadow:0 0 0 2px color-mix(in srgb,var(--hr-accent) 15%,transparent)}.room-shortcut-name{font-size:13px;font-weight:700}.room-shortcut-count{font-size:11px;color:var(--secondary-text-color)}.area{margin-top:24px}.area-title{width:100%;display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 12px;padding:13px 15px;border:1px solid var(--divider-color);border-radius:14px;background:var(--card-background-color);color:var(--primary-text-color);font:inherit;text-align:left;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.025)}
        .area-name{display:flex;align-items:center;gap:11px;min-width:0;font-size:15px;font-weight:720}.room-icon{width:34px;height:34px;display:grid;place-items:center;border-radius:11px;background:var(--secondary-background-color);font-size:17px}
        .chevron{color:var(--secondary-text-color);font-size:20px;transition:transform .15s ease}.area-title[aria-expanded="true"] .chevron{transform:rotate(90deg)}
        .count{color:var(--secondary-text-color);font-size:12px;font-weight:500;white-space:nowrap}
        .list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.category-group{display:contents}.category-group h3{grid-column:1/-1;margin:14px 0 2px;font-size:13px;color:var(--secondary-text-color);letter-spacing:.2px}
        .entity{min-width:0;padding:14px 15px;display:flex;justify-content:space-between;gap:12px;align-items:center;background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:15px;box-shadow:0 2px 9px rgba(0,0,0,.025);transition:transform .15s ease,border-color .15s ease}
        .entity:hover{transform:translateY(-1px);border-color:var(--outline-color,var(--primary-color))}
        .identity{min-width:0}.name{font-size:13px;font-weight:680;line-height:1.35;overflow-wrap:anywhere}.id{color:var(--secondary-text-color);font-size:10px;margin-top:5px;overflow-wrap:anywhere;opacity:.85}
        .right{display:flex;align-items:center;gap:7px;flex-wrap:wrap;justify-content:flex-end}
        .device-controls{display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:flex-end}
        .mode-select{max-width:125px;padding:7px;border:1px solid var(--divider-color);border-radius:9px;color:var(--primary-text-color);background:var(--secondary-background-color);font-size:12px}
        .brightness-control{flex-basis:100%;justify-content:flex-end}.brightness-control label{font-size:11px;color:var(--secondary-text-color)}.brightness-input{width:120px;accent-color:var(--hr-accent)}\n        .position-input{width:95px;accent-color:var(--hr-accent)}.position-value{font-size:11px;color:var(--secondary-text-color)}
        .state{display:inline-flex;align-items:center;gap:5px;background:var(--secondary-background-color);border-radius:999px;padding:6px 9px;font-size:11px;white-space:nowrap}
        button{border:0;border-radius:9px;padding:8px 11px;font:inherit;font-size:11px;font-weight:700;color:var(--text-primary-color,#fff);background:var(--hr-accent);cursor:pointer}
        button[disabled]{opacity:.5;cursor:wait}.favorite{min-width:32px;padding:6px 8px;font-size:17px;line-height:1;background:var(--secondary-background-color);color:var(--secondary-text-color)}
        .favorite.active{color:var(--warning-color,#d99b24)}.empty{color:var(--secondary-text-color);padding:28px;text-align:center;background:var(--card-background-color);border:1px dashed var(--divider-color);border-radius:16px}
        .note,.message{color:var(--secondary-text-color);font-size:11px;margin-top:14px;min-height:16px}
        @media(max-width:900px){.toolbar{grid-template-columns:repeat(2,minmax(0,1fr))}.stats{grid-template-columns:repeat(2,minmax(0,1fr))}.list{grid-template-columns:1fr}}
        @media(max-width:600px){.wrap{padding:15px 12px 34px}.hero{padding:21px 17px;border-radius:19px;align-items:flex-start}.hero-tools{max-width:150px;gap:7px}.theme-label{display:none}.theme-picker{max-width:125px}.brand{gap:12px}.brand-mark{width:46px;height:46px;border-radius:14px;font-size:24px}h1{font-size:25px}.sub{font-size:12px}.live{padding:8px 10px;font-size:0}.live-dot{width:9px;height:9px}.section-heading{margin-top:22px}.stats{gap:8px}.stat{padding:12px;gap:10px;border-radius:14px}.stat-icon{width:36px;height:36px;flex-basis:36px;font-size:17px;border-radius:11px}.num{font-size:22px}.label{font-size:11px}.stat-detail{font-size:10px}.toolbar-wrap{padding:12px;margin-top:18px}.toolbar{grid-template-columns:1fr 1fr}.search{grid-column:1/-1}.entity{align-items:flex-start;flex-direction:column}.right{justify-content:flex-start}.device-controls{justify-content:flex-start}.state{font-size:10px}}
        .diagnostics-panel{margin:18px 0;padding:16px;background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:16px}.diagnostics-heading,.diagnostics-columns{display:flex;justify-content:space-between;gap:16px}.diagnostics-heading h2{margin:0;font-size:17px}.diagnostics-columns>div{flex:1;min-width:0}.diagnostics-columns h3{font-size:13px}.diagnostic-item{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-top:1px solid var(--divider-color);font-size:12px}.diagnostic-item span,.diagnostic-note{color:var(--secondary-text-color)}.diagnostic-note{font-size:12px}.family-toggle{border:1px solid rgba(255,255,255,.4);background:rgba(255,255,255,.15);color:white;border-radius:10px;padding:9px 12px;cursor:pointer}.family-mode .category-panel,.family-mode .energy-panel,.family-mode .stats,.family-mode .toolbar-wrap,.family-mode .diagnostics-panel{display:none!important}.family-mode .quick-panel{padding:22px}.family-mode .quick-panel button{min-height:48px;font-size:15px}.family-mode .entity button{min-height:44px;min-width:44px}.family-mode .note{display:none}@media(max-width:620px){.diagnostics-columns{display:block}.diagnostic-item{flex-direction:column}}
      
      .activity-panel{background:var(--card);border:1px solid var(--border);border-radius:18px;padding:18px;margin:16px 0;box-shadow:var(--shadow)}
      .activity-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:12px}
      .activity-item{display:flex;align-items:center;gap:12px;min-width:0;padding:10px 12px;border:1px solid var(--border);border-radius:12px;background:var(--surface)}
      .activity-time{flex:0 0 52px;font-weight:800;font-variant-numeric:tabular-nums;color:var(--primary-color)}
      .activity-time small,.activity-copy small{display:block;font-size:11px;color:var(--muted);font-weight:500;margin-top:3px}
      .activity-copy{min-width:0}.activity-copy strong{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px}
      @media(max-width:700px){.activity-list{grid-template-columns:1fr}.activity-panel{padding:14px}}

      .dashboard-customizer{margin:12px 0 16px;padding:14px 16px;background:var(--card);border:1px solid var(--border);border-radius:16px;box-shadow:var(--shadow)}
      .dashboard-customizer-head{display:flex;align-items:center;justify-content:space-between;gap:12px}
      .dashboard-customizer-head p{margin:4px 0 0;color:var(--muted);font-size:12px}
      .dashboard-customizer-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:12px}
      .dashboard-customizer-item{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 10px;border:1px solid var(--border);border-radius:10px;background:var(--surface);font-size:13px}
      .dashboard-customizer-actions{display:flex;gap:5px;align-items:center}
      .dashboard-customizer-actions button{border:1px solid var(--border);background:var(--card);color:var(--text);border-radius:7px;padding:5px 8px;cursor:pointer}
      .dashboard-customizer-actions button[aria-pressed=true]{background:var(--primary-color);color:white}
      .dashboard-customizer-footer{display:flex;justify-content:flex-end;margin-top:10px}
      .dashboard-customizer-footer button{border:0;background:transparent;color:var(--primary-color);font-weight:700;cursor:pointer}
      @media(max-width:700px){.dashboard-customizer-list{grid-template-columns:1fr}}
</style>
      <main class="wrap ${this._familyMode ? "family-mode" : ""}">
        <header class="hero"><div class="brand"><div class="brand-mark">⌂</div><div><h1>HaRemoteLab</h1><div class="sub">La tua casa, sotto controllo.</div></div></div><div class="hero-tools"><label class="theme-label" for="theme-picker">Colore dashboard</label><select id="theme-picker" class="theme-picker" aria-label="Scegli il colore della dashboard">${Object.entries(themes).map(([key, value]) => `<option value="${key}" ${this._theme === key ? "selected" : ""}>${value.label}</option>`).join("")}</select><button class="family-toggle" type="button" data-dashboard-manage>${this._manageDashboard ? "Chiudi personalizzazione" : "Personalizza plancia"}</button><button class="family-toggle" type="button" data-family-toggle>${this._familyMode ? "Modalità completa" : "Modalità famiglia / ospiti"}</button><div class="live"><span class="live-dot"></span> COLLEGATO A HOME ASSISTANT</div></div></header>
        ${this._manageDashboard ? `<section class="dashboard-customizer"><div class="dashboard-customizer-head"><div><strong>Personalizza la plancia</strong><p>Mostra o nascondi le sezioni e cambia il loro ordine. Le preferenze restano salvate in questo browser.</p></div><button class="category-manage" type="button" data-dashboard-reset>Ripristina</button></div><div class="dashboard-customizer-list">${[{id:"diagnostics",label:"Avvisi e manutenzione"},{id:"stats",label:"Panoramica della casa"},{id:"activity",label:"Attività recente"},{id:"favorites",label:"Accesso rapido"},{id:"categories",label:"Schede per categoria"},{id:"energy",label:"Energia e consumi"}].map((p)=>`<div class="dashboard-customizer-item"><span>${p.label}</span><span class="dashboard-customizer-actions"><button type="button" data-dashboard-move="${p.id}" data-direction="-1" aria-label="Sposta ${p.label} in alto">↑</button><button type="button" data-dashboard-move="${p.id}" data-direction="1" aria-label="Sposta ${p.label} in basso">↓</button><button type="button" data-dashboard-hide="${p.id}" aria-pressed="${!this._hiddenDashboardPanels.has(p.id)}">${this._hiddenDashboardPanels.has(p.id) ? "Mostra" : "Visibile"}</button></span></div>`).join("")}</div><div class="dashboard-customizer-footer"><button type="button" data-dashboard-done>Fine</button></div></section>` : ""}
        <section class="diagnostics-panel" data-dashboard-panel="diagnostics"><div class="diagnostics-heading"><h2>Avvisi e manutenzione</h2><span>${unavailableCount + updateItems.length} segnalazioni</span></div><div class="diagnostics-columns"><div><h3>Entità da verificare</h3>${diagnosticCards || "<p>Nessuna entità non disponibile o sconosciuta.</p>"}</div><div><h3>Aggiornamenti</h3>${updateCards || "<p>Nessun aggiornamento segnalato da Home Assistant.</p>"}</div></div><p class="diagnostic-note">Gli stati anomali richiedono una verifica: non indicano da soli la causa. Gli aggiornamenti sono mostrati se esposti da Home Assistant.</p></section>
        <div class="section-heading"><h2>Panoramica della casa</h2><span>${states.length} entità monitorate</span></div>
        <section class="stats" data-dashboard-panel="stats">
          <div class="stat"><div class="stat-icon">⌘</div><div class="stat-copy"><div class="num">${states.length}</div><div class="label">Entità disponibili</div><div class="stat-detail">Dispositivi e sensori</div></div></div>
          <div class="stat"><div class="stat-icon">⌂</div><div class="stat-copy"><div class="num">${areas.length}</div><div class="label">Aree configurate</div><div class="stat-detail">Stanze della casa</div></div></div>
          <div class="stat"><div class="stat-icon">💡</div><div class="stat-copy"><div class="num">${activeLights}</div><div class="label">Luci accese</div><div class="stat-detail">In questo momento</div></div></div>
          <div class="stat"><div class="stat-icon">🔌</div><div class="stat-copy"><div class="num">${activeSwitches}</div><div class="label">Interruttori attivi</div><div class="stat-detail">Switch e helper</div></div></div>
          <div class="stat"><div class="stat-icon">⚠️</div><div class="stat-copy"><div class="num">${unavailableCount}</div><div class="label">Non disponibili</div><div class="stat-detail">Entità da verificare</div></div></div>
          <div class="stat"><div class="stat-icon">★</div><div class="stat-copy"><div class="num">${favoriteCount}</div><div class="label">Preferiti</div><div class="stat-detail">${filtered.length} risultati filtrati</div></div></div>
          <button class="stat stat-action ${this._lowBatteryOnly ? "active" : ""}" type="button" data-low-battery aria-pressed="${this._lowBatteryOnly}"><div class="stat-icon">🔋</div><div class="stat-copy"><div class="num">${lowBatteryCount}</div><div class="label">Batterie scariche</div><div class="stat-detail">Mostra sensori al 20% o meno</div></div></button>
        </section>
        <section class="activity-panel" data-dashboard-panel="activity" aria-label="Attività recente"><div class="quick-heading"><div><h2>Attività recente</h2><p>Ultimi cambiamenti registrati da Home Assistant nelle 24 ore.</p></div><span class="energy-count">${recentItems.length} eventi</span></div><div class="activity-list">${recentCards || '<p class="energy-empty">Nessuna variazione registrata nelle ultime 24 ore.</p>'}</div></section>
        <section class="quick-panel" data-dashboard-panel="favorites"><div class="quick-heading"><div><h2>Accesso rapido</h2><p>I tuoi dispositivi preferiti, organizzati nell’ordine che preferisci.</p></div><div class="quick-heading-actions"><span class="energy-count">${favoriteItems.length} preferiti</span><button class="category-manage" type="button" data-favorite-manage>${this._manageFavorites ? "Fine" : "Organizza"}</button></div></div><div class="quick-list">${visibleFavoriteItems.length ? visibleFavoriteItems.map((item) => renderEntity(item) + (this._manageFavorites ? '<div class="favorite-actions"><button type="button" data-favorite-move="' + esc(item.entity_id) + '" data-direction="-1">↑</button><button type="button" data-favorite-move="' + esc(item.entity_id) + '" data-direction="1">↓</button><button type="button" data-favorite-hide="' + esc(item.entity_id) + '">' + (this._hiddenFavorites.has(item.entity_id) ? "Mostra" : "Nascondi") + '</button></div>' : '')).join("") : '<p class="energy-empty">Non hai preferiti visibili. Aggiungili con ☆ oppure usa Organizza per ripristinarli.</p>'}</div></section>
        <section class="category-panel" data-dashboard-panel="categories"><div class="quick-heading"><div><h2>Schede per categoria</h2><p>Apri una categoria per filtrare i dispositivi. Puoi personalizzare visibilità e ordine delle schede.</p></div><button class="category-manage" type="button" data-category-manage>${this._manageCategories ? "Fine" : "Personalizza"}</button></div><div class="category-grid">${categoryItems || '<p class="energy-empty">Nessuna categoria visibile. Usa Personalizza per ripristinarle.</p>'}</div></section>
        <section class="energy-panel" data-dashboard-panel="energy" aria-label="Energia e potenza">
          <div class="energy-heading"><div><h2>Energia e consumi</h2><p>Valori letti direttamente dai sensori di Home Assistant</p></div><span class="energy-count">${energyEntities.length} sensori</span></div>
          <div class="energy-grid">${energyCards || '<p class="energy-empty">Non ho trovato sensori energia o potenza riconoscibili. Aggiungi o configura sensori con unità Wh, kWh, W o kW in Home Assistant.</p>'}</div>
          ${energyEntities.length > 8 ? '<p class="energy-note">Mostrati i primi 8 sensori. Per l’elenco completo usa la ricerca e il filtro Sensori.</p>' : '<p class="energy-note">I valori sono mostrati singolarmente: non vengono sommati, per evitare doppi conteggi tra sensori cumulativi e istantanei.</p>'}
        </section>
        <div class="toolbar-wrap"><div class="toolbar-title">Dispositivi e stanze</div><div class="toolbar">
          <input class="search" type="search" placeholder="Cerca per nome, entità o stanza…" value="${esc(this._filter)}" aria-label="Cerca entità">
          <select class="domain-filter" aria-label="Filtra per tipo di entità">
            <option value="all" ${this._domainFilter === "all" ? "selected" : ""}>Tutti i tipi</option>
            <option value="controllable" ${this._domainFilter === "controllable" ? "selected" : ""}>Solo controllabili</option>
            ${[...domains].sort((a, b) => (domainLabels[a] || a).localeCompare(domainLabels[b] || b)).map((domain) => `<option value="${esc(domain)}" ${this._domainFilter === domain ? "selected" : ""}>${esc(domainLabels[domain] || domain.replaceAll("_", " "))}</option>`).join("")}
          </select>
          <button class="favorites-toggle ${this._favoritesOnly ? "active" : ""}" type="button" aria-pressed="${this._favoritesOnly}">★ Preferiti</button>
          <label class="availability-toggle"><input type="checkbox" class="show-unavailable" ${this._showUnavailable ? "checked" : ""}> Mostra non disponibili</label>
          <select class="filter" aria-label="Filtra per stanza">
            <option value="all" ${this._areaFilter === "all" ? "selected" : ""}>Tutte le stanze</option>
            ${areaOptions}
            <option value="unassigned" ${this._areaFilter === "unassigned" ? "selected" : ""}>Non assegnate</option>
          </select>
        </div></div>
        <section class="room-overview" aria-label="Riepilogo stanze">${roomOverviewCards}</section><nav class="rooms-nav" aria-label="Accesso rapido alle stanze">${roomShortcuts}${unassignedShortcut}</nav>
        ${roomDomainNav}<div class="message" role="status" aria-live="polite">${esc(this._actionMessage)}</div>
        ${this._areaFilter !== "all" ? `<button class="back-dashboard" type="button" data-back-dashboard>← Tutte le stanze</button><div class="section-heading"><h2>${esc(areas.find((a) => a.area_id === this._areaFilter)?.name || "Non assegnate")}</h2><span>${filtered.length} dispositivi in questa stanza</span></div>` : ""}
        ${groups.size ? [...groups.entries()].map(([areaName, items]) => `
          <section class="area"><button class="area-title" type="button" data-area-toggle="${esc(areaName)}" aria-expanded="${!this._collapsedAreas.has(areaName)}"><span class="area-name"><span class="room-icon">⌂</span><span class="chevron">›</span><span>${esc(areaName)}</span></span><span class="count">${items.length} entità</span></button>
            ${this._collapsedAreas.has(areaName) ? "" : `<div class="list">${this._areaFilter !== "all" ? [...new Set(items.map((item) => item.entity_id.split(".")[0]))].sort().map((domain) => `<div class="category-group"><h3>${esc(domainLabels[domain] || domain.replaceAll("_", " "))}</h3>${items.filter((item) => item.entity_id.startsWith(domain + ".")).map(renderEntity).join("")}</div>`).join("") : items.map(renderEntity).join("")}</div>`}
          </section>`).join("") : '<div class="empty">Nessuna entità trovata. Puoi assegnare le entità alle stanze in Home Assistant.</div>'}
        ${filtered.length > 150 ? '<p class="note">Mostrate le prime 150 entità. Usa la ricerca o il filtro per restringere i risultati.</p>' : ""}
        <p class="note">Le stanze e le assegnazioni provengono da Home Assistant. Comandi per luci, interruttori, helper, ventilatori, umidificatori, lettori multimediali, aspirapolvere robot, clima e coperture.</p>
      </main>`;

    const dashboardPanels = ["diagnostics", "stats", "activity", "favorites", "categories", "energy"];
    const saveDashboardPrefs = () => {
      try {
        localStorage.setItem("haremotelab-dashboard-order", JSON.stringify(this._dashboardOrder));
        localStorage.setItem("haremotelab-dashboard-hidden", JSON.stringify([...this._hiddenDashboardPanels]));
      } catch (_) {}
    };
    const orderedPanels = [...dashboardPanels].sort((a,b) => {
      const ai=this._dashboardOrder.indexOf(a), bi=this._dashboardOrder.indexOf(b);
      if(ai<0 && bi<0) return dashboardPanels.indexOf(a)-dashboardPanels.indexOf(b);
      if(ai<0) return 1; if(bi<0) return -1; return ai-bi;
    });
    const main = this.shadowRoot.querySelector("main");
    orderedPanels.forEach((id) => {
      const panel=this.shadowRoot.querySelector('[data-dashboard-panel="'+id+'"]');
      if(!panel) return;
      panel.hidden=this._hiddenDashboardPanels.has(id);
      main.insertBefore(panel, this.shadowRoot.querySelector(".toolbar-wrap"));
    });
    this.shadowRoot.querySelector("[data-dashboard-manage]")?.addEventListener("click",()=>{this._manageDashboard=!this._manageDashboard;this.render();});
    this.shadowRoot.querySelector("[data-dashboard-done]")?.addEventListener("click",()=>{this._manageDashboard=false;this.render();});
    this.shadowRoot.querySelector("[data-dashboard-reset]")?.addEventListener("click",()=>{this._dashboardOrder=[];this._hiddenDashboardPanels.clear();saveDashboardPrefs();this.render();});
    this.shadowRoot.querySelectorAll("[data-dashboard-hide]").forEach((button)=>button.addEventListener("click",()=>{
      const id=button.dataset.dashboardHide;
      if(this._hiddenDashboardPanels.has(id)) this._hiddenDashboardPanels.delete(id); else this._hiddenDashboardPanels.add(id);
      saveDashboardPrefs();this.render();
    }));
    this.shadowRoot.querySelectorAll("[data-dashboard-move]").forEach((button)=>button.addEventListener("click",()=>{
      const order=[...orderedPanels], index=order.indexOf(button.dataset.dashboardMove), next=index+Number(button.dataset.direction);
      if(next<0||next>=order.length)return;
      [order[index],order[next]]=[order[next],order[index]];
      this._dashboardOrder=order;saveDashboardPrefs();this.render();
    }));
    this.shadowRoot.querySelector("[data-family-toggle]")?.addEventListener("click", () => { this._familyMode = !this._familyMode; try { localStorage.setItem("haremotelab-family-mode", String(this._familyMode)); } catch (_) {} this.render(); });
    this.shadowRoot.querySelector("#theme-picker").addEventListener("change", (event) => {
      this._theme = event.target.value;
      try { localStorage.setItem("haremodelab-theme", this._theme); } catch (_) { /* storage non disponibile */ }
      this.render();
    });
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
    this.shadowRoot.querySelector("button[data-back-dashboard]")?.addEventListener("click", () => { this._areaFilter = "all"; this._roomDomainFilter = "all"; this._domainFilter = "all"; this._favoritesOnly = false; this._filter = ""; this.render(); });
    this.shadowRoot.querySelectorAll("button[data-room-card]").forEach((button) => {
      button.addEventListener("click", () => { this._areaFilter = button.dataset.roomCard; this.render(); });
    });
    this.shadowRoot.querySelectorAll("button[data-room-shortcut]").forEach((button) => {
      button.addEventListener("click", () => {
        this._areaFilter = button.dataset.roomShortcut;
        this.render();
      });
    });
    this.shadowRoot.querySelectorAll("button[data-room-domain]").forEach((button) => { button.addEventListener("click", () => { this._roomDomainFilter = button.dataset.roomDomain; this.render(); }); });
    this.shadowRoot.querySelector(".show-unavailable").addEventListener("change", (event) => {
      this._showUnavailable = event.target.checked;
      try { localStorage.setItem("haremotelab-show-unavailable", String(this._showUnavailable)); } catch (_) { /* storage non disponibile */ }
      this.render();
    });
    this.shadowRoot.querySelector("[data-low-battery]").addEventListener("click", () => { this._lowBatteryOnly = !this._lowBatteryOnly; if (this._lowBatteryOnly) { this._areaFilter = "all"; this._roomDomainFilter = "all"; this._domainFilter = "all"; this._favoritesOnly = false; this._filter = ""; } this.render(); });
    this.shadowRoot.querySelector(".favorites-toggle").addEventListener("click", () => {
      this._favoritesOnly = !this._favoritesOnly;
      this.render();
    });
    this.shadowRoot.querySelector("[data-category-manage]")?.addEventListener("click", () => { this._manageCategories = !this._manageCategories; this.render(); });
    this.shadowRoot.querySelector("[data-favorite-manage]")?.addEventListener("click", () => { this._manageFavorites = !this._manageFavorites; this.render(); });
    this.shadowRoot.querySelectorAll("button[data-favorite-hide]").forEach((button) => button.addEventListener("click", () => {
      const id = button.dataset.favoriteHide;
      if (this._hiddenFavorites.has(id)) this._hiddenFavorites.delete(id); else this._hiddenFavorites.add(id);
      try { localStorage.setItem("haremotelab-hidden-favorites", JSON.stringify([...this._hiddenFavorites])); } catch (_) {}
      this.render();
    }));
    this.shadowRoot.querySelectorAll("button[data-favorite-move]").forEach((button) => button.addEventListener("click", () => {
      const order = favoriteItems.map((item) => item.entity_id);
      const index = order.indexOf(button.dataset.favoriteMove);
      const next = index + Number(button.dataset.direction);
      if (next < 0 || next >= order.length) return;
      const tmp = order[index]; order[index] = order[next]; order[next] = tmp;
      this._favoriteOrder = order;
      try { localStorage.setItem("haremotelab-favorite-order", JSON.stringify(order)); } catch (_) {}
      this.render();
    }));
    this.shadowRoot.querySelectorAll("button[data-category-hide]").forEach((button) => button.addEventListener("click", () => {
      const domain = button.dataset.categoryHide;
      if (this._hiddenCategories.has(domain)) this._hiddenCategories.delete(domain); else this._hiddenCategories.add(domain);
      try { localStorage.setItem("haremotelab-hidden-categories", JSON.stringify([...this._hiddenCategories])); } catch (_) {}
      this.render();
    }));
    this.shadowRoot.querySelectorAll("button[data-category-move]").forEach((button) => button.addEventListener("click", () => {
      const domain = button.dataset.categoryMove;
      const order = [...categoryList];
      const index = order.indexOf(domain), next = index + Number(button.dataset.direction);
      if (next < 0 || next >= order.length) return;
      [order[index], order[next]] = [order[next], order[index]];
      this._categoryOrder = order;
      try { localStorage.setItem("haremotelab-category-order", JSON.stringify(order)); } catch (_) {}
      this.render();
    }));
    this.shadowRoot.querySelectorAll("button[data-category]").forEach((button) => {
      button.addEventListener("click", () => { this._domainFilter = button.dataset.category; this._favoritesOnly = false; this._areaFilter = "all"; this.render(); });
    });
    this.shadowRoot.querySelectorAll("select[data-icon-entity]").forEach((picker) => picker.addEventListener("change", (event) => {
      this._entityIcons[event.target.dataset.iconEntity] = event.target.value;
      try { localStorage.setItem("haremotelab-entity-icons", JSON.stringify(this._entityIcons)); } catch (_) {}
      this.render();
    }));
    this.shadowRoot.querySelectorAll("button[data-rename]").forEach((button) => {
      button.addEventListener("click", async () => {
        const entityId = button.dataset.rename;
        const current = this._hass.states[entityId]?.attributes?.friendly_name || entityId;
        const next = window.prompt("Nuovo nome per il dispositivo:", current);
        if (!next || !next.trim() || next.trim() === current) return;
        try {
          await this._hass.callWS({ type: "config/entity_registry/update", entity_id: entityId, name: next.trim() });
          this._actionMessage = "Nome aggiornato in Home Assistant.";
        } catch (error) {
          this._actionMessage = "Rinomina non riuscita: " + (error?.message || "verifica i permessi o il supporto dell'entità");
        }
        this.render();
      });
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
    this.shadowRoot.querySelectorAll("input[data-fan-entity]").forEach((input) => {
      input.addEventListener("change", () => this._setFanPercentage(input.dataset.fanEntity, Number(input.value)));
    });
    this.shadowRoot.querySelectorAll("input[data-numeric-entity]").forEach((input) => {
      input.addEventListener("change", () => this._setNumericValue(input.dataset.numericEntity, input.dataset.numericDomain, Number(input.value)));
    });
    this.shadowRoot.querySelectorAll("select[data-option-entity]").forEach((select) => {
      select.addEventListener("change", () => this._setOption(select.dataset.optionEntity, select.dataset.optionDomain, select.value));
    });
    this.shadowRoot.querySelectorAll("button[data-energy-history]").forEach((button) => { button.addEventListener("click", () => this._loadEnergyHistory(button.dataset.energyHistory)); });
    this.shadowRoot.querySelectorAll("button[data-media-entity]").forEach((button) => {
      button.addEventListener("click", () => this._mediaControl(button.dataset.mediaEntity, button.dataset.mediaService, button.dataset.mediaMuted !== undefined ? { is_volume_muted: button.dataset.mediaMuted === "true" } : {}));
    });
    this.shadowRoot.querySelectorAll("input[data-volume-entity]").forEach((input) => {
      input.addEventListener("change", () => this._setMediaVolume(input.dataset.volumeEntity, Number(input.value)));
    });
    this.shadowRoot.querySelectorAll("select[data-humidifier-entity]").forEach((select) => {
      select.addEventListener("change", () => this._setHumidifierMode(select.dataset.humidifierEntity, select.value));
    });
    this.shadowRoot.querySelectorAll("input[data-humidity-entity]").forEach((input) => {
      input.addEventListener("change", () => this._setHumidifierHumidity(input.dataset.humidityEntity, Number(input.value)));
    });
    this.shadowRoot.querySelectorAll("input[data-brightness-entity]").forEach((input) => {
      input.addEventListener("change", () => this._setBrightness(input.dataset.brightnessEntity, Number(input.value)));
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
