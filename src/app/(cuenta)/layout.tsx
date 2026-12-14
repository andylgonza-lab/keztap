import type { Metadata } from "next";
import { AccountChrome } from "@/components/cuenta/AccountChrome";

/** Páginas de la cuenta: no se indexan en buscadores. */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function CuentaLayout({ children }: LayoutProps<"/">) {
  return <AccountChrome>{children}</AccountChrome>;
}
