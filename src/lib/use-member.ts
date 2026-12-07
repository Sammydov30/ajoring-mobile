import { useCallback, useEffect, useState } from "react";
import { ApiError, membersApi, type MemberResponse } from "./api";
import { useAuth } from "./auth";

interface MemberState {
  profile: MemberResponse | null;
  loaded: boolean;
  error: string | null;
  reload: () => Promise<void>;
  setProfile: (p: MemberResponse) => void;
}

const LOAD_ERROR = "Could not load your profile.";

/** Loads the current user's member profile; a 404 means "no profile yet" (null, not an error). */
export function useMemberProfile(): MemberState {
  const { authFetch } = useAuth();
  const [profile, setProfile] = useState<MemberResponse | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchProfile = useCallback(async (): Promise<MemberResponse | null> => {
    try {
      return await authFetch((token) => membersApi.getMyProfile(token));
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) return null;
      throw err;
    }
  }, [authFetch]);

  const reload = useCallback(async () => {
    try {
      setProfile(await fetchProfile());
      setError(null);
    } catch {
      setError(LOAD_ERROR);
    } finally {
      setLoaded(true);
    }
  }, [fetchProfile]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { profile, loaded, error, reload, setProfile };
}
