# Y19 custom tracker · build reference

[Open schematic](schematic.pdf) · [Electrical, power, pinout and RF notes](guide.md) · [Decoder](decoder.js)

![Top view of tracker and antenna pads](tracker-y19-antenna-map.png)

## Design and fabrication

Open balloon-tracker.kicad_pro in KiCad 10 with the supplied symbol and footprint tables and libraries alongside it. Editable [schematic](balloon-tracker.kicad_sch) and [PCB](balloon-tracker.kicad_pcb) are for the stocked-parts A-series revision, not the companion LightTracker. Ordered board SHA-256: 5690895cb67ab6348bbd39c66a6528bb6d73f58d23a5793facf2573ac52d9701.

96 × 70 mm, four layers, 1.6 mm nominal, JLC04161H-7628 reference stack, front assembly only. [Gerbers and drills](fabrication.zip), [fitted BOM](BOM.csv) and [placement](CPL.csv) are the **single-board** set. Manufacturing used two copies per panel; do not mix panel and standalone placement files. Recheck current parts, stack, stencil, exposed-pad vias, USB connector and antenna keepouts before ordering. Run ERC/DRC and inspect the final vendor rendering. Top view as drawn: Y1 pin 1 lower left, BZ1 positive on left, SW1 nonpolar. Verify all rotations against pads, not just silkscreen.

## First power and test

1. Inspect polarity, shorts and solder joints unpowered. Fit one 915 MHz antenna and passive GNSS antenna per guide. Leave HF disabled without a proper load.
2. Use a stable 3.3–5 V bench source at J1 with correct polarity, SW1 on. No charger. USB-C J3 carries data, not board power. Check 3.3 V before troubleshooting USB. See J2 manual download sequence in the guide.
3. Target ESP32-C3, 4 MB flash. Existing A-1.0.4 builds: full image at 0x0 only on blank devices; matching application at 0x10000 only on an identical partition layout. Never clone an OTAA identity or reset counters casually. Provision your own network and keys; the web dashboard is not a firmware flasher.
4. On an existing A build connect to Tracker-A(number), open http://192.168.4.1 and check /status. Verify safe, config_ok, provisioned, GPS fix outdoors, joined, uplink counter advancement and fresh decoded coordinates. Check /config.json after changes and reboot to verify persistence. Serial setup is 115200 baud; CONFIG SET {"wifi":true} restores the AP. Set a password or disable Wi-Fi for flight.
5. Verify log download and both recovery indicators on the bench. Test radio range, power under transmit load and battery endurance in representative temperatures. Check applicable aviation and radio rules before use. HF performance and spurious emissions require measurement; use only authorized identifiers and frequencies.

Troubleshooting: no USB → external power and data cable, then J2. No position → GNSS antenna, sky view, fix age. Joined but no feed → inspect FPort 2, decoder, forwarding and cloud timestamps. No map → check launch gate, ID, Actions history and last Pages publication. Don't infer a landing from missing packets.
