/* ==========================================================================
   VORTEX JERSEY SYSTEM — Page-specific behaviour
   Each page sets <body data-page="..."> and this file wires up its features.
   ========================================================================== */
(function () {
  "use strict";
  const VJS = window.VJS;
  const ui = VJS.ui;
  const $ = function (s, r) { return (r || document).querySelector(s); };
  const $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  const esc = VJS.escape;

  const pages = {};

  /* ------------------------------ HOME ------------------------------ */
  pages.home = function () {
    const grid = $("[data-product-grid]");
    const featured = ["just-run", "just-run-negeri", "seize-speed"].map(VJS.getProduct);
    ui.renderGrid(grid, featured);
  };

  /* ----------------------------- CATALOG ---------------------------- */
  pages.catalog = function () {
    const grid = $("[data-product-grid]");
    const count = $("#catalog-count");
    const chips = $$("[data-filter]");
    const active = new Set();

    ui.renderGrid(grid, VJS.PRODUCTS);

    function apply() {
      let shown = 0;
      $$(".product-card", grid).forEach(function (card) {
        const tags = card.dataset.tags.split(" ");
        const match = Array.from(active).every(function (t) { return tags.indexOf(t) !== -1; });
        card.classList.toggle("is-hidden", !match);
        if (match) shown++;
      });
      count.textContent = active.size
        ? "Showing " + shown + " of " + VJS.PRODUCTS.length + " jerseys"
        : "";
    }

    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        const key = chip.dataset.filter;
        if (active.has(key)) active.delete(key); else active.add(key);
        chip.setAttribute("aria-pressed", String(active.has(key)));
        apply();
      });
    });

    // Size guide table
    const body = $("#size-guide-body");
    body.innerHTML = VJS.SIZE_GUIDE.map(function (r) {
      return "<tr><th scope=\"row\">" + r.size + "</th><td>" + r.chest + "</td><td>" + r.length + "</td><td>" + r.sleeve + "</td></tr>";
    }).join("");
  };

  /* ------------------------------ CART ------------------------------ */
  // Wireframe 2.4.3: the catalogue with the slide-over cart drawer open.
  pages.cart = function () {
    pages.catalog();
    setTimeout(ui.openCart, 150);
  };

  /* ------------------------------ LOGIN ----------------------------- */
  function safeNext() {
    const next = new URLSearchParams(location.search).get("next") || "";
    return /^[a-z]+\.html$/.test(next) ? next : "index.html";
  }

  pages.login = function () {
    const form = $("#login-form");
    const note = $("#login-note");
    ui.initPasswordToggles(form);
    ui.clearErrorsOnInput(form);
    VJS.auth.ensureDemo();

    if (new URLSearchParams(location.search).get("next")) {
      note.hidden = false;
      note.textContent = "Please log in to continue with your order.";
    }
    if (VJS.auth.current()) {
      note.hidden = false;
      note.textContent = "You are already logged in as " + VJS.auth.current().email + ".";
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      const ok = ui.validate(form, {
        email: ui.rules.email,
        password: function (v) { return v ? "" : "Password is required."; },
      });
      if (!ok) return;
      const msg = $("#login-msg");
      msg.className = "form-msg";
      msg.textContent = "";
      VJS.auth.login(form.elements.email.value, form.elements.password.value, form.elements.remember.checked).then(function (res) {
        if (!res.ok) {
          msg.textContent = res.error;
          msg.classList.add("is-error");
          return;
        }
        ui.toast("Welcome back, " + res.user.firstName + "!", "ok");
        setTimeout(function () { location.href = safeNext(); }, 800);
      });
    });

    // Forgot password (prototype: resets directly in the browser)
    const forgot = $("#forgot-form");
    ui.initPasswordToggles(forgot);
    ui.clearErrorsOnInput(forgot);
    forgot.addEventListener("submit", function (e) {
      e.preventDefault();
      const ok = ui.validate(forgot, { email: ui.rules.email, password: ui.rules.password });
      if (!ok) return;
      VJS.auth.resetPassword(forgot.elements.email.value, forgot.elements.password.value).then(function (res) {
        const msg = $("#forgot-msg");
        msg.className = "form-msg " + (res.ok ? "is-ok" : "is-error");
        msg.textContent = res.ok ? "Password updated. You can log in now." : res.error;
        if (res.ok) {
          form.elements.email.value = forgot.elements.email.value;
          form.elements.password.value = "";
          setTimeout(function () { ui.closeModal("modal-forgot"); forgot.reset(); msg.textContent = ""; }, 1400);
        }
      });
    });
  };

  /* ----------------------------- SIGN UP ---------------------------- */
  pages.signup = function () {
    const form = $("#signup-form");
    ui.initPasswordToggles(form);
    ui.clearErrorsOnInput(form);

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      const ok = ui.validate(form, {
        firstName: ui.rules.required("First name"),
        lastName: ui.rules.required("Last name"),
        email: ui.rules.email,
        password: ui.rules.password,
        confirm: function (v, f) { return !v ? "Please confirm your password." : v === f.elements.password.value ? "" : "Passwords do not match."; },
        terms: function (checked) { return checked ? "" : "You must agree to the Terms & Conditions."; },
      });
      if (!ok) return;
      VJS.auth.register({
        firstName: form.elements.firstName.value,
        lastName: form.elements.lastName.value,
        email: form.elements.email.value,
        password: form.elements.password.value,
      }).then(function (res) {
        const msg = $("#signup-msg");
        msg.className = "form-msg";
        if (!res.ok) {
          ui.setError(form.elements.email, res.error);
          form.elements.email.focus();
          return;
        }
        ui.toast("Account created! Please log in.", "ok");
        setTimeout(function () { location.href = "login.html"; }, 1000);
      });
    });
  };

  /* ----------------------------- REVIEWS ---------------------------- */
  function starsHTML(n) {
    let s = "";
    for (let i = 1; i <= 5; i++) s += i <= n ? "★" : '<span class="off">★</span>';
    return '<span class="stars" role="img" aria-label="' + n + ' out of 5 stars">' + s + "</span>";
  }

  pages.reviews = function () {
    const grid = $("#review-grid");
    const form = $("#review-form");
    ui.clearErrorsOnInput(form);

    function cardHTML(r, isNew) {
      return (
        '<article class="review-card reveal' + (isNew ? " is-new is-visible" : "") + '">' +
        '<div class="review-card__top">' + starsHTML(r.rating) + '<span class="tag">' + esc(r.tag || "Jersey") + "</span></div>" +
        "<p>" + esc(r.text) + "</p>" +
        "<footer><b>" + esc(r.name) + "</b><span>" + new Date(r.date).toLocaleDateString("en-MY", { day: "numeric", month: "short", year: "numeric" }) + "</span></footer></article>"
      );
    }

    function summary() {
      const all = VJS.reviews.all();
      const avg = all.reduce(function (n, r) { return n + r.rating; }, 0) / all.length;
      $("#rating-summary").innerHTML = "<strong>" + avg.toFixed(1) + "</strong>" + starsHTML(Math.round(avg)) + "<span>from " + all.length + " reviews</span>";
    }

    function render() {
      grid.innerHTML = VJS.reviews.all().map(function (r) { return cardHTML(r, false); }).join("");
      ui.observeReveal(grid);
      summary();
    }
    render();

    // Pre-fill name for logged-in customers
    const user = VJS.auth.current();
    if (user) form.elements.name.value = user.firstName + " " + user.lastName.charAt(0) + ".";

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      const ok = ui.validate(form, {
        name: ui.rules.required("Name"),
        rating: function (v) { return v ? "" : "Please choose a star rating."; },
        text: function (v) {
          const t = v.trim();
          if (!t) return "Please write your review.";
          return t.length < 10 ? "Please write at least 10 characters." : "";
        },
      });
      if (!ok) return;
      // ni untuk elak cust dari review tanpa login
      const customer = VJS.auth.current();
      if (!customer) {
        ui.toast("Please log in to write a review.");
        return;
      }
      const orders = VJS.orders.forUser(customer.email);
      if (!orders.length) {
        ui.toast("Only customers who have ordered can review.");
        return;
      }
      const review = {
        name: form.elements.name.value.trim(),
        rating: +form.elements.rating.value,
        tag: orders[0].items[0].name,
        text: form.elements.text.value.trim(),
        date: new Date().toISOString(),
      };
      VJS.reviews.add(review);
      render();
      const first = grid.firstElementChild;
      first.classList.add("is-new", "is-visible");
      form.reset();
      if (user) form.elements.name.value = user.firstName + " " + user.lastName.charAt(0) + ".";
      ui.toast("Thank you! Your review has been added.", "ok");
      grid.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  /* ------------------------------ CONTACT --------------------------- */
  pages.contact = function () { /* static page: nothing to script */ };

  document.addEventListener("vjs:ready", function () {
    const page = document.body.dataset.page;
    if (pages[page]) pages[page]();
    if (page === "home") ui.observeReveal();
  });
})();
