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

export function legacyOrderStatus(status: OrderStatus) {
  if (status === 'pending_payment') return 'pending';
  if (status === 'partially_refunded') return 'paid';
  return status;
}
