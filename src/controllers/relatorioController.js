import relatorioService from "../service/relatorioService.js";

// GET /empresa/relatorio?inicio=&fim=&status=&prestadorId=
export async function gerarRelatorio(req, res) {
  try {
    const resultado = await relatorioService.gerar(req.user.userId, req.query);
    res.json(resultado);
  } catch (error) {
    console.error("Erro ao gerar relatório:", error);
    res.status(400).json({ erro: error.message });
  }
}

// GET /empresa/relatorio/csv  (mesmos filtros)
export async function exportarCsv(req, res) {
  try {
    const { agendamentos } = await relatorioService.gerar(req.user.userId, req.query);
    const csv = relatorioService.gerarCsv(agendamentos);

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="relatorio-nexo.csv"');
    res.send(csv);
  } catch (error) {
    console.error("Erro ao exportar CSV:", error);
    res.status(400).json({ erro: error.message });
  }
}