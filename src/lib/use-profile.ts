"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { ProfileRow } from "@/lib/types";

/** Профиль текущего пользователя (никнейм, CF-хэндл, цель). */
export function useProfile() {
  const supabase = useMemo(() => createClient(), []);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setProfile(null);
        return;
      }
      let { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (!data) {
        // Триггер мог не сработать — создаём профиль вручную.
        const nickname =
          (user.user_metadata?.nickname as string | undefined) ||
          `user_${user.id.slice(0, 8)}`;
        const { data: created } = await supabase
          .from("profiles")
          .upsert({ id: user.id, nickname })
          .select()
          .single();
        data = created;
      }
      setProfile(data);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    void load();
  }, [load]);

  return { profile, setProfile, loading, reload: load };
}
