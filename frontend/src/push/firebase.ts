import { initializeApp } from 'firebase/app';
import { getMessaging, isSupported, type Messaging } from 'firebase/messaging';

// Configuratia aplicatiei web din Firebase. NU e secreta: ajunge oricum in browserul oricui.
// Cheia secreta (service account) o are doar backend-ul, in FIREBASE_CREDENTIALS.
const firebaseConfig = {
  apiKey: 'AIzaSyA0FDHZ2VPwgiNY97OxcC9qiqCc159Bkd0',
  authDomain: 'inner-weather-66.firebaseapp.com',
  projectId: 'inner-weather-66',
  storageBucket: 'inner-weather-66.firebasestorage.app',
  messagingSenderId: '635123066629',
  appId: '1:635123066629:web:b43258a9837f82fed3f96c',
};

// cheia publica VAPID (Cloud Messaging -> Web Push certificates)
export const VAPID_KEY =
  'BHcDwLjccfMdb_DK53VMR_X8Y5sncfrLwI_Gu3WRzyqDj7eIIBrjrUYYTvFwlG6cJmNiUy1mYtaNEd6VimuztNw';

let messaging: Promise<Messaging | null> | null = null;

// Firebase Messaging, doar daca browserul stie notificari push (altfel null).
// Il pornim o singura data, la prima nevoie.
export function getMessagingIfSupported() {
  messaging ??= isSupported()
    .then((ok) => (ok ? getMessaging(initializeApp(firebaseConfig)) : null))
    .catch(() => null);
  return messaging;
}