import { useCallback, useRef } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "@react-navigation/native";

export function useAutoRefresh(load: () => Promise<unknown>, ms = 3000) {
  const loadRef = useRef(load);
  loadRef.current = load;

  useFocusEffect(
    useCallback(() => {
      let busy = false;
      const run = async () => {
        if (busy || AppState.currentState !== "active") return;
        busy = true;
        try {
          await loadRef.current();
        } catch {
          // dicoba lagi di putaran berikutnya
        } finally {
          busy = false;
        }
      };

      run();
      const timer = setInterval(run, ms);
      return () => clearInterval(timer);
    }, [ms]),
  );
}