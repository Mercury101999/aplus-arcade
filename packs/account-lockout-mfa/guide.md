# Account lockouts, password resets, and MFA

CompTIA A+ Core 2 (220-1202) Security, with Operational Procedures and Windows admin tools. Use this for help desk tickets and interview explanations.

## Verify identity first
- Before you unlock an account or reset a password, confirm who is calling with an approved method: a callback to the number on file, manager confirmation, or an employee ID.
- Password-reset calls are a common social engineering tactic. A+ tests this. Do not reset because someone claims to be a VIP and is in a hurry.

## On-prem Active Directory (ADUC)
- Unlock: open the user's Properties > Account tab and check **Unlock account**. Unlocking does not change the password.
- Reset the password only if the user forgot it or it may be compromised. Check **User must change password at next logon** so only the user knows the final password.
- Lockout threshold, lockout duration, and "reset account lockout counter after" are set in Group Policy under **Account Lockout Policy**.

## Find the cause, not just the symptom
- Repeated lockouts are usually stale cached credentials: a phone mail app, a mapped drive, Windows Credential Manager, or a disconnected RDP session.
- On a domain controller, **Event ID 4740** records the lockout and includes the caller computer name. **Event ID 4625** records a failed logon, including the source.
- Practice case: a user locks out every morning around 8:15 even after a reset. Check 4740 for the source device (often the phone mail app still using the old password). Update or remove that account, clear old Credential Manager entries, then unlock. Document it in the ticket.

## Microsoft Entra ID (cloud)
- Self-service password reset (SSPR) works only if the user already registered methods such as the Authenticator app or a phone number.
- Smart lockout temporarily locks the account after repeated failed sign-ins. The default is 10 failures, then 60 seconds.
- Resetting a password in the Entra admin center is admin work, not end-user work.

## MFA factors
- Something you know: password or PIN.
- Something you have: phone, hardware token, or smart card.
- Something you are: fingerprint or face.
- Two items from the same category (two passwords, or a password and a PIN) are not MFA.
