/**
 * MI COACH — Núcleo (lo usan la app y las funciones del servidor).
 * Todo se calcula acá a partir de tus datos en memoria: plan semanal, intercambios, permitido,
 * listas de compras, dieta, entreno y textos de los recordatorios.
 * No toca la red: cada cambio se avisa con opts.escribir(op) y quien lo usa lo guarda en la base.
 */

export const COMIDAS = ['Desayuno', 'Almuerzo', 'Merienda', 'Cena'];
export const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
export const DIAS_LARGO = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const ESPECIALES = ['FAMILIA', 'LIBRE', 'PERMITIDO'];
export const OBJETIVO_COMIDA = { Desayuno: [400, 30], Almuerzo: [560, 45], Merienda: [340, 33], Cena: [350, 32] };
export const TABLAS = ['config', 'alimentos', 'recetas', 'ingredientes', 'plantilla', 'semana', 'rutina', 'comidas', 'diario', 'entrenos', 'gastos', 'recordatorios', 'agenda'];
export const TIPOS_DIA = { laboral: 'Lunes a viernes', sabado: 'Sábado', domingo: 'Domingo' };
// La cena es liviana (proteína + ensalada): tiene su propio grupo de recetas
const GRUPO = { Desayuno: 'Desayuno', Merienda: 'Merienda', Almuerzo: 'Principal', Cena: 'Cena' };
const ES_PRINCIPAL = c => c === 'Almuerzo' || c === 'Cena';
const EMOJI_COMIDA = { Desayuno: '☕', Almuerzo: '🍽️', Merienda: '🧉', Cena: '🌙', Snack: '🍎' };
const ORDEN_CAT = ['Carnicería', 'Verdulería', 'Lácteos y fiambres', 'Panadería', 'Almacén', 'Suplementos'];
const EMOJI_CAT = { 'Carnicería': '🥩', 'Lácteos y fiambres': '🧀', 'Verdulería': '🥬', 'Panadería': '🍞', 'Almacén': '🥫', 'Suplementos': '💊' };
// Proteína principal: no se repite en el mismo día (salvo huevo, hasta 2 comidas)
const TAGS_PROTEINA = [
  ['atún', ['atun al natural'], 60], ['caballa', ['caballa al natural'], 60],
  ['pollo', ['pechuga de pollo', 'muslo de pollo sin piel'], 80],
  ['carne', ['nalga', 'cuadrada', 'peceto', 'carne picada magra'], 80], ['huevo', ['huevo'], 100]
];
const TAGS_BASE = [['papa', ['papa'], 150], ['pasta', ['pasta integral'], 60]];
const HELADERA_CARNE = { 'carne picada magra': 1, 'pechuga de pollo': 1, 'muslo de pollo sin piel': 1 };
const HELADERA_CARNE_DEF = 2;
const OPCIONALES = ['cebolla', 'queso rallado', 'mostaza', 'ketchup'];
const PIEZA_NO_LISTA = ['cucharadita', 'cucharada', 'vaso', 'medida'];

