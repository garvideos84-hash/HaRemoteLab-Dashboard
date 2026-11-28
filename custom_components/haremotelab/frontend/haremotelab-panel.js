class HaremoteLabPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._filter = "";
    this._actionMessage = "";
    this._busy = new Set();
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

  render() {
    if (!this._hass) return;
    const states = Object.values(this._hass.states || {});
    const query = this._filter.trim().toLowerCase();
    const filtered = states
      .filter((item) => {
        const name = item.attributes?.friendly_name || item.entity_id;
        return !query || item.entity_id.toLowerCase().includes(query) ||
          String(name).toLowerCase().includes(query) ||
          item.entity_id.split(".")[0].includes(query);
      })
      .sort((a, b) => a.entity_id.localeCompare(b.entity_id));
    const domains = new Set(states.map((item) => item.entity_id.split(".")[0]));
    const shown = filtered.slice(0, 100);
    const controllable = new Set(["light", "switch", "input_boolean"]);
    const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);

    this.shadowRoot.innerHTML = `
      <style>
        :host { display:block; color:var(--primary-text-color); background:var(--primary-background-color); min-height:100%; }
        * { box-sizing:border-box; }
        .wrap { max-width:1180px; margin:0 auto; padding:28px 22px 48px; }
        header { display:flex; justify-content:space-between; align-items:center; gap:16px; flex-wrap:wrap; margin-bottom:22px; }
        h1 { margin:0; font-size:clamp(25px,4vw,34px); font-weight:650; }
        .sub { color:var(--secondary-text-color); margin-top:6px; }
        .stats { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:12px; margin:20px 0; }
        .stat,.entity,.search { background:var(--card-background-color); border:1px solid var(--divider-color); border-radius:14px; }
        .stat { padding:17px; } .num { font-size:26px; font-weight:700; } .label { color:var(--secondary-text-color); font-size:13px; margin-top:4px; }
        .search { width:100%; padding:13px 15px; color:var(--primary-text-color); font:inherit; outline:none; }
        .list { display:grid; gap:9px; margin-top:14px; }
        .entity { padding:13px 15px; display:flex; justify-content:space-between; gap:14px; align-items:center; }
        .name { font-weight:600; overflow-wrap:anywhere; } .id { color:var(--secondary-text-color); font-size:12px; margin-top:4px; }
        .right { display:flex; align-items:center; gap:8px; flex-wrap:wrap; justify-content:flex-end; }
        .state { background:var(--secondary-background-color); border-radius:999px; padding:6px 10px; font-size:13px; white-space:nowrap; }
        button { border:0; border-radius:10px; padding:8px 13px; font:inherit; font-size:13px; font-weight:600; color:var(--text-primary-color, var(--primary-text-color)); background:var(--primary-color); cursor:pointer; }
        button[disabled] { opacity:.55; cursor:wait; }
        .empty { color:var(--secondary-text-color); padding:22px 4px; }
        .note { color:var(--secondary-text-color); font-size:12px; margin-top:16px; }
        .message { margin:12px 0; color:var(--secondary-text-color); font-size:13px; min-height:18px; }
        @media(max-width:600px) { .wrap{padding:20px 14px 36px}.stats{gap:8px}.stat{padding:12px}.num{font-size:21px}.entity{align-items:flex-start; flex-direction:column}.right{justify-content:flex-start}.state{font-size:12px} }
      </style>
      <main class="wrap">
        <header><div><h1>HaremoteLab</h1><div class="sub">La tua casa, sotto controllo.</div></div></header>
        <section class="stats">
          <div class="stat"><div class="num">${states.length}</div><div class="label">Entità disponibili</div></div>
          <div class="stat"><div class="num">${domains.size}</div><div class="label">Categorie</div></div>
          <div class="stat"><div class="num">${filtered.length}</div><div class="label">Risultati</div></div>
        </section>
        <input class="search" type="search" placeholder="Cerca per nome, entità o categoria…" value="${esc(this._filter)}" aria-label="Cerca entità">
        <div class="message" role="status" aria-live="polite">${esc(this._actionMessage)}</div>
        <section class="list">
          ${shown.length ? shown.map((item) => {
            const name = item.attributes?.friendly_name || item.entity_id;
            const unit = item.attributes?.unit_of_measurement || "";
            const domain = item.entity_id.split(".")[0];
            const canControl = controllable.has(domain) && ["on", "off"].includes(item.state);
            const service = item.state === "on" ? "turn_off" : "turn_on";
            const busy = this._busy.has(item.entity_id);
            return `<article class="entity"><div><div class="name">${esc(name)}</div><div class="id">${esc(item.entity_id)}</div></div><div class="right"><div class="state">${esc(item.state)} ${esc(unit)}</div>${canControl ? `<button data-entity="${esc(item.entity_id)}" data-domain="${esc(domain)}" data-service="${service}" ${busy ? "disabled" : ""}>${busy ? "Attendi…" : (item.state === "on" ? "Spegni" : "Accendi")}</button>` : ""}</div></article>`;
          }).join("") : '<div class="empty">Nessuna entità corrisponde alla ricerca.</div>'}
        </section>
        ${filtered.length > 100 ? '<p class="note">Mostrate le prime 100 entità. Usa la ricerca per restringere i risultati.</p>' : ""}
        <p class="note">I comandi sono disponibili per luci, interruttori e helper. Home Assistant gestisce autorizzazioni ed esecuzione.</p>
      </main>`;
    const search = this.shadowRoot.querySelector("input");
    search.addEventListener("input", (event) => {
      this._filter = event.target.value;
      const cursor = event.target.selectionStart;
      this.render();
      const next = this.shadowRoot.querySelector("input");
      next.focus();
      next.setSelectionRange(cursor, cursor);
    });
    this.shadowRoot.querySelectorAll("button[data-entity]").forEach((button) => {
      button.addEventListener("click", () => {
        this._control(button.dataset.entity, button.dataset.domain, button.dataset.service);
      });
    });
  }
}
if (!customElements.get("haremotelab-panel")) {
  customElements.define("haremotelab-panel", HaremoteLabPanel);
}
