export function calculateBookingTotal(nights: number, rate: number): number {
  if (nights <= 0 || rate < 0) {
    throw new Error('Invalid values');
  }
  return nights * rate;
}
