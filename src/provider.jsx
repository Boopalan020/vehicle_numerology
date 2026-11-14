// Mirrors HeroUI's own Vite template: v3 components are mostly self-contained
// react-aria primitives, so there's no NextUI-v2-style global provider required.
// This is the seam to add a <ToastProvider> if more toasts are needed (the
// wishlist "Saved to" toast is local to App for now).
export function Provider({ children }) {
  return <>{children}</>
}
