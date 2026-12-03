import { useCallback, useEffect, useState } from "react";
import { apiErrorMessage } from "../lib/api";
import * as metricasService from "../services/metricas";

const VACIO = {
  resumen: null,
  sinRespuesta: [],
  porTramite: [],
  calificaciones: null,
};

export function useMetricas() {
  const [metricas, setMetricas] = useState(VACIO);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const cargar = useCallback(async () => {
    try {
      const [resumen, sinRespuesta, porTramite, calificaciones] = await Promise.all([
        metricasService.resumen(),
        metricasService.sinRespuesta(),
        metricasService.porTramite(),
        metricasService.calificaciones(),
      ]);
      setMetricas({ resumen, sinRespuesta, porTramite, calificaciones });
      setError("");
    } catch (err) {
      setError(apiErrorMessage(err, "No se pudieron cargar las métricas."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(cargar);
  }, [cargar]);

  return { metricas, loading, error, recargar: cargar };
}
