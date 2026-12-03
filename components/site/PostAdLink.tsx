"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const HINT_EVENT = "renta:post-hint";

/**
 * Every "Post ad" button. Already on the picker? Then the person hasn't seen
 * what to tap — highlight the tiles instead of reloading the same page.
 */
export default function PostAdLink({
  className,
  children,
  ...rest
}: React.ComponentProps<typeof Link>) {
  const pathname = usePathname();
  return (
    <Link
      {...rest}
      href="/get-started"
      className={className}
      onClick={(e) => {
        if (pathname === "/get-started") {
          e.preventDefault();
          window.dispatchEvent(new Event(HINT_EVENT));
        }
      }}
    >
      {children}
    </Link>
  );
}
