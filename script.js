/* ============================================================
   MISFOTOS — script.js  v2.0
   Vanilla JS · Sin dependencias
   Carga productos desde productos.json via fetch()
   ============================================================ */
'use strict';

/* ─────────────────────────────────────────────────────────────
   CONSTANTES
   ───────────────────────────────────────────────────────────── */

/* Precio adicional según número de páginas */
const PRECIO_PAGINAS = { 20: 0, 40: 10.00, 60: 18.00, 80: 25.00 };

/* Mapea badge string del JSON → clase CSS */
const BADGE_CLASE = {
  'NEW':         'new',
  'SALE':        'sale',
  'PREMIUM':     'best',
  'BEST SELLER': 'best',
  'CUSTOM BOOK': 'new',
};

const ZOOM_MIN  = 1;
const ZOOM_MAX  = 3;
const ZOOM_STEP = 0.5;

/* ─────────────────────────────────────────────────────────────
   CATÁLOGO — se llena desde productos.json vía fetch()
   ───────────────────────────────────────────────────────────── */
let CATALOGO = [];

/* ─────────────────────────────────────────────────────────────
   ESTADO GLOBAL — fuente de verdad única
   ───────────────────────────────────────────────────────────── */
const estado = {
  productoId:  null,
  imagenIndex: 0,
  zoom:        1,
  cantidad:    1,
  paginas:     20,
  tamanio:     '8×8 in',
  cubierta:    'Tapa Dura',
  carrito:     0,
};

/* ─────────────────────────────────────────────────────────────
   LOGGER — imprime en consola cada vez que algo cambia
   ───────────────────────────────────────────────────────────── */
function log(evento, payload = {}) {
  console.log(
    `%c[MisFotos]%c ${evento}`,
    'color:#1e3a8a; font-weight:700;',
    'color:#374151; font-weight:400;',
    payload,
  );
}

/* ─────────────────────────────────────────────────────────────
   HELPERS
   ───────────────────────────────────────────────────────────── */
const $  = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

function productoActual() {
  return CATALOGO.find(p => p.id === estado.productoId);
}

function calcularPrecio() {
  const p     = productoActual();
  const extra = PRECIO_PAGINAS[estado.paginas] ?? 0;
  return (p.precioBase + extra).toFixed(2);
}

/* badge: "BEST SELLER" → "best" */
function badgeClase(badge) {
  return BADGE_CLASE[(badge ?? '').toUpperCase()] ?? 'new';
}

/* ─────────────────────────────────────────────────────────────
   CARGA DE DATOS — fetch('productos.json')
   ───────────────────────────────────────────────────────────── */
