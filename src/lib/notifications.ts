export type NotificationStatus = 'supported-granted' | 'supported-denied' | 'supported-default' | 'unsupported';

export function getNotificationStatus(): NotificationStatus {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'granted') return 'supported-granted';
  if (Notification.permission === 'denied') return 'supported-denied';
  return 'supported-default';
}

export async function requestNotificationPermission(): Promise<NotificationStatus> {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  try {
    const result = await Notification.requestPermission();
    if (result === 'granted') return 'supported-granted';
    if (result === 'denied') return 'supported-denied';
    return 'supported-default';
  } catch {
    return getNotificationStatus();
  }
}

export function showBrowserNotification(title: string, body: string, tag?: string): boolean {
  if (getNotificationStatus() !== 'supported-granted') return false;
  try {
    new Notification(title, {
      body,
      tag,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
    });
    return true;
  } catch {
    return false;
  }
}
