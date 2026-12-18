# <img src="https://raw.githubusercontent.com/ChrisKra/ha-transit-departures-card/main/brand/icon.png?v=2" alt="" width="56" align="absmiddle"> Transit Departures Card

[![Validate](https://github.com/ChrisKra/ha-transit-departures-card/actions/workflows/validate.yml/badge.svg)](https://github.com/ChrisKra/ha-transit-departures-card/actions/workflows/validate.yml)

A compact Home Assistant dashboard card for the next public transport departures – S-Bahn, U-Bahn, tram, bus and more.

![Transit Departures Card – S-Bahn with walking hint, and U-Bahn, tram and bus with a cancelled departure](https://raw.githubusercontent.com/ChrisKra/ha-transit-departures-card/main/images/overview-light.png)

- **Coloured line badges** – Munich S-Bahn and U-Bahn built in, fallback colours per product, overridable per line
- **"Leave in X min" hint** for the next train you can still catch on foot
- **Cancelled departures** are dimmed and struck through
- Refreshes every minute; works with any sensor that has a `next_departures` attribute, e.g. from the [DB Infoscreen](https://github.com/FaserF/ha-db_infoscreen) integration
- Visual editor support, no other custom cards required

## Installation

<!-- ha-marketplace:exclude-start -->
### Marketplace (recommended)

[![Open your Home Assistant instance and open this repository in the Marketplace.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=ChrisKra&repository=ha-transit-departures-card&category=plugin)

Or add it by hand:

1. Go to **Settings** → **Marketplace**
2. Select **Add from link** in the upper-right corner
3. Enter `https://github.com/ChrisKra/ha-transit-departures-card` and select **Add** (type: **Dashboard**)
4. Download **Transit Departures Card** and reload your browser

On Home Assistant versions before 2026.11, add the same link as a custom repository of type **Dashboard** in HACS.

### Manual

1. Download `transit-departures-card.js` from the latest release
2. Copy it to `config/www/`
3. Add a dashboard resource: `/local/transit-departures-card.js` (type: JavaScript module)
<!-- ha-marketplace:exclude-end -->

## Usage

Minimal:

```yaml
type: custom:transit-departures-card
entity: sensor.laim_departures
```

Full example:

```yaml
type: custom:transit-departures-card
entity: sensor.laim_departures
title: Laim (➤ Stadt)
walk_minutes: 10
num_departures: 4
url: https://www.mvg.de
line_colors:
  "54": "#00586A"
  tram: { bg: "#E30613", fg: "#fff" }
```

The card follows your theme, including dark mode:

![Transit Departures Card in dark mode](https://raw.githubusercontent.com/ChrisKra/ha-transit-departures-card/main/images/overview-dark.png)

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `entity` | entity | **required** | Sensor with a `next_departures` attribute |
| `title` | string | `station` attribute, else `Departures` | Card title |
| `walk_minutes` | number | – | Walking time to the station. When > 0, the header shows when you have to leave to catch the next reachable, non-cancelled departure |
| `num_departures` | number | `4` | Number of departures listed |
| `time_offset` | number | `0` | Minutes added to every departure time, in the list and the walking hint. Use `-1` to show trains a minute earlier, `1` to add a minute |
| `url` | string | – | URL opened when the card is tapped |
| `line_colors` | map | – | Badge colour overrides, see below |

### Line colours

Keys are a line (`s6`, `u3`, `54`) or a product (`sbahn`, `ubahn`, `tram`, `bus`, `regional`). Values are `"#hex"` or `{ bg: "#hex", fg: "#hex" }`.

```yaml
line_colors:
  "54": "#00586A"
  s8: { bg: "#F0AB00", fg: "#000" }
  tram: { bg: "#E30613", fg: "#fff" }
```

A badge's colour is resolved in this order: `line_colors` → built-in line colour → product colour → grey.

| Built in | Colours |
| --- | --- |
| S-Bahn (Munich) | S1 `#19BBE7` · S2 `#78B82C` · S3 `#961B81` · S4 `#E30614` · S5 `#00517F` · S6 `#00975F` · S7 `#943226` · S8 `#F0AB00` (black text) · S20 `#EA516D` |
| U-Bahn (Munich) | U1/U7 `#52822F` · U2/U8 `#C20831` · U3 `#EC6726` · U4 `#00A984` · U5 `#BC7A00` · U6 `#0065AE` |
| By product | S-Bahn `#408335` · U-Bahn `#0065AE` · tram `#E30613` · bus `#00586A` · regional `#7B7B7B` |

The product is detected from the first word of the `train` attribute (`S`, `U`, `STR`/`Tram`, `Bus`, `RE`/`RB`, …). For another network, use `line_colors`, or add entries to `LINE_COLORS` / `PRODUCT_PREFIXES` in the JS.

## License

MIT
