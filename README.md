# Licitações 2026

Página para navegar e filtrar licitações publicadas em 2026, com curadoria da 3Neuron Consultech.

Editais de 2026 (01/01 a 02/12/2026) de Polícia Militar, Polícia Civil, Bombeiros, secretarias de Segurança Pública, Detran, Tribunais (Judiciário e Contas), Ministério Público, Saneamento, Energia, Regulação, Prefeituras e Cooperativas, classificados por temas do perfil 3Neuron e de tecnologia da informação e por grupo de contratação:

- **A · Licenciamento de produto:** licença, subscrição, locação de software ou SaaS.
- **B · Consultoria com sistema:** serviço do perfil 3Neuron com sistema no contrato.
- **C · Somente serviços:** serviço do perfil 3Neuron sem sistema.
- **D · Demais TI:** equipamentos, rede, nuvem, telecom, impressão, suporte e fábrica de software.

Filtros combináveis, gráficos clicáveis, tabela com o objeto completo e link do edital, exportação em CSV e link compartilhável (os filtros ficam no endereço da página).

## Fonte e limites

Dados do ConLicitação, consultados pelo motor Licita3Neuron em busca exata no objeto e nos itens dos editais. O período considera a data de entrada do edital no portal. Temas e grupos são atribuídos por regras de texto, exceto os editais lidos caso a caso numa pesquisa anterior (a tabela indica a origem do grupo). Valores são os estimados informados nos editais (tetos de registro de preços inclusive). O detalhamento está em "Método e limites", no fim da página.

## Estrutura

- `index.html`, `assets/app.css`, `assets/app.js`: página estática, sem dependências.
- `data/verticais.json`: dados exportados da pesquisa.

Os dados são gerados fora deste repositório, pelo script `pesquisas/verticais_2026/exportar_site.py` do projeto Licita3Neuron.
