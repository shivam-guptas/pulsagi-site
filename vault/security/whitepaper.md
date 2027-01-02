# Pulsagi Vault — technical security whitepaper

Version 1.6 · January 1, 2027 · Invitation-only beta
Canonical security overview: https://pulsagi.com/vault/security/

This document describes the implemented v2 architecture, not a certification or
independent security assessment. It deliberately distinguishes implemented
controls from limitations and proposed work.

### Current v2 status

The live transport diagnostic at `/api/security/transport` reports whether the current browser-to-Cloudflare handshake negotiated hybrid post-quantum key establishment (X25519 plus ML-KEM-768), classical/other known non-hybrid status, or unknown. Hybrid has been observed on compatible browsers. It does not attest to signatures, other provider connections, or the whole system.

New online vaults use only version 2: Argon2id v19 (64 MiB, three passes, four lanes), a random 256-bit AES-GCM data key, a passphrase-derived wrapping key and separate authenticated encryption contexts. Existing beta v1 records are neither changed nor deleted automatically; owners may use the existing self-service account deletion workflow before starting fresh. The live app cannot unlock, create, restore or edit v1 vaults. Passkeys are not enabled. No independent audit has been completed.


## Architecture and data flow

The browser is the encryption boundary. Supabase Auth uses Google OAuth or an email code to establish
an account identity, while a separate master passphrase derives a wrapping key locally
that unlocks the random data encryption key. The Cloudflare Worker validates the access token with Supabase, checks
beta eligibility, and uses the authenticated UUID as the D1 owner key. The
browser sends encrypted envelopes and expected revisions over HTTPS.

Cloudflare D1 holds one encrypted envelope per account, with owner and revision.
Supabase and, for Google sign-in, Google process identity, email, profile and
authentication metadata as appropriate. The Worker sets host-only Secure,
HttpOnly, SameSite=Lax cookies. OAuth uses a temporary 10-minute PKCE verifier
cookie and S256; the access cookie expires no later than one hour. Refresh tokens
are not persisted by the vault app. Sign-out clears the local cookie and attempts
upstream session revocation.

### Email sign-in

The Worker checks eligibility before requesting a code. Supabase generates and
verifies it. Zoho CPaaS processes the recipient, message and
delivery metadata. The Worker applies network limits and uses an atomic D1
counter per hashed address with a random challenge ID, timestamp and state.
It enforces a 60-second resend interval, five attempts per challenge and a
five-minute expiry. Daily cleanup removes expired challenge rows. Codes stay
out of D1. Supabase rate limits also apply independently.

The Worker validates the returned session and confirmed address before issuing
a cookie. Only the authenticated UUID selects a vault. Email access alone may
allow account sign-in, so protect the inbox and enable an authenticator.
Signing in again cannot recover the master passphrase.

### Optional authenticator-based two-factor authentication

Users can opt in through Settings using Google Authenticator or another
compatible TOTP app. Supabase Auth holds the TOTP shared secret and factor state;
the Worker uses HTTPS user-scoped factor APIs (enroll, challenge, verify, remove)
with the existing publishable key and validated HttpOnly session. It relays the
provider setup key only to the enrollment screen, and never stores it or OTPs
in D1, analytics, HTTP URLs, or persistent browser storage. The browser locally
encodes a standard TOTP URI (SHA-1, six digits, 30 seconds) using the vendored MIT
QR encoder and draws it onto a canvas, without a remote QR service, SVG, or blob
URL. QR pixels and setup/code fields are discarded on lock/close where feasible.

Each vault and account-deletion request revalidates the access token with
Supabase, reads current verified factors from the provider user response,
and requires AAL2 when any verified factor exists. The Worker reads AAL only
after provider token validation and checks the subject. No client assertion or
unverified new factor can satisfy an enrolled user's MFA gate. Requests remain
same-origin and account-scoped. A successful challenge must return an AAL2
access token for the same account and a verified TOTP factor; the Worker sets
it in the same Secure HttpOnly cookie (at most one hour, bounded by token expiry)
and discards the refresh token. Provider challenge/verification limits apply.
An unenrolled user remains at AAL1; optional MFA does not change AES-GCM keys,
ciphertext, backups, or the master passphrase.