/* ================= Utilidades puras ================= */
export function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim(); }
export function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
export const r0 = x => Math.round(Number(x) || 0);
export const r1 = x => Math.round((Number(x) || 0) * 10) / 10;
export const n0 = x => String(r0(x)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export function n1(x) { const v = r1(x); return (Number.isInteger(v) ? String(v) : v.toFixed(1)).replace('.', ','); }
const signo = x => (x > 0 ? '+' : x < 0 ? '−' : '') + n0(Math.abs(x));
const signo1 = x => (x > 0 ? '+' : x < 0 ? '−' : '') + n1(Math.abs(x));
export const capital = s => String(s).charAt(0).toUpperCase() + String(s).slice(1);
const artC = c => (c === 'Merienda' || c === 'Cena') ? 'la' : 'el';
const azar = arr => arr[Math.floor(Math.random() * arr.length)];
function fromKey(k) { const p = k.split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2], 15)); }
export function addDias(k, n) { const d = fromKey(k); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
export const dow = k => fromKey(k).getUTCDay();
export function lunesDe(k) { const w = dow(k); return addDias(k, w === 0 ? -6 : 1 - w); }
export const diffDias = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 86400000);
export function fechaCorta(k) { const p = k.split('-'); return DIAS_LARGO[dow(k)] + ' ' + Number(p[2]) + '/' + Number(p[1]); }
const minutos = h => { const p = String(h).split(':').map(Number); return p[0] * 60 + p[1]; };
function coincidePalabras(a, b) {
  const wa = norm(a).split(/[^a-z0-9ñ]+/).filter(x => x.length > 1), wb = norm(b).split(/[^a-z0-9ñ]+/).filter(x => x.length > 1);
  if (!wa.length || !wb.length) return false;
  return wa.every(w => wb.indexOf(w) >= 0) || wb.every(w => wa.indexOf(w) >= 0);
}
export function esEspecial(v) { return ESPECIALES.indexOf(String(v || '').toUpperCase()) >= 0; }
export function uuid() {
  if (globalThis.crypto && crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
}
export function plural(p) { return String(p).split(' ').map(w => /[aeiouáéó]$/i.test(w) ? w + 's' : /z$/i.test(w) ? w.slice(0, -1) + 'ces' : w + 'es').join(' '); }
function piezasTxt(n, pieza) {
  if (n < 0.9) {
    const fr = [[0.25, '¼'], [0.33, '⅓'], [0.5, '½'], [0.67, '⅔'], [0.75, '¾']].reduce((a, b) => Math.abs(b[0] - n) < Math.abs(a[0] - n) ? b : a);
    return fr[1] + ' ' + pieza;
  }
  const r = Math.round(n * 2) / 2;
  return n1(r) + ' ' + (r > 1 ? plural(pieza) : pieza);
}
function pesoTxt(g, liquido) {
  const u = liquido ? ['ml', 'L'] : ['g', 'kg'];
  const v = Math.ceil(g / (g < 500 ? 10 : 50)) * (g < 500 ? 10 : 50);
  return v >= 1000 ? String(Math.round(v / 10) / 100).replace('.', ',') + ' ' + u[1] : n0(v) + ' ' + u[0];
}
function pdfTxt(s) { return String(s).replace(/¼/g, '1/4').replace(/½/g, '1/2').replace(/¾/g, '3/4').replace(/⅓/g, '1/3').replace(/⅔/g, '2/3').replace(/≈ ?/g, '~'); }
export function diaIncluido(dias, f) {
  const s = norm(dias);
  if (!s || s === 'todos') return true;
  if (s.indexOf('mes:') === 0) return Number(f.slice(8, 10)) === Number(s.slice(4));
  return s.split(',').map(x => x.trim()).indexOf(norm(DIAS[dow(f)])) >= 0;
}
function numero(v) { if (v === '' || v === null || v === undefined) return null; const x = Number(String(v).replace(',', '.')); return isNaN(x) ? null : x; }

/** Datos vacíos con la forma que espera el núcleo. */
export function datosVacios() { const D = { config: {} }; TABLAS.slice(1).forEach(t => D[t] = []); return D; }

/**
 * D: { config: {...}, alimentos: [...], recetas: [...], ... } (filas como vienen de la base)
 * opts: { escribir(op), ahora(): Date, urlApp(seccion, sub) }
 *   op = { tipo: 'upsert' | 'delete', tabla, fila | clave }
 */
export function crearCore(D, opts) {
  opts = opts || {};
  const escribir = opts.escribir || (() => { });
  const ahora = opts.ahora || (() => new Date());
  const urlApp = opts.urlApp || ((s, sub) => '?s=' + s + (sub ? '&sub=' + sub : ''));
  TABLAS.slice(1).forEach(t => { if (!Array.isArray(D[t])) D[t] = []; });
  D.config = D.config || {};

  /* ---------- Configuración ---------- */
  const C = (k, def) => { const v = D.config[k]; return v === null || v === undefined || v === '' ? def : v; };
  const kcalDia = () => Number(C('kcal_dia', 2200));
  const protDia = () => Number(C('prot_dia', 170));
  // kcal_dia = objetivo de lunes a viernes; kcal_semana = total semanal (la diferencia es para los libres del finde)
  const kcalSemana = () => Number(C('kcal_semana', kcalDia() * 7));
  const TZ = () => C('zona_horaria', 'America/Argentina/Buenos_Aires');
  function partes(d) {
    const o = {};
    new Intl.DateTimeFormat('en-CA', { timeZone: TZ(), year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(d).forEach(p => o[p.type] = p.value);
    return o;
  }
  const hoyK = () => { const p = partes(ahora()); return p.year + '-' + p.month + '-' + p.day; };
  const hhmm = () => { const p = partes(ahora()); return p.hour + ':' + p.minute; };
  const horaNum = () => { const p = partes(ahora()); return Number(p.hour) + Number(p.minute) / 60; };
  const comidaPorHora = () => { const h = horaNum(); return h < 11.5 ? 'Desayuno' : h < 15.5 ? 'Almuerzo' : h < 19.5 ? 'Merienda' : 'Cena'; };
  const fechaInicio = () => String(C('fecha_inicio', '2026-09-28')).slice(0, 10);
  const nroSemana = k => Math.floor(diffDias(lunesDe(fechaInicio()), lunesDe(k)) / 7) + 1;
  function semanaDe(f) { const i = Math.floor(diffDias(lunesDe(fechaInicio()), lunesDe(f)) / 7); return ((i % 2) + 2) % 2 === 0 ? 'A' : 'B'; }
  const usaWhey = () => !!D.config.usar_whey;
  function setConfig(cambios) { Object.assign(D.config, cambios); escribir({ tipo: 'upsert', tabla: 'config', fila: Object.assign({}, D.config) }); }

  /* ---------- Índices (se rehacen solos cuando algo cambia) ---------- */
  let I = null;
  function invalidar() { I = null; proy = {}; cacheRasgos = {}; }
  function idx() {
    if (I) return I;
    I = { alim: {}, alimNorm: {}, rec: {}, sem: {}, plant: {} };
    D.alimentos.forEach(a => { I.alim[a.id] = a; I.alimNorm[norm(a.nombre)] = a; });
    D.recetas.forEach(r => { r._ing = []; I.rec[r.id] = r; });
    D.ingredientes.forEach(i => { const r = I.rec[i.receta_id], a = I.alim[i.alimento_id]; if (r && a) r._ing.push({ id: i.id, alimento: a.nombre, alimento_id: a.id, gramos: Number(i.gramos) || 0 }); });
    D.recetas.forEach(r => {
      const t = { kcal: 0, p: 0, c: 0, g: 0 };
      r._ing.forEach(it => { const m = macros(I.alim[it.alimento_id], it.gramos); t.kcal += m.kcal; t.p += m.p; t.c += m.c; t.g += m.g; });
      r.kcal = r0(t.kcal); r.prot = r1(t.p); r.carb = r1(t.c); r.grasa = r1(t.g);
    });
    D.semana.forEach(s => { const f = String(s.fecha).slice(0, 10); (I.sem[f] = I.sem[f] || {})[s.comida] = s.especial || s.receta_id || ''; });
    D.plantilla.forEach(p => { (I.plant[p.semana + p.dia] = I.plant[p.semana + p.dia] || {})[p.comida] = p.especial === 'RECETA' ? (p.receta_id || 'AUTO') : p.especial; });
    return I;
  }
  function macros(f, g) { const k = (Number(g) || 0) / 100; return f ? { kcal: (Number(f.kcal) || 0) * k, p: (Number(f.prot) || 0) * k, c: (Number(f.carb) || 0) * k, g: (Number(f.grasa) || 0) * k } : { kcal: 0, p: 0, c: 0, g: 0 }; }

  function buscarAlimento(nombre) {
    if (!nombre) return null;
    const X = idx(), n = norm(nombre);
    if (X.alim[nombre]) return X.alim[nombre];
    if (X.alimNorm[n]) return X.alimNorm[n];
    let mejor = null;
    D.alimentos.forEach(r => {
      const rn = norm(r.nombre);
      if (rn && coincidePalabras(rn, n) && (!mejor || Math.abs(rn.length - n.length) < Math.abs(norm(mejor.nombre).length - n.length))) mejor = r;
    });
    return mejor;
  }
  function buscarReceta(x) {
    if (!x || esEspecial(x) || x === 'AUTO') return null;
    const X = idx();
    if (X.rec[x]) return X.rec[x];
    const n = norm(x);
    return D.recetas.find(r => norm(r.nombre) === n) || D.recetas.find(r => r.codigo === x) || null;
  }
  const tieneWhey = rec => rec._ing.some(it => norm(it.alimento).indexOf('whey') >= 0);
  function poolDe(grupo) {
    idx();
    const whey = usaWhey();
    // las versiones frescas solo aparecen cuando las elegís en lugar de la original
    return D.recetas.filter(r => r.activa !== false && r.origen !== 'Fresca' && GRUPO[r.comida] === grupo && r._ing.length && (whey || !tieneWhey(r)));
  }

  /* ---------- Registros ---------- */
  const fechaDe = r => String(r.fecha).slice(0, 10);
  function totalesDia(fecha) {
    const t = { kcal: 0, p: 0, c: 0, g: 0, comidas: {} };
    D.comidas.forEach(r => {
      if (fechaDe(r) !== fecha) return;
      t.kcal += Number(r.kcal) || 0; t.p += Number(r.prot) || 0; t.c += Number(r.carb) || 0; t.g += Number(r.grasa) || 0;
      t.comidas[r.comida] = true;
    });
    return t;
  }
  function kcalPorDia() { const m = {}; D.comidas.forEach(r => { const f = fechaDe(r); m[f] = (m[f] || 0) + (Number(r.kcal) || 0); }); return m; }
  function consumoSemana(f, incluirHoy) {
    const m = kcalPorDia();
    let kcal = 0, sinReg = 0;
    for (let d = lunesDe(f); d < f; d = addDias(d, 1)) { if (m[d]) kcal += m[d]; else { kcal += kcalDia(); sinReg++; } }
    if (incluirHoy) kcal += m[f] || 0;
    return { kcal, sinReg };
  }
  const bancoSemanal = f => kcalDia() * diffDias(lunesDe(f), f) - consumoSemana(f, false).kcal;
  const datosDia = f => D.diario.find(r => fechaDe(r) === f) || {};
  function upsertDia(fecha, cambios) {
    let fila = D.diario.find(r => fechaDe(r) === fecha);
    if (!fila) { fila = { fecha: fecha, entreno: false }; D.diario.push(fila); }
    Object.assign(fila, cambios);
    escribir({ tipo: 'upsert', tabla: 'diario', fila: Object.assign({}, fila) });
  }
  function promedio(campo, desde, hasta) {
    const v = D.diario.filter(r => { const f = fechaDe(r); return f >= desde && f <= hasta && Number(r[campo]) > 0; }).map(r => Number(r[campo]));
    return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
  }
  function agregarComida(o) {
    const fila = Object.assign({ id: uuid(), fecha: hoyK(), hora: hhmm(), gramos: null, carb: 0, grasa: 0, origen: null, receta_id: null, creado: ahora().toISOString() }, o);
    D.comidas.push(fila);
    escribir({ tipo: 'upsert', tabla: 'comidas', fila: Object.assign({}, fila) });
    return fila;
  }

  /* ---------- Semana guardada y plantilla ---------- */
  let proy = {}, cacheRasgos = {};
  function plantillaDe(f) {
    const p = idx().plant[semanaDe(f) + dow(f)] || {}, out = {};
    COMIDAS.forEach(c => out[c] = p[c] || 'AUTO');
    return out;
  }
  function plantillaVisible(f) { const p = plantillaDe(f), o = {}; COMIDAS.forEach(c => o[c] = p[c] === 'AUTO' ? '' : p[c]); return o; }
  function setSemana(fecha, comida, valor) {
    const esp = esEspecial(valor) ? String(valor).toUpperCase() : null;
    const rid = esp ? null : (buscarReceta(valor) || {}).id || null;
    let fila = D.semana.find(s => fechaDe(s) === fecha && s.comida === comida);
    if (!fila) { fila = { fecha: fecha, comida: comida }; D.semana.push(fila); }
    fila.receta_id = rid; fila.especial = esp;
    escribir({ tipo: 'upsert', tabla: 'semana', fila: { fecha: fecha, comida: comida, receta_id: rid, especial: esp } });
  }
  function guardarSemana(plan) {
    Object.keys(plan).sort().forEach(f => COMIDAS.forEach(c => setSemana(f, c, plan[f][c] || '')));
    invalidar();
  }
  /** Plan de un día: lo guardado; si no hay, lo arma (semana actual o siguiente) o lo proyecta (más adelante). */
  function planDe(fecha) {
    const g = idx().sem;
    if (g[fecha]) { const o = {}; COMIDAS.forEach(c => o[c] = g[fecha][c] || ''); return o; }
    const hoy = hoyK(), lun = lunesDe(fecha);
    if (fecha < hoy) return plantillaVisible(fecha);
    const yaHay = Object.keys(g).some(f => lunesDe(f) === lun);
    if (!yaHay && lun <= addDias(lunesDe(hoy), 7) && !opts.soloLectura) {
      guardarSemana(generarSemana(lun, lun < hoy ? hoy : lun).plan);
      return planDe(fecha);
    }
    if (!proy[lun]) proy[lun] = generarSemana(lun, lun < hoy ? hoy : lun).plan;
    return proy[lun][fecha] || plantillaVisible(fecha);
  }

  /* ---------- Rasgos de cada receta (variedad y perecederos) ---------- */
  function rasgos(rec) {
    if (cacheRasgos[rec.id]) return cacheRasgos[rec.id];
    const g = {};
    rec._ing.forEach(it => g[norm(it.alimento)] = (g[norm(it.alimento)] || 0) + it.gramos);
    const tags = lista => lista.filter(x => x[1].reduce((s, k) => s + (g[k] || 0), 0) >= x[2]).map(x => x[0]);
    let vida = 99;
    Object.keys(g).forEach(k => {
      const f = buscarAlimento(k);
      if (!f || f.categoria === 'Carnicería') return; // la carne se puede congelar
      const d = Number(f.perecedero_dias) || 0;
      if (d > 0) vida = Math.min(vida, d);
    });
    return (cacheRasgos[rec.id] = { prot: tags(TAGS_PROTEINA), base: tags(TAGS_BASE), vida, g });
  }

  /**
   * Arma el plan desde 'desde' (y desde la comida 'desdeComida' ese día) hasta el domingo de la semana de 'lunes'.
   * opts2.modo: 'completo' (variedad, perecederos al principio) | 'stock' (prioriza lo que tenés, puede repetir)
   */
  function generarSemana(lunes, desde, opts2) {
    opts2 = opts2 || {};
    const modo = opts2.modo || 'completo', compra = opts2.compra || desde;
    const desdeIdx = opts2.desdeComida ? COMIDAS.indexOf(opts2.desdeComida) : 0;
    cacheRasgos = {};
    const dias = [];
    for (let i = 0; i < 7; i++) { const f = addDias(lunes, i); if (f >= desde) dias.push(f); }
    const plan = {}, slots = [], uso = {};
    const guard = idx().sem;
    dias.forEach(f => {
      const pl = plantillaDe(f);
      plan[f] = {};
      COMIDAS.forEach((c, ci) => {
        if (f === desde && ci < desdeIdx) { plan[f][c] = guard[f] ? guard[f][c] || '' : ''; return; }
        const v = pl[c];
        if (esEspecial(v)) { plan[f][c] = v; return; }
        const fija = v !== 'AUTO' ? buscarReceta(v) : null;
        if (fija) { plan[f][c] = fija.id; uso[fija.id] = (uso[fija.id] || 0) + 1; return; }
        slots.push({ f, c });
      });
    });
    const previa = {};
    for (let i = 1; i <= 7; i++) { const d = guard[addDias(lunes, -i)]; if (d) COMIDAS.forEach(c => { const r = buscarReceta(d[c]); if (r) previa[r.id] = (previa[r.id] || 0) + 1; }); }
    const pools = {}, topes = {};
    ['Desayuno', 'Merienda', 'Principal', 'Cena'].forEach(gr => {
      pools[gr] = poolDe(gr);
      const n = slots.filter(s => GRUPO[s.c] === gr).length;
      topes[gr] = modo === 'stock' ? 99 : Math.max(2, Math.ceil(n / Math.max(1, pools[gr].length)));
    });
    const resto = {};
    if (modo === 'stock') Object.keys(opts2.stock || {}).forEach(k => resto[k] = opts2.stock[k]);
    const faltan = {};
    const recsDelDia = (f, excepto) => COMIDAS.filter(c => c !== excepto).map(c => buscarReceta(plan[f] && plan[f][c])).filter(Boolean);
    const costo = (r, s) => {
      const rg = rasgos(r), id = r.id, u = uso[id] || 0;
      const hoy = recsDelDia(s.f, s.c), ayer = recsDelDia(addDias(s.f, -1));
      let k = 0;
      // lo abierto en la heladera (latas, puré…) se usa en los primeros días
      Object.keys(rg.g).forEach(a => { const f = buscarAlimento(a); if (f && f.abierto && Number(f.stock_g) > 0 && diffDias(desde, s.f) <= 2) k -= 35; });
      if (hoy.some(x => x.id === id)) k += 60;
      if (ayer.some(x => x.id === id)) k += modo === 'stock' ? 4 : 25;
      if (modo === 'stock') {
        let falta = 0, total = 0, nuevos = 0, perecible = 0;
        Object.keys(rg.g).forEach(a => {
          const necesita = rg.g[a], hay = resto[a] || 0, f = buscarAlimento(a);
          const peso = OPCIONALES.indexOf(a) >= 0 ? 0.15 : f && String(f.unidad) === 'docena' ? 2 : 1;
          total += necesita * peso;
          if (necesita > hay) { falta += (necesita - hay) * peso * (faltan[a] ? 0.5 : 1); if (!faltan[a] && OPCIONALES.indexOf(a) < 0) nuevos++; }
          if (f && hay > 0 && Number(f.perecedero_dias) > 0 && Number(f.perecedero_dias) <= 7) perecible++;
        });
        k += (total ? falta / total : 0) * 100 + nuevos * 6 + u * 2 + Math.max(0, u - 3) * 15 - perecible * 2;
        if (diffDias(compra, s.f) >= rg.vida) k += 30;
      } else {
        if (u >= topes[GRUPO[s.c]]) k += 200;
        k += u * 12 + (previa[id] || 0) * 3;
        const protHoy = [], baseHoy = [];
        hoy.forEach(x => { protHoy.push(...rasgos(x).prot); baseHoy.push(...rasgos(x).base); });
        rg.prot.forEach(p => { const n = protHoy.filter(x => x === p).length; if (p === 'huevo') { if (n >= 2) k += 45; } else if (n) k += 45; });
        rg.base.forEach(b => { if (baseHoy.indexOf(b) >= 0) k += 10; });
        const ayerMisma = buscarReceta(plan[addDias(s.f, -1)] && plan[addDias(s.f, -1)][s.c]);
        if (ayerMisma) rg.prot.forEach(p => { if (p !== 'huevo' && rasgos(ayerMisma).prot.indexOf(p) >= 0) k += 6; });
        if (diffDias(compra, s.f) >= rg.vida) k += 80 + 20 * (diffDias(compra, s.f) - rg.vida);
      }
      return k + Math.random() * 2;
    };
    const asignar = (s, mejor) => {
      uso[mejor.id] = (uso[mejor.id] || 0) + 1;
      plan[s.f][s.c] = mejor.id;
      if (modo === 'stock') {
        const rg = rasgos(mejor);
        Object.keys(rg.g).forEach(a => {
          const usa = Math.min(resto[a] || 0, rg.g[a]);
          resto[a] = (resto[a] || 0) - usa;
          if (rg.g[a] > usa) faltan[a] = (faltan[a] || 0) + rg.g[a] - usa;
        });
      }
    };
    if (modo === 'stock') {
      const pend = slots.slice();
      while (pend.length) {
        let mejor = null, mk = Infinity, ix = -1;
        pend.forEach((s, i) => pools[GRUPO[s.c]].forEach(r => { const k = costo(r, s); if (k < mk) { mk = k; mejor = r; ix = i; } }));
        if (!mejor) break;
        asignar(pend[ix], mejor);
        pend.splice(ix, 1);
      }
    } else {
      slots.forEach(s => {
        const pool = pools[GRUPO[s.c]];
        if (!pool.length) { plan[s.f][s.c] = ''; return; }
        let mejor = null, mk = Infinity;
        pool.forEach(r => { const k = costo(r, s); if (k < mk) { mk = k; mejor = r; } });
        asignar(s, mejor);
      });
      aprovecharEnteros(plan, slots, uso, topes, compra, costo);
    }
    slots.forEach(s => { if (plan[s.f][s.c] === undefined) plan[s.f][s.c] = ''; });
    return { plan, faltan };
  }

  /** Perecederos por unidad (palta): si sobra media o más, suma otra comida que la use; si se usa menos de media, la saca. */
  function aprovecharEnteros(plan, slots, uso, topes, compra, costo) {
    D.alimentos.forEach(f => {
      const vida = Number(f.perecedero_dias) || 0, gpp = Number(f.g_por_pieza) || 0, k = norm(f.nombre);
      if (String(f.unidad) !== 'unidad' || !gpp || !vida || vida > 7) return;
      const usado = () => slots.reduce((s, x) => { const r = buscarReceta(plan[x.f][x.c]); return s + (r ? (rasgos(r).g[k] || 0) : 0); }, 0);
      const sobra = () => { const u = usado(); return u ? Math.ceil(u / gpp - 1e-9) * gpp - u : 0; };
      for (let vuelta = 0; vuelta < 4 && sobra() >= gpp / 2; vuelta++) {
        let mejor = null, mk = Infinity;
        slots.forEach(s => {
          if (diffDias(compra, s.f) >= vida) return;
          const actual = buscarReceta(plan[s.f][s.c]);
          if (!actual || rasgos(actual).g[k]) return;
          poolDe(GRUPO[s.c]).forEach(r => {
            const usa = rasgos(r).g[k] || 0;
            if (!usa || usa > sobra() + 1 || (uso[r.id] || 0) >= topes[GRUPO[s.c]]) return;
            plan[s.f][s.c] = '';
            const c = costo(r, s);
            plan[s.f][s.c] = actual.id;
            if (c < mk) { mk = c; mejor = { s, r, antes: actual }; }
          });
        });
        if (!mejor || mk >= 150) break;
        uso[mejor.antes.id]--; uso[mejor.r.id] = (uso[mejor.r.id] || 0) + 1;
        plan[mejor.s.f][mejor.s.c] = mejor.r.id;
      }
      if (sobra() >= gpp / 2 && usado() < gpp / 2) {
        slots.forEach(s => {
          const actual = buscarReceta(plan[s.f][s.c]);
          if (!actual || !rasgos(actual).g[k]) return;
          let mejor = null, mk = Infinity;
          plan[s.f][s.c] = '';
          poolDe(GRUPO[s.c]).forEach(r => { if (rasgos(r).g[k]) return; const c = costo(r, s); if (c < mk) { mk = c; mejor = r; } });
          plan[s.f][s.c] = (mejor || actual).id;
          if (mejor) { uso[actual.id]--; uso[mejor.id] = (uso[mejor.id] || 0) + 1; }
        });
      }
    });
  }

  /* ---------- Calorías por comida, permitido ---------- */
  /** Libre en desayuno o merienda (ej. desayuno afuera) vale lo de esa comida; en almuerzo o cena, kcal_libre. */
  const kcalLibre = comida => (comida === 'Desayuno' || comida === 'Merienda') ? OBJETIVO_COMIDA[comida][0] : Number(C('kcal_libre', 650));
  function kcalSlot(valor, comida) {
    if (!valor) return kcalLibre(comida);
    const v = String(valor).toUpperCase();
    if (v === 'FAMILIA') return Number(C('kcal_familia', 750));
    if (v === 'LIBRE') return kcalLibre(comida);
    if (v === 'PERMITIDO') return 0;
    const rec = buscarReceta(valor);
    return rec ? rec.kcal : kcalLibre(comida);
  }
  function kcalDisponibleComida(fecha, comida) {
    const t = totalesDia(fecha), plan = planDe(fecha);
    let resto = 0;
    COMIDAS.forEach(c => { if (c !== comida && !t.comidas[c]) resto += kcalSlot(plan[c], c); });
    return kcalDia() - t.kcal - resto;
  }
  function calcularPermitido(f) {
    const dom = addDias(lunesDe(f), 6);
    const cs = consumoSemana(f, true);
    let planificado = 0;
    const slots = [], planPorDia = {};
    for (let d = f; d <= dom; d = addDias(d, 1)) {
      const plan = planDe(d), reg = d === f ? totalesDia(f).comidas : {};
      planPorDia[d] = 0;
      COMIDAS.forEach(c => {
        if (reg[c]) return;
        const v = plan[c];
        if (String(v).toUpperCase() === 'PERMITIDO') { slots.push({ fecha: d, comida: c }); return; }
        const k = kcalSlot(v, c);
        planificado += k; planPorDia[d] += k;
      });
    }
    const disponible = kcalSemana() - cs.kcal - planificado;
    const tope = Number(C('max_dia_permitido', 3000));
    const porSlot = slots.map(s => {
      const yaHoy = s.fecha === f ? totalesDia(f).kcal : 0;
      const maxDia = tope - planPorDia[s.fecha] - yaHoy;
      return { fecha: s.fecha, comida: s.comida, kcal: Math.max(0, Math.min(disponible / slots.length, maxDia)), topeado: disponible / slots.length > maxDia };
    });
    return { consumido: cs.kcal, planificado, disponible, porSlot, banco: bancoSemanal(f), sinReg: cs.sinReg };
  }

  /* ---------- Intercambios ---------- */
  function candidatosIntercambio(fecha, comida) {
    const hoy = hoyK(), dom = addDias(lunesDe(fecha), 6), regHoy = totalesDia(hoy).comidas;
    const actual = planDe(fecha)[comida], vistos = {}, out = [];
    for (let d = hoy > lunesDe(fecha) ? hoy : lunesDe(fecha); d <= dom; d = addDias(d, 1)) {
      const p = planDe(d);
      COMIDAS.forEach(c => {
        if (GRUPO[c] !== GRUPO[comida] || (d === fecha && c === comida)) return;
        if (d === hoy && regHoy[c]) return;
        if (d === hoy && COMIDAS.indexOf(c) < COMIDAS.indexOf(comidaPorHora())) return;
        const rec = buscarReceta(p[c]);
        if (!rec || rec.id === actual || vistos[rec.id]) return;
        vistos[rec.id] = 1;
        out.push({ fecha: d, comida: c, rec });
      });
    }
    return out;
  }
  function asegurarSemana(f) { planDe(f); if (!idx().sem[f]) { const p = planDe(f); COMIDAS.forEach(c => setSemana(f, c, p[c])); invalidar(); } }

  /* ---------- Stock ---------- */
  function stockActual() { const st = {}; D.alimentos.forEach(f => { const g = Number(f.stock_g) || 0; if (g > 0) st[norm(f.nombre)] = g; }); return st; }
  function cambiarStock(cambios) {
    cambios.forEach(c => {
      const f = buscarAlimento(c.nombre);
      if (!f) return;
      const actual = Number(f.stock_g) || 0, g = Number(c.gramos) || 0;
      f.stock_g = r0(c.modo === 'set' ? g : c.modo === 'restar' ? Math.max(0, actual - g) : actual + g);
      escribir({ tipo: 'upsert', tabla: 'alimentos', fila: limpiarAlimento(f) });
    });
    invalidar();
  }
  function limpiarAlimento(f) { const o = {}; Object.keys(f).forEach(k => { if (k.charAt(0) !== '_') o[k] = f[k]; }); return o; }

  /* ---------- Textos de cantidades ---------- */
  function textoCompra(f, g, base) {
    const unidad = String(f.unidad || ''), gxu = Number(f.g_por_unidad) || 1;
    const pieza = String(f.pieza || ''), gpp = Number(f.g_por_pieza) || 0;
    const liquido = /\d\s?(ml|L)\b/.test(unidad);
    const cuenta = x => Math.max(1, Math.ceil((base || 0) / x - 1e-9), Math.ceil(g / x - 0.2));
    const cuentaDiscreta = x => Math.max(1, Math.ceil((base || g) / x - 1e-9), Math.ceil(g / x - 0.5));
    if (unidad === 'docena') { const n = cuentaDiscreta(gpp || 50), doc = Math.ceil(n / 6) / 2; return n + ' huevos (' + n1(doc) + ' docena' + (doc > 1 ? 's' : '') + ')'; }
    if (gpp && pieza && norm(unidad).indexOf(norm(pieza)) === 0) {
      const n = cuentaDiscreta(gpp);
      return n + ' ' + (n > 1 ? plural(pieza) : pieza) + (n * gpp - g > gpp * 0.3 ? ' (usás ≈ ' + pesoTxt(base || g, liquido) + ')' : '');
    }
    const extras = [];
    if (gpp && pieza && PIEZA_NO_LISTA.indexOf(pieza) < 0 && g >= gpp * 0.3) { const n = cuenta(gpp); extras.push('≈ ' + n + ' ' + (n > 1 ? plural(pieza) : pieza)); }
    if (['kg', 'g', 'litro', '', 'unidad'].indexOf(unidad) < 0 && gxu > 1) extras.push(cuenta(gxu) + ' × ' + unidad);
    const gMostrar = norm(f.nombre).indexOf('aceite') === 0 ? g / 0.92 : g;
    return pesoTxt(gMostrar, liquido) + (extras.length ? ' (' + extras.join(' · ') + ')' : '');
  }
  function ingredienteTxt(it) {
    const f = buscarAlimento(it.alimento_id || it.alimento), gpp = f ? Number(f.g_por_pieza) || 0 : 0;
    const extra = gpp && f.pieza && it.gramos / gpp >= 0.25 ? ' (' + piezasTxt(it.gramos / gpp, String(f.pieza)) + ')' : '';
    return it.alimento + ' ' + n0(it.gramos) + ' g' + extra;
  }

  /* ---------- Compras ---------- */
  function necesidades(desde, n) {
    const nec = {}, hoy = hoyK(), regHoy = totalesDia(hoy).comidas, ahoraI = COMIDAS.indexOf(comidaPorHora());
    for (let i = 0; i < n; i++) {
      const f = addDias(desde, i), plan = planDe(f);
      COMIDAS.forEach((c, ci) => {
        if (f === hoy && (regHoy[c] || ci < ahoraI)) return;
        const rec = buscarReceta(plan[c]);
        if (rec) rec._ing.forEach(it => { const k = norm(it.alimento); nec[k] = (nec[k] || 0) + it.gramos; });
      });
    }
    return nec;
  }
  function semanaCompras() { const hoy = hoyK(), desde = dow(hoy) === 0 ? addDias(hoy, 1) : hoy; return { desde, hasta: addDias(lunesDe(desde), 6) }; }
  /** Se compra una vez por semana: todo lo que usa el menú de hoy al domingo, sin importar si antes era "mensual". */
  const ENVASE_SUELTO = ['kg', 'g', 'litro', '', 'unidad', 'docena'];
  /** Envases que duran más de una semana (aceite, yerba, pan rallado…): van a "revisá si te queda", no a comprar. */
  function duraVariasSemanas(f, usa) {
    const gxu = Number(f.g_por_unidad) || 1;
    return ENVASE_SUELTO.indexOf(String(f.unidad || '')) < 0 && gxu > 1 && usa < gxu * 0.5;
  }
  function armarLista() {
    const margen = Number(C('margen_compras', 0.1)), sem = semanaCompras(), dias = diffDias(sem.desde, sem.hasta) + 1;
    const nec = necesidades(sem.desde, dias);
    const items = [], revisar = [];
    D.alimentos.forEach(f => {
      if (String(f.frecuencia) === 'No compro') return;
      const k = norm(f.nombre), usa = nec[k] || 0, fijo = (Number(f.fijo_mensual_g) || 0) * dias / 30;
      const base = usa + fijo, g = usa * (1 + margen) + fijo;
      if (g <= 1) return;
      // todo va a la lista de la semana, en gramos; vos tachás lo que ya tenés
      items.push({ nombre: f.nombre, seccion: f.categoria, g, base, f, envase: fijo > 0 || duraVariasSemanas(f, base) });
    });
    return { items, revisar, sem };
  }
  const ordenCat = (a, b) => (ORDEN_CAT.indexOf(a) + 99) % 99 - (ORDEN_CAT.indexOf(b) + 99) % 99;
  function gastosMes(fecha) {
    const mes = (fecha || hoyK()).slice(0, 7), out = { total: 0, porCat: {} };
    D.gastos.forEach(r => { if (fechaDe(r).slice(0, 7) !== mes) return; const m = Number(r.monto) || 0; out.total += m; out.porCat[r.categoria] = (out.porCat[r.categoria] || 0) + m; });
    return out;
  }

  /* ---------- Entreno ---------- */
  const rutinaDia = d => D.rutina.filter(r => Number(r.dia) === d).sort((a, b) => a.orden - b.orden);
  const entrenosOrden = () => D.entrenos.slice().sort((a, b) => fechaDe(a) < fechaDe(b) ? -1 : fechaDe(a) > fechaDe(b) ? 1 : 0);
  function ultimaMarca(ejercicio, rows) {
    const n = norm(ejercicio);
    for (let i = rows.length - 1; i >= 0; i--) if (norm(rows[i].ejercicio) === n) return { fecha: fechaDe(rows[i]), peso: Number(rows[i].peso) || 0, reps: (rows[i].reps || []).map(Number) };
    return null;
  }
  function sugerencia(ej, ult) {
    if (!ult) return 'Primera vez: elegí un peso que te deje 1–2 reps en reserva.';
    const series = Number(ej.series) || 3, min = Number(ej.reps_min) || 0, max = Number(ej.reps_max) || 0, reps = ult.reps;
    if (reps.length >= series && reps.slice(0, series).every(r => r >= max)) {
      const mancuerna = /mancuerna|goblet/i.test(ej.ejercicio);
      return { txt: '⬆️ Subí peso: ' + n1(ult.peso + (mancuerna ? 1 : 2.5)) + ' kg' + (mancuerna ? ' (o lo más cercano que puedas armar)' : ' (si no tenés discos de 1,25, subí 5 kg y arrancá abajo del rango)'), peso: ult.peso + (mancuerna ? 1 : 2.5) };
    }
    if (reps.some(r => r < min)) return { txt: '↔️ Mantené ' + n1(ult.peso) + ' kg. Si en 2 sesiones seguís abajo del rango, bajá un 5–10%.', peso: ult.peso };
    return { txt: '➕ Mantené ' + n1(ult.peso) + ' kg y buscá +1 rep.', peso: ult.peso };
  }
  function fmtDescanso(s) { s = Number(s) || 0; if (s < 120 && s % 60 !== 0) return s + ' s'; return Math.floor(s / 60) + (s % 60 ? ':' + ('0' + (s % 60)).slice(-2) : '') + ' min'; }
  /** Cinta: arranca de cero en config.cardio_inicio. Lunes a viernes 30 min a la mañana + 30 después de la fuerza; finde una sola tanda. */
  function cardioDe(fecha) {
    const ini = String(C('cardio_inicio', '') || fechaInicio()).slice(0, 10);
    const sem = Math.max(1, Math.floor(diffDias(lunesDe(ini), lunesDe(fecha)) / 7) + 1), d = dow(fecha), finde = d === 0 || d === 6;
    let m, t, f;
    if (sem <= 2) { m = '30 min a 5 km/h, inclinación 2'; t = '30 min a 5–5,5 km/h, inclinación 2'; f = '45 min a 5–5,5 km/h, inclinación 2'; }
    else if (sem <= 4) { m = '30 min a 5,5 km/h, inclinación 3'; t = '30 min a 5,5 km/h, inclinación 4'; f = '50–60 min a 5,5 km/h, inclinación 3–4'; }
    else {
      m = '30 min a 5,5 km/h, inclinación 4';
      t = (d === 2 || d === 4) ? 'intervalos: 5 min caminando + 7 × (1 min trotando a 7–8 km/h + 2 min caminando) + 4 min caminando' : '30 min a 5,5–6 km/h, inclinación 5–6';
      f = '60 min a 5,5 km/h, inclinación 4–5 (o caminata afuera a paso rápido)';
    }
    if (d === 6) f += ' · desde las 18 h, puede ser caminata afuera';
    return { sem, manana: m, tarde: t, finde: f, texto: 'Semana ' + sem + ' de cinta · ' + (finde ? f : 'Mañana: ' + m + ' · Tarde: ' + t) };
  }
  const planCardio = fecha => cardioDe(fecha).texto;
  /** Nombre del día de fuerza (columna grupo de la rutina) o los primeros ejercicios. */
  function grupoDia(f) { const r = rutinaDia(dow(f)); if (!r.length) return ''; return r.find(x => x.grupo) ? r.find(x => x.grupo).grupo : r.slice(0, 2).map(x => x.ejercicio).join(', '); }
  function entrenoTxt(f) {
    const r = rutinaDia(dow(f)), c = cardioDe(f);
    return (r.length ? '🏋️ ' + grupoDia(f) + ': ' + r.map(x => x.ejercicio + ' ' + x.series + '×' + (x.reps_min === x.reps_max ? x.reps_min : x.reps_min + '–' + x.reps_max)).join(' · ') + '  ' : '') + '🚶 Cinta: ' + (r.length || (dow(f) % 6) ? 'mañana ' + c.manana + ' · tarde ' + c.tarde : c.finde);
  }

  /* ---------- Dieta semanal ---------- */
  function rangoDieta() {
    const hoy = hoyK();
    if (dow(hoy) === 0) { const lun = addDias(hoy, 1); return { lunes: lun, desde: lun, desdeComida: null }; }
    const reg = totalesDia(hoy).comidas;
    let i = COMIDAS.indexOf(comidaPorHora());
    while (i < COMIDAS.length && reg[COMIDAS[i]]) i++;
    if (i >= COMIDAS.length) return { lunes: lunesDe(hoy), desde: addDias(hoy, 1), desdeComida: null };
    return { lunes: lunesDe(hoy), desde: hoy, desdeComida: COMIDAS[i] };
  }
  function datosDieta(r, modo, faltan) {
    const hasta = addDias(r.lunes, 6), compra = hoyK();
    const dias = [], usadas = {}, totalAlim = {}, carnes = [];
    let kcalT = 0, protT = 0, diasCompletos = 0;
    for (let f = r.desde; f <= hasta; f = addDias(f, 1)) {
      const p = planDe(f), comidas = [];
      let k = 0, pr = 0, completo = true;
      COMIDAS.forEach((c, ci) => {
        if (f === r.desde && r.desdeComida && ci < COMIDAS.indexOf(r.desdeComida)) return;
        const v = p[c], rec = buscarReceta(v);
        if (!rec) { comidas.push({ comida: c, especial: v || '—' }); completo = false; return; }
        usadas[rec.id] = rec;
        k += rec.kcal; pr += rec.prot;
        rec._ing.forEach(it => {
          const key = norm(it.alimento);
          totalAlim[key] = (totalAlim[key] || 0) + it.gramos;
          const fa = buscarAlimento(it.alimento_id);
          if (fa && fa.categoria === 'Carnicería') carnes.push({ fecha: f, comida: c, alimento: fa.nombre, g: it.gramos });
        });
        comidas.push({ comida: c, rec });
      });
      if (completo && comidas.length === 4) { kcalT += k; protT += pr; diasCompletos++; }
      dias.push({ fecha: f, comidas, kcal: k, prot: pr, entreno: entrenoTxt(f) });
    }
    const freezer = [], heladera = {};
    carnes.forEach(x => {
      const lim = HELADERA_CARNE[norm(x.alimento)] !== undefined ? HELADERA_CARNE[norm(x.alimento)] : HELADERA_CARNE_DEF;
      if (modo === 'completo' && diffDias(compra, x.fecha) > lim) freezer.push(x);
      else heladera[x.alimento] = (heladera[x.alimento] || 0) + x.g;
    });
    const margen = Number(C('margen_compras', 0.1)), compras = [], despensa = [], justos = [], opcionales = [];
    if (modo === 'stock') {
      const st = stockActual();
      Object.keys(faltan || {}).forEach(k => {
        const f = buscarAlimento(k); if (!f || faltan[k] <= 1) return;
        if (OPCIONALES.indexOf(k) >= 0) opcionales.push({ f, g: faltan[k], base: faltan[k] });
        else if ((st[k] || 0) > 0 && faltan[k] <= 0.3 * (totalAlim[k] || 0)) justos.push({ f, g: faltan[k], base: faltan[k] });
        else compras.push({ f, g: faltan[k] * (1 + margen), base: faltan[k] });
      });
    } else {
      Object.keys(totalAlim).forEach(k => {
        const f = buscarAlimento(k); if (!f) return;
        compras.push({ f, g: totalAlim[k] * (1 + margen), base: totalAlim[k], envase: duraVariasSemanas(f, totalAlim[k]) });
      });
    }
    const perecederos = D.alimentos.filter(f => Number(f.perecedero_dias) > 0 && Number(f.perecedero_dias) <= 5 && totalAlim[norm(f.nombre)] && f.categoria !== 'Carnicería')
      .map(f => f.nombre + ' (' + f.perecedero_dias + ' días)');
    return { modo, desde: r.desde, hasta, compra, dias, recetas: Object.values(usadas).sort((a, b) => String(a.codigo || a.nombre).localeCompare(String(b.codigo || b.nombre))),
      compras, despensa, justos, opcionales, freezer, heladera, perecederos,
      kcalProm: diasCompletos ? kcalT / diasCompletos : 0, protProm: diasCompletos ? protT / diasCompletos : 0 };
  }
  function resumenDieta(d) {
    const l = ['🔥 ~' + n0(d.kcalProm) + ' kcal/día · 🥩 ~' + n0(d.protProm) + ' g prot/día (días con plan completo)'];
    if (d.modo === 'stock') {
      l.push(d.compras.length ? '🛒 Para completar te faltan: ' + d.compras.map(i => i.f.nombre.toLowerCase()).join(', ') + '.' : '🎉 Con lo que tenés alcanza: no hace falta comprar nada.');
      if (d.justos.length) l.push('👀 Te falta poco de: ' + d.justos.map(i => i.f.nombre.toLowerCase()).join(', ') + ' (seguramente te alcanza).');
      if (d.opcionales.length) l.push('🧂 Opcionales: ' + d.opcionales.map(i => i.f.nombre.toLowerCase()).join(', ') + '.');
    } else l.push('🛒 La lista de compras está al final del PDF.');
    if (d.freezer.length) l.push('🧊 Separá la carne: ' + d.freezer.length + ' porciones van al freezer.');
    return l.join('\n');
  }
  function tablaCompras(items) {
    const grupos = {};
    items.forEach(i => (grupos[i.f.categoria] = grupos[i.f.categoria] || []).push(i));
    const h = ['<table>'];
    Object.keys(grupos).sort(ordenCat).forEach(g => {
      h.push('<tr><td class="sec" colspan="3">' + esc(g) + '</td></tr>');
      grupos[g].sort((a, b) => String(a.f.nombre).localeCompare(String(b.f.nombre))).forEach(i =>
        h.push('<tr><td class="chk"><div class="box2"></div></td><td>' + esc(i.f.nombre) + '</td><td>' + esc(pdfTxt(cantSemana(i))) + '</td></tr>'));
    });
    h.push('</table>');
    return h.join('');
  }
  function htmlDieta(d) {
    const h = [], ing = r => r._ing.map(it => esc(pdfTxt(ingredienteTxt(it)))).join(' &middot; ');
    const titulo = d.modo === 'stock' ? 'Dieta con lo que tenés en casa' : 'Dieta semanal completa';
    h.push('<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' + esc(titulo) + '</title><style>',
      '@page{size:A4;margin:12mm}body{font-family:Arial,Helvetica,sans-serif;font-size:10.5pt;color:#1f2937;margin:0;background:#fff}',
      'h1{font-size:19pt;margin:0 0 2px;color:#111827}h2{font-size:13pt;margin:18px 0 6px;padding-bottom:3px;border-bottom:2px solid #0f766e;color:#0f766e}',
      '.sub{color:#6b7280;margin-bottom:10px}.box{background:#f3f4f6;border-left:4px solid #0f766e;padding:7px 10px;margin:8px 0}',
      '.warn{background:#fff7ed;border-left:4px solid #ea580c;padding:7px 10px;margin:8px 0}',
      'table{width:100%;border-collapse:collapse;margin:4px 0 6px;page-break-inside:avoid}td,th{border:1px solid #d1d5db;padding:4px 6px;vertical-align:top;text-align:left}',
      'th{background:#e5e7eb;font-size:9.5pt}.c{width:70px;font-weight:bold;color:#374151}.n{white-space:nowrap;text-align:right;width:70px;color:#374151}',
      '.ing{color:#4b5563;font-size:9.5pt}.tot td{background:#f9fafb;font-weight:bold}.esp{color:#6b7280;font-style:italic}',
      '.box2{width:10px;height:10px;border:1.5px solid #4b5563}.chk{width:14px}.sec{background:#ecfdf5;font-weight:bold;color:#065f46}.pb{page-break-before:always}',
      '.rec{margin:0 0 10px;page-break-inside:avoid}.rec b{font-size:11pt}.pasos{white-space:pre-wrap;margin:3px 0 0;font-size:9.5pt}',
      '*{-webkit-print-color-adjust:exact;print-color-adjust:exact}</style></head><body>');
    h.push('<h1>' + titulo + '</h1>');
    h.push('<div class="sub">' + capital(fechaCorta(d.desde)) + ' al ' + fechaCorta(d.hasta) + ' &middot; armada el ' + fechaCorta(d.compra) +
      ' &middot; promedio ~' + n0(d.kcalProm) + ' kcal y ' + n0(d.protProm) + ' g de proteína por día</div>');
    const avisos = [];
    if (d.freezer.length) {
      const porAlim = {};
      d.freezer.forEach(x => (porAlim[x.alimento] = porAlim[x.alimento] || []).push(x));
      const l = Object.keys(porAlim).map(a => '<li><b>' + esc(a) + '</b>: ' + porAlim[a].map(x => n0(x.g) + ' g para ' + DIAS_LARGO[dow(x.fecha)] + ' (' + x.comida.toLowerCase() + ')').join('; ') + '</li>');
      const hel = Object.keys(d.heladera).map(a => esc(a) + ' ' + n0(d.heladera[a]) + ' g').join(', ');
      avisos.push('<div class="box"><b>Al volver del super, separá la carne en porciones.</b> Al freezer, en bolsitas con el día anotado:<ul style="margin:4px 0">' + l.join('') + '</ul>' +
        (hel ? 'A la heladera (se usa en los próximos días): ' + hel + '.<br>' : '') + 'El bot te avisa la noche anterior para pasarla del freezer a la heladera.<br>' +
        'Pan y fiambre: si comprás para toda la semana, guardá la mitad en el freezer (se descongelan en minutos). Las bananas, compralas medio verdes.</div>');
    } else if (d.modo === 'stock') avisos.push('<div class="box">Si tenés carne o pollo en el freezer, pasalos a la heladera la noche anterior. El bot te lo recuerda.</div>');
    if (d.perecederos.length) avisos.push('<div class="warn"><b>Se echan a perder rápido:</b> ' + esc(d.perecederos.join(', ')) + '. ' +
      (d.modo === 'stock' ? 'Usalos primero y no los compres antes de tiempo.' : 'Ya están puestos al principio de la semana: no cambies esas comidas a los últimos días.') + '</div>');
    if (avisos.length) h.push('<h2>Antes de empezar</h2>' + avisos.join(''));
    h.push('<h2>Menú día por día</h2>');
    d.dias.forEach(dia => {
      h.push('<table><tr><th colspan="3">' + capital(fechaCorta(dia.fecha)) + '</th></tr>');
      if (dia.entreno) h.push('<tr><td class="c">Entreno</td><td colspan="2" class="ing">' + esc(dia.entreno) + '</td></tr>');
      dia.comidas.forEach(x => {
        if (x.especial) {
          const t = { FAMILIA: 'Comida familiar: serví primero proteína y ensalada, y pesá el plato', LIBRE: x.comida === 'Desayuno' ? 'Desayuno afuera: café con leche + tostado o 2 medialunas como mucho (~400 kcal)' : 'Comida libre (~600 kcal, 40 g de proteína)', PERMITIDO: 'Comida libre: disfrutala sin contar 🍕' }[String(x.especial).toUpperCase()] || x.especial;
          h.push('<tr><td class="c">' + x.comida + '</td><td class="esp" colspan="2">' + esc(t) + '</td></tr>');
          return;
        }
        h.push('<tr><td class="c">' + x.comida + '</td><td><b>' + esc(x.rec.nombre) + '</b><div class="ing">' + ing(x.rec) + '</div></td><td class="n">' + n0(x.rec.kcal) + ' kcal<br>' + n0(x.rec.prot) + ' g prot</td></tr>');
      });
      if (dia.kcal) h.push('<tr class="tot"><td colspan="2">Total planificado' + (dia.comidas.some(x => x.especial) ? ' (sin contar comidas libres o familiares)' : '') + '</td><td class="n">' + n0(dia.kcal) + ' kcal<br>' + n0(dia.prot) + ' g</td></tr>');
      h.push('</table>');
    });
    h.push('<h2 class="pb">' + (d.modo === 'stock' ? 'Lo que falta para completar la semana' : 'Lista de compras de la semana') + '</h2>');
    if (d.modo === 'stock' && !d.compras.length) h.push('<div class="box">Con lo que tenés en casa alcanza para toda la semana' + (d.justos.length ? ' (fijate lo de abajo)' : '') + '. No hace falta comprar nada.</div>');
    else { h.push('<div class="sub">' + (d.modo === 'stock' ? 'Solo lo que no cubre tu stock.' : 'Es exactamente lo que usa este menú (con un 10% de margen). Fijate qué ya tenés y tachalo.') + '</div>'); h.push(tablaCompras(d.compras)); }
    if (d.justos.length) h.push('<h2>Te falta poco: fijate si te alcanza</h2><div class="sub">Ya tenés de esto, pero la semana usa un poco más de lo que cargaste.</div>' + tablaCompras(d.justos));
    if (d.opcionales.length) h.push('<h2>Opcionales</h2><div class="sub">Condimentos que usan algunas recetas. Si no tenés, hacelas igual sin eso.</div>' + tablaCompras(d.opcionales));
    if (d.despensa.length) h.push('<h2>Revisá si te queda</h2><div class="sub">Vienen en envases que duran más de una semana: comprá solo si se te terminó.</div>' + tablaCompras(d.despensa));
    h.push('<h2 class="pb">Recetas de la semana</h2>');
    d.recetas.forEach(r => h.push('<div class="rec"><b>' + esc(r.nombre) + '</b> <span class="sub">(' + n0(r.kcal) + ' kcal, ' + n0(r.prot) + ' g prot' + (r.tiempo ? ', ' + r.tiempo + ' min' : '') + ')</span>' +
      '<div class="ing">' + ing(r) + '</div><div class="pasos">' + esc(r.pasos || '') + '</div>' + (r.prep ? '<div class="ing"><b>Meal prep:</b> ' + esc(r.prep) + '</div>' : '') + '</div>'));
    h.push('</body></html>');
    return h.join('\n');
  }

  /* ================= API para la app (mismas formas que la versión anterior) ================= */
  function recetaWeb(rec) {
    if (!rec) return null;
    return { id: rec.id, nombre: rec.nombre, comida: rec.comida, kcal: r0(rec.kcal), prot: r0(rec.prot), carb: r0(rec.carb), grasa: r0(rec.grasa),
      tiempo: rec.tiempo || '', ing: rec._ing.map(it => ingredienteTxt(it).replace(/~/g, '≈ ')), pasos: String(rec.pasos || ''), prep: String(rec.prep || ''),
      activa: rec.activa !== false, origen: rec.origen || '', fresca: alterna(rec) };
  }
  /** La versión fresca de una receta, o la original si esta ya es la fresca. */
  function alterna(rec) {
    const f = rec.fresca_id ? buscarReceta(rec.fresca_id) : null;
    if (f) return { id: f.id, nombre: f.nombre, kcal: r0(f.kcal), tipo: 'fresca' };
    const o = D.recetas.find(r => r.fresca_id === rec.id && r.activa !== false);
    return o ? { id: o.id, nombre: o.nombre, kcal: r0(o.kcal), tipo: 'original' } : null;
  }
  const api = {};
  api.apiHoy = function (fecha) {
    fecha = fecha || hoyK();
    const tot = totalesDia(fecha), plan = planDe(fecha);
    const regs = D.comidas.filter(r => fechaDe(r) === fecha).sort((a, b) => String(a.hora || '').localeCompare(String(b.hora || '')))
      .map(r => ({ row: r.id, comida: r.comida, desc: r.descripcion, kcal: r0(r.kcal), prot: r0(r.prot), origen: r.origen }));
    const perm = (fecha === hoyK() && COMIDAS.some(c => String(plan[c]).toUpperCase() === 'PERMITIDO')) ? calcularPermitido(fecha) : null;
    const comidas = COMIDAS.map(c => {
      const v = plan[c], esp = esEspecial(v) ? String(v).toUpperCase() : '';
      const o = { comida: c, valor: esp || (buscarReceta(v) || {}).nombre || '', especial: esp, hechos: regs.filter(x => x.comida === c), rec: esp ? null : recetaWeb(buscarReceta(v)) };
      if (esp === 'FAMILIA' || esp === 'LIBRE') o.disponible = (esp === 'LIBRE' && GRUPO[c] !== 'Principal') ? kcalLibre(c) : r0(Math.max(0, kcalDisponibleComida(fecha, c)));
      if (esp === 'PERMITIDO' && perm) { const s = perm.porSlot.find(x => x.fecha === fecha && x.comida === c); o.disponible = s ? r0(s.kcal) : 0; }
      // Mover el permitido entre almuerzo y cena del mismo día
      const otra = c === 'Almuerzo' ? 'Cena' : c === 'Cena' ? 'Almuerzo' : null;
      if (otra) {
        const vOtra = String(plan[otra] || '').toUpperCase(), otraHecha = regs.some(x => x.comida === otra);
        if (!esp && !o.hechos.length && vOtra === 'PERMITIDO' && !otraHecha) o.moverDesde = otra;   // "usar el permitido acá"
        if (esp === 'PERMITIDO' && !o.hechos.length && !esEspecial(plan[otra])) o.moverA = otra;       // "lo usé en la otra comida"
      }
      return o;
    });
    const dd = datosDia(fecha);
    return { fecha, fechaTxt: capital(fechaCorta(fecha)), esHoy: fecha === hoyK(), ahora: comidaPorHora(),
      obj: { kcal: kcalDia(), prot: protDia() }, tot: { kcal: r0(tot.kcal), prot: r0(tot.p), carb: r0(tot.c), grasa: r0(tot.g) },
      comidas, extras: regs.filter(x => COMIDAS.indexOf(x.comida) < 0), banco: r0(bancoSemanal(fecha)),
      dia: { peso: dd.peso || '', entreno: !!dd.entreno, cardio: dd.cardio_min || '' } };
  };
  api.apiComi = function (fecha, comida, recetaId, porciones) {
    const rec = buscarReceta(recetaId);
    if (!rec) throw new Error('No encontré la receta');
    porciones = Number(porciones) || 1;
    agregarComida({ fecha, comida, descripcion: rec.nombre + (porciones !== 1 ? ' ×' + porciones : ''), kcal: r0(rec.kcal * porciones), prot: r1(rec.prot * porciones),
      carb: r1(rec.carb * porciones), grasa: r1(rec.grasa * porciones), origen: 'receta', receta_id: rec.id });
    // descuenta del stock lo que usó la receta (si lo tenías cargado)
    rec._ing.forEach(it => {
      const f = buscarAlimento(it.alimento_id);
      if (!f || !(Number(f.stock_g) > 0)) return;
      f.stock_g = r0(Math.max(0, Number(f.stock_g) - it.gramos * porciones));
      if (!f.stock_g) f.abierto = false;
      escribir({ tipo: 'upsert', tabla: 'alimentos', fila: limpiarAlimento(f) });
    });
    invalidar();
    return api.apiHoy(fecha);
  };
  api.apiBorrarRegistro = function (fecha, id) {
    const i = D.comidas.findIndex(r => r.id === id);
    if (i >= 0) { D.comidas.splice(i, 1); escribir({ tipo: 'delete', tabla: 'comidas', clave: { id } }); }
    return api.apiHoy(fecha);
  };
  /** items de la IA ({nombre_tabla, descripcion, gramos, kcal100...}) → items con macros de tu tabla. */
  api.itemsDesdeIA = function (items) {
    return (items || []).map(it => {
      const g = Number(it.gramos) || 0, f = it.nombre_tabla ? buscarAlimento(it.nombre_tabla) : null;
      const k100 = f ? { k: Number(f.kcal) || 0, p: Number(f.prot) || 0, c: Number(f.carb) || 0, g: Number(f.grasa) || 0 }
        : { k: Number(it.kcal100) || 0, p: Number(it.p100) || 0, c: Number(it.c100) || 0, g: Number(it.g100) || 0 };
      return { nombre: f ? f.nombre : (it.descripcion || it.nombre_tabla || 'Algo'), tabla: !!f, gramos: r0(g), k100, kcal: r0(k100.k * g / 100), prot: r1(k100.p * g / 100) };
    }).filter(x => x.gramos > 0);
  };
  api.stockDesdeIA = items => (items || []).map(it => { const f = buscarAlimento(it.nombre_tabla); return f ? { nombre: f.nombre, gramos: r0(it.gramos) } : null; }).filter(x => x && x.gramos > 0);
  api.apiGuardarItems = function (fecha, comida, items) {
    const hora = hhmm();
    items.forEach(it => {
      const g = Number(it.gramos) || 0;
      if (g <= 0) return;
      const k = it.k100 || {};
      agregarComida({ fecha, hora, comida, descripcion: it.nombre, gramos: r0(g), kcal: r0((k.k || 0) * g / 100), prot: r1((k.p || 0) * g / 100),
        carb: r1((k.c || 0) * g / 100), grasa: r1((k.g || 0) * g / 100), origen: it.tabla ? 'tabla' : 'estimado' });
    });
    return api.apiHoy(fecha);
  };
  api.apiAlimentos = () => D.alimentos.map(f => ({ id: f.id, nombre: f.nombre, cat: f.categoria, k100: { k: Number(f.kcal) || 0, p: Number(f.prot) || 0, c: Number(f.carb) || 0, g: Number(f.grasa) || 0 },
    pieza: f.pieza || '', gpp: Number(f.g_por_pieza) || 0 })).sort((a, b) => a.nombre.localeCompare(b.nombre));
  api.apiCandidatos = function (fecha, comida) {
    const enSemana = {}, lun = lunesDe(fecha);
    for (let d = lun; d <= addDias(lun, 6); d = addDias(d, 1)) COMIDAS.forEach(c => enSemana[planDe(d)[c]] = 1);
    return { semana: candidatosIntercambio(fecha, comida).map(x => ({ fecha: x.fecha, comida: x.comida, diaTxt: capital(DIAS_LARGO[dow(x.fecha)]) + ' · ' + x.comida.toLowerCase(), rec: recetaWeb(x.rec) })),
      fuera: poolDe(GRUPO[comida]).filter(r => !enSemana[r.id]).map(recetaWeb) };
  };
  api.apiIntercambiar = function (f1, c1, f2, c2) {
    asegurarSemana(f1); asegurarSemana(f2);
    const v1 = planDe(f1)[c1], v2 = planDe(f2)[c2];
    setSemana(f1, c1, v2);
    setSemana(f2, c2, esEspecial(v1) ? 'LIBRE' : v1);
    invalidar();
    return api.apiHoy(f1);
  };
  api.apiReemplazar = function (fecha, comida, recetaId) {
    if (!buscarReceta(recetaId)) throw new Error('No pude cambiarla');
    asegurarSemana(fecha);
    setSemana(fecha, comida, recetaId);
    invalidar();
    return api.apiHoy(fecha);
  };
  api.apiRegistro = function (fecha) {
    fecha = fecha || hoyK();
    const dd = datosDia(fecha), hist = [];
    for (let i = 27; i >= 0; i--) { const f = addDias(fecha, -i), d = datosDia(f); hist.push({ fecha: f, peso: Number(d.peso) || null, pasos: Number(d.pasos) || null, cardio: Number(d.cardio_min) || null }); }
    const cint = D.diario.filter(r => Number(r.cintura) > 0).sort((a, b) => fechaDe(a).localeCompare(fechaDe(b))).map(r => ({ fecha: fechaDe(r), cm: Number(r.cintura) }));
    const p7 = promedio('peso', addDias(fecha, -6), fecha), p7a = promedio('peso', addDias(fecha, -13), addDias(fecha, -7));
    const v = x => x === null || x === undefined ? '' : x;
    return { fecha, fechaTxt: capital(fechaCorta(fecha)), esLunes: dow(fecha) === 1,
      dia: { peso: v(dd.peso), pasos: v(dd.pasos), cintura: v(dd.cintura), sueno: v(dd.sueno), cardio: v(dd.cardio_min), nota: dd.nota || '' },
      hist, cintura: cint.slice(-8), prom7: p7 ? r1(p7) : null, cambio: (p7 && p7a) ? r1(p7 - p7a) : null,
      objPeso: Number(C('peso_objetivo', 80)), objPasos: Number(C('pasos_objetivo', 8000)), cardioPlan: planCardio(fecha) };
  };
  api.apiGuardarRegistro = function (fecha, d) {
    const campos = { peso: 'peso', pasos: 'pasos', cintura: 'cintura', sueno: 'sueno', cardio: 'cardio_min', nota: 'nota' }, cambios = {};
    Object.keys(campos).forEach(k => {
      if (d[k] === undefined || d[k] === null) return;
      if (k === 'nota') { cambios.nota = String(d[k]) || null; return; }
      if (d[k] === '') { cambios[campos[k]] = null; return; }
      const x = numero(d[k]);
      if (x === null) return;
      cambios[campos[k]] = (k === 'pasos' || k === 'cardio') ? r0(x) : x;
    });
    upsertDia(fecha, cambios);
    return api.apiRegistro(fecha);
  };
  api.apiEntreno = function (fecha, diaRutina) {
    fecha = fecha || hoyK();
    const regs = entrenosOrden(), d = diaRutina ? DIAS.indexOf(diaRutina) : dow(fecha);
    const hoyRegs = regs.filter(r => fechaDe(r) === fecha), prev = regs.filter(r => fechaDe(r) !== fecha);
    const ejercicios = rutinaDia(d).map(ej => {
      const ult = ultimaMarca(ej.ejercicio, prev), hecho = hoyRegs.find(r => norm(r.ejercicio) === norm(ej.ejercicio));
      const sug = sugerencia(ej, ult);
      return { nombre: ej.ejercicio, series: Number(ej.series) || 3, min: ej.reps_min, max: ej.reps_max, descanso: fmtDescanso(ej.descanso_s), nota: ej.nota || '',
        ult: ult ? { fecha: capital(fechaCorta(ult.fecha)), peso: ult.peso, reps: ult.reps } : null, sug: typeof sug === 'string' ? sug : sug.txt, pesoSug: ult ? sug.peso : '',
        hecho: hecho ? { peso: Number(hecho.peso) || 0, reps: (hecho.reps || []).map(Number) } : null };
    });
    const dias = [1, 2, 3, 4, 5, 6, 0].filter(x => D.rutina.some(r => Number(r.dia) === x)).map(x => DIAS[x]);
    return { fecha, fechaTxt: capital(fechaCorta(fecha)), dia: DIAS[d], dias, ejercicios, cardio: planCardio(fecha), entreno: !!datosDia(fecha).entreno };
  };
  api.apiGuardarEntreno = function (fecha, diaRutina, series) {
    const nombres = series.map(x => norm(x.ejercicio));
    for (let i = D.entrenos.length - 1; i >= 0; i--) {
      const r = D.entrenos[i];
      if (fechaDe(r) === fecha && nombres.indexOf(norm(r.ejercicio)) >= 0) { D.entrenos.splice(i, 1); escribir({ tipo: 'delete', tabla: 'entrenos', clave: { id: r.id } }); }
    }
    let n = 0;
    series.forEach(x => {
      const reps = (x.reps || []).map(Number).filter(r => r > 0);
      if (!reps.length) return;
      const fila = { id: uuid(), fecha, ejercicio: x.ejercicio, peso: numero(x.peso) || 0, reps, nota: null };
      D.entrenos.push(fila);
      escribir({ tipo: 'upsert', tabla: 'entrenos', fila: Object.assign({}, fila) });
      n++;
    });
    if (n) upsertDia(fecha, { entreno: true });
    return api.apiEntreno(fecha, diaRutina);
  };
  api.apiSemana = function (fecha) {
    fecha = fecha || hoyK();
    const lun = lunesDe(fecha), dias = [];
    for (let d = lun; d <= addDias(lun, 6); d = addDias(d, 1)) {
      const p = planDe(d), reg = totalesDia(d).comidas;
      let k = 0, pr = 0;
      const comidas = COMIDAS.map(c => {
        const v = p[c], rec = buscarReceta(v);
        if (rec) { k += rec.kcal; pr += rec.prot; }
        return { comida: c, valor: rec ? rec.nombre : (v || '—'), especial: esEspecial(v), id: rec ? rec.id : '', kcal: rec ? r0(rec.kcal) : 0, hecho: !!reg[c] };
      });
      dias.push({ fecha: d, txt: capital(DIAS_LARGO[dow(d)]) + ' ' + Number(d.slice(8)), hoy: d === hoyK(), pasado: d < hoyK(), comidas, kcal: r0(k), prot: r0(pr), entreno: grupoDia(d) });
    }
    const r = rangoDieta();
    return { lunes: lun, titulo: fechaCorta(lun) + ' al ' + fechaCorta(addDias(lun, 6)), dias, esActual: lun === lunesDe(hoyK()),
      rangoDieta: (r.desdeComida ? artC(r.desdeComida) + ' ' + r.desdeComida.toLowerCase() + ' de hoy' : fechaCorta(r.desde)) + ' al domingo ' + Number(addDias(r.lunes, 6).slice(8)),
      stockItems: Object.keys(stockActual()).length, modo: C('dieta_modo', '') };
  };
  api.apiReceta = id => recetaWeb(buscarReceta(id));
  api.apiArmarDieta = function (modo) {
    modo = modo === 'stock' ? 'stock' : 'completo';
    const stock = stockActual();
    if (modo === 'stock' && !Object.keys(stock).length) throw new Error('Tu stock está vacío: cargalo primero en Más → Stock.');
    const r = rangoDieta();
    const res = generarSemana(r.lunes, r.desde, { modo, compra: hoyK(), stock, desdeComida: r.desdeComida });
    guardarSemana(res.plan);
    setConfig({ dieta_modo: modo, dieta_compra: hoyK() });
    const d = datosDieta(r, modo, res.faltan);
    const fila = i => ({ nombre: i.f.nombre, cant: cantSemana(i) });
    return { html: htmlDieta(d), resumen: resumenDieta(d), kcal: r0(d.kcalProm), prot: r0(d.protProm), modo,
      compras: d.compras.map(fila), justos: d.justos.map(fila), opcionales: d.opcionales.map(fila),
      freezer: d.freezer.map(x => x.alimento + ' ' + n0(x.g) + ' g → ' + DIAS_LARGO[dow(x.fecha)] + ' (' + x.comida.toLowerCase() + ')'), semana: api.apiSemana(r.desde) };
  };
  /** PDF de la semana que ya está armada (sin rehacerla). */
  api.apiDietaActual = function () {
    const r = rangoDieta(), modo = C('dieta_modo', 'completo') === 'stock' ? 'stock' : 'completo';
    let faltan = null;
    if (modo === 'stock') { // recalcula lo que falta con el stock actual
      faltan = {}; const resto = stockActual();
      for (let f = r.desde; f <= addDias(r.lunes, 6); f = addDias(f, 1)) COMIDAS.forEach((c, ci) => {
        if (f === r.desde && r.desdeComida && ci < COMIDAS.indexOf(r.desdeComida)) return;
        const rec = buscarReceta(planDe(f)[c]); if (!rec) return;
        Object.entries(rasgos(rec).g).forEach(([a, g]) => { const usa = Math.min(resto[a] || 0, g); resto[a] = (resto[a] || 0) - usa; if (g > usa) faltan[a] = (faltan[a] || 0) + g - usa; });
      });
    }
    return { html: htmlDieta(datosDieta(r, modo, faltan)) };
  };
  /** Envases grandes (aceite, yerba, fideos…): solo lo que usás en la semana, sin redondear al paquete. */
  const cantSemana = i => i.envase ? pesoTxt(i.g, /\d\s?(ml|L)\b/.test(String(i.f.unidad || ''))) + ' (para la semana)' : textoCompra(i.f, i.g, i.base);
  api.apiLista = function () {
    const r = armarLista(), grupos = {};
    r.items.sort((a, b) => a.nombre.localeCompare(b.nombre)).forEach(i => (grupos[i.seccion] = grupos[i.seccion] || []).push({ nombre: i.nombre, cant: cantSemana(i) }));
    return { tipo: 'semanal', rango: (r.sem.desde === hoyK() ? 'hoy' : fechaCorta(r.sem.desde)) + ' al ' + fechaCorta(r.sem.hasta),
      secciones: Object.keys(grupos).sort(ordenCat).map(g => ({ nombre: g, items: grupos[g] })),
      revisar: r.revisar.sort((a, b) => a.nombre.localeCompare(b.nombre)).map(i => ({ nombre: i.nombre, cant: 'usás ≈ ' + pesoTxt(i.base, /\d\s?(ml|L)\b/.test(String(i.f.unidad || ''))) + ' · ' + String(i.f.unidad) })),
      gastos: api.apiGastosResumen() };
  };
  api.apiStock = function () {
    const f = D.config.stock_fecha;
    return { fecha: f ? capital(fechaCorta(String(f).slice(0, 10))) : '', items: D.alimentos.filter(x => x.frecuencia !== 'No compro' || Number(x.stock_g) > 0).sort((a, b) => a.nombre.localeCompare(b.nombre))
      .map(x => ({ nombre: x.nombre, cat: x.categoria, g: r0(x.stock_g), pieza: x.pieza || '', gpp: Number(x.g_por_pieza) || 0, unidad: x.unidad || '', abierto: !!x.abierto })) };
  };
  api.apiAbierto = function (nombre, abierto) { const f = buscarAlimento(nombre); if (!f) throw new Error('No encontré ' + nombre); f.abierto = !!abierto; escribir({ tipo: 'upsert', tabla: 'alimentos', fila: limpiarAlimento(f) }); invalidar(); return api.apiStock(); };
  api.abiertos = () => D.alimentos.filter(f => f.abierto && Number(f.stock_g) > 0).map(f => ({ nombre: f.nombre, g: r0(f.stock_g) }));
  api.apiGuardarStock = function (cambios) { cambiarStock(cambios.map(c => ({ nombre: c.nombre, gramos: Number(c.gramos) || 0, modo: 'set' }))); setConfig({ stock_fecha: hoyK() }); return api.apiStock(); };
  api.apiVaciarStock = function () { cambiarStock(D.alimentos.filter(f => Number(f.stock_g) > 0).map(f => ({ nombre: f.id, gramos: 0, modo: 'set' }))); return api.apiStock(); };
  api.apiSumarStock = function (items) { cambiarStock(items.map(i => ({ nombre: i.nombre, gramos: Number(i.gramos) || 0, modo: 'sumar' }))); setConfig({ stock_fecha: hoyK() }); return api.apiStock(); };
  api.apiGastosResumen = function () {
    const g = gastosMes();
    const ult = D.gastos.slice().sort((a, b) => fechaDe(b).localeCompare(fechaDe(a))).slice(0, 6).map(r => ({ id: r.id, fecha: capital(fechaCorta(fechaDe(r))), monto: r0(r.monto), cat: r.categoria, nota: r.nota || '' }));
    return { total: r0(g.total), presupuesto: Number(C('presupuesto_mes', 200000)), porCat: g.porCat, ultimos: ult };
  };
  api.apiGasto = function (monto, categoria, nota) {
    monto = Number(String(monto).replace(/\$|\s/g, '').replace(/\./g, '').replace(',', '.'));
    if (!(monto > 0)) throw new Error('Monto inválido');
    const fila = { id: uuid(), fecha: hoyK(), monto: r0(monto), categoria: categoria || 'Otro', nota: nota || null };
    D.gastos.push(fila);
    escribir({ tipo: 'upsert', tabla: 'gastos', fila: Object.assign({}, fila) });
    return api.apiGastosResumen();
  };
  api.apiBorrarGasto = function (id) {
    const i = D.gastos.findIndex(g => g.id === id);
    if (i >= 0) { D.gastos.splice(i, 1); escribir({ tipo: 'delete', tabla: 'gastos', clave: { id } }); }
    return api.apiGastosResumen();
  };
  api.apiResumen = function () {
    const f = hoyK(), cs = consumoSemana(f, true), dom = addDias(lunesDe(f), 6), diasRest = diffDias(f, dom) + 1, perm = calcularPermitido(f);
    return { banco: r0(bancoSemanal(f)), semana: r0(cs.kcal), objSemana: kcalSemana(), sinReg: cs.sinReg, porDia: r0((kcalSemana() - cs.kcal) / diasRest), diasRest,
      permitido: perm.porSlot.map(s => ({ txt: s.comida + ' del ' + fechaCorta(s.fecha), kcal: r0(s.kcal) })), disponible: r0(perm.disponible),
      kcalDia: kcalDia(), protDia: protDia(), whey: usaWhey() };
  };
  api.apiWhey = function (tiene) { setConfig({ usar_whey: !!tiene }); return api.apiResumen(); };

  /* ---------- Recetas (activar, crear) ---------- */
  api.apiRecetas = function () {
    idx();
    const orden = { Desayuno: 0, Almuerzo: 1, Merienda: 2, Cena: 3 };
    return D.recetas.slice().sort((a, b) => orden[a.comida] - orden[b.comida] || String(a.codigo || 'Z').localeCompare(String(b.codigo || 'Z')) || a.nombre.localeCompare(b.nombre))
      .map(r => Object.assign(recetaWeb(r), { codigo: r.codigo || '', whey: tieneWhey(r) }));
  };
  api.apiActivarReceta = function (id, activa) {
    const r = buscarReceta(id); if (!r) throw new Error('No encontré la receta');
    r.activa = !!activa;
    escribir({ tipo: 'upsert', tabla: 'recetas', fila: limpiarReceta(r) });
    invalidar();
    return api.apiRecetas();
  };
  function limpiarReceta(r) { return { id: r.id, codigo: r.codigo || null, nombre: r.nombre, comida: r.comida, tiempo: r.tiempo || null, pasos: r.pasos || null, prep: r.prep || null, origen: r.origen || 'Base', activa: r.activa !== false, fresca_id: r.fresca_id || null }; }
  /** Propuesta de la IA → receta con macros de tu tabla (sin guardar). */
  api.recetaDesdeIA = function (comida, r) {
    const ing = [], descartados = [];
    (r.ingredientes || []).forEach(it => { const f = buscarAlimento(it.nombre_tabla); if (f && Number(it.gramos) > 0) ing.push({ alimento: f.nombre, alimento_id: f.id, gramos: r0(it.gramos) }); else descartados.push(it.nombre_tabla); });
    const t = { kcal: 0, p: 0, c: 0, g: 0 };
    ing.forEach(it => { const m = macros(buscarAlimento(it.alimento_id), it.gramos); t.kcal += m.kcal; t.p += m.p; t.c += m.c; t.g += m.g; });
    const pasos = (r.pasos || []).map((p, i) => (i + 1) + '. ' + String(p).replace(/^\d+[.)]\s*/, '')).join('\n');
    const rec = { id: 'nueva', nombre: r.nombre || 'Receta nueva', comida, tiempo: Number(r.tiempo_min) || null, pasos, prep: r.prep || '', _ing: ing, kcal: r0(t.kcal), prot: r1(t.p), carb: r1(t.c), grasa: r1(t.g) };
    return { borrador: { nombre: rec.nombre, comida, tiempo: rec.tiempo, pasos, prep: rec.prep, ing }, vista: recetaWeb(rec), descartados };
  };
  api.apiGuardarReceta = function (b, reemplazaId) {
    if (!b || !b.ing || !b.ing.length) throw new Error('La receta no tiene ingredientes');
    let nombre = b.nombre, n = 2;
    while (D.recetas.some(r => norm(r.nombre) === norm(nombre))) nombre = b.nombre + ' (' + (n++) + ')';
    let max = 0;
    D.recetas.forEach(r => { const m = String(r.codigo || '').match(/^R(\d+)$/); if (m) max = Math.max(max, Number(m[1])); });
    const rec = { id: uuid(), codigo: 'R' + ('0' + (max + 1)).slice(-2), nombre, comida: b.comida, tiempo: b.tiempo || null, pasos: b.pasos || null, prep: b.prep || null, origen: 'IA', activa: true };
    D.recetas.push(rec);
    escribir({ tipo: 'upsert', tabla: 'recetas', fila: Object.assign({}, rec) });
    b.ing.forEach(it => {
      const fila = { id: uuid(), receta_id: rec.id, alimento_id: it.alimento_id, gramos: it.gramos };
      D.ingredientes.push(fila);
      escribir({ tipo: 'upsert', tabla: 'ingredientes', fila });
    });
    invalidar();
    if (reemplazaId) {
      const vieja = buscarReceta(reemplazaId);
      if (vieja) {
        vieja.activa = false; escribir({ tipo: 'upsert', tabla: 'recetas', fila: limpiarReceta(vieja) });
        // en lo que queda de la semana, la nueva toma su lugar
        const hoy = hoyK();
        D.semana.filter(s => s.receta_id === vieja.id && fechaDe(s) >= hoy && !totalesDia(fechaDe(s)).comidas[s.comida]).forEach(s => setSemana(fechaDe(s), s.comida, rec.id));
        invalidar();
      }
    }
    return { id: rec.id, recetas: api.apiRecetas() };
  };
  /** Lo que la IA necesita saber para proponer una receta. */
  api.contextoReceta = function (comida) {
    return { comida, objetivo: OBJETIVO_COMIDA[comida] || [600, 45], gustos: C('gustos', ''),
      recetas: D.recetas.filter(r => r.activa !== false).map(r => r.nombre + ' (' + r.comida + ')').join('; '),
      alimentos: D.alimentos.filter(r => r.categoria !== 'Preparados' && r.categoria !== 'Bebidas').map(r => r.nombre).join('; ') };
  };

  /* ---------- Ajustes ---------- */
  api.apiAjustes = function () {
    const c = D.config;
    return { kcal_dia: kcalDia(), kcal_semana: kcalSemana(), prot_dia: protDia(), peso_objetivo: Number(C('peso_objetivo', 80)), pasos_objetivo: Number(C('pasos_objetivo', 8000)),
      presupuesto_mes: Number(C('presupuesto_mes', 200000)), kcal_familia: Number(C('kcal_familia', 750)), kcal_libre: Number(C('kcal_libre', 650)),
      max_dia_permitido: Number(C('max_dia_permitido', 3000)), fecha_inicio: fechaInicio(), usar_whey: usaWhey(), gustos: C('gustos', ''),
      telegram: !!c.telegram_chat_id, recordatorios: D.recordatorios.slice().sort((a, b) => String(a.hora).localeCompare(String(b.hora)))
        .map(r => ({ id: r.id, tipo: r.tipo, dias: r.dias, hora: String(r.hora).slice(0, 5), activo: r.activo !== false, desc: r.descripcion || nombreRecordatorio(r.tipo) })) };
  };
  api.apiGuardarAjustes = function (a) {
    const cambios = {};
    ['kcal_dia', 'kcal_semana', 'prot_dia', 'pasos_objetivo', 'presupuesto_mes', 'kcal_familia', 'kcal_libre', 'max_dia_permitido'].forEach(k => { const x = numero(a[k]); if (x !== null && x > 0) cambios[k] = r0(x); });
    const p = numero(a.peso_objetivo); if (p !== null && p > 30) cambios.peso_objetivo = p;
    if (/^\d{4}-\d{2}-\d{2}$/.test(a.fecha_inicio || '')) cambios.fecha_inicio = a.fecha_inicio;
    if (a.gustos !== undefined) cambios.gustos = String(a.gustos).slice(0, 600) || null;
    if (a.usar_whey !== undefined) cambios.usar_whey = !!a.usar_whey;
    setConfig(cambios);
    invalidar();
    return api.apiAjustes();
  };
  api.apiRecordatorio = function (id, cambios) {
    const r = D.recordatorios.find(x => x.id === id); if (!r) throw new Error('No encontré el recordatorio');
    if (cambios.activo !== undefined) r.activo = !!cambios.activo;
    if (/^\d{1,2}:\d{2}$/.test(cambios.hora || '')) r.hora = ('0' + cambios.hora).slice(-5);
    escribir({ tipo: 'upsert', tabla: 'recordatorios', fila: Object.assign({}, r) });
    return api.apiAjustes();
  };

  /** Pasa el permitido a 'comida' (almuerzo o cena) y lo que había ahí va a la otra comida del día. */
  api.apiMoverPermitido = function (fecha, comida) {
    if (!ES_PRINCIPAL(comida)) throw new Error('El permitido se mueve entre almuerzo y cena');
    const plan = planDe(fecha), reg = totalesDia(fecha).comidas;
    const origen = COMIDAS.find(c => c !== comida && ES_PRINCIPAL(c) && String(plan[c]).toUpperCase() === 'PERMITIDO' && !reg[c]);
    if (!origen) throw new Error('Ese día no tiene un permitido pendiente para mover');
    asegurarSemana(fecha);
    // donde estaba el permitido va una receta de esa comida (si era la cena, una cena liviana)
    const enSemana = {}, lun = lunesDe(fecha);
    for (let d = lun; d <= addDias(lun, 6); d = addDias(d, 1)) COMIDAS.forEach(c => enSemana[planDe(d)[c]] = 1);
    const pool = poolDe(GRUPO[origen]), libres = pool.filter(r => !enSemana[r.id]);
    const elegida = (libres.length ? libres : pool)[Math.floor(Math.random() * (libres.length || pool.length))];
    setSemana(fecha, comida, 'PERMITIDO');
    setSemana(fecha, origen, elegida ? elegida.id : '');
    invalidar();
    return api.apiHoy(fecha);
  };

  /* ---------- Calculadora del permitido ---------- */
  const RAPIDOS = [['🍕', 'Pizza de muzzarella', 110, 'Porción de pizza'], ['🥟', 'Empanada de carne al horno', 90, 'Empanada'],
    ['🍔', 'Medallón de hamburguesa comercial', 110, 'Medallón de hamburguesa'], ['🍞', 'Pan de hamburguesa', 60, 'Pan de hamburguesa'],
    ['🍟', 'Papas fritas', 150, 'Porción de papas fritas'], ['🥩', 'Asado (tira o vacío, cocido)', 250, 'Porción de asado'],
    ['🌭', 'Chorizo parrillero', 100, 'Chorizo'], ['🍖', 'Milanesa de carne frita', 180, 'Milanesa frita'],
    ['🍺', 'Cerveza', 473, 'Lata de cerveza'], ['🥃', 'Fernet con Coca Zero (trago)', 300, 'Fernet con Coca Zero'],
    ['🥃', 'Fernet con Coca común (trago)', 300, 'Fernet con Coca común'], ['🥤', 'Coca-Cola común', 350, 'Vaso grande de Coca'],
    ['🥐', 'Medialuna', 45, 'Medialuna'], ['🍮', 'Dulce de leche', 20, 'Cucharada de dulce de leche']];
  api.apiCalculadora = function () {
    const f = hoyK(), p = calcularPermitido(f);
    const slots = p.porSlot.map(s => ({ fecha: s.fecha, comida: s.comida, hoy: s.fecha === f, kcal: r0(s.kcal), topeado: s.topeado,
      txt: (s.fecha === f ? 'Hoy' : capital(DIAS_LARGO[dow(s.fecha)])) + ' · ' + s.comida.toLowerCase() }));
    const rapidos = RAPIDOS.map(([emoji, n, g, nombre]) => {
      const a = buscarAlimento(n); if (!a) return null;
      return { emoji, nombre, gramos: g, tabla: true, k100: { k: Number(a.kcal) || 0, p: Number(a.prot) || 0, c: Number(a.carb) || 0, g: Number(a.grasa) || 0 }, kcal: r0((Number(a.kcal) || 0) * g / 100) };
    }).filter(Boolean);
    return { slots, disponible: r0(p.disponible), banco: r0(p.banco), rapidos, tope: Number(C('max_dia_permitido', 3000)) };
  };

  /* ---------- Mi día (rutina diaria) ---------- */
  const tipoDia = f => { const d = dow(f); return d === 0 ? 'domingo' : d === 6 ? 'sabado' : 'laboral'; };
  const claveHora = h => (String(h).slice(0, 5) < '05:00' ? '2' : '1') + String(h).slice(0, 5); // 00:30 va al final del día
  api.apiMiDia = function (fecha) {
    fecha = fecha || hoyK();
    const tipo = tipoDia(fecha), plan = planDe(fecha), card = cardioDe(fecha), rut = rutinaDia(dow(fecha));
    const comidaTxt = c => {
      const v = plan[c], e = String(v || '').toUpperCase();
      if (e === 'PERMITIDO') return '🍕 tu permitido';
      if (e === 'LIBRE') return c === 'Desayuno' ? 'afuera / libre (~' + kcalLibre(c) + ' kcal)' : 'libre (~' + kcalLibre(c) + ' kcal)';
      if (e === 'FAMILIA') return 'comida familiar';
      const r = buscarReceta(v); return r ? r.nombre : 'a elegir';
    };
    const tok = { desayuno: comidaTxt('Desayuno'), almuerzo: comidaTxt('Almuerzo'), merienda: comidaTxt('Merienda'), cena: comidaTxt('Cena'),
      entreno: rut.length ? rut.slice(0, 2).map(r => r.ejercicio).join(', ') + (rut.length > 2 ? ' y ' + (rut.length - 2) + ' más' : '') : 'hoy no toca fuerza',
      cinta_manana: card.manana, cinta_tarde: card.tarde, cinta: card.finde };
    const items = D.agenda.filter(a => a.tipo_dia === tipo).sort((a, b) => claveHora(a.hora).localeCompare(claveHora(b.hora)))
      .map(a => ({ id: a.id, hora: String(a.hora).slice(0, 5), texto: String(a.texto).replace(/\{(\w+)\}/g, (m, k) => tok[k] !== undefined ? tok[k] : m) }));
    let iAhora = -1;
    if (fecha === hoyK()) { const h = claveHora(hhmm()); items.forEach((it, i) => { if (claveHora(it.hora) <= h) iAhora = i; }); }
    items.forEach((it, i) => it.estado = fecha !== hoyK() ? '' : i < iAhora ? 'pasado' : i === iAhora ? 'ahora' : 'proximo');
    return { fecha, tipo, tipoTxt: TIPOS_DIA[tipo], items, ahora: items[iAhora] || null, sigue: items[iAhora + 1] || null };
  };
  api.apiAgenda = tipo => D.agenda.filter(a => a.tipo_dia === tipo).sort((a, b) => claveHora(a.hora).localeCompare(claveHora(b.hora)))
    .map(a => ({ id: a.id, hora: String(a.hora).slice(0, 5), texto: a.texto }));
  api.apiGuardarAgenda = function (it) {
    if (!TIPOS_DIA[it.tipo_dia]) throw new Error('Tipo de día inválido');
    if (!/^\d{1,2}:\d{2}$/.test(it.hora || '')) throw new Error('Hora inválida');
    let fila = it.id ? D.agenda.find(a => a.id === it.id) : null;
    if (!fila) { fila = { id: uuid() }; D.agenda.push(fila); }
    Object.assign(fila, { tipo_dia: it.tipo_dia, hora: ('0' + it.hora).slice(-5), texto: String(it.texto || '').slice(0, 200) || '…' });
    escribir({ tipo: 'upsert', tabla: 'agenda', fila: Object.assign({}, fila) });
    return api.apiAgenda(it.tipo_dia);
  };
  api.apiBorrarAgenda = function (id) {
    const i = D.agenda.findIndex(a => a.id === id); if (i < 0) return [];
    const tipo = D.agenda[i].tipo_dia; D.agenda.splice(i, 1);
    escribir({ tipo: 'delete', tabla: 'agenda', clave: { id } });
    return api.apiAgenda(tipo);
  };

  /** Todo para que la app abra al instante. */
  api.apiTodo = () => ({ apiHoy: api.apiHoy(null), apiRegistro: api.apiRegistro(null), apiEntreno: api.apiEntreno(null, null), apiSemana: api.apiSemana(null), apiResumen: api.apiResumen(), apiLista: api.apiLista('semanal') });

  /* ================= RECORDATORIOS (textos para Telegram) ================= */
  function nombreRecordatorio(t) {
    if (String(t).indexOf('comida:') === 0) return 'Aviso de ' + String(t).slice(7).toLowerCase();
    return { pesaje: 'Pesarte', cintura: 'Medir cintura', entreno: 'Entrenar', faltan_comidas: 'Comidas sin anotar', resumen_dia: 'Resumen del día', permitido: 'Tu permitido del finde',
      resumen_semana: 'Resumen de la semana', meal_prep: 'Meal prep', lista_semanal: 'Lista de compras semanal', lista_mensual: 'Lista de compras mensual',
      descongelar: 'Descongelar la carne', dieta_semanal: 'Armar la semana' }[t] || t;
  }
  const btn = (t, s, sub) => [[t, urlApp(s, sub)]];
  /** ¿Qué recordatorios tocan ahora? (no repite en el día, no manda viejos de más de 90 min) */
  api.recordatoriosPendientes = function () {
    const f = hoyK(), h = hhmm();
    return D.recordatorios.filter(r => {
      if (r.activo === false || !diaIncluido(r.dias, f)) return false;
      const hora = String(r.hora).slice(0, 5);
      if (h < hora || minutos(h) - minutos(hora) > 90) return false;
      return String(r.ultimo_envio || '').slice(0, 10) !== f;
    });
  };
  /** Devuelve { texto, botones: [[[texto, url]]] } o null si no hay nada que avisar. */
  api.mensajeRecordatorio = function (tipo) {
    const f = hoyK(), dd = datosDia(f);
    if (String(tipo).indexOf('comida:') === 0) {
      const c = COMIDAS.find(x => norm(x) === norm(tipo.split(':')[1]));
      if (!c || totalesDia(f).comidas[c]) return null;
      const v = planDe(f)[c];
      const esp = { FAMILIA: '👨‍👩‍👦 comida familiar: serví primero proteína y ensalada', LIBRE: '🆓 comida libre (~600 kcal, 40 g de proteína)', PERMITIDO: '🍕 permitido del finde, disfrutalo' }[String(v).toUpperCase()];
      const rec = esp ? null : buscarReceta(v);
      return { texto: '⏰ <b>' + c + '</b>: ' + (esp || (rec ? esc(rec.nombre) + ' (' + n0(rec.kcal) + ' kcal · ' + n0(rec.prot) + ' g prot)' : 'nada planificado')), botones: [btn('🍽️ Abrir Hoy', 'hoy')] };
    }
    switch (tipo) {
      case 'pesaje':
        if (dd.peso) return null;
        return { texto: '☀️ ¡Buen día! A la balanza: después del baño, antes de tomar o comer nada ⚖️\nY no te olvides la creatina 💊', botones: [btn('⚖️ Anotar peso', 'registro')] };
      case 'cintura':
        return { texto: '📏 Lunes de cinta métrica: medí la cintura a la altura del ombligo, parado y relajado, al final de una exhalación normal (sin meter panza ni apretar).', botones: [btn('📏 Anotar cintura', 'registro')] };
      case 'entreno': {
        const rut = rutinaDia(dow(f));
        if (!rut.length || dd.entreno) return null;
        return { texto: '🏋️ <b>¡A entrenar!</b> Hoy: ' + rut.map(r => r.ejercicio).slice(0, 3).join(', ') + (rut.length > 3 ? ' y ' + (rut.length - 3) + ' más' : '') + '.', botones: [btn('🏋️ Abrir el entreno', 'entreno')] };
      }
      case 'faltan_comidas': {
        const reg = totalesDia(f).comidas, p = planDe(f);
        const faltan = COMIDAS.filter(c => !reg[c] && !esEspecial(p[c]));
        if (!faltan.length) return null;
        return { texto: '📝 Te faltan anotar: <b>' + faltan.join(', ') + '</b>. Si comiste lo del plan, es un toque en "La comí".', botones: [btn('🍽️ Abrir Hoy', 'hoy')] };
      }
      case 'resumen_dia': return resumenDia(f);
      case 'permitido': return textoPermitido(f);
      case 'resumen_semana': return resumenSemana(f);
      case 'meal_prep': return mealPrep(f);
      case 'lista_semanal': case 'lista_mensual': {
        const t = tipo === 'lista_semanal' ? 'semanal' : 'mensual', l = api.apiLista(t);
        if (!l.secciones.length) return null;
        const lin = ['🛒 <b>Lista ' + t + '</b>' + (t === 'semanal' ? ' (' + l.rango + ')' : ''), ''];
        l.secciones.forEach(s => { lin.push((EMOJI_CAT[s.nombre] || '•') + ' <b>' + esc(s.nombre) + '</b>'); s.items.forEach(i => lin.push('   ☐ ' + esc(i.nombre) + ': ' + esc(i.cant))); lin.push(''); });
        return { texto: lin.join('\n'), botones: [btn('🛒 Abrir la lista', 'mas', 'compras')] };
      }
      case 'descongelar': return avisoDescongelar(f);
      case 'dieta_semanal':
        return { texto: '🗓️ <b>¡Se viene semana nueva!</b> ¿La armamos? En la app elegís completa o con lo que tenés, y te genera el PDF con menú, recetas y lista de compras.',
          botones: [btn('🗓️ Armar la semana', 'semana'), btn('📦 Cargar stock primero', 'mas', 'stock')] };
    }
    return null;
  };
  function resumenDia(f) {
    const t = totalesDia(f), dd = datosDia(f), meta = kcalDia(), prot = protDia(), dif = meta - t.kcal;
    const l = ['🌙 <b>Resumen del ' + fechaCorta(f) + '</b>', ''];
    l.push('🔥 Calorías: ' + n0(t.kcal) + ' / ' + n0(meta) + (dif >= 0 ? ' (sobraron ' + n0(dif) + ')' : ' (te pasaste ' + n0(-dif) + ')'));
    l.push('🥩 Proteína: ' + n0(t.p) + ' / ' + prot + ' g' + (t.p >= prot * 0.9 ? ' ✅' : ''));
    const extras = [];
    if (dd.peso) extras.push('⚖️ ' + n1(dd.peso) + ' kg');
    if (dd.pasos) extras.push('👣 ' + n0(dd.pasos) + ' pasos');
    if (dd.cardio_min) extras.push('🚶 ' + n0(dd.cardio_min) + ' min cinta');
    extras.push(dd.entreno ? '🏋️ Entrenaste ✅' : (rutinaDia(dow(f)).length ? '🏋️ Sin entreno ❌' : '😎 Día sin fuerza'));
    l.push(extras.join(' · '));
    l.push('🏦 Banco semanal: ' + signo(bancoSemanal(f) + (t.kcal > 0 ? meta - t.kcal : 0)) + ' kcal', '');
    const faltan = COMIDAS.filter(x => !t.comidas[x]), ahorro = Number(C('ahorro_max_dia', 300));
    let c;
    if (faltan.length) c = '📝 Te falta anotar: <b>' + faltan.join(', ') + '</b>. Sin datos no hay magia: anotalo en la app, es un toque (y podés cargar días anteriores con la flecha ‹).';
    else if (dif < -400) c = '😬 Hoy se fue de mambo. No pasa nada, pero mañana volvemos al plan al pie de la letra. El banco lo compensa.';
    else if (dif > ahorro + 100) c = '⚠️ Comiste bastante menos que el objetivo. No ahorres más de ' + ahorro + ' por día: pasar hambre en la semana termina en atracón el finde.';
    else if (t.p < prot * 0.8) c = '🥩 Te quedaste corto de proteína. Mañana sumá un yogur proteico o una lata de atún.';
    else c = azar(['🔥 Día redondo. Así, uno atrás del otro.', '💪 Impecable. El vos de diciembre te lo agradece.', '👏 Otro día en la bolsa. Seguí así, crack.', '✅ Cumpliste. Ahora a dormir 7–8 horas, que ahí también se quema grasa.']);
    l.push(c);
    return { texto: l.join('\n'), botones: [btn('🍽️ Abrir Hoy', 'hoy')] };
  }
  function textoPermitido(f) {
    const r = calcularPermitido(f);
    const l = ['🍕 <b>Tu permitido</b>', '', '📅 Semana: consumiste ' + n0(r.consumido) + ' kcal y lo planificado de acá al domingo suma ' + n0(r.planificado) + '.',
      '🏦 Banco hasta ayer: ' + signo(r.banco) + ' kcal' + (r.sinReg ? ' (' + r.sinReg + ' día' + (r.sinReg > 1 ? 's' : '') + ' sin registros: los conté como día normal)' : ''), ''];
    if (!r.porSlot.length) l.push(r.disponible >= 0 ? 'Esta semana no tenés un permitido planificado, pero te sobran <b>' + n0(r.disponible) + ' kcal</b> de margen.' : '🚨 Venís ' + n0(-r.disponible) + ' kcal arriba del presupuesto. Nada de extras esta semana.');
    else if (r.disponible <= 0) l.push('🚨 <b>Sin permitido esta semana.</b> Te pasaste ' + n0(-r.disponible) + ' kcal. El finde tocá comida normal del plan y el lunes arrancamos de cero. Sin culpa, pero sin excusas 💪');
    else {
      r.porSlot.forEach(s => {
        l.push('🎉 <b>' + s.comida + ' del ' + fechaCorta(s.fecha) + ': ' + n0(s.kcal) + ' kcal</b>');
        l.push('   ≈ ' + n1(s.kcal / 300) + ' porciones de pizza · o ' + n1(s.kcal / 550) + ' hamburguesas de local · o ' + n1(s.kcal / 200) + ' latas de birra');
        if (s.topeado) l.push('   (Lo topeé para que ese día no pases de ' + n0(C('max_dia_permitido', 3000)) + ' kcal. El resto queda de colchón 🛟)');
      });
      l.push('', 'Tip: sumale proteína (carne, pollo) y no llegues con hambre: merendá bien ese día.');
    }
    return { texto: l.join('\n'), botones: [btn('📊 Ver resumen', 'mas', 'resumen')] };
  }
  function mealPrep(f) {
    const dias = [1, 2, 3].map(i => addDias(f, i)), cuenta = {};
    dias.forEach(d => { const plan = planDe(d); COMIDAS.forEach(c => { const rec = buscarReceta(plan[c]); if (rec && rec.prep) { const x = cuenta[rec.id] = cuenta[rec.id] || { rec, n: 0, dias: [] }; x.n++; x.dias.push(DIAS[dow(d)]); } }); });
    const ids = Object.keys(cuenta);
    if (!ids.length) return null;
    const l = ['🧊 <b>Meal prep</b> para ' + dias.map(d => DIAS[dow(d)]).join(', '), ''];
    ids.forEach(id => {
      const x = cuenta[id];
      l.push('👨‍🍳 <b>' + esc(x.rec.nombre) + '</b> × ' + x.n + ' porciones (' + x.dias.join(', ') + ')');
      l.push('   ' + x.rec._ing.map(it => esc(it.alimento) + ' ' + n0(it.gramos * x.n) + ' g').join(' · '));
      l.push('   💡 ' + esc(x.rec.prep), '');
    });
    l.push('Cociná todo junto aprovechando el horno encendido. Táperes a la heladera y listo 💪');
    return { texto: l.join('\n'), botones: [btn('🗓️ Ver la semana', 'semana')] };
  }
  function avisoDescongelar(f) {
    const manana = addDias(f, 1), modo = C('dieta_modo', ''), compra = String(C('dieta_compra', '')).slice(0, 10);
    const p = planDe(manana), items = [];
    COMIDAS.forEach(c => {
      const rec = buscarReceta(p[c]); if (!rec) return;
      rec._ing.forEach(it => {
        const fa = buscarAlimento(it.alimento_id);
        if (!fa || fa.categoria !== 'Carnicería') return;
        const lim = HELADERA_CARNE[norm(fa.nombre)] !== undefined ? HELADERA_CARNE[norm(fa.nombre)] : HELADERA_CARNE_DEF;
        if (modo === 'stock' || !compra || diffDias(compra, manana) > lim) items.push(n0(it.gramos) + ' g de ' + fa.nombre.toLowerCase() + ' (' + c.toLowerCase() + ')');
      });
    });
    if (!items.length) return null;
    return { texto: '🧊➡️ <b>Pasá del freezer a la heladera</b> para mañana:\n• ' + items.join('\n• ') + (modo === 'stock' || !compra ? '\n<i>(si la tenías congelada)</i>' : '') + '\nAsí se descongela despacio y segura.', botones: [] };
  }
  function resumenSemana(f) {
    const lun = lunesDe(f), dom = addDias(lun, 6);
    const pAct = promedio('peso', lun, dom), pAnt = promedio('peso', addDias(lun, -7), addDias(lun, -1)), p2 = promedio('peso', addDias(lun, -14), addDias(lun, -8));
    const cint = promedio('cintura', lun, dom), pasos = promedio('pasos', lun, dom);
    let kcal = 0, prot = 0, diasCon = 0;
    for (let d = lun; d <= dom; d = addDias(d, 1)) { const t = totalesDia(d); if (t.kcal > 0) { kcal += t.kcal; prot += t.p; diasCon++; } }
    const entrenos = D.diario.filter(r => fechaDe(r) >= lun && fechaDe(r) <= dom && r.entreno).length;
    const dEntreno = new Set(D.rutina.map(r => Number(r.dia))).size || 5;
    let gasto = 0; D.gastos.forEach(r => { if (fechaDe(r) >= lun && fechaDe(r) <= dom) gasto += Number(r.monto) || 0; });
    const l = ['📅 <b>Resumen de la semana</b> (' + fechaCorta(lun) + ' al ' + fechaCorta(dom) + ')', ''];
    l.push('⚖️ Peso promedio: ' + (pAct ? n1(pAct) + ' kg' + (pAnt ? ' (' + signo1(pAct - pAnt) + ' kg)' : '') : 'sin datos'));
    if (cint) l.push('📏 Cintura: ' + n1(cint) + ' cm');
    l.push('🔥 Calorías: ' + (diasCon ? n0(kcal) + ' / ' + n0(kcalSemana()) + ' (' + n0(kcal / diasCon) + '/día en ' + diasCon + ' días registrados)' : 'sin registros'));
    if (diasCon) l.push('🥩 Proteína promedio: ' + n0(prot / diasCon) + ' g/día');
    l.push('🏋️ Entrenos: ' + entrenos + ' / ' + dEntreno + (entrenos >= dEntreno ? ' 🔥' : ''));
    if (pasos) l.push('👣 Pasos promedio: ' + n0(pasos));
    if (gasto) l.push('💸 Gasto de la semana: $' + n0(gasto));
    const nro = nroSemana(f), ritmo = (pAct && p2) ? (p2 - pAct) / 2 : (pAct && pAnt) ? (pAnt - pAct) : null;
    let ajuste = null;
    if (nro >= 2 && nro % 2 === 0 && ritmo !== null) {
      l.push('', '📈 Ritmo reciente: <b>' + n1(ritmo) + ' kg/semana</b>');
      if (ritmo < 0.5) { l.push('Vamos lento. Te propongo bajar 150 kcal/día (de ' + n0(kcalDia()) + ' a ' + n0(kcalDia() - 150) + ').'); ajuste = -150; }
      else if (ritmo > 1 && nro >= 4) { l.push('Vas muy rápido: arriesgás músculo. Te propongo subir 150 kcal/día.'); ajuste = 150; }
      else l.push('✅ Ritmo ideal. No tocamos nada.');
    }
    l.push('', entrenos >= dEntreno && diasCon >= 6 ? '🏆 Semana de campeón. A repetirla.' : azar(['Nueva semana, nueva oportunidad. Vamos con todo 💪', 'Lo que no fue perfecto, se corrige el lunes. Constancia > perfección.']));
    const botones = [];
    if (ajuste) botones.push([['✅ Aplicar ' + (ajuste > 0 ? '+' : '−') + '150', 'aj|' + ajuste], ['Dejar igual', 'aj|0']]);
    botones.push(btn('📊 Ver en la app', 'registro'));
    return { texto: l.join('\n'), botones };
  }

  return Object.assign(api, {
    hoyK, hhmm, planDe, generarSemana, guardarSemana, calcularPermitido, buscarReceta, buscarAlimento, totalesDia, invalidar, setConfig,
    datosDieta, htmlDieta, rangoDieta, textoCompra, armarLista, poolDe, rasgos, D
  });
}
