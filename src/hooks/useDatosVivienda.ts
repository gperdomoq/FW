"use client";

import { useEffect, useState } from "react";

// The loaders are module-level functions. Subscribe before loading so edits in
// this tab and storage changes in other tabs both refresh mounted consumers.
export function useDatosVivienda<T>(load: () => T | Promise<T>) {
  const [state, setState] = useState<{ data: T | undefined; loading: boolean; error: boolean }>({ data: undefined, loading: true, error: false });
  useEffect(() => {
    let active = true;
    let ultimo = 0;
    function refresh() {
      const solicitud = ++ultimo;
      Promise.resolve().then(load).then(
        (data) => { if (active && solicitud === ultimo) setState({ data, loading: false, error: false }); },
        () => { if (active && solicitud === ultimo) setState({ data: undefined, loading: false, error: true }); },
      );
    }
    window.addEventListener("convive:vivienda", refresh);
    window.addEventListener("storage", refresh);
    refresh();
    return () => {
      active = false;
      window.removeEventListener("convive:vivienda", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [load]);
  return state;
}
