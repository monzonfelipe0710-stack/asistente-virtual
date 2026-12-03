import { useCallback, useEffect, useState } from "react";
import { apiErrorMessage } from "../lib/api";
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
      setError(apiErrorMessage(err, "No se pudieron cargar los trámites."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(cargar);
  }, [cargar]);

  return { tramites, loading, error, recargar: cargar, setTramites };
}
