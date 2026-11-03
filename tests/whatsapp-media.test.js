import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { prepareAttachmentMessage, downloadWithDeclaredType } from "../src/whatsapp/message-media.js";

test("media compatibility preserves successful downloads and wraps each detached message once", async () => {
  const expected = { data: "c2FtcGxl" };
  const message = { id: { $1: "sample" }, from: "111@g.us", fromMe: false,
    downloadMedia: async () => expected };
  prepareAttachmentMessage(message);
  const download = message.downloadMedia;
  prepareAttachmentMessage(message);
  assert.equal(message.downloadMedia, download);
  assert.equal(await message.downloadMedia(), expected);
});

test("minified media error retries with declared MIME type and exact attachment/group identities", async () => {
  let fallbackCalls = 0;
  const message = { id: { $1: "sample" }, from: "111@g.us", fromMe: false,
    downloadMedia: async () => { throw new Error("t"); },
    client: { pupPage: { async evaluate(callback, identity) {
      fallbackCalls++;
      assert.equal(callback, downloadWithDeclaredType);
      assert.deepEqual(identity, { messageId: "sample", groupId: "111@g.us" });
      const rawMessage = Object.freeze({ id: { $1: "sample", fromMe: false }, from: "111@g.us",
        type: "image", mimetype: "image/jpeg", directPath: "/fixture",
        mediaData: { mediaStage: "RESOLVED" } });
      return vm.runInNewContext(`(${callback.toString()})(identity)`, {
        identity, AbortController,
        window: { require(name) {
          if (name === "WAWebCollections") return { Msg: { get: () => rawMessage } };
          if (name === "WAWebDownloadManager") return { downloadManager: {
            async downloadAndMaybeDecrypt(options) {
              assert.equal(options.mimetype, "image/jpeg");
              assert.equal(options.type, "image");
              assert.equal(options.downloadQpl.addAnnotations().addPoint(), options.downloadQpl);
              return new Uint8Array([1, 2, 3]);
            },
          } };
          throw new Error("Unexpected module");
        }, WWebJS: { arrayBufferToBase64Async: async bytes => Buffer.from(bytes).toString("base64") } },
      });
    } } } };
  const media = await prepareAttachmentMessage(message).downloadMedia();
  assert.equal(media.mimetype, "image/jpeg");
  assert.equal(media.data, "AQID");
  assert.equal(fallbackCalls, 1);
});

test("ordinary media errors retain normal retry behavior without the MIME fallback", async () => {
  const expected = new Error("Network unavailable");
  const message = { id: { _serialized: "sample" }, from: "111@g.us", fromMe: false,
    downloadMedia: async () => { throw expected; } };
  await assert.rejects(prepareAttachmentMessage(message).downloadMedia(), error => error === expected);
});

test("MIME fallback rejects a different group before downloading and preserves unavailable media", async () => {
  for (const [message, expected] of [
    [{ id: { $1: "sample", fromMe: false }, from: "222@g.us" }, "reject"],
    [null, "unavailable"],
    [{ id: { $1: "sample", fromMe: false }, from: "111@g.us", mediaData: { mediaStage: "REUPLOADING" } }, "unavailable"],
  ]) {
    const action = vm.runInNewContext(`(${downloadWithDeclaredType.toString()})(identity)`, {
      identity: { messageId: "sample", groupId: "111@g.us" },
      window: { require(name) {
        assert.equal(name, "WAWebCollections");
        return { Msg: { get: () => message, getMessagesById: async () => ({ messages: [] }) } };
      } },
    });
    if (expected === "reject") await assert.rejects(action, /identity/);
    else assert.equal(await action, null);
  }
});
