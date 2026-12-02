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

  // Grupos: o que o órgão contratou. Explicados para quem não acompanhou a pesquisa.
  const GRUPOS = {
    A: { nome: 'Licenciamento de produto',
         oque: 'O órgão comprou, assinou ou alugou um software ou plataforma. O que está sendo contratado é o produto.',
         inclui: 'Licenças e subscrições (Microsoft, Google, Adobe, Power BI, ChatGPT e similares), sistemas de gestão alugados ou em nuvem (SaaS), prontuário eletrônico, plataformas digitais e serviços de IA generativa.',
         exemplo: 'Locação de sistema integrado de gestão pública para a prefeitura.' },
    B: { nome: 'Consultoria com sistema',
         oque: 'O órgão contratou um serviço do perfil 3Neuron (consultoria, assessoria, mapeamento, planejamento) e o mesmo contrato também entrega um sistema ou plataforma.',
         inclui: 'Gestão estratégica, processos, projetos, dados e BI, IA, governança, riscos, controle interno e LGPD, com sistema no contrato.',
         exemplo: 'Assessoria em controle interno com disponibilização de sistema.' },
    C: { nome: 'Somente serviços',
         oque: 'O órgão contratou um serviço do perfil 3Neuron sem fornecimento de sistema: só consultoria, assessoria ou capacitação.',
         inclui: 'As mesmas áreas do grupo B, sem software no contrato.',
         exemplo: 'Elaboração do Plano Estratégico Institucional do município.' },
    D: { nome: 'Demais TI',
         oque: 'Compras de tecnologia que não são licença de software nem serviço do perfil 3Neuron.',
         inclui: 'Computadores e equipamentos (mesmo quando vêm com software, como relógio de ponto), rede, nuvem e data center, internet e telefonia, impressão, câmeras, suporte técnico e desenvolvimento de software sob demanda.',
         exemplo: 'Link dedicado de internet para as secretarias municipais.' },
  };
  const LETRAS = ['A', 'B', 'C', 'D'];
  const nomeGrupo = (g) => 'Grupo ' + g + ' · ' + GRUPOS[g].nome;

  // ---------- definição da pesquisa ----------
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
            { id: 'grupo', rotulo: 'Grupo (o que foi contratado)', ui: 'chips', opts: LETRAS.map((g) => ({ id: g, rot: g + ' · ' + GRUPOS[g].nome })),
              get: (r) => r.g.split(''), graf: { titulo: 'Contratações por grupo', dica: 'O que o órgão contratou. Clique numa barra para filtrar.', cor: (id) => 'gb ' + id } },
            { id: 'vert', rotulo: 'Vertical', ui: 'lista', opts: meta.verticais.map((n, i) => ({ id: String(i), rot: n })),
              get: (r) => [String(r.v)], graf: { titulo: 'Contratações por vertical', dica: 'Clique numa barra para filtrar.' } },
            { id: 'tema', rotulo: 'Tema', ui: 'lista',
              opts: meta.perfil.map((n, i) => ({ id: 'p' + i, rot: n, grupo: 'Perfil 3Neuron' }))
                .concat(meta.tic.map((n, i) => ({ id: 't' + i, rot: n, grupo: 'Tecnologia da informação' }))),
              get: (r) => r.p.map((x) => 'p' + x).concat(r.t.map((x) => 't' + x)),
              graf: { titulo: 'Contratações por tema', dica: 'Azul-escuro: perfil 3Neuron. Azul-claro: TIC. O tema diz o que aparece no edital, e um edital pode ter vários; o grupo diz qual é o objeto principal. Por isso um relógio de ponto com software é grupo D e também tem o tema Software.', cor: (id) => (id[0] === 't' ? 'tic' : '') } },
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
              { k: 'Contratações', n: nf.format(sel.length), s: 'editais distintos das 12 verticais' },
              { k: 'Valor estimado somado', n: brl(soma), s: 'teto informado nos editais' },
              { k: 'Com tema do perfil 3Neuron', n: nf.format(perfil), s: sel.length ? Math.round((100 * perfil) / sel.length) + '% do total' : '' },
              { k: 'Órgãos compradores', n: nf.format(orgaos), s: muni ? nf.format(muni) + ' municípios' : '' },
            ];
          },
          nota: 'O valor somado exclui editais de R$ 500 milhões ou mais (prováveis erros de cadastro ou contratos fora de escala) e consultas públicas.',
          intro(contagens) {
            const c = contagens.grupo, s = st.sel.grupo;
            const base = T.rows.filter((r) => !r.it);
            const lidos = base.filter((r) => r.gl).length, ab = base.filter((r) => r.g.length > 1).length;
            const cards = LETRAS.map((g) => {
              const n = (c.get(g) || { n: 0 }).n, on = s.has(g), G = GRUPOS[g];
              return h('article', { class: 'gcard', 'data-on': String(on) },
                h('div', { class: 'gtopo' }, h('span', { class: 'gletra ' + g, 'aria-hidden': 'true', text: g }),
                  h('h3', null, h('span', { class: 'gsub', text: 'Grupo ' + g }), G.nome)),
                h('p', null, h('span', { class: 'rot', text: 'O que é' }), G.oque),
                h('p', null, h('span', { class: 'rot', text: 'Entram aqui' }), G.inclui),
                h('p', { class: 'ex' }, h('span', { class: 'rot', text: 'Exemplo típico' }), G.exemplo),
                h('div', { class: 'grod' },
                  h('span', null, h('b', { class: 'gn', text: nf.format(n) }), ' contratações'),
                  h('button', { type: 'button', class: 'btn', 'aria-pressed': String(on), onclick: () => alternar('grupo', g),
                    text: on ? 'Tirar filtro' : 'Ver só o grupo ' + g })));
            });
            return [
              h('div', { class: 'escopo' }, h('strong', { text: 'O que esta página mostra: ' }),
                'editais de 2026 (01/01 a ' + dataBR(meta.periodo[1]) + ') de 12 verticais (polícias, bombeiros, secretarias de segurança pública, Detran, tribunais, Ministério Público, saneamento, energia, regulação, prefeituras e cooperativas) que envolvem temas do perfil 3Neuron ou tecnologia da informação.'),
              h('h2', { text: 'Como ler os grupos A, B, C e D' }),
              h('p', { text: 'Cada edital está em um grupo conforme o que o órgão contratou: a licença de um software (A), um serviço do perfil 3Neuron que vem com sistema (B), só o serviço (C) ou outras compras de tecnologia (D). Use os cartões ou o filtro "Grupo" para combinar com vertical, tema, UF e os demais filtros.' }),
              h('div', { class: 'gcards' }, cards),
              h('p', { class: 'gab', text: 'Como os grupos foram definidos: ' + nf.format(lidos) + ' editais foram lidos caso a caso numa pesquisa anterior; os demais receberam o grupo por regras de texto sobre o objeto, e a tabela indica a origem de cada um. Um edital é A e B ao mesmo tempo quando compra a licença e a consultoria de implantação (' + nf.format(ab) + ' casos); nesse caso conta uma vez nos totais.' }),
            ];
          },
          colunas: ['Grupo', 'Entrada', 'Vertical', 'Órgão', 'Temas', 'Valor estimado', 'Objeto', 'Edital'],
          linha(r, meta) {
            const temas = r.p.map((x) => h('span', { class: 'tag', text: meta.perfil[x] }))
              .concat(r.t.map((x) => h('span', { class: 'tag tic', text: meta.tic[x] })));
            if (r.it) temas.push(h('span', { class: 'tag aviso', text: 'tema só nos itens' }));
            if (r.cp) temas.push(h('span', { class: 'tag aviso', text: 'consulta pública' }));
            const det = [
              ['Modalidade', r.m], ['Edital', r.ed], ['Abertura/prazo', dataBR(r.ab)], ['Nº ConLic', String(r.i)],
              ['Esfera', meta.esferas[r.e]], ['Republicações removidas', r.rp ? String(r.rp) : ''],
              ['Grupo definido por', r.gl ? 'leitura caso a caso' : 'regra de texto sobre o objeto'],
            ];
            return [
              h('td', { class: 'gcel' }, r.g.split('').map((g) => h('span', { class: 'tag g ' + g, text: g, title: nomeGrupo(g) })),
                h('span', { class: 'gnome', text: r.g.split('').map((g) => GRUPOS[g].nome).join(' e ') }),
                h('span', { class: 'gorig', text: r.gl ? 'por leitura' : 'por regra' })),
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
            ['Grupo', (r) => r.g.split('').map(nomeGrupo).join('; ')], ['Grupo definido por', (r) => (r.gl ? 'leitura caso a caso' : 'regra de texto')],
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
            'Grupos: A, Licenciamento de produto (licença, subscrição, locação de software ou SaaS); B, Consultoria com sistema (serviço do perfil 3Neuron com sistema no contrato); C, Somente serviços (serviço do perfil sem sistema); D, Demais TI (equipamentos, rede, nuvem, telecom, impressão, suporte, fábrica de software). Editais lidos caso a caso na pesquisa de licenciamento usam essa leitura; os demais recebem o grupo por regras de texto sobre o objeto: serviço do perfil como objeto principal vai para B ou C, conforme haja sistema; fornecimento de software ou plataforma (licença, locação, SaaS, sistema, IA como serviço) vai para A, salvo quando equipamento, telecom, câmeras ou desenvolvimento sob demanda vêm antes no texto; o restante, para D.',
            'Os temas vêm de regras de texto sobre o objeto, sem leitura caso a caso. Um edital pode ter mais de um tema. Por padrão, só contam os editais com o tema no próprio objeto. Os que têm tema apenas nos itens podem ser incluídos pela opção nos filtros.',
            'A mesma contratação publicada mais de uma vez conta uma vez: mesmo órgão e mesmo edital ou processo, ou mesmo órgão com valor idêntico acima de R$ 1 milhão ou com centavos.',
            'Os valores são os estimados informados nos editais. Muitos editais não informam valor, e atas de registro de preços indicam um teto, não a compra efetiva.',
            'A busca é exata: um edital que cite o tema só em anexo pode não aparecer.',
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
            h('span', { class: 'trilha' }, h('span', { class: 'area' }, h('span', { class: 'b ' + cor, style: 'width:' + Math.max(0.8, (x.n / max) * 100) + '%' })),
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
    const a = h('a', { href: URL.createObjectURL(blob), download: 'licitacoes-2026-verticais.csv' });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
  window.addEventListener('hashchange', () => { if (T) { aplicarHash(lerHash()); atualizar(); } });
  if (window.matchMedia('(max-width: 900px)').matches) $('#painel-filtros').open = false;

  const p0 = lerHash();
  abrirAba('v', p0);
})();
