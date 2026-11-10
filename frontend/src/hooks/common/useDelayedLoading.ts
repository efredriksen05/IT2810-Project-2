import { useEffect, useState } from "react";

//Handles delayed loading indicator
export function useDelayedLoading(loading: boolean, delay = 300) {
  const [delayedLoading, setDelayedLoading] = useState(false);

  useEffect(() => {
    if (!loading) return;

    const timer = window.setTimeout(() => {
      setDelayedLoading(true);
    }, delay);

    return () => {
      window.clearTimeout(timer);
      setDelayedLoading(false);
    };
  }, [loading, delay]);

  return loading && delayedLoading;
}
