export class InvalidContextError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidContextError';
  }
}

export class StaleReservationError extends Error {
  constructor(public readonly reservationId: string) {
    super(`reservation ${reservationId} is stale`);
    this.name = 'StaleReservationError';
  }
}
