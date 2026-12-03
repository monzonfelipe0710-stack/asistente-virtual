import { useCallback, useEffect, useState } from "react";
import { apiErrorMessage } from "../lib/api";
import { listar } from "../services/tramites";
import { misSectores } from "../services/usuarios";

// GET /api/tramites le devuelve al empleado también los trámites publicados de otros sectores,
// que no puede editar. Con `soloMisSectores` quedan solo los de sus sectores.
export function useTramites({ soloMisSectores = false } = {}) {
  const [tramites, setTramites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const cargar = useCallback(async () => {
    try {
      const [data, sectores] = await Promise.all([
        listar(),
        soloMisSectores ? misSectores() : Promise.resolve(null),
      ]);
      let lista = Array.isArray(data) ? data : [];
      if (soloMisSectores) {
        const ids = new Set((Array.isArray(sectores) ? sectores : []).map((sector) => Number(sector.id)));
        lista = lista.filter((tramite) => ids.has(Number(tramite.sector?.id ?? tramite.sectorId)));
      }
      setTramites(lista);
      setError("");
    } catch (err) {
      setError(apiErrorMessage(err, "No se pudieron cargar los trámites."));
    } finally {
      setLoading(false);
    }
  }, [soloMisSectores]);

  useEffect(() => {
    Promise.resolve().then(cargar);
  }, [cargar]);

  return { tramites, loading, error, recargar: cargar, setTramites };
}
