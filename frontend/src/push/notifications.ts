import { deleteToken, getToken, type Messaging } from 'firebase/messaging';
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

// In ce stare sunt notificarile pe acest browser.
// 'on' doar daca serverul a primit chiar acum token-ul curent, nu doar pentru ca l-am salvat candva.
export async function pushStatus(): Promise<PushStatus> {
  if (!('serviceWorker' in navigator) || !('Notification' in window)) return 'unsupported';
  if (!(await getMessagingIfSupported())) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  return (await syncPushToken()) ? 'on' : 'off';
}

async function currentToken(messaging: Messaging) {
  // daca worker-ul e deja inregistrat, register() il intoarce pe cel existent
  const registration = await navigator.serviceWorker.register(WORKER_URL);
  return getToken(messaging, { vapidKey: VAPID_KEY, serviceWorkerRegistration: registration });
}

// La pornirea aplicatiei (logat) si cand se deschid setarile: Firebase schimba token-ul din cand
// in cand, iar serverul il sterge daca a devenit invalid. Trimitem din nou token-ul curent ca
// serverul sa aiba mereu unul valid. Intoarce true daca serverul l-a primit.
// Nu arunca erori: la urmatoarea pornire incercam iar.
export async function syncPushToken(): Promise<boolean> {
  const saved = savedToken();
  if (!saved || !('Notification' in window) || Notification.permission !== 'granted') return false;
  try {
    const messaging = await getMessagingIfSupported();
    if (!messaging) return false;
    const token = await currentToken(messaging);
    await registerPushToken(token); // acelasi token de doua ori nu se dubleaza pe server
    if (token !== saved) {
      saveToken(token);
      await unregisterPushToken(saved).catch(() => {
        // nu e grav: serverul il sterge singur cand Firebase il respinge
      });
    }
    return true;
  } catch {
    // fara retea sau Firebase indisponibil
    return false;
  }
}

// Porneste notificarile: cere voie, ia token-ul de la Firebase si il da serverului.
// Intoarce starea noua ('denied' daca omul a refuzat).
export async function enablePush(): Promise<PushStatus> {
  const messaging = await getMessagingIfSupported();
  if (!messaging) return 'unsupported';

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return permission === 'denied' ? 'denied' : 'off';

  const token = await currentToken(messaging);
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