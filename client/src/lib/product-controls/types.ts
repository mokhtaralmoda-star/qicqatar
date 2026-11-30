export type ProductControlContext = {
  productId: string;
  locale: "ar" | "en";
  /** Canonical source route without locale/leading slash; public query may follow. */
  route: string;
  navigate: (path: string) => void;
  onNotice: (message: string) => void;
};

export type ProductControlInstaller = (
  root: HTMLElement,
  context: ProductControlContext
) => () => void;

export type ProductControlRegistration = {
  module: string;
  exportName: string;
};
