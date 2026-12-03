import { useCallback, useEffect, useState } from "react";
import { apiErrorMessage } from "../lib/api";
import { listar } from "../services/usuarios";

export function useCuentas(activo = true) {
  const [cuentas, setCuentas] = useState([]);
  const [error, setError] = useState("");

  const cargar = useCallback(async () => {
    if (!activo) return;
    try {
      const data = await listar();
      setCuentas(Array.isArray(data) ? data : []);
      setError("");
    } catch (err) {
      setError(apiErrorMessage(err, "No se pudieron cargar las cuentas."));
    }
  }, [activo]);

  useEffect(() => {
    Promise.resolve().then(cargar);
  }, [cargar]);

  return { cuentas, error, recargar: cargar };
}