async function cargarProductos() {
  try {
    log('json:cargando', { url: 'productos.json' });
    const res = await fetch('productos.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    CATALOGO = data.productos;
    log('json:ok', { total: CATALOGO.length, nombres: CATALOGO.map(p => p.nombre) });
    return true;
  } catch (err) {
    log('json:error', { mensaje: err.message });
    console.error(
      '[MisFotos] No se pudo cargar productos.json.\n' +
      'Sirve el proyecto desde un servidor local:\n' +
      '  → npx serve .\n' +
      '  → python -m http.server 3000',
      err,
    );
    return false;
  }
}

/* ─────────────────────────────────────────────────────────────
   RENDER — SELECTOR HORIZONTAL (tira superior)
   Muestra imagen + nombre + precio de cada producto del JSON
   ───────────────────────────────────────────────────────────── */
function renderSelector() {
  const strip = $('#selectorStrip');
  if (!strip) return;

  strip.innerHTML = CATALOGO.map(p => `
    <button
      class="selector-card${p.id === estado.productoId ? ' selector-card--activo' : ''}"
      data-id="${p.id}"
      aria-pressed="${p.id === estado.productoId}"
      aria-label="Seleccionar ${p.nombre}"
    >
      <div class="selector-card__img">
        <img src="${p.imagenes[0]}" alt="${p.nombre}" loading="lazy" />
        ${p.badge
          ? `<span class="selector-card__badge badge--${badgeClase(p.badge)}">${p.badge}</span>`
          : ''}
      </div>
      <div class="selector-card__info">
        <span class="selector-card__nombre">${p.nombre}</span>
        <span class="selector-card__precio">$${p.precioBase.toFixed(2)}</span>
      </div>
    </button>
  `).join('');

  $$('.selector-card', strip).forEach(btn => {
    btn.addEventListener('click', () => seleccionarProducto(Number(btn.dataset.id)));
  });

  log('selector:renderizado', { total: CATALOGO.length });
}

/* ─────────────────────────────────────────────────────────────
   RENDER — GALERÍA IZQUIERDA (grid de tarjetas)
   Genera las product-cards desde el catálogo
   ───────────────────────────────────────────────────────────── */
function renderGaleria() {
  const grid = $('#galleryGrid');
  if (!grid) return;

  grid.innerHTML = CATALOGO.map(p => `
    <article
      class="product-card"
      data-id="${p.id}"
      tabindex="0"
      role="button"
      aria-pressed="${p.id === estado.productoId}"
      aria-label="${p.nombre}"
    >
      <div class="product-card__media">
        <img
          src="${p.imagenes[0]}"
          alt="${p.nombre}"
          class="product-card__img"
          loading="lazy"
        />
        ${p.badge
          ? `<span class="product-card__badge product-card__badge--${badgeClase(p.badge)}">${p.badge}</span>`
          : ''}
        <button class="product-card__wish" aria-label="Agregar a favoritos">
          <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06
                     a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84
                     a5.5 5.5 0 0 0 0-7.78z"/>
          </svg>
        </button>
      </div>
      <div class="product-card__body">
        <h3 class="product-card__title">${p.nombre}</h3>
        <p class="product-card__meta">
          ${p.especificaciones.tapa} · ${p.especificaciones.paginas} pág.
        </p>
        <div class="product-card__rating">
          <span class="stars">★★★★★</span>
          <span class="rating-count">(${Math.floor(Math.random() * 180 + 20)})</span>
        </div>
        <div class="product-card__footer">
          <span class="product-card__price">$${p.precioBase.toFixed(2)}</span>
          <button class="btn btn--sm btn--outline">Personalizar</button>
        </div>
      </div>
    </article>
  `).join('');

  $$('.product-card', grid).forEach(card => {
    card.addEventListener('click', () => seleccionarProducto(Number(card.dataset.id)));
    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        seleccionarProducto(Number(card.dataset.id));
      }
    });
  });

  log('galeria:renderizada', { total: CATALOGO.length });
}

/* ─────────────────────────────────────────────────────────────
   RENDER — PANEL DERECHO (HTML completo dinámico)
   Se regenera completamente cada vez que cambia el producto
   ───────────────────────────────────────────────────────────── */
