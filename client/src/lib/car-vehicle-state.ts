export type CarPublicVehicleChoice = {
  id: string;
  label: string;
};

export type CarPublicVehicleSelection = {
  make: CarPublicVehicleChoice | null;
  model: CarPublicVehicleChoice | null;
  modelYear: CarPublicVehicleChoice | null;
  seats: CarPublicVehicleChoice | null;
  cylinders: CarPublicVehicleChoice | null;
};

export type CarPublicVehicleChoiceInput = {
  id?: unknown;
  label?: unknown;
  name?: unknown;
};

const PUBLIC_FIELDS = [
  "make",
  "model",
  "modelYear",
  "seats",
  "cylinders",
] as const;

type PublicField = (typeof PUBLIC_FIELDS)[number];

function cleanScalar(value: unknown): string | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const clean = String(value).trim();
  if (!clean || clean.length > 256 || /[\u0000-\u001f\u007f]/.test(clean))
    return null;
  return clean;
}

export function emptyCarPublicVehicleSelection(): CarPublicVehicleSelection {
  return {
    make: null,
    model: null,
    modelYear: null,
    seats: null,
    cylinders: null,
  };
}

export function toCarPublicVehicleChoice(
  value: CarPublicVehicleChoiceInput | null | undefined
): CarPublicVehicleChoice | null {
  if (!value || typeof value !== "object") return null;
  const id = cleanScalar(value.id);
  const label = cleanScalar(value.label ?? value.name);
  if (!id || !label) return null;
  return { id, label };
}

function copyChoice(
  choice: CarPublicVehicleChoice | null
): CarPublicVehicleChoice | null {
  return choice ? { ...choice } : null;
}

export function cloneCarPublicVehicleSelection(
  value: CarPublicVehicleSelection
): CarPublicVehicleSelection {
  return {
    make: copyChoice(value.make),
    model: copyChoice(value.model),
    modelYear: copyChoice(value.modelYear),
    seats: copyChoice(value.seats),
    cylinders: copyChoice(value.cylinders),
  };
}

function sanitizeSelection(
  value: Partial<Record<PublicField, CarPublicVehicleChoiceInput | null>>
): CarPublicVehicleSelection {
  return {
    make: toCarPublicVehicleChoice(value.make),
    model: toCarPublicVehicleChoice(value.model),
    modelYear: toCarPublicVehicleChoice(value.modelYear),
    seats: toCarPublicVehicleChoice(value.seats),
    cylinders: toCarPublicVehicleChoice(value.cylinders),
  };
}

let publicVehicleSelection = emptyCarPublicVehicleSelection();

/**
 * Read the visitor's public vehicle metadata from this module lifetime only.
 * No identity, contact, document, VIN, or other user-entered field belongs here.
 */
export function getCarPublicVehicleSelection(): CarPublicVehicleSelection {
  return cloneCarPublicVehicleSelection(publicVehicleSelection);
}

/** Replace the public vehicle metadata; nothing is written to storage or sent anywhere. */
export function setCarPublicVehicleSelection(
  value: Partial<Record<PublicField, CarPublicVehicleChoiceInput | null>>
): void {
  publicVehicleSelection = sanitizeSelection(value);
}

export function clearCarPublicVehicleSelection(): void {
  publicVehicleSelection = emptyCarPublicVehicleSelection();
}

export function hasCarPublicVehicleSelection(
  value = publicVehicleSelection
): boolean {
  return PUBLIC_FIELDS.some(field => Boolean(value[field]));
}
