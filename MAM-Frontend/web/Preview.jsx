import React, { useRef } from "react";
import { local, title } from "./client";

const pages = [
  [
    "Visitor",
    "",
    [
      "home",
      "shop",
      "product/item0",
      "artists",
      "artist/artist",
      "finder",
      "login",
    ],
  ],
  [
    "Customer",
    "customer",
    ["account", "wishlist", "box", "cart", "checkout", "orders", "chat"],
  ],
  [
    "Artist",
    "artist",
    [
      "studio/dashboard",
      "studio/products",
      "studio/add-product",
      "studio/orders",
      "studio/custom-requests",
      "studio/earnings",
      "chat",
      "account",
    ],
  ],
  [
    "Admin",
    "admin",
    [
      "manage/dashboard",
      "manage/customers",
      "manage/artists",
      "manage/products",
      "manage/orders",
      "manage/payments",
      "manage/complaints",
      "manage/coupons",
      "manage/events",
      "account",
    ],
  ],
  ["Finance", "finance", ["manage/payments", "manage/events", "account"]],
];
const names = {
  "product/item0": "Floral Painting",
  "artist/artist": "Artist profile",
  box: "Gift box",
  finder: "Gift finder",
  login: "Sign in",
  orders: "My orders",
  account: "Account & help",
};

export default function Preview({ user }) {
  const menu = useRef(null);
  const logo = useRef(null);
  if (!local) return null;
  function visit(persona, path) {
    sessionStorage.removeItem("return");
    if (persona && user?.id !== persona) {
      sessionStorage.removeItem("persona");
      sessionStorage.setItem("return", path);
      window.location.assign("/login/" + persona);
      return;
    }
    if (!persona) sessionStorage.removeItem("persona");
    // Reload to drop private state and listeners from the previous account.
    window.location.assign("/" + path);
  }
  return (
    <>
      <div className="previewBar">
        <span>Local · {user ? title(user.role) : "Visitor"}</span>
        <button onClick={() => menu.current.showModal()}>All pages</button>
        <button
          onClick={() => {
            logo.current.showModal();
            logo.current.querySelector("img").src =
              "/mam-animated.svg?play=" + Date.now();
          }}
        >
          Play logo
        </button>
      </div>
      <dialog ref={menu} className="preview" aria-label="All pages">
        <div className="line">
          <h2>All pages</h2>
          <button className="outline" onClick={() => menu.current.close()}>
            Close
          </button>
        </div>
        <p>
          Changing accounts opens sign-in. Saved changes stay until the local
          server restarts. Unsaved forms will reset.
        </p>
        {pages.map(([label, persona, paths]) => (
          <section key={label}>
            <h3>{label}</h3>
            <div className="row">
              {paths.map((path) => (
                <button
                  className="outline"
                  key={path}
                  onClick={() => visit(persona, path)}
                >
                  {path === "account" && persona !== "customer"
                    ? "Settings"
                    : names[path] || title(path.split("/").pop())}
                </button>
              ))}
            </div>
            {persona === "customer" && (
              <p>
                Try MUSE10 at checkout. Open Chat to see a sample conversation.
              </p>
            )}
          </section>
        ))}
      </dialog>
      <dialog
        ref={logo}
        className="preview logoPlayer"
        aria-label="Logo animation"
      >
        <img alt="Makers and Muse heart and paintbrush" />
        <h2>Makers &amp; Muse</h2>
        <button
          onClick={() => {
            logo.current.querySelector("img").src =
              "/mam-animated.svg?play=" + Date.now();
          }}
        >
          Replay
        </button>{" "}
        <button className="outline" onClick={() => logo.current.close()}>
          Close
        </button>
      </dialog>
    </>
  );
}