function renderPanel(producto) {
  const inner = $('#panelInner');
  if (!inner) return;

  const imgs  = producto.imagenes;
  const specs = producto.especificaciones;

  /* Thumbnails */
  const thumbsHTML = imgs.map((src, i) => `
    <button class="thumb${i === 0 ? ' thumb--active' : ''}"
            data-index="${i}" aria-label="Vista ${i + 1}">
      <img src="${src}" alt="Vista ${i + 1}" />
    </button>
  `).join('');

  /* Badge */
  const badgeHTML = producto.badge
    ? `<span class="detail-badge detail-badge--${badgeClase(producto.badge)}"
            id="detailBadge">${producto.badge}</span>`
    : '';

  /* Opciones de páginas con precio extra mostrado */
  const paginasHTML = [20, 40, 60, 80].map(n => `
    <option value="${n}" ${specs.paginas === n ? 'selected' : ''}>
      ${n} páginas ${PRECIO_PAGINAS[n] > 0 ? `(+$${PRECIO_PAGINAS[n].toFixed(2)})` : '(incluido)'}
    </option>
  `).join('');

  /* Especificaciones del JSON */
  const especsHTML = [
    ['Páginas', specs.paginas],
    ['Tamaño',  specs.tamaño],
    ['Tapa',    specs.tapa],
  ].map(([k, v]) => `
    <div class="specs-row">
      <dt class="specs-key">${k}</dt>
      <dd class="specs-val">${v}</dd>
    </div>
  `).join('');

  /* Renderiza el HTML completo del panel */
  inner.innerHTML = `
    <div class="detail-preview">
      <img
        src="${imgs[0]}"
        alt="${producto.nombre}"
        class="detail-preview__img"
        id="detailImage"
      />
      <div class="detail-preview__thumbs" id="thumbStrip">
        ${thumbsHTML}
      </div>
    </div>

    <div class="detail-info">

      <div class="detail-info__header">
        <h2 class="detail-title" id="detailTitle">${producto.nombre}</h2>
        ${badgeHTML}
      </div>

      <div class="detail-rating">
        <span class="stars">★★★★★</span>
        <span class="rating-count" id="detailRatingCount">(128 reseñas)</span>
      </div>

      <p class="detail-price" id="detailPrice">$${producto.precioBase.toFixed(2)}</p>

      <p class="detail-description" id="detailDescription">
        ${producto.descripcion}
      </p>

      <div class="detail-options">

        <div class="option-group">
          <label class="option-label" for="sizeSelect">Tamaño</label>
          <select class="option-select" id="sizeSelect">
            <option value="5×5 in">5×5 in</option>
            <option value="8×8 in" selected>8×8 in</option>
            <option value="10×10 in">10×10 in</option>
            <option value="12×12 in">12×12 in</option>
          </select>
        </div>

        <div class="option-group">
          <label class="option-label">Cubierta</label>
          <div class="option-chips" id="coverOptions">
            <button class="chip chip--active">${specs.tapa}</button>
            <button class="chip">Tapa Blanda</button>
            <button class="chip">Lay Flat</button>
          </div>
        </div>

        <div class="option-group">
          <label class="option-label" for="pagesSelect">Páginas</label>
          <select class="option-select" id="pagesSelect">
            ${paginasHTML}
          </select>
        </div>

      </div>

      <div class="detail-specs">
        <h4 class="specs-title">Especificaciones</h4>
        <dl class="specs-list">
          ${especsHTML}
        </dl>
      </div>

      <div class="detail-actions">
        <div class="qty-control">
          <button class="qty-btn" id="qtyMinus" aria-label="Disminuir">−</button>
          <span class="qty-value" id="qtyValue">${estado.cantidad}</span>
          <button class="qty-btn" id="qtyPlus"  aria-label="Aumentar">+</button>
        </div>
        <button class="btn btn--primary btn--full" id="addToCartBtn">
          Agregar al carrito
        </button>
      </div>

      <button class="btn btn--outline btn--full customize-btn">
        Comenzar a personalizar
      </button>

    </div>
  `;

  log('panel:renderizado', {
    id:      producto.id,
    nombre:  producto.nombre,
    precio:  `$${producto.precioBase}`,
    imagenes: imgs.length,
  });

  /* Sincroniza estado con el producto recién cargado */
  estado.paginas  = specs.paginas;
  estado.tamanio  = specs.tamaño  ?? '8×8 in';
  estado.cubierta = specs.tapa    ?? 'Tapa Dura';
  estado.cantidad = 1;

  /* Enlaza eventos del nuevo HTML */
  bindInputsPanel();
  Panel.actualizarResumen();

  /* Galería: thumbs + controles */
  Galeria.bindThumbs();
  Galeria.inyectarControles();
}

/* ─────────────────────────────────────────────────────────────
   SELECCIÓN CENTRAL — actualiza selector, galería y panel
   ───────────────────────────────────────────────────────────── */
let _cargaInicial = true;

