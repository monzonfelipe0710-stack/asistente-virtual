export const TUTORIAL_STORAGE_KEY_PREFIX = "chatap_tutorial_completed_";
export const TUTORIAL_TRIGGER_KEY_PREFIX = "chatap_tutorial_trigger_";
export const TUTORIAL_STEP_KEY_PREFIX = "chatap_tutorial_last_step_";

export function triggerOnboardingForUser(userId) {
  const actor = userId || "guest";
  try {
    localStorage.setItem(`${TUTORIAL_TRIGGER_KEY_PREFIX}${actor}`, "true");
    window.dispatchEvent(new CustomEvent("chatap-trigger-onboarding"));
  } catch {
    return;
  }
}

export function forceOpenTutorial() {
  try {
    window.dispatchEvent(new CustomEvent("chatap-force-open-tutorial"));
  } catch {
    return;
  }
}

export function resetTutorialForUser(userId) {
  const actor = userId || "guest";
  try {
    localStorage.removeItem(`${TUTORIAL_STORAGE_KEY_PREFIX}${actor}`);
    localStorage.removeItem(`${TUTORIAL_TRIGGER_KEY_PREFIX}${actor}`);
    localStorage.removeItem(`${TUTORIAL_STEP_KEY_PREFIX}${actor}`);
    window.dispatchEvent(new CustomEvent("chatap-force-open-tutorial"));
  } catch {
    return;
  }
}
