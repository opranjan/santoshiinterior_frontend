"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useAuth } from "@/context/AuthContext";
import { canAccessAllStores } from "@/lib/permissions";
import {
  getSelectedStoreId,
  hydrateSelectedStoreId,
  setSelectedStoreId as persistSelectedStoreId,
} from "@/lib/storeScope";
import { storesApi } from "@/services/crmApi";

export type StoreOption = { id: string; name: string; code?: string };

type StoreContextValue = {
  /** Selected store id, or "" for All Stores. */
  storeId: string;
  storeName: string;
  stores: StoreOption[];
  canSelectStore: boolean;
  ready: boolean;
  setStoreId: (id: string) => void;
};

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const canSelect = canAccessAllStores(user);
  const [storeId, setStoreIdState] = useState("");
  const [stores, setStores] = useState<StoreOption[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (authLoading) return;

    if (!canSelect) {
      const locked = user?.storeId || user?.store?.id || "";
      persistSelectedStoreId(locked || null);
      setStoreIdState(locked);
      setReady(true);
      return;
    }

    const saved = hydrateSelectedStoreId() || "";
    setStoreIdState(saved);
    setReady(true);
  }, [authLoading, canSelect, user?.storeId, user?.store?.id]);

  useEffect(() => {
    if (authLoading || !user) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await storesApi.list({ limit: 100 });
        if (cancelled) return;
        const items = (res.items || []).map((s) => ({
          id: s.id,
          name: s.name,
          code: s.code,
        }));
        setStores(items);

        // Drop invalid persisted selection.
        const current = getSelectedStoreId();
        if (current && !items.some((s) => s.id === current)) {
          persistSelectedStoreId(null);
          setStoreIdState("");
        }
      } catch {
        if (!cancelled) setStores([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authLoading, user]);

  const setStoreId = useCallback(
    (id: string) => {
      if (!canSelect) return;
      const next = id || "";
      persistSelectedStoreId(next || null);
      setStoreIdState(next);
    },
    [canSelect]
  );

  const storeName = useMemo(() => {
    if (!storeId) return "All Stores";
    return stores.find((s) => s.id === storeId)?.name || "Store";
  }, [storeId, stores]);

  const value = useMemo(
    () => ({
      storeId,
      storeName,
      stores,
      canSelectStore: canSelect,
      ready,
      setStoreId,
    }),
    [storeId, storeName, stores, canSelect, ready, setStoreId]
  );

  return (
    <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
  );
}

export function useStoreScope() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStoreScope must be used within StoreProvider");
  }
  return ctx;
}

/** Optional hook when provider may be missing (rare). */
export function useStoreScopeOptional() {
  return useContext(StoreContext);
}
