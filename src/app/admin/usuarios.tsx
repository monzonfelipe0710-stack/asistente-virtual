import { memo, useCallback, useMemo, useRef, useState } from "react";
import {
  StyleSheet,
  View,
} from "react-native";
import { Aparecer } from "@/components/ui/aparecer";
import { Text } from "@/components/ui/text";

import { Spacing, Type } from "@/constants/theme";
import { useSesionActual } from "@/hooks/use-sesion";
import { useColors } from "@/hooks/use-colors";
import { useCuentas } from "@/hooks/use-cuentas";
import { usePagination } from "@/hooks/use-pagination";
import { rolesDePersonal } from "@/constants/permisos";
import type { AuthRole, AuthUser } from "@/types/auth";
import { formatDate } from "@/utils/date";
import { mensajeDeError } from "@/utils/mensaje-de-error";
import { apiDeSectores } from "@/services/composicion";
import type { SectorApi } from "@/types/api";
import { TONO_DEL_ESTADO } from "@/constants/tono-del-estado";
import { NuevoEmpleadoModal } from "@/components/admin/nuevo-empleado-modal";
import { EditarSectoresModal } from "@/components/admin/editar-sectores-modal";
import { Badge } from "@/components/ui/badge";
import { Btn } from "@/components/ui/btn";
import { Icon } from "@/components/ui/icon";
import { KeyValue, KeyValueCard } from "@/components/ui/key-value";
import { Modal } from "@/components/ui/modal";
import { Tabs } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { SearchInput } from "@/components/ui/search-input";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { Row } from "@/components/ui/row";
import { Screen } from "@/components/ui/screen";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";

type FiltroDeRol = "todos" | AuthRole;

function obtenerEstado(user: AuthUser) {
  return user.status ?? "Activo";
}

function filtrarCuentas(cuentas: AuthUser[], search: string, roleFilter: FiltroDeRol) {
  const texto = search.trim().toLowerCase();
  const resultado: AuthUser[] = [];
  for (const cuenta of cuentas) {
    const coincideRol = roleFilter === "todos" || cuenta.role === roleFilter;
    const sinTexto = !texto;
    const coincideNombre = cuenta.name.toLowerCase().includes(texto);
    const coincideCorreo = cuenta.email.toLowerCase().includes(texto);
    const coincideTexto = sinTexto || coincideNombre || coincideCorreo;
    if (coincideRol && coincideTexto) {
      resultado.push(cuenta);
    }
  }
  return resultado;
}

function contarPorRol(cuentas: AuthUser[], rol: AuthRole) {
  let total = 0;
  for (const cuenta of cuentas) {
    if (cuenta.role === rol) total += 1;
  }
  return total;
}

function armarItemsDeTabs(cuentas: AuthUser[]) {
  const items: { id: FiltroDeRol; label: string; count: number }[] = [
    { id: "todos", label: "Todos", count: cuentas.length },
  ];
  for (const rol of rolesDePersonal) {
    items.push({ id: rol, label: rol, count: contarPorRol(cuentas, rol) });
  }
  return items;
}

function armarMensajeDeSuspension(user: AuthUser, esMiCuenta: boolean, suspendida: boolean) {
  if (esMiCuenta) return "No podés suspender tu propia cuenta.";
  if (suspendida) return `${user.name} no puede ingresar hasta que reactives la cuenta.`;
  return `Si suspendés la cuenta, ${user.name} no podrá ingresar hasta que la reactives.`;
}

