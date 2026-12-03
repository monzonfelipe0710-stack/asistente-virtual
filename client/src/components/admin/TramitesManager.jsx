import { useEffect, useMemo, useState } from "react";
import { useTramites } from "../../hooks/useTramites";
import { useAdmin } from "../../context/AdminContext";
import useSortable from "../../hooks/useSortable";
import { listar as listarSectores } from "../../services/sectores";
import { listar as listarMesas } from "../../services/mesas";
import Pagination, { usePagination } from "../common/Pagination";
import { TableSkeleton } from "./Skeleton";
import TramiteDetail from "./TramiteDetail";
import TramiteFormModal from "./TramiteFormModal";
import { Badge, EmptyState, PageHeader, SearchInput, Tabs } from "./ui";
import { formatDate } from "../../utils/date";

const ESTADOS = [
  { value: "Todos", label: "Todos" },
  { value: "Publicado", label: "Publicados" },
  { value: "Borrador", label: "Borradores" },
];

function sectorDe(tramite) {
  return tramite?.sector?.nombre || tramite?.sectorNombre || "—";
}

export default function TramitesManager() {
  const { isSuperUser } = useAdmin();
  const { tramites, loading, error, recargar } = useTramites({ soloMisSectores: !isSuperUser });
  const [estado, setEstado] = useState("Todos");
  const [sector, setSector] = useState("Todos");
  const [query, setQuery] = useState("");
  const [sectores, setSectores] = useState([]);
  const [mesas, setMesas] = useState([]);
  const [detalleId, setDetalleId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editando, setEditando] = useState(null);

  useEffect(() => {
    let activo = true;
    (async () => {
      try {
        const [data, listaMesas] = await Promise.all([listarSectores(), listarMesas()]);
        if (activo) {
          setSectores(Array.isArray(data) ? data : []);
          setMesas(Array.isArray(listaMesas) ? listaMesas : []);
        }
      } catch {
        if (activo) {
          setSectores([]);
          setMesas([]);
        }
      }
    })();
    return () => {
      activo = false;
    };
  }, []);

  const sectoresDisponibles = useMemo(() => {
    const nombres = new Set();
    for (const tramite of tramites) {
      const nombre = sectorDe(tramite);
      if (nombre !== "—") nombres.add(nombre);
    }
    return [...nombres].sort((a, b) => a.localeCompare(b, "es"));
  }, [tramites]);

  const filtrados = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tramites.filter((tramite) => {
      const estadoOk =
        estado === "Todos" ||
        (estado === "Publicado" && tramite.publicado) ||
        (estado === "Borrador" && !tramite.publicado);
      const sectorOk = sector === "Todos" || sectorDe(tramite) === sector;
      const texto = `${tramite.nombre || ""} ${tramite.descripcion || ""}`.toLowerCase();
      return estadoOk && sectorOk && (!q || texto.includes(q));
    });
  }, [tramites, estado, sector, query]);

  const { sorted, toggleSort, getSortIndicator } = useSortable(filtrados, "nombre");
  const { page, totalPages, paginatedItems, setPage } = usePagination(sorted, 8);

  function abrirNuevo() {
    setEditando(null);
    setFormOpen(true);
  }

  function abrirEditar(tramite) {
    setDetalleId(null);
    setEditando(tramite);
    setFormOpen(true);
  }

  async function trasGuardar() {
    setFormOpen(false);
    setEditando(null);
    await recargar();
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Trámites"
        description="Creá y mantené los trámites, sus requisitos y los documentos que la ciudadanía necesita."
      >
        <button type="button" onClick={abrirNuevo} className="btn-primary text-xs">
          + Nuevo trámite
        </button>
      </PageHeader>

      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <Tabs
          label="Estado de los trámites"
          tabs={ESTADOS.map((item) => ({
            ...item,
            count:
              item.value === "Todos"
                ? tramites.length
                : item.value === "Publicado"
                  ? tramites.filter((t) => t.publicado).length
                  : tramites.filter((t) => !t.publicado).length,
          }))}
          value={estado}
          onChange={setEstado}
        />
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <SearchInput
            id="tramites-search"
            value={query}
            onChange={setQuery}
            placeholder="Buscar trámite…"
          />
          <label htmlFor="tramites-sector" className="sr-only">Filtrar por sector</label>
          <select
            id="tramites-sector"
            value={sector}
            onChange={(event) => setSector(event.target.value)}
            className="input-field text-sm w-full sm:w-auto"
          >
            <option value="Todos">Todos los sectores</option>
            {sectoresDisponibles.map((nombre) => (
              <option key={nombre} value={nombre}>{nombre}</option>
            ))}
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
            title="No hay trámites"
            description="Todavía no se crearon trámites con estos filtros."
            action={<button type="button" onClick={abrirNuevo} className="btn-primary text-xs">Crear el primero</button>}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[720px]">
                <thead>
                  <tr className="bg-mist/60 text-[10px] font-bold uppercase tracking-widest text-muted">
                    <th className="px-5 py-3">
                      <button type="button" onClick={() => toggleSort("nombre")} className="bg-transparent border-none p-0 cursor-pointer text-inherit uppercase tracking-inherit font-inherit">
                        Trámite {getSortIndicator("nombre")}
                      </button>
                    </th>
                    <th className="px-5 py-3">Sector</th>
                    <th className="px-5 py-3">Estado</th>
                    <th className="px-5 py-3">Encargado</th>
                    <th className="px-5 py-3">Actualizado</th>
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
                          {tramite.publicado ? "Publicado" : "Borrador"}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-muted">{tramite.encargado?.nombre || "—"}</td>
                      <td className="px-5 py-3.5 text-xs text-muted">{formatDate(tramite.updatedAt || tramite.createdAt)}</td>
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
          onEdit={abrirEditar}
        />
      )}

      {formOpen && (
        <TramiteFormModal
          tramite={editando}
          sectores={sectores}
          mesas={mesas}
          onClose={() => {
            setFormOpen(false);
            setEditando(null);
          }}
          onSaved={trasGuardar}
        />
      )}
    </div>
  );
}
