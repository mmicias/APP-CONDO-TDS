import { useNavigate } from 'react-router-dom';

export function useBackOrFallback(fallbackRoute: string) {
  const navigate = useNavigate();

  return () => {
    const historyState = typeof window !== 'undefined' ? window.history.state : null;
    const idx = typeof historyState?.idx === 'number' ? historyState.idx : 0;

    if (idx > 0) {
      navigate(-1);
      return;
    }

    navigate(fallbackRoute);
  };
}