Adding or removing a factor requires a recent verified session (within five
minutes). Removing a verified authenticator requires AAL2 and a new code from
an enrolled device that will remain when multiple verified TOTP devices exist.
After removal, the Worker uses the refresh token returned by that fresh proof
for a single immediate server-side exchange, validates the same account and
session, and replaces the access cookie with a provider-issued token whose
assurance reflects the remaining factors. No refresh token is persisted or
returned to the browser. Normal successful enrollment and removal keep the
unlocked vault open; unrenewable sessions require sign-in again and an AAL1
session with remaining factors must satisfy MFA. Reloading or hiding the tab
still clears unlocked material, requiring the master passphrase. Incomplete
enrollment can be resumed using a code or explicitly removed. Multiple verified
authenticators are supported. No automatic email or administrator bypass is
implemented for lost factors; preserve a second verified device or safely store
the setup key independently. Offline backup recovery requires only the original
passphrase and encrypted envelope, regardless of TOTP enrollment.
TOTP is not phishing-resistant. It does not protect a stolen AAL2 session,
a malicious browser or code delivery, or ciphertext already obtained offline.

## v2 cryptographic envelope

| Parameter | Value |
| --- | --- |
| Passphrase encoding | UTF-8, no normalization |
| KDF | Argon2id v19 (64 MiB, 3 passes, 4 lanes) |
| Salt | 16 random bytes |
| Data key | Random 32 bytes; AES-GCM non-extractable session key |
| Wrapping key | 32-byte Argon2id output; non-extractable AES-GCM key |
| IV / tag | Random 12 bytes per encryption; 128-bit tag |
| Authenticated contexts | UTF-8 JSON arrays containing Pulsagi Vault, 2, the operation domain and associated vault ID/parameters |
| Binary encoding | Canonical standard Base64 |

Outer object: version (2), vaultId (16 random bytes), kdf (algorithm, version, memoryKiB, passes, parallelism, salt), master (iv, ciphertext wrapping the data key), data (iv, ciphertext), and passkeys (empty array; feature not enabled). The master AAD is the JSON array ["Pulsagi Vault",2,"master-wrap",vaultId,algorithm,version,memoryKiB,passes,parallelism,salt]; the data AAD is ["Pulsagi Vault",2,"vault-data",vaultId]. The authenticated plaintext is UTF-8 JSON with version: 2 and an items array. The browser checks authenticated contents and record schema. The server rejects all legacy writes, malformed v2 envelopes and stale revisions. Limits: 900,000 request bytes, 880,000 Base64 ciphertext characters, 5,000 records. The revision protects against accidental stale writes, not cryptographic replay by a malicious server.

## Unlocking, locking, backups

On unlock the browser derives a wrapping key and authenticates/decrypts the
random data key and encrypted records in a dedicated local worker. Passphrase buffers and raw plaintext byte arrays are overwritten in
finally blocks; key and decoded item references are discarded on lock, sign-out
or page navigation. JavaScript strings, garbage collection, browser internals,
clipboard copies and operating-system memory cannot be reliably wiped by the app.
The vault locks after three minutes of inactivity or when the unlocked tab
becomes hidden. Sign-out additionally ends the browser account session.

Encrypted JSON backups contain the v2 envelope. Online restore requires the original
passphrase and an empty vault. Updating a master passphrase creates a fresh salt and data key
and re-encrypts the current records; older backups still require the earlier
passphrase. Losing the passphrase has no server-side remedy. The downloadable, self-contained offline reader supports v2 backup recovery using local cryptography, a hash-restricted inline script/style policy, and no network connections. Backup copies and provider retention can outlast
deletion from the current vault. Plaintext JSON/CSV exports are generated locally,
after explicit warning and web-app passphrase confirmation; CSV neutralizes common
spreadsheet formula prefixes (JSON retains original values).