const FilaDeUsuario = memo(function FilaDeUsuario({
  user,
  onPress,
  ultima,
}: {
  user: AuthUser;
  onPress: (user: AuthUser) => void;
  ultima: boolean;
}) {
  const C = useColors();
  const estado = obtenerEstado(user);
  const active = estado === "Activo";
  const tonoDelEstado = TONO_DEL_ESTADO[estado] ?? "muted";

  return (
    <Row
      onPress={() => onPress(user)}
      accessibilityLabel={`Ver ${user.name}`}
      style={{ paddingVertical: 14, borderBottomWidth: ultima ? 0 : 1 }}
    >
      <View style={styles.line}>
        <View style={{ opacity: active ? 1 : 0.5 }}>
          <Avatar name={user.name} />
        </View>

        <View style={styles.body}>
          <Text style={[Type.rowTitle, { color: C.ink }]} numberOfLines={1}>
            {user.name}
          </Text>
          <Text style={[Type.meta, { color: C.ink2 }]} numberOfLines={1}>
            {user.email}
          </Text>
          <View style={styles.status}>
            <Badge label={estado} tone={tonoDelEstado} />
            <Text style={[Type.meta, { color: C.ink2 }]}>{user.role}</Text>
          </View>
        </View>
        <Icon name="chevronRight" size={20} color={C.ink2} />

      </View>
    </Row>
  );
});

// null mientras carga; "error" si no se pudieron traer.
type SectoresDelEmpleado = SectorApi[] | null | "error";

function textoDeSectores(sectores: SectoresDelEmpleado) {
  if (sectores === null) return "Cargando…";
  if (sectores === "error") return "No se pudieron cargar";
  if (sectores.length === 0) return "Sin sectores";
  return sectores.map((s) => s.nombre).join(", ");
}

function DetalleDeUsuario({
  user,
  esMiCuenta,
  suspendida,
  sectores,
  onEditarSectores,
  onReintentarSectores,
}: {
  user: AuthUser;
  esMiCuenta: boolean;
  suspendida: boolean;
  sectores: SectoresDelEmpleado;
  onEditarSectores: () => void;
  onReintentarSectores: () => void;
}) {
  const esEmpleado = user.role === "Empleado";
  const C = useColors();
  const estado = obtenerEstado(user);
  const tonoDelEstado = TONO_DEL_ESTADO[estado] ?? "muted";
  const mensaje = armarMensajeDeSuspension(user, esMiCuenta, suspendida);

  return (
    <>
      <KeyValueCard>
        <KeyValue label="Correo" value={user.email} />
        <KeyValue label="Rol" value={user.role} />
        {/* Los sectores solo existen para el Empleado: el server no deja asignárselos a otro rol. */}
        {esEmpleado && <KeyValue label="Sectores" value={textoDeSectores(sectores)} />}
        <KeyValue label="Estado">
          <Badge label={estado} tone={tonoDelEstado} />
        </KeyValue>
        <KeyValue label="Alta" value={formatDate(user.createdAt)} />
      </KeyValueCard>
      {esEmpleado && sectores === "error" && (
        <Btn label="Reintentar" icon="sync" variant="secondary" size="md" onPress={onReintentarSectores} />
      )}
      {esEmpleado && sectores !== "error" && (
        <Btn
          label="Editar sectores"
          variant="secondary"
          size="md"
          onPress={onEditarSectores}
          disabled={sectores === null}
        />
      )}
      <Text style={[Type.meta, { color: C.ink2 }]}>{mensaje}</Text>
    </>
  );
}

