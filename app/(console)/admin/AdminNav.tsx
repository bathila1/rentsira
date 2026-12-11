"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "@/components/site/Icon";

const ITEMS = [
  { href: "/admin", label: "Overview", icon: "grid", exact: true },
  { href: "/admin/listings", label: "Vehicle ads", icon: "car" },
  { href: "/admin/items", label: "Item ads & types", icon: "tent" },
  { href: "/admin/businesses", label: "Business pages", icon: "store" },
  { href: "/admin/users", label: "Users", icon: "user" },
  { href: "/admin/enquiries", label: "Requests", icon: "chat" },
  { href: "/admin/reviews", label: "Reviews", icon: "star" },
  { href: "/admin/messages", label: "Contact messages", icon: "phone" },
  { href: "/admin/bookings", label: "Old bookings", icon: "calendar" },
  { href: "/admin/orders", label: "Orders", icon: "key" },
  { href: "/admin/products", label: "Prices", icon: "sparkle" },
  { href: "/admin/searches", label: "Searches", icon: "search" },
  { href: "/admin/errors", label: "Errors", icon: "info" },
  { href: "/admin/settings", label: "Settings", icon: "filter" },
  { href: "/admin/audit", label: "Audit log", icon: "shield" },
];

export default function AdminNav() {
  const path = usePathname() ?? "";
  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto px-3 pb-3 [scrollbar-width:none] lg:flex-col lg:overflow-visible lg:pb-0">
      {ITEMS.map((i) => {
        const active = i.exact ? path === i.href : path.startsWith(i.href);
        return (
          <Link
            key={i.href}
            href={i.href}
            aria-current={active ? "page" : undefined}
            className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-2 text-[14px] font-medium transition ${
              active ? "bg-ink text-canvas" : "text-ink-2 hover:bg-sunken hover:text-ink"
            }`}
          >
            <Icon name={i.icon} size={18} stroke={1.9} />
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}