function seleccionarProducto(id) {
  estado.productoId  = id;
  estado.imagenIndex = 0;
  estado.zoom        = 1;
  estado.cantidad    = 1;

  /* Marca activo en el selector horizontal */
  $$('.selector-card').forEach(c => {
    const activo = Number(c.dataset.id) === id;
    c.classList.toggle('selector-card--activo', activo);
    c.setAttribute('aria-pressed', String(activo));
  });

  /* Marca activo en la galería izquierda */
  $$('.product-card').forEach(c => {
    c.setAttribute('aria-pressed', String(Number(c.dataset.id) === id));
  });

  const producto = productoActual();
  if (producto) renderPanel(producto);

  /* Comportamiento según breakpoint (no en carga inicial) */
  if (!_cargaInicial) {
    if (esMobil()) {
      abrirSheet();
    } else if (esTablet()) {
      setTimeout(() =>
        $('#detailPanel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
      80);
    }
  }
  _cargaInicial = false;

  log('producto:seleccionado', {
    id,
    nombre:   producto?.nombre,
    precio:   `$${producto?.precioBase}`,
    imagenes: producto?.imagenes.length,
  });
}

/* ─────────────────────────────────────────────────────────────
   MÓDULO GALERÍA — zoom · thumbnails · flechas
   ───────────────────────────────────────────────────────────── */
const Galeria = {

  /* Enlaza clicks a los thumbnails ya renderizados en el DOM */
  bindThumbs() {
    $$('#thumbStrip .thumb').forEach((btn, i) => {
      btn.addEventListener('click', () => this.irA(i));
    });
  },

  irA(index) {
    const imagenes = productoActual().imagenes;
    const total    = imagenes.length;
    estado.imagenIndex = ((index % total) + total) % total;

    const img = $('#detailImage');
    if (img) {
      img.style.opacity = '0';
      setTimeout(() => {
        img.src           = imagenes[estado.imagenIndex];
        img.alt           = productoActual().nombre;
        img.style.opacity = '1';
      }, 140);
    }

    $$('#thumbStrip .thumb').forEach((btn, i) =>
      btn.classList.toggle('thumb--active', i === estado.imagenIndex)
    );

    this.setZoom(1, { silencioso: true });

    log('galeria:imagen', {
      index: estado.imagenIndex,
      src:   imagenes[estado.imagenIndex],
      total,
    });
  },

  siguiente() { this.irA(estado.imagenIndex + 1); },
  anterior()  { this.irA(estado.imagenIndex - 1); },

  setZoom(nivel, { silencioso = false } = {}) {
    estado.zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, nivel));

    const img = $('#detailImage');
    if (img) {
      img.style.transform       = `scale(${estado.zoom})`;
      img.style.transformOrigin = 'center center';
      img.style.cursor          = estado.zoom > 1 ? 'zoom-out' : 'zoom-in';
    }

    const lbl  = $('#zoomLabel');
    const btnM = $('#zoomMinus');
    const btnP = $('#zoomPlus');
    if (lbl)  lbl.textContent = `${Math.round(estado.zoom * 100)}%`;
    if (btnM) btnM.disabled   = estado.zoom <= ZOOM_MIN;
    if (btnP) btnP.disabled   = estado.zoom >= ZOOM_MAX;

    if (!silencioso) log('galeria:zoom', { nivel: estado.zoom });
  },

  zoomIn()  { this.setZoom(estado.zoom + ZOOM_STEP); },
  zoomOut() { this.setZoom(estado.zoom - ZOOM_STEP); },

  /* Inyecta flechas y barra de zoom encima de la imagen.
     Elimina el overlay previo para evitar duplicados al cambiar producto. */
  inyectarControles() {
    const viejo = $('#galleryOverlay');
    if (viejo) viejo.remove();

    const preview = $('.detail-preview');
    if (!preview) return;

    const overlay = document.createElement('div');
    overlay.id        = 'galleryOverlay';
    overlay.className = 'g-overlay';
    overlay.innerHTML = `
      <button class="g-arrow g-arrow--prev" id="btnPrev" aria-label="Anterior">&#8592;</button>
      <button class="g-arrow g-arrow--next" id="btnNext" aria-label="Siguiente">&#8594;</button>
      <div class="g-zoom">
        <button class="g-zoom__btn" id="zoomMinus" aria-label="Alejar">−</button>
        <span   class="g-zoom__label" id="zoomLabel">100%</span>
        <button class="g-zoom__btn" id="zoomPlus"  aria-label="Acercar">+</button>
      </div>
    `;
    preview.appendChild(overlay);

    $('#btnPrev').addEventListener('click',  () => Galeria.anterior());
    $('#btnNext').addEventListener('click',  () => Galeria.siguiente());
    $('#zoomMinus').addEventListener('click', () => Galeria.zoomOut());
    $('#zoomPlus').addEventListener('click',  () => Galeria.zoomIn());

    const img = $('#detailImage');
    if (img) {
      img.addEventListener('wheel', e => {
        e.preventDefault();
        e.deltaY < 0 ? Galeria.zoomIn() : Galeria.zoomOut();
      }, { passive: false });

      img.addEventListener('click', () => {
        estado.zoom > 1 ? Galeria.setZoom(1) : Galeria.setZoom(2);
      });
    }

    log('galeria:controles-inyectados', {});
  },
};

/* ─────────────────────────────────────────────────────────────
   MÓDULO PANEL — helpers de precio y resumen
   ───────────────────────────────────────────────────────────── */
