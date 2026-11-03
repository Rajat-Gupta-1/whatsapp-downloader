# ADR-003: bounded available-history checks with conservative checkpoints

Status: selected design; real-account history visibility unverified, 28 October 2026.

Context: [Chat.fetchMessages](https://docs.wwebjs.dev/Chat.html) returns recent messages and can expose less than requested. The installed implementation loads earlier messages until its limit or no further exposed messages. This does not prove that WhatsApp retains the entire interval.

Decision: grow a finite recent-message window to the configured cap; require a returned timestamp strictly earlier than the scan's lower boundary before recording that the exposed window crosses it. A cap, empty response or no progress reports incomplete. Queue eligible messages that are available even when coverage is incomplete.

Use a stable through-time (the previous full second), a one-second overlapping lower checkpoint and message-ID uniqueness. Only after every returned eligible message is durably accepted/identified may a boundary-reaching scan advance checkedThrough. A scan checkpoint records observation, not download completion. Keep failed/pending file records independently.

Consequences: repeat scans are safe and gaps are visible. Some short/new/truncated chats will remain incomplete even though all currently exposed files were queued. Never substitute unlimited history or silently skip past gaps. No adapter can guarantee discovery of deleted/expired messages; revisit the approach if real UAT cannot meet the approved best-effort outcome.
