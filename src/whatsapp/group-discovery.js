import { validateGroupId } from "../storage/safe-paths.js";

// Runs inside the library's own page. Read only IDs/titles, avoiding the
// broken all-chat serializer and its unrelated last-message/participant reads.
export function readGroupDescriptors(wantedGroupId) {
  const collections = window.require("WAWebCollections");
  const chats = wantedGroupId
    ? [
        collections.Chat.get(
          window.require("WAWebWidFactory").createWid(wantedGroupId),
        ),
      ].filter(Boolean)
    : collections.Chat.getModelsArray();
  return chats.flatMap((chat) => {
    const legacy = chat.id?._serialized;
    const current = chat.id?.$1;
    const groupId = typeof legacy === "string" ? legacy : current;
    if (typeof groupId !== "string" || !/^\d+(?:-\d+)?@g\.us$/.test(groupId))
      return [];
    if (
      typeof legacy === "string" &&
      typeof current === "string" &&
      legacy !== current
    )
      throw new Error("WhatsApp returned conflicting group identifiers.");
    return [{ groupId, groupName: chat.formattedTitle ?? chat.name ?? "" }];
  });
}

export async function discoverGroups(page, wantedGroupId) {
  if (wantedGroupId) validateGroupId(wantedGroupId);
  const groups = await page.evaluate(readGroupDescriptors, wantedGroupId);
  if (!Array.isArray(groups)) throw new Error("Invalid WhatsApp group list.");
  const knownIds = new Set();
  for (const group of groups) {
    validateGroupId(group.groupId);
    if (typeof group.groupName !== "string" || knownIds.has(group.groupId))
      throw new Error("Invalid or repeated WhatsApp group descriptor.");
    if (wantedGroupId && group.groupId !== wantedGroupId)
      throw new Error("History chat identity does not match the configured group.");
    knownIds.add(group.groupId);
  }
  return groups.sort((first, second) =>
    first.groupName.localeCompare(second.groupName),
  );
}