const Panel = {

  actualizarPrecio() {
    const precio = calcularPrecio();
    const el     = $('#detailPrice');
    if (el) el.textContent = `$${precio}`;
    this.actualizarResumen();

    log('panel:precio', {
      base:         productoActual()?.precioBase,
      extraPaginas: PRECIO_PAGINAS[estado.paginas] ?? 0,
      paginas:      estado.paginas,
      total:        `$${precio}`,
    });
  },

  /* Crea o actualiza la caja de resumen de configuración */
  actualizarResumen() {
    let caja = $('#configResumen');

    if (!caja) {
      caja            = document.createElement('div');
      caja.id         = 'configResumen';
      caja.className  = 'cfg-resumen';
      const ref       = $('.detail-actions');
      if (ref) ref.parentNode.insertBefore(caja, ref);
    }

    const precio = parseFloat(calcularPrecio());
    const total  = (precio * estado.cantidad).toFixed(2);

    caja.innerHTML = `
      <p class="cfg-resumen__titulo">Configuración actual</p>
      <ul class="cfg-resumen__lista">
        <li><span>Tamaño</span>    <strong>${estado.tamanio}</strong></li>
        <li><span>Cubierta</span>  <strong>${estado.cubierta}</strong></li>
        <li><span>Páginas</span>   <strong>${estado.paginas}</strong></li>
        <li><span>Precio ud.</span><strong>$${precio.toFixed(2)}</strong></li>
        <li><span>Cantidad</span>  <strong>${estado.cantidad}</strong></li>
        <li class="cfg-resumen__total">
          <span>Total</span><strong>$${total}</strong>
        </li>
      </ul>
    `;

    log('panel:resumen', {
      tamanio:  estado.tamanio,
      cubierta: estado.cubierta,
      paginas:  estado.paginas,
      cantidad: estado.cantidad,
      total:    `$${total}`,
    });
  },
};

/* ─────────────────────────────────────────────────────────────
   BIND INPUTS DEL PANEL
   Se llama después de cada renderPanel() porque el HTML es nuevo
   Todos los inputs disparan 'change' + 'input' para ver cambios en vivo
   ───────────────────────────────────────────────────────────── */
function bindInputsPanel() {

  /* Tamaño */
  const sizeSelect = $('#sizeSelect');
  if (sizeSelect) {
    const onSize = e => {
      estado.tamanio = e.target.value;
      Panel.actualizarResumen();
      log('input:tamanio', { valor: estado.tamanio });
    };
    sizeSelect.addEventListener('change', onSize);
    sizeSelect.addEventListener('input',  onSize);
  }

  /* Páginas → recalcula precio */
  const pagesSelect = $('#pagesSelect');
  if (pagesSelect) {
    const onPaginas = e => {
      const val = parseInt(e.target.value);
      if (!Number.isNaN(val)) {
        estado.paginas = val;
        Panel.actualizarPrecio();
      }
      log('input:paginas', {
        paginas:     estado.paginas,
        extraPrecio: `+$${PRECIO_PAGINAS[estado.paginas] ?? 0}`,
        totalNuevo:  `$${calcularPrecio()}`,
      });
    };
    pagesSelect.addEventListener('change', onPaginas);
    pagesSelect.addEventListener('input',  onPaginas);
  }

  /* Chips de cubierta */
  const coverOptions = $('#coverOptions');
  if (coverOptions) {
    $$('.chip', coverOptions).forEach(chip => {
      chip.addEventListener('click', () => {
        $$('.chip', coverOptions).forEach(c => c.classList.remove('chip--active'));
        chip.classList.add('chip--active');
        estado.cubierta = chip.textContent.trim();
        Panel.actualizarResumen();
        log('input:cubierta', { cubierta: estado.cubierta });
      });
    });
  }

  /* Cantidad */
  const qtyMinus = $('#qtyMinus');
  const qtyPlus  = $('#qtyPlus');
  const qtyValue = $('#qtyValue');

  qtyMinus?.addEventListener('click', () => {
    if (estado.cantidad <= 1) return;
    estado.cantidad--;
    if (qtyValue) qtyValue.textContent = estado.cantidad;
    Panel.actualizarResumen();
    log('input:cantidad', { cantidad: estado.cantidad });
  });

  qtyPlus?.addEventListener('click', () => {
    estado.cantidad++;
    if (qtyValue) qtyValue.textContent = estado.cantidad;
    Panel.actualizarResumen();
    log('input:cantidad', { cantidad: estado.cantidad });
  });

  /* Agregar al carrito */
  const addToCart = $('#addToCartBtn');
  if (addToCart) {
    addToCart.addEventListener('click', () => {
      estado.carrito += estado.cantidad;
      const cartCount = $('.cart-count');
      if (cartCount) cartCount.textContent = estado.carrito;

      addToCart.textContent = '¡Agregado!';
      addToCart.disabled    = true;
      setTimeout(() => {
        addToCart.textContent = 'Agregar al carrito';
        addToCart.disabled    = false;
      }, 1400);

      log('carrito:agregar', {
        producto:     productoActual()?.nombre,
        cantidad:     estado.cantidad,
        precioUd:     `$${calcularPrecio()}`,
        totalCarrito: estado.carrito,
      });
    });
  }
}

