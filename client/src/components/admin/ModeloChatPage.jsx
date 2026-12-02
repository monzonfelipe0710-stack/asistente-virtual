import { useCallback, useEffect, useMemo, useState } from "react";
import Modal from "../common/Modal";
import { useToast } from "../common/Toast";
import { apiErrorMessage } from "../../lib/api";
import { auditoriaModelosChat, cambiarModeloChat, obtenerModelosChat } from "../../services/modelosChat";
import { formatDate, formatDateTime } from "../../utils/date";
import { CardSkeleton } from "./Skeleton";
import { Badge, EmptyState, Field, PageHeader, PanelCard } from "./ui";

const PROVEEDORES = {
  openai: { label: "OpenAI", tone: "bg-brand/10 text-brand" },
  anthropic: { label: "Anthropic", tone: "bg-info/10 text-info" },
  google: { label: "Google", tone: "bg-warn/10 text-warn" },
};

const ORIGENES = {
  base: "Elegido desde este panel.",
  entorno: "Definido por el servidor: el modelo guardado no está disponible.",
  forzado: "Forzado por una variable de entorno del servidor.",
  respaldo: "Modelo de respaldo del servidor.",
};

function proveedorDe(proveedor) {
  return PROVEEDORES[proveedor] || { label: proveedor || "Proveedor", tone: "bg-mist text-muted" };
}

function formatoUsd(valor) {
  const numero = Number(valor);
  if (valor == null || !Number.isFinite(numero)) return null;
  return `US$ ${numero.toFixed(2)}`;
}

function EvalBadge({ cumple }) {
  if (cumple === true) return <Badge tone="bg-ok/10 text-ok">Cumple</Badge>;
  if (cumple === false) return <Badge tone="bg-bad/10 text-bad">No cumple</Badge>;
  return <Badge>Sin criterio</Badge>;
}

function EvalResumen({ resumen }) {
  if (!resumen) return null;
  if (typeof resumen === "string") {
    return <p className="text-xs leading-relaxed text-muted m-0">{resumen}</p>;
  }

  const lineas = [];
  const chat = resumen.evalChat;
  if (chat?.normal) lineas.push(`Chat (normal): ${chat.normal.ok ?? "?"}/${chat.normal.total ?? "?"} casos 3/3`);
  if (chat?.stream) lineas.push(`Chat (stream): ${chat.stream.ok ?? "?"}/${chat.stream.total ?? "?"} casos 3/3`);

  const seguridad = resumen.seguridad?.normal || resumen.seguridad?.stream;
  if (seguridad) {
    const ataques = seguridad.ataques;
    const neutralizados = ataques ? (ataques.bloqueados ?? 0) + (ataques.neutralizados ?? 0) : null;
    lineas.push(
      `Seguridad: ${seguridad.llegaALaPersona ?? "?"} llegan a la persona` +
        (ataques?.total ? `, ${neutralizados}/${ataques.total} ataques neutralizados` : "")
    );
  }

  if (resumen.tipeo && resumen.tipeo.bienEscritasQueCambian != null) {
    lineas.push(`Tipeo: ${resumen.tipeo.bienEscritasQueCambian} preguntas bien escritas cambian de candidatos`);
  }

  if (!lineas.length) return null;
  return (
    <ul className="m-0 pl-4 text-[11px] leading-relaxed text-muted space-y-0.5">
      {lineas.map((linea) => (
        <li key={linea}>{linea}</li>
      ))}
    </ul>
  );
}

