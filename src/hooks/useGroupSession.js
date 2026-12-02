import { useCallback, useEffect, useState } from "react";

const POLL_MS = 2000;
const pidKey = (code) => `dailymeal:pid:${code}`;

export async function groupFetch(path, { method = "GET", body } = {}) {
  const response = await fetch(`${import.meta.env.BASE_URL}api/group/${path}`, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = {};
  try {
    data = await response.json();
  } catch {
    // empty or non-JSON body: handled below through response.ok
  }
  if (!response.ok) throw new Error(data.error || `Erreur ${response.status}`);
  return data;
}

export function rememberParticipant(code, participantId) {
  sessionStorage.setItem(pidKey(code), participantId);
}

/**
 * Polls one group session every 2 s and exposes the actions of the flow.
 * `clockOffset` lets the UI show a chrono based on the server clock, so every screen agrees.
 */
export function useGroupSession(code) {
  const [session, setSession] = useState(null);
  const [error, setError] = useState(null);
  const [missing, setMissing] = useState(false);
  const [pid, setPid] = useState(() => sessionStorage.getItem(pidKey(code)));
  const [clockOffset, setClockOffset] = useState(0);

  const refresh = useCallback(async () => {
    try {
      const query = pid ? `?pid=${encodeURIComponent(pid)}` : "";
      const data = await groupFetch(`sessions/${code}${query}`);
      setClockOffset(data.serverNow - Date.now());
      setSession(data);
      setMissing(false);
      setError(null);
      return data;
    } catch (e) {
      if (e.message === "Session introuvable") setMissing(true);
      else setError(e.message);
      return null;
    }
  }, [code, pid]);

  useEffect(() => {
    let timer;
    let cancelled = false;
    async function tick() {
      await refresh();
      if (!cancelled) timer = setTimeout(tick, POLL_MS);
    }
    tick();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [refresh]);

  const run = useCallback(
    async (path, body) => {
      const data = await groupFetch(`sessions/${code}/${path}`, { method: "POST", body: { pid, ...body } });
      await refresh();
      return data;
    },
    [code, pid, refresh],
  );

  const join = useCallback(
    async (name) => {
      const data = await groupFetch(`sessions/${code}/join`, { method: "POST", body: { name } });
      rememberParticipant(code, data.participantId);
      setPid(data.participantId);
    },
    [code],
  );

  return {
    session,
    error,
    missing,
    pid,
    clockOffset,
    join,
    setCriteria: (criteria) => run("criteria", criteria),
    submitVotes: (votes) => run("votes", votes),
    close: () => run("close", {}),
    submitSurvey: (survey) => run("survey", survey),
  };
}
