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
// Portarias do Ministério da Gestão (LEIS-02): desde 2027 são elas que atualizam os valores da Lei 14.133 (Decreto 12.807/2025, art. 3º).
// Lê a página pública do ministério, não o Diário Oficial. Se a página falhar, mantém o que já estava gravado.
const MGI = process.env.LEIS_MGI || 'https://www.gov.br/gestao/pt-br/acesso-a-informacao/institucional/atos-normativos/{ano}/{ano}-portarias';
const MES = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const limpo = h => h.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&ordm;/g, 'º').replace(/&ordf;/g, 'ª').replace(/&([aeiouc])(acute|grave|circ|tilde|cedil);/gi, (_, l, a) => (l + { acute: '\u0301', grave: '\u0300', circ: '\u0302', tilde: '\u0303', cedil: '\u0327' }[a]).normalize('NFC')).replace(/&amp;/g, '&').replace(/&(quot|ldquo|rdquo);/g, '"').replace(/&ndash;/g, '–').replace(/\s+/g, ' ').trim();
export function portarias(html) {
  const links = [...String(html).matchAll(/<a\b[^>]*href="(https:\/\/www\.in\.gov\.br\/(?:en\/)?web\/dou\/-\/[\w.\/%-]+)"[^>]*>([\s\S]*?)<\/a>/gi)].filter(m => /portaria/i.test(limpo(m[2])));
  return links.map((m, i) => {
    const nome = limpo(m[2]).replace(/[,.;]+$/, ''), dt = /(\d{1,2})[ºo°]? de ([a-z]+) de (\d{4})/.exec(sem(nome)), mes = dt ? MES.indexOf(dt[2]) + 1 : 0;
    const bloco = html.slice(m.index + m[0].length, links[i + 1] ? links[i + 1].index : m.index + m[0].length + 6000);
    const ementa = bloco.split(/<\/?(?:p|br|div|li|ul|h\d|td|tr)\b[^>]*>/i).map(limpo).find(x => x.length >= 25) || '';
    return { id: 'mgi-' + (/(\d+)$/.exec(m[1]) || [0, m[1]])[1], nome: nome.slice(0, 160), data: mes ? dt[3] + '-' + String(mes).padStart(2, '0') + '-' + dt[1].padStart(2, '0') : null, ementa: ementa.slice(0, 600), link: m[1] };
  });
}
async function lerMGI(ano) {
  const r = await fetch(MGI.replaceAll('{ano}', ano), { headers: { 'User-Agent': 'TotalCivil-Leis/1.0 (+https://totalcivil.com.br)', Accept: 'text/html' }, signal: AbortSignal.timeout(90000) });
  if (r.status === 404) return null;   // no começo do ano a página nova ainda não existe
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const l = portarias(await r.text()); if (!l.length) throw new Error('nenhuma portaria reconhecida na página');
  return l;
}
const FORA = /alienacao|bens? imove|imovel|orcamento de investimento/;   // venda de imóvel da União e estatais: não é obra
async function doMGI(ano, antigas) {
  const v = new Map(antigas.filter(x => !FORA.test(sem(x.ementa))).map(x => [x.id, x]));
  for (const a of [ano, ano - 1]) try {
    const l = await lerMGI(a); if (!l) { console.log('Portarias do MGI ' + a + ': página ainda não existe.'); continue; }
    console.log('Portarias do MGI ' + a + ': ' + l.length + ' lidas.');
    for (const x of l) { const t = tema(x.ementa); if (x.data && !FORA.test(sem(x.ementa)) && (t === TEMAS[0][0] || t === TEMAS[1][0])) v.set(x.id, { id: x.id, nome: x.nome, data: x.data, tema: t, ementa: x.ementa, link: x.link }); }
  } catch (e) { console.log('AVISO portarias do MGI ' + a + ': ' + e.message + '. Mantidas as já gravadas.'); }
  return [...v.values()];
}
export async function executar(hoje = new Date()) {
  const ano = hoje.getUTCFullYear(), docs = []; let n = 0;
  for (const a of [ano, ano - 1]) for (const t of ['LEI', 'LCP', 'DEC', 'MPV']) { const x = await ler(t, a); n += x.length; docs.push(...x); }
  if (n < 50) throw new Error('a API devolveu só ' + n + ' normas: algo mudou, nada foi gravado');
  const corte = new Date(hoje); corte.setUTCMonth(corte.getUTCMonth() - 12);
  const leis = filtrar(docs);
  if (!leis.some(x => x.data >= corte.toISOString().slice(0, 10))) throw new Error('nenhuma norma passou no filtro: algo mudou, nada foi gravado');
  let antes = {}; try { antes = JSON.parse(fs.readFileSync(ARQ, 'utf8')); } catch (e) {}
  const mgi = await doMGI(ano, (antes.normas || []).filter(x => /^mgi-/.test(x.id)));
  const normas = [...leis, ...mgi].filter(x => x.data >= corte.toISOString().slice(0, 10)).sort((a, b) => b.data.localeCompare(a.data) || b.id.localeCompare(a.id)).slice(0, 60);
  const velhos = new Set((antes.normas || []).map(x => x.id)), novas = normas.filter(x => !velhos.has(x.id));
  const dia = hoje.toISOString().slice(0, 10);
  const passou = antes.conferidoEm ? (Date.parse(dia) - Date.parse(antes.conferidoEm)) / 864e5 : 99;
  console.log(n + ' normas lidas; ' + normas.length + ' do nosso assunto em 12 meses; ' + novas.length + ' nova(s).');
  novas.slice(0, 30).forEach(x => console.log('  NOVA ' + x.data + ' [' + x.tema + '] ' + x.nome + ' — ' + x.ementa.slice(0, 160)));
  if (JSON.stringify(antes.normas) === JSON.stringify(normas) && passou < 7) { console.log('Sem mudança: nada a gravar.'); return false; }
  fs.writeFileSync(ARQ, JSON.stringify({ sobre: 'Normas federais novas, lidas sem IA dos Dados Abertos do Senado e da página de portarias do Ministério da Gestão. Ementa oficial; leia o texto antes de aplicar.', fonte: 'https://legis.senado.leg.br/dadosabertos/', conferidoEm: dia, normas }, null, 1) + '\n');
  return true;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) executar().catch(e => { console.error('ERRO ' + e.message); process.exit(1); });
