// Finanzas de MAZ — pantallas y eventos.
import { h, plata, nombreMes, fechaCorta, hoyISO, leerMonto, id, abrirHoja, cerrarHoja, aviso, preguntar } from "./ui.js";
import { CATEGORIAS, EMPRESAS, PROPIAS, GASTOS, empresa } from "./catalogo.js";
import { cuentasDelMes, periodoDe, mover } from "./mes.js";
import { estadoDe, totales, gastosDelMes } from "./estado.js";
import { leer, busqueda } from "./lectores.js";
import { aplicar } from "./aplicar.js";
import { exportar, importar } from "./respaldo.js";
import * as db from "./datos.js";
import * as G from "./google.js";
import { reproductor } from "./guia.js";
import { semana, avisoDelDia, calendario } from "./avisos.js";

const VERSION = "1.2.0";
const MEDIOS = ["Efectivo", "Transferencia", "Mercado Pago", "Tarjeta de crédito", "Tarjeta de débito", "Débito automático", "Otro"];
// Cuentas de este mes y del que viene (lo que vence en la semana puede caer el mes siguiente)
const proximas = () => [periodoDe(hoyISO()), mover(periodoDe(hoyISO()), 1)].flatMap(p => cuentasDelMes(D.cuentas, D.facturas, p));
const diaValido = v => { const n = parseInt(v); return n >= 1 && n <= 31 ? n : null; };
const ORDEN = { vencido: 0, nodebito: 1, pronto: 2, pendiente: 3, debito: 4, pagado: 5 };

let D = null;                          // datos en memoria
let periodo = periodoDe(hoyISO());
let pantalla = "mes";
const raiz = () => document.getElementById("app");
const cfg = (k, def = null) => D.config.find(c => c.id === k)?.valor ?? def;
const setCfg = async (k, v) => { await db.guardarConfig(k, v); await recargar(); };
async function recargar() { D = await db.todo(); }

// ---------------------------------------------------------------- navegación
function ir(p) {
  pantalla = p;
  const conMenu = ["mes", "gastos", "cuentas", "ajustes"].includes(p);
  const menu = document.getElementById("menu");
  menu.hidden = !conMenu;
  menu.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.ir === p));
  const vistas = { bienvenida, elegir, mes: vistaMes, gastos: vistaGastos, cuentas: vistaCuentas, ajustes: vistaAjustes };
  raiz().replaceChildren(...[].concat(vistas[p]()).flat(Infinity).filter(x => x != null && x !== false));
  window.scrollTo(0, 0);
}
const refrescar = () => ir(pantalla);

function cabeceraMes(titulo) {
  return h("header", { class: "cab" },
    h("div", { class: "marca" }, h("span", { class: "logo" }, "$"), h("span", {}, titulo)),
    h("div", { class: "navmes" },
      h("button", { "aria-label": "Mes anterior", onclick: () => { periodo = mover(periodo, -1); refrescar(); } }, "‹"),
      h("b", {}, nombreMes(periodo)),
      h("button", { "aria-label": "Mes siguiente", onclick: () => { periodo = mover(periodo, 1); refrescar(); } }, "›")));
}

const notaGoogle = () => h("div", { class: "nota" },
  h("b", {}, "Vas a ver \"Google no verificó esta app\"."),
  " Es normal: la app es de MAZ y todavía no está registrada en Google. Tocá ", h("b", {}, "Avanzado → Ir a Finanzas"),
  " (o ", h("b", {}, "Continuar"), ") sin problema.", h("br"), h("br"),
  "Tus datos quedan ", h("b", {}, "solo en este aparato"), ": ni MAZ ni nadie más puede verlos. ",
  "La app solo lee los mails de tus facturas y pagos; nunca manda, borra ni toca nada.");

const notaAparato = (cerrable = false) => h("div", { class: "nota amarilla" },
  h("b", {}, "Cada aparato tiene sus propios datos. "),
  "Lo que cargás en el celu no aparece en la compu (ni al revés), porque nada se guarda en internet. ",
  "Si la usás en los dos, pasá tus datos con ", h("b", {}, "Exportar / Importar"), ". ",
  h("button", { class: "link", onclick: () => abrirGuia("pasar") }, "Ver cómo se hace"),
  cerrable ? h("button", { class: "link gris", onclick: () => setCfg("avisoAparato", true).then(refrescar) }, "Entendido") : null);

function abrirGuia(clave) {
  const r = reproductor(clave);
  abrirHoja(r);
  document.getElementById("hoja").addEventListener("close", () => r.detener(), { once: true });
}

