# PED — SE Assis

Dashboard de monitoramento da Planilha de Engenharia de Documentos (PED) da subestação SE Assis — ENGIE / ENGETECNICA.

## Como rodar

```bash
cd ped-dashboard
npm install
npm run dev
```

Acesse: http://localhost:3000

## Como atualizar o export do GED

1. No sistema GED, exporte a **Planilha de Documentos** do projeto Asa Branca em formato `.xls` ou `.xlsx`
2. No dashboard, clique em **Atualizar Dados** no menu lateral
3. Arraste o arquivo exportado para a área de upload (ou clique para selecionar)
4. Os dados são processados no browser e salvos no `localStorage` — persistem entre sessões

## Estrutura do projeto

```
app/
  page.tsx          Dashboard principal com 4 gráficos e KPIs
  tabela/page.tsx   Tabela detalhada com filtros e exportação CSV
  upload/page.tsx   Upload do export do GED
components/
  dashboard/        KPICards, StatusDonut, AvancoDisciplina, BarrasEmpilhadas, CurvaS
  tabela/           TabelaPED com filtros multi-select
  Sidebar.tsx       Navegação lateral
  PEDProvider.tsx   Context global com persistência localStorage
lib/
  types.ts          Interfaces e constantes de cores
  parsers.ts        Leitura dos arquivos Excel (xlsx)
  calculations.ts   Join, cálculo de status, KPIs, gráficos
public/data/
  base_fixa.json    Base de 983 documentos (gerada a partir do xlsx original)
```

## Lógica de status

| Situação/Etapa | Status |
|---|---|
| Conforme | Aprovado |
| Liberado para execução | Liberado |
| Conforme com Comentários | Aprovado c/ Coment. |
| Não conforme / Devolvido | Reprovado |
| Em análise / Pela concessionária | Em Análise |
| Em revisão / Em rascunho / Aguardando nova versão | Em Revisão |
| Cancelado | Cancelado |
| Sem match no export | Não Emitido |

**% Avanço** = (Aprovado + Liberado + Aprovado c/ Coment.) / Total × 100
