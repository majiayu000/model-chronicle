import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { expect, it } from "vitest";

function mount() {
  const listeners = {};
  const window = {
    __CHRONICLE_MODELS__: JSON.parse(
      readFileSync(
        new URL("../src/generated/models.json", import.meta.url),
        "utf8",
      ),
    ),
    location: { hash: "#/timeline" },
    addEventListener(type, fn) {
      listeners[type] = fn;
    },
    scrollTo() {},
  };
  const context = createContext({
    window,
    URL,
    URLSearchParams,
    DCLogic: class {
      setState(patch) {
        Object.assign(this.state, patch);
      }
    },
  });
  for (const file of [
    "catalog-tools",
    "chronicle",
    "chronicle-vm",
    "chronicle-route",
    "chronicle-ext",
    "chronicle-ext2",
  ]) {
    runInContext(
      readFileSync(
        new URL("../public/graph-v2/" + file + ".js", import.meta.url),
        "utf8",
      ),
      context,
    );
  }
  runInContext(
    readFileSync(
      new URL("../src/design/application.js", import.meta.url),
      "utf8",
    ) + "\nwindow.App = Component;",
    context,
  );
  const app = new window.App();
  app.componentDidMount();
  const pal = () => window.MC.ext2(app.state, (patch) => app.update(patch)).pal;
  const key = (event) => listeners.keydown({ preventDefault() {}, ...event });
  return { app, pal, key, mc: window.MC };
}

it.each([
  { key: "k", metaKey: true },
  { key: "k", ctrlKey: true },
  { key: "/" },
])("reopens the palette at the first result via %o", (shortcut) => {
  const { app, pal, key, mc } = mount();
  pal().openPal();
  const first = pal().hits[0].name;
  pal().onQ({ target: { value: "gpt" } });
  pal().showAll();
  pal().onKey({ key: "ArrowDown", preventDefault() {} });
  expect(pal().hits[1].active).toBe(true);
  key({ key: "Escape" });
  expect(pal().open).toBe(false);
  key(shortcut);
  expect(pal()).toMatchObject({ open: true, q: "", shown: 8, hasMore: true });
  expect(pal().hits[0].active).toBe(true);
  pal().onKey({ key: "Enter", preventDefault() {} });
  expect(app.state.view).toBe("detail");
  expect(mc.byId[app.state.id].name).toBe(first);
});
