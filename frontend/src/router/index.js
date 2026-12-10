import { createRouter, createWebHistory } from 'vue-router';
import DashboardView from '../views/DashboardView.vue';
import ModuleView from '../views/ModuleView.vue';
import AlunosView from '../views/alunos/AlunosView.vue';
import AlunoFormView from '../views/alunos/AlunoFormView.vue';
import ContratoAlunoView from '../views/alunos/ContratoAlunoView.vue';
import ClientesView from '../views/clientes/ClientesView.vue';
import ClienteFormView from '../views/clientes/ClienteFormView.vue';
import ClienteViagensView from '../views/clientes/ClienteViagensView.vue';
import EscolasView from '../views/escolas/EscolasView.vue';
import EscolaFormView from '../views/escolas/EscolaFormView.vue';
import MotoristasView from '../views/motoristas/MotoristasView.vue';
import MotoristaFormView from '../views/motoristas/MotoristaFormView.vue';
import UsuariosView from '../views/usuarios/UsuariosView.vue';
import VeiculosView from '../views/veiculos/VeiculosView.vue';
import VeiculoFormView from '../views/veiculos/VeiculoFormView.vue';
import ProdutosView from '../views/produtos/ProdutosView.vue';
import ProdutoFormView from '../views/produtos/ProdutoFormView.vue';
import ViagensView from '../views/viagens/ViagensView.vue';
import ViagemFormView from '../views/viagens/ViagemFormView.vue';
import AbastecimentosView from '../views/abastecimentos/AbastecimentosView.vue';
import AbastecimentoFormView from '../views/abastecimentos/AbastecimentoFormView.vue';
import ServicosView from '../views/servicos/ServicosView.vue';
import ServicoFormView from '../views/servicos/ServicoFormView.vue';
import EstoqueView from '../views/estoque/EstoqueView.vue';
import EstoqueMovimentosView from '../views/estoque/EstoqueMovimentosView.vue';
import EstoqueMovimentoFormView from '../views/estoque/EstoqueMovimentoFormView.vue';
import EstoqueConfigView from '../views/estoque/EstoqueConfigView.vue';
import CredoresView from '../views/financeiro/CredoresView.vue';
import CredorFormView from '../views/financeiro/CredorFormView.vue';
import TitulosPagarCredorView from '../views/financeiro/TitulosPagarCredorView.vue';
import TituloPagarCredorFormView from '../views/financeiro/TituloPagarCredorFormView.vue';
import ContasPagarView from '../views/financeiro/ContasPagarView.vue';
import ContaPagarFormView from '../views/financeiro/ContaPagarFormView.vue';
import ContasReceberView from '../views/financeiro/ContasReceberView.vue';
import ContaReceberFormView from '../views/financeiro/ContaReceberFormView.vue';
import BoletosView from '../views/financeiro/boletos/BoletosView.vue';
import BoletoBaixaView from '../views/financeiro/boletos/BoletoBaixaView.vue';
import BoletosImprimirView from '../views/financeiro/boletos/BoletosImprimirView.vue';
import BoletosAlunosView from '../views/financeiro/BoletosAlunosView.vue';
import ReciboView from '../views/financeiro/ReciboView.vue';
import EmpresaView from '../views/sistema/EmpresaView.vue';
import PersonalizacaoView from '../views/sistema/PersonalizacaoView.vue';
import RelatoriosView from '../views/relatorios/RelatoriosView.vue';
import RelatorioSnTransEscolarView from '../views/relatorios/RelatorioSnTransEscolarView.vue';
import TitulosReceberReportView from '../views/relatorios/TitulosReceberReportView.vue';
import TitulosPagarReportView from '../views/relatorios/TitulosPagarReportView.vue';
import AlunosReportView from '../views/relatorios/AlunosReportView.vue';
import AlunosAniversariantesReportView from '../views/relatorios/AlunosAniversariantesReportView.vue';
import ViagensReportView from '../views/relatorios/ViagensReportView.vue';
import LoginView from '../views/auth/LoginView.vue';
import { useAuthStore } from '../stores/auth.js';
import { pinia } from '../stores/pinia.js';

