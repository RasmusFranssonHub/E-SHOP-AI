"use client";

import Image from "next/image";
import { useState, type ComponentProps } from "react";

type PasswordInputProps = Omit<ComponentProps<"input">, "type" | "id"> & {
  id: string;
};

export default function PasswordInput({ id, ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="auth-input-wrap">
      <input {...props} id={id} type={visible ? "text" : "password"} />
      <button
        className="auth-password-toggle"
        type="button"
        aria-label={visible ? "Hide password" : "Show password"}
        aria-controls={id}
        onClick={() => setVisible((previous) => !previous)}
      >
        <Image
          src={visible ? "/icons/eye-closed.svg" : "/icons/eye-open.svg"}
          alt=""
          width={24}
          height={24}
        />
      </button>
    </div>
  );
}
