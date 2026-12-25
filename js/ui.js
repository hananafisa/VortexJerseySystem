/* ==========================================================================
   VORTEX JERSEY SYSTEM — Shared UI
   Header, cart drawer, modals, product cards & detail, checkout, account,
   newsletter, toast, form validation helpers, scroll reveal.
   Loaded on every page after products.js and store.js.
   ========================================================================== */
(function () {
  "use strict";
  const VJS = (window.VJS = window.VJS || {});
  const $ = function (sel, root) { return (root || document).querySelector(sel); };
  const $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  const esc = VJS.escape;
  const money = VJS.money;

  const ICON = {
    bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 7h12l1 13H5L6 7Z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  };

  const ui = (VJS.ui = {});

  /* One line describing a cart item, e.g. "Size M · Kelantan · Lengan Pendek" */
  function itemMeta(i) {
    return "Size " + esc(i.size) + " · " + esc(i.colour) + (i.sleeve ? " · " + esc(i.sleeve) : "");
  }

  /* ============================= TOAST ============================= */
  ui.toast = function (message, type) {
    let wrap = $(".toast-wrap");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.className = "toast-wrap";
      wrap.setAttribute("role", "status");
      wrap.setAttribute("aria-live", "polite");
      document.body.appendChild(wrap);
    }
    const t = document.createElement("div");
    t.className = "toast" + (type ? " is-" + type : "");
    t.textContent = message;
    wrap.appendChild(t);
    setTimeout(function () {
      t.classList.add("is-out");
      setTimeout(function () { t.remove(); }, 380);
    }, 3200);
  };

  /* ============================ MODALS ============================= */
  let lastFocus = null;
  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

  ui.openModal = function (id) {
    const m = document.getElementById(id);
    if (!m) return;
    lastFocus = document.activeElement;
    m.hidden = false;
    document.body.classList.add("is-locked");
    requestAnimationFrame(function () {
      m.classList.add("is-open");
      const first = $("input:not([type=hidden]):not([readonly]), select, textarea", m) || $(".modal__close", m);
      if (first && !first.closest("[hidden]")) first.focus({ preventScroll: true });
    });
  };

  ui.closeModal = function (m) {
    if (typeof m === "string") m = document.getElementById(m);
    if (!m || m.hidden) return;
    m.classList.remove("is-open");
    setTimeout(function () {
      m.hidden = true;
      if (!$(".modal.is-open") && !$("#cart-drawer.is-open")) document.body.classList.remove("is-locked");
    }, 300);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  };

  /* ========================== FORM HELPERS ========================== */
  ui.setError = function (input, message) {
    const field = input.closest(".field");
    if (!field) return;
    field.classList.toggle("has-error", !!message);
    const err = field.querySelector(".field__error");
    if (err) err.textContent = message || "";
    input.setAttribute("aria-invalid", message ? "true" : "false");
  };

  /**
   * Validate a form with a rules object: { fieldName: function(value, form) -> message | "" }
   * Shows inline messages and focuses the first invalid field. Returns true when valid.
   */
  ui.validate = function (form, rules) {
    let firstBad = null;
    Object.keys(rules).forEach(function (name) {
      const input = form.elements[name];
      if (!input) return;
      const el = input.length && !input.tagName ? input[0] : input; // RadioNodeList
      const value = input.type === "checkbox" ? input.checked : input.value;
      const msg = rules[name](value, form) || "";
      ui.setError(el, msg);
      if (msg && !firstBad) firstBad = el;
    });
    if (firstBad) firstBad.focus();
    return !firstBad;
  };

  ui.clearErrorsOnInput = function (form) {
    form.addEventListener("input", function (e) {
      if (e.target.closest(".field.has-error")) ui.setError(e.target, "");
    });
    form.addEventListener("change", function (e) {
      if (e.target.closest(".field.has-error")) ui.setError(e.target, "");
    });
  };

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  ui.rules = {
    required: function (label) { return function (v) { return String(v).trim() ? "" : label + " is required."; }; },
    email: function (v) {
      if (!String(v).trim()) return "Email address is required.";
      return EMAIL_RE.test(v.trim()) ? "" : "Please enter a valid email address.";
    },
    password: function (v) {
      if (!v) return "Password is required.";
      if (v.length < 8) return "Use at least 8 characters.";
      if (!/[A-Za-z]/.test(v) || !/\d/.test(v)) return "Include at least one letter and one number.";
      return "";
    },
  };

  /* ======================== HEADER / NAVIGATION ===================== */
  function initHeader() {
    const toggle = $(".nav-toggle");
    const nav = $("#site-nav");
    if (!toggle || !nav) return;
    function set(open) {
      toggle.setAttribute("aria-expanded", String(open));
      nav.classList.toggle("is-open", open);
    }
    toggle.addEventListener("click", function () { set(toggle.getAttribute("aria-expanded") !== "true"); });
    nav.addEventListener("click", function (e) { if (e.target.closest("a, button")) set(false); });
    document.addEventListener("click", function (e) {
      if (!e.target.closest(".site-header")) set(false);
    });
    window.matchMedia("(min-width: 861px)").addEventListener("change", function () { set(false); });
  }

  /* ============================== AUTH UI ========================== */
  ui.syncAuth = function () {
    const user = VJS.auth.current();
    $$("[data-auth-guest]").forEach(function (el) { el.hidden = !!user; });
    $$("[data-auth-user]").forEach(function (el) { el.hidden = !user; });
    $$("[data-user-name]").forEach(function (el) { el.textContent = user ? user.firstName : ""; });
  };

  ui.requireLogin = function () {
    if (VJS.auth.current()) return true;
    const page = location.pathname.split("/").pop() || "index.html";
    ui.toast("Please log in to continue to checkout.", "error");
    setTimeout(function () { location.href = "login.html?next=" + encodeURIComponent(page); }, 900);
    return false;
  };

  /* ============================ CART DRAWER ======================== */
  const drawer = function () { return $("#cart-drawer"); };
  const overlay = function () { return $("#drawer-overlay"); };

  ui.openCart = function () {
    const d = drawer();
    if (!d) return;
    lastFocus = document.activeElement;
    renderCart();
    d.classList.add("is-open");
    d.setAttribute("aria-hidden", "false");
    overlay().classList.add("is-open");
    document.body.classList.add("is-locked");
    setTimeout(function () { const c = $("[data-close-cart]", d); if (c) c.focus({ preventScroll: true }); }, 60);
  };

  ui.closeCart = function () {
    const d = drawer();
    if (!d || !d.classList.contains("is-open")) return;
    d.classList.remove("is-open");
    d.setAttribute("aria-hidden", "true");
    overlay().classList.remove("is-open");
    if (!$(".modal.is-open")) document.body.classList.remove("is-locked");
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  };

  function renderCart() {
    const body = $("#cart-items");
    if (!body) return;
    const items = VJS.cart.items();
    const foot = $("#cart-foot");
    if (!items.length) {
      body.innerHTML =
        '<div class="cart-empty">' + ICON.bag +
        "<h3>Your cart is empty</h3><p>Pick a jersey you love and it will appear here.</p>" +
        '<a class="btn btn-primary btn-sm" href="catalog.html">Browse jerseys</a></div>';
      foot.hidden = true;
      return;
    }
    foot.hidden = false;
    body.innerHTML = items.map(function (i) {
      const p = VJS.getProduct(i.id);
      const chosen = p ? p.colours.find(function (c) { return c.name === i.colour; }) : null;
      const art = p ? VJS.productArt(p, chosen) : "";
      return (
        '<div class="cart-item">' +
        '<div class="cart-item__thumb">' + art + "</div>" +
        "<div>" +
        '<div class="cart-item__name">' + esc(i.name) + "</div>" +
        '<div class="cart-item__meta">' + itemMeta(i) + (i.note ? "<br>Custom: " + esc(i.note) : "") + "</div>" +
        '<div class="cart-item__line">' + i.qty + " × " + money(i.price).replace("RM", "RM ") + "</div>" +
        "</div>" +
        '<button class="icon-btn cart-item__remove" type="button" data-cart-remove="' + esc(i.key) + '" aria-label="Remove ' + esc(i.name) + ' from cart">×</button>' +
        '<div class="qty" role="group" aria-label="Quantity for ' + esc(i.name) + '">' +
        '<button type="button" data-cart-qty="-1" data-key="' + esc(i.key) + '" aria-label="Decrease quantity">−</button>' +
        "<output>" + i.qty + "</output>" +
        '<button type="button" data-cart-qty="1" data-key="' + esc(i.key) + '" aria-label="Increase quantity">+</button>' +
        "</div></div>"
      );
    }).join("");
    $("#cart-total").textContent = money(VJS.cart.total());
  }

  function syncCartBadge(bump) {
    const n = VJS.cart.count();
    $$("[data-cart-count]").forEach(function (b) {
      b.textContent = n;
      b.dataset.zero = String(n === 0);
      if (bump) {
        b.classList.remove("is-bump");
        void b.offsetWidth;
        b.classList.add("is-bump");
      }
    });
  }

  /* =========================== PRODUCT CARDS ======================== */
  const TAG_LABEL = {};
  VJS.HIGHLIGHTS.forEach(function (h) { TAG_LABEL[h.key] = h.label; });

  /* Warna/negeri yang ada gambar sendiri (boleh ditukar dengan tekan baju) */
  function photoOptions(p) {
    return p.colours.filter(function (c) { return c.image; });
  }

  /* Pilihan seterusnya yang ada gambar, selepas `current` */
  function nextPhoto(p, current) {
    const list = photoOptions(p);
    const i = list.findIndex(function (c) { return c.name === current; });
    return list[(i + 1) % list.length];
  }

  ui.cardHTML = function (p, delay) {
    const list = photoOptions(p);
    const many = list.length > 1;
    /* Mula dengan gambar utama produk */
    const first = list.find(function (c) { return VJS.productArt(p, c).indexOf(p.image.split("/").pop()) !== -1; }) || list[0];
    return (
      '<article class="product-card reveal" style="--d:' + (delay || 0) + 's" data-id="' + p.id + '" data-tags="' + p.tags.join(" ") + '">' +
      '<div class="product-card__stage">' +
      '<button class="product-card__media" type="button" ' +
      (many
        ? 'data-cycle="' + p.id + '" data-current="' + esc(first.name) + '" aria-label="Tukar warna ' + esc(p.name) + '">'
        : 'data-view="' + p.id + '" aria-label="View ' + esc(p.name) + ' details">') +
      (p.badge ? '<span class="product-card__badge">' + esc(p.badge) + "</span>" : "") +
      VJS.productArt(p, first) +
      (many ? '<span class="product-card__swap" aria-live="polite">Click jersey to switch</span>' : "") +
      "</button>" +
      '<button class="product-card__quick btn btn-primary btn-sm" type="button" data-view="' + p.id + '">Select size</button>' +
      "</div>" +
      '<div class="product-card__body">' +
      '<div class="product-card__tags">' + p.tags.map(function (t) { return '<span class="tag">' + TAG_LABEL[t] + "</span>"; }).join("") + "</div>" +
      '<h3 class="product-card__name">' + esc(p.name) + "</h3>" +
      '<p class="product-card__price">' + money(VJS.PRICE).replace("RM", "RM ") + "</p>" +
      "</div></article>"
    );
  };

  ui.renderGrid = function (el, products) {
    el.innerHTML = products.map(function (p, i) { return ui.cardHTML(p, (i % 3) * 0.08); }).join("");
    ui.observeReveal(el);
  };

  /* ========================= PRODUCT DETAIL MODAL =================== */
  let pm = null; // { product, colour (or state), sleeve, size, qty }

  function openProduct(id, colourName) {
    const p = VJS.getProduct(id);
    if (!p) return;
    const start = Math.max(0, p.colours.findIndex(function (c) { return c.name === colourName; }));
    pm = { product: p, colour: p.colours[start], sleeve: VJS.SLEEVES[0].name, size: null, qty: 1 };
    $("#product-body").innerHTML =
      '<div class="pm">' +
      '<div class="pm__media" id="pm-media">' + VJS.productArt(p, pm.colour) + "</div>" +
      '<div class="pm__info">' +
      '<div class="product-card__tags">' + p.tags.map(function (t) { return '<span class="tag">' + TAG_LABEL[t] + "</span>"; }).join("") + "</div>" +
      '<h2 id="product-title">' + esc(p.name) + "</h2>" +
      '<p class="pm__price">' + money(VJS.PRICE).replace("RM", "RM ") + "</p>" +
      '<p class="pm__desc">' + esc(p.description) + "</p>" +
      '<div class="pm__facts"><span><b>Fabric:</b> ' + esc(p.fabric) + '</span><span><b>Price:</b> Fixed price, all sizes</span></div>' +
      /* Colour (or State) buttons. A button shows the logo if the option has one,
         otherwise a coloured dot. Only one option = plain text instead. */
      (p.colours.length > 1
        ? '<div class="pm__label">' + esc(p.optionLabel || "Colour") + ' <span id="pm-colour-name">' + esc(pm.colour.name) + "</span></div>" +
          '<div class="swatches" role="radiogroup" aria-label="' + esc(p.optionLabel || "Colour") + '">' +
          p.colours.map(function (c, i) {
            const logo = c.logo ? '<img src="' + c.logo + '" alt="">' : "";
            return '<button type="button" class="swatch' + (c.logo ? " swatch--logo" : "") + '" role="radio" aria-checked="' + (i === start) +
              '" data-colour="' + i + '" title="' + esc(c.name) + '" style="' + (c.logo ? "" : "background:" + c.hex) + '" aria-label="' + esc(c.name) + '">' + logo + "</button>";
          }).join("") + "</div>"
        : '<p class="pm__note" style="margin-top:12px"><b style="color:var(--navy-text);font-weight:500">' + esc(p.optionLabel || "Colour") + ":</b> " + esc(pm.colour.name) + "</p>") +
      /* Sleeve type (Lengan Pendek / Lengan Panjang) */
      '<div class="pm__label">Jenis Lengan <span id="pm-sleeve-name">' + esc(pm.sleeve) + "</span></div>" +
      '<div class="sizes" role="radiogroup" aria-label="Jenis lengan">' +
      VJS.SLEEVES.map(function (s, i) {
        return '<button type="button" class="size-btn size-btn--wide" role="radio" aria-checked="' + (i === 0) + '" data-sleeve="' + esc(s.name) + '">' +
          esc(s.name) + (s.hot ? ' <span class="hot-tag">🔥 Hot</span>' : "") + "</button>";
      }).join("") + "</div>" +
      '<div class="pm__label">Size <span><a class="link" href="catalog.html#size-guide" data-size-guide>Size guide</a></span></div>' +
      '<div class="sizes" id="pm-sizes" role="radiogroup" aria-label="Size">' +
      (p.sizes || VJS.SIZES).map(function (s) { return '<button type="button" class="size-btn" role="radio" aria-checked="false" data-size="' + s + '">' + s + "</button>"; }).join("") + "</div>" +
      '<p class="field__error" id="pm-size-error" role="alert" style="margin-top:8px"></p>' +
      /* Custom name + number: only for products with `custom: true` in products.js */
      (p.custom
        ? '<div class="field-row" style="margin-top:18px">' +
          '<div class="field" style="margin-bottom:0"><label for="pm-name">Name on jersey</label><input class="input" id="pm-name" maxlength="12" placeholder="e.g. AMIR" autocomplete="off"></div>' +
          '<div class="field" style="margin-bottom:0"><label for="pm-number">Number</label><input class="input" id="pm-number" inputmode="numeric" maxlength="3" placeholder="e.g. 10" autocomplete="off"></div></div>' +
          '<p class="field__error" id="pm-custom-error" role="alert" style="margin-top:8px"></p>' +
          '<p class="pm__note">Custom name and number is free.</p>'
        : "") +
      '<div class="pm__row">' +
      '<div class="qty" role="group" aria-label="Quantity"><button type="button" data-pm-qty="-1" aria-label="Decrease quantity">−</button><output id="pm-qty">1</output><button type="button" data-pm-qty="1" aria-label="Increase quantity">+</button></div>' +
      '<button class="btn btn-primary" type="button" id="pm-add">Add to cart</button>' +
      "</div></div></div>";
    ui.openModal("modal-product");
  }

  function initProductModal() {
    const body = $("#product-body");
    if (!body) return;
    body.addEventListener("click", function (e) {
      if (!pm) return;
      /* Tekan gambar besar = warna seterusnya */
      if (e.target.closest("#pm-media") && photoOptions(pm.product).length > 1) {
        const next = nextPhoto(pm.product, pm.colour.name);
        const index = pm.product.colours.indexOf(next);
        $('[data-colour="' + index + '"]', body).click();
        return;
      }
      const sw = e.target.closest("[data-colour]");
      if (sw) {
        pm.colour = pm.product.colours[+sw.dataset.colour];
        $$("[data-colour]", body).forEach(function (b) { b.setAttribute("aria-checked", String(b === sw)); });
        $("#pm-colour-name").textContent = pm.colour.name;
        $("#pm-media").innerHTML = VJS.productArt(pm.product, pm.colour); // swap photo if this option has one
        return;
      }
      const sl = e.target.closest("[data-sleeve]");
      if (sl) {
        pm.sleeve = sl.dataset.sleeve;
        $$("[data-sleeve]", body).forEach(function (b) { b.setAttribute("aria-checked", String(b === sl)); });
        $("#pm-sleeve-name").textContent = pm.sleeve;
        return;
      }
      const sz = e.target.closest("[data-size]");
      if (sz) {
        pm.size = sz.dataset.size;
        $$("[data-size]", body).forEach(function (b) { b.setAttribute("aria-checked", String(b === sz)); });
        $("#pm-size-error").textContent = "";
        $("#pm-sizes").classList.remove("is-invalid");
        return;
      }
      const q = e.target.closest("[data-pm-qty]");
      if (q) {
        pm.qty = Math.max(1, Math.min(20, pm.qty + +q.dataset.pmQty));
        $("#pm-qty").textContent = pm.qty;
        return;
      }
      if (e.target.closest("[data-size-guide]")) {
        ui.closeModal("modal-product");
        if (location.pathname.split("/").pop() === "catalog.html") {
          e.preventDefault();
          const t = document.getElementById("size-guide");
          if (t) setTimeout(function () { t.scrollIntoView({ behavior: "smooth" }); }, 320);
        }
        return;
      }
      if (e.target.closest("#pm-add")) {
        if (!pm.size) {
          $("#pm-size-error").textContent = "Please select a size.";
          const box = $("#pm-sizes");
          box.classList.remove("is-invalid");
          void box.offsetWidth;
          box.classList.add("is-invalid");
          return;
        }
        // Custom products: name + number are required and saved as the item note
        let note = "";
        if (pm.product.custom) {
          const name = $("#pm-name").value.trim().toUpperCase();
          const number = $("#pm-number").value.trim();
          if (!name || !/^\d{1,3}$/.test(number)) {
            $("#pm-custom-error").textContent = "Please enter a name and a number (digits only).";
            (name ? $("#pm-number") : $("#pm-name")).focus();
            return;
          }
          note = name + " " + number;
        }
        VJS.cart.add({
          id: pm.product.id,
          name: pm.product.name,
          price: VJS.PRICE,
          size: pm.size,
          colour: pm.colour.name,
          sleeve: pm.sleeve,
          note: note,
          qty: pm.qty,
        });
        ui.closeModal("modal-product");
        ui.toast(pm.product.name + " added to your cart.", "ok");
        setTimeout(ui.openCart, 320);
      }
    });
  }

  /* ============================== CHECKOUT ========================= */
  function summaryTable(items) {
    return (
      '<table class="order-table"><thead><tr><th scope="col">Item</th><th scope="col">Qty</th><th scope="col">Price</th></tr></thead><tbody>' +
      items.map(function (i) {
        return "<tr><td>" + esc(i.name) + "<small>" + itemMeta(i) + (i.note ? " · " + esc(i.note) : "") + "</small></td><td>" + i.qty + "</td><td>" + money(i.price * i.qty) + "</td></tr>";
      }).join("") + "</tbody></table>"
    );
  }

  function openCheckout() {
    if (!VJS.cart.items().length) { ui.toast("Your cart is empty.", "error"); return; }
    if (!ui.requireLogin()) return;
    const user = VJS.auth.current();
    const form = $("#checkout-form");
    form.reset();
    $$(".field.has-error", form).forEach(function (f) { ui.setError($("input,select,textarea", f), ""); });
    form.elements.fullName.value = (user.firstName + " " + user.lastName).trim();
    form.elements.phone.value = user.phone || "";
    $("#checkout-summary").innerHTML = summaryTable(VJS.cart.items());
    $("#checkout-total").textContent = money(VJS.cart.total());
    $("[data-checkout-form-view]").hidden = false;
    $("[data-checkout-done-view]").hidden = true;
    ui.closeCart();
    setTimeout(function () { ui.openModal("modal-checkout"); }, 250);
  }

  function initCheckout() {
    const form = $("#checkout-form");
    if (!form) return;
    ui.clearErrorsOnInput(form);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      const ok = ui.validate(form, {
        fullName: ui.rules.required("Full name"),
        phone: function (v) { return /^[0-9+\-\s]{9,15}$/.test(v.trim()) ? "" : "Enter a valid phone number."; },
        address: function (v) { return v.trim().length >= 6 ? "" : "Please enter your delivery address."; },
        city: ui.rules.required("City"),
        state: function (v) { return v ? "" : "Please choose a state."; },
        postcode: function (v) { return /^\d{5}$/.test(v.trim()) ? "" : "Enter a 5-digit postcode."; },
        payment: function (v) { return v ? "" : "Please choose a payment method."; },
      });
      if (!ok) return;
      const user = VJS.auth.current();
      const customer = {
        email: user.email,
        name: form.elements.fullName.value.trim(),
        phone: form.elements.phone.value.trim(),
        address: form.elements.address.value.trim() + ", " + form.elements.postcode.value.trim() + " " + form.elements.city.value.trim() + ", " + form.elements.state.value,
      };
      const payment = form.elements.payment.value;
      const order = VJS.orders.place(customer, payment, form.elements.note.value.trim());
      VJS.auth.updateProfile({ phone: customer.phone });
      showOrderDone(order);
    });
  }

  function showOrderDone(order) {
    $("[data-checkout-form-view]").hidden = true;
    const done = $("[data-checkout-done-view]");
    done.hidden = false;
    done.innerHTML =
      '<div class="done"><div class="done__icon">' + ICON.check + "</div>" +
      '<h2 id="checkout-title">Thank you, ' + esc(order.customer.name.split(" ")[0]) + "!</h2>" +
      "<p>Your order has been placed. We will contact you on " + esc(order.customer.phone) + " to confirm delivery and any customisation.</p>" +
      '<span class="done__id">' + order.id + "</span>" +
      '<div class="order-summary"><h3>Order details</h3>' + summaryTable(order.items) +
      '<div class="order-total"><span>Total</span><strong>' + money(order.total) + "</strong></div>" +
      '<p class="order-note"><b>Payment:</b> ' + esc(order.payment) + "<br><b>Deliver to:</b> " + esc(order.customer.address) + "</p></div>" +
      '<div class="done__actions"><a class="btn btn-primary" href="catalog.html">Continue shopping</a>' +
      '<button class="btn btn-outline" type="button" data-open-account>My orders</button></div></div>';
  }

  /* ============================== ACCOUNT ========================== */
  function openAccount() {
    const user = VJS.auth.current();
    if (!user) { location.href = "login.html"; return; }
    const form = $("#account-form");
    form.elements.firstName.value = user.firstName;
    form.elements.lastName.value = user.lastName;
    form.elements.email.value = user.email;
    form.elements.phone.value = user.phone || "";
    $("#account-msg").textContent = "";
    const orders = VJS.orders.forUser(user.email);
    $("#orders-list").innerHTML = orders.length
      ? orders.map(function (o) {
          const count = o.items.reduce(function (n, i) { return n + i.qty; }, 0);
          return '<div class="order-row"><div><b>' + o.id + "</b><small>" + new Date(o.date).toLocaleDateString("en-MY", { day: "numeric", month: "short", year: "numeric" }) + " · " + count + " item" + (count > 1 ? "s" : "") + '</small></div><div style="text-align:right"><strong>' + money(o.total) + '</strong><small><span class="status">' + esc(o.status) + "</span></small></div></div>";
        }).join("")
      : '<p style="color:var(--grey-text)">No orders yet. Your purchases will appear here.</p>';
    ui.closeModal("modal-checkout");
    ui.closeCart();
    setTimeout(function () { ui.openModal("modal-account"); }, 200);
  }

  function initAccount() {
    const form = $("#account-form");
    if (!form) return;
    ui.clearErrorsOnInput(form);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      const ok = ui.validate(form, {
        firstName: ui.rules.required("First name"),
        lastName: ui.rules.required("Last name"),
        phone: function (v) { return !v.trim() || /^[0-9+\-\s]{9,15}$/.test(v.trim()) ? "" : "Enter a valid phone number."; },
      });
      if (!ok) return;
      VJS.auth.updateProfile({ firstName: form.elements.firstName.value.trim(), lastName: form.elements.lastName.value.trim(), phone: form.elements.phone.value.trim() });
      const msg = $("#account-msg");
      msg.textContent = "Your details have been saved.";
      msg.className = "form-msg is-ok";
    });
  }

  /* ============================= NEWSLETTER ======================== */
  function initNewsletter() {
    $$("[data-newsletter]").forEach(function (form) {
      const input = $("input", form);
      const msg = $(".form-msg", form);
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        const err = ui.rules.email(input.value);
        msg.className = "form-msg";
        if (err) {
          msg.textContent = err;
          msg.classList.add("is-error");
          input.focus();
          return;
        }
        const added = VJS.newsletter.subscribe(input.value);
        msg.textContent = added ? "Thanks for subscribing!" : "You are already subscribed.";
        msg.classList.add("is-ok");
        if (added) ui.toast("Welcome to the Vortex list — thanks for subscribing!", "ok");
        input.value = "";
        setTimeout(function () { msg.textContent = ""; }, 4000);
      });
    });
  }

  /* ========================= PASSWORD VISIBILITY =================== */
  const EYE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
  const EYE_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18M10.6 5.1A9.7 9.7 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.7A17.4 17.4 0 0 0 2 12s3.6 7 10 7a9.6 9.6 0 0 0 4.2-1M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';

  ui.initPasswordToggles = function (root) {
    $$(".password-toggle", root).forEach(function (btn) {
      btn.innerHTML = EYE;
      btn.addEventListener("click", function () {
        const input = btn.parentElement.querySelector("input");
        const show = input.type === "password";
        input.type = show ? "text" : "password";
        btn.innerHTML = show ? EYE_OFF : EYE;
        btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
      });
    });
  };

  /* ============================ SCROLL REVEAL ====================== */
  let observer = null;
  ui.observeReveal = function (root) {
    const els = $$(".reveal:not(.is-visible)", root || document);
    if (!("IntersectionObserver" in window)) { els.forEach(function (el) { el.classList.add("is-visible"); }); return; }
    if (!observer) {
      observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add("is-visible"); observer.unobserve(en.target); }
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    }
    els.forEach(function (el) { observer.observe(el); });
  };

  /* ============================ GLOBAL EVENTS ====================== */
  function initGlobalEvents() {
    document.addEventListener("click", function (e) {
      const t = e.target;
      if (t.closest("[data-open-cart]")) { e.preventDefault(); ui.openCart(); return; }
      if (t.closest("[data-close-cart]") || t === overlay()) { ui.closeCart(); return; }

      const rm = t.closest("[data-cart-remove]");
      if (rm) { VJS.cart.remove(rm.dataset.cartRemove); return; }
      const q = t.closest("[data-cart-qty]");
      if (q) { VJS.cart.changeQty(q.dataset.key, +q.dataset.cartQty); return; }
      if (t.closest("[data-cart-clear]")) {
        if (VJS.cart.items().length && window.confirm("Remove all items from your cart?")) {
          VJS.cart.clear();
          ui.toast("Cart cleared.");
        }
        return;
      }
      if (t.closest("[data-checkout]")) { openCheckout(); return; }

      const cycle = t.closest("[data-cycle]");
      if (cycle) {
        const p = VJS.getProduct(cycle.dataset.cycle);
        const next = nextPhoto(p, cycle.dataset.current);
        const img = $(".product-img", cycle);
        cycle.dataset.current = next.name;
        img.src = next.image;
        $(".product-card__swap", cycle).textContent = next.name;
        return;
      }
      const view = t.closest("[data-view]");
      if (view) {
        const shown = $("[data-cycle]", view.closest(".product-card"));
        openProduct(view.dataset.view, shown ? shown.dataset.current : "");
        return;
      }
      const card = t.closest(".product-card");
      if (card) { openProduct(card.dataset.id); return; }

      const om = t.closest("[data-open-modal]");
      if (om) { e.preventDefault(); ui.openModal(om.dataset.openModal); return; }
      if (t.closest("[data-open-account]")) { openAccount(); return; }
      if (t.closest("[data-close-modal]")) { ui.closeModal(t.closest(".modal")); return; }

      if (t.closest("[data-logout]")) {
        VJS.auth.logout();
        ui.toast("You have been logged out.");
        return;
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        const open = $$(".modal.is-open");
        if (open.length) ui.closeModal(open[open.length - 1]);
        else ui.closeCart();
      }
      // Keep keyboard focus inside the active modal / drawer
      if (e.key === "Tab") {
        const scope = $(".modal.is-open .modal__dialog") || ($("#cart-drawer.is-open") || null);
        if (!scope) return;
        const f = $$(FOCUSABLE, scope).filter(function (el) { return el.offsetParent !== null; });
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    let prevCount = VJS.cart.count();
    document.addEventListener("vjs:cart", function () {
      const n = VJS.cart.count();
      syncCartBadge(n > prevCount);
      prevCount = n;
      if (drawer() && drawer().classList.contains("is-open")) renderCart();
    });
    document.addEventListener("vjs:auth", ui.syncAuth);
    // Keep tabs in sync
    window.addEventListener("storage", function () { syncCartBadge(false); ui.syncAuth(); if (drawer() && drawer().classList.contains("is-open")) renderCart(); });
  }

  /* ================================ INIT =========================== */
  document.addEventListener("DOMContentLoaded", function () {
    initHeader();
    initGlobalEvents();
    initProductModal();
    initCheckout();
    initAccount();
    initNewsletter();
    ui.syncAuth();
    syncCartBadge(false);
    ui.observeReveal();
    document.dispatchEvent(new CustomEvent("vjs:ready"));
  });
})();
