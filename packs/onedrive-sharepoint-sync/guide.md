# OneDrive and SharePoint sync and permissions

Help-desk steps for Files On-Demand, sync errors, and sharing access.

## Status icons
- A **blue cloud** means the file is online-only (Files On-Demand) and uses no local disk space.
- A **white circle with a green check** means the file is available on this device.
- A **solid green circle** means **Always keep on this device**.
- A **red X** is a sync error. The tray icon shows the reason.
- **Two circular arrows** mean the item is syncing.

## Sync vs the cloud copy
- If the file is correct in the browser, the cloud copy is fine and the problem is the local client.
- Common blockers: a path that is too long, illegal characters `" * : < > ? | / \`, a file locked open, a full disk, or the wrong account.
- Reset the client with `%localappdata%\Microsoft\OneDrive\onedrive.exe /reset`. That re-syncs the client and does not delete cloud files.
- **Known Folder Move** backs up Desktop, Documents, and Pictures. If it was off on the old PC, those folders were never in the cloud.

## Permissions
- Default SharePoint groups: **Owners** have full control, **Members** can edit, and **Visitors** have read access.
- Sharing link types: **Specific people**, **People in your organization**, and **Anyone** if the admin allows it.
- **Manage access** shows who has access. Users can request access, but an owner or admin grants it.
- **Access denied** is a permissions problem, not a sync problem. Escalate to the SharePoint admin if policy blocks a sharing option.

## Ticket order
Check the icon, compare the file with the web copy, check the name, path, lock, and account, reset the client if needed, then escalate. Record the symptoms, the web-versus-client check, the cause, the fix, the user's confirmation, and any escalation.
