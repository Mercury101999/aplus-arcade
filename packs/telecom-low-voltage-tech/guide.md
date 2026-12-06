# Telecom and low-voltage technician

Structured cabling, comms-room work, and the checks that keep a closet install safe and supportable.

## Copper
- Use the same pinout on both ends. **T568B** (common in U.S. commercial plants) puts White/Orange then Orange on pins 1 and 2. Mixing T568A and T568B makes a crossover, which almost no modern Ethernet link needs.
- A **permanent link** (panel to outlet) is up to **90 m**. The **channel**, including patch cords, is up to **100 m**.
- **Cat6A** is the standard choice for 10GBASE-T to 100 m. Cat6 may only reach 10 Gbps on shorter runs.
- Above a return-air plenum, use **CMP** cable. You may use a higher fire rating in a lower-rated space, but not the other way around.
- Keep pair twists to within about **0.5 in (13 mm)** of the IDC contacts. A **keystone jack** snaps into a wall plate or keystone panel. **66 blocks** are older voice; **110 blocks** are the usual four-pair data termination.

## Testing and fiber
- A **toner and probe** identify a cable. A **wiremap** finds opens, shorts, crossed or reversed pairs, and (on a proper tester) split pairs. A **certifier** is what most warranties require.
- A **split pair** can show "all pins good" on a cheap pin-to-pin tester and still crawl at speed.
- Jacket colors are a convention: **yellow** is usually single-mode, **aqua** is usually OM3/OM4 multimode. Do not mix fiber types or the wrong optics.
- **LC** is the common latching connector on modern SFPs. Never look into a port or a fiber; light is often infrared. Use a **VFL** only on disconnected fiber. Measure loss with a light source and power meter; use an **OTDR** to locate events. Check TX/RX polarity on a dead duplex link.

## Power, racks, and process
- **802.3af (Type 1)** is 15.4 W at the switch and 12.95 W at the device. **802.3at (Type 2, PoE+)** is 30 W / 25.5 W. Check the remaining PoE budget before adding cameras or APs.
- **1U** is 1.75 inches. A **UPS** rides through a short outage; a **PDU** is the rack power strip. Dual power supplies go to **A and B** sources, not two outlets on the same PDU.
- Cold-aisle fronts face each other; hot-aisle rears face each other. Fill empty U spaces with blanking panels.
- Label **both ends** with the same ID, and make it match the panel, jack, and records (TIA-606).
- Follow the ticket and the change window. Record serials, location, and switch port. Do not ignore an unbadged person in an open comms room. Do not stand on a step-ladder top cap, and get help with an awkward server lift.
