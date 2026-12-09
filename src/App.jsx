import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  CircleUserRound,
  Clock3,
  LogOut,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import api, { parseAuthSession } from "./api.js";
import {
  isValidPassword,
  PasswordRequirements,
  ProfileDialog,
  UsersDialog,
} from "./AdminAccountViews.jsx";

const metropolitanCommunes = [
  "Alhué",
  "Buin",
  "Calera de Tango",
  "Cerrillos",
  "Cerro Navia",
  "Colina",
  "Conchalí",
  "Curacaví",
  "El Bosque",
  "El Monte",
  "Estación Central",
  "Huechuraba",
  "Independencia",
  "Isla de Maipo",
  "La Cisterna",
  "La Florida",
  "La Granja",
  "La Pintana",
  "La Reina",
  "Lampa",
  "Las Condes",
  "Lo Barnechea",
  "Lo Espejo",
  "Lo Prado",
  "Macul",
  "Maipú",
  "María Pinto",
  "Melipilla",
  "Ñuñoa",
  "Padre Hurtado",
  "Paine",
  "Pedro Aguirre Cerda",
  "Peñaflor",
  "Peñalolén",
  "Pirque",
  "Providencia",
  "Pudahuel",
  "Puente Alto",
  "Quilicura",
  "Quinta Normal",
  "Recoleta",
  "Renca",
  "San Bernardo",
  "San Joaquín",
  "San José de Maipo",
  "San Miguel",
  "San Pedro",
  "San Ramón",
  "Santiago",
  "Talagante",
  "Tiltil",
  "Vitacura",
];

const money = (value) =>
  new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: "CLP",
    maximumFractionDigits: 0,
  }).format(value);

function Brand({ onClick }) {
  return (
    <button className="brand" onClick={onClick} aria-label="Ir al catálogo">
      <span className="brand-mark">c.</span>
      <span className="brand-name">cestino</span>
    </button>
  );
}

function Header({ view, cartCount, onNavigate, onOpenCart, onOpenTracking }) {
  return (
    <header className="site-header">
      <div className="header-inner">
        <Brand onClick={() => onNavigate("catalog")} />
        <nav className="main-nav" aria-label="Navegación principal">
          <button
            className={view === "catalog" ? "nav-link active" : "nav-link"}
            onClick={() => onNavigate("catalog")}
          >
            Catálogo
          </button>
          <button className="nav-link tracking-nav-link" onClick={onOpenTracking}>
            Seguimiento de pedido
          </button>
        </nav>
        <button className="cart-trigger" onClick={onOpenCart} aria-label={`Abrir carrito, ${cartCount} productos`}>
          <ShoppingBag size={19} strokeWidth={1.7} />
          <span className="cart-label">Carrito</span>
          <span className="cart-count">{cartCount}</span>
        </button>
      </div>
    </header>
  );
}

function ProductCard({ product, onAdd }) {
  const outOfStock = product.stock === 0;

  return (
    <article className="product-card">
      <div className="product-image-wrap">
        <img className="product-image" src={product.imagen} alt={product.nombre} />
        {product.tag && <span className="product-tag">{product.tag}</span>}
      </div>
      <div className="product-info">
        <div className="product-heading">
          <div>
            <span className="eyebrow">{product.categoria}</span>
            <h3>{product.nombre}</h3>
          </div>
          <span className="product-price">{money(product.precio)}</span>
        </div>
        <p className="product-detail">{product.detalle}</p>
        <p className="product-stock">{product.stock} disponibles</p>
        <button
          className="add-button"
          disabled={outOfStock}
          onClick={() => onAdd(product)}
        >
          {outOfStock ? "Agotado" : "Agregar al carrito"}
          {!outOfStock && <Plus size={16} />}
        </button>
      </div>
    </article>
  );
}

function Catalog({ products, onAdd, loading, error, onRetry }) {
  const [category, setCategory] = useState("Todos");
  const categories = ["Todos", "Panes", "Pasteles"];
  const normalizedCategory = category.trim().toLowerCase();
  const filteredProducts = normalizedCategory === "todos"
    ? products
    : products.filter(
        (product) =>
          (product.categoria || "").trim().toLowerCase() === normalizedCategory,
      );

  return (
    <main className="page-shell">
      <section className="hero">
        <div className="hero-copy">
          <span className="hero-kicker"><span /> Panadería artesanal · Santiago</span>
          <h1>Hecho con tiempo.<br /><em>Disfrutado sin prisa.</em></h1>
          <p>Pan de masa madre y pastelería de estación, elaborados cada día con ingredientes honestos.</p>
          <a className="text-link" href="#catalogo">
            Explorar la carta <ArrowRight size={17} />
          </a>
        </div>
        <div className="hero-photo">
          <img
            src="/images/bakery-hero.svg"
            alt="Pan artesanal recién horneado"
          />
          <div className="hero-note"><span>01</span><span>La paciencia también<br />es un ingrediente.</span></div>
        </div>
        <span className="hero-index">Masa madre / 2024</span>
      </section>

      <section className="catalog-section" id="catalogo">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Nuestra selección</span>
            <h2>Del horno a tu mesa</h2>
          </div>
          <p>Pequeños lotes, ingredientes de temporada y mucho cuidado en cada detalle.</p>
        </div>
        <div className="catalog-toolbar">
          <div className="filter-group" aria-label="Filtrar por categoría">
            {categories.map((item) => (
              <button
                key={item}
                className={category === item ? "filter-button selected" : "filter-button"}
                onClick={() => setCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>
          <span className="result-count">
            {loading ? "Cargando..." : `${filteredProducts.length} productos`}
          </span>
        </div>
        {loading ? (
          <p className="catalog-status" role="status">Cargando productos...</p>
        ) : error ? (
          <div className="catalog-status catalog-error" role="alert">
            <p>{error}</p>
            <button className="outline-button small-outline" onClick={onRetry}>Reintentar</button>
          </div>
        ) : filteredProducts.length === 0 ? (
          <p className="catalog-status">No hay productos disponibles en esta categoría.</p>
        ) : (
          <div className="product-grid">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} onAdd={onAdd} />
            ))}
          </div>
        )}
      </section>

      <section className="promise-strip">
        <div><span className="promise-number">01</span><span>Fermentación lenta<br />y natural</span></div>
        <div><span className="promise-number">02</span><span>Ingredientes reales,<br />de origen local</span></div>
        <div><span className="promise-number">03</span><span>Horneado fresco<br />cada mañana</span></div>
      </section>
    </main>
  );
}

