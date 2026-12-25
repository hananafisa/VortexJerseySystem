
(function () {
  "use strict";
  const VJS = (window.VJS = window.VJS || {});

  /* Fixed price for every design, in RM (see report section 1.2) */
  VJS.PRICE = 40.5;

  /* Sizes shown in the product pop-up */
  VJS.SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL"];

  /* Bigger size range, used by products that have `sizes: BIG_SIZES` */
  const BIG_SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL", "5XL", "7XL"];

  /* Size guide table on catalog.html. Measurements are in centimetres. */
  VJS.SIZE_GUIDE = [
    { size: "XS", chest: 48, length: 66, sleeve: 19 },
    { size: "S", chest: 51, length: 68, sleeve: 20 },
    { size: "M", chest: 54, length: 70, sleeve: 21 },
    { size: "L", chest: 57, length: 72, sleeve: 22 },
    { size: "XL", chest: 60, length: 74, sleeve: 23 },
    { size: "2XL", chest: 63, length: 76, sleeve: 24 },
    { size: "3XL", chest: 66, length: 78, sleeve: 25 },
    { size: "5XL", chest: 72, length: 82, sleeve: 27 }, // placeholder values - check with your supplier
    { size: "7XL", chest: 78, length: 86, sleeve: 29 }, // placeholder values - check with your supplier
  ];

  /* Colour options (6). Used in each product's `colours` list below.
     To add a colour: add one line here, then add it to a product's list.
     `hex` is the colour of the round button in the product pop-up. */
  const C = {
    black: { name: "Black", hex: "#141214" },
    yellow: { name: "Yellow", hex: "#f2c200" },
    forest: { name: "Forest Green", hex: "#1f5a3a" },
    maroon: { name: "Maroon", hex: "#6e1423" },
    pink: { name: "Pink", hex: "#f4a6c0" },
    white: { name: "White", hex: "#ffffff" },
  };
  /* 6 warna ikut urutan paparan (yang pertama dipilih dahulu) */
  const ALL_COLOURS = [C.black, C.yellow, C.forest, C.maroon, C.pink, C.white];

  /* Gambar baju ikut warna. Tambah gambar baru: letak fail dalam images/colours/
     dan tambah satu baris "Nama warna": "nama-fail" pada produk berkenaan. */
  function withPhotos(list, photos) {
    return list.map(function (o) {
      return photos[o.name] ? Object.assign({}, o, { image: "images/colours/" + photos[o.name] + ".jpg" }) : o;
    });
  }

  /* Sleeve types shown in the product pop-up.
     `hot: true` adds a "Hot" tag next to the button. */
  VJS.SLEEVES = [
    { name: "Lengan Pendek", hot: true },
    { name: "Lengan Panjang" },
  ];

  /* State logos for the "Just Run Negeri" jersey (replaces the colour buttons).
     Each logo is a picture in images/states/ - replace the placeholder file
     with the real logo using the SAME file name, or change the `logo` path.
     Optional: add `image: "images/products/xxx.jpg"` to a state to show a
     different jersey photo when that state is chosen. */
  const STATES = [
    { name: "Johor", logo: "images/states/johor.png" },
    { name: "Kedah", logo: "images/states/kedah.png" },
    { name: "Kelantan", logo: "images/states/kelantan.png" },
    { name: "Melaka", logo: "images/states/melaka.png" },
    { name: "Negeri Sembilan", logo: "images/states/negeri-sembilan.png" },
    { name: "Pahang", logo: "images/states/pahang.png" },
    { name: "Perak", logo: "images/states/perak.png" },
    { name: "Perlis", logo: "images/states/perlis.png" },
    { name: "Pulau Pinang", logo: "images/states/pulau-pinang.png" },
    { name: "Sabah", logo: "images/states/sabah.png" },
    { name: "Sarawak", logo: "images/states/sarawak.png" },
    { name: "Selangor", logo: "images/states/selangor.png" },
    { name: "Terengganu", logo: "images/states/terengganu.png" },
    { name: "W.P. Kuala Lumpur", logo: "images/states/kuala-lumpur.png" },
   
  ];

  /* Filter chips under "RUN FAST. STAY COOL." on catalog.html.
     `key` must match a value used in a product's `tags` below. */
  VJS.HIGHLIGHTS = [
    { key: "breathable", label: "Breathable" },
    { key: "fast-drying", label: "Fast Drying" },
    { key: "daily-fit", label: "Daily Fit" },
  ];

  /* ------------------------------------------------------------------
     PRODUCT LIST
     id          unique, lowercase, no spaces (used internally)
     name        shown on cards, pop-up and cart
     image       photo path (square image, white or plain background works best)
     tags        any of the HIGHLIGHTS keys above
     fabric      shown in the pop-up
     description short text shown in the pop-up
     colours     ALL_COLOURS (6 colours) or your own list, e.g. [C.black, C.red].
                 One colour = shown as text only.
                 Two or more = round colour buttons appear in the pop-up.
                 NOTE: the photo does not change with the colour (one photo per
                 product). Add per-colour photos later if needed.
     sizes       optional size list for this product (default = VJS.SIZES above)
     custom      true = the pop-up asks the customer for a NAME and NUMBER
                 (both required, free of charge). Leave it out for normal jerseys.
     optionLabel optional heading for the colour/state buttons (default "Colour")
     badge       optional label on the card (e.g. "New"); delete the line for none
     ------------------------------------------------------------------ */
  VJS.PRODUCTS = [
    {
      id: "just-run",
      name: "Just Run",
      image: "images/products/just-run.jpg",
      tags: ["breathable", "daily-fit"],
      fabric: "Micro-mesh polyester",
      description: "Our everyday running jersey. Lightweight micro-mesh keeps air moving so you stay comfortable from the first kilometre to the last.",
      colours: withPhotos(ALL_COLOURS, { "Black": "../colours/justrun-hitam", "Yellow": "justrun-yellow", "Forest Green": "justrun-hijau", "Maroon": "justrun-maroon", "Pink": "justrun-pink", "White": "justrun-white" }),
      badge: "Best seller",
    },
    {
      id: "just-run-negeri",
      name: "Just Run Negeri",
      image: "images/products/just-run-negeri.jpg",
      tags: ["fast-drying", "breathable"],
      fabric: "Moisture-wicking interlock",
      description: "A state-pride edition of Just Run. Built for fun runs, club days and representing where you are from.",
      optionLabel: "State", // heading above the buttons (default is "Colour")
      colours: withPhotos(STATES, { "Johor": "negeri-jhr", "Kedah": "negeri-kdh", "Kelantan": "../products/just-run-negeri", "Melaka": "negeri-mlk", "Negeri Sembilan": "negeri-n9", "Pahang": "negeri-phg", "Perak": "negeri-prk", "Perlis": "negeri-pls", "Pulau Pinang": "negeri-png", "Sabah": "negeri-sbh", "Sarawak": "negeri-srwk", "Selangor": "negeri-sel", "Terengganu": "negeri-tg", "W.P. Kuala Lumpur": "negeri-kl" }),
    },
    {
      id: "jersey-negeri-custom",
      name: "Jersey Negeri Custom",
      image: "images/products/jersey-custom.png",
      tags: ["fast-drying", "breathable"],
      fabric: "Quick-dry, lightweight cooling fabric",
      description: "Your state jersey with YOUR name and number, free of charge. Quick-dry, lightweight and cool to wear, in short or long sleeves.",
      custom: true, // asks for name + number in the pop-up
      sizes: BIG_SIZES, // XS to 7XL
      optionLabel: "State",
      colours: STATES,
      badge: "Custom free",
    },
    {
      id: "seize-speed",
      name: "Seize Speed",
      image: "images/products/seize-speed.jpg",
      tags: ["fast-drying"],
      fabric: "Quick-dry performance knit",
      description: "Bold shoulder print on a sleek, quick-dry knit. Made for sprint days, futsal nights and everything in between.",
      colours: withPhotos(ALL_COLOURS, { "Black": "../products/seize-speed", "Yellow": "seize-yellow", "Forest Green": "seize-hijau", "Maroon": "seize-maroon", "Pink": "seize-pink", "White": "seize-white" }),
      badge: "New",
    },
    {
      id: "run-and-fun",
      name: "Run & Fun",
      image: "images/colours/runfun-black.jpg",
      tags: ["daily-fit", "breathable"],
      fabric: "Soft-touch airy mesh",
      description: "A playful back print and a relaxed daily fit. Easy to wear to training, to class or out with friends.",
      colours: withPhotos(ALL_COLOURS, { "Black": "runfun-black", "Yellow": "runfun-yellow", "Forest Green": "runfun-hijau", "Maroon": "runfun-maroon", "Pink": "runfun-pink", "White": "runfun-white" }),
    },
    {
      id: "your-race-your-pace",
      name: "Your Race Your Pace",
      image: "images/products/your-race-your-pace.jpg",
      tags: ["daily-fit", "fast-drying"],
      fabric: "Stretch micro-poly blend",
      description: "A bold message on the back and a flattering stretch fit. Set your own pace and look good doing it.",
      colours: withPhotos(ALL_COLOURS, { "Black": "../products/your-race-your-pace", "Yellow": "yryc-yellow", "Forest Green": "yryc-hijau", "Maroon": "yryc-maroon", "Pink": "yryc-pink", "White": "yryc-white" }),
    },
    {
      id: "bolt-run",
      name: "Bolt Run",
      image: "images/products/bolt-run.jpg",
      tags: ["fast-drying", "breathable"],
      fabric: "Ultra-light perforated knit",
      description: "A full-print race jersey in ultra-light perforated fabric for race-day confidence.",
      colours: [{ name: "Green / Gold", hex: "#0f7a3a" }], // full-print design: one colour only
    },
  ];

  /* Find one product by its id */
  VJS.getProduct = function (id) {
    return VJS.PRODUCTS.find(function (p) { return p.id === id; });
  };

  /* HTML for a product photo (used on cards, pop-up and cart) */
  /* `option` (a colour or state) is optional: if it has its own `image`,
     that photo is shown instead of the product's main photo. */
  VJS.productArt = function (product, option) {
    const src = option && option.image ? option.image : product.image;
    return '<img class="product-img" src="' + src + '" alt="' + product.name + ' jersey" loading="lazy">';
  };
})();
