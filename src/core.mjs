export const STORE_KEY = "mizan-video.v1";

export const emptyState = () => ({
  channel: null,
  videos: [],
  comments: {},
  playlists: [],
  subscriptions: [],
  history: [],
  reactions: {}
});

export function normalizeText(value, max = 240) {
  return String(value ?? "").trim().replace(/\s+/g, " ").slice(0, max);
}

export function safeState(value) {
  const base = emptyState();
  if (!value || typeof value !== "object") return base;
  return {
    ...base,
    channel: value.channel && typeof value.channel === "object" ? value.channel : null,
    videos: Array.isArray(value.videos) ? value.videos.filter((v) => v && typeof v === "object") : [],
    comments: value.comments && typeof value.comments === "object" ? value.comments : {},
    playlists: Array.isArray(value.playlists) ? value.playlists.filter((p) => p && typeof p === "object") : [],
    subscriptions: Array.isArray(value.subscriptions) ? value.subscriptions.filter(Boolean) : [],
    history: Array.isArray(value.history) ? value.history.filter(Boolean) : [],
    reactions: value.reactions && typeof value.reactions === "object" ? value.reactions : {}
  };
}

export function createVideo({ title, description, fileName, mimeType, objectUrl }) {
  const cleanTitle = normalizeText(title, 120);
  if (!cleanTitle) throw new Error("أدخل عنواناً للفيديو.");
  if (!objectUrl) throw new Error("اختر ملف فيديو أولاً.");
  return {
    id: crypto.randomUUID(),
    title: cleanTitle,
    description: normalizeText(description, 2000),
    fileName: normalizeText(fileName, 180) || "video",
    mimeType: normalizeText(mimeType, 120) || "video/*",
    objectUrl,
    createdAt: Date.now(),
    visibility: "public"
  };
}

export function searchVideos(videos, query) {
  const q = normalizeText(query, 100).toLocaleLowerCase("ar");
  if (!q) return videos;
  return videos.filter((video) => `${video.title} ${video.description ?? ""}`.toLocaleLowerCase("ar").includes(q));
}

export function toggleListItem(list, item) {
  return list.includes(item) ? list.filter((value) => value !== item) : [...list, item];
}

export function addUniqueFirst(list, item, limit = 100) {
  return [item, ...list.filter((value) => value !== item)].slice(0, limit);
}
