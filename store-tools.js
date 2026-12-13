// Loaded before Firebase. Only the owner dashboard creates editing controls.
const storeTools = (() => {
  const titles = { services: "Digital Services", juices: "Fresh Juice" };
  const starterSizes = () =>
    [100, 200].map((grams) => ({
      id: "default-" + grams,
      grams,
      price: null,
      available: false,
    }));
  const data = {
    services: [
      ["Printouts", "Print documents and assignments from your files.", "page"],
      ["Xerox / Photocopying", "Make copies of documents and notes.", "page"],
      [
        "Card Designing",
        "Personalised invitations and greeting cards.",
        "design",
      ],
      [
        "Story Writing",
        "Original stories for your theme and audience.",
        "story",
      ],
      [
        "School Projects",
        "Help with research, layout and presentation.",
        "project",
      ],
    ].map(([name, description, unit], i) => ({
      name,
      description,
      unit,
      id: "service-" + i,
      available: true,
      price: null,
    })),
    juices: [
      "Fresh Orange Juice",
      "Mausambi (Sweet Lime) Juice",
      "Anar (Pomegranate) Juice",
      "Pineapple Juice",
      "Mixed Fruit Juice",
      "Lauki (Bottle Gourd) Juice",
      "Cucumber Juice",
    ].map((name, i) => ({
      name,
      id: "juice-" + i,
      available: false,
      sizes: starterSizes(),
    })),
  };
  const panel =
    "bg-white border rounded-2xl p-4 space-y-2 text-xs text-slate-700";
  const action = "bg-emerald-700 text-white rounded-xl px-3 py-2 font-bold";
  const field = "block w-full min-w-0 border rounded-xl p-2 text-sm";
  const byId = (id) => document.getElementById(id);
  function node(parent, tag, text = "", cls = "") {
    const el = document.createElement(tag);
    el.textContent = text;
    el.className = cls;
    parent.append(el);
    return el;
  }
  function button(parent, label, click, cls = action) {
    const b = node(parent, "button", label, cls);
    b.type = "button";
    b.onclick = click;
    return b;
  }
  const positive = (n) => Number.isFinite(n) && n > 0;
  let extra = [],
    ready = false;
  function render() {
    extra = [];
    for (const [key, title] of Object.entries(titles)) {
      const root = byId("view-" + key);
      root.replaceChildren();
      node(root, "h2", title, "font-extrabold text-lg");
      for (const item of data[key]) {
        const service = key === "services";
        if (service && !item.available) continue;
        const card = node(root, "article", "", panel);
        node(card, "h3", item.name, "text-sm font-bold break-words");
        if (service) {
          node(card, "p", item.description, "break-words");
          if (!positive(item.price)) {
            node(card, "p", "Per " + item.unit);
            const link = node(
              card,
              "a",
              "Request a quote",
              action + " inline-block",
            );
            link.href =
              supportChat +
              "?text=" +
              encodeURIComponent(
                "Please send me a quote for " + item.name + ".",
              );
            link.target = "_blank";
            link.rel = "noopener";
            continue;
          }
        }
        const options = service
          ? [item]
          : item.sizes.filter(
              (s) =>
                item.available &&
                s.available &&
                positive(s.grams) &&
                positive(s.price),
            );
        if (!options.length) {
          node(
            card,
            "p",
            [
              ...item.sizes.map((s) => s.grams + " g"),
              "Currently unavailable",
            ].join(" · "),
            "font-semibold text-slate-500",
          );
          continue;
        }
        const select = node(card, "select", "", field);
        select.setAttribute("aria-label", item.name + " size and price");
        for (const size of options) {
          const unit = service ? item.unit : size.grams + " g";
          const id = service
            ? item.id
            : item.id + "-" + size.id + "-" + size.grams;
          extra.push({
            id,
            name: item.name,
            unit,
            price: size.price,
            available: true,
            extra: true,
          });
          node(select, "option", unit + " · ₹" + size.price.toFixed(2)).value =
            id;
        }
        if (service) {
          select.hidden = true;
          select.className = "hidden";
          node(card, "p", "₹" + item.price.toFixed(2) + " per " + item.unit);
        }
        button(card, "Add to basket", () => addToCart(select.value));
      }
      if (!root.querySelector("article"))
        node(root, "p", "Currently unavailable");
    }
  }
  function load(d) {
    for (const key of Object.keys(titles))
      if (Array.isArray(d[key])) data[key] = d[key];
    ready = true;
    render();
    renderBasket();
    updateCartUI();
  }
  function input(parent, label, obj, key, type = "text") {
    const wrap = node(parent, "label", label, "block min-w-0");
    const el = node(
      wrap,
      "input",
      "",
      type === "checkbox" ? "ml-2 accent-emerald-700" : field,
    );
    el.type = type;
    if (type === "checkbox") {
      el.checked = obj[key];
      el.onchange = () => (obj[key] = el.checked);
      return;
    }
    el.value = obj[key] ?? "";
    if (type === "number") {
      el.min = "0.01";
      el.step = "0.01";
    }
    el.required = key !== "price";
    el.oninput = () =>
      (obj[key] =
        type === "number"
          ? el.value === ""
            ? null
            : Number(el.value)
          : el.value.trim());
  }
  function editor(root, key) {
    const section = node(root, "details", "", panel);
    node(section, "summary", titles[key], "cursor-pointer font-bold text-sm");
    const form = node(section, "form", "", "space-y-3");
    const service = key === "services";
    let draft, version;
    section.ontoggle = () => {
      if (!section.open) return;
      if (!ready) {
        form.textContent = "Waiting for store settings. Reopen when connected.";
        return;
      }
      version = JSON.stringify(data[key]);
      draft = JSON.parse(version);
      draw();
    };
    function draw() {
      form.replaceChildren();
      draft.forEach((item, i) => {
        const row = node(form, "fieldset", "", "space-y-2 border-b pb-3");
        input(row, "Name", item, "name");
        input(
          row,
          service ? "Available and visible" : "Available",
          item,
          "available",
          "checkbox",
        );
        if (service) {
          input(row, "Description", item, "description");
          input(row, "Price in ₹ (blank for quote)", item, "price", "number");
          input(row, "Pricing unit (e.g. page)", item, "unit");
          for (const delta of [-1, 1])
            if (draft[i + delta])
              button(
                row,
                delta < 0 ? "Move up" : "Move down",
                () => {
                  draft.splice(i, 1);
                  draft.splice(i + delta, 0, item);
                  draw();
                },
                "mr-3 text-emerald-700 underline py-2",
              );
        } else {
          node(
            row,
            "p",
            "Enter a price and enable each size to sell it. Leave unpriced sizes unchecked.",
          );
          item.sizes.forEach((size, j) => {
            const group = node(
              row,
              "div",
              "",
              "grid grid-cols-2 gap-2 bg-slate-50 p-2 rounded-xl",
            );
            input(group, "Grams", size, "grams", "number");
            input(group, "Price in ₹", size, "price", "number");
            input(group, "Available", size, "available", "checkbox");
            button(
              group,
              "Remove size",
              () => {
                item.sizes.splice(j, 1);
                draw();
              },
              "text-red-700",
            );
          });
          button(row, "Add size", () => {
            item.sizes.push({ id: crypto.randomUUID(), available: true });
            draw();
          });
        }
      });
      button(form, service ? "Add service" : "Add juice", () => {
        draft.push({
          id: key + "-" + crypto.randomUUID(),
          name: "",
          available: true,
          ...(service
            ? { description: "", price: null, unit: "service" }
            : { sizes: starterSizes() }),
        });
        draw();
        form.querySelector("fieldset:last-of-type input").focus();
      });
      node(form, "button", "Save " + titles[key], action + " ml-2").type =
        "submit";
    }
    form.onsubmit = async (e) => {
      e.preventDefault();
      if (!window.hmOwner || !ready) return;
      if (JSON.stringify(data[key]) !== version)
        return alert("Settings changed. Reopen this editor to reload.");
      for (const x of draft) {
        if (
          !x.name ||
          (service
            ? !x.description ||
              !x.unit ||
              (x.price !== null && !positive(x.price))
            : x.sizes.some(
                (s) =>
                  !positive(s.grams) ||
                  ((s.available || s.price != null) && !positive(s.price)),
              ))
        )
          return alert("Check names, descriptions, units and positive values.");
        if (
          !service &&
          new Set(x.sizes.map((s) => s.grams)).size !== x.sizes.length
        )
          return alert("Each size needs a different weight.");
      }
      e.submitter.disabled = true;
      try {
        await hmFirebase.saveSettings({ [key]: draft });
        section.open = false;
        alert("Saved " + titles[key]);
      } catch (err) {
        alert(err.message);
      } finally {
        e.submitter.disabled = false;
      }
    };
  }
  let ctx,
    status,
    indicator,
    seen,
    latest,
    nextTone = 0;
  const enabled = () => localStorage.hmSound === "on";
  async function unlock() {
    ctx ??= new AudioContext();
    await ctx.resume();
    status.textContent = "Audio ready on this device.";
  }
  function play() {
    if (!window.hmOwner) return;
    if (ctx?.state !== "running") {
      status.textContent = "Tap Test sound to allow audio.";
      return;
    }
    const start = Math.max(ctx.currentTime, nextTone);
    const notes = localStorage.hmTone === "ring" ? [660, 880, 990, 880] : [880];
    notes.forEach((hz, i) => {
      const t = start + i * 0.18,
        osc = ctx.createOscillator(),
        gain = ctx.createGain();
      osc.frequency.value = hz;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.22, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.18);
    });
    nextTone = start + notes.length * 0.18 + 0.1;
  }
  function auth() {
    const root = byId("ownerExtras");
    root.replaceChildren();
    seen = null;
    latest = 0;
    if (!window.hmOwner) return;
    const box = node(root, "div", "", panel);
    const label = node(box, "label", "Order alert sound", "font-bold block");
    const toggle = node(label, "input", "", "ml-2");
    toggle.type = "checkbox";
    toggle.checked = enabled();
    const tone = node(box, "select", "", "border rounded-xl p-2 mr-2");
    tone.setAttribute("aria-label", "Alert type");
    node(tone, "option", "Short beep").value = "beep";
    node(tone, "option", "Ringtone").value = "ring";
    tone.value = localStorage.hmTone || "beep";
    tone.onchange = () => (localStorage.hmTone = tone.value);
    const allow = () =>
      unlock().catch(
        () =>
          (status.textContent = "Audio blocked. Allow sound and try again."),
      );
    toggle.onchange = () => {
      localStorage.hmSound = toggle.checked ? "on" : "off";
      if (toggle.checked) allow();
      else status.textContent = "Muted";
    };
    button(box, "Test sound", async () => {
      await allow();
      play();
    });
    status = node(
      box,
      "p",
      enabled() ? "Tap Test sound to allow audio after reopening." : "Muted",
    );
    indicator = node(box, "p", "", "font-bold text-emerald-700");
    indicator.setAttribute("role", "status");
    for (const key of Object.keys(titles)) editor(root, key);
  }
  // Start from the first committed server snapshot, never the offline cache.
  function orders(snap) {
    if (
      !window.hmOwner ||
      snap.metadata.fromCache ||
      snap.metadata.hasPendingWrites
    )
      return;
    const initial = !seen;
    seen ??= new Set();
    for (const doc of [...snap.docs].reverse()) {
      if (seen.has(doc.id)) continue;
      seen.add(doc.id);
      const order = doc.data(),
        time = order.createdAt?.toMillis() || 0;
      if (!initial && time >= latest && order.status === "placed") {
        indicator.textContent =
          "New order HM-" + doc.id.slice(0, 8).toUpperCase();
        byId("recentOrdersPanel").open = true;
        if (enabled()) {
          const once = () => {
            const ids = JSON.parse(localStorage.hmAlertIds || "[]");
            if (ids.includes(doc.id)) return;
            localStorage.hmAlertIds = JSON.stringify([
              ...ids.slice(-99),
              doc.id,
            ]);
            play();
          };
          if (navigator.locks) navigator.locks.request("hm-order-tone", once);
          else once();
        }
      }
      latest = Math.max(latest, time);
    }
  }
  return {
    start: render,
    load,
    auth,
    orders,
    catalog: () => products.concat(extra),
  };
})();
