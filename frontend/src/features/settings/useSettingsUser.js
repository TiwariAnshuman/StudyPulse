import { useEffect, useState } from "react";

import { useAuth } from "../../app/useAuth";

export function useSettingsUser() {
  const { refreshUser } = useAuth();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    refreshUser()
      .then((currentUser) => {
        if (active) setUser(currentUser);
      })
      .catch((loadError) => {
        if (active) {
          setError(loadError.message || "Unable to load your settings.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshUser]);

  return { user, loading, error };
}