// ---------------------------------------------------------------- bienvenida
function bienvenida() {
  const botonGoogle = G.disponible()
    ? h("button", { class: "btn google", onclick: conectarGoogle }, h("b", { class: "g" }, "G"), "Conectar con Google")
    : h("button", { class: "btn google", disabled: true }, h("b", { class: "g" }, "G"), "Conectar con Google · muy pronto");
  return h("main", { class: "bienvenida" },
    h("div", { class: "marca grande" }, h("span", { class: "logo" }, "$"), h("span", {}, "Finanzas"), h("small", {}, "de MAZ")),
    h("h1", {}, "Tus cuentas del mes, en un solo lugar."),
    h("p", { class: "sub" }, "Qué tenés que pagar, qué ya pagaste, qué vence y qué venció. Y tus gastos del mes (nafta, súper…) contra un tope."),
    h("h2", {}, "¿Querés que se complete sola?"),
    h("p", { class: "sub" }, "Conectá tu Gmail y la app busca tus facturas y tus pagos. Es opcional."),
    botonGoogle,
    G.disponible() ? notaGoogle() : h("p", { class: "sub" }, "La conexión con Gmail se habilita pronto. Mientras, se usa a mano y funciona igual."),
    h("button", { class: "btn prim", onclick: () => ir("elegir") }, "Prefiero cargar todo a mano"),
    notaAparato(),
    h("p", { class: "sub centro" }, "¿Cómo la instalo? ",
      h("button", { class: "link", onclick: () => abrirGuia("iphone") }, "iPhone"), " · ",
      h("button", { class: "link", onclick: () => abrirGuia("android") }, "Android"), " · ",
      h("button", { class: "link", onclick: () => abrirGuia("compu") }, "Compu")));
}

async function conectarGoogle() {
  try {
    await G.pedirPermiso({ primeraVez: true });
    const email = await G.miMail();
    await setCfg("google", { email });
    aviso("Gmail conectado: " + email, "ok");
    if (!cfg("inicio")) ir("elegir"); else { refrescar(); revisarMails(); }
  } catch (e) { aviso(e.message, "mal"); }
}

// ---------------------------------------------------------------- elegir cuentas
let eleccion = new Map();              // clave → {nombre, cat, empresaId?, tipo?}
function elegir() {
  const yaTiene = new Set(D.cuentas.map(c => c.empresaId).filter(Boolean));
  const chip = (clave, nombre, datos) => {
    const b = h("button", { class: "chip" + (eleccion.has(clave) ? " on" : ""), "aria-pressed": String(eleccion.has(clave)),
      onclick: () => { eleccion.has(clave) ? eleccion.delete(clave) : eleccion.set(clave, datos);
        b.classList.toggle("on"); b.setAttribute("aria-pressed", String(eleccion.has(clave))); contar(); } }, nombre);
    return b;
  };
  const listo = h("button", { class: "btn prim fijo", onclick: () => eleccion.size ? completar() : aviso("Tocá al menos una cuenta.") });
  const contar = () => (listo.textContent = eleccion.size ? `Siguiente (${eleccion.size})` : "Siguiente");
  contar();
  const grupos = Object.keys(CATEGORIAS).map(cat => {
    const emps = EMPRESAS.filter(e => e.cat === cat && !e.soloPagos && !yaTiene.has(e.id));
    if (!emps.length) return null;
    return [h("div", { class: "cat" }, CATEGORIAS[cat]),
      h("div", { class: "chips" }, emps.map(e => chip(e.id, e.nombre.replace(/^Tarjeta /, ""), { nombre: e.nombre, cat: e.cat, empresaId: e.id })))];
  });
  return h("main", {},
    h("h1", {}, "¿Qué pagás todos los meses?"),
    h("p", { class: "sub" }, "Tocá tus empresas. Si conectás Gmail, la app ya sabe leer sus mails."),
    grupos,
    h("div", { class: "cat" }, "Tus cuentas propias"),
    h("p", { class: "sub chica" }, "Lo que no es de una empresa de la lista: alquiler, cuotas de un préstamo, seguro, colegio…"),
    h("div", { class: "chips" }, PROPIAS.map((p, n) => chip(`propia-${p.tipo}-${n}`, (p.tipo === "otra" ? "＋ " : "") + p.nombre, { ...p }))),
    h("p", { class: "sub chica" }, "Los pagos con Mercado Pago se reconocen solos si conectás Gmail."),
    h("div", { class: "botones" }, D.cuentas.length ? h("button", { class: "btn sec", onclick: () => { eleccion = new Map(); ir("cuentas"); } }, "Volver") : null, listo));
}

