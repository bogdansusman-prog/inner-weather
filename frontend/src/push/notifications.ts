import { deleteToken, getToken } from 'firebase/messaging';
import { registerPushToken, unregisterPushToken } from '../api/push';
import { getMessagingIfSupported, VAPID_KEY } from './firebase';

// token-ul acestui browser, cat timp notificarile sunt pornite
const TOKEN_KEY = 'inner-weather:push-token';
// service worker-ul nostru (public/push-sw.js): afiseaza notificarile si deschide aplicatia la click
const WORKER_URL = '/push-sw.js';

export type PushStatus = 'unsupported' | 'denied' | 'off' | 'on';

function savedToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function saveToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // fara localStorage: data viitoare butonul arata din nou "pornite"
  }
}

// in ce stare sunt notificarile pe acest browser
export async function pushStatus(): Promise<PushStatus> {
  if (!('serviceWorker' in navigator) || !('Notification' in window)) return 'unsupported';
  if (!(await getMessagingIfSupported())) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  return Notification.permission === 'granted' && savedToken() ? 'on' : 'off';
}

// Porneste notificarile: cere voie, ia token-ul de la Firebase si il da serverului.
// Intoarce starea noua ('denied' daca omul a refuzat).
export async function enablePush(): Promise<PushStatus> {
  const messaging = await getMessagingIfSupported();
  if (!messaging) return 'unsupported';

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return permission === 'denied' ? 'denied' : 'off';

  const registration = await navigator.serviceWorker.register(WORKER_URL);
  const token = await getToken(messaging, { vapidKey: VAPID_KEY, serviceWorkerRegistration: registration });
  await registerPushToken(token);
  saveToken(token);
  return 'on';
}

// Opreste notificarile pe acest browser (si la logout). Nu arunca erori: macar local se opresc.
export async function disablePush() {
  const token = savedToken();
  saveToken(null);
  if (!token) return;
  try {
    await unregisterPushToken(token);
  } catch {
    // serverul nu raspunde: token-ul sters mai jos nu mai primeste oricum nimic
  }
  try {
    const messaging = await getMessagingIfSupported();
    if (messaging) await deleteToken(messaging);
  } catch {
    // nu e grav
  }
}