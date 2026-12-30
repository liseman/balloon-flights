# Flight Atlas · Balloon tracker

[**Open the flight map →**](https://liseman.github.io/balloon-flights/) · [PCB & assembly](hardware/) · [Schematic PDF](hardware/schematic.pdf) · [Antenna & GPIO guide](hardware/guide.md)

Watch a balloon move across the map, scrub through its ascent and descent, or jump to the latest published fix. Peak altitude is the highest **received** GPS value above mean sea level, not a measured burst altitude. The time axis is UTC. Click the altitude profile or drag the slider; 120× compresses two hours into one minute.

### December 14, 2026 · Pacific launch date

| Flight | Peak (m ASL) | Source at peak |
|---|---:|---|
| [A0 / Z0](https://liseman.github.io/balloon-flights/#A0) | 26,798 | Z0 |
| [A1 / Z1](https://liseman.github.io/balloon-flights/#A1) | 28,376 | Z1 |
| [A2 / Z2](https://liseman.github.io/balloon-flights/#A2) | 22,843 | Z2 |
| [A3 / Z3](https://liseman.github.io/balloon-flights/#A3) | 28,632 | Z3 |
| [A4 / Z4](https://liseman.github.io/balloon-flights/#A4) | 27,382 | A4 |

Matching A/Z numbers are inferred pairs based on timing and trajectory. Each point preserves the receiving payload's tracker label. Interpolation is for visualization only, especially across reception gaps. These are LoRaWAN fixes, not WSPR grid estimates.

Upcoming trackers have standalone public links, not archive entries. The pages wait for qualifying telemetry and refresh automatically. Unlisted does not mean private.

### Cost and ease of use

**For a single LoRaWAN flight**, the ready-made LightTracker avoids a PCB order. **For a batch with local recovery controls and two radio paths**, the custom A board costs less per assembled unit in our ten-board quote, but takes more setup. **For a low-cost WSPR-only build**, Jetpack avoids the LoRaWAN backend.

| Tracker | Hardware reference (USD) | Getting to first transmission | Field use |
|---|---:|---|---|
| Custom A-series Y19 | **$46.23 each** in a 10-board run | Most work from scratch: order assembled PCBs, check placement, attach power and antennas, provision unique LoRaWAN credentials and flash over USB with separate power. | Once provisioned, power on with sky view. Change settings, download logs or trigger recovery indicators from a phone over local Wi-Fi. WSPR is optional and requires its own antenna and authorized ID. |
| [LightTracker 1.1, 868/915/923 MHz](https://shop.qrp-labs.com/aprs) · Z-series | **$90** retail listing | Simplest LoRaWAN hardware purchase here. Attach antenna, load the correct SAMD21 image over USB and register the device on a matching network. | Automatic operation with our preconfigured sketch. Changing compiled settings requires rebuilding and reflashing; no A-series Wi-Fi control panel. |
| [Traquito Jetpack](https://traquito.github.io/tracker/) · WSPR reference | **$14** shipped per tracker, project estimate | Solder the add-on to a Pico, drag and drop a UF2 via USB, then configure callsign and channel in a browser. | No LoRaWAN account, but plan for HF antenna deployment, suitable power, radio authorization and reception by WSPR stations. Needs a different data adapter for this map. |

**Price basis (December 2026 comparison):** Our November Y19 quote was $458.94 assembled + $3.31 estimated depaneling = $462.25 for ten, before shipping, tax and review charges. Not a one-off price. The other figures are a vendor listing and a project estimate, not delivered quotes for equivalent payloads. Budget separately for any missing antennas, batteries or solar power, programming tools, assembly time, launch gear and network/gateway costs. LoRaWAN infrastructure can be shared across multiple devices. This project does not include provisioned firmware.

### Why this tracker?

| | Custom A-series · Y19 | Z-series LightTracker used alongside | WSPR-only beacon |
|---|---|---|---|
| Position path | GNSS → US915 LoRaWAN; optional separate WSPR | GNSS → LoRaWAN | HF receiver spots, precision depends on encoding |
| Hardware | ESP32-C3, E22, ATGM336H, Si5351A + TCXO | SAMD21, 915 MHz, vendor sketch | Varies by design |
| In the field | Local Wi-Fi settings, USB serial, CSV history, paired LEDs and active buzzer | Per-board precompiled sketch | No LoRaWAN required |
| Environmental telemetry | No fitted pressure or temperature sensor | Temperature and pressure appear in decoded messages | Protocol dependent |
| Trade-off | More interfaces and recovery options; awake Wi-Fi costs power and HF needs a long antenna | Simpler companion installation | Depends on propagation, timing and receivers |

A-series defaults: GPS, local logging, Wi-Fi and LoRa on; WSPR, LEDs and buzzer off. Nominal GPS uplink every 180 s after join and fix. Disable the open setup AP or set a password before operation. No claim of guaranteed coverage or flight certification.

### Run your own

1. Fork this project. Run `python3 -m http.server 8000 --directory docs` and open http://localhost:8000. No map token or build tools required. Leaflet 1.9.4 is vendored under its [license](docs/vendor/LICENSE); follow [OpenStreetMap tile usage rules](https://operations.osmfoundation.org/policies/tiles/) or replace the tile URL for heavier traffic.
2. In **Settings → Pages**, publish main → /docs. Change the links here and in docs/index.html. The hash selects a flight. For new fleets edit the labels and archive boundary in docs/app.js and collect.py together, clear example JSON files to empty arrays, and set the start date, terrain ceiling and flight window. One flight per ID; allocate a new filename and ID before reusing hardware.
3. Configure your receiver to forward decoded ChirpStack uplinks. A-series [codec](hardware/decoder.js): FPort 2, signed big-endian latitude and longitude ×100000, unsigned altitude offset +1000 m, satellites. Keep OTAA credentials on your device/server. For a custom backend adapt parse() to return sorted tuples. The existing collector expects an HTTPS GET returning an array of records with a string **value** containing event JSON: deviceInfo.deviceName, time (ISO 8601 UTC), object.latitude, object.longitude and object.altitude_m. Return the full recent window, not just one packet. Use a read-only endpoint. Never commit raw responses.
4. In **Settings → Secrets and variables → Actions** set repository secret FEED_URL and variable TRACKING to on. Enable Actions and permit repository writes for this workflow. Run **Refresh public tracks** manually to test. The scheduled job checks every five minutes; GitHub may queue or skip runs. Pages rebuilds after changes and the browser refreshes each minute. Scheduled jobs in inactive public repositories may be disabled after 60 days: verify before launch. Not a real-time recovery or safety service.
5. Run `python3 -m unittest`. Static imports can write docs/data/A5.json directly: an array of [Unix seconds, latitude, longitude, metres ASL, tracker label] arrays. Use redact() **before** committing. Never upload an unfiltered capture, even temporarily.

### What gets published

Only the five fields above. The A0–A4 archive uses Dec 14 20:00 through Dec 15 01:40 UTC. Future A5–A9 tracks require a fix at or above **304.8 m ASL** and a further climb over 100 m within 20 min. Each ID has a six-hour window. A drop over 100 m from peak triggers descent filtering: stop at 1,505 m ASL or below (assumed terrain ceiling 1,200 m + 305 m), and hold the descending tail until at least 305 m lower altitude is observed. This can hide more than the last 1,000 ft. Not a terrain model: raise the ceiling for higher terrain. GPS errors, dropouts and path extrapolation can reveal approximate locations. The source telemetry system has its own privacy policy; this filter affects this repository only. Published Git history is persistent.

The dashboard and collector are reusable without our hardware. No provisioned images, account secrets or device keys are distributed here.

### Embed a flight

[Preview the 30-second replay](https://liseman.github.io/balloon-flights/embed.html#A3). Paste [shopify.liquid](shopify.liquid) into a Custom Liquid section on a dedicated product template. Use #A0 through #A4 for different archived flights and adjust the iframe title accordingly. The replay pauses offscreen, respects reduced motion and supports manual seeking. The peak is the highest received fix across both trackers; the footer identifies its source.
