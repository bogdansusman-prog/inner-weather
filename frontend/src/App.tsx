import { useEffect, useState } from 'react';
import { syncPushToken } from './push/notifications';
import Intro from './features/intro/Intro';
//import Home from './features/home/Home';
import { getToken } from './api/client';
//import { logout } from './api/auth';
import Shell from './features/shell/Shell';
import { logout } from './api/auth';

export default function App() {
  // esti logat daca ai un token salvat
  const [loggedIn, setLoggedIn] = useState(() => getToken() !== null);

  // serverul primeste token-ul de notificari curent al acestui browser
  useEffect(() => {
    if (loggedIn) void syncPushToken();
  }, [loggedIn]);

  if (loggedIn) {
    return (
        <Shell
        onLogout={async () => {
          await logout();
          setLoggedIn(false);
        }}
      />
    );
  }

  return <Intro onLoggedIn={() => setLoggedIn(true)} />;
}