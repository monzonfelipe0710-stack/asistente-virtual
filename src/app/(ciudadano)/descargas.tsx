import { useEffect, useState } from "react";
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from "react-native";

import { TarjetaDeDocumento } from "@/components/descargas/tarjeta-de-documento";
import { PantallaConEncabezadoFlotante } from "@/components/menu/encabezado";
import { Aparecer } from "@/components/ui/aparecer";
import { EmptyState } from "@/components/ui/empty-state";
import { Icon } from "@/components/ui/icon";
import { Screen } from "@/components/ui/screen";
import { SkeletonList } from "@/components/ui/skeleton-list";
import { Text } from "@/components/ui/text";
import { useToast } from "@/components/ui/toast";
import { Radius, Spacing, Type } from "@/constants/theme";
import { useColors } from "@/hooks/use-colors";
import { mensajeDeError } from "@/utils/mensaje-de-error";
import { apiDeDocumentos, apiDeTramites } from "@/services/composicion";
import type { DocumentoApi, TramitePublicadoApi } from "@/types/api";

function CabeceraDelTramite({
  tramite,
  abierto,
  cargando,
  onPress,
}: {
  tramite: TramitePublicadoApi;
  abierto: boolean;
  cargando: boolean;
  onPress: () => void;
}) {
  const C = useColors();
  const nombreDelIcono = abierto ? "chevronDown" : "chevronRight";

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ expanded: abierto }}
      style={({ pressed }) => [
        styles.cabecera,
        { backgroundColor: pressed ? C.surface2 : C.surface },
      ]}
    >
      <Text style={[Type.rowTitle, { color: C.ink, flex: 1 }]} numberOfLines={2}>
        {tramite.nombre}
      </Text>
      {cargando ? (
        <ActivityIndicator color={C.accent} />
      ) : (
        <Icon name={nombreDelIcono} size={20} color={C.ink2} />
      )}
    </Pressable>
  );
}

function ListaDeDocumentos({
  documentos,
  onDescargar,
}: {
  documentos: DocumentoApi[];
  onDescargar: (documento: DocumentoApi) => void;
}) {
  const C = useColors();

  return (
    <View style={styles.documentos}>
      {documentos.map((documento) => (
        <TarjetaDeDocumento
          key={documento.id}
          documento={documento}
          onPress={() => onDescargar(documento)}
        />
      ))}
      {documentos.length === 0 && (
        <Text style={[Type.meta, { color: C.ink2 }]}>Este trámite no tiene documentos.</Text>
      )}
    </View>
  );
}

function TramiteConDocumentos({ tramite }: { tramite: TramitePublicadoApi }) {
  const push = useToast();
  const [abierto, setAbierto] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [documentos, setDocumentos] = useState<DocumentoApi[] | null>(null);

  async function cargarDocumentos() {
    setCargando(true);
    try {
      const documentosDelTramite = await apiDeDocumentos.pedirDocumentos(tramite.id);
      setDocumentos(documentosDelTramite);
    } catch (e) {
      push(mensajeDeError(e, "No se pudieron cargar los documentos."));
      setAbierto(false);
    } finally {
      setCargando(false);
    }
  }

  async function alternar() {
    const siguiente = !abierto;
    setAbierto(siguiente);
    if (!siguiente) return;
    if (documentos !== null) return;
    if (cargando) return;
    await cargarDocumentos();
  }

  async function descargar(documento: DocumentoApi) {
    try {
      await Linking.openURL(apiDeDocumentos.urlDeDescargaPublica(documento.id));
    } catch (e) {
      push(mensajeDeError(e, "No se pudo abrir el documento."));
    }
  }

  return (
    <View>
      <CabeceraDelTramite
        tramite={tramite}
        abierto={abierto}
        cargando={cargando}
        onPress={alternar}
      />

      {abierto && documentos !== null && (
        <ListaDeDocumentos documentos={documentos} onDescargar={descargar} />
      )}
    </View>
  );
}

export default function Descargas() {
  const C = useColors();
  const [tramites, setTramites] = useState<TramitePublicadoApi[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let activo = true;
    apiDeTramites.pedirTramitesPublicados()
      .then((lista) => {
        if (activo) setTramites(lista);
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
  }, []);

  const sinTramites = !cargando && error === "" && tramites.length === 0;

  return (
    <PantallaConEncabezadoFlotante titulo="Descargas">

      <Screen>
        <Text style={[Type.lead, { color: C.ink2, marginBottom: Spacing[2] }]}>
          Formularios y notas para tus trámites.
        </Text>

        {cargando && <SkeletonList />}

        {error !== "" && <Text style={[Type.meta, { color: C.danger }]}>{error}</Text>}

        <View style={styles.lista}>
          {tramites.map((tramite, i) => (
            <Aparecer key={tramite.id} indice={i}>
              <TramiteConDocumentos tramite={tramite} />
            </Aparecer>
          ))}
        </View>

        {sinTramites && (
          <EmptyState title="Sin trámites" detalle="Todavía no hay trámites publicados." />
        )}
      </Screen>
    </PantallaConEncabezadoFlotante>
  );
}

const styles = StyleSheet.create({
  lista: {
    gap: Spacing[2],
    marginTop: Spacing[4],
  },
  cabecera: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing[3],
    paddingHorizontal: Spacing[4],
    paddingVertical: 14,
    borderRadius: Radius.xl,
  },
  documentos: {
    gap: Spacing[2],
    marginTop: Spacing[2],
    paddingLeft: Spacing[3],
  },
});

export { ErrorBoundary } from "@/components/ui/pantalla-con-error";
