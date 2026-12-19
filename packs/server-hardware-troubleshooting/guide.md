# Enterprise server hardware troubleshooting

Out-of-band logs, memory, RAID, power, and the safe order for a drive fault.

## BMC
- A **BMC** (Dell iDRAC, HPE iLO, Lenovo XClarity Controller) is out-of-band management on a dedicated port. It works when the OS is down, if the server still has standby power.
- The BMC **system event log (SEL)** records drive, DIMM, PSU, and fan faults.

## Memory
- **ECC** corrects single-bit errors and logs them. Repeated correctable errors on one DIMM mean replace that DIMM.
- Servers use **RDIMMs**. Do not mix them with unbuffered DIMMs.

## RAID
- **RAID 0:** stripes, no redundancy, minimum 2 drives.
- **RAID 1:** mirrors, 2 drives.
- **RAID 5:** distributed parity, minimum 3 drives, survives 1 failure.
- **RAID 6:** double parity, minimum 4 drives, survives 2 failures.
- **RAID 10:** stripes across mirrored pairs, minimum 4 drives.
- **Degraded:** the array is still online but redundancy is lost. **Failed:** the data is offline.
- Confirm the failed slot in the RAID controller (PERC, Smart Array) before you pull a hot-swap drive.
- A replacement must match the drive type and be at least the same capacity. The rebuild starts after you insert it.

## Power and parts
- Redundant PSUs go to separate **A and B** PDUs.
- Use ESD protection, match the **FRU** part number, record the service tag, and tag the failed part for **RMA**.

## Amber front panel, drive fault
Causes: failed drive, loose sled, backplane, or RAID controller.

Order: check the BMC SEL, blink-identify the slot, confirm the array is degraded and not failed, hot-swap a matching drive, monitor the rebuild, then document and start the RMA.

Do not pull a drive before the slot is confirmed. On a degraded RAID 5, removing a good drive can take the data offline.
