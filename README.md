<img src="https://github.com/ChrisKra/transit-departures-card/raw/main/icon.png" alt="Transit Departures Card icon" width="96" align="right">

# Transit Departures Card

A Home Assistant dashboard card that shows the next public transport departures (S-Bahn, U-Bahn, tram, bus, …)
of a departures sensor – for example from the [Deutsche Bahn](https://github.com/FaserF/ha-deutschebahn) integration –
with coloured line badges and an optional **"leave in X min"** walking hint.

![example](https://github.com/ChrisKra/transit-departures-card/raw/main/example.png)

## Installation (Marketplace)

Requires Home Assistant 2026.11 or newer.

1. **Settings → Marketplace → Add from link**, enter `https://github.com/ChrisKra/transit-departures-card`.
2. Open **Transit Departures Card** and download it.
3. Reload your browser.

The Marketplace adds the dashboard resource `/local/community/transit-departures-card/transit-departures-card.js` automatically.

## Configuration

| Option           | Type   | Default                         | Description |
|------------------|--------|---------------------------------|-------------|
| `entity`         | string | **required**                    | Sensor with a `next_departures` attribute. |
| `title`          | string | `station` attribute / `Departures` | Card title. |
| `walk_minutes`   | number | –                               | Walking time to the station. When > 0, the header shows when you have to leave to catch the next reachable, non-cancelled train. |
| `num_departures` | number | `4`                             | Number of departures listed. |
| `url`            | string | –                               | URL opened when the card is tapped. |
| `line_colors`    | map    | –                               | Override badge colours per line (`s6`, `u3`, `54`) or per product (`sbahn`, `ubahn`, `tram`, `bus`, `regional`). Value is `"#hex"` or `{bg: "#hex", fg: "#hex"}`. |

### Example

```yaml
type: custom:transit-departures-card
entity: sensor.mwkr_departures_via_munchen_pasing
title: Laim (➤ Stadt)
walk_minutes: 10
```

## Line colours

Badge colour is resolved in this order: `line_colors` config → built-in line colour → product colour → grey.

- **S-Bahn (Munich):** S1 `#19BBE7` · S2 `#78B82C` · S3 `#961B81` · S4 `#E30614` · S5 `#00517F` · S6 `#00975F` · S7 `#943226` · S8 `#F0AB00` (black text) · S20 `#EA516D`
- **U-Bahn (Munich):** U1/U7 `#52822F` · U2/U8 `#C20831` · U3 `#EC6726` · U4 `#00A984` · U5 `#BC7A00` · U6 `#0065AE`
- **Fallback by product:** tram `#E30613` · bus `#00586A` · regional `#7B7B7B`

The product is detected from the first word of the `train` attribute (`S`, `U`, `STR`/`Tram`, `Bus`, `RE`/`RB`, …).
To support another network, add entries to `LINE_COLORS` / `PRODUCT_PREFIXES` in the JS or use `line_colors`:

```yaml
line_colors:
  "54": "#00586A"
  tram: { bg: "#E30613", fg: "#fff" }
```

Cancelled departures are dimmed and struck through.
