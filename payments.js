// Prefer a matching imported QR over the existing store payment destination.
const paymentQR = (() => {
  let source = "";
  function parse(text) {
    const u = new URL(text);
    const params = u.searchParams;
    if (
      !/^upi:\/\/pay\?/i.test(text) ||
      u.hash ||
      params.getAll("pa").length !== 1 ||
      !/^[-.\w]+@[-.\w]+$/.test(params.get("pa")) ||
      !params.get("pn")?.trim() ||
      (params.get("cu") && params.get("cu") !== "INR")
    )
      throw Error("Select a UPI merchant payment QR.");
    if (
      [...params.keys()].some((k) =>
        [
          "sign",
          "am",
          "mam",
          "tr",
          "tid",
          "url",
          "validitystart",
          "validityend",
        ].includes(k.toLowerCase()),
      )
    )
      throw Error(
        "This QR may be signed or specific to a transaction. Use a static merchant QR without an amount or reference.",
      );
    return params;
  }
  async function scan(input) {
    if (!window.hmOwner || !input.files.length) return;
    try {
      if (!window.jsQR)
        await new Promise((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "./vendor/jsQR.js";
          script.onload = resolve;
          script.onerror = () => reject(Error("Cannot load scanner"));
          document.head.append(script);
        });
      const img = await createImageBitmap(input.files[0]);
      const canvas = document.createElement("canvas"),
        c = canvas.getContext("2d", { willReadFrequently: true });
      const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      c.drawImage(img, 0, 0, canvas.width, canvas.height);
      img.close();
      const result = jsQR(
        c.getImageData(0, 0, canvas.width, canvas.height).data,
        canvas.width,
        canvas.height,
      );
      if (!result) throw Error("QR unreadable. Choose a clearer screenshot.");
      const params = parse(result.data),
        pa = params.get("pa");
      if (pa.toLowerCase() !== merchantUpi.toLowerCase())
        throw Error(
          "QR recipient " +
            pa +
            " differs from the configured UPI ID. Verify the account before updating Merchant UPI Settings.",
        );
      if (
        window.hmOwner &&
        confirm(
          "Confirm your verified merchant account: " +
            pa +
            " (" +
            params.get("pn") +
            "). Enable this QR for customers?",
        )
      ) {
        await hmFirebase.saveSettings({ merchantUpi, merchantQR: result.data });
      }
    } catch (e) {
      alert(e.message);
    } finally {
      input.value = "";
    }
  }
  function show(parent, link) {
    const code = qrcode(0, "M");
    code.addData(link);
    code.make();
    const figure = document.createElement("figure");
    figure.className =
      "bg-white text-slate-800 rounded-xl text-center font-bold text-xs p-2 mx-auto w-full max-w-xs";
    const caption = document.createElement("figcaption");
    caption.textContent = "Scan to pay";
    const img = new Image();
    img.alt = "UPI payment QR";
    img.className = "mx-auto max-w-full h-auto";
    img.src = code.createDataURL(6, 24);
    figure.append(caption, img);
    parent.append(figure);
  }
  function load(settings) {
    source =
      merchantUpi === defaultMerchantUpi
        ? "upi://pay?" +
          new URLSearchParams({
            pa: merchantUpi,
            pn: "Home Mart FRESH",
            cu: "INR",
          })
        : "";
    if (settings.merchantQR) {
      try {
        if (
          parse(settings.merchantQR).get("pa").toLowerCase() ===
          merchantUpi.toLowerCase()
        )
          source = settings.merchantQR;
      } catch {
        console.warn("Invalid merchant QR");
      }
    }
    document
      .querySelectorAll("[data-legacy-payment]")
      .forEach((el) => (el.style.display = source ? "none" : ""));
    for (const el of document.querySelectorAll("[data-payment-code]")) {
      el.replaceChildren();
      if (source) show(el, source);
    }
    renderTracking();
  }
  function query(amount, note) {
    const params = source
      ? parse(source)
      : new URLSearchParams({ pa: merchantUpi, pn: "Home Mart FRESH" });
    params.set("am", amount.toFixed(2));
    params.set("cu", "INR");
    params.set("tn", note);
    return params.toString();
  }
  return {
    scan,
    load,
    query,
    show,
    get active() {
      return !!source;
    },
  };
})();
