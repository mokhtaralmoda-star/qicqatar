export type CarVehicleExtras = {
  vehicleTypeLabel: string | null;
  registrationYear: string | null;
  qid: string | null;
};

let pending: CarVehicleExtras | null = null;

export function setCarVehicleExtras(value: CarVehicleExtras): void {
  pending = value;
}

export function takeCarVehicleExtras(): CarVehicleExtras | null {
  const value = pending;
  pending = null;
  return value;
}

let pendingNotice: string | null = null;

export function setCarVehicleNotice(value: string | null): void {
  pendingNotice = value;
}

export function takeCarVehicleNotice(): string | null {
  const value = pendingNotice;
  pendingNotice = null;
  return value;
}
