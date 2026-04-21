import { apiClient } from './client';

interface DataWrapper<T> {
    data: T;
}

interface CheckoutSessionPayload {
    idempotencyKey: string;
    amount: number;
}

export interface CheckoutSession {
    checkoutSessionId: string;
    checkoutUrl: string;
    amount: number;
    currency: string;
}

export async function createCheckoutSession(
    payload: CheckoutSessionPayload,
): Promise<CheckoutSession> {
    const res = await apiClient<DataWrapper<CheckoutSession>>('/payment/checkout-session', {
        method: 'POST',
        body: JSON.stringify(payload),
    });

    return res.data;
}
