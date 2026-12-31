// Le TV hanno browser di qualche anno fa (dal motore 68 in poi): qui ci sono i sostituti delle funzioni che non conoscono.
// Va caricato per primo ed è scritto apposta nel modo più vecchio, perché lo devono capire tutti. Dove la funzione c'è già non cambia niente.
(function (w) {
  'use strict';
  if (typeof globalThis === 'undefined') w.globalThis = w;
  // three.js le usa solo per fare pulizia: un riferimento normale va bene lo stesso
  if (!w.WeakRef) { w.WeakRef = function (x) { this.x = x; }; w.WeakRef.prototype.deref = function () { return this.x; }; }
  if (!w.FinalizationRegistry) { w.FinalizationRegistry = function () {}; w.FinalizationRegistry.prototype.register = w.FinalizationRegistry.prototype.unregister = function () {}; }
  function metti(o, nome, f) { if (!o[nome]) Object.defineProperty(o, nome, { value: f, writable: true, configurable: true }); }
  function spiana(a, quanto) { return a.reduce(function (r, x) { return r.concat(quanto > 0 && Array.isArray(x) ? spiana(x, quanto - 1) : [x]); }, []); }
  metti(Array.prototype, 'flat', function (q) { return spiana(this, q === undefined ? 1 : q); });
  metti(Array.prototype, 'flatMap', function (f, io) { return spiana(this.map(f, io), 1); });
  function al(i) { i = Math.trunc(i) || 0; return this[i < 0 ? this.length + i : i]; }
  metti(Array.prototype, 'at', al); metti(String.prototype, 'at', al);
  metti(String.prototype, 'replaceAll', function (a, b) { return this.split(a).join(b); });
  metti(Object, 'fromEntries', function (c) { var o = {}; Array.from(c).forEach(function (x) { o[x[0]] = x[1]; }); return o; });
  metti(Object, 'hasOwn', function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); });
  metti(Element.prototype, 'replaceChildren', function () { while (this.firstChild) this.removeChild(this.firstChild); this.append.apply(this, arguments); });
  // i numeri: il segno più davanti (dal motore 77) e il simbolo corto dell'euro (dall'80)
  var Vero = Intl.NumberFormat, senzaPiu = false, senzaCorto = false;
  try { senzaPiu = new Vero('it-IT', { signDisplay: 'exceptZero', maximumFractionDigits: 0 }).format(1.2) !== '+1' || new Vero('it-IT', { signDisplay: 'exceptZero', maximumFractionDigits: 0 }).format(0.2) !== '0'; } catch (e) { senzaPiu = true; }
  try { new Vero('it-IT', { style: 'currency', currency: 'EUR', currencyDisplay: 'narrowSymbol' }); } catch (e) { senzaCorto = true; }
  if (senzaPiu || senzaCorto) {
    Intl.NumberFormat = function (lingua, o) {
      var p = Object.assign({}, o), piu = senzaPiu && p.signDisplay === 'exceptZero';
      if (senzaPiu) delete p.signDisplay;
      if (senzaCorto && p.currencyDisplay === 'narrowSymbol') p.currencyDisplay = 'symbol';
      var f = new Vero(lingua, p);
      return { format: function (x) { var t = f.format(x); if (!piu) return t; return !/[1-9]/.test(t) ? t.replace(/^[-+\u2212]/, '') : x > 0 ? '+' + t : t; }, resolvedOptions: function () { return f.resolvedOptions(); } };
    };
  }
})(window);
