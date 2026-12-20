// parser.js — módulo ES

const MAPA_RAIZ = { C: "DO", D: "RE", E: "MI", F: "FA", G: "SOL", A: "LA", B: "SI" };

const RE_ACORDE = /^([A-G])([#b]?)(.*?)(?:\/([A-G])([#b]?))?$/;
const RE_CABECERA = /^segundos_por_linea\s*=\s*([0-9.]+)\s*$/;
const RE_TITULO = /^titulo\s*=\s*(.+?)\s*$/;
const RE_OVERRIDE = /^\[\s*(\d+)\s*,\s*([0-9.]+)\s*\]\s*$/;

export function convertirToken(token) {
  const m = RE_ACORDE.exec(token);
  if (!m) return token;
  const [, raiz, acc, sufijo, bajoRaiz, bajoAcc] = m;
  let out = MAPA_RAIZ[raiz] + acc + sufijo;
  if (bajoRaiz) out += "/" + MAPA_RAIZ[bajoRaiz] + bajoAcc;
  return out;
}

export function tokenizarLetra(letra) {
  const tokens = [];
  const re = /\S+|\s+/g;
  let m, idx = 0;
  while ((m = re.exec(letra)) !== null) {
    const texto = m[0];
    const tipo = /^\s+$/.test(texto) ? "gap" : "palabra";
    tokens.push({ tipo, inicio: m.index, fin: m.index + texto.length, indice: idx++ });
  }
  return tokens;
}

export function extraerAcordes(lineaAcordes) {
  const acordes = [];
  const re = /\S+/g;
  let m;
  while ((m = re.exec(lineaAcordes)) !== null) {
    acordes.push({ raw: m[0], col: m.index });
  }
  return acordes;
}

function buscarToken(tokens, col) {
  for (const t of tokens) {
    if (col >= t.inicio && col < t.fin) return t;
  }
  if (tokens.length > 0) return tokens[tokens.length - 1];
  return null;
}

export function parseLinea(acordesStr, letraStr) {
  const tokens = tokenizarLetra(letraStr);
  const acordesRaw = extraerAcordes(acordesStr);
  const resultado = [];
  for (const a of acordesRaw) {
    const token = buscarToken(tokens, a.col);
    resultado.push({
      acordeRaw: a.raw,
      acordeEsp: convertirToken(a.raw),
      col: a.col,
      ancla: token ? token.tipo : "gap",
      indice: token ? token.indice : -1,
      offset: token ? a.col - token.inicio : 0,
    });
  }
  return resultado;
}

export function parseArchivo(texto) {
  const lineas = texto.split(/\r?\n/);
  let segundosPorLinea = null;
  let titulo = null;
  const overrides = {};
  const warnings = [];
  const cuerpo = [];

  for (const linea of lineas) {
    let m;
    if ((m = RE_CABECERA.exec(linea))) {
      segundosPorLinea = parseFloat(m[1]);
    } else if ((m = RE_TITULO.exec(linea))) {
      titulo = m[1];
    } else if ((m = RE_OVERRIDE.exec(linea))) {
      const indice = parseInt(m[1], 10);
      const seg = parseFloat(m[2]);
      if (seg < 3) throw new Error(`tiempo de override < 3s en línea ${indice}`);
      if (Object.prototype.hasOwnProperty.call(overrides, indice))
        throw new Error(`override duplicado para línea ${indice}`);
      overrides[indice] = seg;
    } else {
      cuerpo.push(linea);
    }
  }

  if (segundosPorLinea === null) throw new Error("falta segundos_por_linea");
  if (segundosPorLinea < 3) throw new Error("segundos_por_linea < 3s");

  while (cuerpo.length > 0 && cuerpo[cuerpo.length - 1].trim() === "") cuerpo.pop();

  if (cuerpo.length % 2 !== 0)
    throw new Error("cuerpo impar: falta pareja acordes+letra");

  const lineasLogicas = [];
  for (let i = 0; i < cuerpo.length; i += 2) {
    const indice = i / 2 + 1;
    const acordesStr = cuerpo[i];
    const letraStr = cuerpo[i + 1];
    const segundos = Object.prototype.hasOwnProperty.call(overrides, indice)
      ? overrides[indice]
      : segundosPorLinea;
    lineasLogicas.push({
      indice,
      acordes: acordesStr,
      letra: letraStr,
      segundos,
      acordesParseados: parseLinea(acordesStr, letraStr),
    });
  }

  for (const idxStr of Object.keys(overrides)) {
    const idx = parseInt(idxStr, 10);
    if (idx < 1 || idx > lineasLogicas.length)
      warnings.push(`override para línea ${idx} inexistente (hay ${lineasLogicas.length})`);
  }

  return { titulo, segundosPorLinea, overrides, lineasLogicas, warnings };
}