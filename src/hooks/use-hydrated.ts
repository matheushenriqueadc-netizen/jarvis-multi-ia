import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** false no servidor e durante a hidratação; true depois. Para conteúdo que depende do navegador. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
