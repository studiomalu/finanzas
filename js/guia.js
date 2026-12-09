// Guías ilustradas con "videíto": cuadros dibujados por código que avanzan solos, con anterior/siguiente.
import { h, s } from "./ui.js";

const NARANJA = "#f2770c", AZUL = "#3987e5", GRIS = "#383835", CLARO = "#f0efec", FONDO = "#1a1a19";

// ---------- piezas de dibujo ----------
const texto = (x, y, t, o = {}) => s("text", { x, y, fill: o.color || CLARO, "font-size": o.tam || 9, "font-weight": o.peso || 400,
  "text-anchor": o.ancla || "middle", "font-family": "system-ui, sans-serif" }, t);
const toque = (x, y, color = NARANJA) => s("g", { class: "toque" }, s("circle", { cx: x, cy: y, r: 7, fill: "none", stroke: color, "stroke-width": 2 }),
  s("circle", { cx: x, cy: y, r: 2.5, fill: color }));
const icono = (x, y, tam = 22) => s("g", {},
  s("rect", { x, y, width: tam, height: tam, rx: tam * 0.24, fill: NARANJA }),
  texto(x + tam / 2, y + tam * 0.7, "$", { tam: tam * 0.6, peso: 800, color: "#fff" }));

function telefono(...dentro) {
  return s("svg", { viewBox: "0 0 260 220", class: "dibujo", role: "img" },
    s("rect", { x: 62, y: 6, width: 136, height: 208, rx: 18, fill: "#0f0f0e", stroke: "#4a4a46", "stroke-width": 3 }),
    s("rect", { x: 112, y: 12, width: 36, height: 8, rx: 4, fill: "#000" }),
    ...dentro);
}
function compu(...dentro) {
  return s("svg", { viewBox: "0 0 260 220", class: "dibujo", role: "img" },
    s("rect", { x: 20, y: 18, width: 220, height: 150, rx: 8, fill: "#0f0f0e", stroke: "#4a4a46", "stroke-width": 3 }),
    s("rect", { x: 100, y: 170, width: 60, height: 14, fill: "#4a4a46" }), s("rect", { x: 80, y: 184, width: 100, height: 6, rx: 3, fill: "#4a4a46" }),
    ...dentro);
}
const barraNav = (y, txt = "studiomalu.com.ar/finanzas") => [s("rect", { x: 70, y, width: 120, height: 14, rx: 7, fill: GRIS }), texto(130, y + 9.5, txt, { tam: 6 })];
const hojaMenu = (items, marcado) => [
  s("rect", { x: 66, y: 120, width: 128, height: 90, rx: 10, fill: "#2b2b2e" }),
  ...items.map((t, i) => [
    i === marcado ? s("rect", { x: 70, y: 128 + i * 20, width: 120, height: 18, rx: 5, fill: "rgba(57,135,229,.35)" }) : null,
    texto(75, 140 + i * 20, t, { tam: 6.4, ancla: "start", peso: i === marcado ? 600 : 400 })]),
  toque(181, 137 + marcado * 20),
];
const pantallaInicio = () => [
  ...[0, 1, 2].flatMap(f => [0, 1, 2].map(c => (f === 1 && c === 1) ? null :
    s("rect", { x: 92 + c * 28, y: 40 + f * 34, width: 20, height: 20, rx: 5, fill: "rgba(255,255,255,.16)" }))),
  icono(120, 74, 20), texto(130, 104, "Finanzas", { tam: 6 }),
];
// conNav: deja lugar arriba para la barra del link. tocar: dibuja el toque al costado del botón (no encima del texto).
const appMini = (boton, marcar = true, conNav = false, tocar = false) => {
  const y = conNav ? 46 : 28;
  return [
    icono(74, y, 14), texto(92, y + 10.5, "Finanzas", { tam: 8, ancla: "start", peso: 700 }),
    ...[0, 1, 2].map(i => s("rect", { x: 74, y: y + 22 + i * 20, width: 112, height: 14, rx: 5, fill: FONDO, stroke: GRIS })),
    s("rect", { x: 72, y: 132, width: 116, height: 20, rx: 6, fill: marcar ? NARANJA : GRIS }),
    texto(tocar ? 122 : 130, 145, boton, { tam: 7.5, peso: 700, color: "#fff" }),
    tocar ? toque(178, 142, marcar ? "#fff" : NARANJA) : null,
  ];
};

