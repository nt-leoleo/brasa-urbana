import { useEffect, useMemo, useState } from "react";

const navItems = [
  { id: "inicio", label: "Inicio" },
  { id: "menu", label: "Menu" },
  { id: "reserva", label: "Reserva" },
  { id: "ubicacion", label: "Ubicacion" },
];

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";
const AGE_KEY = "brasa-age-confirmed-v1";

const foodCategories = ["todas", "entradas", "principales", "postres"];
const drinkCategories = ["todas", "sin-alcohol", "cocteles", "vinos", "cervezas"];
const alcoholicCategories = ["cocteles", "vinos", "cervezas"];

const labels = {
  todas: "Todas",
  entradas: "Entradas",
  principales: "Principales",
  postres: "Postres",
  "sin-alcohol": "Sin alcohol",
  cocteles: "Cocteles",
  vinos: "Vinos",
  cervezas: "Cervezas",
  comida: "Comida",
  bebida: "Bebida",
};

const fallbackMenu = [
  { id: "1", name: "Tartar de atun", description: "Atun fresco, aguacate y ponzu.", price: "$18", group: "comida", category: "entradas", isAlcoholic: false },
  { id: "2", name: "Burrata asada", description: "Tomate rostizado y pesto.", price: "$16", group: "comida", category: "entradas", isAlcoholic: false },
  { id: "3", name: "Ribeye ahumado", description: "Mantequilla de hierbas y vegetales.", price: "$28", group: "comida", category: "principales", isAlcoholic: false },
  { id: "4", name: "Risotto de hongos", description: "Setas tostadas y parmesano.", price: "$22", group: "comida", category: "principales", isAlcoholic: false },
  { id: "5", name: "Pulpo a la brasa", description: "Pure rustico y aceite de chile.", price: "$26", group: "comida", category: "principales", isAlcoholic: false },
  { id: "6", name: "Flan de vainilla", description: "Caramelo salado y crema.", price: "$9", group: "comida", category: "postres", isAlcoholic: false },
  { id: "7", name: "Mousse de chocolate", description: "Cacao 70% y avellana.", price: "$10", group: "comida", category: "postres", isAlcoholic: false },
  { id: "8", name: "Limonada frutos rojos", description: "Limon y agua mineral.", price: "$6", group: "bebida", category: "sin-alcohol", isAlcoholic: false },
  { id: "9", name: "Cold brew tonica", description: "Cafe de especialidad y tonica.", price: "$7", group: "bebida", category: "sin-alcohol", isAlcoholic: false },
  { id: "10", name: "Negroni de autor", description: "Gin, bitter y vermut.", price: "$12", group: "bebida", category: "cocteles", isAlcoholic: true },
  { id: "11", name: "Spritz tropical", description: "Espumante y maracuya.", price: "$11", group: "bebida", category: "cocteles", isAlcoholic: true },
  { id: "12", name: "Vino tinto por copa", description: "Blend de altura.", price: "$10", group: "bebida", category: "vinos", isAlcoholic: true },
  { id: "13", name: "IPA artesanal", description: "Lupulo citrico.", price: "$8", group: "bebida", category: "cervezas", isAlcoholic: true },
];

function normalize(item) {
  const group = item?.group === "bebida" ? "bebida" : "comida";
  const category = String(item?.category || (group === "bebida" ? "sin-alcohol" : "principales"));
  return {
    id: String(item?.id || Date.now()),
    name: String(item?.name || "Sin nombre"),
    description: String(item?.description || ""),
    price: String(item?.price || "$0"),
    group,
    category,
    isAlcoholic: group === "bebida" ? Boolean(item?.isAlcoholic || alcoholicCategories.includes(category)) : false,
  };
}

