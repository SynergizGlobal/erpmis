import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
export default function useIdleLogout(timeoutMinutes = 15, isActive = true) {
  const navigate = useNavigate();
  const timerRef = useRef(null);

  useEffect(() => {
    if (!isActive) {
      if (timerRef.current) clearTimeout(timerRef.current);
      return;
    }

    const timeoutMs = timeoutMinutes * 60 * 1000;

    const handleIdle = () => {
      localStorage.clear();
      navigate('/swrpmis/login', { replace: true });
    };

    const resetTimer = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(handleIdle, timeoutMs);
    };

    const activityEvents = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart'];
    activityEvents.forEach((event) => window.addEventListener(event, resetTimer));

    resetTimer(); 

    return () => {
      activityEvents.forEach((event) => window.removeEventListener(event, resetTimer));
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [timeoutMinutes, isActive, navigate]);
}