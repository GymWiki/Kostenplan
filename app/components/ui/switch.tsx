"use client";

import * as React from "react";
import { Switch as ShadcnSwitch } from "@/app/components/shadcn/switch";

// Kostenplan-aanroepen gebruiken de checkbox-API (checked, defaultChecked, onChange(e), name, disabled). Dit is shadcn's Switch
// met die API erboven: onChange krijgt een gebeurtenis met target.checked, en een `name` wordt als formulierveld meegestuurd.
export function Switch({
  className,
  checked,
  defaultChecked,
  onChange,
  name,
  value,
  disabled,
  id,
  required,
  ...rest
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "size">) {
  return (
    <ShadcnSwitch
      className={className}
      checked={checked}
      defaultChecked={defaultChecked}
      onCheckedChange={(aan) => onChange?.({ target: { checked: aan, name } } as unknown as React.ChangeEvent<HTMLInputElement>)}
      name={name}
      value={value as string | undefined}
      disabled={disabled}
      id={id}
      required={required}
      aria-label={rest["aria-label"]}
      aria-labelledby={rest["aria-labelledby"]}
      aria-describedby={rest["aria-describedby"]}
    />
  );
}
