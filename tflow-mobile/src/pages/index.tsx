import { history } from '@@/exports';
import { useEffect } from 'react';
import { isLoggedIn } from '@/services/auth';
import { redirectToLogin } from '@/services/request';

export default function IndexPage() {
  useEffect(() => {
    (async () => {
      const loggedIn = await isLoggedIn();
      if (loggedIn) {
        history.replace('/workbench');
      } else {
        redirectToLogin();
      }
    })();
  }, []);

  return null;
}
