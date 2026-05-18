/* ============================================================
   CUSTOM BOOKS — APP.JS
   Handles: card selection, detail panel updates,
   thumbnails, quantity, chips, tags, view toggle, lang, cart
   ============================================================ */

(() => {
  /* ── Product data ───────────────────────────────────────── */
  const PRODUCTS = [
    {
      id: 1,
      title: "Classic Photo Book",
      meta: "Hard Cover · 20 pages",
      price: "$29.99",
      rating: "★★★★★",
      ratingCount: "(128 reviews)",
      badge: "new",
      badgeLabel: "New",
      description:
        "A timeless photo book with premium hard cover finish. Perfect for preserving family memories, travels, and special occasions. Available in multiple sizes.",
      images: ["assets/product-1.jpg", "assets/product-1b.jpg", "assets/product-1c.jpg"],
      specs: { Material: "200gsm silk paper", Finish: "Matte / Gloss", Delivery: "5–7 business days", Origin: "Printed in USA" },
    },
    {
      id: 2,
      title: "Lay Flat Album",
      meta: "Soft Cover · 40 pages",
      price: "$44.99",
      rating: "★★★★☆",
      ratingCount: "(84 reviews)",
      badge: "sale",
      badgeLabel: "Sale",
      description:
        "Seamlessly panoramic pages that open completely flat, showcasing your photos across the full spread with no gutter cut-off.",
      images: ["assets/product-2.jpg"],
      specs: { Material: "170gsm gloss paper", Finish: "Gloss", Delivery: "5–7 business days", Origin: "Printed in USA" },
    },
    {
      id: 3,
      title: "Travel Journal",
      meta: "Soft Cover · 60 pages",
      price: "$19.99",
      rating: "★★★★★",
      ratingCount: "(52 reviews)",
      badge: null,
      badgeLabel: null,
      description:
        "Chronicle your adventures in this personalized travel journal. Includes lined and blank pages for notes, sketches, and memories.",
      images: ["assets/product-3.jpg"],
      specs: { Material: "120gsm uncoated paper", Finish: "Matte", Delivery: "5–7 business days", Origin: "Printed in USA" },
    },
    {
      id: 4,
      title: "Wedding Album",
      meta: "Hard Cover · 80 pages",
      price: "$89.99",
      rating: "★★★★★",
      ratingCount: "(210 reviews)",
      badge: "best",
      badgeLabel: "Best Seller",
      description:
        "Your wedding day deserves the finest. Luxurious hard cover with metallic foil stamping and archival-quality prints that last a lifetime.",
      images: ["assets/product-4.jpg"],
      specs: { Material: "300gsm art paper", Finish: "Satin", Delivery: "7–10 business days", Origin: "Printed in USA" },
    },
  ];

  /* ── State ──────────────────────────────────────────────── */
  let activeProductId = 1;
  let quantity = 1;
  let cartCount = 0;

  /* ── DOM refs ───────────────────────────────────────────── */
  const cards       = document.querySelectorAll(".product-card");
  const detailImage = document.getElementById("detailImage");
  const thumbStrip  = document.getElementById("thumbStrip");
  const detailTitle = document.getElementById("detailTitle");
  const detailBadge = document.getElementById("detailBadge");
  const detailPrice = document.getElementById("detailPrice");
  const detailDesc  = document.getElementById("detailDescription");
  const detailRating = document.getElementById("detailRatingCount");
  const qtyValue    = document.getElementById("qtyValue");
  const qtyMinus    = document.getElementById("qtyMinus");
  const qtyPlus     = document.getElementById("qtyPlus");
  const addToCart   = document.getElementById("addToCartBtn");
  const cartCountEl = document.querySelector(".cart-count");

  /* ── Card selection ─────────────────────────────────────── */
  function selectCard(id) {
    activeProductId = id;
    quantity = 1;
    qtyValue.textContent = 1;

    cards.forEach((c) => {
      const isActive = Number(c.dataset.id) === id;
      c.setAttribute("aria-pressed", isActive ? "true" : "false");
    });

    updatePanel(PRODUCTS.find((p) => p.id === id));
  }

  cards.forEach((card) => {
    card.addEventListener("click", () => selectCard(Number(card.dataset.id)));
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        selectCard(Number(card.dataset.id));
      }
    });
  });

  /* ── Panel update ───────────────────────────────────────── */
  function updatePanel(product) {
    if (!product) return;

    detailTitle.textContent = product.title;
    detailPrice.textContent = product.price;
    detailDesc.textContent  = product.description;
    detailRating.textContent = product.ratingCount;

    if (product.badge) {
      detailBadge.textContent = product.badgeLabel;
      detailBadge.className   = `detail-badge detail-badge--${product.badge}`;
      detailBadge.style.display = "";
    } else {
      detailBadge.style.display = "none";
    }

    detailImage.src = product.images[0];
    detailImage.alt = product.title;

    buildThumbs(product.images);
  }

  /* ── Thumbnail strip ────────────────────────────────────── */
  function buildThumbs(images) {
    thumbStrip.innerHTML = "";
    images.forEach((src, i) => {
      const btn = document.createElement("button");
      btn.className = `thumb${i === 0 ? " thumb--active" : ""}`;
      btn.innerHTML = `<img src="${src}" alt="View ${i + 1}" />`;
      btn.addEventListener("click", () => {
        detailImage.src = src;
        thumbStrip.querySelectorAll(".thumb").forEach((t) => t.classList.remove("thumb--active"));
        btn.classList.add("thumb--active");
      });
      thumbStrip.appendChild(btn);
    });
  }

  /* ── Quantity control ───────────────────────────────────── */
  qtyMinus.addEventListener("click", () => {
    if (quantity > 1) {
      quantity--;
      qtyValue.textContent = quantity;
    }
  });

  qtyPlus.addEventListener("click", () => {
    quantity++;
    qtyValue.textContent = quantity;
  });

  /* ── Add to cart ────────────────────────────────────────── */
  addToCart.addEventListener("click", () => {
    cartCount += quantity;
    cartCountEl.textContent = cartCount;

    const original = addToCart.textContent;
    addToCart.textContent = "Added!";
    addToCart.disabled = true;
    setTimeout(() => {
      addToCart.textContent = original;
      addToCart.disabled = false;
    }, 1200);
  });

  /* ── Option chips toggle ────────────────────────────────── */
  document.querySelectorAll(".option-chips").forEach((group) => {
    group.querySelectorAll(".chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        group.querySelectorAll(".chip").forEach((c) => c.classList.remove("chip--active"));
        chip.classList.add("chip--active");
      });
    });
  });

  /* ── Filter tags ────────────────────────────────────────── */
  document.querySelectorAll(".filter-tags .tag").forEach((tag) => {
    tag.addEventListener("click", () => {
      document.querySelectorAll(".filter-tags .tag").forEach((t) => t.classList.remove("tag--active"));
      tag.classList.add("tag--active");
    });
  });

  /* ── View toggle (grid / list) ──────────────────────────── */
  document.querySelectorAll(".view-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".view-btn").forEach((b) => b.classList.remove("view-btn--active"));
      btn.classList.add("view-btn--active");
      const gallery = document.querySelector(".gallery");
      gallery.dataset.view = btn.dataset.view;
      gallery.classList.toggle("gallery--list", btn.dataset.view === "list");
    });
  });

  /* ── Language switcher ──────────────────────────────────── */
  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".lang-btn").forEach((b) => b.classList.remove("lang-btn--active"));
      btn.classList.add("lang-btn--active");
      document.documentElement.lang = btn.dataset.lang;
    });
  });

  /* ── Search form (stub) ─────────────────────────────────── */
  document.querySelector(".search-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const query = document.querySelector(".search-input").value.trim();
    if (query) {
      console.log("Search:", query);
      // TODO: filter PRODUCTS array and re-render gallery
    }
  });

  /* ── Init ───────────────────────────────────────────────── */
  selectCard(1);
})();
