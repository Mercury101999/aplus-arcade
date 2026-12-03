# Data center rack-and-stack and structured cabling

## Racks
- 1U is 1.75 inches tall.
- Mount heavy gear (UPS, large servers) low and light gear (switches, patch panels) high.
- Two people lift a server, and it goes on rails.
- A/B power: the two power supplies go to two separate PDUs on separate circuits.
- Don't daisy-chain power strips or overload a PDU.

## Airflow
- Air comes in from the cold aisle at the front and exhausts to the hot aisle at the rear.
- Blanking panels fill empty U spaces so hot air doesn't recirculate.

## Copper
- A Cat6 channel is 100 m max: a 90 m permanent link plus about 10 m of patch cords.
- Use the same standard on both ends (commonly T568B). Mismatched ends make a crossover.
- Test every run and give both ends matching labels.

## Fiber
- Multimode (OM3/OM4, aqua) is for short runs. Single-mode (OS2, yellow) is for long runs.
- LC is the common connector in racks and on SFPs.
- Inspect and clean connectors before mating them.

## Fiber uplink with no link
1. Check the port LEDs.
2. Confirm the SFPs match on both ends and suit the fiber type.
3. Inspect and clean the connectors.
4. Swap TX/RX polarity.
5. Enable the port if it's administratively disabled.
6. Replace the patch cord.
7. Document the fix in the ticket.

## Rack install order
Receive and inventory, install rails, mount heavy gear low, connect A/B power, cable and label, test, document.
