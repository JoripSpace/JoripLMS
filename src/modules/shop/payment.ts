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
  requestRefund(input: { paymentId: string; refundId: string; amount: number; reason: string; isFullRefund?: boolean }): Promise<{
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

type NicePayResponse = Record<string, string | undefined>;

function nicePayMerchantKey(env: Bindings, environment: 'test' | 'live') {
  return environment === 'live' ? env.NICEPAY_LIVE_MERCHANT_KEY : env.NICEPAY_TEST_MERCHANT_KEY;
}

export function createNicePayEdiDate() {
  return new Date(Date.now() + 9 * 60 * 60_000).toISOString().replace(/\D/g, '').slice(0, 14);
}

async function nicePaySign(value: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function sameSignature(expected: string, actual: string) {
  if (!/^[a-f0-9]{64}$/i.test(actual)) return false;
  actual = actual.toLowerCase();
  let difference = expected.length ^ actual.length;
  for (let index = 0; index < expected.length; index += 1) difference |= expected.charCodeAt(index) ^ (actual.charCodeAt(index) || 0);
  return difference === 0;
}

function utf8Prefix(value: string, maxBytes: number) {
  const encoder = new TextEncoder();
  let result = '';
  for (const character of value) {
    if (encoder.encode(result + character).length > maxBytes) break;
    result += character;
  }
  return result;
}

async function nicePayPost(url: string, fields: Record<string, string>) {
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
      body: new URLSearchParams(fields),
    });
  } catch {
    throw new PaymentProviderError('provider_unavailable', 502, '나이스페이 요청에 실패했습니다.');
  }
  const body = await response.json().catch(() => null) as NicePayResponse | null;
  if (!response.ok || !body) throw new PaymentProviderError('provider_error', 502, '나이스페이 응답을 확인하지 못했습니다.');
  return body;
}

export async function createNicePayCheckoutSignature(env: Bindings, environment: 'test' | 'live', ediDate: string, merchantId: string, amount: string) {
  const merchantKey = nicePayMerchantKey(env, environment);
  if (!merchantKey) throw new PaymentProviderError('secret_not_configured', 503, '나이스페이 Merchant Key가 설정되지 않았습니다.');
  return nicePaySign(`${ediDate}${merchantId}${amount}${merchantKey}`);
}

export async function verifyNicePayAuthResult(env: Bindings, environment: 'test' | 'live', input: { authToken: string; merchantId: string; amount: string; signature: string }) {
  const merchantKey = nicePayMerchantKey(env, environment);
  if (!merchantKey) throw new PaymentProviderError('secret_not_configured', 503, '나이스페이 Merchant Key가 설정되지 않았습니다.');
  return sameSignature(await nicePaySign(`${input.authToken}${input.merchantId}${input.amount}${merchantKey}`), input.signature);
}

export async function verifyNicePayApprovalSignature(env: Bindings, environment: 'test' | 'live', input: { transactionId: string; merchantId: string; amount: string; signature: string }) {
  const merchantKey = nicePayMerchantKey(env, environment);
  if (!merchantKey) throw new PaymentProviderError('secret_not_configured', 503, '나이스페이 Merchant Key가 설정되지 않았습니다.');
  return sameSignature(await nicePaySign(`${input.transactionId}${input.merchantId}${input.amount}${merchantKey}`), input.signature);
}

export function isNicePayApiEndpoint(value: string, path: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:'
      && !url.port && !url.username && !url.password && !url.search && !url.hash
      && ['dc1-api.nicepay.co.kr', 'dc2-api.nicepay.co.kr', 'webapi.nicepay.co.kr'].includes(url.hostname)
      && url.pathname === path;
  } catch {
    return false;
  }
}

