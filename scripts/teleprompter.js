// teleprompter.js — módulo ES
import { renderLineaLogica } from "./render.js";

export class Teleprompter {
  constructor({ contenedor, cancion, onCambioLinea }) {
    this.contenedor = contenedor;
    this.cancion = cancion;
    this.lineas = cancion.lineasLogicas;
    this.indiceActual = 0;
    this.pausado = true;
    this.multiplicador = 1;
    this.timerId = null;
    this.onCambioLinea = onCambioLinea || (() => {});
  }

  montar() {
    this.contenedor.innerHTML = "";
    this.slots = {
      anterior: document.createElement("div"),
      actual: document.createElement("div"),
      siguiente: document.createElement("div"),
    };
    this.slots.anterior.className = "slot anterior";
    this.slots.actual.className = "slot actual";
    this.slots.siguiente.className = "slot siguiente";
    this.contenedor.appendChild(this.slots.anterior);
    this.contenedor.appendChild(this.slots.actual);
    this.contenedor.appendChild(this.slots.siguiente);
    this.render();
  }

  render() {
    const i = this.indiceActual;
    const ant = this.lineas[i - 1];
    const act = this.lineas[i];
    const sig = this.lineas[i + 1];

    this.slots.anterior.innerHTML = "";
    this.slots.actual.innerHTML = "";
    this.slots.siguiente.innerHTML = "";

    if (ant) this.slots.anterior.appendChild(renderLineaLogica(ant, "anterior"));
    if (act) this.slots.actual.appendChild(renderLineaLogica(act, "actual"));
    if (sig) this.slots.siguiente.appendChild(renderLineaLogica(sig, "siguiente"));

    this.onCambioLinea(i, act);
  }

  iniciar() {
    if (!this.pausado) return;
    this.pausado = false;
    this.programar();
  }

  pausar() {
    this.pausado = true;
    if (this.timerId) clearTimeout(this.timerId);
    this.timerId = null;
  }

  programar() {
    if (this.pausado) return;
    const act = this.lineas[this.indiceActual];
    if (!act) return;
    const ms = (act.segundos * 1000) / this.multiplicador;
    this.timerId = setTimeout(() => {
      this.siguiente();
      this.programar();
    }, ms);
  }

  siguiente() {
    if (this.indiceActual < this.lineas.length - 1) {
      this.indiceActual++;
      this.render();
    } else {
      this.pausar();
    }
  }

  anterior() {
    if (this.indiceActual > 0) {
      this.indiceActual--;
      this.render();
    }
  }

  setMultiplicador(m) {
    this.multiplicador = m;
    if (!this.pausado) {
      if (this.timerId) clearTimeout(this.timerId);
      this.programar();
    }
  }

  irA(indice) {
    if (indice >= 0 && indice < this.lineas.length) {
      this.indiceActual = indice;
      this.render();
    }
  }
}