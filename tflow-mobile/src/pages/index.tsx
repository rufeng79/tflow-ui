import { history } from '@@/exports';
import { useEffect } from 'react';
import { isLoggedIn } from '@/services/auth';

export default function IndexPage() {
  useEffect(() => {
    history.replace(isLoggedIn() ? '/todo' : '/login');
  }, []);

  return null;
}
