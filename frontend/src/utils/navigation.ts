import { useNavigate } from 'react-router-dom';

type BackOrFallbackOptions = {
  preferFallback?: boolean;
};

export function useBackOrFallback(fallbackRoute: string, options: BackOrFallbackOptions = {}) {
  const navigate = useNavigate();

  return () => {
    const historyState = typeof window !== 'undefined' ? window.history.state : null;
    const idx = typeof historyState?.idx === 'number' ? historyState.idx : 0;

    if (!options.preferFallback && idx > 0) {
      navigate(-1);
      return;
    }

    navigate(fallbackRoute);
  };
}