// ---------- guías ----------
export const GUIAS = {
  iphone: { titulo: "Instalar en iPhone", pasos: [
    ["Abrí el link en Safari", "El que te pasaron: studiomalu.com.ar/finanzas.", () => telefono(...barraNav(26), ...appMini("Empezar", false, true))],
    ["Tocá Compartir", "Es el cuadradito con una flecha para arriba, abajo de todo.", () => telefono(...barraNav(26), ...appMini("Empezar", false, true),
      s("rect", { x: 66, y: 186, width: 128, height: 22, fill: "#2b2b2e" }),
      s("path", { d: "M124 202 h12 v-8 M130 190 v10 M126 193 l4 -4 l4 4", stroke: AZUL, "stroke-width": 1.6, fill: "none" }), toque(130, 196))],
    ["\"Agregar a pantalla de inicio\"", "Bajá un poco en el menú, tocala y después \"Agregar\".", () => telefono(...hojaMenu(["Copiar", "Agregar a favoritos", "Agregar a pantalla de inicio", "Imprimir"], 2))],
    ["¡Listo!", "Te queda el ícono de Finanzas como cualquier app. Abrila desde ahí.", () => telefono(...pantallaInicio(), toque(130, 84, "#fff"))],
  ]},
  android: { titulo: "Instalar en Android", pasos: [
    ["Abrí el link en Chrome", "El navegador que ya viene en el celu.", () => telefono(...barraNav(26), ...appMini("Empezar", false, true))],
    ["Tocá los tres puntitos ⋮", "Arriba a la derecha.", () => telefono(...barraNav(26, "studiomalu.com.ar/fin…"), ...appMini("Empezar", false, true),
      ...[0, 1, 2].map(i => s("circle", { cx: 182, cy: 28 + i * 5, r: 1.6, fill: CLARO })), toque(182, 33))],
    ["\"Instalar app\"", "A veces dice \"Agregar a pantalla principal\". Después tocá \"Instalar\".", () => telefono(...hojaMenu(["Nueva pestaña", "Compartir", "Instalar app", "Configuración"], 2))],
    ["¡Listo!", "Te queda el ícono de Finanzas en el celu.", () => telefono(...pantallaInicio(), toque(130, 84, "#fff"))],
  ]},
  compu: { titulo: "Instalar en la compu", pasos: [
    ["Abrí el link", "En Windows con Edge (ya viene instalado). En Mac con Safari. También sirve Chrome.", () => compu(
      s("rect", { x: 30, y: 26, width: 200, height: 14, rx: 7, fill: GRIS }), texto(110, 36, "studiomalu.com.ar/finanzas", { tam: 7 }),
      icono(110, 70, 40), texto(130, 130, "Finanzas", { tam: 9, peso: 700 }))],
    ["Instalala", "Windows (Edge): ⋯ → Aplicaciones → Instalar. Mac (Safari): Archivo → Agregar al Dock. Chrome: el ícono de pantallita en la barra.", () => compu(
      s("rect", { x: 30, y: 26, width: 200, height: 14, rx: 7, fill: GRIS }), texto(110, 36, "studiomalu.com.ar/finanzas", { tam: 7 }),
      s("rect", { x: 126, y: 44, width: 108, height: 50, rx: 6, fill: "#2b2b2e" }),
      s("rect", { x: 130, y: 64, width: 100, height: 14, rx: 4, fill: "rgba(57,135,229,.35)" }), texto(134, 58, "Aplicaciones", { tam: 6.5, ancla: "start" }),
      texto(134, 74, "Instalar Finanzas", { tam: 6.5, peso: 600, ancla: "start" }), toque(220, 71))],
    ["¡Listo!", "Abre en su propia ventana, sin barra de navegador. La encontrás en el escritorio, el menú Inicio o el Dock.", () => compu(
      s("rect", { x: 40, y: 34, width: 180, height: 118, rx: 6, fill: FONDO, stroke: GRIS }),
      ...[0, 1, 2].map(i => s("circle", { cx: 50 + i * 8, cy: 42, r: 2.5, fill: ["#ff5f57", "#febc2e", "#28c840"][i] })),
      texto(130, 45, "Finanzas", { tam: 7 }), icono(56, 58, 18),
      ...[0, 1, 2].map(i => s("rect", { x: 84, y: 60 + i * 26, width: 124, height: 20, rx: 5, fill: "#222220", stroke: GRIS })))],
  ]},
  pasar: { titulo: "Pasar tus datos del celu a la compu", pasos: [
    ["En el celu: Más → Exportar", "Se arma un archivo con todo lo que cargaste.", () => telefono(...appMini("Exportar mis datos", true, false, true))],
    ["Mandátelo a vos", "Por WhatsApp (a tu propio número) o por mail. Es un archivo chiquito.", () => telefono(
      s("rect", { x: 66, y: 24, width: 128, height: 18, fill: "#1f2c26" }), texto(130, 36, "Yo (mensaje a mí)", { tam: 7, peso: 700 }),
      s("rect", { x: 108, y: 60, width: 70, height: 36, rx: 8, fill: "#005c4b" }),
      s("rect", { x: 114, y: 66, width: 14, height: 18, rx: 2, fill: CLARO }), texto(150, 78, "respaldo", { tam: 6.5 }), texto(150, 88, ".json", { tam: 6.5 }))],
    ["En la compu: Más → Importar", "Abrí Finanzas en la compu, tocá Importar y elegí el archivo que te mandaste.", () => compu(
      s("rect", { x: 40, y: 34, width: 180, height: 118, rx: 6, fill: FONDO, stroke: GRIS }), icono(56, 46, 16),
      s("rect", { x: 80, y: 100, width: 100, height: 22, rx: 6, fill: NARANJA }), texto(122, 115, "Importar datos", { tam: 8, peso: 700, color: "#fff" }), toque(170, 111, "#fff"))],
    ["¡Listo!", "La compu queda igual que el celu. Ojo: importar reemplaza lo que había en la compu. Después cada uno sigue por su lado.", () => compu(
      s("rect", { x: 40, y: 34, width: 180, height: 118, rx: 6, fill: FONDO, stroke: GRIS }),
      s("path", { d: "M110 94 l14 14 l28 -30", stroke: "#0ca30c", "stroke-width": 6, fill: "none", "stroke-linecap": "round" }))],
  ]},
  google: { titulo: "Conectar tu Gmail", pasos: [
    ["Tocá \"Conectar con Google\"", "Se abre una ventanita de Google.", () => telefono(icono(74, 30, 14), texto(92, 40, "Finanzas", { tam: 8, ancla: "start", peso: 700 }),
      s("rect", { x: 72, y: 80, width: 116, height: 22, rx: 6, fill: "#fff" }), texto(120, 94, "Conectar con Google", { tam: 7, peso: 700, color: "#222" }), toque(178, 91))],
    ["Elegí tu cuenta", "La de Gmail donde te llegan las facturas.", () => telefono(texto(130, 40, "Elegí una cuenta", { tam: 8, peso: 700 }),
      ...[0, 1].map(i => [s("circle", { cx: 94, cy: 66 + i * 26, r: 7, fill: i ? "#7a5cff" : "#0b8043" }),
        s("rect", { x: 106, y: 62 + i * 26, width: 66, height: 8, rx: 4, fill: GRIS })]), toque(140, 66))],
    ["\"Google no verificó esta app\"", "Es normal: la app es de MAZ y no está registrada en Google. Tocá \"Avanzado\" y después \"Ir a Finanzas\". Tus datos quedan solo en tu aparato.", () => telefono(
      s("path", { d: "M130 34 l14 24 h-28 z", fill: "#fab219" }), texto(130, 54, "!", { tam: 12, peso: 800, color: "#222" }),
      texto(130, 76, "Google no verificó", { tam: 7.5, peso: 700 }), texto(130, 86, "esta app", { tam: 7.5, peso: 700 }),
      texto(96, 120, "Avanzado", { tam: 7, color: AZUL, ancla: "start" }), texto(96, 136, "Ir a Finanzas", { tam: 7, color: AZUL, ancla: "start" }), toque(158, 133))],
    ["Tildá el permiso y Continuar", "Es solo para leer los mails de tus facturas. La app nunca manda, borra ni toca nada.", () => telefono(
      texto(130, 40, "Finanzas quiere:", { tam: 8, peso: 700 }),
      s("rect", { x: 86, y: 56, width: 10, height: 10, rx: 2, fill: AZUL }), s("path", { d: "M88 61 l2 2 l4 -5", stroke: "#fff", "stroke-width": 1.5, fill: "none" }),
      s("rect", { x: 100, y: 57, width: 70, height: 8, rx: 4, fill: GRIS }),
      s("rect", { x: 112, y: 170, width: 76, height: 18, rx: 6, fill: AZUL }), texto(140, 182, "Continuar", { tam: 7, peso: 700 }), toque(178, 179))],
  ]},
};

