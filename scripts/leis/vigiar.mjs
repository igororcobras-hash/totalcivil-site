// LEIS-01: robô diário SEM IA. Lê a API pública do Senado (Dados Abertos, sem senha), separa as normas federais
// que interessam a orçamento, licitação e engenharia e grava assistente-base/leis.json (só nome, data, ementa oficial e link).
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ARQ = process.env.LEIS_ARQ || path.join(RAIZ, 'assistente-base', 'leis.json');
const API = process.env.LEIS_API || 'https://legis.senado.leg.br/dadosabertos/legislacao/lista.json';
const sem = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const TEMAS = [
  ['Licitação e contratos', /14\.133|licitac|contratac(ao|oes) public|contratos administrativos|pregao|registro de precos|compras publicas|concess(ao|oes) e parcer|parcerias? publico/],
  ['Orçamento de obras e folha', /7\.983|sinapi|custos? de obras|obras e servicos de engenharia|obras publicas|desonerac|contribuicao previdenciaria sobre a receita|14\.973|12\.546|salario.minimo/],
  ['Saneamento e recursos hídricos', /saneamento|esgot|abastecimento de agua|recursos hidricos|drenagem|manejo de aguas pluviais|residuos solidos|lixoes/],
  ['Engenharia, cidades e trânsito', /\bengenhe|confea|\bcrea\b|parcelamento do solo|regularizacao fundiaria|plano diretor|mobilidade urbana|acessibilidade|minha casa|habitacao de interesse|licenciamento ambiental|seguranca de barragens|construcao civil/]
];
// crédito aberto no orçamento da União, qualificação de projeto etc. não mudam a regra de ninguém
const RUIDO = /estrutura regimental|dia mundial|transporte rodoviario|fundo garantidor|credito (suplementar|especial|extraordinario)|abre ao(s)? orcamento|denomina|dia nacional|utilidade publica, para fins de desapropriacao|qualificacao de (empreend|projeto)|altera o decreto .* que qualifica/;
export function tema(ementa) { const e = sem(ementa); if (RUIDO.test(e)) return null; const t = TEMAS.find(x => x[1].test(e)); return t ? t[0] : null; }
const iso = d => { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(d || ''); return m ? m[3] + '-' + m[2] + '-' + m[1] : null; };
export function filtrar(docs) {
  const v = new Map();
  for (const d of docs) {
    const t = tema(d.ementa), data = iso(d.dataassinatura);
    if (!t || !data || !/^\d+$/.test(String(d.id))) continue;
    v.set(String(d.id), { id: String(d.id), nome: String(d.normaNome), data, tema: t, ementa: String(d.ementa).trim().slice(0, 600), link: 'https://legis.senado.leg.br/norma/' + d.id });
  }
  return [...v.values()].sort((a, b) => b.data.localeCompare(a.data) || b.id.localeCompare(a.id));
}
async function ler(tipo, ano) {
  const r = await fetch(API + '?tipo=' + tipo + '&ano=' + ano, { headers: { 'User-Agent': 'TotalCivil-Leis/1.0 (+https://totalcivil.com.br)', Accept: 'application/json' }, signal: AbortSignal.timeout(90000) });
  if (r.status === 404) return [];
  if (!r.ok) throw new Error(tipo + ' ' + ano + ': HTTP ' + r.status);
  const j = await r.json(), d = j && j.ListaDocumento && j.ListaDocumento.documentos && j.ListaDocumento.documentos.documento;
  return d ? [].concat(d) : [];
}
export async function executar(hoje = new Date()) {
  const ano = hoje.getUTCFullYear(), docs = []; let n = 0;
  for (const a of [ano, ano - 1]) for (const t of ['LEI', 'LCP', 'DEC', 'MPV']) { const x = await ler(t, a); n += x.length; docs.push(...x); }
  if (n < 50) throw new Error('a API devolveu só ' + n + ' normas: algo mudou, nada foi gravado');
  const corte = new Date(hoje); corte.setUTCMonth(corte.getUTCMonth() - 12);
  const normas = filtrar(docs).filter(x => x.data >= corte.toISOString().slice(0, 10)).slice(0, 60);
  if (!normas.length) throw new Error('nenhuma norma passou no filtro: algo mudou, nada foi gravado');
  let antes = {}; try { antes = JSON.parse(fs.readFileSync(ARQ, 'utf8')); } catch (e) {}
  const velhos = new Set((antes.normas || []).map(x => x.id)), novas = normas.filter(x => !velhos.has(x.id));
  const dia = hoje.toISOString().slice(0, 10);
  const passou = antes.conferidoEm ? (Date.parse(dia) - Date.parse(antes.conferidoEm)) / 864e5 : 99;
  console.log(n + ' normas lidas; ' + normas.length + ' do nosso assunto em 12 meses; ' + novas.length + ' nova(s).');
  novas.slice(0, 30).forEach(x => console.log('  NOVA ' + x.data + ' [' + x.tema + '] ' + x.nome + ' — ' + x.ementa.slice(0, 160)));
  if (JSON.stringify(antes.normas) === JSON.stringify(normas) && passou < 7) { console.log('Sem mudança: nada a gravar.'); return false; }
  fs.writeFileSync(ARQ, JSON.stringify({ sobre: 'Normas federais novas, lidas sem IA dos Dados Abertos do Senado. Ementa oficial; leia o texto antes de aplicar.', fonte: 'https://legis.senado.leg.br/dadosabertos/', conferidoEm: dia, normas }, null, 1) + '\n');
  return true;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) executar().catch(e => { console.error('ERRO ' + e.message); process.exit(1); });
