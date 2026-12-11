// ================== CONFIGURACIÓN ==================
const ANIO = 2026;          // Año del calendario
const MES = 12;             // Diciembre
const TOTAL_DIAS = 24;      // Cambia a 25 si quieres incluir Navidad
const ARCHIVO_CONTENIDO = "contenido.json";

// Para pruebas: index.html?fecha=2026-12-10 simula esa fecha
// Para editar contenido: index.html?admin=1
// =====================================================

const params = new URLSearchParams(location.search);
const ES_ADMIN = params.get("admin") === "1";

const KEY_ABIERTOS = "adviento_abiertos_" + ANIO;
const KEY_BORRADOR = "adviento_borrador_" + ANIO;

let contenido = {};   // { "1": {titulo, texto, imagen, enlace, enlaceTexto}, ... }
let diaActual = null; // día abierto en el modal

const $ = (id) => document.getElementById(id);

// ---------- Fecha del dispositivo ----------
function fechaHoy() {
  const f = params.get("fecha");
  if (f && /^\d{4}-\d{2}-\d{2}$/.test(f)) {
    const [y, m, d] = f.split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date(); // fecha del dispositivo
}

function estaDesbloqueado(dia) {
  const hoy = fechaHoy();
  const fechaDia = new Date(ANIO, MES - 1, dia);
  const hoySinHora = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  return hoySinHora >= fechaDia;
}

function esHoy(dia) {
  const h = fechaHoy();
  return h.getFullYear() === ANIO && h.getMonth() === MES - 1 && h.getDate() === dia;
}

// ---------- Almacenamiento local ----------
function leerLS(key, defecto) {
    try { return JSON.parse(localStorage.getItem(key)) ?? defecto; }
  catch { return defecto; }
}
function guardarLS(key, valor) {
  try { localStorage.setItem(key, JSON.stringify(valor)); } catch {}
}

// ---------- Carga de contenido ----------
async function cargarContenido() {
  let base = {};
  try {
    const r = await fetch(ARCHIVO_CONTENIDO, { cache: "no-store" });
    if (r.ok) base = await r.json();
  } catch { /* sin archivo: se usa vacío */ }

  // En modo admin, el borrador local tiene prioridad
  contenido = ES_ADMIN ? { ...base, ...leerLS(KEY_BORRADOR, {}) } : base;
}

// ---------- Cuenta regresiva a Navidad ----------
function actualizarCuenta() {
  const hoy = fechaHoy();
  const hoySinHora = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  const navidad = new Date(ANIO, 11, 25);
  const dias = Math.round((navidad - hoySinHora) / 86400000);
  const el = $("cuenta-regresiva");

  if (dias > 1) el.innerHTML = `Faltan <strong>${dias}</strong> días para Navidad`;
  else if (dias === 1) el.innerHTML = ` Falta <strong>1</strong> día para Navidad`;
  else if (dias === 0) el.innerHTML = `🎄 ¡Hoy es Navidad! ¡Feliz Navidad!`;
  else el.innerHTML = `La Navidad de ${ANIO} ya pasó`;
}

// ---------- Dibujar calendario ----------
function dibujar() {
  const cont = $("calendario");
  cont.innerHTML = "";
  const abiertos = leerLS(KEY_ABIERTOS, []);

  for (let d = 1; d <= TOTAL_DIAS; d++) {
    const libre = estaDesbloqueado(d);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "dia";
    if (!libre) btn.classList.add("bloqueado");
    if (libre && esHoy(d)) btn.classList.add("hoy");
    if (libre && abiertos.includes(d)) btn.classList.add("abierto");

    const num = document.createElement("span");
    num.textContent = d;
    btn.appendChild(num);

    if (libre && !contenido[d]) {
      const s = document.createElement("span");
      s.className = "sin-contenido";
      s.textContent = "(vacío)";
      btn.appendChild(s);
    }

    // Todo día que aún no se ha abierto viene envuelto como regalo
    // y los ya abiertos muestran la envoltura abierta
    if (libre && abiertos.includes(d)) btn.appendChild(crearEnvolturaAbierta());
    else btn.appendChild(crearRegalo(d, libre));

    btn.setAttribute("aria-label", libre ? `Día ${d}` : `Día ${d}, bloqueado`);
    btn.addEventListener("click", () => clicDia(d, btn, libre));
    cont.appendChild(btn);
  }

  const hoy = fechaHoy();
  $("estado-fecha").textContent =
    "Esposita, hoy es " + hoy.toLocaleDateString("es", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  actualizarCuenta();
}

// ---------- Interacción ----------
const REDUCIR_MOVIMIENTO = matchMedia("(prefers-reduced-motion: reduce)").matches;
const COLORES_PAPEL = ["var(--dorado)", "var(--crema)", "var(--rojo)", "var(--verde-claro)", "#fff"];
let animando = false;   // true mientras se rompe un regalo
let origenModal = null; // tarjeta desde la que se abrió el modal

// Regalo: dos mitades de papel (con cinta y lazo), etiqueta con el número y candado
function crearRegalo(d, libre) {
  const regalo = document.createElement("span");
  regalo.className = "regalo";
  regalo.setAttribute("aria-hidden", "true");

  for (const lado of ["papel-a", "papel-b"]) {
    const mitad = document.createElement("span");
    mitad.className = "papel " + lado;
    mitad.innerHTML = '<i class="cinta-v"></i><i class="cinta-h"></i><i class="lazo"><b></b></i>';
    regalo.appendChild(mitad);
  }

  const tag = document.createElement("span");
  tag.className = "etiqueta";
  tag.textContent = d;
  regalo.appendChild(tag);

  if (!libre) {
    // Un cascanueces con lanza custodia cada regalo bloqueado
    const g = document.createElement("span");
    g.className = "guardian";
    g.style.setProperty("--i", d % 5); // para que no se balanceen todos a la vez
    g.innerHTML = SVG_CASCANUECES;
    regalo.appendChild(g);
  }
  return regalo;
}

const SVG_CASCANUECES = `
<svg viewBox="0 0 48 94" xmlns="http://www.w3.org/2000/svg" focusable="false">
  <!-- lanza -->
  <line x1="42" y1="16" x2="42" y2="90" stroke="#7a4a1e" stroke-width="2.2" stroke-linecap="round"/>
  <polygon points="42,4 45,17 39,17" fill="#f2c14e" stroke="#c9962a" stroke-width=".6"/>
  <!-- botas y piernas -->
  <rect x="11" y="72" width="8" height="12" fill="#fff8e7"/><rect x="21" y="72" width="8" height="12" fill="#fff8e7"/>
  <rect x="10" y="83" width="10" height="6" rx="1.5" fill="#1b1b1b"/><rect x="20" y="83" width="10" height="6" rx="1.5" fill="#1b1b1b"/>
  <!-- base -->
  <rect x="5" y="89" width="38" height="4" rx="1.5" fill="#6b3f1d"/>
  <!-- brazos -->
  <rect x="2" y="47" width="7" height="21" rx="3.2" fill="#b3202a"/>
  <rect x="31" y="47" width="7" height="21" rx="3.2" fill="#b3202a"/>
  <circle cx="5.5" cy="69" r="3.2" fill="#fff8e7"/><circle cx="38" cy="69" r="3.2" fill="#fff8e7"/>
  <!-- casaca -->
  <rect x="8" y="44" width="24" height="29" rx="3" fill="#b3202a"/>
  <rect x="8" y="64" width="24" height="4" fill="#1b1b1b"/><rect x="17" y="63.5" width="6" height="5" rx="1" fill="#f2c14e"/>
  <circle cx="20" cy="51" r="1.5" fill="#f2c14e"/><circle cx="20" cy="57" r="1.5" fill="#f2c14e"/>
  <rect x="5" y="44" width="10" height="4" rx="1.5" fill="#f2c14e"/><rect x="25" y="44" width="10" height="4" rx="1.5" fill="#f2c14e"/>
  <!-- cara y mandíbula -->
  <rect x="11" y="23" width="18" height="15" rx="4" fill="#f3d2b0"/>
  <rect x="12" y="37" width="16" height="8" rx="2.5" fill="#e8bf98"/>
  <line x1="12.5" y1="41" x2="27.5" y2="41" stroke="#7a3b2e" stroke-width="1"/>
  <circle cx="16" cy="29" r="1.6" fill="#1b1b1b"/><circle cx="24" cy="29" r="1.6" fill="#1b1b1b"/>
  <circle cx="14.2" cy="33.5" r="2" fill="#e88a8a" opacity=".7"/><circle cx="25.8" cy="33.5" r="2" fill="#e88a8a" opacity=".7"/>
  <path d="M13 35.5 Q20 31.5 27 35.5 Q20 38.5 13 35.5Z" fill="#fff"/>
  <!-- chacó -->
  <rect x="10" y="3" width="20" height="21" rx="2" fill="#1b1b1b"/>
  <rect x="10" y="19" width="20" height="3.5" fill="#f2c14e"/>
  <polygon points="20,7 21.6,11 25.5,11 22.3,13.4 23.5,17.2 20,14.9 16.5,17.2 17.7,13.4 14.5,11 18.4,11" fill="#f2c14e"/>
  <circle cx="20" cy="2.6" r="2.6" fill="#b3202a"/>
</svg>`;

// Envoltura abierta: cuatro esquinas de papel desplegadas y un trozo de cinta suelta
function crearEnvolturaAbierta() {
  const a = document.createElement("span");
  a.className = "abierta";
  a.setAttribute("aria-hidden", "true");
  a.innerHTML = '<i class="solapa s1"></i><i class="solapa s2"></i><i class="solapa s3"></i><i class="solapa s4"></i><i class="cinta-suelta"></i>';
  return a;
}

// Trocitos de papel que salen disparados al romper
function confeti(btn) {
  for (let i = 0; i < 16; i++) {
    const t = document.createElement("span");
    const ang = Math.random() * Math.PI * 2;
    const dist = 70 + Math.random() * 90;
    t.className = "trozo";
    t.style.background = COLORES_PAPEL[i % COLORES_PAPEL.length];
    t.style.setProperty("--dx", Math.cos(ang) * dist + "px");
    t.style.setProperty("--dy", Math.sin(ang) * dist + 40 + "px");
    t.style.setProperty("--rot", (Math.random() * 720 - 360) + "deg");
    btn.appendChild(t);
  }
}

function clicDia(d, btn, libre) {
  if (animando) return;
  if (!libre && !ES_ADMIN) {
    btn.classList.remove("sacudir");
    void btn.offsetWidth; // reinicia animación
    btn.classList.add("sacudir");
    return;
  }
  const yaAbierto = leerLS(KEY_ABIERTOS, []).includes(d);
  if (libre && !yaAbierto && !REDUCIR_MOVIMIENTO) { romperRegalo(d, btn); return; }
  abrirModal(d, libre, btn);
}

// Primera apertura: tiembla, se rompe el papel y luego se abre el contenido
function romperRegalo(d, btn) {
  animando = true;
  confeti(btn);
  // La envoltura abierta queda debajo del papel que se está rompiendo
  btn.insertBefore(crearEnvolturaAbierta(), btn.querySelector(".regalo"));
  btn.classList.add("rompiendo", "abierto");
  setTimeout(() => { animando = false; abrirModal(d, true, btn); }, 800);
}

function abrirModal(d, libre, origen) {
  diaActual = d;
  origenModal = origen || null;
  mostrarVista(d, libre);

  const modal = $("modal");
  modal.classList.remove("cerrando");
  fijarOrigenModal();
  modal.showModal();
  document.documentElement.classList.add("modal-abierto"); // bloquea el scroll de la página
  iniciarMusica(d); // si el día tiene una canción de Spotify, empieza a sonar
  revelarFoto();

  if (libre) {
    const abiertos = leerLS(KEY_ABIERTOS, []);
    if (!abiertos.includes(d)) { abiertos.push(d); guardarLS(KEY_ABIERTOS, abiertos); }
    // El calendario se redibuja al cerrar el modal (evento "close")
  }
}

// El modal crece desde el centro de la tarjeta y vuelve a ella al cerrarse
function fijarOrigenModal() {
  if (!origenModal || !document.contains(origenModal)) return;
  const r = origenModal.getBoundingClientRect();
  const modal = $("modal");
  modal.style.setProperty("--dx", r.left + r.width / 2 - innerWidth / 2 + "px");
  modal.style.setProperty("--dy", r.top + r.height / 2 - innerHeight / 2 + "px");
}

function cerrarModal() {
  const modal = $("modal");
  if (!modal.open || modal.classList.contains("cerrando")) return;
  detenerMusica(); // la música se detiene al empezar a cerrar
  if (REDUCIR_MOVIMIENTO) { modal.close(); return; }

  fijarOrigenModal();
  modal.classList.add("cerrando");
  let hecho = false;
  const fin = () => {
    if (hecho) return;
    hecho = true;
    modal.classList.remove("cerrando");
    modal.close();
  };
  modal.addEventListener("animationend", (e) => { if (e.target === modal) fin(); }, { once: false });
  setTimeout(fin, 450); // respaldo
}

// Descarga la foto del día al hacer clic en la polaroid
async function descargarFoto() {
  const img = $("modal-imagen");
  const src = img.currentSrc || img.src;
  if (!src) return;
  const ext = (src.split("?")[0].match(/\.(jpe?g|png|webp|gif|avif)$/i) || [, "jpg"])[1].toLowerCase();
  const nombre = `calendario-adviento-dia-${diaActual}.${ext}`;

  const bajar = (href) => {
    const a = document.createElement("a");
    a.href = href;
    a.download = nombre;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  try {
    // Con blob la descarga funciona incluso con imágenes de otro dominio (si lo permiten)
    const r = await fetch(src);
    if (!r.ok) throw new Error();
    const url = URL.createObjectURL(await r.blob());
    bajar(url);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch {
    bajar(src); // respaldo: descarga directa (o abre la imagen si el sitio lo impide)
  }
}

// ---------- Música (Spotify) ----------
// Convierte un enlace de Spotify en su URI ("spotify:track:ID"); null si no es de Spotify
function uriSpotify(url) {
  const m = /^https?:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(track|album|playlist|episode)\/([A-Za-z0-9]+)/i.exec(url || "");
  return m ? `spotify:${m[1].toLowerCase()}:${m[2]}` : null;
}

let spotifyApi = null;        // API de iframes de Spotify (se carga una sola vez)
let spotifyApiPromesa = null;
let controladorMusica = null; // reproductor del modal abierto
let tokenMusica = 0;          // evita que un reproductor tardío arranque con el modal ya cerrado

function cargarApiSpotify() {
  if (spotifyApi) return Promise.resolve(spotifyApi);
  if (!spotifyApiPromesa) {
    spotifyApiPromesa = new Promise((ok, fallo) => {
      window.onSpotifyIframeApiReady = (api) => { spotifyApi = api; ok(api); };
      const s = document.createElement("script");
      s.src = "https://open.spotify.com/embed/iframe-api/v1";
      s.async = true;
      s.onerror = () => { spotifyApiPromesa = null; fallo(); };
      document.head.appendChild(s);
    });
  }
  return spotifyApiPromesa;
}

// Crea el reproductor y lo pone a sonar. El clic que abrió el día cuenta como permiso del usuario.
async function iniciarMusica(d) {
  detenerMusica();
  const uri = uriSpotify(contenido[d]?.enlace);
  if (!uri) return;
  const mi = ++tokenMusica;
  try {
    const api = await cargarApiSpotify();
    if (mi !== tokenMusica) return; // el modal ya se cerró o cambió de día
    const cont = $("modal-musica-player");
    cont.innerHTML = "";
    const destino = document.createElement("div");
    cont.appendChild(destino);
    api.createController(destino, { uri, width: "100%", height: 80, theme: "0" }, (ctl) => {
      if (mi !== tokenMusica) { try { ctl.destroy(); } catch {} return; }
      controladorMusica = ctl;
      ctl.addListener("ready", () => { if (mi === tokenMusica) ctl.play(); });
    });
  } catch { /* sin conexión: el reproductor simplemente no aparece */ }
}

function detenerMusica() {
  tokenMusica++;
  try { controladorMusica?.pause(); controladorMusica?.destroy(); } catch {}
  controladorMusica = null;
  $("modal-musica-player").innerHTML = "";
}

// ---------- Descargar la carta completa como imagen (PNG) ----------
// Se dibuja en un canvas (sin librerías): título, polaroid con la foto y el mensaje completo.
const FUENTE_TITULO = '"Great Vibes", "Snell Roundhand", "Brush Script MT", cursive';
const FUENTE_TEXTO = '"Cormorant Garamond", Georgia, "Times New Roman", serif';

function cargarImagen(src) {
  return new Promise((ok, fallo) => {
    const im = new Image();
    im.crossOrigin = "anonymous"; // necesario para poder exportar el canvas
    im.onload = () => ok(im);
    im.onerror = fallo;
    im.src = src;
  });
}

// Parte un texto en líneas que quepan en "ancho" (mide con el ctx ya configurado)
function partirLineas(ctx, texto, ancho) {
  const lineas = [];
  for (const parrafo of texto.split(/\n+/)) {
    let actual = "";
    for (const palabra of parrafo.split(/\s+/).filter(Boolean)) {
      const prueba = actual ? actual + " " + palabra : palabra;
      if (actual && ctx.measureText(prueba).width > ancho) { lineas.push({ t: actual, fin: false }); actual = palabra; }
      else actual = prueba;
    }
    if (actual) lineas.push({ t: actual, fin: true }); // última línea del párrafo: no se justifica
  }
  return lineas;
}

function trazoRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h);
}

async function dibujarCarta(conFoto) {
  const c = contenido[diaActual] || {};
  const titulo = (c.titulo || "").trim() || "¡Sorpresa!";
  const texto = (c.texto || "").trim() || "Todavía no hay contenido para este día.";
  const pie = `Día ${diaActual} · Diciembre ${ANIO}`;

  // Fuentes y foto listos antes de medir
  try {
    await Promise.all([
      document.fonts.load(`64px ${FUENTE_TITULO}`),
      document.fonts.load(`500 30px ${FUENTE_TEXTO}`),
      document.fonts.load(`600 30px ${FUENTE_TEXTO}`),
    ]);
  } catch {}
  let foto = null;
  if (conFoto && c.imagen) { try { foto = await cargarImagen($("modal-imagen").currentSrc || c.imagen); } catch {} }

  const W = 1080, M = 96;              // ancho total y margen interior
  const IW = W - M * 2;                // ancho útil
  const medir = document.createElement("canvas").getContext("2d");

  medir.font = `64px ${FUENTE_TITULO}`;
  const lTitulo = partirLineas(medir, titulo, IW);
  const altoTitulo = lTitulo.length * 78;

  medir.font = `500 34px ${FUENTE_TEXTO}`;
  const lTexto = partirLineas(medir, texto, IW);
  const altoLinea = 52;

  const PW = Math.round(IW * 0.86);    // ancho de la polaroid
  const FS = PW - 48;                  // lado de la foto (cuadrada)
  const altoPolaroid = foto ? 24 + FS + 18 + 64 : 0;

  const H = Math.ceil(M + 30 + altoTitulo + 60 + (foto ? altoPolaroid + 90 : 20) + lTexto.length * altoLinea + M + 20);

  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d");
  const rojo = "#b3202a", rojoOsc = "#7d1219", verde = "#1f7a45";

  // Papel + doble marco (rojo y verde), como la carta del modal
  ctx.fillStyle = "#fffdf9"; ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W / 2, 0, 0, W / 2, 0, W * .8);
  g.addColorStop(0, "#ffffff"); g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H * .5);
  ctx.lineWidth = 5; ctx.strokeStyle = rojo; trazoRect(ctx, 26, 26, W - 52, H - 52, 4); ctx.stroke();
  ctx.lineWidth = 2; ctx.strokeStyle = verde; trazoRect(ctx, 40, 40, W - 80, H - 80, 2); ctx.stroke();

  let y = M + 30;

  // Título
  ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
  ctx.fillStyle = rojoOsc; ctx.font = `64px ${FUENTE_TITULO}`;
  for (const l of lTitulo) { y += 58; ctx.fillText(l.t, W / 2, y); y += 20; }
  ctx.fillStyle = verde; ctx.font = `600 24px ${FUENTE_TEXTO}`;
  y += 34; ctx.fillText("❄   ✦   ❄", W / 2, y); y += 26;

  // Polaroid con la foto
  if (foto) {
    y += 40;
    const cx = W / 2, cy = y + altoPolaroid / 2;
    ctx.save();
    ctx.translate(cx, cy); ctx.rotate(-2.5 * Math.PI / 180);
    ctx.shadowColor = "rgba(0,0,0,.32)"; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12;
    ctx.fillStyle = "#fffdf8"; ctx.fillRect(-PW / 2, -altoPolaroid / 2, PW, altoPolaroid);
    ctx.shadowColor = "transparent";
    // foto recortada a cuadrado (cover)
    const lado = Math.min(foto.naturalWidth, foto.naturalHeight);
    const sx = (foto.naturalWidth - lado) / 2, sy = (foto.naturalHeight - lado) / 2;
    ctx.drawImage(foto, sx, sy, lado, lado, -PW / 2 + 24, -altoPolaroid / 2 + 24, FS, FS);
    // leyenda
    ctx.fillStyle = rojoOsc; ctx.font = `44px ${FUENTE_TITULO}`; ctx.textAlign = "center";
    ctx.fillText(pie, 0, -altoPolaroid / 2 + 24 + FS + 18 + 44);
    // cinta adhesiva
    ctx.rotate(3 * Math.PI / 180);
    ctx.fillStyle = "rgba(255,248,231,.85)"; ctx.fillRect(-60, -altoPolaroid / 2 - 18, 120, 34);
    ctx.fillStyle = "rgba(179,32,42,.45)";
    for (let i = -60; i < 60; i += 24) ctx.fillRect(i + 12, -altoPolaroid / 2 - 18, 12, 34);
    ctx.restore();
    y += altoPolaroid + 50;
  }

  // Mensaje completo, justificado
  ctx.textAlign = "left"; ctx.font = `500 34px ${FUENTE_TEXTO}`;
  y += 20;
  lTexto.forEach((l, i) => {
    y += altoLinea;
    const palabras = l.t.split(" ");
    let x = M;
    const sinEsp = palabras.reduce((a, p) => a + ctx.measureText(p).width, 0);
    const esp = !l.fin && palabras.length > 1 ? (IW - sinEsp) / (palabras.length - 1) : ctx.measureText(" ").width;
    ctx.fillStyle = "#3b2a2a";
    palabras.forEach((p, k) => {
      if (i === 0 && k === 0) { // inicial roja y más grande
        ctx.fillStyle = rojo; ctx.font = `600 46px ${FUENTE_TEXTO}`;
        const ini = p[0]; ctx.fillText(ini, x, y); x += ctx.measureText(ini).width;
        ctx.fillStyle = "#3b2a2a"; ctx.font = `500 34px ${FUENTE_TEXTO}`;
        ctx.fillText(p.slice(1), x, y); x += ctx.measureText(p.slice(1)).width + esp;
      } else { ctx.fillText(p, x, y); x += ctx.measureText(p).width + esp; }
    });
  });

  return cv;
}