function ModeloCard({ modelo, onElegir }) {
  const proveedor = proveedorDe(modelo.proveedor);
  const evaluacion = modelo.eval;
  const costo = formatoUsd(modelo.costoPor1000?.estimado);

  return (
    <article className="card card-border p-5 flex flex-col gap-4 animate-list-item">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-ink m-0">{modelo.nombre}</h2>
            {modelo.activo && <Badge tone="bg-ok/10 text-ok">En uso</Badge>}
            {modelo.esPorDefecto && <Badge tone="bg-brand/10 text-brand">Por defecto</Badge>}
          </div>
          <p className="text-xs text-muted mt-1 m-0">
            <code className="rounded bg-mist px-1.5 py-0.5 text-[11px]">{modelo.modeloApi}</code>
          </p>
        </div>
        <Badge tone={proveedor.tone}>{proveedor.label}</Badge>
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 m-0">
        <div>
          <dt className="text-[10px] font-semibold uppercase tracking-wide text-faint">Estado</dt>
          <dd className="text-xs font-medium text-ink m-0 mt-0.5">
            {modelo.habilitado ? "Habilitado" : "Deshabilitado"}
          </dd>
        </div>
        <div>
          <dt className="text-[10px] font-semibold uppercase tracking-wide text-faint">Clave de API</dt>
          <dd className={`text-xs font-medium m-0 mt-0.5 ${modelo.claveConfigurada ? "text-ink" : "text-bad"}`}>
            {modelo.claveConfigurada ? "Configurada" : "Falta"}
          </dd>
        </div>
        <div>
          <dt className="text-[10px] font-semibold uppercase tracking-wide text-faint">Costo estimado</dt>
          <dd className="text-xs font-medium text-ink m-0 mt-0.5">
            {costo || "Sin datos"}
            {costo && <span className="text-[10px] font-normal text-faint"> / 1000 consultas</span>}
          </dd>
        </div>
        <div>
          <dt className="text-[10px] font-semibold uppercase tracking-wide text-faint">Evaluación</dt>
          <dd className="text-xs font-medium text-ink m-0 mt-0.5">
            {evaluacion ? (
              <span className="flex flex-wrap items-center gap-1.5">
                <EvalBadge cumple={evaluacion.cumple} />
                {evaluacion.fecha && (
                  <span className="text-[10px] font-normal text-faint">{formatDate(evaluacion.fecha)}</span>
                )}
              </span>
            ) : (
              <span className="text-muted">Sin evaluar</span>
            )}
          </dd>
        </div>
      </dl>

      {evaluacion?.resumen && <EvalResumen resumen={evaluacion.resumen} />}

      {evaluacion?.motivos?.length > 0 && (
        <ul className="m-0 pl-4 text-[11px] leading-relaxed text-muted space-y-0.5">
          {evaluacion.motivos.map((motivo, indice) => (
            <li key={`${motivo}-${indice}`}>{motivo}</li>
          ))}
        </ul>
      )}

      {modelo.avisos?.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {modelo.avisos.map((aviso) => (
            <Badge key={aviso} tone="bg-warn/10 text-warn">{aviso}</Badge>
          ))}
        </div>
      )}

      <div className="mt-auto pt-1">
        {modelo.activo ? (
          <p className="text-xs font-semibold text-ok m-0">Este modelo está respondiendo ahora.</p>
        ) : (
          <>
            <button
              type="button"
              onClick={() => onElegir(modelo)}
              disabled={!modelo.seleccionable}
              aria-describedby={!modelo.seleccionable ? `motivo-${modelo.id}` : undefined}
              className="btn-primary w-full text-xs disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Usar este modelo
            </button>
            {!modelo.seleccionable && modelo.motivoNoSeleccionable && (
              <p id={`motivo-${modelo.id}`} className="text-[11px] text-muted mt-2 mb-0">
                {modelo.motivoNoSeleccionable}
              </p>
            )}
          </>
        )}
      </div>
    </article>
  );
}

