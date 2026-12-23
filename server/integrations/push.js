// Push delivery adapter. Integration-ready: plug in Web Push (VAPID), APNs and FCM here.
// Until credentials are configured the adapter reports `configured: false` and the admin
// dashboard shows a setup state; in-app + WebSocket delivery still works.
export const pushProvider = {
  name: process.env.FCM_SERVER_KEY ? 'fcm' : 'none',
  configured: !!(process.env.FCM_SERVER_KEY || process.env.VAPID_PRIVATE_KEY),
  async send(db, userId, notification) {
    if (!this.configured) return { skipped: 'push_not_configured' };
    const subs = db.prepare('SELECT platform, token FROM push_subscriptions WHERE user_id=?').all(userId);
    // Provider SDK calls go here (web-push.sendNotification / FCM HTTP v1 / APNs HTTP/2).
    // Deliberately not faked: without a provider SDK wired in, nothing is sent.
    return { pending_provider_sdk: subs.length, notification: notification.id };
  },
};
