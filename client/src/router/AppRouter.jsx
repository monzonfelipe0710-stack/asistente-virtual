import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { BrowserRouter, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { TUTORIAL_TRIGGER_KEY_PREFIX } from "../lib/onboarding";
import AccessibilityMenu from "../components/common/AccessibilityMenu";
import AppRoutes from "./routes";

const BotOnboardingModal = lazy(() => import("../components/common/BotOnboardingModal"));

const EXIT_MS = 180;

function LazyOnboardingModal() {
  const { user } = useAuth();
  const [shouldLoad, setShouldLoad] = useState(false);
  const loadedRef = useRef(false);
  const pendingEventRef = useRef(null);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      try {
        if (localStorage.getItem(`${TUTORIAL_TRIGGER_KEY_PREFIX}${user?.id || "guest"}`) === "true") {
          setShouldLoad(true);
        }
      } catch {
        return;
      }
    });
    return () => cancelAnimationFrame(id);
  }, [user?.id]);

  useEffect(() => {
    const remember = (eventName) => {
      if (!loadedRef.current) pendingEventRef.current = eventName;
      setShouldLoad(true);
    };
    const onTrigger = () => remember("chatap-trigger-onboarding");
    const onForce = () => remember("chatap-force-open-tutorial");

    window.addEventListener("chatap-trigger-onboarding", onTrigger);
    window.addEventListener("chatap-force-open-tutorial", onForce);

    return () => {
      window.removeEventListener("chatap-trigger-onboarding", onTrigger);
      window.removeEventListener("chatap-force-open-tutorial", onForce);
    };
  }, []);

  useEffect(() => {
    if (!shouldLoad) return undefined;

    loadedRef.current = true;
    const eventName = pendingEventRef.current;
    pendingEventRef.current = null;
    if (!eventName) return undefined;

    const id = requestAnimationFrame(() => {
      window.dispatchEvent(new CustomEvent(eventName));
    });
    return () => cancelAnimationFrame(id);
  }, [shouldLoad]);

  if (!shouldLoad) return null;

  return (
    <Suspense fallback={null}>
      <BotOnboardingModal />
    </Suspense>
  );
}

function RouteTransition() {
  const location = useLocation();
  const [displayLocation, setDisplayLocation] = useState(location);
  const [phase, setPhase] = useState("enter");
  const prevKeyRef = useRef(location.key);
  const reduceMotion =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    if (prevKeyRef.current === location.key) return;
    prevKeyRef.current = location.key;

    if (reduceMotion) {
      // Intentional synchronization: reduced-motion mode must render the new route immediately.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDisplayLocation(location);
      setPhase("enter");
      return;
    }

    const raf = requestAnimationFrame(() => setPhase("exit"));
    const timeout = setTimeout(() => {
      setDisplayLocation(location);
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      setPhase("enter");
    }, EXIT_MS);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timeout);
    };
  }, [location, reduceMotion]);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [displayLocation.key]);

  const animationClass =
    phase === "exit" && !reduceMotion
      ? "animate-route-exit"
      : "animate-route-enter";

  return (
    <div key={displayLocation.key} className={animationClass}>
      <AppRoutes location={displayLocation} />
    </div>
  );
}

export default function AppRouter() {
  return (
    <BrowserRouter>
      <LazyOnboardingModal />
      <AccessibilityMenu />
      <RouteTransition />
    </BrowserRouter>
  );
}
