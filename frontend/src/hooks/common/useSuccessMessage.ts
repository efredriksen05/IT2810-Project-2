import { useEffect, useState } from "react";

// Displays success messages and automatically clears them after 6 seconds
export function useSuccessMessage() {
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    if (!successMessage) return;

    const timer = window.setTimeout(() => {
      setSuccessMessage("");
    }, 6000);

    return () => window.clearTimeout(timer);
  }, [successMessage]);

  return {
    successMessage,
    setSuccessMessage,
  };
}