/* ─────────────────────────────────────────────────────────────
   EVENTOS GLOBALES (solo se registran una vez al iniciar)
   ───────────────────────────────────────────────────────────── */

/* Teclado — flechas navegan imágenes, +/- controlan zoom */
function bindTeclado() {
  document.addEventListener('keydown', e => {
    const tag = document.activeElement?.tagName ?? '';
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

    const acc = {
      'ArrowLeft':  () => { e.preventDefault(); Galeria.anterior(); },
      'ArrowRight': () => { e.preventDefault(); Galeria.siguiente(); },
      '+':          () => Galeria.zoomIn(),
      '=':          () => Galeria.zoomIn(),
      '-':          () => Galeria.zoomOut(),
      '0':          () => Galeria.setZoom(1),
    };
    acc[e.key]?.();
  });
}

/* Filter tags */
function bindFilterTags() {
  $$('.filter-tags .tag').forEach(tag => {
    tag.addEventListener('click', () => {
      $$('.filter-tags .tag').forEach(t => t.classList.remove('tag--active'));
      tag.classList.add('tag--active');
      log('filtro:categoria', { categoria: tag.textContent.trim() });
    });
  });
}

/* Idioma — sincroniza todos los botones (header + mobile-nav) */
function bindIdioma() {
  const syncLang = lang => {
    $$('.lang-btn').forEach(b =>
      b.classList.toggle('lang-btn--active', b.dataset.lang === lang)
    );
    document.documentElement.lang = lang;
  };

  /* Estado inicial */
  syncLang(document.documentElement.lang || 'en');

  $$('.lang-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      syncLang(btn.dataset.lang);
      log('idioma:cambio', { idioma: btn.dataset.lang });
    });
  });
}

/* ─────────────────────────────────────────────────────────────
   RESPONSIVE HELPERS
   ───────────────────────────────────────────────────────────── */
const esMobil  = () => window.innerWidth <= 640;
const esTablet = () => window.innerWidth > 640 && window.innerWidth <= 1024;

/* ─────────────────────────────────────────────────────────────
   HAMBURGER — menú móvil
   ───────────────────────────────────────────────────────────── */
function initHamburger() {
  const btn = $('#hamburger');
  const nav = $('#mobileNav');
  if (!btn || !nav) return;

  const cerrarNav = () => {
    nav.classList.remove('mobile-nav--open');
    btn.classList.remove('hamburger--open');
    btn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  };

  btn.addEventListener('click', e => {
    e.stopPropagation();
    const abierto = nav.classList.toggle('mobile-nav--open');
    btn.classList.toggle('hamburger--open', abierto);
    btn.setAttribute('aria-expanded', String(abierto));
    document.body.style.overflow = abierto ? 'hidden' : '';
    log('nav:hamburger', { abierto });
  });

  $$('.mobile-nav__link', nav).forEach(link => {
    link.addEventListener('click', cerrarNav);
  });

  document.addEventListener('click', e => {
    if (!nav.contains(e.target) && !btn.contains(e.target)) cerrarNav();
  });
}

/* ─────────────────────────────────────────────────────────────
   BOTTOM SHEET — detalle en móvil
   ───────────────────────────────────────────────────────────── */
function abrirSheet() {
  const panel    = $('#detailPanel');
  const backdrop = $('#sheetBackdrop');
  if (!panel || !backdrop) return;
  panel.classList.add('detail-panel--open');
  backdrop.classList.add('sheet-backdrop--visible');
  document.documentElement.style.overflow = 'hidden';
  document.body.style.overflow = 'hidden';
  log('sheet:abierto', {});
}

function cerrarSheet() {
  const panel    = $('#detailPanel');
  const backdrop = $('#sheetBackdrop');
  if (!panel || !backdrop) return;
  panel.classList.remove('detail-panel--open');
  backdrop.classList.remove('sheet-backdrop--visible');
  document.documentElement.style.overflow = '';
  document.body.style.overflow = '';
  log('sheet:cerrado', {});
}

