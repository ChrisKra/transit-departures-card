/**
 * Transit Departures Card
 * A Home Assistant Lovelace card that shows the next departures (S-Bahn,
 * U-Bahn, tram, bus, ...) of a departures sensor with coloured line badges
 * and an optional "leave in X min" hint based on your walking time.
 */

const CARD_VERSION = "1.1.0";

/**
 * Badge colours. Lookup order for a departure:
 *   1. `line_colors` from the card config (e.g. { s6: "#00975F", "54": "#00586A" })
 *   2. LINE_COLORS below, by line key (e.g. "s6", "u3")
 *   3. PRODUCT_COLORS, by product (sbahn, ubahn, tram, bus, ...)
 *   4. DEFAULT_COLOR
 * Values are either "#bg" or { bg, fg }.
 */
const LINE_COLORS = {
  // Munich S-Bahn
  s1: "#19BBE7", s2: "#78B82C", s3: "#961B81", s4: "#E30614", s5: "#00517F",
  s6: "#00975F", s7: "#943226", s8: { bg: "#F0AB00", fg: "#000" }, s20: "#EA516D",
  // Munich U-Bahn
  u1: "#52822F", u2: "#C20831", u3: "#EC6726", u4: "#00A984",
  u5: "#BC7A00", u6: "#0065AE", u7: "#52822F", u8: "#C20831",
};

const PRODUCT_COLORS = {
  sbahn: "#408335",
  ubahn: "#0065AE",
  tram: "#E30613",
  bus: "#00586A",
  regional: "#7B7B7B",
};

const DEFAULT_COLOR = "#7B7B7B";

/** Map the first token of the `train` string to a product type. */
const PRODUCT_PREFIXES = [
  [/^s(-?bahn)?$/i, "sbahn"],
  [/^u(-?bahn)?$/i, "ubahn"],
  [/^(str|tram|strab|strb)$/i, "tram"],
  [/^(bus|metrobus|stadtbus|expressbus|nachtbus|n)$/i, "bus"],
  [/^(re|rb|ire|ic|ice|ec|bay|brb|alx|ag)$/i, "regional"],
];

function detectProduct(train, label) {
  const first = (train || "").trim().split(/\s+/)[0] || "";
  for (const [re, type] of PRODUCT_PREFIXES) if (re.test(first)) return type;
  const m = String(label).match(/^([a-z]+)\d/i);
  if (m) for (const [re, type] of PRODUCT_PREFIXES) if (re.test(m[1])) return type;
  return undefined;
}

/** Line label + colour for one departure. */
function resolveLine(d, overrides) {
  const raw = (d.train || "").trim();
  const label = raw.split(/\s+/).pop() || (d.trainNumber ?? "");
  const key = String(label).toLowerCase().replace(/[^a-z0-9]/g, "");
  const product = detectProduct(raw, label);
  const pick = overrides?.[key] ?? overrides?.[label] ?? LINE_COLORS[key]
    ?? (product && (overrides?.[product] ?? PRODUCT_COLORS[product])) ?? DEFAULT_COLOR;
  const c = typeof pick === "string" ? { bg: pick } : pick;
  return { label, key, product, bg: c.bg, fg: c.fg || "#fff" };
}

const STYLES = `
  :host { display: block; }
  ha-card {
    padding: 12px 16px;
    box-sizing: border-box;
    overflow: hidden;
    height: 100%;
  }
  ha-card.clickable { cursor: pointer; }
  #container {
    display: grid;
    width: 100%;
    text-align: center;
    align-items: center;
    grid-template-areas: "n go_in" "content content";
    grid-template-columns: minmax(0, 1fr) auto;
    column-gap: 8px;
  }
  #name {
    grid-area: n;
    justify-self: start;
    font-size: 14px;
    padding-bottom: 12px;
    font-weight: 500;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    max-width: 100%;
  }
  #go_in {
    grid-area: go_in;
    justify-self: right;
    font-size: 14px;
    padding-bottom: 12px;
    font-weight: 500;
    white-space: nowrap;
  }
  #go_in ha-icon { --mdc-icon-size: 16px; width: 16px; height: 16px; vertical-align: text-bottom; }
  #content { grid-area: content; justify-self: stretch; }

  .wrap { width: 100%; }
  /* One shared grid for all rows: the minutes column is exactly as wide as the widest time. */
  .list { display: grid; grid-template-columns: 32px minmax(0, 1fr) max-content; align-items: center; column-gap: 12px; row-gap: 6px; }
  .row { display: contents; }
  .badge { height: 22px; min-width: 30px; border-radius: 999px; display: inline-flex; align-items: center; justify-content: center; font-weight: 700; font-size: 12px; color: #fff; }
  .dest { font-size: 14px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; opacity: 0.95; justify-self: start; text-align: left; max-width: 100%; }
  .mins { text-align: right; font-size: 14px; font-weight: 500; white-space: nowrap; }
  .empty { opacity: 0.7; font-size: 14px; padding: 6px 2px 2px; }
  .row.cancelled > * { opacity: 0.45; text-decoration: line-through; }
`;

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/**
 * Normalise the raw departures list: drop past departures, de-duplicate, limit.
 * `offset` minutes are added to every departure time (negative = earlier).
 */
