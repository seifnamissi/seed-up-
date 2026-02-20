const express = require('express');
const { z } = require('zod');
const { env } = require('../config/env');
const { authMiddleware } = require('../middleware/auth');
const { requireRoles } = require('../middleware/roles');
const { requireKycApproved } = require('../middleware/kyc');
const { validate } = require('../middleware/validate');
const { asyncHandler } = require('../utils/asyncHandler');
const { createPaymentIntent, stripe } = require('../services/paymentService');
const { createInvestment, confirmInvestmentByPaymentIntent, markInvestmentFailed } = require('../services/investmentService');
const { recordTransaction } = require('../services/walletService');
const { prisma } = require('../prisma/client');
const { Prisma } = require('@prisma/client');

const router = express.Router();

const createPaymentIntentSchema = z.object({
  body: z.object({
    amount: z.number().positive(),
    projectId: z.string().uuid(),
  }),
});

router.post('/create-payment-intent', authMiddleware, requireRoles('INVESTOR'), requireKycApproved, validate(createPaymentIntentSchema), asyncHandler(async (req, res) => {
  const { amount, projectId } = req.validated.body;
  const amountInCents = Math.round(amount * 100);

  const paymentIntent = await createPaymentIntent({
    amount: amountInCents,
    currency: env.STRIPE_CURRENCY,
    metadata: { projectId, userId: req.user.id },
  });

  await createInvestment({
    investorId: req.user.id,
    projectId,
    amount,
    paymentIntentId: paymentIntent.id,
  });

  res.json({ clientSecret: paymentIntent.client_secret });
}));

router.post('/webhooks/stripe', asyncHandler(async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === 'payment_intent.succeeded') {
    const intent = event.data.object;
    const investment = await confirmInvestmentByPaymentIntent(intent.id);

    if (investment) {
      const wallet = await prisma.wallet.findUnique({ where: { userId: investment.investorId } });
      if (wallet) {
        await recordTransaction(wallet.id, {
          type: 'INVESTMENT',
          amount: investment.amount,
          status: 'SUCCESS',
          reference: intent.id,
        });
      }
    }
  }

  if (event.type === 'payment_intent.payment_failed') {
    const intent = event.data.object;
    await markInvestmentFailed(intent.id);

    const wallet = await prisma.wallet.findUnique({ where: { userId: intent.metadata?.userId } });
    if (wallet) {
      await recordTransaction(wallet.id, {
        type: 'INVESTMENT',
        amount: new Prisma.Decimal(intent.amount / 100),
        status: 'FAILED',
        reference: intent.id,
      });
    }
  }

  res.json({ received: true });
}));

module.exports = { paymentRouter: router };
