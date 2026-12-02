/* Licitações 2026 — navegação e filtros sobre os dados das pesquisas da 3Neuron (sem dependências). */
(function () {
  'use strict';

  // ---------- utilidades ----------
  const nf = new Intl.NumberFormat('pt-BR');
  const nf2 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const $ = (s) => document.querySelector(s);
  const norm = (s) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  function brl(v) {
    if (v == null) return '—';
    const a = Math.abs(v);
    if (a >= 1e9) return 'R$ ' + (v / 1e9).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' bi';
    if (a >= 1e6) { const d = a >= 1e8 ? 0 : 1; return 'R$ ' + (v / 1e6).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }) + ' mi'; }
    if (a >= 1e3) return 'R$ ' + nf.format(Math.round(v / 1e3)) + ' mil';
    return 'R$ ' + nf.format(Math.round(v));
  }
  const brlFull = (v) => (v == null ? 'não informado' : 'R$ ' + nf2.format(v));
  const dataBR = (d) => (d && d.length >= 10 ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : '');
  const mesRot = (m) => MESES[Number(m.slice(5, 7)) - 1] + '/' + m.slice(2, 4);
  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(String(k)));
    return e;
  }
  const linkSeguro = (u) => (/^https?:\/\//i.test(u || '') ? u : null);

  // Grupos da pesquisa de licenciamento, explicados para quem não acompanhou a pesquisa.
  const GRUPOS = {
    A: { nome: 'Licenciamento de produto',
         oque: 'O órgão comprou ou assinou a licença de um produto ou plataforma de uma das categorias pesquisadas. O que está sendo contratado é o software.',
         inclui: 'Power BI, Qlik Sense, Monday, BPMS, LGPD, gestão de riscos, software de planejamento estratégico, RPA, automação (low-code), orquestração de IA e créditos de IA generativa (ChatGPT, Copilot, Gemini e similares).',
         exemplo: 'Subscrição de licenças Power BI Pro para a área de controle.' },
    B: { nome: 'Consultoria com sistema',
         oque: 'O órgão contratou um serviço do perfil 3Neuron (consultoria, implantação, mapeamento, planejamento) e o mesmo contrato também entrega um sistema ou plataforma.',
         inclui: 'Serviços de gestão estratégica, processos, projetos, dados e BI, IA, governança, riscos e LGPD, desde que venham com sistema.',
         exemplo: 'Mapeamento de processos com implantação de uma plataforma BPMS.' },
    C: { nome: 'Somente serviços',
         oque: 'O órgão contratou um serviço do perfil 3Neuron sem fornecimento de sistema: o contrato é só consultoria, assessoria ou capacitação.',
         inclui: 'As mesmas áreas do grupo B, mas sem software no contrato.',
         exemplo: 'Consultoria para elaborar o planejamento estratégico do órgão.' },
  };
  const nomeGrupo = (g) => 'Grupo ' + g + ' · ' + GRUPOS[g].nome;

  // ---------- definição das duas pesquisas ----------
  const TABS = {
    v: {
      arquivo: 'data/verticais.json',
      montar(meta, rows) {
        const limite = meta.limite;
        const ufs = [...new Set(rows.map((r) => r.u).filter(Boolean))].sort();
        const meses = [...new Set(rows.map((r) => r.d.slice(0, 7)))].sort();
        for (const r of rows) r._q = norm([r.o, r.c, r.u, r.ob, r.ed, r.i, r.m].join(' '));
        return {
          rows, chave: (r) => r.i,
          valor: (r) => (r.val && r.val < limite && !r.cp ? r.val : 0),
          titulo: 'Contratações',
          dims: [
            { id: 'vert', rotulo: 'Vertical', ui: 'lista', opts: meta.verticais.map((n, i) => ({ id: String(i), rot: n })),
              get: (r) => [String(r.v)], graf: { titulo: 'Contratações por vertical', dica: 'Clique numa barra para filtrar.' } },
            { id: 'tema', rotulo: 'Tema', ui: 'lista',
              opts: meta.perfil.map((n, i) => ({ id: 'p' + i, rot: n, grupo: 'Perfil 3Neuron' }))
                .concat(meta.tic.map((n, i) => ({ id: 't' + i, rot: n, grupo: 'Tecnologia da informação' }))),
              get: (r) => r.p.map((x) => 'p' + x).concat(r.t.map((x) => 't' + x)),
              graf: { titulo: 'Contratações por tema', dica: 'Azul-escuro: perfil 3Neuron. Azul-claro: TIC. Um edital pode ter mais de um tema.', cor: (id) => (id[0] === 't' ? 'tic' : '') } },
            { id: 'mes', rotulo: 'Mês de entrada no ConLic', ui: 'chips', opts: meses.map((m) => ({ id: m, rot: mesRot(m) })),
              get: (r) => [r.d.slice(0, 7)], graf: { titulo: 'Contratações por mês de entrada', dica: 'Clique numa coluna para filtrar o mês.', tipo: 'colunas' } },
            { id: 'uf', rotulo: 'UF', ui: 'chips', opts: ufs.map((u) => ({ id: u, rot: u })),
              get: (r) => [r.u], graf: { titulo: 'Contratações por UF', dica: 'Todas as UFs, da maior para a menor.' } },
            { id: 'esf', rotulo: 'Esfera', ui: 'chips', opts: meta.esferas.map((n, i) => ({ id: String(i), rot: n })), get: (r) => [String(r.e)] },
          ],
          toggles: [
            { id: 'perfil', rot: 'Só editais com tema do perfil 3Neuron', def: false, pred: (r, on) => !on || r.p.length > 0 },
            { id: 'valor', rot: 'Só editais com valor informado', def: false, pred: (r, on) => !on || !!r.val },
            { id: 'itens', rot: 'Incluir editais com tema só nos itens (objeto genérico ou de outra área)', def: false, pred: (r, on) => on || !r.it },
          ],
          kpis(sel, soma) {
            const orgaos = new Set(sel.map((r) => r.o)).size;
            const perfil = sel.filter((r) => r.p.length).length;
            const muni = new Set(sel.filter((r) => r.v === 10).map((r) => r.c + '|' + r.u)).size;
            return [
              { k: 'Contratações', n: nf.format(sel.length), s: 'editais distintos' },
              { k: 'Valor estimado somado', n: brl(soma), s: 'teto informado nos editais' },
              { k: 'Com tema do perfil 3Neuron', n: nf.format(perfil), s: sel.length ? Math.round((100 * perfil) / sel.length) + '% do total' : '' },
              { k: 'Órgãos compradores', n: nf.format(orgaos), s: muni ? nf.format(muni) + ' municípios' : '' },
            ];
          },
          nota: 'O valor somado exclui editais de R$ 500 milhões ou mais (prováveis erros de cadastro ou contratos fora de escala) e consultas públicas.',
          colunas: ['Entrada', 'Vertical', 'Órgão', 'Temas', 'Valor estimado', 'Objeto', 'Edital'],
          linha(r, meta) {
            const temas = r.p.map((x) => h('span', { class: 'tag', text: meta.perfil[x] }))
              .concat(r.t.map((x) => h('span', { class: 'tag tic', text: meta.tic[x] })));
            if (r.it) temas.push(h('span', { class: 'tag aviso', text: 'tema só nos itens' }));
            if (r.cp) temas.push(h('span', { class: 'tag aviso', text: 'consulta pública' }));
            const det = [
              ['Modalidade', r.m], ['Edital', r.ed], ['Abertura/prazo', dataBR(r.ab)], ['Nº ConLic', String(r.i)],
              ['Esfera', meta.esferas[r.e]], ['Republicações removidas', r.rp ? String(r.rp) : ''],
              ['Também na pesquisa de licenciamento', r.pa ? r.pa.split('').map(nomeGrupo).join('; ') : ''],
            ];
            return [
              h('td', { class: 'nw', text: dataBR(r.d) }),
              h('td', { text: meta.verticais[r.v] }),
              h('td', { class: 'org' }, h('b', { text: r.o }), h('span', { text: [r.c, r.u].filter(Boolean).join(' / ') })),
              h('td', null, temas),
              h('td', { class: 'num', text: r.val ? brlFull(r.val) : '—' }),
              celulaObjeto(r.ob, det),
              celulaLink(r.l),
            ];
          },
          csv: [
            ['Nº ConLic', (r) => r.i], ['Entrada no ConLic', (r) => dataBR(r.d)], ['Vertical', (r, m) => m.verticais[r.v]],
            ['Órgão', (r) => r.o], ['Esfera', (r, m) => m.esferas[r.e]], ['Cidade', (r) => r.c], ['UF', (r) => r.u],
            ['Modalidade', (r) => r.m], ['Edital', (r) => r.ed], ['Valor estimado (R$)', (r) => (r.val ? nf2.format(r.val) : '')],
            ['Abertura/prazo', (r) => dataBR(r.ab)], ['Temas do perfil 3Neuron', (r, m) => r.p.map((x) => m.perfil[x]).join('; ')],
            ['Temas de TIC', (r, m) => r.t.map((x) => m.tic[x]).join('; ')], ['Tema só nos itens', (r) => (r.it ? 'Sim' : '')],
            ['Consulta pública', (r) => (r.cp ? 'Sim' : '')], ['Objeto', (r) => r.ob], ['Link do edital', (r) => r.l],
          ],
          metodo: [
            'Fonte: ConLicitação, pelo motor Licita3Neuron, em busca exata no objeto e nos itens dos editais. Foram usados 216 termos do perfil 3Neuron, de licenciamento e de automação/IA, e 79 termos de tecnologia da informação. A coleta cobre o histórico completo do portal, e o período é a data de entrada do edital no ConLic (01/01 a ' + dataBR(meta.periodo[1]) + ').',
            'A vertical vem do nome do órgão comprador e da esfera informada pelo ConLic. Prefeituras inclui prefeituras, secretarias e fundos municipais. Tribunais inclui Judiciário e Tribunais de Contas. Segurança Pública são as secretarias estaduais, distrital e a Secretaria Nacional. Detrans vinculados a secretarias de segurança estão em Detran. Agências reguladoras, inclusive de saneamento e a ANPD, estão em Regulação. Em Cooperativas aparecem só o SESCOOP e entidades cooperativistas.',
            'Os temas vêm de regras de texto sobre o objeto, sem leitura caso a caso. Um edital pode ter mais de um tema. Por padrão, só contam os editais com o tema no próprio objeto. Os que têm tema apenas nos itens podem ser incluídos pela opção nos filtros.',
            'A mesma contratação publicada mais de uma vez conta uma vez: mesmo órgão e mesmo edital ou processo, ou mesmo órgão com valor idêntico acima de R$ 1 milhão ou com centavos.',
            'Os valores são os estimados informados nos editais. Muitos editais não informam valor, e atas de registro de preços indicam um teto, não a compra efetiva.',
            'A busca é exata: um edital que cite o tema só em anexo pode não aparecer.',
          ],
        };
      },
    },
    l: {
      arquivo: 'data/licenciamento.json',
      montar(meta, rows) {
        const limite = meta.limite;
        const ufs = [...new Set(rows.map((r) => r.u).filter(Boolean))].sort();
        const meses = [...new Set(rows.map((r) => r.d.slice(0, 7)))].sort();
        const cIdx = new Map(meta.categorias.map((c, i) => [c, String(i)]));
        const aIdx = new Map(meta.areas.map((c, i) => [c, String(i)]));
        const emA = new Set(rows.filter((r) => r.g === 'A').map((r) => r.i));
        const ab = new Set(rows.filter((r) => r.g === 'B' && emA.has(r.i)).map((r) => r.i)).size;
        for (const r of rows) {
          r._k = r.k.map((c) => cIdx.get(c));
          r._a = r.a ? [aIdx.get(r.a)] : [];
          r._q = norm([r.o, r.c, r.u, r.ob, r.ed, r.i, r.s, r.k.join(' '), r.a].join(' '));
        }
        return {
          rows, ab, chave: (r) => r.i,
          valor: (r) => (r.val && r.val < limite ? r.val : 0),
          titulo: 'Contratações (uma linha por grupo)',
          dims: [
            { id: 'grupo', rotulo: 'Grupo (o que foi contratado)', ui: 'chips', opts: ['A', 'B', 'C'].map((g) => ({ id: g, rot: g + ' · ' + GRUPOS[g].nome })), get: (r) => [r.g] },
            { id: 'cat', rotulo: 'Produto ou categoria licenciada', ui: 'lista', opts: meta.categorias.map((c, i) => ({ id: String(i), rot: c })),
              get: (r) => (r.g === 'A' ? r._k : []), graf: { titulo: 'Licenciamento por produto ou categoria', dica: 'Contratações do grupo A com o produto ou categoria. Power BI, Qlik Sense e Monday incluem os casos sem a marca escrita no edital.' } },
            { id: 'area', rotulo: 'Área do perfil 3Neuron (grupos B e C)', ui: 'lista', opts: meta.areas.map((c, i) => ({ id: String(i), rot: c })),
              get: (r) => r._a, graf: { titulo: 'Consultoria e serviços por área do perfil', dica: 'Grupos B e C.', cor: () => 'c' } },
            { id: 'mes', rotulo: 'Mês de entrada no ConLic', ui: 'chips', opts: meses.map((m) => ({ id: m, rot: mesRot(m) })),
              get: (r) => [r.d.slice(0, 7)], graf: { titulo: 'Contratações por mês de entrada', dica: 'Clique numa coluna para filtrar o mês.', tipo: 'colunas' } },
            { id: 'uf', rotulo: 'UF', ui: 'chips', opts: ufs.map((u) => ({ id: u, rot: u })), get: (r) => [r.u],
              graf: { titulo: 'Contratações por UF', dica: 'Todas as UFs, da maior para a menor.' } },
          ],
          toggles: [
            { id: 'semduvida', rot: 'Só contratações sem dúvida de leitura', def: false, pred: (r, on) => !on || !r.du },
            { id: 'alerta', rot: 'Só contratações com alerta (valor atípico ou possível fábrica/terceirização)', def: false, pred: (r, on) => !on || !!r.al },
          ],
          kpis(sel, soma) {
            const ids = (g) => new Set(sel.filter((r) => !g || r.g === g).map((r) => r.i)).size;
            const duv = new Set(sel.filter((r) => r.du).map((r) => r.i)).size;
            return [
              { k: 'Contratações distintas', n: nf.format(ids()), s: 'somando os grupos A, B e C, sem repetir' },
              { k: 'Valor estimado somado', n: brl(soma), s: 'cada contratação uma vez' },
              { k: 'Com dúvida de leitura', n: nf.format(duv), s: 'conferir no edital' },
              { k: 'Órgãos compradores', n: nf.format(new Set(sel.map((r) => r.o)).size), s: '' },
            ];
          },
          nota: 'O valor somado conta cada contratação uma vez (as que estão em A e B ao mesmo tempo não se repetem) e exclui editais de R$ 500 milhões ou mais.',
          intro(contagens) {
            const c = contagens.grupo, s = st.sel.grupo;
            const cards = ['A', 'B', 'C'].map((g) => {
              const n = (c.get(g) || { n: 0 }).n, on = s.has(g);
              const G = GRUPOS[g];
              return h('article', { class: 'gcard', 'data-on': String(on) },
                h('div', { class: 'gtopo' }, h('span', { class: 'gletra ' + g, 'aria-hidden': 'true', text: g }),
                  h('h3', null, h('span', { class: 'gsub', text: 'Grupo ' + g }), G.nome)),
                h('p', null, h('span', { class: 'rot', text: 'O que é' }), G.oque),
                h('p', null, h('span', { class: 'rot', text: g === 'A' ? 'Entram aqui' : 'Áreas' }), G.inclui),
                h('p', { class: 'ex' }, h('span', { class: 'rot', text: 'Exemplo típico' }), G.exemplo),
                h('div', { class: 'grod' },
                  h('span', null, h('b', { class: 'gn', text: nf.format(n) }), ' contratações'),
                  h('button', { type: 'button', class: 'btn', 'aria-pressed': String(on), onclick: () => alternar('grupo', g),
                    text: on ? 'Mostrar todos os grupos' : 'Ver só o grupo ' + g })));
            });
            return [
              h('h2', { text: 'Como ler os grupos A, B e C' }),
              h('p', { text: 'Cada contratação foi lida e colocada em um grupo conforme o que o órgão contratou: a licença de um produto (A), um serviço que vem com sistema (B) ou só o serviço (C).' }),
              h('div', { class: 'gcards' }, cards),
              h('p', { class: 'gab', text: 'A e B ao mesmo tempo: quando o mesmo contrato compra a licença do produto e a consultoria de implantação (por exemplo, licenças Qlik Sense com implantação de BI), ele aparece nos dois grupos. São ' + nf.format(T.ab) + ' casos, contados uma vez nos totais.' }),
            ];
          },
          colunas: ['Grupo', 'Entrada', 'Órgão', 'Produto ou área', 'Valor estimado', 'Resumo', 'Edital'],
          linha(r) {
            const marcas = r.k.map((c) => h('span', { class: 'tag tic', text: c + (r.mnc.includes(c) ? ' (marca não citada)' : '') }));
            if (r.a) marcas.push(h('span', { class: 'tag', text: r.a }));
            if (r.du) marcas.push(h('span', { class: 'tag aviso', text: 'dúvida' }));
            const det = [
              ['Sistema fornecido', r.s], ['Triagem do Classificador', r.tr], ['Alerta', r.al], ['Modalidade', r.m],
              ['Edital', r.ed], ['Abertura/prazo', dataBR(r.ab)], ['Nº ConLic', String(r.i)],
            ];
            return [
              h('td', { class: 'gcel' }, h('span', { class: 'tag g ' + r.g, text: r.g }), h('span', { class: 'gnome', text: GRUPOS[r.g].nome })),
              h('td', { class: 'nw', text: dataBR(r.d) }),
              h('td', { class: 'org' }, h('b', { text: r.o }), h('span', { text: [r.c, r.u].filter(Boolean).join(' / ') })),
              h('td', null, marcas),
              h('td', { class: 'num', text: r.val ? brlFull(r.val) : '—' }),
              celulaObjeto(r.ob, det),
              celulaLink(r.l),
            ];
          },
          csv: [
            ['Grupo', (r) => nomeGrupo(r.g)], ['Nº ConLic', (r) => r.i], ['Entrada no ConLic', (r) => dataBR(r.d)], ['Órgão', (r) => r.o],
            ['Cidade', (r) => r.c], ['UF', (r) => r.u], ['Modalidade', (r) => r.m], ['Edital', (r) => r.ed],
            ['Valor estimado (R$)', (r) => (r.val ? nf2.format(r.val) : '')], ['Abertura/prazo', (r) => dataBR(r.ab)],
            ['Produtos/categorias', (r) => r.k.map((c) => c + (r.mnc.includes(c) ? ' (marca não citada)' : '')).join('; ')],
            ['Área do perfil', (r) => r.a], ['Sistema fornecido', (r) => r.s], ['Resumo', (r) => r.ob],
            ['Dúvida', (r) => (r.du ? 'Sim' : '')], ['Alerta', (r) => r.al], ['Link do edital', (r) => r.l],
          ],
          metodo: [
            'Editais com entrada no ConLicitação de 01/01 a 30/11/2026, coletados no histórico completo do portal com os 175 termos do perfil 3Neuron, 15 de produtos-alvo e 26 de automação e IA. Os candidatos foram lidos caso a caso em duas passadas.',
            'Grupo A, Licenciamento de produto: licença ou fornecimento dos produtos e categorias pesquisados (Monday, Qlik Sense, Power BI, LGPD, software de planejamento estratégico, BPMS, gestão de riscos corporativos, RPA, automação, orquestração e créditos de IA). Grupo B, Consultoria com sistema: serviço do perfil 3Neuron em que o contrato também entrega um sistema. Grupo C, Somente serviços: serviço do perfil sem sistema.',
            'Uma contratação pode estar em A e B; a tabela mostra uma linha por grupo, mas as contagens e somas a consideram uma vez. Republicações também contam uma vez.',
            'Power BI, Qlik Sense e Monday incluem os casos em que a leitura atribuiu a marca sem que ela estivesse escrita no edital. Esses casos aparecem com a anotação "marca não citada" e ficam com dúvida.',
            'Riscos: só gestão de riscos corporativa. Automação: só de processos de negócio. Valores de R$ 500 milhões ou mais ficam fora das somas.',
          ],
        };
      },
    },
  };

  function celulaObjeto(texto, det) {
    const td = h('td', { class: 'obj' });
    const txt = h('div', { class: 'txt', text: texto || '' });
    const grade = h('div', { class: 'det-grade', hidden: true },
      det.filter(([, v]) => v).map(([k, v]) => h('div', null, h('span', { text: k }), v)));
    const btn = h('button', { type: 'button', class: 'mais', 'aria-expanded': 'false', text: 'Ver detalhes' });
    btn.addEventListener('click', () => {
      const aberto = td.classList.toggle('aberto');
      grade.hidden = !aberto;
      btn.setAttribute('aria-expanded', String(aberto));
      btn.textContent = aberto ? 'Fechar detalhes' : 'Ver detalhes';
    });
    td.append(txt, btn, grade);
    return td;
  }
  function celulaLink(u) {
    const l = linkSeguro(u);
    return h('td', { class: 'nw' }, l ? h('a', { href: l, target: '_blank', rel: 'noopener noreferrer', text: 'Abrir edital' }) : '—');
  }

  // ---------- estado ----------
  const cache = {};
  let aba = 'v', T = null, meta = null;
  const st = { sel: {}, q: '', vmin: null, vmax: null, tog: {}, ordem: 'd-desc', pag: 1, abertos: {} };
  const POR_PAG = 50;

  function lerHash() {
    const p = new URLSearchParams(location.hash.slice(1));
    return p;
  }
  function escreverHash() {
    const p = new URLSearchParams();
    p.set('aba', aba);
    for (const d of T.dims) if (st.sel[d.id] && st.sel[d.id].size) p.set(d.id, [...st.sel[d.id]].join('|'));
    if (st.q) p.set('q', st.q);
    if (st.vmin != null) p.set('vmin', st.vmin);
    if (st.vmax != null) p.set('vmax', st.vmax);
    for (const t of T.toggles) if (!!st.tog[t.id] !== t.def) p.set(t.id, st.tog[t.id] ? '1' : '0');
    if (st.ordem !== 'd-desc') p.set('ordem', st.ordem);
    if (st.pag > 1) p.set('pag', st.pag);
    history.replaceState(null, '', '#' + p.toString());
  }
  function aplicarHash(p) {
    st.sel = {};
    for (const d of T.dims) {
      const v = p.get(d.id);
      const validos = new Set(d.opts.map((o) => o.id));
      st.sel[d.id] = new Set(v ? v.split('|').filter((x) => validos.has(x)) : []);
    }
    st.q = p.get('q') || '';
    const num = (x) => (x != null && x !== '' && !isNaN(Number(x)) ? Number(x) : null);
    st.vmin = num(p.get('vmin')); st.vmax = num(p.get('vmax'));
    st.tog = {};
    for (const t of T.toggles) st.tog[t.id] = p.has(t.id) ? p.get(t.id) === '1' : t.def;
    st.ordem = ['d-desc', 'd-asc', 'val-desc', 'o-asc'].includes(p.get('ordem')) ? p.get('ordem') : 'd-desc';
    st.pag = Math.max(1, parseInt(p.get('pag') || '1', 10) || 1);
  }

  // ---------- filtro ----------
  function passaBase(r, palavras) {
    for (const t of T.toggles) if (!t.pred(r, st.tog[t.id])) return false;
    if (st.vmin != null && !(r.val && r.val >= st.vmin)) return false;
    if (st.vmax != null && !(r.val && r.val <= st.vmax)) return false;
    for (const w of palavras) if (!r._q.includes(w)) return false;
    return true;
  }
  function passaDims(r, exceto) {
    for (const d of T.dims) {
      if (d.id === exceto) continue;
      const s = st.sel[d.id];
      if (s && s.size && !d.get(r).some((x) => s.has(x))) return false;
    }
    return true;
  }
  function somaValor(rs) {
    const m = new Map();
    for (const r of rs) { const v = T.valor(r); if (v) m.set(T.chave(r), v); }
    let s = 0; for (const v of m.values()) s += v; return s;
  }
  function calcular() {
    const palavras = norm(st.q).split(/\s+/).filter(Boolean);
    const base = T.rows.filter((r) => passaBase(r, palavras));
    const contagens = {};
    for (const d of T.dims) {
      const sets = new Map(), vals = new Map();
      for (const r of base) {
        if (!passaDims(r, d.id)) continue;
        const k = T.chave(r), v = T.valor(r);
        for (const id of d.get(r)) {
          if (!sets.has(id)) { sets.set(id, new Set()); vals.set(id, new Map()); }
          sets.get(id).add(k); if (v) vals.get(id).set(k, v);
        }
      }
      contagens[d.id] = new Map([...sets].map(([id, s]) => {
        let tv = 0; for (const v of vals.get(id).values()) tv += v;
        return [id, { n: s.size, v: tv }];
      }));
    }
    const sel = base.filter((r) => passaDims(r, null));
    return { sel, contagens };
  }

  // ---------- interface dos filtros ----------
  function montarFiltros() {
    const box = $('#f-dims'); box.replaceChildren();
    for (const d of T.dims) {
      const fs = h('fieldset', { class: 'grupo', 'data-dim': d.id }, h('legend', { text: d.rotulo }));
      if (d.ui === 'chips') {
        const wrap = h('div', { class: 'chips' });
        for (const o of d.opts) {
          wrap.append(h('button', { type: 'button', class: 'chip', 'data-id': o.id, 'aria-pressed': 'false', title: o.rot,
            onclick: () => alternar(d.id, o.id) }, o.rot));
        }
        fs.append(wrap);
      } else {
        const wrap = h('div', { class: 'opcoes' + (d.opts.length > 9 ? ' mais-fechado' : '') });
        let grupoAtual = null;
        for (const o of d.opts) {
          if (o.grupo && o.grupo !== grupoAtual) { grupoAtual = o.grupo; wrap.append(h('div', { class: 'sub', text: o.grupo })); }
          const idc = 'c-' + d.id + '-' + o.id;
          const cb = h('input', { type: 'checkbox', id: idc, 'data-id': o.id });
          cb.addEventListener('change', () => alternar(d.id, o.id));
          wrap.append(h('label', { class: 'opc', for: idc }, cb, h('span', { class: 'rot', text: o.rot }), h('span', { class: 'cnt' })));
        }
        fs.append(wrap);
        if (d.opts.length > 9 && !d.opts.some((o) => o.grupo)) {
          const b = h('button', { type: 'button', class: 'ver-mais', text: 'Ver todas (' + d.opts.length + ')' });
          b.addEventListener('click', () => { const f = wrap.classList.toggle('mais-fechado'); b.textContent = f ? 'Ver todas (' + d.opts.length + ')' : 'Ver menos'; });
          fs.append(b);
        } else wrap.classList.remove('mais-fechado');
      }
      box.append(fs);
    }
    const tg = $('#f-toggles'); tg.replaceChildren(h('legend', { text: 'Opções' }));
    for (const t of T.toggles) {
      const cb = h('input', { type: 'checkbox', id: 't-' + t.id });
      cb.addEventListener('change', () => { st.tog[t.id] = cb.checked; st.pag = 1; atualizar(); });
      tg.append(h('label', { class: 'tog', for: 't-' + t.id }, cb, h('span', { text: t.rot })));
    }
    $('#t-titulo').textContent = T.titulo;
    const ul = h('ul', null, T.metodo.map((m) => h('li', { text: m })));
    $('#metodo-txt').replaceChildren(ul);
    $('#tabela thead').replaceChildren(h('tr', null, T.colunas.map((c) => h('th', { scope: 'col', class: c.startsWith('Valor') ? 'num' : null, text: c }))));
  }
  function sincronizarControles(contagens) {
    for (const d of T.dims) {
      const s = st.sel[d.id], c = contagens[d.id];
      document.querySelectorAll('[data-dim="' + d.id + '"] [data-id]').forEach((el) => {
        const id = el.getAttribute('data-id'), info = c.get(id), n = info ? info.n : 0;
        if (el.tagName === 'INPUT') {
          el.checked = s.has(id);
          const lab = el.closest('.opc'); lab.querySelector('.cnt').textContent = nf.format(n);
          lab.classList.toggle('zero', n === 0 && !s.has(id));
        } else {
          el.setAttribute('aria-pressed', String(s.has(id)));
          el.classList.toggle('zero', n === 0 && !s.has(id));
          el.title = (d.opts.find((o) => o.id === id) || {}).rot + ': ' + nf.format(n);
        }
      });
    }
    for (const t of T.toggles) $('#t-' + t.id).checked = !!st.tog[t.id];
    if (document.activeElement !== $('#f-busca')) $('#f-busca').value = st.q;
    if (document.activeElement !== $('#f-vmin')) $('#f-vmin').value = st.vmin ?? '';
    if (document.activeElement !== $('#f-vmax')) $('#f-vmax').value = st.vmax ?? '';
    $('#f-ordem').value = st.ordem;
    let ativos = Object.values(st.sel).reduce((a, s) => a + s.size, 0) + (st.q ? 1 : 0) + (st.vmin != null) + (st.vmax != null);
    for (const t of T.toggles) if (!!st.tog[t.id] !== t.def) ativos++;
    $('#n-ativos').textContent = ativos ? ativos + (ativos === 1 ? ' ativo' : ' ativos') : '';
  }
  function alternar(dim, id) {
    const s = st.sel[dim];
    s.has(id) ? s.delete(id) : s.add(id);
    st.pag = 1; atualizar();
  }

  // ---------- gráficos ----------
  function desenharGraficos(contagens) {
    const box = $('#graficos'); box.replaceChildren();
    for (const d of T.dims) {
      if (!d.graf) continue;
      const c = contagens[d.id], s = st.sel[d.id];
      const g = h('div', { class: 'graf', id: 'graf-' + d.id }, h('h3', { text: d.graf.titulo }), h('p', { class: 'dica', text: d.graf.dica }));
      if (d.graf.tipo === 'colunas') {
        const itens = d.opts.map((o) => ({ o, ...(c.get(o.id) || { n: 0, v: 0 }) }));
        const max = Math.max(1, ...itens.map((x) => x.n));
        const cols = h('div', { class: 'colunas', role: 'group', 'aria-label': d.graf.titulo });
        const rots = h('div', { class: 'col-rot', 'aria-hidden': 'true' });
        for (const x of itens) {
          cols.append(h('button', { type: 'button', class: 'col', 'aria-pressed': String(s.has(x.o.id)),
            'aria-label': x.o.rot + ': ' + nf.format(x.n) + ' contratações, ' + brl(x.v), title: x.o.rot + ': ' + nf.format(x.n) + ' · ' + brl(x.v),
            onclick: () => alternar(d.id, x.o.id) },
            h('span', { class: 'v', text: nf.format(x.n) }), h('span', { class: 'b', style: 'height:' + Math.round((x.n / max) * 170) + 'px' })));
          rots.append(h('span', { text: x.o.rot.slice(0, 3) }));
        }
        g.append(cols, rots);
      } else {
        const itens = d.opts.map((o) => ({ o, ...(c.get(o.id) || { n: 0, v: 0 }) })).filter((x) => x.n > 0 || s.has(x.o.id))
          .sort((a, b) => b.n - a.n || b.v - a.v);
        const max = Math.max(1, ...itens.map((x) => x.n));
        const lista = h('div', { class: 'barras', role: 'group', 'aria-label': d.graf.titulo });
        if (!itens.length) lista.append(h('p', { class: 'dica', text: 'Nenhuma contratação com os filtros atuais.' }));
        for (const x of itens) {
          const cor = d.graf.cor ? d.graf.cor(x.o.id) : '';
          lista.append(h('button', { type: 'button', class: 'barra', 'aria-pressed': String(s.has(x.o.id)),
            title: x.o.rot + ': ' + nf.format(x.n) + ' · ' + brl(x.v), onclick: () => alternar(d.id, x.o.id) },
            h('span', { class: 'rot', text: x.o.rot }),
            h('span', { class: 'trilha' }, h('span', { class: 'b ' + cor, style: 'width:' + Math.max(0.6, (x.n / max) * 62) + '%' }),
              h('span', { class: 'v', text: nf.format(x.n) + ' · ' + brl(x.v) }))));
        }
        g.append(lista);
      }
      box.append(g);
    }
  }

  // ---------- tabela ----------
  function ordenar(rs) {
    const o = st.ordem;
    const cmp = {
      'd-desc': (a, b) => (b.d > a.d ? 1 : b.d < a.d ? -1 : (b.val || 0) - (a.val || 0)),
      'd-asc': (a, b) => (a.d > b.d ? 1 : a.d < b.d ? -1 : 0),
      'val-desc': (a, b) => (b.val || 0) - (a.val || 0),
      'o-asc': (a, b) => a.o.localeCompare(b.o, 'pt-BR'),
    }[o];
    return rs.slice().sort(cmp);
  }
  function desenharTabela(sel) {
    const rs = ordenar(sel);
    const paginas = Math.max(1, Math.ceil(rs.length / POR_PAG));
    if (st.pag > paginas) st.pag = paginas;
    const ini = (st.pag - 1) * POR_PAG;
    const tb = $('#tabela tbody'); tb.replaceChildren();
    if (!rs.length) tb.append(h('tr', null, h('td', { colspan: T.colunas.length, text: 'Nenhuma contratação com esses filtros. Limpe algum filtro para ampliar.' })));
    for (const r of rs.slice(ini, ini + POR_PAG)) {
      const tds = T.linha(r, meta);
      tds.forEach((td, i) => td.setAttribute('data-rot', T.colunas[i]));   // rótulo usado no layout de cartões do celular
      tb.append(h('tr', null, tds));
    }
    $('#p-info').textContent = rs.length ? 'Linhas ' + nf.format(ini + 1) + '–' + nf.format(Math.min(ini + POR_PAG, rs.length)) + ' de ' + nf.format(rs.length) + ' · página ' + st.pag + ' de ' + paginas : '';
    $('#p-ant').disabled = st.pag <= 1; $('#p-prox').disabled = st.pag >= paginas;
    return rs;
  }

  // ---------- ciclo ----------
  let ultimoSel = [];
  function atualizar() {
    const { sel, contagens } = calcular();
    ultimoSel = sel;
    sincronizarControles(contagens);
    const kp = $('#kpis'); kp.replaceChildren();
    for (const k of T.kpis(sel, somaValor(sel))) kp.append(h('div', { class: 'kpi' }, h('div', { class: 'k', text: k.k }), h('div', { class: 'n', text: k.n }), h('div', { class: 's', text: k.s })));
    $('#nota-valor').textContent = T.nota;
    const intro = $('#intro');
    intro.hidden = !T.intro;
    intro.replaceChildren(...(T.intro ? T.intro(contagens) : []));
    desenharGraficos(contagens);
    desenharTabela(sel);
    escreverHash();
  }

  async function abrirAba(nova, hashParams) {
    aba = nova;
    document.querySelectorAll('.aba').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.aba === aba)));
    $('#estado').hidden = false; $('#estado').textContent = 'Carregando dados…';
    try {
      if (!cache[aba]) {
        const resp = await fetch(TABS[aba].arquivo);
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        const dados = await resp.json();
        cache[aba] = { meta: dados.meta, T: TABS[aba].montar(dados.meta, dados.rows) };
      }
    } catch (e) {
      $('#estado').textContent = 'Não foi possível carregar os dados (' + e.message + '). Recarregue a página.';
      return;
    }
    meta = cache[aba].meta; T = cache[aba].T;
    aplicarHash(hashParams || new URLSearchParams());
    montarFiltros();
    $('#estado').hidden = true;
    atualizar();
  }

  // ---------- eventos ----------
  document.querySelectorAll('.aba').forEach((b) => b.addEventListener('click', () => { if (b.dataset.aba !== aba) abrirAba(b.dataset.aba); }));
  let tBusca;
  $('#f-busca').addEventListener('input', (e) => { clearTimeout(tBusca); tBusca = setTimeout(() => { st.q = e.target.value.trim(); st.pag = 1; atualizar(); }, 250); });
  for (const id of ['vmin', 'vmax']) {
    let t;
    $('#f-' + id).addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => { const v = e.target.value; st[id] = v === '' || isNaN(Number(v)) ? null : Number(v); st.pag = 1; atualizar(); }, 400); });
  }
  $('#f-ordem').addEventListener('change', (e) => { st.ordem = e.target.value; st.pag = 1; atualizar(); });
  $('#f-limpar').addEventListener('click', () => { aplicarHash(new URLSearchParams()); atualizar(); });
  $('#p-ant').addEventListener('click', () => { st.pag--; atualizar(); $('#t-titulo').scrollIntoView({ block: 'start' }); });
  $('#p-prox').addEventListener('click', () => { st.pag++; atualizar(); $('#t-titulo').scrollIntoView({ block: 'start' }); });
  $('#b-csv').addEventListener('click', () => {
    const esc = (v) => { const s = String(v ?? ''); return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const linhas = [T.csv.map((c) => c[0]).join(';')].concat(ordenar(ultimoSel).map((r) => T.csv.map((c) => esc(c[1](r, meta))).join(';')));
    const blob = new Blob(['﻿' + linhas.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = h('a', { href: URL.createObjectURL(blob), download: (aba === 'v' ? 'licitacoes-2026-verticais' : 'licitacoes-2026-licenciamento') + '.csv' });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
  window.addEventListener('hashchange', () => {
    const p = lerHash(); const a = p.get('aba') === 'l' ? 'l' : 'v';
    if (a !== aba) abrirAba(a, p); else if (T) { aplicarHash(p); atualizar(); }
  });
  if (window.matchMedia('(max-width: 900px)').matches) $('#painel-filtros').open = false;

  const p0 = lerHash();
  abrirAba(p0.get('aba') === 'l' ? 'l' : 'v', p0);
})();