function initMobileSheet() {
  $('#sheetBackdrop')?.addEventListener('click', cerrarSheet);
  $('#sheetClose')?.addEventListener('click',    cerrarSheet);

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') cerrarSheet();
  });

  window.addEventListener('resize', () => {
    if (!esMobil()) {
      cerrarSheet();
    }
    if (window.innerWidth > 1024) {
      $('#mobileNav')?.classList.remove('mobile-nav--open');
      $('#hamburger')?.classList.remove('hamburger--open');
      $('#hamburger')?.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    }
  });
}

/* Búsqueda */
function bindSearch() {
  const form  = $('.search-form');
  const input = $('.search-input');
  if (!form) return;

  form.addEventListener('submit', e => {
    e.preventDefault();
    const query = input?.value.trim();
    if (!query) return;
    log('busqueda:submit', { query });
    /* TODO: filtrar CATALOGO y re-renderizar galería */
  });

  input?.addEventListener('input', e => {
    log('busqueda:escribiendo', { query: e.target.value });
  });
}

/* ─────────────────────────────────────────────────────────────
   ESTILOS DINÁMICOS — controles de imagen y caja de resumen
   Se inyectan en <head> para no necesitar un archivo CSS extra
   ───────────────────────────────────────────────────────────── */
function inyectarEstilos() {
  if ($('#script-styles')) return;
  const style = document.createElement('style');
  style.id = 'script-styles';
  style.textContent = `
    #detailImage {
      transition: opacity 140ms ease, transform 250ms ease;
      display: block; width: 100%;
    }

    /* Overlay galería */
    .g-overlay { position: absolute; inset: 0; pointer-events: none; }

    .g-arrow {
      position: absolute; top: 50%; transform: translateY(-50%);
      pointer-events: all; width: 36px; height: 36px; border-radius: 50%;
      background: rgba(255,255,255,.9); border: 1.5px solid #e3e3e0;
      font-size: 1rem; color: #111;
      display: flex; align-items: center; justify-content: center;
      cursor: pointer; opacity: 0;
      transition: opacity 180ms ease, background 180ms ease;
    }
    .detail-preview:hover .g-arrow { opacity: 1; }
    .g-arrow:hover    { background: #fff; }
    .g-arrow:disabled { opacity: .25; cursor: default; }
    .g-arrow--prev { left:  10px; }
    .g-arrow--next { right: 10px; }

    /* Barra de zoom */
    .g-zoom {
      position: absolute; bottom: 10px; right: 10px;
      pointer-events: all; display: flex; align-items: center; gap: 4px;
      background: rgba(255,255,255,.92); border: 1.5px solid #e3e3e0;
      border-radius: 6px; padding: 3px 6px;
    }
    .g-zoom__btn {
      width: 24px; height: 24px; border-radius: 4px;
      font-size: 1.1rem; font-weight: 500; color: #111;
      cursor: pointer; display: flex; align-items: center; justify-content: center;
      transition: background 140ms ease;
    }
    .g-zoom__btn:hover    { background: #f2f2f0; }
    .g-zoom__btn:disabled { opacity: .3; cursor: default; }
    .g-zoom__label {
      min-width: 36px; text-align: center;
      font-size: 0.75rem; font-weight: 700; color: #6b6b69; user-select: none;
    }

    /* Caja de resumen de configuración */
    .cfg-resumen {
      background: #fff; border: 1.5px solid #e3e3e0;
      border-radius: 8px; padding: 1rem 1.25rem; font-size: 0.8125rem;
    }
    .cfg-resumen__titulo {
      font-size: 0.6875rem; font-weight: 700;
      text-transform: uppercase; letter-spacing: 0.08em;
      color: #6b6b69; margin-bottom: 0.625rem;
    }
    .cfg-resumen__lista {
      list-style: none; margin: 0; padding: 0;
      display: flex; flex-direction: column; gap: 0.375rem;
    }
    .cfg-resumen__lista li {
      display: flex; justify-content: space-between;
      align-items: baseline; color: #6b6b69;
    }
    .cfg-resumen__lista li strong { color: #111; }
    .cfg-resumen__total {
      margin-top: 0.5rem; padding-top: 0.5rem;
      border-top: 1px solid #e3e3e0; font-weight: 700; color: #111 !important;
    }
    .cfg-resumen__total strong { font-size: 1.05rem; }

    /* Placeholder mientras carga */
    .panel-placeholder {
      display: flex; align-items: center; justify-content: center;
      min-height: 200px; color: #6b6b69; font-size: 0.875rem;
      padding: 2rem; text-align: center; line-height: 1.8;
    }
    .panel-placeholder code {
      background: #f2f2f0; padding: 2px 6px; border-radius: 4px;
      font-family: monospace; font-size: 0.8rem;
    }
  `;
  document.head.appendChild(style);
}

