import type { AnchorHTMLAttributes, ReactNode } from "react";
import { hashHref } from "@/lib/router";

export function Link({
  href,
  children,
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; children: ReactNode }) {
  return (
    <a href={hashHref(href)} {...props}>
      {children}
    </a>
  );
}
