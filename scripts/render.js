// render.js — módulo ES

export function renderAcordes(acordesParseados, letraLen) {
  const colocados = [];
  const colisiones = [];
  const ordenados = [...acordesParseados].sort((a, b) => a.col - b.col);

  for (const a of ordenados) {
    let col = Math.max(0, a.col);
    for (const c of colocados) {
      const finC = c.col + c.texto.length;
      if (col < finC && col + a.acordeEsp.length > c.col) {
        col = finC + 1;
        colisiones.push({ acorde: a.acordeEsp, colOriginal: a.col, colFinal: col });
      }
    }
    colocados.push({ texto: a.acordeEsp, col });
  }

  let maxLen = letraLen;
  for (const c of colocados) maxLen = Math.max(maxLen, c.col + c.texto.length);
  const arr = new Array(maxLen).fill(" ");
  for (const c of colocados) {
    for (let i = 0; i < c.texto.length; i++) arr[c.col + i] = c.texto[i];
  }
  return { texto: arr.join("").replace(/\s+$/, ""), colisiones };
}

export function renderLineaLogica(linea, clase) {
  const { texto: acordesTxt } = renderAcordes(linea.acordesParseados, linea.letra.length);
  const div = document.createElement("div");
  div.className = "linea-logica " + (clase || "");
  const preA = document.createElement("pre");
  preA.className = "acordes";
  preA.textContent = acordesTxt;
  const preL = document.createElement("pre");
  preL.className = "letra";
  preL.textContent = linea.letra;
  div.appendChild(preA);
  div.appendChild(preL);
  return div;
}