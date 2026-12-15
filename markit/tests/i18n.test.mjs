import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";

test("browser language, saved preferences and translated messages", async (t) => {
  const storage = new Map();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
    },
  });
  const server = await createServer({
    configFile: false, server: { middlewareMode: true, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
  t.after(() => server.close());
  const i18n = await server.ssrLoadModule("/src/lib/i18n.ts");
  const { detectLocale, setLocale, bookmarkCount, apiMessage } = i18n;
  assert.equal(detectLocale(null, ["es", "pt-BR", "en"]), "pt-BR");
  assert.equal(detectLocale("invalid", ["pt"]), "pt-BR");
  assert.equal(detectLocale(null, ["fr"]), "en-US");
  assert.equal(detectLocale("en-US", ["pt-BR"]), "en-US");

  setLocale("pt-BR");
  assert.equal(storage.get("markit:locale"), "pt-BR");
  assert.equal(bookmarkCount(1), "1 favorito");
  assert.equal(bookmarkCount(0), "0 favoritos");
  assert.equal(apiMessage("Incorrect email or password"), "E-mail ou senha incorretos");
  assert.equal(i18n.t("“{name}” created", { name: "A $& {name}" }), "Coleção “A $& {name}” criada");

  setLocale("en-US");
  assert.equal(bookmarkCount(2), "2 bookmarks");
  assert.equal(apiMessage("Incorrect email or password"), "Incorrect email or password");
});
