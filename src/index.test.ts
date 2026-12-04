import { calculateBookingTotal } from './index';

describe('Booking calculation', () => {
  test('calculates total price for valid nights', () => {
    expect(calculateBookingTotal(3, 100)).toBe(300);
  });

  test('throws error for invalid nights', () => {
    expect(() => calculateBookingTotal(0, 100)).toThrow('Invalid values');
  });
});
