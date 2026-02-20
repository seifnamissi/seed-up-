const { prisma } = require('../prisma/client');

async function submitKyc({ userId, documents }) {
  const kyc = await prisma.kycProfile.upsert({
    where: { userId },
    update: { status: 'PENDING' },
    create: { userId, status: 'PENDING' },
  });

  if (documents?.length) {
    await prisma.kycDocument.createMany({
      data: documents.map((doc) => ({
        kycProfileId: kyc.id,
        type: doc.type,
        url: doc.url,
        fileName: doc.fileName,
        mimeType: doc.mimeType,
        size: doc.size,
        uploadedBy: userId,
      })),
      skipDuplicates: true,
    });
  }

  return prisma.kycProfile.findUnique({
    where: { id: kyc.id },
    include: { documents: true },
  });
}

async function approveKyc(userId, adminId) {
  const profile = await prisma.kycProfile.update({
    where: { userId },
    data: {
      status: 'APPROVED',
      validatedBy: adminId,
      validatedAt: new Date(),
    },
  });

  await prisma.adminActionLog.create({
    data: {
      adminId,
      actionType: 'KYC_APPROVE',
      targetEntity: 'User',
      targetId: userId,
      details: { status: 'APPROVED' },
    },
  });

  return profile;
}

async function rejectKyc(userId, adminId, reason) {
  const profile = await prisma.kycProfile.update({
    where: { userId },
    data: {
      status: 'REJECTED',
      validatedBy: adminId,
      validatedAt: new Date(),
      rejectionReason: reason || null,
    },
  });

  await prisma.adminActionLog.create({
    data: {
      adminId,
      actionType: 'KYC_REJECT',
      targetEntity: 'User',
      targetId: userId,
      details: { status: 'REJECTED', reason },
    },
  });

  return profile;
}

module.exports = {
  submitKyc,
  approveKyc,
  rejectKyc,
};
