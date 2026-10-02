import { randomHex } from '../../security.ts';
import type { AppEnv } from '../../types.ts';

type Bindings = AppEnv['Bindings'];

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
  requestRefund(input: { paymentId: string; refundId: string; amount: number; reason: string }): Promise<{
    accepted: boolean;
    completed?: boolean;
    providerRefundId?: string;
    errorCode?: string;
  }>;
};

export class PaymentProviderError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, status: number, message: string) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

type TossPayment = {
  paymentKey: string;
  orderId: string;
  status: string;
  totalAmount: number;
  method?: string;
  receipt?: { url?: string } | null;
  cancels?: Array<{ transactionKey?: string; cancelStatus?: string; cancelAmount?: number }> | null;
};

function tossSecret(env: Bindings, environment: 'test' | 'live') {
  return environment === 'live' ? env.TOSS_PAYMENTS_LIVE_SECRET_KEY : env.TOSS_PAYMENTS_TEST_SECRET_KEY;
}

async function tossApi(env: Bindings, environment: 'test' | 'live', path: string, init: RequestInit) {
  const secret = tossSecret(env, environment);
  if (!secret) throw new PaymentProviderError('secret_not_configured', 503, '토스페이먼츠 Secret이 설정되지 않았습니다.');
  const response = await fetch(`https://api.tosspayments.com${path}`, {
    ...init,
    headers: {
      Authorization: `Basic ${btoa(`${secret}:`)}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });
  const body = await response.json().catch(() => ({})) as TossPayment & { code?: string; message?: string };
  if (!response.ok) throw new PaymentProviderError(body.code || 'provider_error', response.status, body.message || '토스페이먼츠 요청에 실패했습니다.');
  return body;
}

export async function confirmTossPaymentApi(env: Bindings, environment: 'test' | 'live', input: { paymentKey: string; orderId: string; amount: number }) {
  return tossApi(env, environment, '/v1/payments/confirm', { method: 'POST', body: JSON.stringify(input) });
}

export async function getTossPaymentApi(env: Bindings, environment: 'test' | 'live', paymentKey: string) {
  return tossApi(env, environment, `/v1/payments/${encodeURIComponent(paymentKey)}`, { method: 'GET' });
}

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

const manualProvider: PaymentProvider = {
  id: 'manual',
  async createIntent(input) {
    return {
      provider: 'manual',
      providerPaymentId: `bank_${input.orderId}`,
      amount: input.amount,
      currency: input.currency,
    };
  },
  async requestRefund() {
    // 계좌 환불은 관리자 확인이 필요한 수동 처리다.
    return { accepted: true };
  },
};

function tossProvider(env: Bindings, environment: 'test' | 'live'): PaymentProvider {
  return {
    id: 'toss_payments_v2',
    async createIntent(input) {
      return {
        provider: 'toss_payments_v2',
        providerPaymentId: `pending_${input.orderId}`,
        amount: input.amount,
        currency: input.currency,
        checkoutUrl: `/shop/payments/toss/${input.orderId}`,
      };
    },
    async requestRefund(input) {
      try {
        const payment = await tossApi(env, environment, `/v1/payments/${encodeURIComponent(input.paymentId)}/cancel`, {
          method: 'POST',
          headers: { 'Idempotency-Key': input.refundId },
          body: JSON.stringify({ cancelReason: input.reason, cancelAmount: input.amount }),
        });
        const cancel = payment.cancels?.at(-1);
        return {
          accepted: true,
          completed: cancel?.cancelStatus === 'DONE',
          providerRefundId: cancel?.transactionKey,
        };
      } catch (error) {
        if (error instanceof PaymentProviderError) return { accepted: false, errorCode: error.code };
        throw error;
      }
    },
  };
}

export function paymentProvider(id: string, env?: Bindings, environment: 'test' | 'live' = 'test'): PaymentProvider {
  if (id === webhookProvider.id) return webhookProvider;
  if (id === manualProvider.id) return manualProvider;
  if (id === 'toss_payments_v2' && env) return tossProvider(env, environment);
  throw new PaymentProviderError('unsupported_provider', 400, '지원하지 않는 결제 Provider입니다.');
}
