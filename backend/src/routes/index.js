const express = require('express');
const { healthRouter } = require('./health');
const { authRouter } = require('./auth');
const { projectRouter } = require('./projects');
const { investmentRouter } = require('./investments');
const { paymentRouter } = require('./payments');
const { kycRouter } = require('./kyc');
const { walletRouter } = require('./wallets');
const { notificationRouter } = require('./notifications');
const { adminRouter } = require('./admin');
const { usersRouter } = require('./users');

const router = express.Router();

router.use('/health', healthRouter);
router.use('/auth', authRouter);
router.use('/projects', projectRouter);
router.use('/investments', investmentRouter);
router.use('/payments', paymentRouter);
router.use('/', paymentRouter);
router.use('/kyc', kycRouter);
router.use('/wallets', walletRouter);
router.use('/notifications', notificationRouter);
router.use('/admin', adminRouter);
router.use('/users', usersRouter);

module.exports = { apiRouter: router };