/** Arma el reproductor de una guía. Avanza solo cada 3,2 s (salvo movimiento reducido). */
export function reproductor(clave) {
  const g = GUIAS[clave];
  let i = 0, timer = null;
  const reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lienzo = h("div", { class: "cuadro" });
  const titulo = h("h3", {}), detalle = h("p", { class: "sub" });
  const puntos = h("div", { class: "puntos" }, g.pasos.map((_, n) => h("button", { "aria-label": `Paso ${n + 1}`, onclick: () => { parar(); ir(n); } })));
  const play = h("button", { class: "btn sec chico", onclick: () => (timer ? parar() : arrancar()) });
  function ir(n) {
    i = (n + g.pasos.length) % g.pasos.length;
    const [t, d, dib] = g.pasos[i];
    lienzo.replaceChildren(dib());
    titulo.textContent = `${i + 1}. ${t}`; detalle.textContent = d;
    [...puntos.children].forEach((p, k) => p.classList.toggle("on", k === i));
  }
  function arrancar() { parar(); timer = setInterval(() => ir(i + 1), 3200); play.textContent = "⏸ Pausar"; }
  function parar() { clearInterval(timer); timer = null; play.textContent = "▶ Ver solo"; }
  ir(0); reducido ? parar() : arrancar();
  const caja = h("div", { class: "guia" }, h("h2", {}, g.titulo), lienzo, titulo, detalle,
    h("div", { class: "controles" },
      h("button", { class: "btn sec chico", onclick: () => { parar(); ir(i - 1); } }, "‹ Anterior"), puntos,
      h("button", { class: "btn sec chico", onclick: () => { parar(); ir(i + 1); } }, "Siguiente ›")),
    h("div", { class: "centro" }, play));
  caja.detener = parar;
  return caja;
}
