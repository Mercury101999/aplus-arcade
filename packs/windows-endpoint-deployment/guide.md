# Windows imaging and endpoint deployment

## Tools
- **MECM** (formerly SCCM) is Microsoft Configuration Manager, the on-premises endpoint manager. It deploys operating systems with task sequences started from PXE network boot or boot media.
- **Software Center** is the MECM client app where users install approved apps.
- **Intune** is the cloud MDM service.
- **Autopilot** provisions an OEM device from its registered hardware hash, with no reimaging. The user signs in with a work account, the device joins Entra ID and enrolls in Intune, and apps and policies arrive automatically.
- **Co-management** means a device is managed by both MECM and Intune.

## Commands and syncs
- `dsregcmd /status` shows join state (AzureAdJoined, DomainJoined).
- `manage-bde -status` shows BitLocker status per drive.
- Intune sync: Settings > Accounts > Access work or school > account > Info > Sync.
- MECM policy: Control Panel > Configuration Manager > Actions > Machine Policy Retrieval & Evaluation Cycle.

## Install methods
- A clean install wipes the drive and installs fresh.
- An in-place upgrade keeps apps, files and settings.
- Image deployment copies a prebuilt standard image to many machines.

## New-hire laptop missing apps and Wi-Fi
1. Run `dsregcmd /status`.
2. Force an Intune sync or the MECM Machine Policy cycle.
3. Confirm Entra group or MECM collection membership.
4. Check the time and time zone.
5. Escalate to the endpoint team with the device name, serial number and the steps already tried.