function App() {
  const [activeSection, setActiveSection] = useState("inicio");
  const [menuItems, setMenuItems] = useState(fallbackMenu);
  const [menuError, setMenuError] = useState("");
  const [loading, setLoading] = useState(true);

  const [groupFilter, setGroupFilter] = useState("comida");
  const [foodFilter, setFoodFilter] = useState("todas");
  const [drinkFilter, setDrinkFilter] = useState("todas");

  const [ageConfirmed, setAgeConfirmed] = useState(() => window.localStorage.getItem(AGE_KEY) === "true");
  const [showAgeModal, setShowAgeModal] = useState(false);

  const [showSplash, setShowSplash] = useState(true);
  const [hideSplash, setHideSplash] = useState(false);

  useEffect(() => {
    window.localStorage.setItem(AGE_KEY, String(ageConfirmed));
  }, [ageConfirmed]);

  useEffect(() => {
    const t1 = window.setTimeout(() => setHideSplash(true), 1200);
    const t2 = window.setTimeout(() => setShowSplash(false), 1600);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  useEffect(() => {
    const run = async () => {
      setLoading(true);
      try {
        const res = await fetch(`${API_URL}/api/menu`);
        if (!res.ok) throw new Error();
        const data = await res.json();
        const items = Array.isArray(data?.items) ? data.items.map(normalize) : fallbackMenu;
        setMenuItems(items.length ? items : fallbackMenu);
        setMenuError("");
      } catch {
        setMenuItems(fallbackMenu);
        setMenuError("No se pudo cargar menu desde servidor.");
      } finally {
        setLoading(false);
      }
    };
    run();
  }, []);

  useEffect(() => {
    const ids = navItems.map((x) => x.id);
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible?.target?.id) setActiveSection(visible.target.id);
      },
      { threshold: 0.45 }
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, []);

  const filtered = useMemo(() => {
    return menuItems.filter((item) => {
      if (groupFilter !== "todo" && item.group !== groupFilter) return false;
      if (item.group === "comida" && foodFilter !== "todas" && item.category !== foodFilter) return false;
      if (item.group === "bebida" && drinkFilter !== "todas" && item.category !== drinkFilter) return false;
      if (!ageConfirmed && item.group === "bebida" && item.isAlcoholic) return false;
      return true;
    });
  }, [menuItems, groupFilter, foodFilter, drinkFilter, ageConfirmed]);

  const grouped = useMemo(() => {
    const map = new Map();
    filtered.forEach((item) => {
      const key = `${item.group}:${item.category}`;
      if (!map.has(key)) map.set(key, { key, group: item.group, category: item.category, items: [] });
      map.get(key).items.push(item);
    });
    return [...map.values()];
  }, [filtered]);

  const hasHiddenAlcohol = useMemo(
    () => !ageConfirmed && menuItems.some((x) => x.group === "bebida" && x.isAlcoholic),
    [ageConfirmed, menuItems]
  );

  const onDrinkFilter = (cat) => {
    if (!ageConfirmed && alcoholicCategories.includes(cat)) {
      setShowAgeModal(true);
      return;
    }
    setDrinkFilter(cat);
  };

  return (
    <>
      {showSplash ? (
        <div className={`splash ${hideSplash ? "splash--hide" : ""}`}>
          <div className="splash__logo-wrap">
            <p className="splash__logo">Brasa Urbana</p>
            <p className="splash__tagline">Encendiendo cocina</p>
          </div>
          <span className="splash__loader" aria-hidden="true" />
        </div>
      ) : null}

      {showAgeModal ? (
        <div className="age-modal-backdrop" role="dialog" aria-modal="true">
          <article className="age-modal-card">
            <h3>Confirma que eres mayor de 18 anos</h3>
            <p>
              Esta seccion contiene bebidas alcoholicas. Su venta y consumo son exclusivos para mayores de edad.
            </p>
            <p className="age-legal">
              Texto legal: Beber en exceso es danino. Prohibida la venta y suministro de alcohol a menores de 18 anos.
              Al continuar declaras que cumples la edad legal para consumir alcohol en tu jurisdiccion.
            </p>
            <div className="admin-form__actions">
              <button className="btn btn--primary" type="button" onClick={() => { setAgeConfirmed(true); setShowAgeModal(false); }}>
                Soy mayor de 18
              </button>
              <button className="btn btn--surface" type="button" onClick={() => setShowAgeModal(false)}>
                Cancelar
              </button>
            </div>
          </article>
        </div>
      ) : null}

      <div className="bg-glow bg-glow--one" aria-hidden="true" />
      <div className="bg-glow bg-glow--two" aria-hidden="true" />

      <header className="hero section-shell" id="inicio">
        <div className="hero__overlay" />
        <nav className="topbar">
          <p className="brand">Brasa Urbana</p>
          <a className="pill" href="#reserva">Reservar</a>
        </nav>
        <div className="hero__content">
          <p className="kicker">Sabor de autor</p>
          <h1>Carta moderna, agrupada y facil de navegar</h1>
          <p>Filtra por tipo de comida, explora bebidas y valida +18 para alcohol.</p>
          <div className="hero__actions">
            <a className="btn btn--primary" href="#menu">Ver menu</a>
            <a className="btn btn--ghost" href="#ubicacion">Como llegar</a>
          </div>
        </div>
      </header>

      <main className="section-shell">
        <section className="section" id="menu">
          <div className="section__title reveal is-visible">
            <p className="eyebrow">Carta destacada</p>
            <h2>Comidas y bebidas</h2>
            {menuError ? <p className="admin-error">{menuError}</p> : null}
          </div>

          <div className="filter-group">
            {["todo", "comida", "bebida"].map((g) => (
              <button key={g} type="button" className={`filter-chip ${groupFilter === g ? "is-active" : ""}`} onClick={() => setGroupFilter(g)}>
                {g === "todo" ? "Todo" : labels[g]}
              </button>
            ))}
          </div>

          {(groupFilter === "todo" || groupFilter === "comida") && (
            <div className="filter-group">
              {foodCategories.map((c) => (
                <button key={c} type="button" className={`filter-chip filter-chip--soft ${foodFilter === c ? "is-active" : ""}`} onClick={() => setFoodFilter(c)}>
                  {labels[c]}
                </button>
              ))}
            </div>
          )}

          {(groupFilter === "todo" || groupFilter === "bebida") && (
            <div className="filter-group">
              {drinkCategories.map((c) => (
                <button key={c} type="button" className={`filter-chip filter-chip--soft ${drinkFilter === c ? "is-active" : ""}`} onClick={() => onDrinkFilter(c)}>
                  {labels[c]}
                </button>
              ))}
              {!ageConfirmed ? (
                <button type="button" className="filter-chip filter-chip--warning" onClick={() => setShowAgeModal(true)}>
                  Ver bebidas +18
                </button>
              ) : (
                <button type="button" className="filter-chip filter-chip--danger" onClick={() => { setAgeConfirmed(false); setDrinkFilter("sin-alcohol"); }}>
                  Ocultar alcohol
                </button>
              )}
            </div>
          )}

          {hasHiddenAlcohol ? <p className="legal-note">Las bebidas con alcohol estan ocultas hasta confirmar mayoria de edad.</p> : null}

          <div className="dish-grid">
            {loading ? <article className="dish-card"><h3>Cargando menu...</h3></article> : null}
            {!loading && grouped.length === 0 ? <article className="dish-card"><h3>Sin resultados para estos filtros.</h3></article> : null}
            {!loading ? grouped.map((block) => (
              <div key={block.key} className="menu-block">
                <div className="menu-block__head">
                  <p className="menu-block__group">{labels[block.group]}</p>
                  <h3>{labels[block.category] || block.category}</h3>
                </div>
                <div className="menu-block__list">
                  {block.items.map((dish) => (
                    <article key={dish.id} className="dish-card">
                      <div>
                        <h3>{dish.name}</h3>
                        <p>{dish.description}</p>
                      </div>
                      <div className="dish-card__foot">
                        {dish.group === "bebida" && dish.isAlcoholic ? <span className="alcohol-pill">18+</span> : null}
                        <span className="price">{dish.price}</span>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )) : null}
          </div>
        </section>

        <section className="section" id="reserva">
          <article className="reserve-card reveal is-visible">
            <p className="eyebrow">Reserva rapida</p>
            <h2>Tu mesa lista en segundos</h2>
            <p>Martes a domingo, 1:00 PM a 11:00 PM.</p>
            <div className="reserve-card__actions">
              <a className="btn btn--primary" href="tel:+15550123456">Llamar ahora</a>
              <a className="btn btn--surface" href="https://wa.me/15550123456">WhatsApp</a>
            </div>
          </article>
        </section>

        <section className="section" id="ubicacion">
          <div className="section__title reveal is-visible">
            <p className="eyebrow">Ubicacion</p>
            <h2>Ven a conocernos</h2>
          </div>
          <article className="location-card reveal is-visible">
            <p>Av. Central 145, Zona Gastronomica</p>
            <p>Ciudad de Mexico</p>
            <a className="btn btn--surface" href="#inicio">Volver arriba</a>
          </article>
        </section>
      </main>

      <nav className="bottom-nav" aria-label="Navegacion principal">
        {navItems.map((item) => (
          <a key={item.id} className={`bottom-nav__item ${activeSection === item.id ? "is-active" : ""}`} href={`#${item.id}`}>
            {item.label}
          </a>
        ))}
      </nav>
    </>
  );
}

export default App;
