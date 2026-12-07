# Windows patch management and device compliance

Monthly updates, Intune and on-prem tools, and what to do when Microsoft 365 blocks a noncompliant PC.

## Updates
- **Patch Tuesday** is the second Tuesday of each month.
- **Quality updates** are monthly and cumulative for the Windows version you already have.
- **Feature updates** are larger, typically annual version upgrades.
- Pilot a test group before a broad deployment.

## How they are deployed
- **Intune update rings** (Windows Update for Business) set deferrals, deadlines, and restart grace periods.
- **WSUS** and **SCCM/MECM** are the on-premises tools for approving updates. **Maintenance windows** are the MECM/ConfigMgr way to keep installs inside an approved period; WSUS itself handles approvals and schedules, not MECM-style windows.

## Compliance and access
- Intune compliance policies can require a minimum OS version, **BitLocker**, and **Microsoft Defender**.
- **Conditional Access** can block Microsoft 365 apps, including Outlook, from devices that are not compliant.
- `dsregcmd /status` shows the Entra join state.

## When an update fails
- First: Windows Update history error code, free disk space, and a restart if one is pending. A **RebootRequired** registry key means a reboot is still needed.
- Cache reset: stop **wuauserv** and **bits**, rename `C:\Windows\SoftwareDistribution`, then start the services again.
- Repair the image with `DISM /Online /Cleanup-Image /RestoreHealth` before `sfc /scannow`.
- `Get-HotFix` lists installed **QFE/CBS-style** updates (the KB quality and hotfix articles). It is not a complete inventory: Store app updates, Defender definition updates, and some optional updates often do not appear.

## Change management and the Outlook scenario
- Order: test, schedule a window, deploy, verify, and document, with a rollback plan ready.
- If Outlook says the device does not meet compliance requirements: use Company Portal **Check status** or **Sync**, install required updates and reboot, turn BitLocker on if it is off, sync again, verify with `dsregcmd /status`, and document the ticket.
