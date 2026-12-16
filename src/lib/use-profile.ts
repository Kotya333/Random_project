"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { ProfileRow } from "@/lib/types";

/** Профиль текущего пользователя (никнейм, CF-хэндл, цель). */
export function useProfile() {
  const supabase = useMemo(() => createClient(), []);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setProfile(null);
        return;
      }
      const selected = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();
      const selectError = selected.error;
      let data = selected.data;

      if (selectError && selectError.code !== "PGRST116") {
        // PGRST116 = строка нет (триггер не сработал) — создаём ниже.
        throw new Error(selectError.message);
      }

      if (!data) {
        // Триггер мог не сработать — создаём профиль вручную.
        const nickname =
          (user.user_metadata?.nickname as string | undefined) ||
          `user_${user.id.slice(0, 8)}`;
        const { data: created, error: upsertError } = await supabase
          .from("profiles")
          .upsert({ id: user.id, nickname })
          .select()
          .single();
        if (upsertError) throw new Error(upsertError.message);
        data = created;
      }
      setProfile(data);
    } catch (e) {
      // Раньше ошибки молча глотались → profile оставался null и
      // «Привязать CF» падала на profile!.id без единого сообщения.
      setError(e instanceof Error ? e.message : String(e));
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    void load();
  }, [load]);

  return { profile, setProfile, loading, error, reload: load };
}