Account deletion is a gated feature requiring a server-held Supabase admin secret,
completed additive D1 migration and recent verified session. The Worker checks the
expected revision and atomically creates a minimal UUID deletion guard while
erasing the live encrypted envelope, then requests hard deletion of the Auth
user. If the second operation fails, the guard remains pending and prevents stale
writes; completion is not claimed until Auth deletion succeeds. Completed guards
are scheduled for removal after seven days; pending guards require retry or
operator reconciliation. Existing local downloads and provider-retained copies
are not purged by these live-store operations. A recent session, required AAL2 for enrolled accounts, and typed
confirmation permit deletion even if the master passphrase has been forgotten.

## Browser and server protections

The private app is served with a restrictive first-party CSP, HSTS,
frame-ancestors 'none', no-referrer, nosniff and no-store/no-transform headers.
The Worker validates session identity server-side, rejects cross-origin API
requests, uses parameterized D1 statements and does not trust client owner IDs.
Public marketing analytics is optional and is not loaded in private app, API,
authentication or security pages. Marketing and legal documentation are published at pulsagi.com/vault/; the dedicated application origin vault.pulsagi.com serves no marketing pages or analytics scripts. Same-origin API checks reject sibling-origin requests, and host-only cookies are not sent to the public site.
Content Security Policy does not establish that a compromised server serves
honest code. An integrity manifest published on the service is informational,
not an independently authenticated deployment attestation.

## Threat model

- Storage-only compromise: ciphertext and metadata may be exposed; long,
  randomly generated unique passphrases help resist offline guessing.
- Compromised sign-in/session: for enrolled users a primary-only session cannot
  retrieve the envelope. A stolen AAL2 session or an unenrolled account session
  can potentially retrieve ciphertext, though neither by itself decrypts it.
- Modified web application, malicious extensions, malware or compromised device:
  secrets may be exposed while unlocked; encryption at rest cannot remove this risk.
- Availability and rollback: provider outages, administrator compromise and
  malicious replay/deletion are not prevented by encryption alone.
- Account and connection metadata are not hidden from service providers.

## Verifiability and status

Public repository: https://github.com/shivam-guptas/pulsagi-vault-crypto

The public MIT-licensed v2 cryptographic reference includes the source, pinned dependency lockfile, reproducible build, synthetic tests, and a copy of the current browser encryption worker (/crypto-v2.js). The deployed worker exports only the active v2 primitives. Experimental passkey helpers are not part of the deployed worker API, and the server rejects nonempty passkey wraps. The main application repository remains private.
The release-hashes.txt manifest lists SHA-256 digests for the application bundle, v2 encryption worker and QR encoder module.
The snapshot and hashes are checked in automated tests; hashes need an
independent trusted reference to establish integrity against a compromised server.
They do not certify the server, account authentication or the complete app.

Development tests cover round-trip encryption, random nonce generation,
ciphertext-only output, wrong-passphrase and modified-ciphertext rejection,
non-extractable keys, account isolation, authorization, stale revision rejection
response protections, optional MFA enforcement, enrollment, invalid challenges,
server-issued session upgrade and device removal using synthetic provider responses. These are regression tests, not a penetration test,
formal cryptographic proof, or independent audit. Pulsagi Vault has not yet
commissioned an independent audit.

Planned: phishing-resistant MFA, versioned review
of memory-hard key derivation, operational recovery drills, continued offline
recovery compatibility, and independent review before commercial launch.

Security contact: security@pulsagi.com
Security policy: https://pulsagi.com/vault/security/disclosure/
Continuity plan: https://pulsagi.com/vault/security/continuity/
Privacy Policy: https://pulsagi.com/vault/privacy/

Standards and references:
- W3C Web Cryptography API: https://www.w3.org/TR/WebCryptoAPI/
- NIST SP 800-38D: https://csrc.nist.gov/pubs/sp/800/38/d/final
- OWASP Password Storage guidance: https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
- Supabase TOTP MFA: https://supabase.com/docs/guides/auth/auth-mfa/totp
- RFC 9116: https://www.rfc-editor.org/rfc/rfc9116.html