async function descargarCarta() {
  const btn = $("btn-carta");
  const etiqueta = btn.textContent;
  btn.disabled = true; btn.textContent = "Preparando…";
  try {
    let cv = await dibujarCarta(true), blob = null;
    try { blob = await new Promise((ok) => cv.toBlob(ok, "image/png")); }
    catch { blob = null; } // canvas "contaminado": la foto viene de un sitio sin permiso CORS
    if (!blob) { cv = await dibujarCarta(false); blob = await new Promise((ok) => cv.toBlob(ok, "image/png")); }

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `carta-adviento-dia-${diaActual}.png`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch {
    alert("No se pudo generar la imagen. Inténtalo de nuevo.");
  } finally {
    btn.disabled = false; btn.textContent = etiqueta;
  }
}

function revelarFoto() {
  const f = $("modal-foto");
  f.classList.remove("revelando");
  void f.offsetWidth; // reinicia animación
  if (!f.hidden) f.classList.add("revelando");
}

function mostrarVista(d, libre) {
  $("modal-form").hidden = true;
  $("modal-vista").hidden = false;

  const c = contenido[d];
  $("modal-titulo").textContent = c?.titulo || (libre ? "¡Sorpresa!" : "Sin título");
  $("modal-texto").textContent = c?.texto || "Todavía no hay contenido para este día.";

  const foto = $("modal-foto");
  const img = $("modal-imagen");
  if (c?.imagen) {
    img.onerror = () => { foto.hidden = true; }; // si la imagen no carga, no se muestra el marco vacío
    img.src = c.imagen;
    $("modal-pie").textContent = `Día ${d} · Diciembre ${ANIO}`;
    foto.hidden = false;
  } else {
    foto.hidden = true;
    img.removeAttribute("src");
  }

  // Enlace de Spotify → reproductor integrado (el botón de enlace se oculta); otro enlace → botón
  const a = $("modal-enlace");
  const esMusica = !!uriSpotify(c?.enlace);
  $("modal-musica").hidden = !esMusica;
  $("modal-musica-pie").textContent = esMusica ? (c.enlaceTexto || "") : "";
  $("modal-musica-pie").hidden = !(esMusica && c.enlaceTexto);
  if (!esMusica && c?.enlace && /^https?:\/\//i.test(c.enlace)) {
    a.href = c.enlace;
    a.textContent = c.enlaceTexto || "Ver más";
    a.hidden = false;
  } else { a.hidden = true; }

  $("btn-editar").hidden = !ES_ADMIN;
}

// ---------- Edición (admin) ----------
function abrirFormulario() {
  const c = contenido[diaActual] || {};
  $("form-titulo-dia").textContent = `Editar día ${diaActual}`;
  $("f-titulo").value = c.titulo || "";
  $("f-texto").value = c.texto || "";
  $("f-imagen").value = c.imagen || "";
  $("f-enlace").value = c.enlace || "";
  $("f-enlace-texto").value = c.enlaceTexto || "";
  $("modal-vista").hidden = true;
  $("modal-form").hidden = false;
}

function guardarFormulario(e) {
  e.preventDefault();
  contenido[diaActual] = {
    titulo: $("f-titulo").value.trim(),
    texto: $("f-texto").value.trim(),
    imagen: $("f-imagen").value.trim(),
    enlace: $("f-enlace").value.trim(),
    enlaceTexto: $("f-enlace-texto").value.trim()
  };
  guardarLS(KEY_BORRADOR, contenido);
  mostrarVista(diaActual, estaDesbloqueado(diaActual));
  dibujar();
}

function exportar() {
  const blob = new Blob([JSON.stringify(contenido, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "contenido.json";
  a.click();
  URL.revokeObjectURL(url);
}

function importar(e) {
  const archivo = e.target.files[0];
  if (!archivo) return;
  const lector = new FileReader();
  lector.onload = () => {
    try {
      const datos = JSON.parse(lector.result);
      if (typeof datos !== "object" || Array.isArray(datos)) throw new Error();
      contenido = datos;
      guardarLS(KEY_BORRADOR, contenido);
      dibujar();
    } catch { alert("El archivo JSON no es válido."); }
  };
  lector.readAsText(archivo);
}

async function descartarBorrador() {
  if (!confirm("¿Descartar los cambios locales y volver al contenido.json publicado?")) return;
  try { localStorage.removeItem(KEY_BORRADOR); } catch {}
  await cargarContenido();
  dibujar();
}

// ---------- Nieve decorativa ----------
function nieve() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const cont = document.querySelector(".nieve");
  for (let i = 0; i < 30; i++) {
    const c = document.createElement("span");
    c.className = "copo";
    c.textContent = "❄";
    c.style.left = Math.random() * 100 + "vw";
    c.style.fontSize = 10 + Math.random() * 16 + "px";
    c.style.animationDuration = 8 + Math.random() * 12 + "s";
    c.style.animationDelay = -Math.random() * 15 + "s";
    cont.appendChild(c);
  }
}

// ---------- Inicio ----------
(async function init() {
  if (ES_ADMIN) {
    document.body.classList.add("admin");
    $("panel-admin").hidden = false;
  }
  await cargarContenido();
  dibujar();
  nieve();

  $("btn-editar").addEventListener("click", abrirFormulario);
  $("btn-carta").addEventListener("click", descargarCarta);
  $("btn-cancelar").addEventListener("click", () => mostrarVista(diaActual, estaDesbloqueado(diaActual)));
  $("modal-form").addEventListener("submit", guardarFormulario);
  $("btn-exportar").addEventListener("click", exportar);
  $("input-importar").addEventListener("change", importar);
  $("btn-borrar-borrador").addEventListener("click", descartarBorrador);

  // Cierre animado del modal: botón ✕, tecla Esc y clic en el fondo
  const modal = $("modal");
  modal.querySelector(".cerrar").addEventListener("click", (e) => { e.preventDefault(); cerrarModal(); });
  modal.addEventListener("cancel", (e) => { e.preventDefault(); cerrarModal(); });
  modal.addEventListener("click", (e) => {
    if (e.target !== modal || !$("modal-form").hidden) return; // no cerrar mientras se edita
    const r = modal.getBoundingClientRect();
    const dentro = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (!dentro) cerrarModal();
  });
  const foto = $("modal-foto");
  foto.tabIndex = 0;
  foto.setAttribute("role", "button");
  foto.setAttribute("aria-label", "Descargar foto");
  foto.title = "Haz clic para descargar solo la foto";
  foto.addEventListener("click", descargarFoto);
  foto.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); descargarFoto(); } });

  modal.addEventListener("close", () => {
    document.documentElement.classList.remove("modal-abierto"); // vuelve el scroll
    detenerMusica();
    dibujar(); // refresca el calendario (días ya abiertos)
  });
})();
