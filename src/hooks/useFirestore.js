import { useState, useCallback } from 'react';

/**
 * Generic hook to handle Firestore async operations with loading and error states.
 */
export const useFirestore = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const execute = useCallback(async (asyncFunction) => {
    setLoading(true);
    setError(null);
    try {
      const result = await asyncFunction();
      setLoading(false);
      return result;
    } catch (err) {
      console.error(err);
      setError(err.message);
      setLoading(false);
      throw err;
    }
  }, []);

  return { execute, loading, error };
};
