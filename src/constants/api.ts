import Constants from "expo-constants";
import { Platform } from "react-native";

const host = Constants.expoConfig?.hostUri?.split(":")[0] ?? "localhost";

// En la web se usa el proxy de metro.config.js, que reenvía /api al servidor sin pasar por CORS.
const API_POR_DEFECTO = Platform.OS === "web" ? "/api" : `http://${host}:3000/api`;

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? API_POR_DEFECTO;

export const TIMEOUT_MS = 60000;
