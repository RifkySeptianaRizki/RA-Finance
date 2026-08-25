"use client";

import { Toaster as Sonner, type ToasterProps } from "sonner";

/**
 * App-wide toast host. Styled to match the dark theme; mounted once in the
 * root layout. Trigger with `toast.success(...)` / `toast.error(...)`.
 */
export function Toaster(props: ToasterProps) {
  return (
    <Sonner
      theme="dark"
      position="top-center"
      toastOptions={{
        style: {
          background: "hsl(0 0% 10%)",
          border: "1px solid hsl(0 0% 16%)",
          color: "hsl(0 0% 98%)",
          borderRadius: "1rem",
        },
      }}
      {...props}
    />
  );
}
