export const orderStatuses = [
  'pending_payment',
  'paid',
  'preparing',
  'shipped',
  'completed',
  'cancelled',
  'partially_refunded',
  'refunded',
] as const;

export type OrderStatus = (typeof orderStatuses)[number];

export const orderStatusLabels: Record<OrderStatus, string> = {
  pending_payment: '결제 대기',
  paid: '결제 완료',
  preparing: '상품 준비',
  shipped: '배송 중',
  completed: '완료',
  cancelled: '취소',
  partially_refunded: '부분 환불',
  refunded: '환불 완료',
};

const transitions: Record<OrderStatus, ReadonlySet<OrderStatus>> = {
  pending_payment: new Set(['paid', 'cancelled']),
  paid: new Set(['preparing', 'cancelled', 'partially_refunded', 'refunded']),
  preparing: new Set(['shipped', 'cancelled', 'partially_refunded', 'refunded']),
  shipped: new Set(['completed', 'partially_refunded', 'refunded']),
  completed: new Set(['partially_refunded', 'refunded']),
  cancelled: new Set(),
  partially_refunded: new Set(['refunded']),
  refunded: new Set(),
};

export function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === 'string' && (orderStatuses as readonly string[]).includes(value);
}

export function canTransitionOrder(previous: OrderStatus, next: OrderStatus) {
  return transitions[previous].has(next);
}

export function orderStatusAfterRefund(current: OrderStatus, paid: number, refunded: number) {
  if (refunded >= paid) return 'refunded' as const;
  if (refunded > 0) return 'partially_refunded' as const;
  return current;
}

export function validRefundAmount(paid: number, refunded: number, pending: number, amount: number) {
  return Number.isInteger(amount) && amount > 0 && amount <= paid - refunded - pending;
}

export type PricedItem = { productId: string; unitPrice: number; quantity: number };

export function orderTotals(items: readonly PricedItem[], shippingFee: number, freeShippingThreshold: number) {
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const shipping = shippingFee > 0 && (freeShippingThreshold <= 0 || subtotal < freeShippingThreshold)
    ? shippingFee
    : 0;
  return { subtotal, shipping, discount: 0, total: subtotal + shipping };
}

export function normalizeCheckoutItems(items: readonly { productId: string; variantId?: string; quantity: number }[]) {
  const quantities = new Map<string, number>();
  for (const item of items) {
    const productId = String(item.productId || '');
    const variantId = item.variantId ? String(item.variantId) : '';
    const quantity = Number(item.quantity);
    if (!/^[a-f0-9]{32}$/.test(productId) || (variantId && !/^[a-f0-9]{32}$/.test(variantId)) || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) return null;
    const key = `${productId}:${variantId}`;
    const combined = (quantities.get(key) ?? 0) + quantity;
    if (combined > 99) return null;
    quantities.set(key, combined);
  }
  if (!quantities.size || quantities.size > 50) return null;
  return [...quantities].map(([key, quantity]) => {
    const [productId, variantId] = key.split(':');
    return variantId ? { productId, variantId, quantity } : { productId, quantity };
  });
}

export function legacyOrderStatus(status: OrderStatus) {
  if (status === 'pending_payment') return 'pending';
  if (status === 'partially_refunded') return 'paid';
  return status;
}
