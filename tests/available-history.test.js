import test from "node:test";
import assert from "node:assert/strict";
import { fetchAvailableHistory } from "../src/whatsapp/available-history.js";

const groupId = "111@g.us";
const message = (timestamp) => ({
  from: groupId,
  timestamp,
  id: { _serialized: `message-${timestamp}` },
});
function chatWith(messages) {
  const requests = [];
  return {
    isGroup: true,
    id: { _serialized: groupId },
    requests,
    fetchMessages: async ({ limit }) => {
      requests.push(limit);
      return messages.slice(-limit);
    },
  };
}

test("history grows a finite window until it crosses the lower timestamp boundary", async () => {
  const chat = chatWith(
    Array.from({ length: 500 }, (_, index) => message(index)),
  );
  const result = await fetchAvailableHistory(chat, {
    groupId,
    since: 150,
    limit: 1000,
  });
  assert.equal(result.boundaryReached, true);
  assert.deepEqual(chat.requests, [200, 400]);
});

test("short, empty, same-second and capped histories report incomplete", async () => {
  for (const [messages, since, limit] of [
    [[], 10, 1000],
    [[message(10)], 10, 1000],
    [Array.from({ length: 500 }, (_, index) => message(index)), -10, 300],
  ]) {
    const chat = chatWith(messages);
    const result = await fetchAvailableHistory(chat, { groupId, since, limit });
    assert.equal(result.boundaryReached, false);
    assert.ok(
      chat.requests.every(
        (requested) => Number.isFinite(requested) && requested <= limit,
      ),
    );
  }
});

test("history rejects a different chat or a foreign message before queueing", async () => {
  const wrongChat = chatWith([]);
  wrongChat.id._serialized = "222@g.us";
  await assert.rejects(
    fetchAvailableHistory(wrongChat, { groupId, since: 100, limit: 1000 }),
    /identity/,
  );
  const foreign = { ...message(1), from: "222@g.us" };
  await assert.rejects(
    fetchAvailableHistory(chatWith([foreign]), {
      groupId,
      since: 100,
      limit: 1000,
    }),
    /identity/,
  );
});
