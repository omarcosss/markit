import { t } from "../lib/i18n";
import type { Bookmark, Collection, ScrapeResult, User } from "../types/index.ts";

const KEY = "markit:demo:v1";

interface Demo {
  user: User;
  collections: Collection[];
  bookmarks: Bookmark[];
  nextId: number;
}

function seed(): Demo {
  const date = (days: number) => new Date(Date.now() - days * 86400000).toISOString();
  const collections = ["Marcos Costa", "Frontend", "Backend", "Design & UX"].map((name, i) => ({
    id: i + 1, name, created_at: date(90), bookmark_count: 0,
  }));
  const links: [number, string, string, string, number][] = [
    [1, t("Marcos Costa · Portfolio"), "https://marcosc.dev", t("Explore my work and get in touch."), 0],
    [1, t("Markit · Source code"), "https://github.com/omarcosss/markit", t("Explore the React frontend and FastAPI backend behind this demo."), 1],
    [1, t("Marcos on GitHub"), "https://github.com/omarcosss", t("More projects and repositories."), 2],
    [2, "React", "https://react.dev", t("Components, state and hooks for interactive interfaces."), 3],
    [3, "FastAPI", "https://fastapi.tiangolo.com", t("Building typed APIs in Python."), 5],
    [4, "React Aria", "https://react-spectrum.adobe.com/react-aria/", t("Accessible menus, dialogs and form controls."), 6],
    [2, t("TypeScript Handbook"), "https://www.typescriptlang.org/docs/handbook/intro.html", t("A guide to typing application data."), 9],
    [4, "Tailwind CSS", "https://tailwindcss.com", t("Responsive layouts and utility classes."), 12],
    [3, "SQLAlchemy", "https://www.sqlalchemy.org", t("Mapping Python models to relational data."), 15],
    [2, "Vite", "https://vite.dev", t("Development server and production builds."), 23],
    [3, "Pydantic", "https://docs.pydantic.dev", t("Validating API requests and responses."), 32],
    [4, "Iconoir", "https://iconoir.com", t("The icon library used in Markit."), 45],
  ];
  const bookmarks = links.map(([collection_id, title, url, description, days], i) => {
    const domain = new URL(url).hostname;
    return {
      id: i + 1, title, url, description, domain, collection_id, created_at: date(days),
      thumbnail: null, favicon: `https://www.google.com/s2/favicons?domain=${domain}&sz=64`,
    };
  });
  return {
    user: { id: 0, name: t("Demo Guest"), email: "demo@example.com", is_active: true, created_at: date(90) },
    collections, bookmarks, nextId: bookmarks.length + 1,
  };
}

function restore(): Demo | null {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "null");
  } catch {
    return null;
  }
}

// Keep the active mode in memory so losing storage never routes demo writes to the API.
let active = restore();

export function isDemo() {
  return active !== null;
}

function save(data: Demo) {
  for (const collection of data.collections) {
    collection.bookmark_count = data.bookmarks.filter(b => b.collection_id === collection.id).length;
  }
  try {
    sessionStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    throw new Error(t("Unable to save the demo. Check your browser storage settings."));
  }
  active = data;
}

export function startDemo() {
  save(seed());
}

export function endDemo() {
  sessionStorage.removeItem(KEY);
  active = null;
}

function snapshot() {
  if (!active) throw new Error(t("Demo session ended."));
  return structuredClone(active);
}

function find<T extends { id: number }>(items: T[], id: number): T {
  const item = items.find(item => item.id === id);
  if (!item) throw new Error(t("Item not found"));
  return item;
}

function metadata(url: string): ScrapeResult {
  if (!URL.canParse(url) || !/^https?:\/\//i.test(url)) throw new Error(t("Enter a valid HTTP or HTTPS URL"));
  const domain = new URL(url).hostname;
  // Never send a visitor's URL to a scraper or favicon service.
  return { url, domain, title: domain, description: null, favicon: null, thumbnail: null };
}

export const demoUser = async () => snapshot().user;

export const demoBookmarks = {
  async scrape(url: string) {
    return metadata(url);
  },
  async list(collectionId?: number) {
    const { bookmarks } = snapshot();
    return collectionId === undefined ? bookmarks : bookmarks.filter(b => b.collection_id === collectionId);
  },
  async create(fields: Omit<Bookmark, "id" | "created_at">) {
    const data = snapshot();
    if (fields.collection_id !== null) find(data.collections, fields.collection_id);
    const bookmark = { ...fields, id: data.nextId++, created_at: new Date().toISOString() };
    data.bookmarks.unshift(bookmark);
    save(data);
    return bookmark;
  },
  async update(id: number, fields: Partial<Bookmark>) {
    const data = snapshot();
    const bookmark = find(data.bookmarks, id);
    if (fields.collection_id != null) find(data.collections, fields.collection_id);
    if (fields.url !== undefined && fields.url !== bookmark.url) {
      bookmark.domain = metadata(fields.url).domain;
      bookmark.favicon = null;
    }
    Object.assign(bookmark, fields);
    save(data);
    return bookmark;
  },
  async remove(id: number) {
    const data = snapshot();
    data.bookmarks = data.bookmarks.filter(b => b.id !== id);
    save(data);
  },
};

export const demoCollections = {
  async list() {
    return snapshot().collections;
  },
  async get(id: number) {
    return find(snapshot().collections, id);
  },
  async create(name: string) {
    const data = snapshot();
    const collection = { name, id: data.nextId++, created_at: new Date().toISOString(), bookmark_count: 0 };
    data.collections.push(collection);
    save(data);
    return collection;
  },
  async update(id: number, name: string) {
    const data = snapshot();
    const collection = find(data.collections, id);
    collection.name = name;
    save(data);
    return collection;
  },
  async remove(id: number) {
    const data = snapshot();
    data.collections = data.collections.filter(c => c.id !== id);
    for (const bookmark of data.bookmarks) {
      if (bookmark.collection_id === id) bookmark.collection_id = null;
    }
    save(data);
  },
};
