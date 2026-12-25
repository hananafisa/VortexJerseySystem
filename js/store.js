/* ==========================================================================
   VORTEX JERSEY SYSTEM — Data layer (localStorage prototype)
   Handles: cart, user accounts, sessions, orders, reviews, subscribers.
   NOTE: This is a front-end prototype. Passwords are hashed in the browser
   only for demonstration; a real shop must authenticate on a server.
   ========================================================================== */
(function () {
  "use strict";
  const VJS = (window.VJS = window.VJS || {});

  const KEYS = {
    cart: "vjs_cart",
    users: "vjs_users",
    session: "vjs_session",
    orders: "vjs_orders",
    reviews: "vjs_reviews",
    subscribers: "vjs_subscribers",
  };

  /* ---------- storage helpers (safe against disabled storage) ---------- */
  function read(store, key, fallback) {
    try {
      const raw = store.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }
  function write(store, key, value) {
    try {
      store.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  VJS.money = function (n) {
    return "RM" + Number(n).toFixed(2);
  };

  VJS.escape = function (str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };

  function emit(name) {
    document.dispatchEvent(new CustomEvent(name));
  }

  /* ------------------------------- CART ------------------------------- */
  VJS.cart = {
    items: function () {
      return read(localStorage, KEYS.cart, []);
    },
    save: function (items) {
      write(localStorage, KEYS.cart, items);
      emit("vjs:cart");
    },
    count: function () {
      return this.items().reduce(function (n, i) { return n + i.qty; }, 0);
    },
    total: function () {
      return this.items().reduce(function (sum, i) { return sum + i.price * i.qty; }, 0);
    },
    add: function (item) {
      const items = this.items();
      const key = [item.id, item.size, item.colour, item.sleeve || "", item.note || ""].join("|");
      const existing = items.find(function (i) { return i.key === key; });
      if (existing) existing.qty = Math.min(existing.qty + item.qty, 99);
      else items.push(Object.assign({ key: key }, item));
      this.save(items);
    },
    changeQty: function (key, delta) {
      const items = this.items();
      const item = items.find(function (i) { return i.key === key; });
      if (!item) return;
      item.qty = Math.max(1, Math.min(99, item.qty + delta));
      this.save(items);
    },
    remove: function (key) {
      this.save(this.items().filter(function (i) { return i.key !== key; }));
    },
    clear: function () {
      this.save([]);
    },
  };

  /* ------------------------------ ACCOUNTS ----------------------------- */
  function sha(text) {
    if (window.crypto && window.crypto.subtle && window.TextEncoder) {
      return window.crypto.subtle.digest("SHA-256", new TextEncoder().encode("vjs::" + text)).then(function (buf) {
        return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
      });
    }
    // Fallback for very old browsers (demo only)
    let h = 5381;
    for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
    return Promise.resolve("x" + (h >>> 0).toString(16));
  }

  function users() { return read(localStorage, KEYS.users, []); }
  function saveUsers(list) { write(localStorage, KEYS.users, list); }
  function normEmail(e) { return String(e || "").trim().toLowerCase(); }

  VJS.auth = {
    /** Create the demo account once so the prototype can be tried immediately. */
    ensureDemo: function () {
      if (users().some(function (u) { return u.email === "demo@vortex.my"; })) return Promise.resolve();
      return sha("demo@vortex.my" + "Vortex123").then(function (hash) {
        const list = users();
        list.push({ firstName: "Demo", lastName: "Customer", email: "demo@vortex.my", phone: "", hash: hash, created: new Date().toISOString() });
        saveUsers(list);
      });
    },
    register: function (data) {
      const email = normEmail(data.email);
      if (users().some(function (u) { return u.email === email; })) {
        return Promise.resolve({ ok: false, error: "An account with this email already exists." });
      }
      return sha(email + data.password).then(function (hash) {
        const list = users();
        list.push({ firstName: data.firstName.trim(), lastName: data.lastName.trim(), email: email, phone: "", hash: hash, created: new Date().toISOString() });
        saveUsers(list);
        return { ok: true };
      });
    },
    login: function (email, password, remember) {
      email = normEmail(email);
      return sha(email + password).then(function (hash) {
        const user = users().find(function (u) { return u.email === email && u.hash === hash; });
        if (!user) return { ok: false, error: "Incorrect email or password." };
        const store = remember ? localStorage : sessionStorage;
        localStorage.removeItem(KEYS.session);
        sessionStorage.removeItem(KEYS.session);
        write(store, KEYS.session, { email: email });
        emit("vjs:auth");
        return { ok: true, user: user };
      });
    },
    logout: function () {
      localStorage.removeItem(KEYS.session);
      sessionStorage.removeItem(KEYS.session);
      emit("vjs:auth");
    },
    current: function () {
      const s = read(sessionStorage, KEYS.session, null) || read(localStorage, KEYS.session, null);
      if (!s) return null;
      return users().find(function (u) { return u.email === s.email; }) || null;
    },
    updateProfile: function (changes) {
      const me = this.current();
      if (!me) return false;
      const list = users();
      const u = list.find(function (x) { return x.email === me.email; });
      Object.assign(u, changes);
      saveUsers(list);
      emit("vjs:auth");
      return true;
    },
    resetPassword: function (email, newPassword) {
      email = normEmail(email);
      const list = users();
      const u = list.find(function (x) { return x.email === email; });
      if (!u) return Promise.resolve({ ok: false, error: "We could not find an account with that email." });
      return sha(email + newPassword).then(function (hash) {
        u.hash = hash;
        saveUsers(list);
        return { ok: true };
      });
    },
  };

  /* ------------------------------- ORDERS ------------------------------ */
  VJS.orders = {
    all: function () { return read(localStorage, KEYS.orders, []); },
    forUser: function (email) {
      return this.all().filter(function (o) { return o.email === email; }).reverse();
    },
    place: function (customer, payment, note) {
      const items = VJS.cart.items();
      const order = {
        id: "VJS-" + Date.now().toString(36).toUpperCase().slice(-6),
        email: customer.email,
        date: new Date().toISOString(),
        items: items,
        total: VJS.cart.total(),
        customer: customer,
        payment: payment,
        note: note || "",
        status: "Processing",
      };
      const list = this.all();
      list.push(order);
      write(localStorage, KEYS.orders, list);
      VJS.cart.clear();
      return order;
    },
  };

  /* ------------------------------- REVIEWS ----------------------------- */
  VJS.reviews = {
    seed: [
      { name: "Aisyah R.", rating: 4, tag: "Just Run", text: "Fabrik ringan dan sejuk, sangat selesa untuk jogging pagi. Cepat kering bila berpeluh.", date: "2026-10-02" },
      { name: "Hakim Z.", rating: 4, tag: "Just Run Negeri", text: "Dah beberapa kali beli jersey Vortex, kualiti memang konsisten. Design pun banyak pilihan.", date: "2026-10-09" },
      { name: "Farid M.", rating: 4, tag: "Seize Speed", text: "Saiz tepat ikut size guide. Memang sesuai untuk pasukan futsal kami.", date: "2026-10-21" },
      { name: "Nurul A.", rating: 4, tag: "Your Race Your Pace", text: "Design simple tapi nampak premium. Jahitan kemas dan siap tepat pada masanya.", date: "2026-11-03" },
      { name: "Izzati S.", rating: 5, tag: "Bolt Run", text: "Material memang ringan dan lembut. Sesuai untuk running, tak rasa panas langsung.", date: "2026-11-11" },
      { name: "Amirul H.", rating: 5, tag: "Run & Fun", text: "Terbaik, mesti beli lagi!", date: "2026-11-18" },
    ],
    user: function () { return read(localStorage, KEYS.reviews, []); },
    all: function () { return this.user().concat(this.seed); },
    add: function (review) {
      const list = this.user();
      list.unshift(review);
      write(localStorage, KEYS.reviews, list);
    },
  };

  /* ----------------------------- NEWSLETTER ---------------------------- */
  VJS.newsletter = {
    subscribe: function (email) {
      email = normEmail(email);
      const list = read(localStorage, KEYS.subscribers, []);
      if (list.indexOf(email) !== -1) return false;
      list.push(email);
      write(localStorage, KEYS.subscribers, list);
      return true;
    },
  };
})();
