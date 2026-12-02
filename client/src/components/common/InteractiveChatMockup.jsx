import { useEffect, useRef, useState } from "react";
import ChatBotAvatar from "../ChatBotAvatar";
import MessageBubble from "../ciudadano/MessageBubble";

// Recorrido ilustrativo de una conversación de orientación sobre trámites.
const CONVERSATION = [
  {
    id: "demo-user-1",
    type: "user",
    text: "Hola, necesito saber si mi trámite está bien presentado.",
  },
  {
    id: "demo-bot-1",
    type: "bot",
    text: "¡Hola! Claro que sí. Contame de qué trámite se trata y qué información necesitás revisar.",
  },
  {
    id: "demo-user-2",
    type: "user",
    text: "¿Qué documentación necesito para la licencia anual?",
  },
  {
    id: "demo-bot-2",
    type: "bot",
    text: "Puedo orientarte sobre la Licencia anual ordinaria. Los requisitos y la documentación dependen de la información publicada para ese trámite. Si querés, podemos revisar juntos los datos disponibles antes de que inicies la gestión.",
  },
  {
    id: "demo-user-3",
    type: "user",
    text: "También necesito un certificado. ¿Cuál debería pedir?",
  },
  {
    id: "demo-bot-3",
    type: "bot",
    text: "Hay distintas opciones según lo que necesites acreditar. ¿Buscás el Certificado de servicios o la Constancia de trabajo?",
  },
];

