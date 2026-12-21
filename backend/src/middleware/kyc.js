const { prisma } = require('../prisma/client');
const { asyncHandler } = require('../utils/asyncHandler');

const requireKycApproved = asyncHandler(async (req, res, next) => {
  const userId = req.user?.id;
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  // Allow ADMIN_SUPER and PORTEUR to bypass KYC check
  if (req.user?.roles && (
    Array.isArray(req.user.roles)
      ? req.user.roles.includes('ADMIN_SUPER') || req.user.roles.includes('PORTEUR')
      : req.user.roles === 'ADMIN_SUPER' || req.user.roles === 'PORTEUR'
  )) {
    return next();
  }

  const kyc = await prisma.kycProfile.findUnique({ where: { userId } });
  if (!kyc || kyc.status !== 'APPROVED') {
    return res.status(403).json({ error: 'KYC approval required' });
  }

  return next();
});

module.exports = { requireKycApproved };
