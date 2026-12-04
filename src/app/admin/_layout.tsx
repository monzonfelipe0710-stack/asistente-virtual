import { Redirect, useRouter, type Href } from "expo-router";
import { Drawer } from "expo-router/drawer";
import { useState } from "react";
import { ActivityIndicator, StyleSheet, View, useWindowDimensions } from "react-native";

import { DialogoCerrarSesion } from "@/components/menu/dialogo-cerrar-sesion";
import { EncabezadoFlotante } from "@/components/menu/encabezado";
import {
  cerrarMenu,
  MenuLateral,
  type ItemDeMenu,
  type SeccionDeMenu,
} from "@/components/menu/menu-lateral";
import { opcionesDelMenu } from "@/constants/opciones-del-menu";
import { PieAdmin } from "@/components/menu/pie-admin";
import { VentanaAccesibilidad } from "@/components/menu/ventana-accesibilidad";
import { Btn } from "@/components/ui/btn";
import { PantallaAviso } from "@/components/ui/pantalla-aviso";
import { useAccionesDeAcceso, useSesionActual } from "@/hooks/use-sesion";
import { useColors } from "@/hooks/use-colors";
import { usePermisos } from "@/hooks/use-permisos";
import type { Permission } from "@/constants/permisos";

const PANTALLAS: {
  pantalla: string;
  ruta: Href;
  titulo: string;
  icono: ItemDeMenu["icono"];
  grupo: string;
  permiso: Permission;
}[] = [
  { pantalla: "index", ruta: "/admin", titulo: "Resumen", icono: "home", grupo: "Principal", permiso: "dashboard" },
  { pantalla: "solicitudes", ruta: "/admin/solicitudes", titulo: "Solicitudes", icono: "checkCircle", grupo: "Principal", permiso: "solicitudes" },
  { pantalla: "tramites", ruta: "/admin/tramites", titulo: "Trámites", icono: "files", grupo: "Principal", permiso: "tramites" },
  { pantalla: "usuarios", ruta: "/admin/usuarios", titulo: "Usuarios", icono: "users", grupo: "Gestión", permiso: "usuarios" },
  { pantalla: "calificaciones", ruta: "/admin/calificaciones", titulo: "Calificaciones", icono: "checkDouble", grupo: "Sistema", permiso: "calificaciones" },
  { pantalla: "reportes", ruta: "/admin/reportes", titulo: "Reportes", icono: "chart", grupo: "Sistema", permiso: "reportes" },
];

type PantallaDelPanel = (typeof PANTALLAS)[number];

function obtenerGrupos(pantallas: PantallaDelPanel[]) {
  const grupos: string[] = [];
  for (const pantalla of pantallas) {
    if (!grupos.includes(pantalla.grupo)) {
      grupos.push(pantalla.grupo);
    }
  }
  return grupos;
}

function armarSecciones(pantallas: PantallaDelPanel[]) {
  const secciones: SeccionDeMenu[] = [];
  for (const grupo of obtenerGrupos(pantallas)) {
    const items: ItemDeMenu[] = [];
    for (const pantalla of pantallas) {
      if (pantalla.grupo === grupo) {
        items.push({ pantalla: pantalla.pantalla, titulo: pantalla.titulo, icono: pantalla.icono });
      }
    }
    secciones.push({ titulo: grupo, items });
  }
  return secciones;
}

function PantallaCargando() {
  const C = useColors();
  return (
    <View style={[styles.cargando, { backgroundColor: C.canvas }]}>
      <ActivityIndicator color={C.accent} />
    </View>
  );
}

function AccesoRestringido({
  confirmando,
  onPedirConfirmacion,
  onCancelar,
}: {
  confirmando: boolean;
  onPedirConfirmacion: () => void;
  onCancelar: () => void;
}) {
  const router = useRouter();
  const { logout } = useAccionesDeAcceso();

  return (
    <PantallaAviso
      icono="lock"
      titulo="Acceso restringido"
      texto="Tu cuenta de Ciudadano no tiene permiso para entrar al Acceso Interno."
    >
      <Btn label="Volver al asistente" variant="secondary" onPress={() => router.replace("/")} />
      <Btn label="Cerrar sesión" variant="ghost" onPress={onPedirConfirmacion} />
      <DialogoCerrarSesion open={confirmando} onClose={onCancelar} onConfirmar={logout} />
    </PantallaAviso>
  );
}

export default function LayoutAdmin() {
  const C = useColors();
  const { width } = useWindowDimensions();
  const { user, isStaff, loading } = useSesionActual();
  const { can } = usePermisos();
  const [accesibilidadAbierta, setAccesibilidadAbierta] = useState(false);
  const [confirmando, setConfirmando] = useState(false);

  if (loading) return <PantallaCargando />;

  if (!user) return <Redirect href="/login" />;

  if (user.debeCambiarPassword) return <Redirect href="/cambiar-password" />;

  if (!isStaff) {
    return (
      <AccesoRestringido
        confirmando={confirmando}
        onPedirConfirmacion={() => setConfirmando(true)}
        onCancelar={() => setConfirmando(false)}
      />
    );
  }

  const permitidas = PANTALLAS.filter((p) => can(p.permiso));

  const secciones = armarSecciones(permitidas);

  let rutaDeInicio: Href = "/admin";
  if (permitidas.length > 0) {
    rutaDeInicio = permitidas[0].ruta;
  }

  return (
    <>
      <Drawer
        drawerContent={(drawer) => (
          <MenuLateral
            drawer={drawer}
            nombre="Acceso interno"
            descripcion="Subsecretaría de Recursos Humanos"
            secciones={[
              ...secciones,
              {
                titulo: "Preferencias",
                items: [
                  {
                    titulo: "Accesibilidad",
                    icono: "access",
                    onPress: () => cerrarMenu(drawer, () => setAccesibilidadAbierta(true)),
                  },
                ],
              },
            ]}
          >
            <PieAdmin drawer={drawer} />
          </MenuLateral>
        )}
        screenOptions={{
          ...opcionesDelMenu(C, width),
          headerTransparent: true,
          header: () => <EncabezadoFlotante />,
        }}
      >
        {PANTALLAS.map((p) => (
          <Drawer.Protected key={p.pantalla} guard={can(p.permiso)} redirectTo={rutaDeInicio}>
            <Drawer.Screen name={p.pantalla} options={{ title: `ChatAP · ${p.titulo}` }} />
          </Drawer.Protected>
        ))}
      </Drawer>
      <VentanaAccesibilidad open={accesibilidadAbierta} onClose={() => setAccesibilidadAbierta(false)} />
    </>
  );
}

const styles = StyleSheet.create({
  cargando: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