const routes = [
  { path: '/login', name: 'login', component: LoginView, meta: { public: true } },
  { path: '/', name: 'dashboard', component: DashboardView },
  { path: '/cadastros/alunos', name: 'alunos', component: AlunosView },
  { path: '/cadastros/alunos/novo', name: 'aluno-novo', component: AlunoFormView },
  { path: '/cadastros/alunos/:codigo/contrato', name: 'aluno-contrato', component: ContratoAlunoView, props: true },
  { path: '/cadastros/alunos/:codigo/editar', name: 'aluno-editar', component: AlunoFormView, props: true },
  { path: '/cadastros/clientes', name: 'clientes', component: ClientesView },
  { path: '/cadastros/clientes/novo', name: 'cliente-novo', component: ClienteFormView },
  { path: '/cadastros/clientes/:codigo/viagens', name: 'cliente-viagens', component: ClienteViagensView, props: true },
  { path: '/cadastros/clientes/:codigo/editar', name: 'cliente-editar', component: ClienteFormView, props: true },
  { path: '/cadastros/escolas', name: 'escolas', component: EscolasView },
  { path: '/cadastros/escolas/nova', name: 'escola-nova', component: EscolaFormView },
  { path: '/cadastros/escolas/:codigo/editar', name: 'escola-editar', component: EscolaFormView, props: true },
  { path: '/cadastros/motoristas', name: 'motoristas', component: MotoristasView },
  { path: '/cadastros/motoristas/novo', name: 'motorista-novo', component: MotoristaFormView },
  { path: '/cadastros/motoristas/:id/editar', name: 'motorista-editar', component: MotoristaFormView, props: true },
  { path: '/cadastros/usuarios', name: 'usuarios', component: UsuariosView },
  { path: '/cadastros/veiculos', name: 'veiculos', component: VeiculosView },
  { path: '/cadastros/veiculos/novo', name: 'veiculo-novo', component: VeiculoFormView },
  { path: '/cadastros/veiculos/:codigo/editar', name: 'veiculo-editar', component: VeiculoFormView, props: true },
  { path: '/cadastros/produtos', name: 'produtos', component: ProdutosView },
  { path: '/cadastros/produtos/novo', name: 'produto-novo', component: ProdutoFormView },
  { path: '/cadastros/produtos/:codigo/editar', name: 'produto-editar', component: ProdutoFormView, props: true },
  { path: '/operacional/viagens', name: 'viagens', component: ViagensView },
  { path: '/operacional/viagens/nova', name: 'viagem-nova', component: ViagemFormView },
  { path: '/operacional/viagens/:codigo/editar', name: 'viagem-editar', component: ViagemFormView, props: true },
  { path: '/operacional/abastecimentos', name: 'abastecimentos', component: AbastecimentosView },
  { path: '/operacional/abastecimentos/novo', name: 'abastecimento-novo', component: AbastecimentoFormView },
  { path: '/operacional/abastecimentos/:id/editar', name: 'abastecimento-editar', component: AbastecimentoFormView, props: true },
  { path: '/operacional/servicos', name: 'servicos', component: ServicosView },
  { path: '/operacional/servicos/novo', name: 'servico-novo', component: ServicoFormView },
  { path: '/operacional/servicos/:id/editar', name: 'servico-editar', component: ServicoFormView, props: true },
  { path: '/operacional/estoque', name: 'estoque', component: EstoqueView },
  { path: '/operacional/estoque/movimentos', name: 'estoque-movimentos', component: EstoqueMovimentosView },
  { path: '/operacional/estoque/movimentos/nova', name: 'estoque-movimento-novo', component: EstoqueMovimentoFormView },
  { path: '/operacional/estoque/produto/:codigo/configurar', name: 'estoque-configurar', component: EstoqueConfigView, props: true },
  { path: '/cadastros/credores', name: 'credores', component: CredoresView },
  { path: '/cadastros/credores/novo', name: 'credor-novo', component: CredorFormView },
  { path: '/cadastros/credores/:conta/editar', name: 'credor-editar', component: CredorFormView, props: true },
  { path: '/financeiro/credores', redirect: { name: 'credores' } },
  { path: '/financeiro/credores/novo', redirect: { name: 'credor-novo' } },
  { path: '/financeiro/credores/:conta/editar', redirect: { name: 'credor-editar' } },
  { path: '/financeiro/credores/:conta/titulos', name: 'titulos-pagar-credor', component: TitulosPagarCredorView, props: true },
  { path: '/financeiro/credores/:conta/titulos/novo', name: 'titulo-pagar-credor-novo', component: TituloPagarCredorFormView, props: true },
  { path: '/financeiro/credores/:conta/titulos/:id/editar', name: 'titulo-pagar-credor-editar', component: TituloPagarCredorFormView, props: true },
  { path: '/financeiro/contas-a-pagar', name: 'contas-pagar', component: ContasPagarView },
  { path: '/financeiro/contas-a-pagar/credor/:conta/novo', name: 'conta-pagar-novo', component: ContaPagarFormView, props: true },
  { path: '/financeiro/contas-a-pagar/:id/editar', name: 'conta-pagar-editar', component: ContaPagarFormView, props: true },
  { path: '/financeiro/contas-a-receber', name: 'contas-receber', component: ContasReceberView },
  { path: '/financeiro/contas-a-receber/novo', name: 'conta-receber-novo', component: ContaReceberFormView },
  { path: '/financeiro/contas-a-receber/:id/editar', name: 'conta-receber-editar', component: ContaReceberFormView, props: true },
  { path: '/financeiro/boletos', name: 'boletos', component: BoletosView },
  { path: '/financeiro/boletos/baixa', name: 'boletos-baixa', component: BoletoBaixaView },
  { path: '/financeiro/boletos/imprimir', name: 'boletos-imprimir', component: BoletosImprimirView },
  { path: '/financeiro/boletos-alunos', name: 'boletos-alunos', component: BoletosAlunosView },
  { path: '/financeiro/recibo', name: 'recibo', component: ReciboView },
  { path: '/sistema/empresa', name: 'empresa', component: EmpresaView },
  { path: '/sistema/personalizacao', name: 'personalizacao', component: PersonalizacaoView, meta: { public: true } },
  { path: '/relatorios/gerenciais', name: 'relatorios', component: RelatoriosView, alias: '/sistema/relatorios' },
  { path: '/relatorios/titulos-a-receber', name: 'relatorio-titulos-a-receber', component: TitulosReceberReportView },
  { path: '/relatorios/titulos-a-pagar', name: 'relatorio-titulos-a-pagar', component: TitulosPagarReportView },
  { path: '/relatorios/alunos', name: 'relatorio-alunos', component: AlunosReportView },
  { path: '/relatorios/alunos-aniversariantes', name: 'relatorio-alunos-aniversariantes', component: AlunosAniversariantesReportView },
  { path: '/relatorios/viagens', name: 'relatorio-viagens', component: ViagensReportView },
  { path: '/relatorios/:tipo', name: 'relatorio-sntransescolar', component: RelatorioSnTransEscolarView },
  { path: '/:group/:module', name: 'module', component: ModuleView },
];
const router = createRouter({ history: createWebHistory(), routes });

router.beforeEach(async (to) => {
  const auth = useAuthStore(pinia);
  if (!auth.initialized) await auth.loadUser();
  if (to.meta.public) {
    if (to.name === 'login' && auth.isAuthenticated) return { name: 'dashboard' };
    return true;
  }
  if (!auth.isAuthenticated) return { name: 'login', query: { next: to.fullPath } };
  return true;
});

export default router;
