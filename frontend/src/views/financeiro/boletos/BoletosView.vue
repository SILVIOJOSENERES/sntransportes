<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Search, Printer, Trash2, Plus, FileText, UserRound, CreditCard, CircleAlert, RefreshCw } from 'lucide-vue-next';
import { boletosApi } from '../../../services/api.js';

const router = useRouter();
const loading = ref(false);
const saving = ref(false);
const error = ref('');
const notice = ref('');
const rows = ref([]);
const alunos = ref([]);
const titulos = ref([]);
const selectedAluno = ref(null);
const total = ref(0);
const query = ref('');
const queueQuery = ref('');
const selectedAlunoCodigo = ref('');
const brl = (value) => Number(value ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dateBR = (value) => value ? new Date(`${String(value).slice(0, 10)}T12:00:00`).toLocaleDateString('pt-BR') : '—';
const hasSelection = computed(() => Boolean(selectedAluno.value));

async function load(params = {}) {
  loading.value = true; error.value = '';
  try {
    const data = await boletosApi.list({ q: queueQuery.value, aluno: params.aluno ?? selectedAlunoCodigo.value });
    rows.value = data.fila ?? [];
    alunos.value = data.alunos ?? [];
    titulos.value = data.titulos ?? [];
    selectedAluno.value = data.aluno_selecionado ?? null;
    selectedAlunoCodigo.value = data.aluno_codigo ?? '';
    total.value = data.total_fila ?? 0;
  } catch (err) { error.value = err.message; }
  finally { loading.value = false; }
}
async function searchQueue() { await load({ aluno: selectedAlunoCodigo.value }); }
async function selectStudent() { await load({ aluno: selectedAlunoCodigo.value }); }
async function addTitle(item) {
  saving.value = true; error.value = ''; notice.value = '';
  try { const result = await boletosApi.addTitle(item.id); notice.value = `Título ${item.doc || item.id} adicionado à fila.`; await load({ aluno: selectedAlunoCodigo.value }); }
  catch (err) { error.value = err.message; }
  finally { saving.value = false; }
}
async function addAll() {
  if (!selectedAluno.value) return;
  saving.value = true; error.value = ''; notice.value = '';
  try { const result = await boletosApi.addAll(selectedAluno.value.codigo); notice.value = result.message; await load({ aluno: selectedAlunoCodigo.value }); }
  catch (err) { error.value = err.message; }
  finally { saving.value = false; }
}
async function removeItem(item) {
  if (!window.confirm('Deseja remover este documento da fila de impressão?')) return;
  error.value = ''; notice.value = '';
  try { await boletosApi.remove(item.id); notice.value = 'Documento removido da fila.'; await load({ aluno: selectedAlunoCodigo.value }); }
  catch (err) { error.value = err.message; }
}
async function clearQueue() {
  if (!window.confirm('Deseja esvaziar toda a fila de impressão?')) return;
  error.value = ''; notice.value = '';
  try { const result = await boletosApi.clear(); notice.value = `Fila esvaziada. ${result.count} documento(s) removido(s).`; await load({ aluno: selectedAlunoCodigo.value }); }
  catch (err) { error.value = err.message; }
}
onMounted(() => load());
</script>

<template>
  <div class="page-stack">
    <header class="page-heading">
      <div><span class="eyebrow">FINANCEIRO</span><h1>Boletos / documentos de cobrança</h1><p>Fila de impressão baseada nos títulos de alunos, conforme a rotina original do sistema.</p></div>
      <div class="heading-actions"><button class="btn btn-secondary" @click="router.push('/financeiro/boletos/baixa')"><CreditCard :size="17"/> Baixa por documento</button><button class="btn btn-primary" @click="router.push('/financeiro/boletos/imprimir')"><Printer :size="17"/> Imprimir fila</button></div>
    </header>
    <div v-if="error" class="alert alert-error"><CircleAlert :size="18"/>{{ error }}</div>
    <div v-if="notice" class="alert alert-success">{{ notice }}</div>

    <section class="panel">
      <div class="panel-heading"><div><h2><UserRound :size="19"/> Selecionar aluno</h2><p>Consulte os títulos vinculados ao aluno para adicioná-los individualmente ou em lote.</p></div></div>
      <div class="panel-body boleto-student-row">
        <select v-model="selectedAlunoCodigo" class="form-control"><option value="">Selecione um aluno</option><option v-for="aluno in alunos" :key="aluno.codigo" :value="String(aluno.codigo)">{{ aluno.nome || 'Aluno sem nome' }} · código {{ aluno.codigo }}</option></select>
        <button class="btn btn-primary" :disabled="loading || !selectedAlunoCodigo" @click="selectStudent">Consultar títulos</button>
        <button class="btn btn-secondary" :disabled="loading" @click="selectedAlunoCodigo=''; selectedAluno=null; titulos=[]; load({aluno:''})">Limpar</button>
      </div>
      <div v-if="hasSelection" class="student-summary">
        <strong>{{ selectedAluno.nome }}</strong><span>Veículo: {{ selectedAluno.veiculonome || '—' }} · Responsável: {{ selectedAluno.painome || selectedAluno.maenome || selectedAluno.nome || '—' }}</span>
        <button class="btn btn-secondary" :disabled="saving || !titulos.length" @click="addAll"><Plus :size="16"/> Adicionar todos os títulos à fila</button>
      </div>
    </section>

    <section v-if="hasSelection" class="panel">
      <div class="panel-heading"><div><h2><FileText :size="19"/> Títulos disponíveis</h2><p>{{ titulos.length }} título(s) listado(s) para o aluno selecionado.</p></div></div>
      <div class="table-container"><table class="data-table"><thead><tr><th>Documento</th><th>Vencimento</th><th>Valor</th><th>Pagamento</th><th class="align-right">Ação</th></tr></thead><tbody>
        <tr v-if="loading"><td colspan="5" class="empty-state">Carregando títulos...</td></tr>
        <tr v-else-if="!titulos.length"><td colspan="5" class="empty-state">Nenhum título encontrado para este aluno.</td></tr>
        <tr v-for="item in titulos" :key="item.id"><td class="code-cell">{{ item.doc || item.id }}</td><td>{{ dateBR(item.vencimento) }}</td><td>{{ brl(item.valor_real) }}</td><td>{{ dateBR(item.pagamento) === '—' ? 'Em aberto' : dateBR(item.pagamento) }}</td><td class="row-actions"><button class="btn btn-small btn-secondary" :disabled="saving || !item.vencimento || item.valor_real == null" @click="addTitle(item)"><Plus :size="15"/> Adicionar</button></td></tr>
      </tbody></table></div>
    </section>

    <section class="panel">
      <div class="panel-heading boleto-queue-heading"><div><h2><FileText :size="19"/> Fila de impressão</h2><p>{{ total }} documento(s) na tabela BOLETO · exibindo até 500 registros.</p></div><div class="heading-actions"><form class="inline-search" @submit.prevent="searchQueue"><input v-model="queueQuery" class="form-control" placeholder="Pesquisar nas linhas..."/><button class="btn btn-secondary" type="submit" :disabled="loading"><Search :size="16"/> Pesquisar</button></form><button class="btn btn-danger-outline" :disabled="!total || loading" @click="clearQueue"><Trash2 :size="16"/> Esvaziar fila</button></div></div>
      <div class="table-container"><table class="data-table"><thead><tr><th>Vencimento</th><th>Valor</th><th>Linha 1</th><th>Linha 2</th><th class="align-right">Ação</th></tr></thead><tbody>
        <tr v-if="loading"><td colspan="5" class="empty-state">Carregando fila...</td></tr>
        <tr v-else-if="!rows.length"><td colspan="5" class="empty-state">A fila de impressão está vazia.</td></tr>
        <tr v-for="item in rows" :key="item.id"><td>{{ dateBR(item.vencimento) }}</td><td><strong>{{ brl(item.valor) }}</strong></td><td class="line-cell">{{ item.linha1 || '—' }}</td><td class="line-cell">{{ item.linha2 || '—' }}</td><td class="row-actions"><button class="icon-button danger" title="Remover da fila" @click="removeItem(item)"><Trash2 :size="16"/></button></td></tr>
      </tbody></table></div>
    </section>
  </div>
</template>

<style scoped>
.page-stack{display:flex;flex-direction:column;gap:20px}.page-heading{display:flex;justify-content:space-between;align-items:flex-end;gap:18px}.page-heading h1{margin:5px 0;font-size:clamp(1.55rem,3vw,2rem)}.page-heading p,.panel-heading p{margin:5px 0 0;color:var(--muted,#687386)}.heading-actions{display:flex;gap:9px;flex-wrap:wrap}.panel{background:var(--surface,#fff);border:1px solid var(--border,#e4e8ef);border-radius:14px;overflow:hidden}.panel-heading{padding:18px 20px;border-bottom:1px solid var(--border,#e4e8ef);display:flex;justify-content:space-between;align-items:center;gap:14px}.panel-heading h2{display:flex;align-items:center;gap:8px;margin:0;font-size:1.05rem}.panel-body{padding:18px 20px}.boleto-student-row{display:flex;gap:10px}.form-control{min-width:0;border:1px solid var(--border,#d8dee8);border-radius:8px;padding:10px 12px;background:#fff;color:inherit}.boleto-student-row select{flex:1}.btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;border:1px solid transparent;border-radius:8px;padding:9px 13px;font-weight:600;cursor:pointer}.btn:disabled{opacity:.55;cursor:not-allowed}.btn-primary{background:var(--primary,#2563eb);color:#fff}.btn-secondary{background:#f3f5f8;border-color:#dfe4ec;color:#263244}.btn-danger-outline{background:#fff;border-color:#efc4c4;color:#b42318}.btn-small{padding:6px 9px;font-size:.82rem}.student-summary{padding:0 20px 18px;display:flex;align-items:center;gap:12px;flex-wrap:wrap}.student-summary span{color:var(--muted,#687386);flex:1}.table-container{overflow:auto}.data-table{width:100%;border-collapse:collapse;min-width:760px}.data-table th,.data-table td{padding:12px 14px;text-align:left;border-bottom:1px solid var(--border,#edf0f4);vertical-align:middle}.data-table th{font-size:.76rem;text-transform:uppercase;letter-spacing:.04em;color:var(--muted,#687386);background:#fafbfc}.align-right{text-align:right!important}.row-actions{text-align:right!important;white-space:nowrap}.line-cell{max-width:260px;white-space:normal;overflow-wrap:anywhere}.code-cell{font-variant-numeric:tabular-nums;font-weight:700}.inline-search{display:flex;gap:7px}.inline-search input{width:210px}.boleto-queue-heading{align-items:flex-start}.alert{padding:12px 14px;border-radius:9px;display:flex;gap:9px;align-items:center}.alert-error{background:#fff1f0;color:#a32118}.alert-success{background:#edfbf2;color:#176b3a}.empty-state{text-align:center!important;padding:28px!important;color:var(--muted,#687386)}@media(max-width:850px){.page-heading,.boleto-queue-heading{align-items:stretch;flex-direction:column}.boleto-student-row{flex-direction:column}.inline-search{flex:1}.inline-search input{width:100%}}@media(max-width:560px){.heading-actions{flex-direction:column}.heading-actions .btn{width:100%}.student-summary{align-items:flex-start;flex-direction:column}.boleto-queue-heading .heading-actions{width:100%}}
</style>
