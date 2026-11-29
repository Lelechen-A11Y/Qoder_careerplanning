import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { trackEvent } from '../utils/analytics';

export default function Analytics() {
  const { pathname } = useLocation();
  useEffect(() => { trackEvent('page_view', { path: pathname }); }, [pathname]);
  return null;
}
