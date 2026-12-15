import { demoCollections, isDemo } from "./demo";
import { api } from "../lib/api";
import type { Collection } from "../types";

export const collectionsService = {
  list: () => isDemo() ? demoCollections.list() : api.get<Collection[]>("/collections/"),
  get: (id: number) => isDemo() ? demoCollections.get(id) : api.get<Collection>(`/collections/${id}`),
  create: (name: string) => isDemo() ? demoCollections.create(name) : api.post<Collection>("/collections/", { name }),
  update: (id: number, name: string) =>
    isDemo() ? demoCollections.update(id, name) : api.patch<Collection>(`/collections/${id}`, { name }),
  remove: (id: number) => isDemo() ? demoCollections.remove(id) : api.delete(`/collections/${id}`),
};
