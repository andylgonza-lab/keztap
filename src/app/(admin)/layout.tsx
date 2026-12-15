import type { Metadata } from "next";
import { AdminChrome } from "@/components/admin/AdminChrome";

/** Panel de administración: nunca se indexa. */
export const metadata: Metadata = {
  title: { default: "Administración", template: "%s · Administración" },
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminLayout({ children }: LayoutProps<"/">) {
  return <AdminChrome>{children}</AdminChrome>;
}
