import { useMemo, useState } from "react";
import { useTramites } from "../../hooks/useTramites";
import { publicar, despublicar } from "../../services/tramites";
import { useToast } from "../common/Toast";
import Pagination, { usePagination } from "../common/Pagination";
import { TableSkeleton } from "./Skeleton";
import TramiteDetail from "./TramiteDetail";
import { Badge, EmptyState, PageHeader, SearchInput, Tabs } from "./ui";
import { formatDate } from "../../utils/date";
import { apiErrorMessage } from "../../lib/api";

const ESTADOS = [
  { value: "Todos", label: "Todos" },
  { value: "Pendiente", label: "Pendiente de publicación" },
  { value: "Publicado", label: "Publicados" },
];

function sectorDe(tramite) {
  return tramite?.sector?.nombre || tramite?.sectorNombre || "—";
}

export default function Solicitudes() {
  const addToast = useToast();
  const { tramites, loading, error, recargar } = useTramites();
  const [estado, setEstado] = useState("Todos");
  const [query, setQuery] = useState("");
  const [orden, setOrden] = useState("Recientes");
  const [detalleId, setDetalleId] = useState(null);
  const [trabajando, setTrabajando] = useState(false);

  const pendientes = tramites.filter((tramite) => !tramite.publicado).length;
  const publicados = tramites.length - pendientes;

  const filtrados = useMemo(() => {
    const q = query.trim().toLowerCase();
    const lista = tramites.filter((tramite) => {
      const estadoOk =
        estado === "Todos" ||
        (estado === "Pendiente" && !tramite.publicado) ||
        (estado === "Publicado" && tramite.publicado);
      const texto = `${tramite.nombre || ""} ${sectorDe(tramite)}`.toLowerCase();
      return estadoOk && (!q || texto.includes(q));
    });

    return [...lista].sort((a, b) => {
      if (orden === "Nombre") return (a.nombre || "").localeCompare(b.nombre || "", "es");
      if (orden === "Sector") return sectorDe(a).localeCompare(sectorDe(b), "es");
      const fechaA = new Date(a.createdAt || a.fecha || 0).getTime();
      const fechaB = new Date(b.createdAt || b.fecha || 0).getTime();
      return fechaB - fechaA;
    });
  }, [tramites, estado, query, orden]);

  const { page, totalPages, paginatedItems, setPage } = usePagination(filtrados, 8);

  async function decidir(tramite, debePublicar) {
    setTrabajando(true);
    try {
      if (debePublicar) await publicar(tramite.id);
      else await despublicar(tramite.id);
      addToast(debePublicar ? "Trámite publicado." : "Trámite despublicado.", "success");
      setDetalleId(null);
      await recargar();
    } catch (err) {
      addToast(apiErrorMessage(err), "error");
    } finally {
      setTrabajando(false);
    }
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Solicitudes"
        description="Revisá los trámites propuestos por los empleados y decidí cuáles se publican para la ciudadanía."
      >
        <Badge tone="bg-warn/10 text-warn">{pendientes} pendientes</Badge>
        <Badge tone="bg-ok/10 text-ok">{publicados} publicados</Badge>
      </PageHeader>

      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <Tabs
          label="Estado de las solicitudes"
          tabs={ESTADOS.map((item) => ({
            ...item,
            count:
              item.value === "Todos"
                ? tramites.length
                : item.value === "Pendiente"
                  ? pendientes
                  : publicados,
          }))}
          value={estado}
          onChange={setEstado}
        />
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <SearchInput
            id="solicitudes-search"
            value={query}
            onChange={setQuery}
            placeholder="Buscar trámite o sector…"
          />
          <label htmlFor="solicitudes-orden" className="sr-only">Ordenar por</label>
          <select
            id="solicitudes-orden"
            value={orden}
            onChange={(event) => setOrden(event.target.value)}
            className="input-field text-sm w-full sm:w-auto"
          >
            <option>Recientes</option>
            <option>Nombre</option>
            <option>Sector</option>
          </select>
        </div>
      </div>

      <div className="card card-border overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} />
        ) : error ? (
          <div className="px-5 py-4 text-sm text-bad">{error}</div>
        ) : filtrados.length === 0 ? (
          <EmptyState
            title="No hay solicitudes"
            description="Cuando un empleado proponga un trámite, va a aparecer acá."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[640px]">
                <thead>
                  <tr className="bg-mist/60 text-[10px] font-bold uppercase tracking-widest text-muted">
                    <th className="px-5 py-3">Trámite</th>
                    <th className="px-5 py-3">Sector</th>
                    <th className="px-5 py-3">Estado</th>
                    <th className="px-5 py-3">Creado</th>
                    <th className="px-5 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {paginatedItems.map((tramite) => (
                    <tr key={tramite.id} className="hover:bg-mist/40 transition-colors">
                      <td className="px-5 py-3.5">
                        <p className="text-sm font-semibold text-ink m-0">{tramite.nombre}</p>
                        <p className="text-[11px] text-faint m-0 mt-0.5 line-clamp-1">{tramite.descripcion}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-muted">{sectorDe(tramite)}</td>
                      <td className="px-5 py-3.5">
                        <Badge tone={tramite.publicado ? "bg-ok/10 text-ok" : "bg-warn/10 text-warn"}>
                          {tramite.publicado ? "Publicado" : "Pendiente"}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-muted">{formatDate(tramite.createdAt || tramite.fecha)}</td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setDetalleId(tramite.id)}
                          className="text-xs font-semibold text-brand-deep bg-transparent border-none cursor-pointer hover:underline"
                        >
                          Ver detalle
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </div>

      {detalleId != null && (
        <TramiteDetail
          tramiteId={detalleId}
          onClose={() => setDetalleId(null)}
          onChanged={recargar}
          onAceptar={(tramite) => decidir(tramite, true)}
          onRechazar={(tramite) => decidir(tramite, false)}
          trabajando={trabajando}
        />
      )}
    </div>
  );
}
