const { prisma } = require('../prisma/client');

async function listNotifications(userId) {
  const notifications = await prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  });

  return notifications;
}

async function listAllNotifications() {
  return prisma.notification.findMany({
    include: { user: true },
    orderBy: { createdAt: 'desc' },
  });
}

async function markNotificationRead(id, userId) {
  return prisma.notification.updateMany({
    where: { id, userId },
    data: { isRead: true },
  });
}

async function createNotification(input) {
  return prisma.notification.create({
    data: {
      userId: input.userId,
      type: input.type,
      title: input.title,
      message: input.message,
    },
  });
}

async function createNotificationsForEmails(input) {
  const { recipientEmails, type, title, message } = input;
  const normalizedEmails = Array.from(
    new Set((recipientEmails || []).map((email) => String(email).trim().toLowerCase()).filter(Boolean))
  );

  if (normalizedEmails.length === 0) {
    const err = new Error('At least one valid recipient email is required');
    err.statusCode = 400;
    throw err;
  }

  const users = await prisma.user.findMany({
    where: {
      OR: normalizedEmails.map((email) => ({
        email: { equals: email, mode: 'insensitive' },
      })),
    },
    select: { id: true, email: true },
  });

  if (users.length === 0) {
    const err = new Error('No recipients found for provided emails');
    err.statusCode = 400;
    throw err;
  }

  const foundEmailSet = new Set(users.map((u) => String(u.email).toLowerCase()));
  const missingEmails = normalizedEmails.filter((email) => !foundEmailSet.has(email));
  if (missingEmails.length > 0) {
    const err = new Error(`Unknown recipient emails: ${missingEmails.join(', ')}`);
    err.statusCode = 400;
    throw err;
  }

  await prisma.notification.createMany({
    data: users.map((u) => ({
      userId: u.id,
      type,
      title,
      message,
    })),
  });

  return { createdCount: users.length, recipients: users.map((u) => u.email) };
}

async function createNotificationsForAudience(input) {
  const { recipientType, type, title, message } = input;

  const audienceWhere = (() => {
    switch (recipientType) {
      case 'investors':
        return { roles: { some: { role: 'INVESTOR' } } };
      case 'porteurs':
        return { roles: { some: { role: 'PORTEUR' } } };
      case 'pending_kyc':
        return { kycProfile: { is: { status: 'PENDING' } } };
      case 'active':
        return { accountStatus: 'ACTIVE' };
      case 'all':
      default:
        return {};
    }
  })();

  const users = await prisma.user.findMany({
    where: audienceWhere,
    select: { id: true, email: true },
  });

  if (users.length === 0) {
    const err = new Error('No recipients found for provided audience');
    err.statusCode = 400;
    throw err;
  }

  await prisma.notification.createMany({
    data: users.map((u) => ({
      userId: u.id,
      type,
      title,
      message,
    })),
  });

  return {
    createdCount: users.length,
    recipients: users.map((u) => u.email),
    recipientType,
  };
}

async function deleteNotification(id, userId, isAdmin = false) {
  if (isAdmin) {
    return prisma.notification.delete({ where: { id } });
  }

  const result = await prisma.notification.deleteMany({
    where: { id, userId },
  });

  if (result.count === 0) {
    const err = new Error('Notification not found');
    err.statusCode = 404;
    throw err;
  }

  return { id, deleted: true };
}

module.exports = {
  listNotifications,
  listAllNotifications,
  markNotificationRead,
  createNotification,
  createNotificationsForEmails,
  createNotificationsForAudience,
  deleteNotification,
};
