// Enlaces markdown que agrega el servidor ("[Fuente oficial: nombre](url)", con [ ] \ escapados en
// el nombre), negritas y URL sueltas. Solo se enlazan URL http(s).
const PATRON = /(\[(?:\\.|[^\]\\\n])*\]\(https?:\/\/[^\s)]+\)|\*\*[^*]+\*\*|https?:\/\/[^\s)]+)/gi;
const ENLACE = /^\[((?:\\.|[^\]\\\n])*)\]\((https?:\/\/[^\s)]+)\)$/i;

/** Parte una línea de respuesta en pedazos de texto, negrita y enlace. */
export function partirTextoEnLinea(texto) {
  return String(texto ?? "")
    .split(PATRON)
    .filter((parte) => parte !== "")
    .map((parte) => {
      const enlace = ENLACE.exec(parte);
      if (enlace) return { tipo: "enlace", texto: enlace[1].replace(/\\([[\]\\])/g, "$1"), url: enlace[2] };
      if (parte.startsWith("**") && parte.endsWith("**") && parte.length > 4) return { tipo: "negrita", texto: parte.slice(2, -2) };
      if (/^https?:\/\//i.test(parte)) {
        const url = parte.replace(/[.,;!?]+$/, "");
        const cola = parte.slice(url.length);
        return cola ? [{ tipo: "enlace", texto: url, url }, { tipo: "texto", texto: cola }] : { tipo: "enlace", texto: url, url };
      }
      return { tipo: "texto", texto: parte };
    })
    .flat();
}
