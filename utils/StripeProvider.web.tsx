import * as React from 'react';

export const StripeProvider = ({ children }: { children: React.ReactNode }) => {
    return <>{children}</>;
};

export const useStripe = () => {
    return {
        initPaymentSheet: async () => ({ error: { message: 'Stripe is not supported on web in this implementation' } }),
        presentPaymentSheet: async () => ({ error: { message: 'Stripe is not supported on web in this implementation' } }),
    };
};