function completar() {
  const filas = [...eleccion.values()].map(e => {
    const f = { e, nombre: h("input", { value: e.tipo === "otra" ? "" : e.nombre, placeholder: "Nombre (ej: Club, Peluquería)", "aria-label": "Nombre" }),
      dia: h("input", { type: "number", min: 1, max: 31, inputmode: "numeric", placeholder: "Ej: 10", "aria-label": "Día de vencimiento" }),
      monto: h("input", { inputmode: "decimal", placeholder: "Ej: 25.000", "aria-label": "Monto aproximado" }),
      debito: h("input", { type: "checkbox" }) };
    if (e.cuotas) { f.total = h("input", { type: "number", min: 1, inputmode: "numeric", placeholder: "12" }); f.voy = h("input", { type: "number", min: 1, inputmode: "numeric", placeholder: "1" }); }
    if (!e.empresaId) f.remitente = h("input", { type: "email", placeholder: "facturas@empresa.com (opcional)", "aria-label": "Mail del que llega" });
    f.caja = h("div", { class: "tarjeta" },
      e.empresaId ? h("h3", {}, e.nombre) : h("label", {}, "Nombre", f.nombre),
      h("div", { class: "dos" }, h("label", {}, "Vence el día", f.dia), h("label", {}, "Monto aprox.", f.monto)),
      f.total ? h("div", { class: "dos" }, h("label", {}, "Cuotas en total", f.total), h("label", {}, "Este mes pago la cuota n°", f.voy)) : null,
      f.remitente ? h("label", {}, "Mail del que te llega la factura", f.remitente) : null,
      h("label", { class: "check" }, f.debito, "Débito automático (se paga solo)"));
    return f;
  });
  async function guardar() {
    const hoyP = periodoDe(hoyISO()), nuevas = [];
    for (const f of filas) {
      const nombre = (f.e.empresaId ? f.e.nombre : f.nombre.value.trim()) || f.e.nombre;
      const dia = diaValido(f.dia.value);
      const c = { id: id(), nombre, cat: f.e.cat, empresaId: f.e.empresaId || null, dia, monto: leerMonto(f.monto.value), debito: f.debito.checked };
      if (f.total) { const t = parseInt(f.total.value) || 0, v = parseInt(f.voy.value) || 1; if (t) c.cuotas = { total: t, primera: mover(hoyP, -(v - 1)) }; }
      if (f.remitente?.value.trim()) c.remitente = f.remitente.value.trim().toLowerCase();
      nuevas.push(c);
    }
    await db.guardarVarios("cuentas", nuevas);
    await db.guardarConfig("inicio", true);
    await recargar(); eleccion = new Map();
    aviso(`Listo: ${nuevas.length} cuenta${nuevas.length > 1 ? "s" : ""} agregada${nuevas.length > 1 ? "s" : ""}.`, "ok");
    ir("mes");
    if (cfg("google")) revisarMails();
  }
  raiz().replaceChildren(h("main", {},
    h("h1", {}, "Completá lo que sepas"),
    h("p", { class: "sub" }, "Si no sabés algo, dejalo vacío. Cuando llegue la factura por mail se completa sola, o lo cargás después."),
    filas.map(f => f.caja),
    h("div", { class: "botones" }, h("button", { class: "btn sec", onclick: () => ir("elegir") }, "Atrás"),
      h("button", { class: "btn prim", onclick: guardar }, "Listo"))));
  window.scrollTo(0, 0);
}

// ---------------------------------------------------------------- el mes
function vistaMes() {
  const hoy = hoyISO(), google = !!cfg("google");
  const lista = cuentasDelMes(D.cuentas, D.facturas, periodo)
    .map(c => ({ ...c, est: estadoDe(c, hoy, { google }) }))
    .sort((a, b) => ORDEN[a.est.codigo] - ORDEN[b.est.codigo] || (a.venc || "9").localeCompare(b.venc || "9"));
  const t = totales(lista, hoy);
  const g = gastosDelMes(D.gastos, cfg("topes", {}), periodo);
  const pct = n => (t.total ? (n / t.total) * 100 : 0) + "%";
  return [
    cabeceraMes("Finanzas"),
    barraGoogle(),
    !cfg("avisoAparato") ? notaAparato(true) : null,
    !D.cuentas.length ? h("div", { class: "vacio" }, h("p", {}, "Todavía no cargaste cuentas."),
      h("button", { class: "btn prim", onclick: () => ir("elegir") }, "Agregar mis cuentas")) :
    h("main", { class: "grilla" },
      h("section", { class: "kpi" },
        h("span", { class: "sub" }, "Falta pagar"), h("b", { class: "grande" }, plata(t.falta)),
        h("div", { class: "barra", role: "img", "aria-label": `Pagado ${plata(t.pagado)} de ${plata(t.total)}` },
          h("span", { class: "b-ok", style: { width: pct(t.pagado) } }), h("span", { class: "b-de", style: { width: pct(t.debito) } }),
          h("span", { class: "b-va", style: { width: pct(t.falta - t.vencido) } }), h("span", { class: "b-ve", style: { width: pct(t.vencido) } })),
        h("p", { class: "sub chica" }, `Pagado ${plata(t.pagado)} de ${plata(t.total)}`,
          t.debito ? ` · ${plata(t.debito)} se paga solo` : "", t.sinMonto ? ` · ${t.sinMonto} sin monto todavía` : ""),
        t.vencido ? h("p", { class: "rojo" }, `Vencido: ${plata(t.vencido)}`) : null,
        h("button", { class: "mini-gastos", onclick: () => ir("gastos") },
          h("span", {}, "Gastos del mes"), h("b", {}, plata(g.total)),
          g.cats.some(c => c.aviso) ? h("span", { class: "est va" }, "cerca del tope") : null)),
      recuadroSemana(),
      h("section", { class: "lista" }, lista.map(c => h("button", { class: "item", onclick: () => detalle(c) },
        h("div", {}, h("span", { class: "nom" }, c.nombre, c.cuota ? h("small", { class: "cuota" }, ` cuota ${c.cuota}`) : null),
          h("small", {}, subtitulo(c))),
        h("span", { class: "est " + c.est.clase }, textoEstado(c.est)))))),
  ];
}

