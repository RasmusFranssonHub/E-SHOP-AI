"use client";

import Image from "next/image";
import { useActionState, useState } from "react";
import { saveProfile, type ProfileFormState } from "./actions";

type ProfileFormProps = {
  fullName: string;
  address: string | null;
  postalCode: string | null;
};

const initialState: ProfileFormState = {
  status: "idle",
  message: "",
};

export default function ProfileForm({
  fullName,
  address,
  postalCode,
}: ProfileFormProps) {
  const [state, formAction, pending] = useActionState(saveProfile, initialState);
  const [nameValue, setNameValue] = useState(fullName);
  const [addressValue, setAddressValue] = useState(address ?? "");
  const [postalValue, setPostalValue] = useState(postalCode ?? "");

  return (
    <form className="auth-form profile-form" action={formAction}>
      <fieldset disabled={pending}>
        <legend className="profile-form-legend">Edit profile</legend>

        <div className="auth-field">
          <label htmlFor="fullName">Full name</label>
          <input
            id="fullName"
            name="fullName"
            autoComplete="name"
            value={nameValue}
            onChange={(event) => setNameValue(event.target.value)}
            required
          />
        </div>

        <div className="auth-field">
          <label htmlFor="address">Delivery address</label>
          <input
            id="address"
            name="address"
            autoComplete="street-address"
            value={addressValue}
            onChange={(event) => setAddressValue(event.target.value)}
          />
        </div>

        <div className="auth-field">
          <label htmlFor="postalCode">Postal code</label>
          <input
            id="postalCode"
            name="postalCode"
            autoComplete="postal-code"
            value={postalValue}
            onChange={(event) => setPostalValue(event.target.value)}
          />
        </div>

        <button className="auth-submit" type="submit">
          <span>{pending ? "SAVING..." : "SAVE CHANGES"}</span>
          <Image
            src="/icons/arrow-right.svg"
            alt=""
            width={44}
            height={22}
          />
        </button>
      </fieldset>

      {state.message && (
        <p
          className="auth-status"
          role={state.status === "error" ? "alert" : "status"}
        >
          {state.message}
        </p>
      )}
    </form>
  );
}