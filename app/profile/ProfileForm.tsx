"use client";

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
    <form action={formAction}>
      <fieldset disabled={pending}>
        <legend>Edit profile</legend>

        <p>
          <label htmlFor="fullName">Full name</label>
          <br />
          <input
            id="fullName"
            name="fullName"
            autoComplete="name"
            value={nameValue}
            onChange={(event) => setNameValue(event.target.value)}
            required
          />
        </p>

        <p>
          <label htmlFor="address">Delivery address</label>
          <br />
          <input
            id="address"
            name="address"
            autoComplete="street-address"
            value={addressValue}
            onChange={(event) => setAddressValue(event.target.value)}
          />
        </p>

        <p>
          <label htmlFor="postalCode">Postal code</label>
          <br />
          <input
            id="postalCode"
            name="postalCode"
            autoComplete="postal-code"
            value={postalValue}
            onChange={(event) => setPostalValue(event.target.value)}
          />
        </p>

        <button type="submit">
          {pending ? "Saving..." : "Save changes"}
        </button>
      </fieldset>

      {state.message && (
        <p role={state.status === "error" ? "alert" : "status"}>
          {state.message}
        </p>
      )}
    </form>
  );
}