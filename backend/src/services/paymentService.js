const Stripe = require('stripe');
const { env } = require('../config/env');

const stripe = new Stripe(env.STRIPE_SECRET_KEY, {
  apiVersion: '2023-10-16',
});

async function createPaymentIntent({ amount, currency, metadata }) {
  const intent = await stripe.paymentIntents.create({
    amount,
    currency,
    metadata,
    automatic_payment_methods: { enabled: true },
  });

  return intent;
}

module.exports = {
  stripe,
  createPaymentIntent,
};
