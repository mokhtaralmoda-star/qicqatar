import registryData from "./registry.json";
import type {
  ProductControlContext,
  ProductControlInstaller,
  ProductControlRegistration,
} from "./types";

const modules = import.meta.glob<Record<string, unknown>>(
  ["./*.ts", "!./index.ts", "!./types.ts", "!./*.test.ts"],
  { eager: true }
);

const registrations = registryData as Record<
  string,
  ProductControlRegistration
>;

/** Each registered product keeps its own source-backed logic and DOM shell. */
export function installRegisteredProductControls(
  root: HTMLElement,
  context: ProductControlContext
): () => void {
  const registration = registrations[context.productId];
  if (!registration) return () => {};
  const namespace = modules[registration.module];
  const installer = namespace?.[registration.exportName];
  if (typeof installer !== "function") return () => {};
  const cleanup = (installer as ProductControlInstaller)(root, context);
  return typeof cleanup === "function" ? cleanup : () => {};
}
