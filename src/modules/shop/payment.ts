import { randomHex } from '../../security.ts';

export type PaymentIntent = {
  provider: string;
  providerPaymentId: string;
  amount: number;
  currency: string;
  checkoutUrl?: string;
};

export type PaymentProvider = {
  id: string;
  createIntent(input: { orderId: string; orderNumber: string; amount: number; currency: string }): Promise<PaymentIntent>;
  requestRefund(input: { paymentId: string; refundId: string; amount: number; reason: string }): Promise<{ accepted: boolean }>;
};

const webhookProvider: PaymentProvider = {
  id: 'webhook',
  async createIntent(input) {
    return {
      provider: 'webhook',
      providerPaymentId: `pay_${randomHex(12)}`,
      amount: input.amount,
      currency: input.currency,
    };
  },
  async requestRefund() {
    return { accepted: true };
  },
};

export function paymentProvider(id: string): PaymentProvider {
  // 실제 PG는 이 레지스트리에 추가한다. 주문 서비스는 provider 구현을 직접 알지 않는다.
  if (id === webhookProvider.id) return webhookProvider;
  return webhookProvider;
}
