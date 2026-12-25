import React, { useState } from "react";
import { fields, local, contactDetails, changeContact } from "./client";

export default function Profile({ u, account, run }) {
  const { email, phone } = contactDetails(u);
  const [edit, setEdit] = useState(null);
  const [verification, setVerification] = useState("");
  const [message, setMessage] = useState("");
  function reset(kind = null) {
    setEdit(kind);
    setVerification("");
    setMessage("");
  }
  function submitContact(e) {
    e.preventDefault();
    const { value } = fields(e);
    run(async () => {
      const challenge = await changeContact(
        u.id,
        edit,
        value.trim(),
        verification,
      );
      if (challenge) {
        setVerification(challenge);
        setMessage("Enter the code sent to " + value + ".");
      } else {
        reset();
        setMessage(
          edit === "email"
            ? "Check your new email for a verification link. After verifying, sign in again."
            : "Phone number updated.",
        );
      }
    });
  }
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
      {!local && (
        <>
          {Object.entries({ email, phone }).map(([kind, value]) => (
            <div className="profileContact" key={kind}>
              <strong>{kind === "email" ? "Email" : "Phone number"}</strong>
              <div className="line">
                <span>{value}</span>
                <button className="plain" onClick={() => reset(kind)}>
                  Edit {kind}
                </button>
              </div>
            </div>
          ))}
          {edit && (
            <form
              key={edit + (verification ? "code" : "")}
              onSubmit={submitContact}
            >
              {verification ? (
                <label>
                  SMS code
                  <input
                    required
                    name="value"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                  />
                </label>
              ) : edit === "email" ? (
                <label>
                  New email
                  <input required name="value" type="email" maxLength={254} />
                </label>
              ) : (
                <>
                  <label>
                    New phone with country code
                    <input
                      type="tel"
                      name="value"
                      required
                      pattern="\+91[6-9][0-9]{9}"
                      placeholder="+91…"
                    />
                  </label>
                  <label>
                    <input type="checkbox" required /> I agree to Google
                    processing my number for verification and abuse prevention.
                  </label>
                </>
              )}
              <button>
                {verification
                  ? "Verify phone"
                  : edit === "email"
                    ? "Send verification link"
                    : "Send SMS code"}
              </button>
              <button className="plain" type="button" onClick={() => reset()}>
                Cancel
              </button>
            </form>
          )}
          <div id="profile-captcha" />
          {message && <p role="status">{message}</p>}
        </>
      )}
    </section>
  );
}
