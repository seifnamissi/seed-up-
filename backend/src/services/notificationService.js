const { prisma } = require('../prisma/client');

async function listNotifications(userId) {
  return prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  });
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
  const { recipientEmails, type, title, message, fallbackUserId } = input;
  const users = await prisma.user.findMany({
    where: { email: { in: recipientEmails } },
    select: { id: true, email: true },
  });

  if (users.length === 0 && fallbackUserId) {
    const created = await prisma.notification.create({
      data: {
        userId: fallbackUserId,
        type,
        title,
        message,
      },
    });
    return { createdCount: 1, recipients: ['admin'], fallback: true, notificationId: created.id };
  }

  if (users.length === 0) {
    const err = new Error('No recipients found for provided emails');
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

async function deleteNotification(id) {
  return prisma.notification.delete({ where: { id } });
}

module.exports = {
  listNotifications,
  listAllNotifications,
  markNotificationRead,
  createNotification,
  createNotificationsForEmails,
  deleteNotification,
};
