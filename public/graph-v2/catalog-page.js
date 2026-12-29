(async function () {
  const script = document.querySelector("script[data-dataset]");
  const finder = document.getElementById("finder");
  const calculator = document.getElementById("calculator");
  document
    .querySelector("[data-copy-citation]")
    ?.addEventListener("click", async () => {
      const field = document.getElementById("citation");
      const status = document.getElementById("copy-status");
      try {
        await navigator.clipboard.writeText(field.value);
        status.textContent = "引用已复制。";
      } catch {
        field.focus();
        field.select();
        status.textContent = "浏览器未允许自动复制，请复制上方已选中的引用。";
      }
    });
  if (!finder && !calculator) return;
  const T = window.MCCatalog;
  let models;
  try {
    const response = await fetch(
      new URL(script.dataset.dataset, document.baseURI),
    );
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    models = await response.json();
  } catch (error) {
    const status = document.getElementById(
      finder ? "finder-status" : "estimate",
    );
    status.textContent =
      "模型数据加载失败，请刷新重试；仍可通过模型索引查看静态资料。";
    console.error("Catalog data failed", error);
    return;
  }
  const labels = JSON.parse(
    document.getElementById("catalog-labels").textContent,
  );
  const params = new URLSearchParams(location.search);
  if (finder) {
    let selected = models;
    const status = document.getElementById("finder-status");
    const exportButton = document.getElementById("export-selection");
    const container = document.querySelector("#finder-results .model-list");
    const nodes = new Map(
      [...container.children].map((el) => [el.dataset.modelId, el]),
    );
    const more = finder.querySelector("details");
    const advanced = [...more.querySelectorAll("[name]")];
    const count = document.getElementById("finder-count");
    const copyButton = document.getElementById("copy-selection");
    const link = document.getElementById("finder-link");
    const shareStatus = document.getElementById("share-status");
    const compare = document.getElementById("compare-selection");
    const cost = document.getElementById("price-selection");
    const shortlist = document.getElementById("shortlist");
    const picked = document.getElementById("picked");
    const clear = document.getElementById("clear-picks");
    // Share a shortlist independently of the current filters, including cross-vendor choices.
    const picks = new Set(
      (params.get("cmp") || "").split(",").filter((id) => nodes.has(id)),
    );
    if (picks.size > 4) picks.clear();
    const buttons = new Map(
      [...nodes].map(([id, node]) => [id, node.querySelector(".pick")]),
    );
    const names = new Map(models.map((m) => [m.id, m.name]));
    const displayPicks = () => {
      const ids = picks.size
        ? [...picks]
        : selected.slice(0, 4).map((m) => m.id);
      shortlist.hidden = !picks.size && !selected.length;
      clear.hidden = !picks.size;
      picked.replaceChildren(
        picks.size
          ? "已选 " + picks.size + " / 4"
          : "可跨次搜索选择 2–4 个型号",
      );
      for (const id of picks) {
        const remove = document.createElement("button");
        remove.textContent = names.get(id) + " ×";
        remove.setAttribute("aria-label", "移除 " + names.get(id));
        remove.addEventListener("click", () => {
          togglePick(id);
          (picked.querySelector("button") || buttons.get(id)).focus({
            preventScroll: true,
          });
        });
        picked.append(remove);
      }
      compare.hidden = ids.length < 2;
      cost.hidden = picks.size < 2;
      cost.href = "./calculator.html?cmp=" + ids.join(",");
      compare.href = "../#/compare?cmp=" + ids.join(",");
      compare.textContent = picks.size
        ? "对比已选型号 →"
        : selected.length > 4
          ? "对比前 4 个型号"
          : "对比这 " + ids.length + " 个型号";
    };
    const refreshButtons = () => {
      for (const [id, button] of buttons) {
        const active = picks.has(id);
        button.hidden = false;
        button.disabled = !active && picks.size === 4;
        button.setAttribute("aria-pressed", String(active));
        button.textContent = active ? "✓ 已选" : "＋ 对比";
      }
    };
    const share = (query) => {
      if (picks.size) query.set("cmp", [...picks].join(","));
      else query.delete("cmp");
      history.replaceState(
        {},
        "",
        location.pathname + (query.size ? "?" + query : "") + location.hash,
      );
      link.hidden = true;
      shareStatus.textContent = "";
      displayPicks();
    };
    const togglePick = (id) => {
      if (picks.has(id)) picks.delete(id);
      else if (picks.size < 4) picks.add(id);
      refreshButtons();
      share(new URLSearchParams(location.search));
    };
    container.addEventListener("click", (event) => {
      const button = event.target.closest(".pick");
      if (button) togglePick(button.closest("[data-model-id]").dataset.modelId);
    });
    clear.addEventListener("click", () => {
      picks.clear();
      refreshButtons();
      share(new URLSearchParams(location.search));
    });
    refreshButtons();
    for (const field of finder.elements) {
      if (!field.name) continue;
      const value = params.get(field.name);
      if (field.type === "checkbox") field.checked = value === "1";
      else if (value !== null) field.value = value;
    }
    more.open = advanced.some((field) => params.has(field.name));
    const update = () => {
      const query = new URLSearchParams(
        [...new FormData(finder)].filter(([, value]) => value !== ""),
      );
      const options = Object.fromEntries(query);
      const active = advanced.filter((field) => query.has(field.name)).length;
      count.textContent = active ? `（已选 ${active} 项）` : "";
      const invalidRange =
        options.from && options.to && options.from > options.to;
      const valid = !invalidRange && finder.checkValidity();
      selected = valid
        ? T.filter(
            T.search(models, options.q, labels),
            options,
            finder.dataset.asOf,
          )
        : [];
      container.replaceChildren(...selected.map((m) => nodes.get(m.id)));
      status.textContent = invalidRange
        ? "开始日期不能晚于结束日期。"
        : !valid
          ? "请检查筛选条件，token 应为非负整数，价格应为非负数。"
          : `${selected.length} / ${models.length} 个型号符合条件。${selected.length ? "按规格或价格排序时，该项未核实的型号排在最后。" : "可放宽筛选，未知规格不会被当作满足条件。"}`;
      exportButton.disabled = selected.length === 0;
      copyButton.disabled = !valid;
      share(query);
    };
    copyButton.addEventListener("click", async () => {
      const url = location.href;
      try {
        await navigator.clipboard.writeText(url);
        if (location.href === url) shareStatus.textContent = "筛选链接已复制。";
      } catch {
        if (location.href !== url) return;
        link.value = url;
        link.hidden = false;
        link.focus();
        link.select();
        shareStatus.textContent = "请手动复制已选中的链接。";
      }
    });
    finder.addEventListener("submit", (e) => e.preventDefault());
    finder.addEventListener("input", update);
    finder.addEventListener("reset", () => setTimeout(update, 0));
    exportButton.addEventListener("click", () =>
      T.download(selected, "model-selection.csv"),
    );
    update();
  }
  if (calculator) {
    const modelSelect = calculator.elements.namedItem("model");
    const priceSelect = calculator.elements.namedItem("price");
    const output = document.getElementById("estimate");
    const basis = document.getElementById("price-basis");
    const usageNames = ["input", "output", "requests"];
    for (const name of usageNames)
      if (params.has(name))
        calculator.elements.namedItem(name).value = params.get(name);
    calculator.addEventListener("submit", (e) => e.preventDefault());
    const usage = () =>
      usageNames.map(
        (name) => calculator.elements.namedItem(name).valueAsNumber,
      );
    const exceedsLimit = ({ specs }, [input, output]) =>
      (specs.context_window != null && input + output > specs.context_window) ||
      (specs.max_output != null && output > specs.max_output);
    const warning = "这组用量超过已记录的上下文或输出上限，金额仅作算术参考。";
    const money = (total) => {
      const precision =
        total > 0 && total < 1e-6
          ? { maximumSignificantDigits: 6 }
          : { minimumFractionDigits: 2, maximumFractionDigits: 6 };
      return total == null
        ? "请输入有效的非负整数用量。"
        : "$" + total.toLocaleString("en-US", precision) + " USD";
    };
    if (params.has("cmp")) {
      calculator.classList.add("compare-cost");
      modelSelect.closest("label").remove();
      priceSelect.closest("label").remove();
      const ids = params.get("cmp").split(",");
      const selected = ids.map((id) => models.find((m) => m.id === id));
      if (
        ids.length < 2 ||
        ids.length > 4 ||
        new Set(ids).size !== ids.length ||
        selected.some((m) => !m)
      ) {
        output.textContent =
          "比较链接中的型号有误，请重新选择 2–4 个不同的型号。";
        return;
      }
      const board = document.getElementById("price-comparison");
      const edit = document.getElementById("edit-shortlist");
      edit.href = "./finder.html?cmp=" + ids.join(",");
      edit.textContent = "重新选取型号";
      basis.textContent =
        "每款按相同用量计算，单价为美元 / 百万 token。观测日期可能不同。点击金额查看依据。";
      const element = (tag, text) => {
        const node = document.createElement(tag);
        node.textContent = text;
        return node;
      };
      const updateBatch = () => {
        const values = usage();
        const query = new URLSearchParams(new FormData(calculator));
        const valid =
          calculator.checkValidity() && values.every(Number.isSafeInteger);
        output.textContent = valid
          ? selected.length + " 款型号的费用对比"
          : money(null);
        board.replaceChildren();
        if (valid)
          for (const m of selected) {
            const article = document.createElement("article");
            const name = element("a", m.name);
            name.href = "./" + m.id + ".html";
            const label = element("h3", "");
            label.append(name);
            article.append(label);
            const prices = T.priceOptions(m);
            const launch = prices.find((p) => p.key === "launch");
            const latest = prices.filter((p) => p.key !== "launch").at(-1);
            for (const [title, p] of [
              ["发布价", launch],
              ["最近观测价", latest],
            ]) {
              const cell = document.createElement("div");
              cell.append(element("small", title));
              if (!p) cell.append(element("span", "暂无完整价格"));
              else {
                const total = T.estimate(p, ...values);
                const link = element(
                  "a",
                  total == null ? "超出试算范围" : money(total),
                );
                link.href =
                  "./calculator.html?model=" +
                  m.id +
                  "&price=" +
                  p.key +
                  "&" +
                  query;
                link.setAttribute(
                  "aria-label",
                  m.name +
                    " " +
                    title +
                    " " +
                    link.textContent +
                    "，查看试算依据",
                );
                const date = p.observed_at || m.dates.ga || m.dates.announced;
                const source = element("a", date + " ↗");
                source.href =
                  p.key === "launch" ? "./" + m.id + ".html#sources" : p.source;
                source.setAttribute(
                  "aria-label",
                  m.name + " " + title + " " + date + " 来源",
                );
                cell.append(
                  link,
                  element(
                    "small",
                    "输入 $" +
                      p.input_per_mtok +
                      " / 输出 $" +
                      p.output_per_mtok,
                  ),
                  source,
                );
                if (p.note) cell.append(element("small", p.note));
              }
              article.append(cell);
            }
            if (exceedsLimit(m, values)) article.append(element("p", warning));
            board.append(article);
          }
        query.set("cmp", ids.join(","));
        history.replaceState({}, "", location.pathname + "?" + query);
      };
      calculator.addEventListener("input", updateBatch);
      updateBatch();
      return;
    }

    const available = models.filter((m) => T.priceOptions(m).length);
    available.sort((a, b) => a.name.localeCompare(b.name));
    modelSelect.replaceChildren(
      ...available.map((m) => new Option(m.name, m.id)),
    );
    if (!available.length) {
      output.textContent = "暂无可试算的价格资料。";
      return;
    }
    const requestedModel = params.get("model");
    const requestedPrice = params.get("price");
    const model = models.find((m) => m.id === requestedModel);
    const modelPrompt = model
      ? `${model.name} 暂无可试算的价格资料`
      : requestedModel === null
        ? "请先选择型号"
        : "链接中的型号不可试算";
    const pricePrompt = "链接中的价格依据不可用";
    const showPrompt = (select, label) => {
      const option = new Option(label, "");
      option.disabled = true;
      select.prepend(option);
      select.value = "";
    };
    modelSelect.disabled = false;
    if (available.some((m) => m.id === requestedModel))
      modelSelect.value = requestedModel;
    else if (requestedModel !== null || requestedPrice !== null)
      showPrompt(modelSelect, modelPrompt);
    let choices, selectedModel;
    const setPrices = () => {
      const m = available.find((m) => m.id === modelSelect.value);
      selectedModel = m;
      choices = [];
      priceSelect.disabled = !m;
      if (!m) {
        priceSelect.replaceChildren();
        return;
      }
      choices = T.priceOptions(m);
      priceSelect.replaceChildren(
        ...choices.map((p) => new Option(p.label, p.key)),
      );
    };
    const update = () => {
      const p = choices.find((p) => p.key === priceSelect.value);
      if (!p) {
        // Leave the original link intact until a new model/price is selected.
        output.textContent = modelSelect.value
          ? pricePrompt + "，请重新选择价格依据。"
          : requestedModel === null
            ? "请选择要试算的型号。"
            : modelPrompt + "，请选择其他可试算的型号。";
        basis.replaceChildren();
        return;
      }
      const values = usage();
      const total =
        calculator.checkValidity() && values.every(Number.isSafeInteger)
          ? T.estimate(p, ...values)
          : null;
      output.textContent = money(total);
      basis.replaceChildren(
        document.createTextNode(
          `${p.label}；输入 $${p.input_per_mtok} / 输出 $${p.output_per_mtok} 每百万 token。${p.note || ""} 来源：`,
        ),
      );
      p.sources.forEach((url, i) => {
        const a = document.createElement("a");
        a.href = url;
        a.textContent = ` ${i + 1} `;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        basis.append(a);
      });
      if (total != null && exceedsLimit(selectedModel, values))
        basis.append(document.createTextNode(" " + warning));
      const query = new URLSearchParams(new FormData(calculator));
      history.replaceState({}, "", `${location.pathname}?${query}`);
    };
    setPrices();
    if (requestedPrice !== null && choices.length) {
      if (choices.some((p) => p.key === requestedPrice))
        priceSelect.value = requestedPrice;
      else showPrompt(priceSelect, pricePrompt);
    }
    calculator.addEventListener("input", (e) => {
      if (e.target === modelSelect) setPrices();
      update();
    });
    update();
  }
})();
