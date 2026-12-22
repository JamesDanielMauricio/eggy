import { useEffect, useState } from 'react';
import { getTodayLocal } from './periods';

// Today's date, kept right in an app that stays open past midnight. It looks
// again every minute and whenever the app comes back to the screen, so a card
// added first thing in the morning isn't dated yesterday.
export function useToday() {
  const [today, setToday] = useState(getTodayLocal);
  useEffect(() => {
    const look = () => setToday(getTodayLocal());
    const timer = setInterval(look, 60_000);
    document.addEventListener('visibilitychange', look);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', look);
    };
  }, []);
  return today;
}
