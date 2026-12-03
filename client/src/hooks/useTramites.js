import { useCallback, useEffect, useState } from "react";
import { listar } from "../services/tramites";

export function useTramites() {
  const [tramites, setTramites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const cargar = useCallback(async () => {
    try {
      const data = await listar();
      setTramites(Array.isArray(data) ? data : []);
      setError("");
    } catch (err) {
      setError(err?.message || "No se pudieron cargar los trámites.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(cargar);
  }, [cargar]);

  return { tramites, loading, error, recargar: cargar, setTramites };
}
