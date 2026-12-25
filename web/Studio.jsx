import React, { useState as use, useEffect, useRef } from "react";
import Loading from "./Loading";
import {
  watch,
  api,
  imageIssue,
  upload,
  go,
  fields,
  title,
  date,
  money,
} from "./client";
import {
  LayoutDashboard,
  ShoppingBag,
  Users,
  Leaf,
  Ticket,
  Image,
  Box,
  Wallet,
  MessageCircle,
  Settings,
  Send,
} from "lucide-react";
function Private({ file }) {
  const [src, set] = use("");
  useEffect(() => {
    let url;
    api("files/" + file, {}, "GET")
      .then((x) => {
        url = x.url || x;
        set(url);
      })
      .catch(() => set(""));
    return () => {
      if (url?.startsWith("blob:")) URL.revokeObjectURL(url);
    };
  }, [file]);
  return src ? (
    <a href={src} target="_blank" rel="noreferrer">
      <img className="proof" src={src} alt="Open attachment" />
    </a>
  ) : (
    <span>Private file</span>
  );
}
function Chat({ chats, id, u, run, save, act, say, load }) {
  const [messages, set] = use([]),
    [opening, wait] = use(true),
    [live, update] = use(chats);
  const c = live.find((x) => x.id === id);
  useEffect(() => {
    update(chats);
  }, [chats]);
  useEffect(() => {
    let active = true;
    async function refresh() {
      if (document.hidden) return;
      try {
        if (id) {
          const r = await api("thread", { chat: id });
          if (active) set(r.messages);
        }
        if (!id) {
          const r = await api("state");
          if (active) update(r.chats);
        }
      } catch (e) {
        if (active) say(e.message);
      }
    }
    const controller = new AbortController();
    set([]);
    wait(true);
    const first = refresh().finally(() => {
      if (active) wait(false);
    });
    async function listen() {
      let cursor = c?.time || 0;
      await first;
      while (active) {
        try {
          const time = await watch(id, cursor, controller.signal);
          if (time !== cursor && active) {
            cursor = time;
            await refresh();
          }
        } catch {
          if (active) say("Chat disconnected. Reopen to reconnect.");
          return;
        }
      }
    }
    if (id && c) listen();
    const timer = !id ? setInterval(refresh, 30000) : undefined;
    const onFocus = () => {
      if (active) refresh();
    };
    window.addEventListener("focus", onFocus);
    return () => {
      active = false;
      controller.abort();
      clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [id, chats]);
  const other = (x) => x.names[x.members.indexOf(u.id) === 0 ? 1 : 0];
  return (
    <>
      {opening && <Loading />}
      <h1>Chat</h1>
      <div className="layout">
        <aside>
          {live.map((x) => (
            <button
              className={x.id === id ? "" : "plain"}
              key={x.id}
              onClick={() => go("chat/" + x.id)}
            >
              {other(x)} {x.unread === u.id ? "•" : ""}
            </button>
          ))}
          {!live.length && u.role === "customer" && (
            <button onClick={() => go("artists")}>Meet the artists</button>
          )}
        </aside>
        <section className="panel">
          {id ? (
            <>
              {c && (
                <div className="line">
                  <h2>{other(c)}</h2>
                  {[
                    c.blocked.includes(u.id) ? "unblock" : "block",
                    "report",
                  ].map((action) => (
                    <button
                      className="plain"
                      key={action}
                      onClick={() =>
                        confirm(title(action) + " conversation?") &&
                        act("chatAction", { chat: id, action }, "Updated")
                      }
                    >
                      {title(action)}
                    </button>
                  ))}
                </div>
              )}
              {messages.map((m) => (
                <div
                  className={m.sender === u.id ? "bubble mine" : "bubble"}
                  key={m.id}
                >
                  {m.custom && <b>Custom request · </b>}
                  {m.text}
                  {m.file && <Private file={m.file} />}
                  <small>{new Date(m.time).toLocaleTimeString()}</small>
                </div>
              ))}
              {c && !c.blocked.length && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const form = e.currentTarget,
                      { text, file, custom } = fields(e);
                    run(async () => {
                      const b = {
                        chat: id,
                        text,
                        custom: !!custom,
                        requestId: crypto.randomUUID(),
                      };
                      if (file.size)
                        b.file = await upload("chat?chat=" + id, file);
                      await save("message", b);
                      form.reset();
                    });
                  }}
                >
                  <input
                    aria-label="Message"
                    name="text"
                    placeholder="Type a message…"
                    required
                    maxLength={1500}
                  />
                  <input
                    aria-label="Chat image"
                    aria-describedby="chat-image-help"
                    onChange={(e) => {
                      const input = e.currentTarget;
                      const issue = imageIssue(input.files[0]);
                      if (issue) {
                        input.value = "";
                        say(issue);
                      }
                    }}
                    name="file"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                  />
                  <small id="chat-image-help">
                    JPEG, PNG or WebP only · Up to 5 MiB per image · 16
                    megapixels maximum
                  </small>
                  {c.members[0] === u.id && (
                    <label>
                      <input type="checkbox" name="custom" /> Custom request
                    </label>
                  )}
                  <button>
                    <Send size={16} />
                    Send
                  </button>
                </form>
              )}
            </>
          ) : (
            <p>
              {u.role === "customer"
                ? "Select a conversation or visit an artist’s profile to start one."
                : live.length
                  ? "Select a conversation."
                  : "No conversations yet."}
            </p>
          )}
        </section>
      </div>
    </>
  );
}
function ProductForm({ run, save }) {
  return (
    <form
      className="panel"
      onSubmit={(e) => {
        e.preventDefault();
        const b = fields(e);
        run(async () =>
          save(
            "product",
            {
              ...b,
              stock: +b.stock,
              price: Math.round(+b.price * 100),
              image: await upload("product", b.image),
            },
            "Submitted for approval",
            "studio/products",
          ),
        );
      }}
    >
      <label>
        Product image
        <input
          type="file"
          required
          name="image"
          accept="image/jpeg,image/png,image/webp"
        />
      </label>
      {["name", "category", "style", "price", "stock", "description"].map(
        (k) => (
          <label key={k}>
            {title(k)} {k === "price" ? "(₹)" : ""}
            {k === "description" ? (
              <textarea required name={k} />
            ) : (
              <input
                required
                name={k}
                type={["price", "stock"].includes(k) ? "number" : "text"}
                min={k === "price" ? 1 : 0}
                step={k === "price" ? 0.01 : 1}
              />
            )}
          </label>
        ),
      )}
      <button>Submit product</button>
    </form>
  );
}
function Review({ item, kind, act }) {
  return (
    <section className="panel">
      <strong>{item.name}</strong>
      <p>{item.bio || item.description}</p>
      {item.price && money(item.price)}{" "}
      <span className="pill">{item.status}</span>
      {item.status === "pending" && (
        <>
          <Private file={item.image || item.proof} />
          <div className="row">
            {[true, false].map((approve) => (
              <button
                className={approve ? "" : "outline"}
                key={String(approve)}
                onClick={() => {
                  const reason = prompt(
                    "Enter a review note to " +
                      (approve ? "approve" : "reject"),
                  );
                  if (reason)
                    act("moderate", { target: item.id, kind, approve, reason });
                }}
              >
                {approve ? "Approve" : "Reject"}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
function Payment({ o, act }) {
  return (
    <section className="panel">
      <div className="line">
        <b>#{o.id.slice(0, 8)}</b>
        {money(o.total)}
        <span className="pill">{o.status}</span>
      </div>
      {o.status === "review" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const b = fields(e),
              approve = e.nativeEvent.submitter.value === "yes";
            if (
              confirm(
                approve
                  ? "Confirm matching settled SBI credit and release order?"
                  : "Reject this claim?",
              )
            )
              act("decision", {
                order: o.id,
                approve,
                bankRef: b.bankRef,
                reason: b.reason,
                amount: Math.round(Number(b.amount) * 100),
              });
          }}
        >
          <p>Customer reference · {o.utr}</p>
          <label>
            Reference checked against SBI
            <input required name="bankRef" pattern="[0-9]{12}" />
          </label>
          <label>
            Actual credit in ₹ (0 if absent)
            <input required name="amount" type="number" min="0" step="0.01" />
          </label>
          <label>
            Review note
            <input required name="reason" />
          </label>
          <div className="row">
            <button value="yes">Confirm credit</button>
            <button className="outline" value="no">
              Reject
            </button>
          </div>
        </form>
      )}
      {["awaiting", "rejected"].includes(o.status) && (
        <button
          className="outline"
          onClick={() =>
            confirm("Checked for late credit? Release inventory?") &&
            act("cancel", { order: o.id })
          }
        >
          Release reservation
        </button>
      )}
    </section>
  );
}
function Payments({ match, act, orders }) {
  const [status, select] = use("");
  return (
    <>
      <label>
        Payment status
        <select value={status} onChange={(e) => select(e.target.value)}>
          <option value="">All payments</option>
          {[
            "review",
            "awaiting",
            "rejected",
            "paid",
            "cancelled",
            "refunded",
          ].map((s) => (
            <option key={s} value={s}>
              {title(s)}
            </option>
          ))}
        </select>
      </label>
      <PaymentList key={status} {...{ status, match, act, orders }} />
    </>
  );
}
function PaymentList({ status, match, act, orders }) {
  const [page, show] = use(null),
    [error, fail] = use(""),
    [loading, wait] = use(false);
  const latest = useRef(0);
  async function fetchPage(previous) {
    const request = ++latest.current;
    if (!previous) show(null);
    wait(true);
    fail("");
    try {
      const result = await api("payments", {
        status: status || undefined,
        after: previous?.next,
      });
      if (request !== latest.current) return;
      show({
        orders: [...(previous?.orders || []), ...result.orders],
        next: result.next,
      });
    } catch (e) {
      if (request === latest.current) fail(e.message);
    } finally {
      if (request === latest.current) wait(false);
    }
  }
  useEffect(() => {
    fetchPage();
  }, [orders]);
  const visible = page?.orders.filter(match) || [];
  return (
    <>
      {visible.map((o) => (
        <Payment key={o.id} o={o} act={act} />
      ))}
      {loading ? (
        <Loading />
      ) : error ? (
        <p role="alert">{error} Select Refresh to retry.</p>
      ) : (
        <>
          {!visible.length && <p>No matches in loaded payments</p>}
          {page?.next && (
            <button className="outline" onClick={() => fetchPage(page)}>
              Load more payments
            </button>
          )}
        </>
      )}
    </>
  );
}
export default function Studio(ctx) {
  const {
    u,
    id,
    page,
    orders,
    people,
    stock,
    sales,
    chats,
    events,
    applications,
    moderationProducts,
    coupons,
    tickets,
    act,
    run,
    load,
  } = ctx;
  const [search, filter] = use("");
  if (page === "chat") return <Chat {...ctx} />;
  const artist = page === "studio",
    finance = u.role === "finance";
  if (artist ? u.role !== "artist" : !["admin", "finance"].includes(u.role))
    return <p>Access restricted</p>;
  const links = artist
    ? [
        "dashboard",
        "products",
        "add-product",
        "orders",
        "custom-requests",
        "earnings",
        "chat",
        "account",
      ]
    : finance
      ? ["payments", "events"]
      : [
          "dashboard",
          "customers",
          "artists",
          "products",
          "orders",
          "payments",
          "complaints",
          "coupons",
          "events",
          "account",
        ];
  const tab = id || links[0];
  const icons = {
    dashboard: LayoutDashboard,
    products: ShoppingBag,
    "add-product": Image,
    orders: Box,
    chat: MessageCircle,
    account: Settings,
    customers: Users,
    payments: Wallet,
    coupons: Ticket,
  };
  const rows = artist ? sales : orders;
  const match = (x) =>
    JSON.stringify(x).toLowerCase().includes(search.toLowerCase());
  const total = rows
    .filter((o) => artist || o.status === "paid")
    .reduce((v, o) => v + (artist ? o.net : o.total), 0);
  let view;
  const records = rows.filter(match).map((o) => {
    const next = {
      confirmed: "preparing",
      preparing: "shipped",
      shipped: "delivered",
    }[o.stage];
    return (
      <details key={o.id} className="panel">
        <summary>
          #{o.id.slice(0, 8)} · {date(o.time)} ·{" "}
          {money(artist ? o.subtotal : o.total)}{" "}
          <span className="pill">{o.stage || o.status}</span>
        </summary>
        <p>{o.lines?.map((l) => l.name + " × " + l.qty).join(", ")}</p>
        <p>{o.address}</p>
        <p>
          {o.gift !== "None" && o.gift} {o.note}
        </p>
        {next && (
          <button
            onClick={() => {
              const tracking =
                next === "shipped" ? prompt("Carrier and tracking number") : "";
              if (tracking !== null && confirm("Mark " + next + "?"))
                act("ship", { order: o.id, stage: next, tracking });
            }}
          >
            Mark {next}
          </button>
        )}
      </details>
    );
  });
  if (!links.includes(tab)) view = <p>Choose a section.</p>;
  else if (tab === "earnings") {
    const gross = sales.reduce((sum, s) => sum + s.subtotal, 0);
    view = (
      <>
        <div className="stats">
          {[
            ["Product sales", gross],
            ["Commission", gross - total],
            ["Estimated earnings", total],
          ].map(([label, value]) => (
            <div className="panel" key={label}>
              {label}
              <h2>{money(value)}</h2>
            </div>
          ))}
        </div>
        <h2>Paid orders</h2>
        <p>Estimates for your products only. Payouts are tracked separately.</p>
        {sales.map((o) => (
          <div key={o.id} className="panel">
            <div className="line">
              <strong>
                #{o.id.slice(0, 8)} · {date(o.time)}
              </strong>
              <strong>{money(o.net)}</strong>
            </div>
            {o.lines.map((l) => l.name + " × " + l.qty).join(", ")} ·{" "}
            {money(o.subtotal)} less {money(o.subtotal - o.net)} commission
          </div>
        ))}
      </>
    );
  } else if (tab === "dashboard")
    view = (
      <>
        <div className="panel">
          <h2>{artist ? "Studio tasks" : "Review queue"}</h2>
          <div className="row">
            {(artist
              ? [
                  [
                    "orders",
                    "To prepare",
                    sales.filter((o) => o.stage === "confirmed").length,
                  ],
                  [
                    "custom-requests",
                    "New requests",
                    chats.filter(
                      (c) => c.members[1] === u.id && c.stage === "pending",
                    ).length,
                  ],
                  [
                    "products",
                    "Low stock",
                    stock.filter((p) => p.stock <= 5).length,
                  ],
                ]
              : [
                  [
                    "artists",
                    "Artists",
                    applications.filter((a) => a.status === "pending").length,
                  ],
                  [
                    "products",
                    "Products",
                    moderationProducts.filter((p) => p.status === "pending")
                      .length,
                  ],
                  [
                    "complaints",
                    "Open cases",
                    tickets.filter((t) => t.status === "open").length,
                  ],
                ]
            ).map(([path, label, count]) => (
              <button
                key={path}
                className="outline"
                onClick={() => go(page + "/" + path)}
              >
                {label} · {count}
              </button>
            ))}
          </div>
        </div>
        <div className="stats">
          {[
            ["Orders", rows.length],
            [artist ? "Net product earnings" : "Confirmed sales", money(total)],
            [
              artist ? "Products" : "Customers",
              artist
                ? stock.length
                : people.filter((x) => x.role === "customer").length,
            ],
          ].map(([k, v]) => (
            <div className="panel" key={k}>
              {k}
              <h2>{v}</h2>
            </div>
          ))}
        </div>
        <h2>Sales overview</h2>
        <div className="chart">
          {Array.from({ length: 7 }, (_, i) => {
            const d = new Date();
            d.setDate(d.getDate() + i - 6);
            const value = rows
              .filter(
                (o) =>
                  (artist || o.status === "paid") && date(o.time) === date(d),
              )
              .reduce((s, o) => s + (artist ? o.net : o.total), 0);
            return (
              <div key={i}>
                <small>{money(value)}</small>
                <meter
                  aria-label={date(d)}
                  min="0"
                  max={total || 1}
                  value={value}
                />
                {d.toLocaleDateString("en-IN", { weekday: "short" })}
              </div>
            );
          })}
        </div>
        <h2>Recent orders</h2>
        {records.slice(0, 5)}
      </>
    );
  else if (tab === "orders") view = records;
  else if (tab === "payments") view = <Payments {...{ orders, match, act }} />;
  else if (tab === "add-product") view = <ProductForm {...ctx} />;
  else if (tab === "products" && artist)
    view = stock.filter(match).map((p) => (
      <div className="line panel" key={p.id}>
        {p.name} · {money(p.price)} · {p.stock} in stock{" "}
        <span className="pill">{p.status}</span>
        <button
          onClick={() => {
            const delta = Number(prompt("Quantity to add or subtract"));
            if (delta) act("inventory", { product: p.id, delta });
          }}
        >
          Adjust stock
        </button>
      </div>
    ));
  else if (tab === "artists" || tab === "products")
    view = (tab === "artists" ? applications : moderationProducts)
      .filter(match)
      .sort(
        (a, b) =>
          Number(b.status === "pending") - Number(a.status === "pending"),
      )
      .map((x) => <Review item={x} kind={tab} key={x.id} act={act} />);
  else if (tab === "customers")
    view = people
      .filter((x) => ["customer", "artist"].includes(x.role) && match(x))
      .map((x) => (
        <div className="line panel" key={x.id}>
          {x.name} · {x.role}
          <button
            onClick={() =>
              confirm("Change account access?") &&
              act("suspend", { target: x.id, blocked: !x.blocked })
            }
          >
            {x.blocked ? "Restore" : "Suspend"}
          </button>
        </div>
      ));
  else if (tab === "custom-requests")
    view = chats
      .filter((c) => c.request && c.members[1] === u.id && match(c))
      .map((c) => (
        <div className="panel" key={c.id}>
          <button className="plain" onClick={() => go("chat/" + c.id)}>
            {c.names[0]} · Open chat
          </button>
          <p>
            {c.request} · {c.stage}
          </p>
          <div className="row">
            {["accepted", "declined", "completed"].map((action) => (
              <button
                key={action}
                onClick={() => act("chatAction", { chat: c.id, action })}
              >
                {title(action)}
              </button>
            ))}
          </div>
        </div>
      ));
  else if (tab === "complaints")
    view = tickets.filter(match).map((t) => (
      <section key={t.id} className="panel">
        <b>
          {title(t.kind)} · {t.status}
        </b>
        <p>
          {t.text} {t.target.slice(0, 8)}
        </p>
        {t.status === "open" && (
          <div className="row">
            {t.kind === "chat" && (
              <button onClick={() => go("chat/" + t.target)}>
                Review reported chat
              </button>
            )}
            <button
              onClick={() => {
                const result = prompt("Resolution and reference");
                if (result)
                  act("resolve", {
                    ticket: t.id,
                    result,
                    refunded:
                      t.kind === "refund" &&
                      confirm(
                        "Has the full bank refund already settled? OK records refund. Cancel closes without refund.",
                      ),
                  });
              }}
            >
              Resolve
            </button>
          </div>
        )}
      </section>
    ));
  else if (tab === "coupons")
    view = (
      <>
        <form
          className="panel"
          onSubmit={(e) => {
            e.preventDefault();
            const b = fields(e);
            act(
              "coupon",
              {
                code: b.code,
                percent: +b.percent,
                active: true,
                expires: Date.parse(b.date),
              },
              "Coupon saved",
            );
          }}
        >
          <label>
            Code
            <input required name="code" pattern="[A-Z0-9]{3,24}" />
          </label>
          <label>
            Discount %
            <input required name="percent" type="number" min="1" max="80" />
          </label>
          <label>
            Expires (UTC)
            <input type="date" required name="date" />
          </label>
          <button>Save coupon</button>
        </form>
        {coupons.map(({ id, ...b }) => (
          <div className="line" key={id}>
            {id} · {b.percent}%
            <button onClick={() => act("coupon", { ...b, active: !b.active })}>
              {b.active ? "Disable" : "Enable"}
            </button>
          </div>
        ))}
      </>
    );
  else if (tab === "events")
    view = events.filter(match).map((e) => (
      <p key={e.id}>
        {new Date(e.time).toLocaleString()} · {e.actor} · {e.action} ·{" "}
        {e.target.slice(0, 8)} {e.reason}
      </p>
    ));
  return (
    <div className="layout">
      <aside>
        {links.map((k) => {
          const Icon = icons[k] || Leaf;
          return (
            <button
              className={tab === k ? "" : "plain"}
              key={k}
              onClick={() => {
                filter("");
                go(["account", "chat"].includes(k) ? k : page + "/" + k);
              }}
            >
              <Icon size={16} />
              {k === "account" ? "Settings" : title(k)}
            </button>
          );
        })}
      </aside>
      <div>
        <div className="line">
          <h1>
            {tab === "dashboard"
              ? artist
                ? "Artist Dashboard"
                : "Admin Dashboard"
              : title(tab)}
          </h1>
          <button className="outline" onClick={() => run(() => load(true))}>
            Refresh
          </button>
        </div>
        {!["dashboard", "add-product", "earnings", "coupons"].includes(tab) && (
          <input
            type="search"
            aria-label="Filter records"
            value={search}
            onChange={(e) => filter(e.target.value)}
            placeholder="Search records…"
          />
        )}
        {Array.isArray(view) && !view.length ? (
          <p className="empty">No matching records</p>
        ) : (
          view
        )}
      </div>
    </div>
  );
}