function CartDrawer({ open, cart, products, onClose, onChangeQuantity, onRemove, onCheckout }) {
  const subtotal = cart.reduce((sum, item) => sum + item.precio * item.cantidad, 0);

  return (
    <>
      {open && <button className="drawer-backdrop" onClick={onClose} aria-label="Cerrar carrito" />}
      <aside className={open ? "cart-drawer open" : "cart-drawer"} aria-hidden={!open}>
        <div className="drawer-header">
          <div>
            <span className="eyebrow">Tu selección</span>
            <h2>Carrito <span>({cart.reduce((sum, item) => sum + item.cantidad, 0)})</span></h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Cerrar carrito"><X size={21} /></button>
        </div>
        <div className="drawer-content">
          {cart.length === 0 ? (
            <div className="empty-cart">
              <ShoppingBag size={30} strokeWidth={1.3} />
              <h3>Tu carrito está vacío</h3>
              <p>Un buen pan puede ser el comienzo de algo.</p>
              <button className="outline-button" onClick={onClose}>Explorar catálogo</button>
            </div>
          ) : (
            <>
              <div className="cart-items">
                {cart.map((item) => {
                  const product = products.find((entry) => entry.id === item.id);
                  return (
                    <div className="cart-item" key={item.id}>
                      <img src={item.imagen} alt="" />
                      <div className="cart-item-main">
                        <div className="cart-item-top">
                          <div><h3>{item.nombre}</h3><span>{money(item.precio)}</span></div>
                          <button className="remove-button" onClick={() => onRemove(item.id)} aria-label={`Eliminar ${item.nombre}`}><Trash2 size={16} /></button>
                        </div>
                        <div className="quantity-control">
                          <button onClick={() => onChangeQuantity(item.id, -1)} aria-label="Disminuir cantidad"><Minus size={13} /></button>
                          <span>{item.cantidad}</span>
                          <button
                            onClick={() => onChangeQuantity(item.id, 1)}
                            disabled={!product || item.cantidad >= product.stock}
                            aria-label="Aumentar cantidad"
                          ><Plus size={13} /></button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="cart-summary">
                <div><span>Subtotal</span><strong>{money(subtotal)}</strong></div>
                <div><span>Envío</span><span className="muted">Se calcula al confirmar</span></div>
                <p>Los pedidos se preparan frescos para ti.</p>
                <button className="primary-button full-button" onClick={onCheckout}>
                  Proceder al pago <ArrowRight size={17} />
                </button>
              </div>
            </>
          )}
        </div>
      </aside>
    </>
  );
}

function Checkout({
  cart,
  onBack,
  onPayment,
  paying,
  pendingOrderId,
  onResumePayment,
}) {
  const subtotal = cart.reduce((sum, item) => sum + item.precio * item.cantidad, 0);
  const [tipoEntrega, setTipoEntrega] = useState("DESPACHO");
  const costoEnvio = tipoEntrega === "DESPACHO" ? 2500 : 0;
  const total = subtotal + costoEnvio;
  const [form, setForm] = useState({
    nombre: "",
    email: "",
    telefono: "",
    calle: "",
    numero: "",
    comuna: "",
  });
  const [errors, setErrors] = useState({});
  const [privacyConsent, setPrivacyConsent] = useState(false);

  const update = (event) => {
    setForm({ ...form, [event.target.name]: event.target.value });
    setErrors({ ...errors, [event.target.name]: "" });
  };
  const submit = (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!form.nombre.trim()) nextErrors.nombre = "Ingresa tu nombre.";
    if (tipoEntrega === "DESPACHO") {
      if (!form.calle.trim()) nextErrors.calle = "Ingresa una calle.";
      if (!form.numero.trim()) nextErrors.numero = "Ingresa un número.";
      if (!metropolitanCommunes.includes(form.comuna)) {
        nextErrors.comuna = "Selecciona una comuna de la Región Metropolitana.";
      }
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) nextErrors.email = "Ingresa un correo válido.";
    if (!form.telefono.trim()) nextErrors.telefono = "Ingresa un teléfono de contacto.";
    if (!privacyConsent) {
      nextErrors.privacyConsent = "Debes autorizar el tratamiento de tus datos para continuar.";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) onPayment(form, tipoEntrega);
  };

  return (
    <main className="checkout-page">
      <button className="back-link" onClick={onBack}><ArrowLeft size={16} /> Volver al carrito</button>
      <div className="checkout-title">
        <span className="eyebrow">Un último paso</span>
        <h1>Finaliza tu pedido</h1>
        <p>Déjanos tus datos y nos ocupamos del resto.</p>
      </div>
      <div className="checkout-layout">
        <form className="checkout-form" onSubmit={submit} noValidate>
          <section className="form-section">
            <div className="form-section-title"><span>01</span><h2>Datos del pedido</h2></div>
            <fieldset className="delivery-options">
              <legend>Modalidad de entrega</legend>
              <label className={tipoEntrega === "RETIRO" ? "delivery-option selected" : "delivery-option"}>
                <input
                  type="radio"
                  name="tipo_entrega"
                  value="RETIRO"
                  checked={tipoEntrega === "RETIRO"}
                  onChange={() => setTipoEntrega("RETIRO")}
                />
                <span>Retiro en tienda (Ñuñoa — Gratis)</span>
              </label>
              <label className={tipoEntrega === "DESPACHO" ? "delivery-option selected" : "delivery-option"}>
                <input
                  type="radio"
                  name="tipo_entrega"
                  value="DESPACHO"
                  checked={tipoEntrega === "DESPACHO"}
                  onChange={() => setTipoEntrega("DESPACHO")}
                />
                <span>Despacho a domicilio (+$2.500 CLP)</span>
              </label>
            </fieldset>
            <label className="field">
              <span>Nombre completo</span>
              <input name="nombre" value={form.nombre} onChange={update} placeholder="Tu nombre y apellido" autoComplete="name" maxLength={100} required />
              {errors.nombre && <small>{errors.nombre}</small>}
            </label>
            <label className="field">
              <span>Correo electrónico</span>
              <input name="email" type="email" value={form.email} onChange={update} placeholder="tu@correo.com" autoComplete="email" maxLength={100} required />
              {errors.email && <small>{errors.email}</small>}
            </label>
            <label className="field">
              <span>Teléfono</span>
              <input name="telefono" type="tel" value={form.telefono} onChange={update} placeholder="+56 9 1234 5678" autoComplete="tel" maxLength={30} required />
              {errors.telefono && <small>{errors.telefono}</small>}
            </label>
            {tipoEntrega === "DESPACHO" && (
              <>
                <label className="field">
                  <span>Calle</span>
                  <input name="calle" value={form.calle} onChange={update} placeholder="Nombre de la calle" autoComplete="address-line1" maxLength={150} required />
                  {errors.calle && <small>{errors.calle}</small>}
                </label>
                <label className="field">
                  <span>Número</span>
                  <input name="numero" value={form.numero} onChange={update} placeholder="Número y departamento" maxLength={30} required />
                  {errors.numero && <small>{errors.numero}</small>}
                </label>
                <label className="field">
                  <span>Comuna</span>
                  <select name="comuna" value={form.comuna} onChange={update} autoComplete="address-level2" required>
                    <option value="">Selecciona una comuna</option>
                    {metropolitanCommunes.map((comuna) => (
                      <option key={comuna} value={comuna}>{comuna}</option>
                    ))}
                  </select>
                  {errors.comuna && <small>{errors.comuna}</small>}
                </label>
              </>
            )}
          </section>
          <section className="form-section payment-section">
            <div className="form-section-title"><span>02</span><h2>Pago</h2></div>
            <div className="payment-note">
              <Check size={17} />
              <span>Pago procesado mediante pasarela externa Webpay Plus (Transbank). Cestino Masa Madre no captura ni almacena datos de tarjetas bancarias (Cumplimiento PCI-DSS Delegado).</span>
            </div>
          </section>
          <label className="privacy-consent">
            <input
              type="checkbox"
              name="privacyConsent"
              required
              checked={privacyConsent}
              aria-invalid={Boolean(errors.privacyConsent)}
              aria-describedby={errors.privacyConsent ? "privacy-consent-error" : undefined}
              onChange={(event) => {
                setPrivacyConsent(event.target.checked);
                setErrors({ ...errors, privacyConsent: "" });
              }}
            />
            <span>Autorizo el tratamiento de mis datos personales (nombre, teléfono y dirección) exclusivamente para la gestión y despacho de este pedido, conforme a la Ley N° 19.628 sobre Protección de la Vida Privada.</span>
          </label>
          {errors.privacyConsent && (
            <small className="privacy-consent-error" id="privacy-consent-error" role="alert">
              {errors.privacyConsent}
            </small>
          )}
          {pendingOrderId ? (
            <div className="pending-payment-actions">
              <p>Pedido #{pendingOrderId} pendiente de pago.</p>
              <button type="button" className="primary-button full-button" onClick={onResumePayment}>
                Reanudar simulación de pago <ArrowRight size={17} />
              </button>
            </div>
          ) : (
            <button type="submit" className="primary-button full-button" disabled={paying}>
              {paying ? "Creando pedido..." : "Continuar"}
              {!paying && <ArrowRight size={17} />}
            </button>
          )}
          <p className="secure-caption">No se realizará ningún cobro real.</p>
        </form>
        <aside className="order-summary">
          <span className="eyebrow">Resumen del pedido</span>
          <h2>Tu selección</h2>
          <div className="summary-items">
            {cart.map((item) => (
              <div className="summary-item" key={item.id}>
                <div className="summary-thumb"><img src={item.imagen} alt="" /><span>{item.cantidad}</span></div>
                <span>{item.nombre}</span>
                <strong>{money(item.precio * item.cantidad)}</strong>
              </div>
            ))}
          </div>
          <div className="summary-breakdown">
            <div><span>Subtotal productos</span><strong>{money(subtotal)}</strong></div>
            <div><span>Envío</span><strong>{costoEnvio === 0 ? "Gratis" : money(costoEnvio)}</strong></div>
          </div>
          <div className="summary-total"><span>Total</span><strong>{money(total)}</strong></div>
          <p className="delivery-note">
            <Clock3 size={15} />
            {tipoEntrega === "RETIRO" ? "Retiro en tienda, Ñuñoa" : "Preparado fresco para despacho"}
          </p>
        </aside>
      </div>
    </main>
  );
}

const emptyProduct = {
  nombre: "",
  categoria: "",
  detalle: "",
  precio: "",
  stock: "0",
  imagen: "",
  tag: "",
};
const orderStatusesForDelivery = (tipoEntrega) => [
  "PENDIENTE",
  "EN_PREPARACION",
  tipoEntrega === "RETIRO" ? "LISTO_RETIRO" : "EN_CAMINO",
  "ENTREGADO",
  "CANCELADO",
];
const orderStatusLabels = {
  PENDIENTE: "Pendiente",
  EN_PREPARACION: "En preparación",
  LISTO_RETIRO: "Listo para retiro",
  EN_CAMINO: "En camino",
  ENTREGADO: "Entregado",
  CANCELADO: "Cancelado",
};

function formatOrderDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Fecha no disponible"
    : new Intl.DateTimeFormat("es-CL", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

function Admin({ user, onUserUpdated, onLogout }) {
  const [section, setSection] = useState("Productos");
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [auditEntries, setAuditEntries] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [auditLoading, setAuditLoading] = useState(false);
  const [productsError, setProductsError] = useState("");
  const [ordersError, setOrdersError] = useState("");
  const [auditError, setAuditError] = useState("");
  const [productReload, setProductReload] = useState(0);
  const [orderReload, setOrderReload] = useState(0);
  const [auditReload, setAuditReload] = useState(0);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productFormOpen, setProductFormOpen] = useState(false);
  const [productForm, setProductForm] = useState(emptyProduct);
  const [formError, setFormError] = useState("");
  const [savingProduct, setSavingProduct] = useState(false);
  const [togglingProducts, setTogglingProducts] = useState({});
  const [updatingOrders, setUpdatingOrders] = useState({});
  const [deletingOrders, setDeletingOrders] = useState({});
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [accountDialog, setAccountDialog] = useState(null);
  const accountMenuRef = useRef(null);

  useEffect(() => {
    if (!accountMenuOpen) return undefined;

    const closeOnOutsideClick = (event) => {
      if (!accountMenuRef.current?.contains(event.target)) {
        setAccountMenuOpen(false);
      }
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setAccountMenuOpen(false);
    };

    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [accountMenuOpen]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const loadProducts = async () => {
      setProductsLoading(true);
      setProductsError("");
      try {
        const response = await api.get("/api/products", { signal: controller.signal });
        if (active) setProducts(response.data);
      } catch (error) {
        if (active) {
          setProductsError(
            error.response?.data?.message || "No se pudieron cargar los productos.",
          );
        }
      } finally {
        if (active) setProductsLoading(false);
      }
    };

    loadProducts();
    return () => {
      active = false;
      controller.abort();
    };
  }, [productReload]);

  useEffect(() => {
    if (section !== "Pedidos") return undefined;

    const controller = new AbortController();
    let active = true;
    const loadOrders = async () => {
      setOrdersLoading(true);
      setOrdersError("");
      try {
        const response = await api.get("/api/pedidos/admin", { signal: controller.signal });
        if (active) setOrders(response.data);
      } catch (error) {
        if (active) {
          setOrdersError(error.response?.data?.message || "No se pudieron cargar los pedidos.");
        }
      } finally {
        if (active) setOrdersLoading(false);
      }
    };

    loadOrders();
    return () => {
      active = false;
      controller.abort();
    };
  }, [section, orderReload]);

  useEffect(() => {
    if (section !== "Auditoría") return undefined;

    const controller = new AbortController();
    let active = true;
    const loadAudit = async () => {
      setAuditLoading(true);
      setAuditError("");
      try {
        const response = await api.get("/api/audit", { signal: controller.signal });
        if (active) setAuditEntries(response.data);
      } catch (error) {
        if (active) {
          setAuditError(error.response?.data?.message || "No se pudo cargar la auditoría.");
        }
      } finally {
        if (active) setAuditLoading(false);
      }
    };

    loadAudit();
    return () => {
      active = false;
      controller.abort();
    };
  }, [section, auditReload]);

  const openNewProductForm = () => {
    setEditingProduct(null);
    setProductForm(emptyProduct);
    setFormError("");
    setProductFormOpen(true);
  };

  const openEditProductForm = (product) => {
    setEditingProduct(product);
    setProductFormOpen(true);
    setProductForm({
      nombre: product.nombre ?? "",
      categoria: product.categoria ?? "",
      detalle: product.detalle ?? "",
      precio: String(product.precio),
      stock: String(product.stock),
      imagen: product.imagen ?? "",
      tag: product.tag ?? "",
    });
    setFormError("");
  };

  const saveProduct = async (event) => {
    event.preventDefault();
    const precio = Number(productForm.precio);
    const stock = Number(productForm.stock);
    if (
      !Number.isSafeInteger(precio) ||
      precio < 0 ||
      precio > 2147483647 ||
      !Number.isSafeInteger(stock) ||
      stock < 0 ||
      stock > 2147483647
    ) {
      setFormError("Precio y stock deben ser enteros entre 0 y 2.147.483.647.");
      return;
    }

    if (!productForm.nombre.trim()) {
      setFormError("El nombre del producto es obligatorio.");
      return;
    }

    const payload = {
      nombre: productForm.nombre.trim(),
      categoria: productForm.categoria.trim() || null,
      detalle: productForm.detalle.trim() || null,
      precio,
      stock,
      imagen: productForm.imagen.trim() || null,
      tag: productForm.tag.trim() || null,
    };

    setSavingProduct(true);
    setFormError("");
    try {
      if (editingProduct) {
        const response = await api.put(`/api/products/${editingProduct.id}`, payload);
        setProducts((current) =>
          current.map((product) =>
            product.id === editingProduct.id ? response.data : product,
          ),
        );
      } else {
        const response = await api.post("/api/products", payload);
        setProducts((current) => [response.data, ...current]);
      }
      setEditingProduct(null);
      setProductFormOpen(false);
    } catch (error) {
      setFormError(
        error.response?.data?.message || "No se pudo guardar el producto.",
      );
    } finally {
      setSavingProduct(false);
    }
  };

  const toggleProduct = async (product) => {
    const activo = !product.activo;
    if (
      !activo &&
      !window.confirm(`¿Descontinuar "${product.nombre}"? Se conservará en pedidos anteriores.`)
    ) return;

    setProductsError("");
    setTogglingProducts((current) => ({ ...current, [product.id]: true }));
    setProducts((current) =>
      current.map((item) => item.id === product.id ? { ...item, activo } : item),
    );
    try {
      const { data } = await api.patch(`/api/products/${product.id}/toggle`);
      setProducts((current) =>
        current.map((item) => item.id === product.id ? { ...item, activo: data.activo } : item),
      );
    } catch (error) {
      setProducts((current) =>
        current.map((item) => item.id === product.id ? { ...item, activo: product.activo } : item),
      );
      setProductsError(
        error.response?.data?.message || "No se pudo cambiar el estado del producto.",
      );
    } finally {
      setTogglingProducts((current) => ({ ...current, [product.id]: false }));
    }
  };

  const updateOrderStatus = async (order, estado) => {
    const previousStatus = order.estado;
    if (
      estado === "CANCELADO" &&
      previousStatus !== "CANCELADO" &&
      !window.confirm(
        "¿Cancelar este pedido? Las cantidades reservadas se reintegrarán automáticamente al stock de Producto.",
      )
    ) {
      return;
    }

    setOrdersError("");
    setUpdatingOrders((current) => ({ ...current, [order.id_pedido]: true }));
    setOrders((current) =>
      current.map((item) =>
        item.id_pedido === order.id_pedido ? { ...item, estado } : item,
      ),
    );
    try {
      await api.patch(`/api/orders/${order.id_pedido}/status`, { estado });
      if (estado === "CANCELADO") {
        setProductReload((current) => current + 1);
      }
    } catch (error) {
      setOrders((current) =>
        current.map((item) =>
          item.id_pedido === order.id_pedido
            ? { ...item, estado: previousStatus }
            : item,
        ),
      );
      setOrdersError(
        error.response?.data?.message || "No se pudo actualizar el estado del pedido.",
      );
    } finally {
      setUpdatingOrders((current) => ({ ...current, [order.id_pedido]: false }));
    }
  };

  const deleteOrder = async (order) => {
    if (!window.confirm("¿Estás seguro de eliminar permanentemente este pedido?")) return;

    setOrdersError("");
    setDeletingOrders((current) => ({ ...current, [order.id_pedido]: true }));
    try {
      await api.delete(`/api/pedidos/${order.id_pedido}`);
      setOrderReload((current) => current + 1);
    } catch (error) {
      setOrdersError(
        error.response?.data?.message || "No se pudo eliminar el pedido.",
      );
    } finally {
      setDeletingOrders((current) => ({ ...current, [order.id_pedido]: false }));
    }
  };

  const openReceipt = (order) => {
    setSelectedReceipt({
      id_pedido: order.id_pedido,
      numero_boleta: order.numero_boleta,
      fecha: order.fecha,
      tipo_entrega: order.tipo_entrega,
      costo_envio: order.costo_envio,
      total: order.total,
      cliente: {
        nombre: order.nombre_cliente,
        email: order.email,
        telefono: order.telefono,
        calle: order.calle,
        numero: order.numero,
        comuna: order.comuna,
      },
      productos: order.productos,
    });
  };

  return (
    <>
    <main className={selectedReceipt ? "admin-page receipt-modal-open" : "admin-page"}>
      <div className="admin-heading">
        <div>
          <span className="eyebrow">Espacio de gestión</span>
          <h1>Panel de administración</h1>
          <p>Gestiona productos y pedidos de Cestino.</p>
        </div>
        <div className="admin-actions">
          <div className="admin-account-wrap" ref={accountMenuRef}>
            <button
              className="admin-user"
              type="button"
              aria-haspopup="menu"
              aria-expanded={accountMenuOpen}
              onClick={() => setAccountMenuOpen((open) => !open)}
            >
              <CircleUserRound size={18} />
              <span>{user.nombre}</span>
              <ChevronDown size={14} />
            </button>
            {accountMenuOpen && (
              <div className="admin-account-menu" role="menu">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setAccountMenuOpen(false);
                    setAccountDialog("profile");
                  }}
                >
                  Modificar perfil
                </button>
                {user.rol === "ADMIN" && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      setAccountDialog("users");
                    }}
                  >
                    Administrar usuarios
                  </button>
                )}
              </div>
            )}
          </div>
          <button className="outline-button small-outline" onClick={onLogout}><LogOut size={14} /> Cerrar sesión</button>
        </div>
      </div>
      <div className="admin-tabs" role="tablist" aria-label="Secciones de administración">
        {["Productos", "Pedidos", "Auditoría"].map((item) => (
          <button
            key={item}
            id={`admin-tab-${item === "Auditoría" ? "auditoria" : item.toLowerCase()}`}
            className={section === item ? "admin-tab active" : "admin-tab"}
            role="tab"
            aria-selected={section === item}
            aria-controls={`admin-panel-${item === "Auditoría" ? "auditoria" : item.toLowerCase()}`}
            onClick={() => setSection(item)}
          >
            {item}
            <span>
              {item === "Productos"
                ? products.length
                : item === "Pedidos"
                  ? orders.length
                  : auditEntries.length}
            </span>
          </button>
        ))}
      </div>
      {section === "Productos" ? (
        <section
          className="admin-panel"
          id="admin-panel-productos"
          role="tabpanel"
          aria-labelledby="admin-tab-productos"
        >
          <div className="panel-heading">
            <div><h2>Productos</h2><p>Administra precios, inventario y catálogo.</p></div>
            <div className="admin-panel-actions">
              <button className="outline-button small-outline" onClick={() => setProductReload((current) => current + 1)}>
                Actualizar
              </button>
              <button className="primary-button admin-new-button" onClick={openNewProductForm}>
                <Plus size={15} /> Nuevo Producto
              </button>
            </div>
          </div>
          {productsError && <p className="admin-error" role="alert">{productsError}</p>}
          {productsLoading ? (
            <p className="admin-empty" role="status">Cargando productos...</p>
          ) : products.length === 0 && !productsError ? (
            <p className="admin-empty">Aún no hay productos. Crea el primero.</p>
          ) : (
            <div className="table-scroll">
              <table>
                <thead><tr><th>Producto</th><th>Categoría</th><th>Precio</th><th>Stock</th><th>Estado</th><th>Acciones</th></tr></thead>
                <tbody>
                  {products.map((product) => (
                    <tr key={product.id}>
                      <td><div className="table-product"><img src={product.imagen || "/images/sourdough.svg"} alt="" /><strong>{product.nombre}</strong></div></td>
                      <td>{product.categoria || "—"}</td>
                      <td>{money(product.precio)}</td>
                      <td>
                        <span className={product.stock <= 3 ? "stock-critical" : ""}>
                          {product.stock}
                          {product.stock <= 3 && <small>Stock crítico</small>}
                        </span>
                      </td>
                      <td>
                        <span className={product.activo ? "product-state active" : "product-state inactive"}>
                          {product.activo ? "Activo" : "Descontinuado"}
                        </span>
                      </td>
                      <td>
                        <div className="product-actions">
                          <button className="save-button" onClick={() => openEditProductForm(product)}>Editar</button>
                          <button
                            className={product.activo ? "delete-button" : "save-button"}
                            disabled={Boolean(togglingProducts[product.id])}
                            onClick={() => toggleProduct(product)}
                          >
                            {togglingProducts[product.id]
                              ? "Actualizando..."
                              : product.activo
                                ? "Desactivar"
                                : "Activar"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : section === "Pedidos" ? (
        <section
          className="admin-panel"
          id="admin-panel-pedidos"
          role="tabpanel"
          aria-labelledby="admin-tab-pedidos"
        >
          <div className="panel-heading">
            <div><h2>Pedidos</h2><p>Consulta ventas y actualiza su estado.</p></div>
            <button className="outline-button small-outline" onClick={() => setOrderReload((current) => current + 1)}>
              Actualizar
            </button>
          </div>
          {ordersError && <p className="admin-error" role="alert">{ordersError}</p>}
          {ordersLoading ? (
            <p className="admin-empty" role="status">Cargando pedidos...</p>
          ) : orders.length === 0 && !ordersError ? (
            <p className="admin-empty">No hay pedidos registrados.</p>
          ) : (
            <div className="table-scroll">
              <table>
                <thead><tr><th>Pedido</th><th>Nombre</th><th>Email</th><th>Despacho</th><th>Teléfono</th><th>Fecha</th><th>Total</th><th>Estado</th><th>Acciones</th></tr></thead>
                <tbody>
                  {orders.map((order) => {
                    const statuses = orderStatusesForDelivery(order.tipo_entrega);
                    return (
                      <tr key={order.id_pedido}>
                        <td><strong>#{order.id_pedido}</strong></td>
                        <td>{order.nombre_cliente}</td>
                        <td>{order.email}</td>
                        <td>
                          <span className="order-delivery-type">
                            {order.tipo_entrega === "RETIRO" ? "Retiro" : "Despacho"}
                          </span>
                          {order.tipo_entrega === "DESPACHO" && (
                            <span className="order-delivery-address">
                              {`${order.calle} ${order.numero}, ${order.comuna}`}
                            </span>
                          )}
                        </td>
                        <td>{order.telefono}</td>
                        <td>{formatOrderDate(order.fecha)}</td>
                        <td>{money(order.total)}</td>
                        <td>
                          <select
                            className="status-select"
                            data-status={order.estado}
                            aria-label={`Estado del pedido ${order.id_pedido}`}
                            value={order.estado}
                            disabled={Boolean(
                              updatingOrders[order.id_pedido] ||
                              deletingOrders[order.id_pedido] ||
                              order.estado === "CANCELADO"
                            )}
                            onChange={(event) => updateOrderStatus(order, event.target.value)}
                          >
                            {statuses.map((status) => (
                              <option key={status} value={status}>
                                {orderStatusLabels[status] || status}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="acciones">
                          <button
                            className="save-button order-receipt-button"
                            type="button"
                            disabled={!order.numero_boleta}
                            title={!order.numero_boleta ? "Boleta disponible al confirmar el pago." : undefined}
                            onClick={() => openReceipt(order)}
                          >
                            Ver Boleta
                          </button>
                          <button
                            className="delete-button order-delete-button"
                            disabled={Boolean(deletingOrders[order.id_pedido] || updatingOrders[order.id_pedido])}
                            onClick={() => deleteOrder(order)}
                          >
                            {deletingOrders[order.id_pedido] ? "Eliminando..." : "Eliminar"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        <section
          className="admin-panel"
          id="admin-panel-auditoria"
          role="tabpanel"
          aria-labelledby="admin-tab-auditoria"
        >
          <div className="panel-heading">
            <div><h2>Auditoría</h2><p>Registro cronológico de cambios en el sistema.</p></div>
            <button className="outline-button small-outline" onClick={() => setAuditReload((current) => current + 1)}>
              Actualizar
            </button>
          </div>
          {auditError && <p className="admin-error" role="alert">{auditError}</p>}
          {auditLoading ? (
            <p className="admin-empty" role="status">Cargando auditoría...</p>
          ) : auditEntries.length === 0 && !auditError ? (
            <p className="admin-empty">Aún no hay movimientos registrados.</p>
          ) : (
            <div className="table-scroll">
              <table className="audit-table">
                <thead>
                  <tr><th>Fecha</th><th>Usuario</th><th>Acción</th><th>Detalle</th></tr>
                </thead>
                <tbody>
                  {auditEntries.map((entry) => (
                    <tr key={entry.id_auditoria}>
                      <td>{formatOrderDate(entry.fecha)}</td>
                      <td>{entry.usuario || entry.email || "Usuario no disponible"}</td>
                      <td><span className="audit-action">{entry.accion}</span></td>
                      <td>{entry.detalle || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
      <div className="admin-footnote"><span>Sesión protegida</span><span>Administración</span></div>
      {productFormOpen && (
        <div className="admin-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !savingProduct) setProductFormOpen(false);
        }}>
          <section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="product-form-title">
            <div className="admin-modal-heading">
              <div>
                <span className="eyebrow">{editingProduct ? "Editar catálogo" : "Nuevo registro"}</span>
                <h2 id="product-form-title">{editingProduct ? "Editar producto" : "Nuevo producto"}</h2>
              </div>
              <button className="icon-button" aria-label="Cerrar formulario" disabled={savingProduct} onClick={() => setProductFormOpen(false)}>
                <X size={17} />
              </button>
            </div>
            <form className="product-form" onSubmit={saveProduct}>
              <label className="field"><span>Nombre</span><input required maxLength={100} value={productForm.nombre} onChange={(event) => setProductForm({ ...productForm, nombre: event.target.value })} /></label>
              <div className="product-form-row">
                <label className="field"><span>Categoría</span><input maxLength={50} value={productForm.categoria} onChange={(event) => setProductForm({ ...productForm, categoria: event.target.value })} /></label>
                <label className="field"><span>Precio (CLP)</span><input type="number" min="0" max="2147483647" step="1" required value={productForm.precio} onChange={(event) => setProductForm({ ...productForm, precio: event.target.value })} /></label>
              </div>
              <div className="product-form-row">
                <label className="field"><span>Stock</span><input type="number" min="0" max="2147483647" step="1" required value={productForm.stock} onChange={(event) => setProductForm({ ...productForm, stock: event.target.value })} /></label>
                <label className="field"><span>Etiqueta</span><input maxLength={50} value={productForm.tag} onChange={(event) => setProductForm({ ...productForm, tag: event.target.value })} /></label>
              </div>
              <label className="field"><span>Descripción</span><textarea rows="3" value={productForm.detalle} onChange={(event) => setProductForm({ ...productForm, detalle: event.target.value })} /></label>
              <label className="field"><span>Ruta de imagen</span><input maxLength={255} value={productForm.imagen} onChange={(event) => setProductForm({ ...productForm, imagen: event.target.value })} placeholder="/images/producto.svg" /></label>
              {formError && <p className="admin-error" role="alert">{formError}</p>}
              <div className="product-form-actions">
                <button type="button" className="outline-button" disabled={savingProduct} onClick={() => setProductFormOpen(false)}>Cancelar</button>
                <button type="submit" className="primary-button" disabled={savingProduct}>
                  {savingProduct ? "Guardando..." : editingProduct ? "Guardar cambios" : "Crear producto"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
    {selectedReceipt && (
      <div
        className="receipt-modal-backdrop"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSelectedReceipt(null);
        }}
      >
        <section
          className="receipt-modal"
          role="dialog"
          aria-modal="true"
          aria-label={`Boleta ${selectedReceipt.numero_boleta}`}
        >
          <ElectronicReceipt
            receipt={selectedReceipt}
            onHome={() => setSelectedReceipt(null)}
            closeLabel="Cerrar"
            modal
          />
        </section>
      </div>
    )}
    {accountDialog === "profile" && (
      <ProfileDialog
        user={user}
        onClose={() => setAccountDialog(null)}
        onUserUpdated={onUserUpdated}
      />
    )}
    {accountDialog === "users" && user.rol === "ADMIN" && (
      <UsersDialog currentUser={user} onClose={() => setAccountDialog(null)} />
    )}
    </>
  );
}

function PaymentSimulationModal({
  orderId,
  total,
  confirming,
  error,
  onConfirm,
  onClose,
}) {
  return (
    <div
      className="payment-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !confirming) onClose();
      }}
    >
      <section
        className="payment-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-simulation-title"
        aria-describedby="payment-simulation-description"
      >
        <button
          className="icon-button payment-close"
          type="button"
          aria-label="Cerrar simulación de pago"
          disabled={confirming}
          onClick={onClose}
        >
          <X size={17} />
        </button>
        <span className="eyebrow">Cestino · Masa madre</span>
        <h2 id="payment-simulation-title">Simulación de Pago</h2>
        <p id="payment-simulation-description">
          Pedido #{orderId} · Total {money(total)}. Confirma para completar el pedido.
        </p>
        {error && <p className="payment-error" role="alert">{error}</p>}
        <div className="payment-modal-actions">
          <button
            className="outline-button"
            type="button"
            disabled={confirming}
            onClick={onClose}
          >
            Cerrar
          </button>
          <button
            className="primary-button"
            type="button"
            disabled={confirming}
            onClick={onConfirm}
          >
            {confirming ? "Confirmando..." : "Confirmar Pago"}
          </button>
        </div>
      </section>
    </div>
  );
}

function ElectronicReceipt({
  receipt,
  onHome,
  closeLabel = "Volver al Inicio",
  modal = false,
}) {
  const { cliente, productos } = receipt;
  const subtotalProductos = productos.reduce(
    (sum, producto) => sum + producto.subtotal,
    0,
  );

  return (
    <main className={modal ? "receipt-page receipt-page-modal" : "receipt-page"}>
      <article className="receipt-card">
        <header className="receipt-header">
          <span className="receipt-brand-mark">c.</span>
          <span className="eyebrow">Cestino Masa Madre</span>
          <h1>Boleta Electrónica</h1>
          <p>Gracias por tu compra</p>
          <div className="receipt-number">
            <span>{receipt.numero_boleta ? "Número de boleta" : "Número de pedido"}</span>
            <strong>{receipt.numero_boleta || `#${receipt.id_pedido}`}</strong>
          </div>
          <span className="receipt-date">{formatOrderDate(receipt.fecha)}</span>
          {receipt.tipo_entrega && (
            <span className="receipt-delivery-type">
              {receipt.tipo_entrega === "RETIRO" ? "Retiro en tienda" : "Despacho"}
            </span>
          )}
        </header>

        <section className="receipt-customer" aria-labelledby="receipt-customer-heading">
          <h2 id="receipt-customer-heading">Datos del cliente</h2>
          <strong>{cliente.nombre}</strong>
          <span>{cliente.email}</span>
          <span>{cliente.telefono}</span>
          {receipt.tipo_entrega === "RETIRO" ? (
            <span>Retiro en tienda, Ñuñoa</span>
          ) : (
            <span>{cliente.calle} {cliente.numero}, {cliente.comuna}</span>
          )}
        </section>

        <section className="receipt-details" aria-labelledby="receipt-details-heading">
          <h2 id="receipt-details-heading">Detalle de compra</h2>
          <div className="receipt-table-wrap">
            <table className="receipt-table">
              <thead>
                <tr>
                  <th scope="col">Producto</th>
                  <th scope="col">Cant.</th>
                  <th scope="col">Precio</th>
                  <th scope="col">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {productos.map((producto, index) => (
                  <tr key={`${producto.nombre}-${index}`}>
                    <td>{producto.nombre}</td>
                    <td>{producto.cantidad}</td>
                    <td>{money(producto.precio_unitario)}</td>
                    <td>{money(producto.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th colSpan="3" scope="row">Subtotal productos</th>
                  <td>{money(subtotalProductos)}</td>
                </tr>
                {receipt.costo_envio !== undefined && (
                  <tr>
                    <th colSpan="3" scope="row">Envío</th>
                    <td>{Number(receipt.costo_envio) === 0 ? "Gratis" : money(receipt.costo_envio)}</td>
                  </tr>
                )}
                <tr>
                  <th colSpan="3" scope="row">Total pagado</th>
                  <td>{money(receipt.total)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        <div className="receipt-actions">
          <button className="outline-button" type="button" onClick={() => window.print()}>
            Descargar Boleta (PDF)
          </button>
          <button className="primary-button" type="button" onClick={onHome}>
            {closeLabel}
          </button>
        </div>
      </article>
    </main>
  );
}

function OrderTrackingDialog({ onClose }) {
  const [numeroPedido, setNumeroPedido] = useState("");
  const [email, setEmail] = useState("");
  const [query, setQuery] = useState(null);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState(null);
  const [showReceipt, setShowReceipt] = useState(false);

  const refreshOrder = async (orderQuery, silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const { data } = await api.post("/api/orders/track", orderQuery, { skipAuth: true });
      setOrder(data);
      setUpdatedAt(new Date());
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || "No se pudo consultar el pedido.",
      );
    } finally {
      if (silent) setRefreshing(false);
      else setLoading(false);
    }
  };

  useEffect(() => {
    if (!query) return undefined;
    let active = true;
    const timer = window.setInterval(async () => {
      try {
        const { data } = await api.post("/api/orders/track", query, { skipAuth: true });
        if (active) {
          setOrder(data);
          setUpdatedAt(new Date());
          setError("");
        }
      } catch (requestError) {
        if (active) {
          setError(
            requestError.response?.data?.message || "No se pudo actualizar el seguimiento.",
          );
        }
      }
    }, 30000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [query]);

  const submit = async (event) => {
    event.preventDefault();
    const nextQuery = {
      numeroPedido: numeroPedido.trim(),
      email: email.trim(),
    };
    setQuery(nextQuery);
    setOrder(null);
    setShowReceipt(false);
    await refreshOrder(nextQuery);
  };

  const trackingStages = order
    ? orderStatusesForDelivery(order.tipo_entrega).slice(0, 4)
    : [];
  const activeStage = order ? trackingStages.indexOf(order.estado) : -1;

  return (
    <div
      className={`order-tracking-backdrop${showReceipt ? " order-tracking-receipt-view" : ""}`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className={`order-tracking-dialog${showReceipt ? " order-tracking-dialog-receipt" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-tracking-title"
      >
        {showReceipt && order ? (
          <ElectronicReceipt
            receipt={order}
            onHome={() => setShowReceipt(false)}
            closeLabel="Volver al seguimiento"
            modal
          />
        ) : (
          <>
            <header className="order-tracking-heading">
              <div>
                <span className="eyebrow">Cestino Masa Madre</span>
                <h2 id="order-tracking-title">Seguimiento de pedido</h2>
                <p>Consulta el estado con el número de pedido y el correo usado en la compra.</p>
              </div>
              <button className="icon-button" type="button" aria-label="Cerrar seguimiento" onClick={onClose}>
                <X size={18} />
              </button>
            </header>

            <form className="order-tracking-form" onSubmit={submit}>
              <label className="field">
                <span>N° de pedido o boleta</span>
                <input
                  type="text"
                  required
                  maxLength={100}
                  autoComplete="off"
                  value={numeroPedido}
                  onChange={(event) => {
                    setNumeroPedido(event.target.value);
                    setQuery(null);
                    setOrder(null);
                    setError("");
                  }}
                />
              </label>
              <label className="field">
                <span>Correo electrónico de compra</span>
                <input
                  type="email"
                  required
                  maxLength={100}
                  autoComplete="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setQuery(null);
                    setOrder(null);
                    setError("");
                  }}
                />
              </label>
              {error && <p className="admin-error" role="alert">{error}</p>}
              <button className="primary-button full-button" type="submit" disabled={loading}>
                {loading ? "Consultando..." : "Consultar pedido"}
              </button>
            </form>

            {order && (
              <section className="order-tracking-result" aria-live="polite">
                <div className="tracking-result-heading">
                  <div>
                    <span className="eyebrow">Pedido #{order.id_pedido}</span>
                    <h3>{orderStatusLabels[order.estado] || order.estado}</h3>
                  </div>
                  <button
                    className="outline-button tracking-refresh-button"
                    type="button"
                    disabled={refreshing}
                    onClick={() => refreshOrder(query, true)}
                  >
                    {refreshing ? "Actualizando..." : "Actualizar estado"}
                  </button>
                </div>
                {order.estado === "CANCELADO" ? (
                  <p className="tracking-cancelled">Este pedido fue cancelado.</p>
                ) : (
                  <ol className="tracking-progress" aria-label="Etapas del pedido">
                    {trackingStages.map((stage, index) => (
                      <li
                        key={stage}
                        className={index <= activeStage ? "tracking-stage completed" : "tracking-stage"}
                      >
                        <span className="tracking-stage-marker">{String(index + 1).padStart(2, "0")}</span>
                        <span>{orderStatusLabels[stage]}</span>
                      </li>
                    ))}
                  </ol>
                )}
                <dl className="tracking-order-meta">
                  <div><dt>Entrega</dt><dd>{order.tipo_entrega === "RETIRO" ? "Retiro en tienda" : "Despacho"}</dd></div>
                  <div><dt>Total</dt><dd>{money(order.total)}</dd></div>
                  <div><dt>Productos</dt><dd>{order.productos.length}</dd></div>
                  {updatedAt && <div><dt>Actualizado</dt><dd>{updatedAt.toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" })}</dd></div>}
                </dl>
                <ul className="tracking-products">
                  {order.productos.map((product) => (
                    <li key={product.id_producto}>
                      <span>{product.cantidad} × {product.nombre}</span>
                      <strong>{money(product.subtotal)}</strong>
                    </li>
                  ))}
                </ul>
                <button
                  className="outline-button full-button"
                  type="button"
                  onClick={() => setShowReceipt(true)}
                >
                  Ver / imprimir comprobante
                </button>
                <p className="tracking-poll-note">El estado se actualiza automáticamente cada 30 segundos.</p>
              </section>
            )}
          </>
        )}
      </section>
    </div>
  );
}

function Storefront() {
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState("");
  const [catalogReload, setCatalogReload] = useState(0);
  const [cart, setCart] = useState([]);
  const [view, setView] = useState("catalog");
  const [cartOpen, setCartOpen] = useState(false);
  const [paying, setPaying] = useState(false);
  const [confirmingPayment, setConfirmingPayment] = useState(false);
  const [pendingOrder, setPendingOrder] = useState(null);
  const [boletaData, setBoletaData] = useState(null);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const [trackingOpen, setTrackingOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeIsError, setNoticeIsError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const loadProducts = async () => {
      setProductsLoading(true);
      setProductsError("");
      try {
        const response = await api.get("/api/productos", { signal: controller.signal });
        if (active) setProducts(response.data);
      } catch (error) {
        if (active) {
          setProductsError(
            error.response?.data?.message || "No se pudo cargar el catálogo. Inténtalo nuevamente.",
          );
        }
      } finally {
        if (active) setProductsLoading(false);
      }
    };

    loadProducts();
    return () => {
      active = false;
      controller.abort();
    };
  }, [catalogReload]);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.cantidad, 0),
    [cart],
  );

  const addToCart = (product) => {
    if (product.stock < 1) return;
    setCart((current) => {
      const existing = current.find((item) => item.id === product.id);
      if (existing) {
        if (existing.cantidad >= product.stock) return current;
        return current.map((item) =>
          item.id === product.id ? { ...item, cantidad: item.cantidad + 1 } : item,
        );
      }
      return [...current, { ...product, cantidad: 1 }];
    });
    setNotice(`${product.nombre} añadido al carrito`);
    setNoticeIsError(false);
    window.setTimeout(() => setNotice(""), 2300);
  };

  const changeQuantity = (id, amount) => {
    const product = products.find((item) => item.id === id);
    setCart((current) =>
      current
        .map((item) => {
          if (item.id !== id) return item;
          const cantidad = Math.min(product?.stock ?? 0, item.cantidad + amount);
          return { ...item, cantidad };
        })
        .filter((item) => item.cantidad > 0),
    );
  };

  const startPayment = async (customerDetails, tipoEntrega) => {
    const cliente = {
      nombre: customerDetails.nombre.trim(),
      email: customerDetails.email.trim(),
      telefono: customerDetails.telefono.trim(),
      calle: customerDetails.calle.trim(),
      numero: customerDetails.numero.trim(),
      comuna: customerDetails.comuna.trim(),
    };
    if (
      !cliente.nombre ||
      !cliente.email ||
      !cliente.telefono ||
      (tipoEntrega === "DESPACHO" &&
        (!cliente.calle ||
          !cliente.numero ||
          !metropolitanCommunes.includes(cliente.comuna))) ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cliente.email)
    ) {
      setNotice(
        tipoEntrega === "DESPACHO"
          ? "Completa tus datos y la dirección de despacho."
          : "Completa tus datos de contacto.",
      );
      setNoticeIsError(true);
      return;
    }

    const payload = {
      cliente,
      tipo_entrega: tipoEntrega,
      carrito: cart.map((item) => ({
        id_producto: item.id,
        cantidad: item.cantidad,
      })),
    };

    setPaying(true);
    setNotice("");
    setNoticeIsError(false);

    try {
      const response = await api.post("/api/orders", payload);
      if (response.status !== 200 && response.status !== 201) {
        throw new Error("El servidor no pudo crear el pedido.");
      }
      if (!Number.isSafeInteger(response.data.id_pedido) || response.data.id_pedido < 1) {
        throw new Error("El servidor no devolvió un identificador de pedido válido.");
      }

      if (!Number.isSafeInteger(response.data.total) || response.data.total < 0) {
        throw new Error("El servidor no devolvió un total válido para el pedido.");
      }
      const total = response.data.total;
      setPendingOrder({ id: response.data.id_pedido, total });
      setPaymentError("");
      setPaymentModalOpen(true);
    } catch (error) {
      setNotice(
        error.response?.data?.message ||
          error.message ||
          "No se pudo procesar el pedido. Inténtalo nuevamente.",
      );
      setNoticeIsError(true);
    } finally {
      setPaying(false);
    }
  };

  const confirmPayment = async () => {
    if (!pendingOrder) return;

    setConfirmingPayment(true);
    setPaymentError("");
    try {
      const response = await api.put(
        `/api/pedidos/${pendingOrder.id}/confirmar-pago`,
        {},
        { skipAuth: true },
      );
      if (response.status !== 200) {
        throw new Error("El servidor no pudo confirmar el pago.");
      }

      setBoletaData(response.data);
      setPendingOrder(null);
      setPaymentModalOpen(false);
      setPaymentError("");
      setCatalogReload((current) => current + 1);
    } catch (error) {
      setPaymentError(
        error.response?.data?.message ||
          error.message ||
          "No se pudo confirmar el pago. Inténtalo nuevamente.",
      );
    } finally {
      setConfirmingPayment(false);
    }
  };

  const closePaymentModal = () => {
    if (confirmingPayment) return;
    setPaymentModalOpen(false);
    setPaymentError("");
  };

  const resumePayment = () => {
    setPaymentError("");
    setPaymentModalOpen(true);
  };

  const navigate = () => {
    setView("catalog");
    setNotice("");
    setNoticeIsError(false);
  };

  const returnToCatalog = () => {
    setBoletaData(null);
    setCart([]);
    setPendingOrder(null);
    setPaymentModalOpen(false);
    setCartOpen(false);
    setView("catalog");
    setNotice("");
    setNoticeIsError(false);
  };

  return (
    <div className="app">
      {boletaData ? (
        <ElectronicReceipt receipt={boletaData} onHome={returnToCatalog} />
      ) : (
        <>
          <div className="announcement"><span>Horneamos cada mañana en Santiago</span><span>Pedidos hasta las 18:00 <ArrowRight size={13} /></span></div>
          <Header
            view={view}
            cartCount={cartCount}
            onNavigate={navigate}
            onOpenCart={() => setCartOpen(true)}
            onOpenTracking={() => setTrackingOpen(true)}
          />
          {view === "catalog" && (
            <Catalog
              products={products}
              onAdd={addToCart}
              loading={productsLoading}
              error={productsError}
              onRetry={() => setCatalogReload((current) => current + 1)}
            />
          )}
          {view === "checkout" && (
            <Checkout
              cart={cart}
              onBack={() => { setView("catalog"); setCartOpen(true); }}
              onPayment={startPayment}
              paying={paying}
              pendingOrderId={pendingOrder?.id}
              onResumePayment={resumePayment}
            />
          )}
          <footer className="site-footer">
            <Brand onClick={() => navigate("catalog")} />
            <span>Pan hecho con tiempo, desde 2018.</span>
            <span>© Cestino Masa Madre</span>
            <a className="admin-footer-link" href="#/admin">Administración</a>
          </footer>
          <CartDrawer
            open={cartOpen}
            cart={cart}
            products={products}
            onClose={() => setCartOpen(false)}
            onChangeQuantity={changeQuantity}
            onRemove={(id) => setCart((current) => current.filter((item) => item.id !== id))}
            onCheckout={() => { setCartOpen(false); setView("checkout"); }}
          />
          {notice && !paying && (
            <div className={noticeIsError ? "toast toast-error" : "toast"} role={noticeIsError ? "alert" : "status"}>
              {noticeIsError ? <X size={16} /> : <Check size={16} />}
              {notice}
            </div>
          )}
          {paymentModalOpen && pendingOrder && (
            <PaymentSimulationModal
              orderId={pendingOrder.id}
              total={pendingOrder.total}
              confirming={confirmingPayment}
              error={paymentError}
              onConfirm={confirmPayment}
              onClose={closePaymentModal}
            />
          )}
          {trackingOpen && <OrderTrackingDialog onClose={() => setTrackingOpen(false)} />}
        </>
      )}
    </div>
  );
}

const tokenStorageKey = "cestino_admin_token";

function AdminLogin({ onLogin, onExit, error, submitting }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [recoveryStep, setRecoveryStep] = useState(0);
  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [securityQuestion, setSecurityQuestion] = useState("");
  const [securityAnswer, setSecurityAnswer] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [recoveryError, setRecoveryError] = useState("");
  const [recoverySuccess, setRecoverySuccess] = useState("");
  const [recovering, setRecovering] = useState(false);

  const submit = (event) => {
    event.preventDefault();
    onLogin(email, password);
  };

  const openRecovery = (event) => {
    event.preventDefault();
    setRecoveryEmail(email);
    setRecoveryError("");
    setRecoverySuccess("");
    setSecurityQuestion("");
    setSecurityAnswer("");
    setNewPassword("");
    setConfirmPassword("");
    setRecoveryStep(1);
  };

  const submitRecovery = async (event) => {
    event.preventDefault();
    setRecovering(true);
    setRecoveryError("");
    try {
      if (recoveryStep === 1) {
        const { data } = await api.post("/api/auth/recover/question", {
          email: recoveryEmail,
        });
        setSecurityQuestion(data.pregunta_seguridad);
        setRecoveryStep(2);
      } else {
        if (!isValidPassword(newPassword)) {
          setRecoveryError("La nueva contraseña no cumple todos los requisitos.");
          return;
        }
        if (newPassword !== confirmPassword) {
          setRecoveryError("Las contraseñas no coinciden.");
          return;
        }
        await api.post("/api/auth/recover/reset", {
          email: recoveryEmail,
          respuesta_seguridad: securityAnswer,
          newPassword,
          confirmPassword,
        });
        setEmail(recoveryEmail);
        setPassword("");
        setRecoveryStep(0);
        setRecoverySuccess("Contraseña restablecida. Inicia sesión con la nueva contraseña.");
        setSecurityAnswer("");
        setNewPassword("");
        setConfirmPassword("");
      }
    } catch (requestError) {
      setRecoveryError(
        requestError.response?.data?.message || "No se pudo completar la recuperación.",
      );
    } finally {
      setRecovering(false);
    }
  };

  return (
    <main className="admin-login-page">
      <form
        className="admin-login-card"
        onSubmit={recoveryStep === 0 ? submit : submitRecovery}
      >
        <span className="eyebrow">Acceso restringido</span>
        <h1>{recoveryStep === 0 ? "Administración" : "Recuperar acceso"}</h1>
        {recoveryStep === 0 ? (
          <>
            <p>Inicia sesión con las credenciales autorizadas para continuar.</p>
            <label className="field">
              <span>Correo electrónico</span>
              <input
                type="email"
                autoComplete="username"
                required
                maxLength={254}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
            <label className="field">
              <span>Contraseña</span>
              <input
                type="password"
                autoComplete="current-password"
                required
                maxLength={128}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>
            {error && !recoverySuccess && <p className="admin-login-error" role="alert">{error}</p>}
            {recoverySuccess && <p className="form-success" role="status">{recoverySuccess}</p>}
            <button className="primary-button full-button" type="submit" disabled={submitting}>
              {submitting ? "Validando..." : "Iniciar sesión"}
            </button>
            <a className="forgot-password-link" href="#recover" onClick={openRecovery}>
              ¿Olvidaste tu contraseña?
            </a>
          </>
        ) : (
          <>
            <p>
              {recoveryStep === 1
                ? "Ingresa el correo de tu cuenta para cargar su pregunta de seguridad."
                : "Responde la pregunta y define una nueva contraseña."}
            </p>
            {recoveryStep === 1 ? (
              <label className="field">
                <span>Correo electrónico</span>
                <input
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                  value={recoveryEmail}
                  onChange={(event) => setRecoveryEmail(event.target.value)}
                />
              </label>
            ) : (
              <>
                <label className="field">
                  <span>Correo electrónico</span>
                  <input type="email" value={recoveryEmail} readOnly />
                </label>
                <div className="security-question">{securityQuestion}</div>
                <label className="field">
                  <span>Respuesta de seguridad</span>
                  <input
                    type="password"
                    autoComplete="off"
                    required
                    maxLength={72}
                    value={securityAnswer}
                    onChange={(event) => setSecurityAnswer(event.target.value)}
                  />
                </label>
                <label className="field">
                  <span>Nueva contraseña</span>
                  <input
                    type="password"
                    autoComplete="new-password"
                    required
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                  />
                </label>
                <label className="field">
                  <span>Confirmar nueva contraseña</span>
                  <input
                    type="password"
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                  />
                </label>
                <PasswordRequirements password={newPassword} confirmation={confirmPassword} />
              </>
            )}
            {recoveryError && <p className="admin-login-error" role="alert">{recoveryError}</p>}
            <div className="product-form-actions">
              <button
                type="button"
                className="outline-button"
                onClick={() => {
                  setRecoveryError("");
                  if (recoveryStep === 1) {
                    setRecoveryStep(0);
                  } else {
                    setSecurityQuestion("");
                    setSecurityAnswer("");
                    setNewPassword("");
                    setConfirmPassword("");
                    setRecoveryStep(1);
                  }
                }}
              >
                {recoveryStep === 1 ? "Volver al inicio" : "Cambiar correo"}
              </button>
              <button className="primary-button" type="submit" disabled={recovering}>
                {recovering
                  ? "Procesando..."
                  : recoveryStep === 1
                    ? "Cargar pregunta"
                    : "Restablecer contraseña"}
              </button>
            </div>
          </>
        )}
        <a
          className="admin-back-link"
          href="/"
          onClick={(event) => {
            event.preventDefault();
            onExit();
          }}
        >
          Volver a la tienda
        </a>
      </form>
    </main>
  );
}

export function AdminApp({ onExit }) {
  const [token, setToken] = useState(() => localStorage.getItem(tokenStorageKey));
  const [user, setUser] = useState(null);
  const [authenticated, setAuthenticated] = useState(false);
  const [validating, setValidating] = useState(Boolean(token));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) {
      setAuthenticated(false);
      setUser(null);
      setValidating(false);
      return undefined;
    }

    let active = true;
    let expirationTimer;
    setValidating(true);
    api.get("/api/admin/session")
      .then((result) => {
        if (active) {
          const session = parseAuthSession(result.data, token);
          setAuthenticated(true);
          setUser(session.user);
          setError("");
          expirationTimer = window.setTimeout(() => {
            localStorage.removeItem(tokenStorageKey);
            setToken(null);
            setAuthenticated(false);
            setUser(null);
            setError("La sesión expiró. Inicia sesión nuevamente.");
          }, session.user.expiresAt - Date.now());
        }
      })
      .catch((requestError) => {
        if (active) {
          localStorage.removeItem(tokenStorageKey);
          setToken(null);
          setAuthenticated(false);
          setError(
            requestError.response?.data?.message ||
              "No se pudo validar la sesión. Inicia sesión nuevamente.",
          );
        }
      })
      .finally(() => {
        if (active) setValidating(false);
      });

    return () => {
      active = false;
      window.clearTimeout(expirationTimer);
    };
  }, [token]);

  const login = async (email, password) => {
    setSubmitting(true);
    setError("");
    try {
      const response = await api.post("/api/auth/login", { email, password });
      const session = parseAuthSession(response.data);
      localStorage.setItem(tokenStorageKey, session.token);
      setUser(session.user);
      setToken(session.token);
    } catch (requestError) {
      const sessionError = requestError.message ===
        "El servidor devolvió una sesión de usuario no válida."
        ? requestError.message
        : null;
      setError(
        requestError.response?.data?.message ||
          sessionError ||
          "No se pudo conectar con el servidor.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const logout = () => {
    localStorage.removeItem(tokenStorageKey);
    setToken(null);
    setUser(null);
    setAuthenticated(false);
    setError("");
    onExit();
  };

  const updateAccount = (result) => {
    const session = parseAuthSession(result, token);
    localStorage.setItem(tokenStorageKey, session.token);
    setToken(session.token);
    setUser(session.user);
  };

  if (validating) {
    return <main className="admin-login-page" role="status">Validando acceso...</main>;
  }

  if (!authenticated) {
    return <AdminLogin onLogin={login} onExit={onExit} error={error} submitting={submitting} />;
  }

  return <Admin user={user} onUserUpdated={updateAccount} onLogout={logout} />;
}

function isAdminRoute() {
  const { pathname, hash, search } = window.location;
  return (
    pathname.toLowerCase().includes("/admin") ||
    hash.toLowerCase().includes("admin") ||
    search.toLowerCase().includes("admin")
  );
}

function App() {
  const [isAdminView, setIsAdminView] = useState(() => isAdminRoute());

  useEffect(() => {
    const syncRoute = () => setIsAdminView(isAdminRoute());
    window.addEventListener("popstate", syncRoute);
    window.addEventListener("hashchange", syncRoute);
    return () => {
      window.removeEventListener("popstate", syncRoute);
      window.removeEventListener("hashchange", syncRoute);
    };
  }, []);

  const exitAdmin = () => {
    window.history.pushState({}, "", "/");
    setIsAdminView(false);
  };

  return isAdminView
    ? <AdminApp onExit={exitAdmin} />
    : <Storefront />;
}

export default App;
