class HaremoteLabPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._filter = "";
  }

  set hass(hass) {
    this._hass = hass;
    this.render();
  }

  set narrow(value) {
    this._narrow = value;
    this.render();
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
        .state { background:var(--secondary-background-color); border-radius:999px; padding:6px 10px; font-size:13px; white-space:nowrap; }
        .empty { color:var(--secondary-text-color); padding:22px 4px; }
        .note { color:var(--secondary-text-color); font-size:12px; margin-top:16px; }
        @media(max-width:600px) { .wrap{padding:20px 14px 36px}.stats{gap:8px}.stat{padding:12px}.num{font-size:21px}.entity{align-items:flex-start}.state{font-size:12px} }
      </style>
      <main class="wrap">
        <header><div><h1>HaremoteLab</h1><div class="sub">La tua casa, sotto controllo.</div></div></header>
        <section class="stats">
          <div class="stat"><div class="num">${states.length}</div><div class="label">Entità disponibili</div></div>
          <div class="stat"><div class="num">${domains.size}</div><div class="label">Categorie</div></div>
          <div class="stat"><div class="num">${filtered.length}</div><div class="label">Risultati</div></div>
        </section>
        <input class="search" type="search" placeholder="Cerca per nome, entità o categoria…" value="${esc(this._filter)}" aria-label="Cerca entità">
        <section class="list">
          ${shown.length ? shown.map((item) => {
            const name = item.attributes?.friendly_name || item.entity_id;
            const unit = item.attributes?.unit_of_measurement || "";
            return `<article class="entity"><div><div class="name">${esc(name)}</div><div class="id">${esc(item.entity_id)}</div></div><div class="state">${esc(item.state)} ${esc(unit)}</div></article>`;
          }).join("") : '<div class="empty">Nessuna entità corrisponde alla ricerca.</div>'}
        </section>
        ${filtered.length > 100 ? '<p class="note">Mostrate le prime 100 entità. Usa la ricerca per restringere i risultati.</p>' : ""}
        <p class="note">Prima versione di anteprima: consultazione in sola lettura. Nessun dispositivo viene comandato da questa schermata.</p>
      </main>`;
    this.shadowRoot.querySelector("input").addEventListener("input", (event) => {
      this._filter = event.target.value;
      const cursor = event.target.selectionStart;
      this.render();
      const input = this.shadowRoot.querySelector("input");
      input.focus();
      input.setSelectionRange(cursor, cursor);
    });
  }
}
if (!customElements.get("haremotelab-panel")) {
  customElements.define("haremotelab-panel", HaremoteLabPanel);
}