function prepareDepartures(raw, limit, offset) {
  const now = Date.now();
  return (raw || [])
    .map((d) => ({ ...d, _mins: ((((d.departure_timestamp * 1000 - now) / 60000) + offset + 1440) % 1440) }))
    .filter((d) => !(d._mins > 1000 && d._mins < 1440))
    .filter((d, i, a) => i === a.findIndex((x) => x.destination === d.destination && Math.round(x._mins) === Math.round(d._mins)))
    .slice(0, limit);
}

class TransitDeparturesCard extends HTMLElement {
  static getStubConfig(hass) {
    const entity = Object.keys(hass?.states || {}).find(
      (e) => e.startsWith("sensor.") && Array.isArray(hass.states[e].attributes?.next_departures)
    );
    return { entity: entity || "", walk_minutes: 0, num_departures: 4 };
  }

  static getConfigElement() {
    return document.createElement("transit-departures-card-editor");
  }

  setConfig(config) {
    if (!config || !config.entity) throw new Error("You need to define an entity");
    this._config = { ...config };
    this._lastAttrs = undefined;
    if (!this.shadowRoot) {
      this.attachShadow({ mode: "open" });
      this.shadowRoot.innerHTML = `
        <style>${STYLES}</style>
        <ha-card>
          <div id="container">
            <div id="name"></div>
            <div id="go_in"></div>
            <div id="content"></div>
          </div>
        </ha-card>`;
      this.shadowRoot.querySelector("ha-card").addEventListener("click", () => this._handleTap());
    }
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    const st = hass.states[this._config?.entity];
    // Only re-render when the entity actually changed (the minute timer handles the clock).
    if (st !== this._lastState) {
      this._lastState = st;
      this._render();
    }
  }

  connectedCallback() {
    this._render();
    this._scheduleTick();
  }

  disconnectedCallback() {
    clearTimeout(this._timer);
    this._timer = undefined;
  }

  // Re-render at the start of every minute (replaces `triggers_update: sensor.time`).
  _scheduleTick() {
    clearTimeout(this._timer);
    const delay = 60000 - (Date.now() % 60000) + 50;
    this._timer = setTimeout(() => {
      this._render();
      this._scheduleTick();
    }, delay);
  }

  _handleTap() {
    const url = this._config?.url;
    if (url) window.open(url);
  }

