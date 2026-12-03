import { useCallback, useEffect, useState } from "react";

import { useSesionActual } from "@/hooks/use-sesion";
import { mensajeDeError } from "@/utils/mensaje-de-error";
import { apiDeSectores, apiDeTramites } from "@/services/composicion";
import type { SectorApi, TramiteApi, TramiteDatos } from "@/types/api";

export function useTramites() {
  const { userRole, isStaff } = useSesionActual();
  const puedeRegistrar = isStaff && userRole === "Empleado";
  const esSuperusuario = userRole === "Administración";

  const [tramites, setTramites] = useState<TramiteApi[]>([]);
  const [sectores, setSectores] = useState<SectorApi[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let activo = true;
    const pedidoTramites = apiDeTramites.pedirTramites();
    let pedidoSectores: Promise<SectorApi[]>;
    if (esSuperusuario) {
      pedidoSectores = apiDeSectores.pedirSectores();
    } else {
      pedidoSectores = apiDeSectores.pedirMisSectores();
    }
    Promise.all([pedidoTramites, pedidoSectores])
      .then(([listaTramites, listaSectores]) => {
        if (!activo) return;
        let visibles = listaTramites;
        if (!esSuperusuario) {
          const idsDeMisSectores = listaSectores.map((sector) => sector.id);
          visibles = listaTramites.filter((tramite) => idsDeMisSectores.includes(tramite.sectorId));
        }
        setTramites(visibles);
        setSectores(listaSectores);
        setError("");
      })
      .catch((e) => {
        if (activo) setError(mensajeDeError(e, "No se pudieron cargar los trámites."));
      })
      .finally(() => {
        if (activo) setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, [esSuperusuario, version]);

  const recargar = useCallback(() => {
    setCargando(true);
    setVersion((v) => v + 1);
  }, []);

  const registrar = useCallback(
    async (datos: TramiteDatos) => {
      const creado = await apiDeTramites.crearTramite(datos);
      recargar();
      return creado;
    },
    [recargar]
  );

  const actualizar = useCallback(
    async (id: number, datos: TramiteDatos) => {
      await apiDeTramites.actualizarTramite(id, datos);
      recargar();
    },
    [recargar]
  );

  const cambiarPublicacion = useCallback(
    async (id: number, publicar: boolean) => {
      await apiDeTramites.cambiarPublicacionDeTramite(id, publicar);
      recargar();
    },
    [recargar]
  );

  const eliminar = useCallback(
    async (id: number) => {
      await apiDeTramites.eliminarTramite(id);
      recargar();
    },
    [recargar]
  );

  return {
    tramites,
    sectores,
    puedeRegistrar,
    esSuperusuario,
    cargando,
    error,
    recargar,
    registrar,
    actualizar,
    cambiarPublicacion,
    eliminar,
  };
}
