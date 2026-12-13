# Field switch swap and VLAN basics

Console access, configs, port states, VLANs, and the order for replacing a switch.

## Console and configs
- Default Cisco console settings: **9600 baud, 8 data bits, no parity, 1 stop bit (8-N-1)**.
- A **console (rollover) cable** or USB console cable connects a laptop to the console port for out-of-band configuration.
- **running-config** is the active config in RAM. **startup-config** is stored in NVRAM and loads at boot.
- `copy running-config startup-config` saves changes so they survive a reboot.

## Ports and VLANs
- `show interfaces status` shows each port as `connected`, `notconnect`, or `err-disabled`.
- An **err-disabled** port was shut down by the switch, often by port security or BPDU guard. Fix the cause, then `shutdown` / `no shutdown`.
- An **access port** carries a single VLAN. A **trunk port** carries multiple VLANs using **802.1Q** tags.
- `show vlan brief` lists VLANs and their ports. `show interfaces trunk` lists trunks and their allowed VLANs.
- `show mac address-table` maps device MAC addresses to switch ports.
- A device in the wrong VLAN gets an address from the wrong subnet, or a **169.254.x.x** APIPA address if no DHCP server answers.

## Switch swap order
1. Back up the config.
2. Label and photograph every cable by port number.
3. Unplug and remove the old switch.
4. Install the new switch.
5. Restore the config.
6. Verify the uplinks.
7. Verify the user ports.
8. Verify users can connect, and document.

## After a swap, a whole floor gets 169.254.x.x
Likely causes:
- The uplink is not configured as a trunk, or its allowed-VLAN list is missing the user VLAN.
- User ports were left in default VLAN 1.
- Cables went back into the wrong ports.

Fixes: configure the trunk and allow the VLANs, assign the correct access VLANs to the ports, and re-patch using the labels and photos. Verify with `show interfaces trunk`, `show vlan brief`, and `ipconfig /renew`.
