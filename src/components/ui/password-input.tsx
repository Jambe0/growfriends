"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input, type InputProps } from "@/components/ui/input";
import { cn } from "@/lib/utils/cn";

export type PasswordInputProps = Omit<InputProps, "type">;

const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(
  ({ className, disabled, value, defaultValue, onChange, onInput, ...props }, ref) => {
    const [visible, setVisible] = React.useState(false);
    const [hasValue, setHasValue] = React.useState(() => {
      const initial = value ?? defaultValue;
      return typeof initial === "string" ? initial.length > 0 : Boolean(initial);
    });

    const showToggle = typeof value === "string" ? value.length > 0 : hasValue;

    function syncValueState(nextValue: string) {
      const nextHasValue = nextValue.length > 0;
      setHasValue(nextHasValue);
      if (!nextHasValue) {
        setVisible(false);
      }
    }

    function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
      syncValueState(event.target.value);
      onChange?.(event);
    }

    function handleInput(event: Parameters<NonNullable<InputProps["onInput"]>>[0]) {
      syncValueState(event.currentTarget.value);
      onInput?.(event);
    }

    return (
      <div className="relative">
        <Input
          ref={ref}
          type={showToggle && visible ? "text" : "password"}
          disabled={disabled}
          value={value}
          defaultValue={defaultValue}
          onChange={handleChange}
          onInput={handleInput}
          className={cn(showToggle && "pr-11", className)}
          {...props}
        />
        {showToggle ? (
          <button
            type="button"
            disabled={disabled}
            onClick={() => setVisible((prev) => !prev)}
            aria-label={visible ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
            aria-pressed={visible}
            title={visible ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
            className="absolute inset-y-0 right-0 inline-flex w-9 items-center justify-center rounded-r-lg text-[#4E6156] transition-colors hover:text-[#1B2A21] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#23533A] disabled:pointer-events-none disabled:opacity-50 sm:w-10"
          >
            {visible ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        ) : null}
      </div>
    );
  },
);
PasswordInput.displayName = "PasswordInput";

export { PasswordInput };
