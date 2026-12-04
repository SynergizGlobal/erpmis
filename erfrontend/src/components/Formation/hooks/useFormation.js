import { useEffect, useState, useCallback } from "react";
import { getFormationData } from "../services/formationService";

export function useFormation(projectId) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(() => {
    // Don't fire until the caller has resolved a project. On first render
    // projectId is null (ExecutionStripChart derives it from the URL in an
    // effect); without this guard we'd fire a wasted no-param /api/p02 that
    // cold-queries the default project on every mount and piles onto the
    // shared DB alongside the real request.
    if (!projectId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    getFormationData(projectId)
      .then((d) => setData(d))
      .catch((err) => {
        // Show the REAL failure instead of guessing. This is what actually
        // tells you what's wrong without opening devtools:
        //  - err.response present  -> request reached the server, got a
        //    non-2xx status (404 = wrong path / controller not registered,
        //    500 = your Java code threw - check the Spring Boot console
        //    for the stack trace, it'll have the real cause)
        //  - err.response absent, err.request present -> request never
        //    got a response at all: almost always CORS (different origin
        //    from your React dev server) or the backend isn't running/
        //    listening on the port your API_BASE_URL points at
        let msg;
        if (err.response) {
          msg = `Server responded with ${err.response.status} ${err.response.statusText || ""} for ${err.config?.url}. ` +
            (err.response.data ? JSON.stringify(err.response.data).slice(0, 300) : "Check the Spring Boot console for the stack trace.");
        } else if (err.request) {
          msg = `No response received from ${err.config?.url || "the API"}. This is almost always CORS (check the browser console for a red CORS error) or the backend not running at that URL.`;
        } else {
          msg = err.message || String(err);
        }
        setError(msg);
      })
      .finally(() => setLoading(false));
  }, [projectId]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, error, loading, reload };
}
