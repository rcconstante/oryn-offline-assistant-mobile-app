import type { ChatEntry } from './historyStorage';

let loadCallback: ((entry: ChatEntry) => void) | null = null;

export function setLoadConversationCallback(cb: ((entry: ChatEntry) => void) | null) {
  loadCallback = cb;
}

export function triggerLoadConversation(entry: ChatEntry) {
  loadCallback?.(entry);
}