function recuadroSemana() {
  const s = semana(proximas(), hoyISO());
  if (!s) return null;
  return h("section", { class: "nota amarilla semana" },
    h("b", {}, `Esta semana vence${s.cuentas.length > 1 ? "n" : ""}: ${plata(s.total)}`),
    h("ul", {}, s.cuentas.map(c => h("li", {}, `${c.nombre} · ${fechaCorta(c.venc)} · ${plata(c.monto)}`))));
}

const subtitulo = c => c.pagado
  ? `pagado ${fechaCorta(c.pagado.fecha)}${c.pagado.medio ? " · " + c.pagado.medio : ""}${c.monto != null ? " · " + plata(c.monto) : ""}`
  : [c.debito ? "débito automático" : null, c.venc ? "vence " + fechaCorta(c.venc) : "sin vencimiento",
     c.monto != null ? plata(c.monto) + (c.estimado ? " (aprox.)" : "") : "sin monto"].filter(Boolean).join(" · ");

function textoEstado(e) {
  if (e.codigo === "pronto") return e.faltan === 0 ? "vence hoy" : e.faltan === 1 ? "vence mañana" : `en ${e.faltan} días`;
  return e.texto;
}

function barraGoogle() {
  const gc = cfg("google");
  if (!gc) return G.disponible() && D.cuentas.length
    ? h("div", { class: "barra-g" }, h("span", { class: "sub chica" }, "¿Querés que se complete sola?"),
        h("button", { class: "link", onclick: () => abrirHoja(h("h2", {}, "Conectar Gmail"), notaGoogle(),
          h("button", { class: "btn google", onclick: () => { cerrarHoja(); conectarGoogle(); } }, h("b", { class: "g" }, "G"), "Conectar con Google")) }, "Conectar Gmail"))
    : null;
  const ult = cfg("ultimaRevision");
  return h("div", { class: "barra-g" },
    h("span", { class: "sub chica" }, "Gmail: " + gc.email + (ult ? " · revisado " + new Date(ult).toLocaleString("es-AR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "")),
    h("button", { class: "btn sec chico", onclick: revisarMails }, "Revisar mis mails"));
}

async function revisarMails() {
  if (!G.disponible()) return;
  const gc = cfg("google");
  try {
    if (!G.tienePermiso()) await G.pedirPermiso({ email: gc?.email });
    aviso("Revisando tus mails…");
    const vistos = new Set(D.vistos.map(v => v.id));
    const mails = await G.mailsNuevos(busqueda(D.cuentas, cfg("ultimaRevision") ? 35 : 90), vistos);
    const hoy = hoyISO();
    const res = mails.map(m => leer(m, D.cuentas, hoy)).filter(Boolean);
    const cambios = aplicar(res, D.facturas, hoy);
    await db.guardarVarios("facturas", cambios);
    const limite = new Date(Date.now() - 150 * 864e5).toLocaleDateString("sv");
    await db.guardarVarios("vistos", mails.map(m => ({ id: m.id, fecha: m.fecha })));
    for (const v of D.vistos) if (v.fecha < limite) await db.borrar("vistos", v.id);
    await db.guardarConfig("ultimaRevision", new Date().toISOString());
    await recargar(); refrescar();
    const fac = res.filter(r => r.tipo === "factura").length, pag = res.filter(r => r.tipo === "pago").length;
    aviso(mails.length ? `Revisé ${mails.length} mail${mails.length > 1 ? "s" : ""}: ${fac} factura${fac !== 1 ? "s" : ""} y ${pag} pago${pag !== 1 ? "s" : ""}.` : "No hay mails nuevos de tus cuentas.", "ok");
  } catch (e) { aviso(e.message, "mal"); }
}

function detalle(c) {
  const emp = c.empresaId && empresa(c.empresaId);
  const monto = h("input", { inputmode: "decimal", value: c.monto != null ? c.monto.toLocaleString("es-AR") : "", placeholder: "Monto" });
  const venc = h("input", { type: "date", value: c.venc || "" });
  const fecha = h("input", { type: "date", value: hoyISO() });
  const medio = h("select", {}, MEDIOS.map(m => h("option", {}, m)));
  const base = () => D.facturas.find(f => f.id === c.id) || { id: c.id, cuentaId: c.cuentaId, periodo: c.periodo, pagado: null };
  const guardarF = async cambios => {
    await db.guardar("facturas", { ...base(), monto: leerMonto(monto.value), venc: venc.value || null, origen: "manual", ...cambios });
    await recargar(); cerrarHoja(); refrescar();
  };
  abrirHoja(
    h("h2", {}, c.nombre, c.cuota ? h("small", { class: "cuota" }, ` cuota ${c.cuota}`) : null),
    h("p", { class: "sub" }, nombreMes(c.periodo), " · ", textoEstado(c.est)),
    h("div", { class: "dos" }, h("label", {}, "Monto", monto), h("label", {}, "Vence", venc)),
    h("button", { class: "btn sec", onclick: () => guardarF({}).then(() => aviso("Guardado.", "ok")) }, "Guardar cambios"),
    c.pagado
      ? [h("p", { class: "verde" }, `Pagada el ${fechaCorta(c.pagado.fecha)}${c.pagado.medio ? " con " + c.pagado.medio : ""}.`),
         h("button", { class: "btn sec", onclick: () => guardarF({ pagado: null }) }, "Deshacer: no está paga")]
      : [h("h3", {}, "¿Ya la pagaste?"),
         h("div", { class: "dos" }, h("label", {}, "Fecha", fecha), h("label", {}, "Con qué", medio)),
         h("button", { class: "btn prim", onclick: () => guardarF({ pagado: { fecha: fecha.value || hoyISO(), medio: medio.value } }).then(() => aviso("¡Bien! Marcada como pagada.", "ok")) }, "Pagué")],
    emp ? h("a", { class: "btn sec", href: emp.pago, target: "_blank", rel: "noopener noreferrer" }, `Ir a la web de ${emp.nombre.replace(/^Tarjeta /, "")} ↗`) : null);
}

// ---------------------------------------------------------------- gastos
function vistaGastos() {
  const topes = cfg("topes", {});
  const r = gastosDelMes(D.gastos, topes, periodo);
  const delMes = D.gastos.filter(g => g.fecha.startsWith(periodo)).sort((a, b) => b.fecha.localeCompare(a.fecha));
  const monto = h("input", { class: "monto-grande", inputmode: "decimal", placeholder: "$ 0", "aria-label": "Monto del gasto" });
  const nota = h("input", { placeholder: "Nota (opcional): YPF, Coto…", "aria-label": "Nota" });
  const esteMes = periodo === periodoDe(hoyISO());
  const fecha = h("input", { type: "date", value: esteMes ? hoyISO() : `${periodo}-01`, "aria-label": "Fecha" });
  async function cargar(cat) {
    const m = leerMonto(monto.value);
    if (!m) { aviso("Primero escribí cuánto gastaste."); monto.focus(); return; }
    await db.guardar("gastos", { id: id(), fecha: fecha.value || hoyISO(), monto: m, cat, nota: nota.value.trim() });
    await recargar(); refrescar(); aviso(`Anotado: ${plata(m)} en ${cat}.`, "ok");
  }
  return [
    cabeceraMes("Gastos"),
    h("main", { class: "grilla" },
      h("section", { class: "tarjeta" },
        h("h2", {}, "Anotar un gasto"), monto, nota, fecha,
        h("p", { class: "sub chica" }, "Tocá la categoría y queda guardado:"),
        h("div", { class: "chips" }, GASTOS.map(c => h("button", { class: "chip", onclick: () => cargar(c) }, c)))),
      h("section", {},
        h("div", { class: "kpi" }, h("span", { class: "sub" }, `Gastaste en ${nombreMes(periodo)}`), h("b", { class: "grande" }, plata(r.total)),
          h("button", { class: "link", onclick: editarTopes }, "Poner topes por categoría")),
        r.cats.map(c => h("div", { class: "cat-gasto" },
          h("div", { class: "fila" }, h("span", {}, c.cat), h("span", {}, plata(c.gastado), c.tope ? h("small", { class: "sub" }, ` de ${plata(c.tope)}`) : null)),
          c.tope ? h("div", { class: "barra" }, h("span", { class: c.aviso === "pasado" ? "b-ve" : c.aviso === "cerca" ? "b-va" : "b-ok",
            style: { width: Math.min(100, (c.gastado / c.tope) * 100) + "%" } })) : null,
          c.aviso === "pasado" ? h("small", { class: "rojo" }, "Te pasaste del tope") : c.aviso === "cerca" ? h("small", { class: "amarillo" }, "Ojo: llegaste al 80 % del tope") : null)),
        h("h3", {}, "Movimientos"),
        delMes.length ? delMes.map(g => h("div", { class: "item" },
          h("div", {}, h("span", { class: "nom" }, g.cat), h("small", {}, fechaCorta(g.fecha), g.nota ? " · " + g.nota : "")),
          h("span", {}, plata(g.monto), " ",
            h("button", { class: "x", "aria-label": "Borrar gasto", onclick: async () => { await db.borrar("gastos", g.id); await recargar(); refrescar(); } }, "×"))))
          : h("p", { class: "sub" }, "Todavía no anotaste gastos este mes."))),
  ];
}

function editarTopes() {
  const topes = cfg("topes", {});
  const inputs = GASTOS.map(c => [c, h("input", { inputmode: "decimal", placeholder: "sin tope", value: topes[c] ? String(topes[c]) : "" })]);
  abrirHoja(h("h2", {}, "Topes por mes"),
    h("p", { class: "sub" }, "Cuánto querés gastar como máximo por mes en cada cosa. Te avisa al 80 %."),
    inputs.map(([c, i]) => h("label", { class: "fila" }, c, i)),
    h("button", { class: "btn prim", onclick: async () => {
      const nuevo = Object.fromEntries(inputs.map(([c, i]) => [c, leerMonto(i.value)]).filter(([, v]) => v));
      await setCfg("topes", nuevo); cerrarHoja(); refrescar(); aviso("Topes guardados.", "ok");
    } }, "Guardar"));
}

// ---------------------------------------------------------------- cuentas
function vistaCuentas() {
  const porCat = Object.keys(CATEGORIAS).map(cat => [cat, D.cuentas.filter(c => c.cat === cat)]).filter(([, l]) => l.length);
  return [
    h("header", { class: "cab" }, h("div", { class: "marca" }, h("span", { class: "logo" }, "$"), h("span", {}, "Tus cuentas"))),
    h("main", {},
      h("button", { class: "btn prim", onclick: () => { eleccion = new Map(); ir("elegir"); } }, "＋ Agregar cuentas"),
      !D.cuentas.length ? h("p", { class: "sub" }, "Todavía no tenés cuentas.") : null,
      porCat.map(([cat, l]) => [h("div", { class: "cat" }, CATEGORIAS[cat]),
        l.map(c => h("button", { class: "item", onclick: () => editarCuenta(c) },
          h("div", {}, h("span", { class: "nom" }, c.nombre),
            h("small", {}, [c.dia ? `vence el ${c.dia}` : "sin día", c.monto != null ? plata(c.monto) : null, c.debito ? "débito automático" : null,
              c.cuotas ? `${c.cuotas.total} cuotas` : null].filter(Boolean).join(" · "))),
          h("span", { class: "sub" }, "editar")))]))];
}

function editarCuenta(c) {
  const nombre = h("input", { value: c.nombre });
  const dia = h("input", { type: "number", min: 1, max: 31, value: c.dia || "" });
  const monto = h("input", { inputmode: "decimal", value: c.monto != null ? c.monto.toLocaleString("es-AR") : "" });
  const debito = h("input", { type: "checkbox", checked: c.debito });
  const remitente = h("input", { type: "email", value: c.remitente || "", placeholder: "facturas@empresa.com" });
  const total = h("input", { type: "number", min: 1, value: c.cuotas?.total || "" });
  abrirHoja(h("h2", {}, "Editar cuenta"),
    h("label", {}, "Nombre", nombre),
    h("div", { class: "dos" }, h("label", {}, "Vence el día", dia), h("label", {}, "Monto de siempre", monto)),
    c.cuotas ? h("label", {}, "Cuotas en total", total) : null,
    !c.empresaId ? h("label", {}, "Mail del que llega la factura (opcional)", remitente) : null,
    h("label", { class: "check" }, debito, "Débito automático (se paga solo)"),
    h("button", { class: "btn prim", onclick: async () => {
      const n = { ...c, nombre: nombre.value.trim() || c.nombre, dia: diaValido(dia.value), monto: leerMonto(monto.value), debito: debito.checked,
        remitente: remitente.value.trim().toLowerCase() || undefined };
      if (c.cuotas) n.cuotas = { ...c.cuotas, total: parseInt(total.value) || c.cuotas.total };
      await db.guardar("cuentas", n); await recargar(); cerrarHoja(); refrescar(); aviso("Guardado.", "ok");
    } }, "Guardar"),
    h("button", { class: "btn peligro", onclick: async () => {
      cerrarHoja();
      if (!(await preguntar("¿Borrar " + c.nombre + "?", "Deja de aparecer en todos los meses, también en los anteriores.", "Borrar", true))) return;
      await db.borrar("cuentas", c.id);
      for (const f of D.facturas.filter(f => f.cuentaId === c.id)) await db.borrar("facturas", f.id);
      await recargar(); refrescar(); aviso("Cuenta borrada.");
    } }, "Borrar esta cuenta"));
}

// ---------------------------------------------------------------- más / ajustes
function vistaAjustes() {
  const gc = cfg("google");
  const archivo = h("input", { type: "file", accept: ".json,application/json", hidden: true, onchange: e => importarArchivo(e.target) });
  return [
    h("header", { class: "cab" }, h("div", { class: "marca" }, h("span", { class: "logo" }, "$"), h("span", {}, "Más"))),
    h("main", { class: "ajustes" },
      h("section", { class: "tarjeta" }, h("h2", {}, "Gmail"),
        gc ? [h("p", {}, "Conectado: ", h("b", {}, gc.email)),
              h("p", { class: "sub chica" }, "Solo lee los mails de tus cuentas y de Mercado Pago. Nunca manda, borra ni toca nada."),
              h("div", { class: "botones" }, h("button", { class: "btn sec", onclick: revisarMails }, "Revisar mis mails"),
                h("button", { class: "btn sec", onclick: async () => { G.olvidar(); await db.borrar("config", "google"); await recargar(); refrescar(); aviso("Gmail desconectado."); } }, "Desconectar"))]
           : [h("p", { class: "sub" }, "Conectalo para que las facturas y los pagos se carguen solos. Es opcional."),
              G.disponible() ? [notaGoogle(), h("button", { class: "btn google", onclick: conectarGoogle }, h("b", { class: "g" }, "G"), "Conectar con Google")]
                             : h("p", { class: "sub chica" }, "Muy pronto.")],
        h("button", { class: "link", onclick: () => abrirGuia("google") }, "Ver cómo se conecta, paso a paso")),
      h("section", { class: "tarjeta" }, h("h2", {}, "Avisos de vencimientos"),
        h("p", { class: "sub" }, "Para que te avise aunque no abras la app, sumá tus vencimientos al calendario del celu: ",
          "te avisa 3 días antes y el mismo día. Si cambian los montos o agregás cuentas, volvé a tocarlo y se actualiza."),
        h("div", { class: "botones" },
          h("button", { class: "btn prim", onclick: agregarAlCalendario }, "Agregar vencimientos al calendario"),
          "Notification" in window && Notification.permission !== "granted"
            ? h("button", { class: "btn sec", onclick: activarNotificaciones }, "Avisarme al abrir la app") : null),
        "Notification" in window && Notification.permission === "granted"
          ? h("p", { class: "sub chica" }, "✓ Al abrir la app te avisa una vez por día lo que vence en la semana.") : null),
      h("section", { class: "tarjeta" }, h("h2", {}, "Tus datos"),
        notaAparato(),
        h("div", { class: "botones" },
          h("button", { class: "btn prim", onclick: exportarDatos }, "Exportar mis datos"),
          h("button", { class: "btn sec", onclick: () => archivo.click() }, "Importar datos"), archivo),
        h("button", { class: "link", onclick: () => abrirGuia("pasar") }, "Cómo pasar los datos del celu a la compu (con imágenes)")),
      h("section", { class: "tarjeta" }, h("h2", {}, "Instalar la app"),
        h("p", { class: "sub" }, "Se instala desde el link, queda con su ícono y abre en su propia ventana."),
        h("div", { class: "botones" },
          h("button", { class: "btn sec", onclick: () => abrirGuia("iphone") }, "En iPhone"),
          h("button", { class: "btn sec", onclick: () => abrirGuia("android") }, "En Android"),
          h("button", { class: "btn sec", onclick: () => abrirGuia("compu") }, "En la compu"))),
      h("section", { class: "tarjeta" }, h("h2", {}, "Privacidad"),
        h("ul", { class: "sub" },
          h("li", {}, "Todo queda guardado solo en este aparato. No hay servidores de MAZ con tus datos."),
          h("li", {}, "Si conectás Gmail, el aparato habla directo con Google. El permiso dura una hora y no se guarda."),
          h("li", {}, "La app nunca paga nada ni entra a tus cuentas: te lleva a la web oficial y pagás vos."),
          h("li", {}, "Podés borrar todo cuando quieras."),
          h("li", {}, h("a", { href: "privacidad.html", class: "link" }, "Política de privacidad"))),
        h("button", { class: "btn peligro", onclick: borrarTodo }, "Borrar todos mis datos de este aparato")),
      h("p", { class: "pie" }, "Finanzas v" + VERSION + " · hecha por ",
        h("a", { href: "https://studiomalu.com.ar", target: "_blank", rel: "noopener" }, "MAZ Soluciones Inteligentes"), " · gratis")),
  ];
}

async function compartirArchivo(archivo, titulo, okTexto) {
  if (navigator.canShare && navigator.canShare({ files: [archivo] })) {
    try { await navigator.share({ files: [archivo], title: titulo }); return; }
    catch (e) { if (e.name === "AbortError") return; }
  }
  const url = URL.createObjectURL(archivo);
  const a = h("a", { href: url, download: archivo.name }); document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  aviso(okTexto, "ok");
}

async function agregarAlCalendario() {
  const lista = proximas();
  if (!lista.some(c => !c.pagado && !c.debito && c.venc)) { aviso("No hay vencimientos sin pagar para agregar."); return; }
  const archivo = new File([calendario(lista)], `vencimientos-${hoyISO()}.ics`, { type: "text/calendar" });
  await compartirArchivo(archivo, "Vencimientos", "Abrí el archivo que se descargó y tocá “Agregar” en tu calendario.");
}

async function activarNotificaciones() {
  const r = await Notification.requestPermission();
  if (r === "granted") { aviso("Listo: al abrir la app te aviso lo que vence en la semana.", "ok"); avisarDelDia(true); }
  else aviso("No diste permiso. Podés usar “Agregar vencimientos al calendario”.");
  refrescar();
}

/** Una notificación por día, al abrir la app (sin servidor no se puede avisar con la app cerrada: para eso, el calendario). */
async function avisarDelDia(forzar = false) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  const a = avisoDelDia(proximas(), hoyISO(), forzar ? null : cfg("ultimoAviso"));
  if (!a) return;
  try {
    const reg = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : null;
    if (reg) await reg.showNotification(a.titulo, { body: a.texto, icon: "iconos/icono-192.png", tag: "semana" });
    else new Notification(a.titulo, { body: a.texto, icon: "iconos/icono-192.png" });
    await setCfg("ultimoAviso", hoyISO());
  } catch { /* algunos navegadores no dejan: queda el recuadro y el calendario */ }
}

async function exportarDatos() {
  const txt = exportar(await db.todo());
  const nombre = `finanzas-respaldo-${hoyISO()}.json`;
  const archivo = new File([txt], nombre, { type: "application/json" });
  if (navigator.canShare?.({ files: [archivo] })) {
    try { await navigator.share({ files: [archivo], title: "Respaldo de Finanzas" }); return; }
    catch (e) { if (e.name === "AbortError") return; }
  }
  const url = URL.createObjectURL(archivo);
  const a = h("a", { href: url, download: nombre }); document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  aviso("Se descargó " + nombre + ". Mandátelo por WhatsApp o mail para abrirlo en el otro aparato.", "ok");
}

async function importarArchivo(input) {
  const f = input.files?.[0]; input.value = "";
  if (!f) return;
  try {
    const datos = importar(await f.text());
    const n = datos.cuentas.length;
    if (!(await preguntar("¿Reemplazar los datos de este aparato?", `El respaldo tiene ${n} cuenta${n !== 1 ? "s" : ""} y ${datos.gastos.length} gasto${datos.gastos.length !== 1 ? "s" : ""}. Lo que hay ahora en este aparato se reemplaza.`, "Reemplazar"))) return;
    await db.reemplazarTodo(datos); await recargar();
    aviso("Datos importados.", "ok"); ir(cfg("inicio") || n ? "mes" : "bienvenida");
  } catch (e) { aviso(e.message, "mal"); }
}

async function borrarTodo() {
  if (!(await preguntar("¿Borrar todo?", "Se borran tus cuentas, pagos y gastos de este aparato. No se puede deshacer (salvo que tengas un respaldo exportado).", "Borrar todo", true))) return;
  G.olvidar(); await db.borrarTodo(); await recargar(); aviso("Listo, no quedó nada."); ir("bienvenida");
}

// ---------------------------------------------------------------- arranque
async function arrancar() {
  try { await recargar(); }
  catch { raiz().replaceChildren(h("p", { class: "cargando" }, "Este navegador no deja guardar datos (¿modo incógnito?). Abrila en una ventana normal.")); return; }
  document.getElementById("menu").addEventListener("click", e => { const b = e.target.closest("button[data-ir]"); if (b) ir(b.dataset.ir); });
  ir(cfg("inicio") ? "mes" : "bienvenida");
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
  if (cfg("inicio")) setTimeout(() => avisarDelDia(), 1500);
}
arrancar();
