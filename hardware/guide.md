
## Immediate constraints

- **ESP32-C3-WROOM-02-N4, 4 MB flash, built-in Wi-Fi antenna.** This is not the SAMD21 LightTracker. Its USB controller is fixed CDC serial/JTAG, not USB mass storage. Firmware alone cannot present an editable setup file as a new Windows/macOS drive. Deliver a host-side setup file/tool plus AP web configuration and USB serial commands; clearly explain this limitation. [Espressif USB controller](https://docs.espressif.com/projects/esp-idf/en/stable/esp32c3/api-guides/usb-serial-jtag-console.html), [module data sheet](https://documentation.espressif.com/esp32-c3-wroom-02_datasheet_en.html).
- **USB-C J3 is data only.** VBUS only reaches ESD, CC resistors and the USB-present divider, not the 3.3 V power supply. Connect the proper battery/external input at J1 and turn SW1 on for flashing/use. Do not treat USB connection as power.
- **No ambient-temperature, pressure or humidity sensor is fitted.** The BOM's active devices are regulator, ESP32-C3, GPIO expander, USB ESD, GNSS, LoRa, TCXO supply, synthesizer and oscillator. There is no BME/BMP/SHT sensor. Omit these fields entirely from logs, downloads and live measurement status; do not emit blank/null placeholders. Keep honest no-fix/error reporting for the fitted GNSS receiver. Do not invent ambient measurements from chip temperature. Additional sensors would require separately verified external hardware and firmware support.
- **BZ1 is an active FMB09A03-3V buzzer**, nominal 2.7 kHz with internal driver. Use on/off rhythm, duration, repetitions and interval. Arbitrary pitched melodies are not supported as they would be by a passive piezo. [Exact-part manufacturer sheet via supplier](https://jlcpcb.com/partdetail/FUET-FMB09A033V/C417385).
- D3/D4 are two red recovery LEDs controlled together, not independently addressable/RGB.

## Input power and manual bootloader

Use **one source at J1**: a two-AA **primary Li/FeS₂** holder, or a regulated **3–20 V DC** source. Lower J1 pad **1 BAT_IN is positive**; upper pad **2 GND is negative** in the map. Disconnect a battery holder before substituting an external supply. **No charging circuit is fitted**; do not connect a charging source across primary cells. For first flashing/bench setup, a stable **3.3–5 V DC supply at J1** is the straightforward choice; USB-C alone cannot run this board.

This is the schematic's intended **board-input** range, not the regulator IC's absolute limit or proof of all-condition operation. Exact U1 is **LTC3115EDHD-1#TRPBF / C684125** (DHD DFN-16), not LTC3129 and not LTC3115-2. [ADI Rev. E](https://www.analog.com/media/en/technical-documentation/data-sheets/ltc3115-1.pdf) specifies a 2.7–40 V operating input for the IC. The board is deliberately capped at **20 V**: its input path uses two **AO3401A 30 V MOSFETs**, D1 nominal **8.2 V gate clamp**, and C1/C2/C3 **4.7 µF, 50 V** input capacitors. The complete design is not a 40 V board merely because U1 supports 40 V. See [AO3401A rating](https://www.aosmd.com/sites/default/files/res/datasheets/AO3401A.pdf), ordered schematic `POWER — 2xAA lithium OR external 3–20V; no charging`, and source-bound pad/BOM evidence. Correct polarity remains required even though the intended input circuitry provides reverse blocking. Startup, sag/radio transients, cold battery operation and 3 V/20 V boundary operation remain prototype tests. Do not assume a depleted two-AA pack will operate down to 2.0 V; U1's specified lower operating input is 2.7 V before path loss.

**Manual USB download mode, only if normal automatic flashing cannot connect:** with the board externally powered and USB data connected, temporarily join **J2.1 BOOT to J2.2 GND**, briefly join **J2.3 EN to J2.2 GND** and release EN while BOOT is still low; then release BOOT and retry the flasher on the USB serial port. Remove all shorts afterward. J2 is left-to-right **BOOT / GND / EN** in the top-view map; it has no fitted pushbuttons. GPIO9/BOOT also serves as I²C SCL during normal operation, so do not leave it grounded. After flashing, reset/power-cycle normally if the tool does not start the application. This follows [Espressif's download-mode requirement](https://docs.espressif.com/projects/esp-idf/en/stable/esp32c3/api-guides/usb-serial-jtag-console.html).

## Firmware GPIO contract

This agrees with the source-bound legacy `balloon-fleet-m1-m9/firmware-v0.15.2` board HAL.

| ESP32-C3 GPIO | Signal / direction |
|---|---|
| 0 | Battery/input sense ADC; R9 1 MΩ over R10 100 kΩ, nominal input = ADC × 11, with C15 100 nF filter; sensed VIN_SW, not USB |
| 1 | GNSS 1PPS input |
| 2 | LoRa NSS active low; initialize HIGH |
| 3 | LoRa BUSY input |
| 4 / 5 / 6 / 7 | LoRa MOSI / MISO / SCK / DIO1 |
| 8 / 9 | I²C SDA / SCL; GPIO9 is also BOOT strap |
| 10 | Buzzer Q3 gate; HIGH = audible ON, LOW = OFF |
| 18 / 19 | USB D− / D+; do not repurpose |
| 20 / 21 | GNSS UART RX / TX (9600 8N1 initially) |

U3 TCA9534 address **0x20**, output register **0x01**, polarity **0x02**, configuration **0x03**; configuration bit 1 means input. Existing `0xE0` keeps P0–P4 outputs and P5–P7 inputs. Use read-modify-write through the shared output latch, never overwrite other users' bits.

| TCA port | Function |
|---|---|
| P0 | LoRa nRESET: LOW reset, HIGH run |
| P1 | LoRa RXEN: HIGH receive |
| P2 | GNSS nRESET: LOW reset, HIGH run |
| P3 | GNSS ON/OFF: HIGH enable |
| P4 | LED Q4 gate: HIGH lights BOTH D3/D4 |
| P5 | J7 expansion, not fitted to a sensor |
| P6 | USB-present digital input; 100 kΩ / 100 kΩ divider |
| P7 | J7 expansion |

LoRa is **E22-900M22S/SX1262**, with **DIO2 physically tied to TXEN** and external RXEN on P1. Legacy HAL uses SPI 1 MHz, 1.8 V TCXO setting and 10 ms start delay, US915 sub-band 2, maximum 14 dBm. Preserve shared expander/fail-off semantics. [Ebyte exact module](https://www.cdebyte.com/products/E22-900M22S/1), [TI TCA9534](https://www.ti.com/product/TCA9534).

J2 three pads in left-to-right top view: 1 GPIO9/BOOT, 2 GND, 3 EN/reset. A physical switch is not fitted at J2. SW1 is a physical power disconnect, not a firmware input. J6 I²C connector pins: 1 GND, 2 3.3 V, 3 SDA, 4 SCL. Use only compatible 3.3 V peripherals and avoid existing 0x20/0x60 addresses.

## Exact antenna solder locations

Top view: component side facing you, ESP32 antenna toward the top; USB-C at right. Coordinates are native CAD millimetres (outline x=2…98, y=5…75), not distance from the board edge.

| Connection | Top-view pads | What to attach |
|---|---|---|
| **J8 LoRa** | Upper pad **2 GND** (68.60,21.20); lower **1 ANT** (68.60,23.73) | US915 antenna; coax center to ANT, shield to GND. Or start with **82 mm** straight insulated wire from ANT; optional opposite **82 mm** GND counterpoise. |
| **J5 WSPR** | Upper **1 HF_P_3** (95.00,48.50); lower **2 HF_N_3** (95.00,58.50) | For **14.097098 MHz / 20 m**, approximately **5.1 m on each pad**, extending opposite directions: approximately 10.2 m total dipole. **Both pads are driven; neither is ground.** |
| **J4 GNSS** | Upper **2 GND** (6.00,16.73); lower **1 GPS_RF** (6.00,19.27) | Suitable passive GPS L1 **1575.42 MHz, 50 Ω** antenna; coax center to RF and shield to GND, short exposed leads. No DC bias feed. |
| **Wi-Fi** | Printed antenna already on U2 module | No soldered Wi-Fi antenna required. Keep clear of battery, foil and added wires. |

**One LoRa antenna only:** use either the **J8 wire/coax pads OR the on-module U6 IPEX connector**, not both. The ordered schematic explicitly says “One antenna only: solder pads OR module IPEX. Internal coax branch is not externally isolatable.” Two antennas simultaneously attached would load the shared RF port; J8 is not a second independent radio output. An ANT radiator plus its GND counterpoise is one antenna and is allowed.

Lengths are starting points, not tuned installation guarantees. LoRa free-space quarter-wave is c/(4·915 MHz) = 81.91 mm. WSPR quarter-wave is 5.316 m; the practical thin-wire half-wave dipole rule 143/f MHz gives 10.14 m total, about 5.07 m per arm, hence start 5.1 m and tune with its deployed geometry. Wire insulation, board, leads and nearby objects change resonance. Do not wind the long WSPR arms into tight coils and expect the same antenna.

### GNSS limitations to explain honestly

The fitted ATGM336H-5N31 is the receiver module, **not an antenna/patch**. J4 connects directly to RF_IN; U5 VCC_RF is unconnected and no external LNA is fitted. A passive L1 antenna can connect without DC-power conflict, but the manufacturer's passive application adds an external LNA, so this carrier's acquisition sensitivity must be physically tested; no patch-equivalent performance is claimed for a raw wire. A 47.57 mm free-space quarter-wave wire is only a crude test antenna, not a tuned RHCP GNSS patch. An ordinary active antenna needing power over coax will not be powered by J4. Use a known-working passive antenna or an externally powered appropriate LNA/bias arrangement after engineering it. Manufacturer [product page](https://www.icofchina.com/daohang/danpin/2525.html); manufacturer-authored [ATGM336H-5N guide, sections 2.4/2.7](https://www.tinytronics.nl/product_files/002176_ATGM336H.pdf) (official download URLs returned 404 at review).

## WSPR without an antenna: actual circuit, not a generic PA warning

The 26 MHz Epson TCXO drives Si5351A at 0x60. CLK0 and inverted CLK1 are complementary CMOS outputs, set to 8 mA drive in legacy code. Each leg passes through 100 nF series coupling, 270 nH + 1 µH + 270 nH series inductors; two 150 pF capacitors bridge the legs. **There is no external RF power amplifier.** Q3/Q4 are buzzer/LED switches, not RF PAs. [Si5351 manufacturer data sheet, output stage/table 7](https://www.skyworksinc.com/-/media/SkyWorks/SL/documents/public/data-sheets/Si5351-B.pdf).

**Practical answer:** powering the board without a WSPR antenna is fine while WSPR is OFF. At this intended low-power CMOS stage, damage from briefly transmitting into an open antenna is **unlikely** compared with a high-power RF PA, but that is engineering judgment, not an open-load rating or measured qualification. An open LC-filter load can ring and operation under arbitrary load is untested. Keep WSPR OFF until its dipole is fitted, or bench-test into a noninductive differential dummy load (50 Ω, ≥0.25 W across J5.1–J5.2 is the existing test-plan baseline), with neither pad connected to ground. Do not attach a grounded oscilloscope clip to one driven pad; use appropriate differential measurement/isolation. Actual power/spectrum remain unmeasured.

LoRa is a different transmitter. Fit its US915 antenna before the new default-on firmware's first powered boot; do not rely on the WSPR argument for LoRa open-load safety. Fit GNSS antenna before checking automatic joins/uplinks: the inherited scheduler requires a fresh fix. Wi-Fi antenna is already fitted. WSPR/LED/buzzer default OFF matches the user's request.