  getCardSize() {
    return 1 + (this._config?.num_departures || 4);
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6 };
  }

  _render() {
    if (!this.shadowRoot || !this._config) return;
    const root = this.shadowRoot;
    const card = root.querySelector("ha-card");
    card.classList.toggle("clickable", !!this._config.url);

    const st = this._hass?.states[this._config.entity];
    const attrs = st?.attributes || {};

    root.getElementById("name").textContent = this._config.title || attrs.station || "Departures";
    root.getElementById("go_in").innerHTML = this._renderGoIn(attrs.next_departures);
    root.getElementById("content").innerHTML = this._renderContent(attrs.next_departures);
  }

  /** Minutes added to every departure time; negative values subtract (default 0). */
  _timeOffset() {
    const raw = this._config.time_offset;
    const v = Number(raw);
    return raw == null || raw === "" || !Number.isFinite(v) ? 0 : v;
  }

  _renderGoIn(raw) {
    const WALK_MIN = Number(this._config.walk_minutes);
    if (!WALK_MIN || WALK_MIN <= 0) return "";
    if (!raw || raw.length === 0) return "";

    const offset = this._timeOffset();
    const deps = prepareDepartures(raw, 4, offset);
    const now = Date.now();

    const candidate = deps
      .filter((d) => !(d.isCancelled ?? 0))
      .map((d) => ({ d, minsToDep: Math.round((d.departure_timestamp * 1000 - now) / 60000) + offset }))
      .filter((x) => x.minsToDep >= WALK_MIN)
      .sort((a, b) => a.minsToDep - b.minsToDep)[0];

    if (!candidate) return "";

    const leaveIn = candidate.minsToDep - WALK_MIN;
    const leaveText = leaveIn <= 1 ? "now" : `${leaveIn} min`;
    return `<ha-icon icon="mdi:walk"></ha-icon> ${leaveText}`;
  }

  _renderContent(raw) {
    if (!raw || raw.length === 0) {
      return `<div class="wrap"><div class="empty">No departures</div></div>`;
    }

    const deps = prepareDepartures(raw, Number(this._config.num_departures) || 4, this._timeOffset());

    const rows = deps
      .map((d) => {
        const line = resolveLine(d, this._config.line_colors);
        const mins = Math.max(0, Math.round(d._mins));
        const cancelled = (d.isCancelled ?? 0) ? " cancelled" : "";
        const delayed = (d.delayDeparture ?? 0) > 0 || (d.delayArrival ?? 0) > 0 ? " delayed" : "";
        const dest = esc(d.destination);
        return `
          <div class="row${cancelled}${delayed}">
            <div class="badge l-${line.key}${line.product ? " p-" + line.product : ""}" style="background:${esc(line.bg)};color:${esc(line.fg)}">${esc(line.label)}</div>
            <div class="dest" title="${dest}">${dest}</div>
            <div class="mins">${mins > 0 ? mins + " min" : "now"}</div>
          </div>`;
      })
      .join("");

    return `<div class="wrap"><div class="list">${rows}</div></div>`;
  }
}

const EDITOR_SCHEMA = [
  { name: "entity", required: true, selector: { entity: { domain: "sensor" } } },
  { name: "title", selector: { text: {} } },
  {
    type: "grid",
    name: "",
    schema: [
      { name: "walk_minutes", selector: { number: { min: 0, max: 60, mode: "box", unit_of_measurement: "min" } } },
      { name: "num_departures", selector: { number: { min: 1, max: 20, mode: "box" } } },
      { name: "time_offset", selector: { number: { min: -10, max: 10, mode: "box", unit_of_measurement: "min" } } },
    ],
  },
  { name: "url", selector: { text: { type: "url" } } },
];

const EDITOR_LABELS = {
  entity: "Departures sensor",
  title: "Title (defaults to station name)",
  walk_minutes: "Walking time to station",
  num_departures: "Number of departures",
  time_offset: "Time offset",
  url: "Open URL on tap",
};

class TransitDeparturesCardEditor extends HTMLElement {
  setConfig(config) {
    this._config = config;
    this._update();
  }

  set hass(hass) {
    this._hass = hass;
    this._update();
  }

  _update() {
    if (!this._config || !this._hass) return;
    if (!this._form) {
      this._form = document.createElement("ha-form");
      this._form.computeLabel = (s) => EDITOR_LABELS[s.name] ?? s.name;
      this._form.addEventListener("value-changed", (ev) => {
        const config = { ...ev.detail.value };
        for (const k of Object.keys(config)) if (config[k] === "" || config[k] == null) delete config[k];
        this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
      });
      this.appendChild(this._form);
    }
    this._form.hass = this._hass;
    this._form.data = this._config;
    this._form.schema = EDITOR_SCHEMA;
  }
}

if (!customElements.get("transit-departures-card")) {
  customElements.define("transit-departures-card", TransitDeparturesCard);
}
if (!customElements.get("transit-departures-card-editor")) {
  customElements.define("transit-departures-card-editor", TransitDeparturesCardEditor);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "transit-departures-card")) {
  window.customCards.push({
    type: "transit-departures-card",
    name: "Transit Departures Card",
    description: "Next public transport departures with line badges and a 'leave in' walking hint.",
    preview: true,
  });
}

console.info(
  `%c TRANSIT-DEPARTURES-CARD %c v${CARD_VERSION} `,
  "color: white; background: #00975F; font-weight: 700;",
  "color: #00975F; background: white; font-weight: 700;"
);
