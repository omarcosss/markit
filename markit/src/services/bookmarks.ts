import { demoBookmarks, isDemo } from "./demo";
import { api } from "../lib/api";
import type { Bookmark, ScrapeResult } from "../types";

export const bookmarksService = {
  scrape: (url: string) =>
    isDemo() ? demoBookmarks.scrape(url) : api.post<ScrapeResult>("/bookmarks/scrape", { url }),

  list: (collection_id?: number) => {
    if (isDemo()) return demoBookmarks.list(collection_id);
    const query = collection_id ? `?collection_id=${collection_id}` : "";
    return api.get<Bookmark[]>(`/bookmarks/${query}`);
  },

  create: (data: Omit<Bookmark, "id" | "created_at">) =>
    isDemo() ? demoBookmarks.create(data) : api.post<Bookmark>("/bookmarks/", data),

  update: (id: number, data: Partial<Bookmark>) =>
    isDemo() ? demoBookmarks.update(id, data) : api.patch<Bookmark>(`/bookmarks/${id}`, data),

  remove: (id: number) =>
    isDemo() ? demoBookmarks.remove(id) : api.delete(`/bookmarks/${id}`),
};
