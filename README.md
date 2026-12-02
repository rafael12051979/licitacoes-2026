# Licitações 2026

Página para navegar e filtrar licitações publicadas em 2026, com curadoria da 3Neuron Consultech.

- **Por vertical:** editais de Polícia Militar, Polícia Civil, Bombeiros, secretarias de Segurança Pública, Detran, Tribunais (Judiciário e Contas), Ministério Público, Saneamento, Energia, Regulação, Prefeituras e Cooperativas, classificados por temas do perfil 3Neuron e de tecnologia da informação (01/01 a 02/12/2026).
- **Licenciamento e consultoria:** contratações de licenciamento de Monday, Qlik Sense, Power BI, LGPD, planejamento estratégico, BPMS, riscos, automação, RPA e IA, e consultorias do perfil 3Neuron com ou sem fornecimento de sistema (01/01 a 30/11/2026).

Filtros combináveis, gráficos clicáveis, tabela com o objeto completo e link do edital, exportação em CSV e link compartilhável (os filtros ficam no endereço da página).

## Fonte e limites

Dados do ConLicitação, consultados pelo motor Licita3Neuron em busca exata no objeto e nos itens dos editais. O período considera a data de entrada do edital no portal. Os temas por vertical são atribuídos por regras de texto; a pesquisa de licenciamento teve leitura caso a caso. Valores são os estimados informados nos editais (tetos de registro de preços inclusive). O detalhamento está em "Método e limites", no fim da página.

## Estrutura

- `index.html`, `assets/app.css`, `assets/app.js`: página estática, sem dependências.
- `data/verticais.json`, `data/licenciamento.json`: dados exportados das pesquisas.

Os dados são gerados fora deste repositório, pelo script `pesquisas/verticais_2026/exportar_site.py` do projeto Licita3Neuron.
