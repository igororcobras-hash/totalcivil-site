/* Teste da calculadora dos agentes: compara com valores conferidos por outra implementação (Python). node scripts/assistente/t-calculos.js */
const K = require('../../assistente-calculos.js');
const OK = { viga_biapoiada: [60, 90, 6.48], viga_2vaos: [-31.25, 17.578125, 62.5, 18.75], flexao_ca: [0.22328, 5.6124], cortante_ca: [390.536, 69.247, 4.0155, 2.0520], euler: [1233.70],
  aco_compressao: [0.90032, 0.71229, 647.54], indices_solo: [15.6522, 0.66090, 39.792, 60.148], rankine: [0.33333, 61.3333, 1.47826], adensamento: [16.4198], vesic: [18.4011, 703.92, 234.64],
  decourt: [1005.31, 628.319, 816.814], racional: [1166.667, 1.166667], kirpich: [23.1233], lamina_circular: [0.611187, 1.656849, null, 434.192], canal: [1.148545, 1.350785, 0.498507],
  sarjeta: [168.315, 3.33333], reservacao: [2160], risco: [63.9603], hazen: [1.131768, 4.143316], bomba: [9.055385, 12.311876], vazao_esgoto: [2.777778, 5], tanque_septico: [1975], dner: [43.591869],
  numero_n: [627647.39], terraplenagem: [100, 125], massa_asfaltica: [6, 0.3, 0.72], curva_simples: [72.794, 139.6263, 12.8356], parada: [84.571], gms: [-22.5], distancia: [1513.841], consumo_cimento: [363.79, 7.2758, 181.895],
  bdi: [24.84195], reajuste: [5000, 105000], aditivo128: [12, 8.333333, 211200, 8800], price: [8884.88], escada: [16, 18, 27.5], telhado: [104.4031], queda_mono: [25, 2.02273] };
let n = 0, mal = 0;
for (const c of K.lista) {
  const r = K.rodar(c.id, Object.fromEntries(c.c.map(k => [k[0], k[2]]))).r; if (!OK[c.id]) { mal++; console.log('sem valor de teste', c.id); continue; }
  if (OK[c.id].length !== r.length) { mal++; console.log('tamanho', c.id); }
  OK[c.id].forEach((e, i) => { if (e == null) return; n++; if (Math.abs(r[i][1] - e) > 2e-4 * Math.max(1, Math.abs(e))) { mal++; console.log('ERRO', c.id, r[i][0], r[i][1], 'esperado', e); } });
}
const falha = (id, v, nome) => { try { K.rodar(id, v); mal++; console.log('devia recusar', nome); } catch (e) { n++; } };
falha('flexao_ca', { b: 20, d: 20, fck: 25, Mk: 200 }, 'seção insuficiente'); falha('dner', { N: 1e6, CBR: 1 }, 'CBR 1'); falha('racional', { C: '', i: 1, A: 1 }, 'vazio'); falha('racional', { C: -1, i: 1, A: 1 }, 'negativo');
falha('lamina_circular', { Q: 900, D: 0.6, n: 0.013, I: 0.5 }, 'tubo pequeno'); falha('racional', { C: '0,7abc', i: 1, A: 1 }, 'texto');
if (K.numero('1.234,5') !== 1234.5 || K.numero('0,7') !== 0.7 || K.numero('1000000') !== 1e6) { mal++; console.log('número'); }
console.log(K.lista.length + ' cálculos, ' + n + ' conferências, ' + mal + ' erro(s)'); process.exit(mal ? 1 : 0);
