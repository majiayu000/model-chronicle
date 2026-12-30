(async function () {
  const en = document.documentElement?.lang === "en";
  const t = (zh, english) => (en ? english : zh);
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
        status.textContent = t("引用已复制。", "Citation copied.");
      } catch {
        field.focus();
        field.select();
        status.textContent = t(
          "浏览器未允许自动复制，请复制上方已选中的引用。",
          "Clipboard access was denied. Copy the selected citation above.",
        );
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
    status.textContent = t(
      "模型数据加载失败，请刷新重试。仍可通过模型索引查看静态资料。",
      "Could not load model data. Refresh to try again. You can still browse the model index.",
    );
    console.error("Catalog data failed", error);
    return;
  }
  const params = new URLSearchParams(location.search);
  if (finder) {
    const labels = JSON.parse(
      document.getElementById("catalog-labels").textContent,
    );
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
          ? t("已选 ", "Selected ") + picks.size + " / 4"
          : t("可跨次搜索选择 2–4 个型号", "Select 2–4 models across searches"),
      );
      for (const id of picks) {
        const remove = document.createElement("button");
        remove.textContent = names.get(id) + " ×";
        remove.setAttribute(
          "aria-label",
          t("移除 ", "Remove ") + names.get(id),
        );
        remove.addEventListener("click", () => {
          togglePick(id);
          const button = buttons.get(id);
          (
            picked.querySelector("button") ||
            (button.isConnected ? button : finder.elements.namedItem("q"))
          ).focus({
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
        ? t("对比已选型号 →", "Compare selected models →")
        : selected.length > 4
          ? t("对比前 4 个型号", "Compare the first 4 models")
          : t(
              `对比这 ${ids.length} 个型号`,
              `Compare these ${ids.length} models`,
            );
    };
    const refreshButtons = () => {
      for (const [id, button] of buttons) {
        const active = picks.has(id);
        if (button.hidden) button.hidden = false;
        button.disabled = !active && picks.size === 4;
        if (button.getAttribute("aria-pressed") === String(active)) continue;
        button.setAttribute("aria-pressed", String(active));
        button.setAttribute(
          "aria-label",
          (active ? t("已选 ", "Selected ") : t("对比 ", "Compare ")) +
            names.get(id),
        );
        button.textContent = active
          ? t("✓ 已选", "✓ Selected")
          : t("＋ 对比", "＋ Compare");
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
      else if (value !== null) {
        field.value = value;
        // Keep stale language links narrow even when the catalog no longer lists that language.
        if (field.name === "language" && value && !field.value) {
          field.add(
            new Option(
              t("语言未收录", "Unlisted language"),
              value,
              false,
              true,
            ),
          );
        }
      }
    }
    more.open = advanced.some((field) => params.has(field.name));
    const update = () => {
      const query = new URLSearchParams(
        [...new FormData(finder)].filter(([, value]) => value !== ""),
      );
      const options = Object.fromEntries(query);
      const active = advanced.filter((field) => query.has(field.name)).length;
      count.textContent = active
        ? t(`（已选 ${active} 项）`, ` (${active} active)`)
        : "";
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
        ? t(
            "开始日期不能晚于结束日期。",
            "The start date must be on or before the end date.",
          )
        : !valid
          ? t(
              "请检查筛选条件，token 应为非负整数，价格应为非负数。",
              "Use nonnegative whole numbers for tokens and nonnegative numbers for prices.",
            )
          : `${selected.length} / ${models.length}` +
            t(" 个型号符合条件。", " models match. ") +
            (selected.length
              ? t(
                  "按规格或价格排序时，该项未核实的型号排在最后。",
                  "When sorting by a specification or price, unverified values come last.",
                )
              : t(
                  "可放宽筛选，未知规格不会被当作满足条件。",
                  "Try fewer filters. Unknown values do not count as matches.",
                ));
      exportButton.disabled = selected.length === 0;
      copyButton.disabled = !valid;
      share(query);
    };
    copyButton.addEventListener("click", async () => {
      const url = location.href;
      try {
        await navigator.clipboard.writeText(url);
        if (location.href === url)
          shareStatus.textContent = t(
            "筛选链接已复制。",
            "Filter link copied.",
          );
      } catch {
        if (location.href !== url) return;
        link.value = url;
        link.hidden = false;
        link.focus();
        link.select();
        shareStatus.textContent = t(
          "请手动复制已选中的链接。",
          "Copy the selected link manually.",
        );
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
    const appendReview = (container, model) => {
      if (!model?.review) return;
      const note = document.createElement("p");
      note.className = "review";
      note.textContent =
        t("复核说明 · ", "Review note · ") +
        t(model.review.zh, model.review.en);
      container.append(note);
    };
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
    const warning = t(
      "这组用量超过已记录的上下文或输出上限，金额仅作算术参考。",
      "This usage exceeds the recorded context or output limit. The calculated cost may not reflect a valid request.",
    );
    const money = (total) => {
      const precision =
        total > 0 && total < 1e-6
          ? { maximumSignificantDigits: 6 }
          : { minimumFractionDigits: 2, maximumFractionDigits: 6 };
      return total == null
        ? t(
            "请输入有效的非负整数用量。",
            "Enter nonnegative whole numbers for usage.",
          )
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
        output.textContent = t(
          "比较链接中的型号有误，请重新选择 2–4 个不同的型号。",
          "Invalid comparison link. Select 2–4 different models.",
        );
        return;
      }
      const board = document.getElementById("price-comparison");
      const edit = document.getElementById("edit-shortlist");
      edit.href = "./finder.html?cmp=" + ids.join(",");
      edit.textContent = t("重新选取型号", "Change models");
      basis.textContent = t(
        "每款按相同用量计算，单价为美元 / 百万 token。观测日期可能不同。点击金额查看依据。",
        "All models use the same token counts and requests. Rates are in USD per million tokens. Observation dates may differ. Select an amount to see the calculation.",
      );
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
          ? t(
              `${selected.length} 款型号的费用对比`,
              `Cost comparison for ${selected.length} models`,
            )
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
              [t("发布价", "Launch price"), launch],
              [t("最近观测价", "Latest observed price"), latest],
            ]) {
              const cell = document.createElement("div");
              cell.append(element("small", title));
              if (!p)
                cell.append(
                  element(
                    "span",
                    t("暂无完整价格", "Complete pricing unavailable"),
                  ),
                );
              else {
                const total = T.estimate(p, ...values);
                const link = element(
                  "a",
                  total == null
                    ? t("超出试算范围", "Outside calculation range")
                    : money(total),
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
                    t("，查看试算依据", ", view calculation"),
                );
                const date = p.observed_at || m.dates.ga || m.dates.announced;
                const source = element("a", date + " ↗");
                source.href =
                  p.key === "launch" ? "./" + m.id + ".html#sources" : p.source;
                source.setAttribute(
                  "aria-label",
                  m.name + " " + title + " " + date + t(" 来源", " source"),
                );
                cell.append(
                  link,
                  element(
                    "small",
                    `${t("输入", "Input")} $${p.input_per_mtok} / ${t("输出", "output")} $${p.output_per_mtok}`,
                  ),
                  source,
                );
                if (p.note) cell.append(element("small", p.note));
              }
              article.append(cell);
            }
            appendReview(article, m);
            if (exceedsLimit(m, values)) article.append(element("p", warning));
            board.append(article);
          }
        query.set("cmp", ids.join(","));
        history.replaceState(
          {},
          "",
          location.pathname + "?" + query + (location.hash || ""),
        );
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
    const requestedModel = params.get("model");
    const requestedPrice = params.get("price");
    const model = models.find((m) => m.id === requestedModel);
    if (!available.length) {
      output.textContent = t(
        "暂无可试算的价格资料。",
        "No prices are available for estimates.",
      );
      appendReview(basis, model);
      return;
    }
    const modelPrompt = model
      ? t(
          `${model.name} 暂无可试算的价格资料`,
          `No prices are available for ${model.name}`,
        )
      : requestedModel === null
        ? t("请先选择型号", "Choose a model first")
        : t("链接中的型号不可试算", "The linked model is unavailable");
    const pricePrompt = t(
      "链接中的价格依据不可用",
      "The linked price is unavailable",
    );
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
          ? pricePrompt +
            t("，请重新选择价格依据。", ". Select another price basis.")
          : requestedModel === null
            ? t("请选择要试算的型号。", "Select a model to estimate its cost.")
            : modelPrompt +
              t(
                "，请选择其他可试算的型号。",
                ". Choose another model with pricing.",
              );
        basis.replaceChildren();
        appendReview(basis, selectedModel || model);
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
          t(
            `${p.label} · 输入 $${p.input_per_mtok} / 输出 $${p.output_per_mtok} 每百万 token。${p.note || ""} 来源`,
            `${p.label} · Input $${p.input_per_mtok} / output $${p.output_per_mtok} per million tokens. ${p.note || ""} Sources`,
          ),
        ),
      );
      p.sources.forEach((url, i) => {
        const a = document.createElement("a");
        a.href = url;
        a.textContent = ` ${i + 1} `;
        a.setAttribute(
          "aria-label",
          t(
            `${selectedModel.name} 价格来源 ${i + 1}`,
            `${selectedModel.name} price source ${i + 1}`,
          ),
        );
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        basis.append(a);
      });
      if (total != null && exceedsLimit(selectedModel, values))
        basis.append(document.createTextNode(" " + warning));
      appendReview(basis, selectedModel);
      const query = new URLSearchParams(new FormData(calculator));
      history.replaceState(
        {},
        "",
        `${location.pathname}?${query}${location.hash || ""}`,
      );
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
