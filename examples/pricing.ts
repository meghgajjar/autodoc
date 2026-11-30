/** Calculates the subtotal before tax. */
export const subtotal = (price: number, quantity = 1) => price * quantity;

export class Receipt {
  label(total: number): string {
    return `$${total.toFixed(2)}`;
  }
}