export default function UserTable() {
  const C = useColors();
  const push = useToast();
  const { user: yo } = useSesionActual();

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<FiltroDeRol>("todos");
  const [selected, setSelected] = useState<AuthUser | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [creando, setCreando] = useState(false);
  const [sectores, setSectores] = useState<SectoresDelEmpleado>(null);
  const [editandoSectores, setEditandoSectores] = useState(false);
  // Evita que una respuesta tardía muestre los sectores de otra cuenta.
  const pedidoDeSectores = useRef<string | null>(null);
  const { cuentas, cargando, error, cambiarEstado, crear } = useCuentas();

  const filtered = useMemo(() => {
    return filtrarCuentas(cuentas, search, roleFilter);
  }, [cuentas, search, roleFilter]);

  const { page, totalPages, paginatedItems, setPage } = usePagination(filtered, 10);

  const cambiarBusqueda = (valor: string) => {
    setSearch(valor);
    setPage(1);
  };

  const cambiarFiltroDeRol = (valor: FiltroDeRol) => {
    setRoleFilter(valor);
    setPage(1);
  };

  const itemsDeTabs = useMemo(() => armarItemsDeTabs(cuentas), [cuentas]);

  const cargarSectores = useCallback((cuenta: AuthUser) => {
    setSectores(null);
    pedidoDeSectores.current = cuenta.id;
    if (cuenta.role !== "Empleado") return;
    apiDeSectores.pedirSectoresDeUsuario(cuenta.id)
      .then((lista) => {
        if (pedidoDeSectores.current === cuenta.id) setSectores(lista);
      })
      .catch(() => {
        if (pedidoDeSectores.current === cuenta.id) setSectores("error");
      });
  }, []);

  const abrirDetalle = useCallback(
    (cuenta: AuthUser) => {
      setSelected(cuenta);
      cargarSectores(cuenta);
    },
    [cargarSectores],
  );

  const esMiCuenta = selected?.id === yo?.id;
  const suspendida = selected?.status === "Suspendido";

  async function alternarSuspension() {
    if (!selected) return;
    setGuardando(true);
    try {
      const accion = suspendida ? "reactivar" : "suspender";
      await cambiarEstado(selected.id, accion);
      if (suspendida) {
        push(`"${selected.name}" fue reactivado.`);
      } else {
        push(`"${selected.name}" fue suspendido.`);
      }
      setSelected(null);
    } catch (e) {
      push(mensajeDeError(e, "No se pudo guardar."));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Screen>
      <PageHeader
        title="Usuarios"
        description={`${cuentas.length} cuentas registradas.`}
      >
        <Btn label="Nuevo empleado" size="md" onPress={() => setCreando(true)} />
      </PageHeader>

      <NuevoEmpleadoModal
        open={creando}
        onClose={() => setCreando(false)}
        onCrear={async (datos) => {
          const { mensaje } = await crear(datos);
          push(mensaje);
        }}
      />

      <SearchInput
        value={search}
        onChangeText={cambiarBusqueda}
        placeholder="Buscar por nombre o correo"
        autoCapitalize="none"
      />

      <View style={{ marginTop: Spacing[4] }}>
        <Tabs
          items={itemsDeTabs}
          value={roleFilter}
          onChange={cambiarFiltroDeRol}
        />
      </View>

      {error !== "" && (
        <Text style={[Type.meta, { color: C.danger, marginTop: Spacing[3] }]}>{error}</Text>
      )}

      <View>
        {paginatedItems.map((user, i) => (
          <Aparecer key={user.id} indice={i}>
            <FilaDeUsuario user={user} onPress={abrirDetalle} ultima={i === paginatedItems.length - 1} />
          </Aparecer>
        ))}

        {!cargando && filtered.length === 0 && <EmptyState title="Sin resultados." />}

        {!cargando && <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />}
      </View>

      <Modal
        open={selected !== null && !editandoSectores}
        title={selected?.name ?? ""}
        onClose={() => setSelected(null)}
        footer={
          <Btn
            label={suspendida ? "Reactivar cuenta" : "Suspender cuenta"}
            variant={suspendida ? "primary" : "danger"}
            onPress={alternarSuspension}
            loading={guardando}
            disabled={esMiCuenta}
          />
        }
      >
        {selected !== null && (
          <DetalleDeUsuario
            user={selected}
            esMiCuenta={esMiCuenta}
            suspendida={suspendida}
            sectores={sectores}
            onEditarSectores={() => setEditandoSectores(true)}
            onReintentarSectores={() => cargarSectores(selected)}
          />
        )}
      </Modal>

      {selected !== null && editandoSectores && Array.isArray(sectores) && (
        <EditarSectoresModal
          empleado={selected}
          actuales={sectores}
          onClose={() => setEditandoSectores(false)}
          onGuardados={(nuevos) => {
            setSectores(nuevos);
            setEditandoSectores(false);
            push("Sectores editados correctamente");
          }}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  line: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing[3],
  },
  body: {
    flex: 1,
    minWidth: 0,
  },
  status: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing[2],
    marginTop: 6,
  },
});

export { ErrorBoundary } from "@/components/ui/pantalla-con-error";
