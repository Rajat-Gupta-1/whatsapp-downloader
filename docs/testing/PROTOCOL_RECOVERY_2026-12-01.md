# WhatsApp connection rejection recovery

The shared staff logs were accessible. They showed Desktop 1.8.1 repeatedly entering connecting and then closing with numeric code 405, before any QR or ready event. Only structured support events were inspected. Operator credentials, document contents and staff account data were not accessed.

## Reproduction and correction

A disposable, unlinked socket using the pinned integration's bundled version 2.3000.1043857760 reproduced code 405 on the development computer. The official WhatsApp Web version lookup returned 2.3000.1056665813. The same socket and browser identity with that version reached a fresh QR. The actual corrected receive adapter also reached QR and persisted the successful version. No QR credentials were printed or scanned.

This matches the upstream reports of obsolete bundled versions causing 405 before linking. Upstream guidance also discourages blindly fetching the newest version on every connection. The correction uses a verified release version and performs a bounded official refresh only following 405. [Upstream rejection report](https://github.com/WhiskeySockets/Baileys/issues/2679), [upstream version guidance](https://github.com/WhiskeySockets/docs/blob/main/faq.mdx).

## Local verification

| Check | Result |
| --- | --- |
| Native regression including config compatibility, database backups, recovery, destinations and diagnostics | 192 passed |
| Receive adapter and protocol fixtures | 10 passed |
| Exact socket version passed to adapter, successful cache and reopening | Passed |
| Refresh on 405 with unchanged authentication fixture | Passed |
| Invalid/unavailable response, five-minute cooldown and explicit override | Passed |
| Eight-second lookup abort | Passed with a controlled timer |
| Corrupt and linked cache handling | Passed |
| Fresh source-adapter QR and successful-version cache | Passed without linking an account |
| Final packaged adapter under bundled Node runtime | Fresh QR and successful cache passed without linking |
| Final-payload isolated QA upgrade from 1.8.1 | Passed with settings, records, files and startup preference retained |
| Fresh install, repeat upgrade and uninstall | Passed with retained operational data |
| Payload privacy, source matching and bundled binary publishers | 2,299 files and 50 source assets passed |

The initial probe launched through a PowerShell pipeline encountered a host resource error and a transient 408. Repeating from the ordinary cmd environment produced the clear bundled-405 versus corrected-QR result above. The network probe's temporary credentials were discarded after closing its own socket.

Evidence is in test-results/protocol-recovery-native.log, test-results/protocol-recovery-adapter.log and test-results/protocol-recovery-source-qr.log. The source-only snapshot was taken before edits. Dependency pins and database schema remain unchanged.

Packaged evidence is in test-results/protocol-recovery-packaged-qr.log, test-results/protocol-recovery-upgrade.log, test-results/protocol-recovery-fresh.log and test-results/desktop-gap-artifact.json. Final installer SHA-256 is e3dca4f25cab345718f4d4fe013ef41d65e2049fd4f888c9de16026f592995f3. The installer remains unsigned.

## Staff check

Install the 1.8.2 desktop update over the stopped app in the same program folder and scope. Confirm either connected readiness with retained credentials or a QR requiring operator linking. Verify a harmless attachment after linking. Send Support logs again if it fails, including the selected protocol version and source. Fresh QR verification is separate from staff-account acceptance.
