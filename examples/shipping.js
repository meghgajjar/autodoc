/**
 * Checks whether an order qualifies for free shipping.
 * @param {number} orderTotal - The order total before shipping.
 * @param {number} minimum - The minimum order total for free shipping.
 * @returns {boolean} Whether the order meets the minimum.
 */
export function qualifiesForFreeShipping(orderTotal, minimum = 75) {
  return orderTotal >= minimum;
}
