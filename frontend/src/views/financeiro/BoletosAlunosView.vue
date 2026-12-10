<script setup>
import { computed, nextTick, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ArrowLeft, ChevronLeft, ChevronRight, CircleAlert, CheckCircle2, CreditCard, Printer, ReceiptText, Search, Trash2, X } from 'lucide-vue-next';
import { boletosAlunoApi } from '../../services/api.js';
import { useEmpresaReportAddress } from '../../services/empresa-report.js';
import EmpresaReportHeader from '../relatorios/EmpresaReportHeader.vue';

const route = useRoute();
const router = useRouter();
const { addressLines, loadAddress } = useEmpresaReportAddress();
const alunos = ref([]);
const totalAlunos = ref(0);
const page = ref(1);
const pageSize = 5;
const query = ref(String(route.query.aluno ?? ''));
const selectedAluno = ref(null);
const titulos = ref([]);
const loadingAlunos = ref(false);
const loadingTitulos = ref(false);
const titlePage = ref(1);
const titlePageSize = 12;
const saving = ref(false);
const error = ref('');
const notice = ref('');
const months = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
const [todayYear, todayMonth, todayDay] = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Recife', year: 'numeric', month: '2-digit', day: '2-digit',
}).format(new Date()).split('-').map(Number);
const todayISO = `${todayYear}-${String(todayMonth).padStart(2, '0')}-${String(todayDay).padStart(2, '0')}`;
const monthStart = `${todayYear}-${String(todayMonth).padStart(2, '0')}-01`;
const yearOptions = [todayYear, todayYear + 1];
const generation = reactive({ mesInicial: String(todayMonth), ano: String(todayYear), quantidade: '1' });
const reportFilters = reactive({ inicio: monthStart, fim: todayISO, tipo: 'aberto' });
const report = ref(null);
const paymentDialog = ref(false);
const paymentTitle = ref(null);
const paymentForm = reactive({ doc: '', pagamento: todayISO });
const totalPages = computed(() => Math.max(1, Math.ceil(totalAlunos.value / pageSize)));
const totalTitlePages = computed(() => Math.max(1, Math.ceil(titulos.value.length / titlePageSize)));
const visibleTitles = computed(() => titulos.value.slice((titlePage.value - 1) * titlePageSize, titlePage.value * titlePageSize));
const brl = (value) => Number(value ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dateBR = (value) => value ? new Date(`${String(value).slice(0, 10)}T12:00:00`).toLocaleDateString('pt-BR') : '—';
const displayMonth = (value) => months[Number(value) - 1] || '—';

async function loadAlunos(nextPage = 1) {
  loadingAlunos.value = true;
  error.value = '';
  try {
    const result = await boletosAlunoApi.alunos(query.value, nextPage);
    alunos.value = result.items;
    totalAlunos.value = result.total;
    page.value = result.page;
  } catch (err) { error.value = err.message; }
  finally { loadingAlunos.value = false; }
}

let titlesRequestId = 0;

function searchAlunos() {
  titlesRequestId += 1;
  selectedAluno.value = null;
  titulos.value = [];
  titlePage.value = 1;
  loadingTitulos.value = false;
  report.value = null;
  notice.value = '';
  paymentDialog.value = false;
  paymentTitle.value = null;
  loadAlunos(1);
}

async function selectAluno(aluno) {
  const changedAluno = selectedAluno.value?.codigo !== aluno.codigo;
  selectedAluno.value = aluno;
  if (changedAluno) titlePage.value = 1;
  titulos.value = [];
  report.value = null;
  notice.value = '';
  loadingTitulos.value = true;
  error.value = '';
  const requestId = ++titlesRequestId;
  try {
    const result = await boletosAlunoApi.titulos(aluno.codigo);
    if (requestId !== titlesRequestId) return;
    titulos.value = result;
    titlePage.value = Math.min(titlePage.value, totalTitlePages.value);
  } catch (err) {
    if (requestId === titlesRequestId) error.value = err.message;
  } finally {
    if (requestId === titlesRequestId) loadingTitulos.value = false;
  }
}

async function generateTitles() {
  if (!selectedAluno.value) return;
  saving.value = true; error.value = ''; notice.value = '';
  try {
    const result = await boletosAlunoApi.gerar({ aluno: selectedAluno.value.codigo, mesInicial: generation.mesInicial, ano: generation.ano, quantidade: generation.quantidade });
    const inserted = result.generated.length;
    notice.value = `${inserted} título(s) gerado(s). ${result.skipped ? `${result.skipped} mês(es) ignorado(s) porque já possuíam título.` : ''}`.trim();
    await selectAluno(selectedAluno.value);
  } catch (err) { error.value = err.message; }
  finally { saving.value = false; }
}

function openPayment(title) {
  paymentTitle.value = title;
  paymentForm.doc = title.doc || '';
  paymentForm.pagamento = todayISO;
  paymentDialog.value = true;
}

async function confirmPayment() {
  if (!paymentTitle.value) return;
  saving.value = true; error.value = '';
  try {
    await boletosAlunoApi.pagamento(paymentTitle.value.id, paymentForm);
    paymentDialog.value = false;
    notice.value = 'Pagamento registrado.';
    await selectAluno(selectedAluno.value);
  } catch (err) { error.value = err.message; }
  finally { saving.value = false; }
}

async function removeTitle(title) {
  if (!window.confirm(`Excluir o título de ${displayMonth(title.mes)}/${title.ano}, vencimento ${dateBR(title.vencimento)}?`)) return;
  error.value = ''; notice.value = '';
  try {
    await boletosAlunoApi.remover(title.id);
    notice.value = 'Título excluído.';
    await selectAluno(selectedAluno.value);
  } catch (err) { error.value = err.message; }
}

async function printReport() {
  if (!selectedAluno.value) return;
  error.value = '';
  try {
    report.value = await boletosAlunoApi.relatorio(selectedAluno.value.codigo, reportFilters);
    await loadAddress();
    await nextTick();
    window.print();
  } catch (err) { error.value = err.message; }
}

onMounted(() => loadAlunos());
</script>

<template>
  <div class="student-billing page-stack">
    <header class="page-heading no-print">
      <div><span class="eyebrow">FINANCEIRO</span><h1>Boletos dos alunos</h1><p>Gere, consulte e acompanhe os títulos de cada aluno.</p></div>
      <button class="btn btn-secondary" @click="router.push('/cadastros/alunos')"><ArrowLeft :size="17"/> Cadastro de alunos</button>
    </header>

    <div v-if="error" class="alert alert-error no-print"><CircleAlert :size="18"/>{{ error }}</div>
    <div v-if="notice" class="alert alert-success no-print"><CheckCircle2 :size="18"/>{{ notice }}</div>

    <section class="panel no-print">
      <div class="panel-heading"><div><h2><Search :size="18"/> Localizar aluno</h2><p>{{ totalAlunos.toLocaleString('pt-BR') }} aluno(s) · {{ pageSize }} por página</p></div></div>
      <form class="student-search" @submit.prevent="searchAlunos">
        <label class="search-input"><Search :size="17"/><input v-model="query" type="search" placeholder="Nome, matrícula ou código"/></label>
        <button class="btn btn-primary" type="submit" :disabled="loadingAlunos">Pesquisar aluno</button>
        <button v-if="query" class="btn btn-secondary" type="button" @click="query='';searchAlunos()">Limpar</button>
      </form>
      <div class="table-container">
        <table class="data-table">
          <thead><tr><th>ID</th><th>Nome</th><th>Bairro</th><th>Fone 1</th><th>Fone 2</th><th>Celular</th><th></th></tr></thead>
          <tbody>
            <tr v-if="loadingAlunos"><td colspan="7" class="empty-state">Carregando alunos...</td></tr>
            <tr v-else-if="!alunos.length"><td colspan="7" class="empty-state">Nenhum aluno encontrado.</td></tr>
            <tr v-for="aluno in alunos" v-else :key="aluno.codigo" :class="{ 'selected-row': selectedAluno?.codigo === aluno.codigo }">
              <td class="code-cell">{{ aluno.codigo }}</td><td><strong>{{ aluno.nome || '—' }}</strong></td><td>{{ aluno.bairro || '—' }}</td><td>{{ aluno.fone1 || '—' }}</td><td>{{ aluno.fone2 || '—' }}</td><td>{{ aluno.celular || '—' }}</td>
              <td><button class="btn btn-small" :class="selectedAluno?.codigo === aluno.codigo ? 'btn-primary' : 'btn-secondary'" @click="selectAluno(aluno)">{{ selectedAluno?.codigo === aluno.codigo ? 'Selecionado' : 'Selecionar' }}</button></td>
            </tr>
          </tbody>
        </table>
      </div>
      <footer class="table-footer"><span>Página {{ page }} de {{ totalPages }}</span><div class="pagination"><button class="btn btn-secondary btn-small" :disabled="page <= 1 || loadingAlunos" @click="loadAlunos(page - 1)"><ChevronLeft :size="16"/> Anterior</button><button class="btn btn-secondary btn-small" :disabled="page >= totalPages || loadingAlunos" @click="loadAlunos(page + 1)">Próxima <ChevronRight :size="16"/></button></div></footer>
    </section>

    <template v-if="selectedAluno">
      <section class="panel no-print">
        <div class="panel-heading"><div><h2><ReceiptText :size="18"/> Gerar títulos</h2><p>Aluno {{ selectedAluno.codigo }} · {{ selectedAluno.nome }}</p></div></div>
        <form class="generate-form" @submit.prevent="generateTitles">
          <label>Mês inicial<select v-model="generation.mesInicial" class="form-control"><option v-for="(month, index) in months" :key="month" :value="String(index + 1)">{{ month }}</option></select></label>
          <label>Ano<select v-model="generation.ano" class="form-control"><option v-for="year in yearOptions" :key="year" :value="String(year)">{{ year }}</option></select></label>
          <label>Quantidade de boletos<select v-model="generation.quantidade" class="form-control"><option v-for="count in 12" :key="count" :value="String(count)">{{ String(count).padStart(2, '0') }}</option></select></label>
          <button class="btn btn-primary" type="submit" :disabled="saving"><ReceiptText :size="17"/> {{ saving ? 'Gerando...' : 'Gerar título' }}</button>
        </form>
      </section>

      <section v-if="loadingTitulos || titulos.length" class="panel no-print">
        <div class="panel-heading"><div><h2>Títulos do aluno</h2><p>{{ titulos.length }} título(s) · {{ titlePageSize }} por página · em ordem crescente de vencimento</p></div></div>
        <div class="table-container">
          <table class="data-table title-table">
            <thead><tr><th>Nosso Número</th><th>Ano</th><th>Mês</th><th>Vencimento</th><th>Valor</th><th>Pagamento</th><th>Valor Pago</th><th class="align-right">Ações</th></tr></thead>
            <tbody>
              <tr v-if="loadingTitulos"><td colspan="8" class="empty-state">Carregando títulos...</td></tr>
              <tr v-for="title in visibleTitles" v-else :key="title.id">
                <td>{{ title.doc || '—' }}</td><td>{{ title.ano || '—' }}</td><td>{{ displayMonth(title.mes) }}</td><td>{{ dateBR(title.vencimento) }}</td><td>{{ brl(title.valor_real) }}</td><td>{{ dateBR(title.pagamento) }}</td><td>{{ brl(title.valor_pago) }}</td>
                <td class="row-actions"><button class="icon-button" :title="title.pagamento ? 'Atualizar pagamento' : 'Confirmar pagamento'" :aria-label="title.pagamento ? 'Atualizar pagamento' : 'Confirmar pagamento'" @click="openPayment(title)"><CreditCard :size="16"/></button><button class="icon-button danger" title="Excluir título" aria-label="Excluir título" @click="removeTitle(title)"><Trash2 :size="16"/></button></td>
              </tr>
            </tbody>
          </table>
        </div>
        <footer class="table-footer"><span>Página {{ titlePage }} de {{ totalTitlePages }}</span><div class="pagination"><button class="btn btn-secondary btn-small" :disabled="titlePage <= 1 || loadingTitulos" @click="titlePage--"><ChevronLeft :size="16"/> Anterior</button><button class="btn btn-secondary btn-small" :disabled="titlePage >= totalTitlePages || loadingTitulos" @click="titlePage++">Próxima <ChevronRight :size="16"/></button></div></footer>
      </section>

      <section class="panel no-print">
        <div class="panel-heading"><div><h2>Relatório de títulos</h2><p>Filtre por situação e período para imprimir.</p></div></div>
        <form class="report-filters" @submit.prevent="printReport">
          <label>Data inicial<input v-model="reportFilters.inicio" class="form-control" type="date" required/></label>
          <label>Data final<input v-model="reportFilters.fim" class="form-control" type="date" required/></label>
          <label>Tipo<select v-model="reportFilters.tipo" class="form-control"><option value="aberto">Aberto</option><option value="pago">Pago</option><option value="todos">Todos</option></select></label>
          <button class="btn btn-primary" type="submit"><Printer :size="17"/> Imprimir</button>
        </form>
      </section>
    </template>

    <section v-if="report" class="student-billing-report">
      <EmpresaReportHeader :lines="addressLines" />
      <header class="report-heading"><span>TRANSPORTE WEB · FINANCEIRO</span><h1>Relatório de títulos {{ report.tipo }}</h1><p>Aluno: {{ report.aluno.codigo }} · {{ report.aluno.nome || '—' }}</p><p>Período: {{ dateBR(report.inicio) }} a {{ dateBR(report.fim) }}</p></header>
      <table class="data-table report-table">
        <thead><tr><th>Código</th><th>Nome</th><th>Mês</th><th>Ano</th><th>Vencimento</th><th v-if="report.tipo !== 'aberto'">Pagamento</th><th class="align-right">Valor</th></tr></thead>
        <tbody>
          <tr v-for="title in report.items" :key="title.id"><td>{{ report.aluno.codigo }}</td><td class="student-name-column">{{ report.aluno.nome || '—' }}</td><td>{{ displayMonth(title.mes) }}</td><td>{{ title.ano }}</td><td>{{ dateBR(title.vencimento) }}</td><td v-if="report.tipo !== 'aberto'">{{ dateBR(title.pagamento) }}</td><td class="align-right">{{ brl(title.valor_real) }}</td></tr>
          <tr v-if="!report.items.length"><td :colspan="report.tipo === 'aberto' ? 6 : 7" class="empty-state">Nenhum título no período informado.</td></tr>
        </tbody>
      </table>
      <div class="report-totals"><span>Em aberto <strong>{{ brl(report.totais.aberto) }}</strong></span><span>Pagos <strong>{{ brl(report.totais.pago) }}</strong></span><span>Total <strong>{{ brl(report.totais.todos) }}</strong></span></div>
    </section>

    <div v-if="paymentDialog" class="dialog-backdrop no-print" @click.self="paymentDialog=false">
      <section class="payment-dialog" role="dialog" aria-modal="true" aria-labelledby="payment-title">
        <header><div><h2 id="payment-title">Confirmar pagamento</h2><p>{{ selectedAluno?.nome }} · {{ displayMonth(paymentTitle?.mes) }}/{{ paymentTitle?.ano }}</p></div><button class="icon-button" title="Fechar" aria-label="Fechar" @click="paymentDialog=false"><X :size="18"/></button></header>
        <form @submit.prevent="confirmPayment"><label>Nosso Número<input v-model.trim="paymentForm.doc" class="form-control" maxlength="30" required/></label><label>Data de pagamento<input v-model="paymentForm.pagamento" class="form-control" type="date" required/></label><footer><button class="btn btn-secondary" type="button" @click="paymentDialog=false">Cancelar</button><button class="btn btn-primary" type="submit" :disabled="saving">{{ saving ? 'Salvando...' : 'Confirmar pagamento' }}</button></footer></form>
      </section>
    </div>
  </div>
</template>

<style scoped>
.page-stack{display:flex;flex-direction:column;gap:10px}.page-heading{display:flex;justify-content:space-between;align-items:center;gap:10px}.page-heading>div:first-child{display:flex;align-items:baseline;flex-wrap:wrap;column-gap:8px;row-gap:0}.page-heading .eyebrow{flex:0 0 auto}.page-heading h1{margin:0;font-size:21px;line-height:1.2}.page-heading p{flex:0 0 100%;margin:2px 0 0;font-size:11px;color:#718096}.panel{background:#fff;border:1px solid #e6ebf2;border-radius:8px;overflow:hidden}.panel-heading{display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-bottom:1px solid #e8edf3}.panel-heading h2{display:flex;align-items:center;gap:8px;margin:0;font:700 16px Manrope,sans-serif;color:#25354b}.panel-heading p{margin:3px 0 0;color:#718096;font-size:11px}.student-search,.generate-form,.report-filters{display:flex;align-items:flex-end;gap:8px;flex-wrap:wrap;padding:10px 12px}.search-input{height:36px;display:flex;align-items:center;gap:9px;flex:1;min-width:220px;border:1px solid #dce3ec;border-radius:8px;padding:0 10px;color:#8391a4}.search-input input{width:100%;border:0;outline:0;font:13px 'DM Sans',sans-serif}.generate-form label,.report-filters label,.payment-dialog label{display:grid;gap:4px;min-width:150px;color:#53647a;font-size:11px;font-weight:600}.form-control{min-height:36px;border:1px solid #dce3ec;border-radius:8px;padding:6px 9px;background:#fff;color:#26364b;font:13px 'DM Sans',sans-serif}.btn{border:1px solid transparent;border-radius:8px;padding:7px 11px;display:inline-flex;align-items:center;justify-content:center;gap:7px;font:600 12px 'DM Sans',sans-serif;cursor:pointer}.btn:disabled{opacity:.55;cursor:not-allowed}.btn-primary{background:#2465c5;color:#fff}.btn-secondary{background:#fff;color:#40516a;border-color:#dce3ec}.btn-small{padding:6px 9px}.table-container{overflow:auto}.data-table{width:100%;border-collapse:collapse;white-space:nowrap}.data-table th{text-align:left;background:#f7f9fc;color:#748399;font-size:10px;text-transform:uppercase;letter-spacing:.06em;padding:8px 10px;border-bottom:1px solid #e8edf3}.data-table td{padding:8px 10px;border-bottom:1px solid #edf1f5;color:#46566c;font-size:12px}.data-table td strong{color:#25354b}.selected-row{background:#f0f6ff}.code-cell{font-variant-numeric:tabular-nums;font-weight:700}.empty-state{text-align:center;color:#8391a4!important;padding:16px!important}.table-footer{display:flex;justify-content:space-between;align-items:center;padding:8px 12px;color:#748399;font-size:11px}.pagination{display:flex;gap:6px}.align-right{text-align:right!important}.row-actions{display:flex;justify-content:flex-end;gap:5px}.icon-button{width:32px;height:32px;border:1px solid #e1e7ef;border-radius:7px;background:#fff;color:#52637a;display:inline-grid;place-items:center;cursor:pointer}.icon-button.danger{color:#b43e36}.alert{padding:8px 12px;border-radius:8px;display:flex;align-items:center;gap:9px;font-size:12px}.alert-error{background:#fff1f0;color:#a32118}.alert-success{background:#edfbf2;color:#176b3a}.report-heading{margin:0 0 16px;color:#111}.report-heading span{font-size:10px;font-weight:700;letter-spacing:.1em;color:#53647a}.report-heading h1{font-size:20px;margin:8px 0}.report-heading p{margin:4px 0;font-size:12px}.report-table{white-space:normal}.report-totals{display:flex;justify-content:flex-end;gap:24px;margin-top:12px;padding:12px 0;border-top:1px solid #999;font-size:12px}.report-totals span{display:grid;gap:4px}.report-totals strong{font-size:14px}.dialog-backdrop{position:fixed;inset:0;z-index:20;background:#11182780;display:grid;place-items:center;padding:20px}.payment-dialog{width:min(100%,440px);background:#fff;border-radius:8px;padding:20px;box-shadow:0 18px 60px #10213b40}.payment-dialog header{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;margin-bottom:18px}.payment-dialog h2{margin:0;font:700 18px Manrope,sans-serif}.payment-dialog p{margin:5px 0;color:#718096;font-size:12px}.payment-dialog form{display:grid;gap:14px}.payment-dialog footer{display:flex;justify-content:flex-end;gap:8px;margin-top:6px}
.page-stack{gap:5px}.table-container{border:2px solid #718096;border-radius:4px}.data-table th,.data-table td{padding-top:5px;padding-bottom:5px;border:1.5px solid #aeb8c5;line-height:1.2}.data-table th{border-color:#8794a5}.table-footer{padding-top:5px;padding-bottom:5px}.panel-heading{padding-top:7px;padding-bottom:7px}.report-table{border:2px solid #718096}.report-table th,.report-table td{border:1.5px solid #aeb8c5}
.student-name-column{width:40ch;max-width:40ch;white-space:normal;overflow-wrap:anywhere}
@media(max-width:760px){.page-heading{align-items:flex-start;flex-direction:column}.student-search,.generate-form,.report-filters{align-items:stretch}.generate-form label,.report-filters label{flex:1 1 140px}.report-totals{justify-content:space-between;gap:10px}.table-footer{align-items:flex-start;gap:10px;flex-direction:column}}
@media print{.no-print{display:none!important}.student-billing{display:block!important}.student-billing-report{display:block!important}.report-heading{break-after:avoid}.report-table{font-size:9pt}.report-table th,.report-table td{padding:6px 7px;border:1px solid #bbb}.report-totals{break-inside:avoid} :global(.sidebar),:global(.topbar),:global(.scrim){display:none!important}:global(.main){margin:0!important;min-height:0!important}:global(.content){max-width:none!important;margin:0!important;padding:0!important}}
</style>