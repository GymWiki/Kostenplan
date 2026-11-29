"use client";

import * as React from "react";
import { Checkbox as ShadcnCheckbox } from "@/app/components/shadcn/checkbox";

// Kostenplan-aanroepen gebruiken de checkbox-API van <input type="checkbox"> (checked, defaultChecked, onChange(e), name, value,
// disabled). Dit is shadcn's Checkbox met die API erboven: onChange krijgt een gebeurtenis met target.checked en een `name`
// wordt als formulierveld meegestuurd.
export function Checkbox({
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
    <ShadcnCheckbox
      className={className}
      checked={checked}
      defaultChecked={defaultChecked}
      onCheckedChange={(aan) => onChange?.({ target: { checked: aan === true, name } } as unknown as React.ChangeEvent<HTMLInputElement>)}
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