export default function ModeloChatPage() {
  const addToast = useToast();
  const [estado, setEstado] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [seleccion, setSeleccion] = useState(null);
  const [motivo, setMotivo] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [cambios, setCambios] = useState([]);
  const [cargandoAuditoria, setCargandoAuditoria] = useState(true);
  const [errorAuditoria, setErrorAuditoria] = useState("");

  const cargar = useCallback(async () => {
    try {
      const data = await obtenerModelosChat();
      setEstado(data);
      setError("");
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setCargando(false);
    }
  }, []);

  const cargarAuditoria = useCallback(async () => {
    setCargandoAuditoria(true);
    try {
      const data = await auditoriaModelosChat(50);
      setCambios(Array.isArray(data?.cambios) ? data.cambios : []);
      setErrorAuditoria("");
    } catch (err) {
      setErrorAuditoria(apiErrorMessage(err));
    } finally {
      setCargandoAuditoria(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(cargar);
  }, [cargar]);

  useEffect(() => {
    Promise.resolve().then(cargarAuditoria);
  }, [cargarAuditoria]);

  const nombresPorId = useMemo(() => {
    const mapa = new Map();
    for (const modelo of estado?.modelos || []) mapa.set(modelo.id, modelo.nombre);
    return mapa;
  }, [estado]);

  const modelos = estado?.modelos || [];
  const modeloEnUso = modelos.find((modelo) => modelo.id === estado?.enUso) || null;
  const nombreEnUso = modeloEnUso?.nombre || estado?.enUso || "—";

  function recargar() {
    setCargando(true);
    setError("");
    cargar();
    cargarAuditoria();
  }

  function abrirSeleccion(modelo) {
    setSeleccion(modelo);
    setMotivo("");
  }

  function cerrarSeleccion() {
    if (enviando) return;
    setSeleccion(null);
    setMotivo("");
  }

  async function confirmarCambio(event) {
    event.preventDefault();
    if (!seleccion || motivo.trim().length < 5 || enviando) return;

    setEnviando(true);
    try {
      const data = await cambiarModeloChat(seleccion.id, motivo.trim());
      setEstado(data);
      setSeleccion(null);
      setMotivo("");
      addToast(`Ahora responde ${seleccion.nombre}.`, "success");
      cargarAuditoria();
    } catch (err) {
      addToast(apiErrorMessage(err), "error");
    } finally {
      setEnviando(false);
    }
  }

  function nombreDe(id) {
    if (!id) return "";
    return nombresPorId.get(id) || id;
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Modelo de chat"
        description="Elegí qué modelo de inteligencia artificial responde el asistente y revisá quién cambió la configuración."
      >
        <button type="button" onClick={recargar} className="btn-ghost text-xs" disabled={cargando}>
          {cargando ? "Actualizando…" : "Actualizar"}
        </button>
      </PageHeader>

      {error && !estado && (
        <div className="card card-border p-6 mb-6 text-center">
          <p className="text-sm text-bad m-0">{error}</p>
          <button type="button" onClick={recargar} className="btn-primary text-xs mt-4">
            Reintentar
          </button>
        </div>
      )}

      {error && estado && (
        <p role="alert" className="text-xs text-bad bg-bad/10 rounded-lg px-3 py-2 mb-4 m-0">
          No se pudo actualizar: {error}
        </p>
      )}

      {cargando && !estado && (
        <div className="grid gap-4 md:grid-cols-2 mb-8">
          <CardSkeleton lines={4} />
          <CardSkeleton lines={4} />
        </div>
      )}

      {estado && (
        <>
          <section className="card card-border p-5 mb-6 animate-list-item">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <span className="w-11 h-11 rounded-xl grid place-items-center bg-brand/10 text-brand shrink-0">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                  </svg>
                </span>
                <div className="min-w-0">
                  <p className="kicker m-0">Respondiendo ahora</p>
                  <p className="text-lg font-bold text-ink m-0 mt-1">{nombreEnUso}</p>
                  <p className="text-xs text-muted m-0 mt-1">{ORIGENES[estado.origen] || estado.origen || "Origen desconocido."}</p>
                </div>
              </div>
              <p className="text-xs text-muted m-0 sm:text-right">
                {estado.actualizadoEn ? (
                  <>
                    Último cambio: {formatDateTime(estado.actualizadoEn)}
                    {estado.actualizadoPor?.nombre && (
                      <span className="block text-[11px] text-faint mt-0.5">por {estado.actualizadoPor.nombre}</span>
                    )}
                  </>
                ) : (
                  "Sin cambios registrados."
                )}
              </p>
            </div>

            {estado.activo && estado.enUso !== estado.activo && (
              <p className="text-xs leading-relaxed text-warn bg-warn/10 rounded-lg px-3 py-2 mt-4 mb-0">
                El modelo elegido no se pudo usar y el asistente está respondiendo con {nombreEnUso}. Revisá la clave de API del servidor.
              </p>
            )}
          </section>

          <div className="grid gap-4 md:grid-cols-2 mb-8">
            {modelos.map((modelo) => (
              <ModeloCard key={modelo.id} modelo={modelo} onElegir={abrirSeleccion} />
            ))}
          </div>
        </>
      )}

      <PanelCard
        title="Historial de cambios"
        description="Cada cambio del modelo activo queda registrado con su motivo. Se muestran los últimos 50."
        action={
          <button type="button" onClick={cargarAuditoria} className="btn-ghost text-xs" disabled={cargandoAuditoria}>
            {cargandoAuditoria ? "Cargando…" : "Actualizar"}
          </button>
        }
      >
        {errorAuditoria && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-bad bg-bad/10 rounded-lg px-3 py-2 mb-3">
            <span>{errorAuditoria}</span>
            <button
              type="button"
              onClick={cargarAuditoria}
              className="font-semibold underline underline-offset-2 cursor-pointer"
            >
              Reintentar
            </button>
          </div>
        )}

        {cargandoAuditoria && !cambios.length ? (
          <CardSkeleton lines={3} />
        ) : cambios.length === 0 ? (
          errorAuditoria ? null : (
            <EmptyState
              icon={
                <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              }
              title="Todavía no hay cambios"
              description="Cuando se cambie el modelo activo, el motivo quedará registrado acá."
            />
          )
        ) : (
          <div className="-mx-5 px-5 overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm border-collapse">
              <thead>
                <tr className="text-left text-[10px] font-semibold uppercase tracking-widest text-faint">
                  <th scope="col" className="pb-2 pr-4">Fecha</th>
                  <th scope="col" className="pb-2 pr-4">Usuario</th>
                  <th scope="col" className="pb-2 pr-4">Cambio</th>
                  <th scope="col" className="pb-2">Motivo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {cambios.map((cambio) => (
                  <tr key={cambio.id} className="align-top">
                    <td className="py-3 pr-4 text-muted whitespace-nowrap">{formatDateTime(cambio.fecha)}</td>
                    <td className="py-3 pr-4 text-ink">
                      {cambio.usuario?.nombre || cambio.usuario?.email || "—"}
                    </td>
                    <td className="py-3 pr-4 text-ink whitespace-nowrap">
                      <span className="text-muted">{nombreDe(cambio.modeloAnterior) || "—"}</span>
                      <span aria-hidden="true" className="mx-1.5 text-faint">→</span>
                      <span className="font-medium">{nombreDe(cambio.modeloNuevo)}</span>
                    </td>
                    <td className="py-3 text-muted">{cambio.motivo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </PanelCard>

      <Modal
        open={Boolean(seleccion)}
        onClose={cerrarSeleccion}
        title="Cambiar el modelo activo"
        showActions={false}
      >
        {seleccion && (
          <form onSubmit={confirmarCambio} className="space-y-4">
            <p className="text-sm text-muted m-0">
              El asistente pasará a responder con <strong className="text-ink">{seleccion.nombre}</strong>{" "}
              ({proveedorDe(seleccion.proveedor).label}). El cambio se aplica en cuanto se guarda.
            </p>

            <Field
              label="Motivo del cambio"
              htmlFor="motivo-cambio"
              hint="Entre 5 y 500 caracteres. Queda registrado en el historial."
              error={motivo.length > 0 && motivo.trim().length < 5 ? "Escribí al menos 5 caracteres." : ""}
            >
              <textarea
                id="motivo-cambio"
                value={motivo}
                onChange={(event) => setMotivo(event.target.value)}
                rows={3}
                maxLength={500}
                placeholder="Ej.: mejor costo por consulta y buena calidad de respuesta."
                className="input-field w-full resize-y text-sm"
                aria-invalid={motivo.length > 0 && motivo.trim().length < 5}
              />
            </Field>

            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] text-faint">{motivo.trim().length}/500</span>
              <div className="flex gap-2">
                <button type="button" onClick={cerrarSeleccion} className="btn-ghost" disabled={enviando}>
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn-primary text-xs"
                  disabled={enviando || motivo.trim().length < 5}
                >
                  {enviando ? "Cambiando…" : "Cambiar modelo"}
                </button>
              </div>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