export async function approveNicePayAuthorization(env: Bindings, environment: 'test' | 'live', input: {
  endpoint: string; transactionId: string; authToken: string; merchantId: string; amount: string;
}) {
  const merchantKey = nicePayMerchantKey(env, environment);
  if (!merchantKey) throw new PaymentProviderError('secret_not_configured', 503, '나이스페이 Merchant Key가 설정되지 않았습니다.');
  if (!isNicePayApiEndpoint(input.endpoint, '/webapi/pay_process.jsp')) throw new PaymentProviderError('invalid_provider_endpoint', 400, '나이스페이 승인 주소를 확인할 수 없습니다.');
  const ediDate = createNicePayEdiDate();
  return nicePayPost(input.endpoint, {
    TID: input.transactionId,
    AuthToken: input.authToken,
    MID: input.merchantId,
    Amt: input.amount,
    EdiDate: ediDate,
    SignData: await nicePaySign(`${input.authToken}${input.merchantId}${input.amount}${ediDate}${merchantKey}`),
    CharSet: 'utf-8',
    EdiType: 'JSON',
  });
}

export async function cancelNicePayAuthorization(env: Bindings, environment: 'test' | 'live', input: {
  endpoint: string; transactionId: string; authToken: string; merchantId: string; amount: string;
}) {
  const merchantKey = nicePayMerchantKey(env, environment);
  if (!merchantKey || !isNicePayApiEndpoint(input.endpoint, '/webapi/cancel_process.jsp')) return false;
  const ediDate = createNicePayEdiDate();
  try {
    const result = await nicePayPost(input.endpoint, {
      TID: input.transactionId,
      AuthToken: input.authToken,
      MID: input.merchantId,
      Amt: input.amount,
      EdiDate: ediDate,
      NetCancel: '1',
      SignData: await nicePaySign(`${input.authToken}${input.merchantId}${input.amount}${ediDate}${merchantKey}`),
      CharSet: 'utf-8',
      EdiType: 'JSON',
    });
    return result.ResultCode === '2001';
  } catch {
    return false;
  }
}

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

function nicePayProvider(env: Bindings, environment: 'test' | 'live', merchantId: string): PaymentProvider {
  return {
    id: 'nicepay',
    async createIntent(input) {
      return {
        provider: 'nicepay',
        providerPaymentId: `pending_${input.orderId}`,
        amount: input.amount,
        currency: input.currency,
        checkoutUrl: `/shop/payments/nicepay/${input.orderId}`,
      };
    },
    async requestRefund(input) {
      const merchantKey = nicePayMerchantKey(env, environment);
      if (!merchantKey || !merchantId) return { accepted: false, errorCode: 'provider_not_configured' };
      try {
        const amount = String(input.amount);
        const ediDate = createNicePayEdiDate();
        const result = await nicePayPost('https://pg-api.nicepay.co.kr/webapi/cancel_process.jsp', {
          TID: input.paymentId,
          MID: merchantId,
          Moid: input.refundId,
          CancelAmt: amount,
          CancelMsg: utf8Prefix(input.reason, 100),
          PartialCancelCode: input.isFullRefund ? '0' : '1',
          EdiDate: ediDate,
          SignData: await nicePaySign(`${merchantId}${amount}${ediDate}${merchantKey}`),
          CharSet: 'utf-8',
          EdiType: 'JSON',
        });
        const signature = result.Signature || '';
        if (result.TID !== input.paymentId || result.MID !== merchantId
          || Number(result.CancelAmt) !== input.amount
          || !sameSignature(await nicePaySign(`${result.TID}${result.MID}${result.CancelAmt}${merchantKey}`), signature)) {
          return { accepted: false, errorCode: 'invalid_provider_response' };
        }
        const completed = result.ResultCode === '2001' || result.ResultCode === '2211';
        return completed
          ? { accepted: true, completed: true, providerRefundId: result.CancelNum || input.refundId }
          : { accepted: false, errorCode: result.ResultCode || 'provider_rejected' };
      } catch (error) {
        if (error instanceof PaymentProviderError) return { accepted: false, errorCode: error.code };
        return { accepted: false, errorCode: 'provider_unavailable' };
      }
    },
  };
}

export function paymentProvider(id: string, env?: Bindings, environment: 'test' | 'live' = 'test', config?: { merchantId?: string }): PaymentProvider {
  if (id === webhookProvider.id) return webhookProvider;
  if (id === manualProvider.id) return manualProvider;
  if (id === 'toss_payments_v2' && env) return tossProvider(env, environment);
  if (id === 'nicepay' && env) return nicePayProvider(env, environment, config?.merchantId ?? '');
  throw new PaymentProviderError('unsupported_provider', 400, '지원하지 않는 결제 Provider입니다.');
}
