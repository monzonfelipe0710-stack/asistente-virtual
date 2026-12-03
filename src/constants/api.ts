import Constants from "expo-constants";

const host = Constants.expoConfig?.hostUri?.split(":")[0] ?? "localhost";

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? `http://${host}:3000/api`;

export const TIMEOUT_MS = 60000;
