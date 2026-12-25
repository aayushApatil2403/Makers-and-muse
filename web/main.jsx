import React, { useState as use, useEffect, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import {
  Heart,
  ShoppingCart,
  UserRound,
  Search,
  Gift,
  Truck,
  ShieldCheck,
  HandHeart,
  ArrowRight,
  Leaf,
  MessageCircle,
  Bell,
  Check,
  Trash2,
  SlidersHorizontal,
} from "lucide-react";
import {
  canPush,
  push,
  enroll,
  api,
  init,
  login,
  logout,
  go,
  local,
  media,
  money,
  fields,
  date,
  title,
  upload,
} from "./client";
import "@fontsource/lora/latin-500.css";
import "@fontsource/lora/latin-600.css";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-600.css";
import "./style.css";
import Loading from "./Loading";
import Profile from "./Profile";
import Preview from "./Preview";
const Studio = lazy(() => import("./Studio"));
const empty = { user: null, orders: [], chats: [], notices: [], tickets: [] };
const route = () => location.pathname.slice(1) || "home";
const categories = [
  "Paintings",
  "Wall Art",
  "Decor",
  "Accessories",
  "Gift Boxes",
];
const picks = [0, 1, 2, 3, 4];
const desks = {
  artist: { name: "Artist studio", home: "studio/dashboard", root: "studio" },
  admin: { name: "Administration", home: "manage/dashboard", root: "manage" },
  finance: { name: "Finance", home: "manage/payments", root: "manage" },
};
function App() {
  const [path, setPath] = use(route),
    [page, id] = path.split("/");
  const [data, setData] = use(empty),
    [catalog, setCatalog] = use({ products: [], artists: [], reviews: [] }),
    [toast, say] = use(""),
    [pending, setPending] = use(0),
    [ready, start] = use(null);
  const { user: u } = data,
    { products, artists, reviews } = catalog;
  const busy = ready === null || pending > 0;
  const desk = desks[u?.role];
  const allowed =
    !desk ||
    page === "account" ||
    (page === "chat" && (u.role === "artist" || (u.role === "admin" && id))) ||
    (page === desk.root &&
      (u.role !== "finance" || !id || ["payments", "events"].includes(id)));
  useEffect(() => {
    if (!allowed) {
      history.replaceState({}, "", "/" + desk.home);
      setPath(desk.home);
    }
  }, [allowed, desk, path]);
  const [search, query] = use(""),
    [category, select] = use(""),
    [code, coupon] = use(""),
    [gift, box] = use("None"),
    [note, write] = use("");
  const p = products.find((x) => x.id === id),
    a = artists.find((x) => x.id === (p?.owner || id));
  const load = async (signed) => {
    const s = signed ? await api("state") : empty;
    if (!desks[s.user?.role]) setCatalog(await api("catalog", {}, "GET"));
    setData(s);
    return s.user;
  };
  async function run(fn) {
    setPending((n) => n + 1);
    try {
      await fn();
    } catch (e) {
      say(e.message);
    } finally {
      setPending((n) => n - 1);
    }
  }
  useEffect(() => {
    const nav = () => {
      setPath(route());
      say("");
    };
    window.addEventListener("popstate", nav);
    run(async () => {
      const signed = await init();
      await load(signed);
      start(true);
    }).finally(() => start((current) => current ?? false));
    return () => window.removeEventListener("popstate", nav);
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => say(""), 5500);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    document.title = (p?.name || title(page)) + " · Makers & Muse";
    if (!p) return;
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Product",
      name: p.name,
      image: new URL(media(p), location.href).href,
      offers: {
        "@type": "Offer",
        priceCurrency: "INR",
        price: p.price / 100,
        availability:
          "https://schema.org/" + (p.stock ? "InStock" : "OutOfStock"),
      },
    });
    document.head.append(script);
    return () => script.remove();
  }, [p, page]);
  const save = async (name, b = {}, msg = "", next) => {
    const result = await api(name, b);
    await load(true);
    if (next) go(typeof next === "function" ? next(result) : next);
    if (msg) say(msg);
    return result;
  };
  const act = (...args) => run(() => save(...args));
  function gate(fn) {
    if (!u) {
      sessionStorage.setItem("return", path);
      go("login");
    } else fn();
  }
  const account = (change, msg, next) =>
    gate(() => act("account", { version: u.version, ...change }, msg, next));
  function add(product, qty = 1, next) {
    gate(() => {
      const list = u.cart.filter((l) => l.id !== product.id),
        count = (u.cart.find((l) => l.id === product.id)?.qty || 0) + qty;
      if (qty > 0 && count > 20) return say("Maximum 20 per item");
      if (qty > 0 && count > product.stock)
        return say("Only " + product.stock + " available");
      if (count > 0) list.push({ id: product.id, qty: count });
      account({ cart: list }, qty > 0 ? "Added to cart" : "Cart updated", next);
    });
  }
  const toggle = (key, x) =>
    gate(() =>
      account({
        [key]: u[key].includes(x)
          ? u[key].filter((i) => i !== x)
          : [...u[key], x],
      }),
    );
  const shop = (cat = "", s = "") => {
    select(cat);
    query(s);
    go("shop");
  };
  const chat = (artist) =>
    gate(() => act("conversation", { artist }, "", (r) => "chat/" + r.id));
  const ctx = {
    ...data,
    ...catalog,
    moderationProducts: data.products,
    code,
    coupon,
    ...{
      u,
      id,
      page,
      save,
      act,
      load,
      run,
      say,
      account,
      gate,
      add,
      chat,
      gift,
      box,
      note,
      write,
      shop,
    },
  };
  function cards(items) {
    return items.length ? (
      <div className="products">
        {items.map((x) => (
          <article key={x.id}>
            <button className="image" onClick={() => go("product/" + x.id)}>
              <img loading="lazy" alt={x.name} src={media(x)} />
            </button>
            <button
              className="heart icon"
              aria-label={"Save " + x.name}
              aria-pressed={!!u?.wish.includes(x.id)}
              onClick={() => toggle("wish", x.id)}
            >
              <Heart
                size={18}
                fill={u?.wish.includes(x.id) ? "currentColor" : "none"}
              />
            </button>
            <button className="link" onClick={() => go("product/" + x.id)}>
              {x.name}
            </button>
            <p>
              {money(x.price)} {!x.stock && " · Sold out"}
            </p>
          </article>
        ))}
      </div>
    ) : (
      <p className="empty">No pieces here yet.</p>
    );
  }
  ctx.cards = cards;
  const home = (
    <>
      <section className="hero">
        <h1>Create. Gift. Cherish.</h1>
        <p>
          Handmade with love,
          <br />
          just for you ♡
        </p>
        <button onClick={() => shop()}>
          Explore Our Collection <ArrowRight size={18} />
        </button>
      </section>
      <div className="benefits">
        {[
          [Gift, "Handmade with love"],
          [ShieldCheck, "Payment verification"],
          [Truck, "Delivery tracking"],
          [HandHeart, "Support artists"],
        ].map(([Icon, t]) => (
          <div key={t}>
            <Icon />
            {t}
          </div>
        ))}
      </div>
      <div className="line">
        <h2>Shop by Category</h2>
        <button className="plain" onClick={() => shop()}>
          View all →
        </button>
      </div>
      <div className="categories">
        {categories.map((x, i) => (
          <button key={x} onClick={() => shop(x)}>
            <img src={"/" + picks[i] + ".webp"} alt="" />
            {x}
          </button>
        ))}
      </div>
      <div className="line">
        <h2>From the artists</h2>
        <button className="plain" onClick={() => go("finder")}>
          Find a gift →
        </button>
      </div>
      {cards(products.slice(0, 4))}
    </>
  );
  const workspace = ["studio", "chat", "manage"].includes(page);
  let view;
  if (!ready || !allowed)
    view =
      ready !== false ? null : (
        <div className="panel narrow">
          <p>Could not open the site.</p>
          <button onClick={() => location.reload()}>Try again</button>
        </div>
      );
  else if (page === "home") view = home;
  else if (page === "shop" || page === "finder")
    view = (
      <Shop {...ctx} key={page} {...{ search, query, category, select }} />
    );
  else if (page === "artists")
    view = (
      <>
        <h1>Meet the artists</h1>
        <div className="products">
          {artists.map((x) => (
            <button
              key={x.id}
              className="panel"
              onClick={() => go("artist/" + x.id)}
            >
              <Leaf />
              <h2>{x.name}</h2>
              {x.bio}
            </button>
          ))}
        </div>
      </>
    );
  else if (page === "artist" && a)
    view = (
      <>
        <div className="panel">
          <h1>{a.name} ✓</h1>
          <p>{a.bio}</p>
          <div className="row">
            <button onClick={() => toggle("following", a.id)}>
              {u?.following.includes(a.id) ? "Following" : "Follow"}
            </button>
            {u?.id !== a.id && (
              <button className="outline" onClick={() => chat(a.id)}>
                Chat
              </button>
            )}
          </div>
        </div>
        <h2>All products</h2>
        {cards(products.filter((x) => x.owner === a.id))}
      </>
    );
  else if (page === "product" && p)
    view = <Product key={id} {...ctx} {...{ p, a, toggle }} />;
  else if (!u) view = <Login key={path} {...ctx} />;
  else if (page === "wishlist")
    view = (
      <>
        <h1>Your wishlist</h1>
        {cards(products.filter((x) => u.wish.includes(x.id)))}
        {u.boards.map((b) => (
          <section key={b.name}>
            <h2>{b.name}</h2>
            {cards(products.filter((x) => b.items.includes(x.id)))}
          </section>
        ))}
      </>
    );
  else if (["cart", "checkout", "box", "pay"].includes(page))
    view = <Checkout key={path} {...ctx} />;
  else if (page === "orders") view = <Orders {...ctx} />;
  else if (page === "account" || page === "login") view = <Account {...ctx} />;
  else if (workspace)
    view = (
      <Suspense fallback={<Loading />}>
        <Studio {...ctx} />
      </Suspense>
    );
  else view = <button onClick={() => go("home")}>Return home</button>;
  return (
    <>
      {local && <Preview user={u} />}
      {ready && (
        <header className={desk ? "deskHeader" : ""}>
          <button className="logo" onClick={() => go(desk?.home || "home")}>
            <img src="/mam-animated.svg" alt="" width="56" height="32" />
            Makers &amp; Muse
          </button>
          {desk ? (
            <>
              <button className="deskHome" onClick={() => go(desk.home)}>
                {desk.name}
              </button>
              <div className="tools">
                <button aria-label="account" onClick={() => go("account")}>
                  <UserRound size={18} />
                  {u.name}
                </button>
                <button onClick={logout}>Sign out</button>
              </div>
            </>
          ) : (
            <>
              <nav>
                {["Home", "Shop", "Artists", "Gift Box Builder"].map((n, i) => (
                  <button
                    aria-current={
                      page === ["home", "shop", "artists", "box"][i]
                        ? "page"
                        : undefined
                    }
                    key={n}
                    onClick={() =>
                      i === 1
                        ? shop()
                        : go(["home", "shop", "artists", "box"][i])
                    }
                  >
                    {n}
                  </button>
                ))}
              </nav>
              <div className="tools">
                {[
                  [Search, "shop"],
                  [Heart, "wishlist"],
                  [ShoppingCart, "cart"],
                  [MessageCircle, "chat"],
                  [UserRound, "account"],
                ].map(([Icon, k]) => (
                  <button
                    className="icon"
                    key={k}
                    aria-label={k}
                    onClick={() => go(k)}
                  >
                    <Icon size={21} />
                    {k === "cart" && !!u?.cart.length && <b>{u.cart.length}</b>}
                  </button>
                ))}
              </div>
            </>
          )}{" "}
        </header>
      )}
      <main aria-busy={busy}>{view}</main>
      {ready && !desk && (
        <footer>
          <span>© Makers &amp; Muse</span>
          <button onClick={() => go("finder")}>Gift finder</button>
          <button onClick={() => go("orders")}>My orders</button>
          <button onClick={() => go("account")}>
            {local ? "Local workspace" : "My account"}
          </button>
        </footer>
      )}
      {busy && <Loading />}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </>
  );
}
const demoNames = {
  customer: "Customer",
  artist: "Artist",
  admin: "Admin",
  finance: "Finance",
  buyer2: "Second customer",
  seller2: "Second artist",
};
function Login({ run, load, say, page, id }) {
  const persona = page === "login" && Object.hasOwn(demoNames, id) ? id : null;
  const [step, set] = use("email");
  async function submit(action, b) {
    const next = await login(action, b);
    if (next === "ready") {
      const user = await load(true);
      const back = sessionStorage.getItem("return");
      sessionStorage.removeItem("return");
      const desk = desks[user.role];
      const destination = back || (page !== "login" ? route() : "");
      const compatible = desk
        ? destination.startsWith(desk.root + "/") ||
          (destination === "account" && !!back) ||
          (user.role === "artist" && destination === "chat")
        : !/^(manage|studio)(\/|$)/.test(destination);
      go((compatible && destination) || desk?.home || "account");
    } else if (["verify", "reset"].includes(next)) {
      say("Check your email, then sign in.");
      set("email");
    } else set(next);
  }
  return (
    <div className="panel narrow">
      <img className="signMark" src="/mam.svg" alt="" width="80" height="46" />
      <h1>
        {local && persona
          ? demoNames[persona] + " sign in"
          : step === "register"
            ? "Create account"
            : step === "reset"
              ? "Reset password"
              : "Sign in"}
      </h1>
      {local ? (
        persona ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const values = fields(e);
              run(() => submit(persona, values));
            }}
          >
            <p>
              Local demonstration · Use password <strong>MuseDemo2026</strong>. Never
              enter a real password or OTP here.
            </p>
            <label>
              Demo account
              <input readOnly value={demoNames[persona]} />
            </label>
            <label>
              Demo password
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                required
                maxLength={128}
              />
            </label>
            <div className="row">
              <button>Sign in</button>
              <button
                className="plain"
                type="button"
                onClick={() => {
                  sessionStorage.removeItem("return");
                  go("login");
                }}
              >
                Change account
              </button>
            </div>
          </form>
        ) : (
          <>
            <p>Select a local demo account.</p>
            <div className="row">
              {Object.entries(demoNames).map(([role, label]) => (
                <button
                  key={role}
                  onClick={() => {
                    if (page !== "login" && page !== "account")
                      sessionStorage.setItem("return", route());
                    else sessionStorage.removeItem("return");
                    go("login/" + role);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </>
        )
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const b = fields(e);
            run(() => submit(step === "phone" ? "send" : step, b));
          }}
        >
          {["email", "register", "reset"].includes(step) ? (
            <>
              <label>
                Email
                <input type="email" name="email" required />
              </label>
              {step !== "reset" && (
                <label>
                  Password
                  <input
                    type="password"
                    name="password"
                    required
                    minLength={10}
                  />
                </label>
              )}
              <button>
                {step === "email"
                  ? "Sign in"
                  : step === "register"
                    ? "Create account"
                    : "Send reset link"}
              </button>
              <button
                type="button"
                className="outline"
                onClick={() => run(() => submit("google", {}))}
              >
                Continue with Google
              </button>
              <button
                type="button"
                className="plain"
                onClick={() => set(step === "email" ? "register" : "email")}
              >
                {step === "email" ? "Create account" : "Sign in"}
              </button>
              <button
                type="button"
                className="plain"
                onClick={() => set("reset")}
              >
                Forgot password?
              </button>
            </>
          ) : step === "phone" ? (
            <>
              <label>
                Mobile including +91
                <input
                  name="phone"
                  required
                  type="tel"
                  pattern="\+91[6-9][0-9]{9}"
                />
              </label>
              <label>
                <input type="checkbox" required /> I agree to Google processing
                my number for verification and abuse prevention.
              </label>
              <button>Send verification SMS</button>
            </>
          ) : (
            <>
              <label>
                {step === "mfa" ? "Authenticator code" : "SMS code"}
                <input name="otp" required inputMode="numeric" />
              </label>
              <button>Verify</button>
            </>
          )}
          <div id="captcha" />
        </form>
      )}
    </div>
  );
}
function Shop({ page, products, cards, category, select, search, query }) {
  const [style, set] = use(""),
    [budget, price] = use(100000),
    [sort, order] = use("Newest"),
    [occasion, choose] = use("Birthday");
  const finder = page === "finder";
  const filtered = products.filter(
    (p) =>
      (finder ||
        ((!category || category === p.category) &&
          [p.name, p.style, p.category]
            .join(" ")
            .toLowerCase()
            .includes(search.toLowerCase()))) &&
      (!style || style === p.style) &&
      p.price <= budget * 100 &&
      (!finder || p.stock),
  );
  const score = (p) =>
    (({
      Birthday: ["Gift Boxes", "Accessories"],
      Wedding: ["Paintings", "Wall Art"],
      Housewarming: ["Decor", "Wall Art"],
    })[occasion].includes(p.category)
      ? 10
      : 0) +
    p.price / 10000000;
  if (finder) filtered.sort((a, b) => score(b) - score(a));
  else if (sort !== "Newest")
    filtered.sort(
      (a, b) => (a.price - b.price) * (sort === "Price ↑" ? 1 : -1),
    );
  return (
    <>
      <div className="line">
        <h1>{finder ? "Find a thoughtful gift" : "Our Collection"}</h1>
        {!finder && (
          <select aria-label="Sort" onChange={(e) => order(e.target.value)}>
            {["Newest", "Price ↑", "Price ↓"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        )}
      </div>
      <div className="layout">
        <aside>
          <h3>Filters</h3>
          {finder ? (
            <label>
              Occasion
              <select onChange={(e) => choose(e.target.value)}>
                <option>Birthday</option>
                <option>Wedding</option>
                <option>Housewarming</option>
              </select>
            </label>
          ) : (
            <>
              <input
                aria-label="Search products"
                placeholder="Search products"
                value={search}
                onChange={(e) => query(e.target.value)}
              />
              <h4>Category</h4>
              {categories.map((c) => (
                <label key={c}>
                  <input
                    type="checkbox"
                    checked={c === category}
                    onChange={() => select(category === c ? "" : c)}
                  />
                  {c}
                </label>
              ))}
            </>
          )}
          <label>
            Budget · ₹{budget}
            <input
              type="range"
              min="100"
              max="100000"
              step="100"
              value={budget}
              onChange={(e) => price(+e.target.value)}
            />
          </label>
          <label>
            Style
            <select onChange={(e) => set(e.target.value)}>
              <option value="">All styles</option>
              {[...new Set(products.map((x) => x.style))].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
        </aside>
        {cards(filtered)}
      </div>
    </>
  );
}
function Product({ p, a, u, add, chat, toggle, reviews, gate, account }) {
  const [qty, set] = use(1),
    rs = reviews.filter((r) => r.product === p.id);
  function board() {
    gate(() => {
      const name = prompt(
        "New or existing moodboard name",
        u.boards[0]?.name || "",
      )?.trim();
      if (!name) return;
      const old = u.boards.find((b) => b.name === name);
      account(
        {
          boards: [
            ...u.boards.filter((b) => b.name !== name),
            { name, items: [...new Set([...(old?.items || []), p.id])] },
          ],
        },
        "Saved to " + name,
      );
    });
  }
  return (
    <>
      <button className="plain" onClick={() => go("shop")}>
        Shop / {p.category}
      </button>
      <div className="split">
        <img className="detail" src={media(p)} alt={p.name} />
        <section>
          <h1>{p.name}</h1>
          <h2>{money(p.price)}</h2>
          <p>{p.description}</p>
          {a && (
            <button className="plain" onClick={() => go("artist/" + a.id)}>
              {a.name} ✓
            </button>
          )}
          {a && a.id !== u?.id && (
            <button className="outline" onClick={() => chat(a.id)}>
              Chat with artist
            </button>
          )}
          <p>
            {p.style} · {p.stock} available
          </p>
          <div className="row">
            <button
              className="outline"
              onClick={() => set(Math.max(1, qty - 1))}
            >
              −
            </button>
            {qty}
            <button
              className="outline"
              disabled={qty >= Math.min(20, p.stock)}
              onClick={() => set(Math.min(20, p.stock, qty + 1))}
            >
              +
            </button>
          </div>
          <button disabled={!p.stock} onClick={() => add(p, qty, "cart")}>
            Add to Cart
          </button>{" "}
          <button className="plain" onClick={() => toggle("wish", p.id)}>
            <Heart size={16} />
            {u?.wish.includes(p.id) ? "Saved" : "Wishlist"}
          </button>
          <button className="plain" onClick={board}>
            Save to moodboard
          </button>
        </section>
      </div>
      <h2>Reviews ({rs.length})</h2>
      {rs.map((r) => (
        <p key={r.id}>
          {"★".repeat(r.stars)} · {r.text}
        </p>
      ))}
    </>
  );
}

function Checkout({
  page,
  id,
  u,
  orders,
  products,
  add,
  account,
  save,
  run,
  gift,
  box,
  code,
  coupon,
  note,
  write,
  shop,
  say,
}) {
  const [quote, set] = use(null),
    [pay, show] = use(null),
    [checking, wait] = use(false),
    [issue, report] = use(""),
    [requestId] = use(() => crypto.randomUUID());
  const order = orders.find((o) => o.id === id);
  const options = { gift, note, coupon: code };
  useEffect(() => {
    let active = true;
    set(null);
    const paying = page === "pay";
    report("");
    wait(paying || !!u.cart.length);
    if (paying || u.cart.length) {
      const request = paying
        ? api("payment", { order: id })
        : api("quote", options);
      request
        .then((x) => {
          if (active) (paying ? show : set)(x);
        })
        .catch((e) => {
          if (active) report(e.message);
        })
        .finally(() => {
          if (active) wait(false);
        });
    }
    return () => {
      active = false;
    };
  }, [u.version, gift, code, page, id]);
  if (page === "pay")
    return checking ? (
      <Loading />
    ) : issue || !order ? (
      <p role="alert">{issue || "Order unavailable"}</p>
    ) : (
      <section className="panel narrow">
        <h1>Pay {money(order.total)}</h1>
        {pay?.demo ? (
          <p>
            Local simulation. Enter a fictional 12-digit reference. No money
            moves.
          </p>
        ) : (
          pay && (
            <>
              <img src={pay.qr} alt="Scan with your UPI app" />
              <p>Check the payee · {pay.payee}</p>
            </>
          )
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const b = fields(e);
            run(() =>
              save(
                "claim",
                { order: id, ...b },
                "Awaiting manual bank verification",
                "orders",
              ),
            );
          }}
        >
          <label>
            UPI reference (UTR)
            <input
              name="utr"
              required
              pattern="[0-9]{12}"
              inputMode="numeric"
            />
          </label>
          <button disabled={!pay}>Submit for verification</button>
        </form>
      </section>
    );
  const lines = u.cart.map((l) => ({
    ...l,
    p: products.find((p) => p.id === l.id),
  }));
  const cart = (
    <>
      {lines.map(({ p, id, qty }) => (
        <div key={id} className="line item">
          {p && <img src={media(p)} alt="" />}
          <strong>
            {p?.name || "Unavailable"}
            <br />
            {p && money(p.price * qty)}
          </strong>
          <button
            className="icon"
            aria-label="Decrease"
            onClick={() =>
              p
                ? add(p, -1)
                : account({ cart: u.cart.filter((x) => x.id !== id) })
            }
          >
            −
          </button>
          {qty}
          <button
            className="icon"
            disabled={!p}
            aria-label="Increase"
            onClick={() => add(p)}
          >
            +
          </button>
          <button
            className="icon"
            aria-label="Remove"
            onClick={() => account({ cart: u.cart.filter((x) => x.id !== id) })}
          >
            <Trash2 size={17} />
          </button>
        </div>
      ))}
    </>
  );
  if (page === "box")
    return (
      <>
        <h1>Gift Box Builder</h1>
        <p>
          Choose a box, then add up to six pieces from one artist to your cart.
        </p>
        <div className="split">
          <img className="detail" src="/4.webp" alt="Gift box" />
          <section>
            <h2>Choose a box</h2>
            {["Classic", "Premium", "Luxury"].map((x, i) => (
              <label className="line panel" key={x}>
                <input
                  type="radio"
                  checked={gift === x}
                  onChange={() => box(x)}
                />
                {x} Box <strong>₹{[199, 299, 499][i]}</strong>
              </label>
            ))}
            <label>
              Personal note
              <textarea
                maxLength={250}
                value={note}
                onChange={(e) => write(e.target.value)}
              />
            </label>
            {cart}
            <button disabled={gift === "None"} onClick={() => shop()}>
              Choose products
            </button>{" "}
            <button className="outline" onClick={() => go("cart")}>
              Preview cart
            </button>
          </section>
        </div>
      </>
    );
  if (!lines.length)
    return (
      <>
        <h1>Your cart is empty</h1>
        <button onClick={() => shop()}>Explore collection</button>
      </>
    );
  return (
    <div className="split">
      <section>
        <h1>{page === "cart" ? "Your Cart" : "Checkout"}</h1>
        {cart}
        {gift === "None" ? (
          <button className="plain" onClick={() => go("box")}>
            + Add a gift box
          </button>
        ) : (
          <p>
            {gift} gift box · {note}{" "}
            <button
              className="plain"
              onClick={() => {
                box("None");
                write("");
              }}
            >
              Remove box
            </button>
          </p>
        )}
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            coupon(fields(e).code.trim().toUpperCase());
          }}
        >
          <input
            defaultValue={code}
            placeholder="Coupon code"
            name="code"
            aria-label="Coupon code"
          />
          <button>Apply</button>
        </form>
        {page === "checkout" && (
          <form
            key={u.version}
            onSubmit={(e) => {
              e.preventDefault();
              account(fields(e), "Address saved");
            }}
          >
            <label>
              Recipient, street, city, state, PIN and phone
              <textarea
                name="address"
                required
                minLength={10}
                maxLength={400}
                defaultValue={u.address}
              />
            </label>
            <button>Save address</button>
          </form>
        )}
      </section>
      <aside>
        <h2>Order summary</h2>
        {quote ? (
          <>
            {" "}
            {["subtotal", "giftFee", "shipping", "discount", "total"].map(
              (k) => (
                <div className="line" key={k}>
                  {k === "giftFee" ? "Gift box" : title(k)}
                  <strong>
                    {k === "discount" ? "−" : ""}
                    {money(quote[k])}
                  </strong>
                </div>
              ),
            )}
            {page === "cart" ? (
              <button onClick={() => go("checkout")}>
                Proceed to Checkout
              </button>
            ) : (
              <>
                <p>Ship to · {u.address || "Save your address first"}</p>
                <button
                  disabled={!u.address}
                  onClick={() => {
                    if (
                      confirm(
                        "Reserve these items for UPI payment to the address shown?",
                      )
                    )
                      run(async () => {
                        await save(
                          "orders",
                          {
                            requestId,
                            version: u.version,
                            total: quote.total,
                            ...options,
                          },
                          "",
                          (r) => "pay/" + r.id,
                        );
                        coupon("");
                        box("None");
                        write("");
                      });
                  }}
                >
                  Place order · UPI
                </button>
              </>
            )}
          </>
        ) : checking ? (
          <Loading />
        ) : (
          <p role="alert">{issue}</p>
        )}
      </aside>
    </div>
  );
}
function Orders({ orders, act, u }) {
  return (
    <>
      <h1>My orders</h1>
      {!orders.length && <p>No orders yet.</p>}
      {orders
        .filter((o) => o.buyer === u.id)
        .map((o) => (
          <section className="panel" key={o.id}>
            <div className="line">
              <strong>
                #{o.id.slice(0, 8)} · {date(o.time)}
              </strong>
              <b>{money(o.total)}</b>
              <span className="pill">
                {o.status === "review" ? "Verification pending" : o.status}
              </span>
            </div>
            {o.lines.map((l) => (
              <div key={l.id} className="line">
                {l.name} × {l.qty}
                {o.status === "paid" && (
                  <>
                    <span>
                      {o.fulfilment[l.owner].stage}{" "}
                      {o.fulfilment[l.owner].tracking}
                    </span>
                    {o.fulfilment[l.owner].stage === "delivered" && (
                      <button
                        onClick={() => {
                          const stars = Number(prompt("Rate 1–5")),
                            text = prompt("Review");
                          if (text)
                            act(
                              "review",
                              { order: o.id, product: l.id, stars, text },
                              "Review published",
                            );
                        }}
                      >
                        Review
                      </button>
                    )}
                  </>
                )}
              </div>
            ))}
            {["awaiting", "rejected"].includes(o.status) && (
              <div className="row">
                <button onClick={() => go("pay/" + o.id)}>
                  Payment details
                </button>
                <button
                  className="outline"
                  onClick={() =>
                    confirm("Cancel order and release stock?") &&
                    act("cancel", { order: o.id })
                  }
                >
                  Cancel
                </button>
              </div>
            )}
            {o.status === "paid" && (
              <button
                className="outline"
                onClick={() => {
                  const text = prompt("Reason for refund");
                  if (text)
                    act(
                      "ticket",
                      { target: o.id, kind: "refund", text },
                      "Request received",
                    );
                }}
              >
                Request refund
              </button>
            )}
          </section>
        ))}
    </>
  );
}
function Account({
  u,
  account,
  act,
  application,
  notices,
  tickets,
  artists,
  save,
  run,
}) {
  return (
    <>
      <div className="line">
        <h1>
          {u.role === "customer"
            ? "Hello, " + u.name
            : desks[u.role].name + " settings"}
        </h1>
        {u.role === "customer" && <button onClick={logout}>Sign out</button>}
      </div>
      {u.role === "customer" ? (
        <div className="row">
          {["orders", "wishlist", "chat"].map((k) => (
            <button className="outline" key={k} onClick={() => go(k)}>
              {title(k)}
            </button>
          ))}
        </div>
      ) : (
        <button className="outline" onClick={() => go(desks[u.role].home)}>
          Back to {desks[u.role].name}
        </button>
      )}
      <div className="split">
        <div>
          <Profile {...{ u, account, run }} />
          <h2>Help &amp; privacy</h2>
          {["complaint", "correction", "deletion"].map((kind) => (
            <button
              className="plain"
              key={kind}
              onClick={() => {
                const text = prompt("Describe your " + kind + " request");
                if (text)
                  act(
                    "ticket",
                    { kind, target: u.id, text },
                    "Request received",
                  );
              }}
            >
              {title(kind)}
            </button>
          ))}
          {tickets
            .filter((t) => t.owner === u.id)
            .map((t) => (
              <p key={t.id}>
                {t.kind} · {t.status} {t.result}
              </p>
            ))}
        </div>
        <section>
          {u.role === "customer" && (
            <form
              className="panel"
              onSubmit={(e) => {
                e.preventDefault();
                const { proof, ...b } = fields(e);
                run(async () =>
                  save(
                    "apply",
                    { ...b, proof: await upload("proof", proof) },
                    "Submitted",
                  ),
                );
              }}
            >
              <h2>Become an artist</h2>
              {application?.status === "pending" ? (
                <p>Application pending</p>
              ) : (
                <>
                  <label>
                    Artist name
                    <input name="name" required />
                  </label>
                  <label>
                    Your story
                    <textarea name="bio" required />
                  </label>
                  <label>
                    Sample of your work · private image
                    <input
                      type="file"
                      required
                      name="proof"
                      accept="image/jpeg,image/png,image/webp"
                    />
                  </label>
                  <button>Apply</button>
                </>
              )}
            </form>
          )}
          <h2>Notifications</h2>
          {canPush &&
            [true, false].map((b) => (
              <button
                key={String(b)}
                className="plain"
                onClick={() => run(() => push(b))}
              >
                {b ? "Enable" : "Disable"} push
              </button>
            ))}
          {!local && (
            <button className="plain" onClick={() => run(enroll)}>
              Set up authenticator
            </button>
          )}
          {notices.length
            ? notices.slice(0, 12).map((n) => <p key={n.id}>{n.text}</p>)
            : "You’re up to date."}
          {u.role === "customer" && (
            <>
              <h2>Following</h2>
              {artists
                .filter((a) => u.following.includes(a.id))
                .map((a) => (
                  <button
                    className="plain"
                    key={a.id}
                    onClick={() => go("artist/" + a.id)}
                  >
                    {a.name}
                  </button>
                ))}
            </>
          )}
        </section>
      </div>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
