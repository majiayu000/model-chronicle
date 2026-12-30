import type { Model } from "../lib/schema";
import { sourceNotice } from "../lib/source-notice";
import application from "./application.js?raw";

declare const __CHRONICLE_RUNTIME_VERSION__: string;

declare global {
  interface Window {
    __CHRONICLE_MODELS__: Model[];
    MC: { sourceNotice: (url: string) => string };
  }
}

const en = document.documentElement.lang === "en";
const shared = en ? "../" : "./";
const logic = document.querySelector("script[data-dc-script]");
if (logic) logic.textContent = application;

function loadScript(path: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.async = false;
    script.src = `${shared}${path}?v=${__CHRONICLE_RUNTIME_VERSION__}`;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(en ? `Could not load script ${path}` : `无法加载界面脚本：${path}`));
    document.head.appendChild(script);
  });
}

async function boot() {
  // Only a fresh visit to the bare home page uses the saved preference.
  // Decide before preloading the runtime or trying to mount the Chinese app.
  if (!en && !location.search && !location.hash && !document.referrer.startsWith(location.origin + "/")) {
    try {
      if (localStorage.getItem("model-chronicle.locale") === "en") {
        location.replace(new URL("./en/", location.href));
        return;
      }
    } catch {
      // Storage may be disabled. The language links still work.
    }
  }
  const paths = [
    "graph-v2/vendor/react.production.min.js", "graph-v2/vendor/react-dom.production.min.js",
    "graph-v2/catalog-tools.js", "graph-v2/chronicle.js", "graph-v2/chronicle-timeline.js",
    "graph-v2/chronicle-visibility.js", "graph-v2/chronicle-route.js", "graph-v2/chronicle-vm.js", "graph-v2/chronicle-inspect.js",
    "graph-v2/chronicle-ext.js", "graph-v2/chronicle-ext2.js", "graph-v2/chronicle-forecast.js",
    "graph-v2/price-chart.js", "graph-v2/support.js",
  ];
  // Download in parallel while retaining the runtime's execution order.
  for (const path of paths) {
    const link = document.createElement("link");
    link.rel = "preload";
    link.as = "script";
    link.href = `${shared}${path}?v=${__CHRONICLE_RUNTIME_VERSION__}`;
    document.head.appendChild(link);
  }
  // The HTML preload, finder and calculator refer to the same versioned dataset.
  const catalog = document.querySelector<HTMLLinkElement>("#catalog-data")!;
  const response = await fetch(catalog.href);
  if (!response.ok) throw new Error(en ? `Could not load model data (HTTP ${response.status})` : `无法加载模型数据（HTTP ${response.status}）`);
  window.__CHRONICLE_MODELS__ = await response.json();
  window.MC = { sourceNotice: (url) => sourceNotice(url, en) };
  // The exported design runtime targets React 18's UMD API.
  await Promise.all(paths.map(loadScript));
}

boot().catch((error: unknown) => {
  console.error(error);
  const loading = document.getElementById("site-loading");
  if (loading) loading.dataset.state = "error";
  const message = document.getElementById("site-loading-message");
  if (message) message.textContent = en ? "Could not load Model Chronicle. Refresh the page to retry." : "界面加载失败，请刷新页面重试。";
  const help = document.getElementById("site-loading-help");
  if (help) help.hidden = false;
});