/* ─────────────────────────────────────────────────────────────
   SISTEMA DE FONDO EN ESCENAS — estilo Floema
   Cada sección tiene una imagen asociada.
   IntersectionObserver detecta cuál sección está visible
   y hace cross-fade a la imagen correspondiente.
   ───────────────────────────────────────────────────────────── */
function initScrollBackground() {
  const ESCENAS = [
    {
      seccion: '#hero',
      imagen:  'imagenes/Fondo1.jpg',     /* Fotos vintage en mesa — atmospheric */
    },
    {
      seccion: '#productSelector',
      imagen:  'imagenes/Apoyo1.jpg',     /* Fotos esparcidas desde arriba */
    },
    {
      seccion: '#products',
      imagen:  'imagenes/Apoyo4.jpg',     /* Mapa + cámara + prints — editorial */
    },
    {
      seccion: '#contact',
      imagen:  'imagenes/Album.jpg',      /* Álbum vintage abierto — nostalgia */
    },
  ];

  const contenedor = $('#sceneBg');
  if (!contenedor) return;

  /* Crea un div por escena y los apila en #sceneBg */
  ESCENAS.forEach((escena, i) => {
    const slide = document.createElement('div');
    slide.className = `scene-slide${i === 0 ? ' scene-slide--active' : ''}`;
    slide.style.backgroundImage = `url('${escena.imagen}')`;
    contenedor.appendChild(slide);
    escena.slide = slide;
  });

  /* Pre-carga las imágenes para evitar parpadeo en el primer cambio */
  ESCENAS.forEach(e => {
    const img = new Image();
    img.src = e.imagen;
  });

  let escenaActual = ESCENAS[0];

  function activarEscena(escena) {
    if (escena === escenaActual) return;
    escenaActual.slide.classList.remove('scene-slide--active');
    escena.slide.classList.add('scene-slide--active');
    escenaActual = escena;
    log('escena:cambio', { seccion: escena.seccion, imagen: escena.imagen });
  }

  /* Intersection Observer — dispara al 20% de visibilidad de cada sección */
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const id      = '#' + entry.target.id;
      const escena  = ESCENAS.find(e => e.seccion === id);
      if (escena) activarEscena(escena);
    });
  }, {
    threshold: 0.12,          /* activa cuando el 12% de la sección es visible */
    rootMargin: '0px 0px -5% 0px',
  });

  ESCENAS.forEach(escena => {
    const el = $(escena.seccion);
    if (el) observer.observe(el);
  });

  log('escenas:iniciadas', { total: ESCENAS.length });
}

/* ─────────────────────────────────────────────────────────────
   INICIALIZACIÓN — punto de entrada
   ───────────────────────────────────────────────────────────── */
async function init() {
  inyectarEstilos();

  /* Fondo en escenas — arranca inmediatamente, independiente del JSON */
  initScrollBackground();

  /* Eventos que no dependen del catálogo */
  bindTeclado();
  bindFilterTags();
  bindIdioma();
  bindSearch();
  initHamburger();
  initMobileSheet();

  /* Carga el JSON */
  const ok = await cargarProductos();

  if (!ok || !CATALOGO.length) {
    const inner = $('#panelInner');
    if (inner) inner.innerHTML = `
      <div class="panel-placeholder">
        ⚠️ No se pudo cargar <code>productos.json</code>.<br>
        Sirve el proyecto desde un servidor local:<br>
        <code>npx serve .</code> &nbsp;|&nbsp; <code>python -m http.server</code>
      </div>
    `;
    return;
  }

  /* Renderiza selector y galería con los datos del JSON */
  renderSelector();
  renderGaleria();

  /* Carga el primer producto por defecto */
  seleccionarProducto(CATALOGO[0].id);

  log('app:lista', {
    version:   '2.0',
    productos: CATALOGO.length,
    timestamp: new Date().toISOString(),
  });
}

/* Espera DOM listo o arranca de inmediato */
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
