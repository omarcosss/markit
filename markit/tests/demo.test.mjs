import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";

test("demo data stays in the tab and resets on exit", async (t) => {
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: () => "en-US" },
  });
  let storage = new Map();
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    value: {
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
      removeItem: key => storage.delete(key),
    },
  });
  globalThis.window = new EventTarget();
  const fetch = t.mock.method(globalThis, "fetch", async () => new Response("{}", { status: 401 }));

  async function loadTab() {
    const server = await createServer({
      configFile: false, server: { middlewareMode: true, ws: false, hmr: false, watch: null },
      optimizeDeps: { noDiscovery: true },
    });
    t.after(() => server.close());
    return {
      demo: await server.ssrLoadModule("/src/services/demo.ts"),
      users: (await server.ssrLoadModule("/src/services/users.ts")).usersService,
      bookmarks: (await server.ssrLoadModule("/src/services/bookmarks.ts")).bookmarksService,
      collections: (await server.ssrLoadModule("/src/services/collections.ts")).collectionsService,
    };
  }

  const { demo, users, bookmarks, collections } = await loadTab();
  demo.startDemo();
  assert.equal((await users.me()).name, "Demo Guest");
  await assert.rejects(users.remove("password"), /Unavailable in demo/);
  const original = await bookmarks.list();
  assert.ok(original.some(b => b.url === "https://github.com/omarcosss/markit"));
  await bookmarks.remove(original[0].id);
  const folder = await collections.create("Test");
  await collections.update(folder.id, "Updated");
  await assert.rejects(bookmarks.scrape("javascript:alert(1)"));
  const fields = await bookmarks.scrape("https://example.org/private");
  const link = await bookmarks.create({ ...fields, collection_id: null });
  await bookmarks.update(link.id, { title: "Private", collection_id: folder.id });

  const firstTab = storage;
  storage = new Map();
  const visitor = await loadTab();
  assert.equal(visitor.demo.isDemo(), false);
  visitor.demo.startDemo();
  assert.deepEqual((await visitor.bookmarks.list()).map(b => b.url), original.map(b => b.url));
  assert.ok(!(await visitor.collections.list()).some(c => c.name === "Updated"));

  storage = firstTab;
  const reload = await loadTab();
  assert.equal((await reload.collections.get(folder.id)).bookmark_count, 1);
  assert.equal((await reload.collections.get(folder.id)).name, "Updated");
  assert.equal((await reload.bookmarks.list(folder.id))[0].title, "Private");
  await reload.collections.remove(folder.id);
  assert.equal((await reload.bookmarks.list())[0].collection_id, null);
  await reload.users.logout();
  assert.equal(storage.size, 0);
  assert.equal(reload.demo.isDemo(), false);
  assert.equal(fetch.mock.callCount(), 0);

  await assert.rejects(reload.users.me());
  assert.equal(fetch.mock.callCount(), 1);
  reload.demo.startDemo();
  assert.deepEqual((await reload.bookmarks.list()).map(b => b.url), original.map(b => b.url));
});
