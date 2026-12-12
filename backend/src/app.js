import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/auth.routes.js";
import { requireAuth, sameOriginForMutations } from "./middleware/auth.middleware.js";
import systemRoutes from "./routes/system.routes.js";
import alunoRoutes from "./routes/aluno.routes.js";
import clienteRoutes from "./routes/cliente.routes.js";
import escolaRoutes from "./routes/escola.routes.js";
import motoristaRoutes from "./routes/motorista.routes.js";
import veiculoRoutes from "./routes/veiculo.routes.js";
import produtoRoutes from "./routes/produto.routes.js";
import viagemRoutes from "./routes/viagem.routes.js";
import abastecimentoRoutes from "./routes/abastecimento.routes.js";
import servicoRoutes from "./routes/servico.routes.js";
import estoqueRoutes from "./routes/estoque.routes.js";
import credorRoutes from "./routes/credor.routes.js";
import contaPagarRoutes from "./routes/contaPagar.routes.js";
import contaReceberRoutes from "./routes/contaReceber.routes.js";
import boletoRoutes from "./routes/boleto.routes.js";
import boletosAlunoRoutes from "./routes/boletosAluno.routes.js";
import empresaRoutes from "./routes/empresa.routes.js";
import relatorioRoutes from "./routes/relatorio.routes.js";
import usuarioRoutes from "./routes/usuario.routes.js";

const app = express();
const allowedOrigins = (process.env.FRONTEND_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("Origem não autorizada"));
  },
  credentials: true,
}));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use(sameOriginForMutations);
app.use("/api/auth", authRoutes);
app.use("/api", systemRoutes);
// Todas as APIs funcionais exigem uma sessão válida. Apenas /health e /auth/login são públicas.
app.use("/api", requireAuth);
app.use("/api/alunos", alunoRoutes);
app.use("/api/clientes", clienteRoutes);
app.use("/api/escolas", escolaRoutes);
app.use("/api/motoristas", motoristaRoutes);
app.use("/api/veiculos", veiculoRoutes);
app.use("/api/produtos", produtoRoutes);
app.use("/api/viagens", viagemRoutes);
app.use("/api/abastecimentos", abastecimentoRoutes);
app.use("/api/servicos", servicoRoutes);
app.use("/api/estoque", estoqueRoutes);
app.use("/api/credores", credorRoutes);
app.use("/api/contas-pagar", contaPagarRoutes);
app.use("/api/contas-receber", contaReceberRoutes);
app.use("/api/boletos", boletoRoutes);
app.use("/api/boletos-alunos", boletosAlunoRoutes);
app.use("/api/empresa", empresaRoutes);
app.use("/api/relatorios", relatorioRoutes);
app.use("/api/usuarios", usuarioRoutes);
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status ?? 500).json({ error: err.status ? err.message : "Erro interno do servidor" });
});
export default app;
