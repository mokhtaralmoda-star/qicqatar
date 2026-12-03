export type CarVehicleExtras = {
  vehicleTypeLabel: string | null;
  registrationYear: string | null;
  qid: string | null;
  plate?: string | null;
  vin?: string | null;
  seats?: string | null;
  cylinders?: string | null;
};

let pending: CarVehicleExtras | null = null;

type Listener = (value: CarVehicleExtras) => void;
const listeners = new Set<Listener>();

export function subscribeCarVehicleExtras(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setCarVehicleExtras(value: CarVehicleExtras): void {
  pending = value;
  listeners.forEach(listener => listener(value));
}

export function takeCarVehicleExtras(): CarVehicleExtras | null {
  const value = pending;
  pending = null;
  return value;
}

export function getCarVehicleExtras(): CarVehicleExtras | null {
  return pending;
}

let pendingNotice: string | null = null;

const noticeListeners = new Set<(value: string) => void>();

export function subscribeCarVehicleNotice(
  listener: (value: string) => void
): () => void {
  noticeListeners.add(listener);
  return () => noticeListeners.delete(listener);
}

export function setCarVehicleNotice(value: string | null): void {
  pendingNotice = value;
  if (value) noticeListeners.forEach(listener => listener(value));
}

export function takeCarVehicleNotice(): string | null {
  const value = pendingNotice;
  pendingNotice = null;
  return value;
}
