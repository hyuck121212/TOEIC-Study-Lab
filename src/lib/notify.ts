import { Capacitor } from '@capacitor/core';
let timer = 0;
/** 매일 알림. Android는 로컬 알림, 웹은 페이지가 열려 있는 동안만 동작한다. */
export async function scheduleReminder(t: string): Promise<string> {
  const body = '오늘의 단어 복습과 문제 풀이가 기다리고 있습니다.', [hour, minute] = t.split(':').map(Number);
  if (Capacitor.isNativePlatform()) {
    const { LocalNotifications: L } = await import('@capacitor/local-notifications'); await L.cancel({ notifications: [{ id: 1 }] }).catch(() => {}); if (!t) return '알림을 껐습니다.';
    if ((await L.requestPermissions()).display !== 'granted') return '알림 권한이 없어 켜지 못했습니다.';
    await L.schedule({ notifications: [{ id: 1, title: 'TOEIC Study Lab', body, schedule: { on: { hour, minute }, allowWhileIdle: true } }] }); return `매일 ${t}에 알려 드립니다.`;
  }
  clearTimeout(timer); if (!t) return '알림을 껐습니다.'; if (!('Notification' in window)) return '이 브라우저는 알림을 지원하지 않습니다.'; if (Notification.permission !== 'granted' && await Notification.requestPermission() !== 'granted') return '알림 권한이 없어 켜지 못했습니다.';
  const d = new Date(); d.setHours(hour, minute, 0, 0); if (+d <= Date.now()) d.setDate(d.getDate() + 1); timer = window.setTimeout(() => { navigator.serviceWorker?.getRegistration().then(r => { if (r) r.showNotification('TOEIC Study Lab', { body, icon: 'icons/icon-192.png' }); else new Notification('TOEIC Study Lab', { body }); }); scheduleReminder(t); }, +d - Date.now()); return `${t}에 알려 드립니다. 이 페이지가 열려 있어야 합니다.`;
}