export default function InteractiveChatMockup() {
  const [step, setStep] = useState(0);
  const [phase, setPhase] = useState("idle");
  const [draft, setDraft] = useState("");
  const [typedText, setTypedText] = useState("");
  const [sentMessages, setSentMessages] = useState([]);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(() =>
    typeof window !== "undefined" &&
    (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false)
  );
  const timerRef = useRef(null);
  const messagesRef = useRef(null);
  const sentRef = useRef(false);

  useEffect(() => {
    const media = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!media) return undefined;
    const update = (event) => setReduced(event.matches);
    media.addEventListener?.("change", update);
    return () => media.removeEventListener?.("change", update);
  }, []);

  useEffect(() => {
    if (reduced || paused) return undefined;
    const current = CONVERSATION[step];

    if (!current) {
      timerRef.current = window.setTimeout(() => {
        setSentMessages([]);
        setDraft("");
        setTypedText("");
        setPhase("idle");
        sentRef.current = false;
        setStep(0);
      }, 1800);
      return () => window.clearTimeout(timerRef.current);
    }

    if (current.type === "user") {
      if (phase === "idle") {
        // Diferimos el cambio de estado para no encadenar renders sincrónicos.
        timerRef.current = window.setTimeout(() => {
          sentRef.current = false;
          setPhase("composing");
        }, 360);
      } else if (phase === "composing" && draft.length < current.text.length) {
        timerRef.current = window.setTimeout(() => {
          setDraft(current.text.slice(0, Math.min(current.text.length, draft.length + 2)));
        }, 34);
      } else if (phase === "composing" && draft.length === current.text.length) {
        timerRef.current = window.setTimeout(() => setPhase("ready"), 420);
      } else if (phase === "ready" && !sentRef.current) {
        timerRef.current = window.setTimeout(() => {
          sentRef.current = true;
          setPhase("sending");
        }, 560);
      } else if (phase === "sending") {
        timerRef.current = window.setTimeout(() => {
          setSentMessages((items) => [...items, current]);
          setDraft("");
          setPhase("idle");
          setStep((value) => value + 1);
        }, 300);
      }
    } else if (phase === "idle") {
      timerRef.current = window.setTimeout(() => setPhase("thinking"), 320);
    } else if (phase === "thinking") {
      timerRef.current = window.setTimeout(() => {
        setTypedText(current.text.slice(0, 2));
        setPhase("writing");
      }, 650);
    } else if (phase === "writing" && typedText.length < current.text.length) {
      timerRef.current = window.setTimeout(() => {
        setTypedText(current.text.slice(0, Math.min(current.text.length, typedText.length + 3)));
      }, 26);
    } else if (phase === "writing") {
      timerRef.current = window.setTimeout(() => {
        setSentMessages((items) => [...items, current]);
        setTypedText("");
        setPhase("idle");
        setStep((value) => value + 1);
      }, 1050);
    }

    return () => window.clearTimeout(timerRef.current);
  }, [step, phase, draft, typedText, reduced, paused]);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  useEffect(() => {
    const container = messagesRef.current;
    if (container) container.scrollTo({ top: container.scrollHeight, behavior: reduced ? "auto" : "smooth" });
  }, [sentMessages, phase, draft, typedText, reduced]);

  function replay() {
    window.clearTimeout(timerRef.current);
    sentRef.current = false;
    setSentMessages([]);
    setDraft("");
    setTypedText("");
    setPhase("idle");
    setStep(0);
  }

  function sendDraft() {
    const current = CONVERSATION[step];
    if (current?.type !== "user" || phase !== "ready" || sentRef.current) return;
    sentRef.current = true;
    setPhase("sending");
  }

  const current = CONVERSATION[step];
  const visibleMessages = reduced ? CONVERSATION : sentMessages;
  const announcement = (() => {
    const items = reduced ? CONVERSATION : sentMessages;
    for (let i = items.length - 1; i >= 0; i -= 1) {
      if (items[i].type === "bot") return items[i].text;
    }
    return "";
  })();
  const showingThinking = !reduced && current?.type === "bot" && phase === "thinking";
  const isComposing = !reduced && current?.type === "user" && ["composing", "ready", "sending"].includes(phase);

  return (
    <section className="home-chat-preview" aria-label="Ejemplo ilustrativo de una conversación en ChatAP">
      <header className="home-chat-preview__header">
        <div className="flex min-w-0 items-center gap-2.5">
          <ChatBotAvatar size={32} static />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="m-0 text-sm font-bold text-ink">ChatAP</h3>
              <span className="rounded-full border border-line bg-mist px-2 py-0.5 text-[10px] font-semibold text-muted">Ejemplo ilustrativo</span>
            </div>
            <p className="m-0 text-xs text-muted">Subsecretaría de Recursos Humanos · Formosa</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {!reduced && (
            <button
              type="button"
              onClick={() => setPaused((value) => !value)}
              className="home-chat-preview__replay"
              aria-label={paused ? "Reanudar ejemplo" : "Pausar ejemplo"}
              aria-pressed={paused}
            >
              {paused ? (
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
              ) : (
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 5h4v14H6zM14 5h4v14h-4z" /></svg>
              )}
              <span>{paused ? "Reanudar" : "Pausar"}</span>
            </button>
          )}
          <button type="button" onClick={replay} className="home-chat-preview__replay" aria-label="Repetir ejemplo">
            <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12a9 9 0 019-9 9.75 9.75 0 016.7 2.7L21 8m0 0V3m0 5h-5M21 12a9 9 0 01-9 9 9.75 9.75 0 00-6.7-2.7L3 16m0 0v5m0-5h5" /></svg>
            <span>Repetir</span>
          </button>
        </div>
      </header>

      <p className="sr-only" role="status" aria-live="polite">{announcement ? `ChatAP: ${announcement}` : ""}</p>

      <div ref={messagesRef} className="home-chat-preview__messages">
        {visibleMessages.map((message) => (
          <div key={message.id} className={message.type === "user" ? "home-chat-preview__sent-group" : undefined}>
            <MessageBubble
              message={message}
              speaking={!reduced && message.type === "bot" && message.id === current?.id && phase === "writing"}
              typedText={!reduced && message.id === current?.id ? typedText : ""}
              reaction="idle"
              onFollowUp={() => {}}
              onChecklist={() => {}}
              onRate={() => {}}
            />
          </div>
        ))}
        {!reduced && current?.type === "bot" && phase === "writing" && (
          <MessageBubble
            message={current}
            speaking
            typedText={typedText}
            reaction="idle"
            onFollowUp={() => {}}
            onChecklist={() => {}}
            onRate={() => {}}
          />
        )}
        {showingThinking && (
          <div className="flex items-start gap-3 py-1" role="status">
            <ChatBotAvatar reaction="thinking" size={32} speaking static={false} />
            <div className="max-w-[85%] rounded-2xl rounded-tl-md border border-line bg-paper px-4 py-3 shadow-sm">
              <p className="m-0 text-sm text-muted">Estoy revisando tu consulta…</p>
              <div className="mt-2 flex items-center gap-1.5" aria-hidden="true">
                <span className="home-chat-preview__dot" />
                <span className="home-chat-preview__dot home-chat-preview__dot--two" />
                <span className="home-chat-preview__dot home-chat-preview__dot--three" />
              </div>
            </div>
          </div>
        )}
      </div>

      <footer className="home-chat-preview__footer">
        <div className={`home-chat-preview__composer ${isComposing ? "home-chat-preview__composer--active" : ""}`}>
          <span className="home-chat-preview__composer-text">{isComposing ? draft : "Escribí tu consulta aquí…"}{isComposing && phase === "composing" && <i className="home-chat-preview__caret" />}</span>
          <button type="button" className={`home-chat-preview__send ${phase === "sending" ? "home-chat-preview__send--sending" : ""}`} onClick={sendDraft} disabled={phase !== "ready"} aria-label="Enviar mensaje">
            {phase === "sending" ? (
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 12h14m-6-6 6 6-6 6"/></svg>
            ) : (
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="m5 12 7-7 7 7M12 5v14" /></svg>
            )}
          </button>
        </div>
      </footer>
    </section>
  );
}
