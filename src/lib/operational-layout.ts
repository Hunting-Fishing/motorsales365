const OPERATIONAL_LAYOUT_ROOTS = ["/dashboard", "/workspace", "/admin"] as const;

// Presentation only: these route families keep the compact shared header.
// This is not an authentication, role or access-control decision.
export function isOperationalLayoutPath(pathname: string): boolean {
  if (pathname === "/lto-check" || pathname === "/lto-check/") return true;
  return OPERATIONAL_LAYOUT_ROOTS.some(
    (root) => pathname === root || pathname.startsWith(`${root}/`),
  );
}
