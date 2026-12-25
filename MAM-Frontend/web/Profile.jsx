import React from "react";
import { fields,local } from "./client";
export default function Profile({u,account}) {
  const {email,phone}=u;
  return (
    <section className="panel">
      <h2>Account settings</h2>
      <form
        key={u.version}
        onSubmit={(e) => {
          e.preventDefault();
          const b = fields(e);
          for (const key of Object.keys(b)) b[key] = b[key].trim();
          if (b.phone) b.phone = b.phone.replace(/[ ()-]/g, "");
          account(b, "Profile saved");
        }}
      >
        <label>
          Name
          <input
            required
            name="name"
            maxLength={70}
            defaultValue={u.name}
            autoComplete="name"
          />
        </label>
        {local && (
          <>
            <small>Demo profile · Use fictional details only.</small>
            <label>
              Email
              <input
                required
                name="email"
                type="email"
                maxLength={254}
                defaultValue={email}
              />
            </label>
            <label>
              Phone number
              <input
                required
                name="phone"
                type="tel"
                placeholder="+91…"
                pattern="\+[1-9][0-9]{7,14}"
                title="Include the country code, for example +919000000001"
                defaultValue={phone}
              />
            </label>
          </>
        )}
        <label>
          {u.role === "customer" ? "Delivery address" : "Saved address"}
          <textarea
            name="address"
            minLength={10}
            maxLength={400}
            defaultValue={u.address}
            placeholder="No address saved"
            autoComplete="street-address"
          />
        </label>
        <small>
          Clear the address and save to remove it. Existing orders keep their
          original address.
        </small>
        <div className="row">
          <button>Save changes</button>
          <button className="outline" type="reset">
            Reset
          </button>
        </div>
      </form>
    </section>
  );
}
