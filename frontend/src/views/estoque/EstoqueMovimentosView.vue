<script setup>
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ArrowLeft, Plus, Search, RefreshCw } from 'lucide-vue-next';
import { estoqueApi } from '../../services/api.js';

const router = useRouter();
const q = ref('');
const tipo = ref('');
const items = ref([]);
const total = ref(0);
const loading = ref(false);
const error = ref('');
const labels = { EN: 'Entrada', SA: 'Saída', AP: 'Ajuste positivo', AN: 'Ajuste negativo' };
function dateBR(value) { if (!value) return '—'; const [y,m,d] = String(value).slice(0,10).split('-'); return `${d}/${m}/${y}`; }
function qty(value) { return Number(value || 0).toLocaleString('pt-BR',{minimumFractionDigits:3,maximumFractionDigits:3}); }
function money(value) { return new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(Number(value || 0)); }
async function load() { loading.value=true; error.value=''; try { const result=await estoqueApi.movements({q:q.value,tipo:tipo.value}); items.value=result.items; total.value=result.total; } catch(err) { error.value=err.message; } finally { loading.value=false; } }
onMounted(load);
</script>

<template>
  <div class="page-heading"><div><div class="eyebrow">ESTOQUE / HISTÓRICO</div><h1>Movimentações</h1><p>Histórico de entradas, saídas e ajustes por produto.</p></div><div class="heading-actions"><button class="btn btn-secondary" @click="router.push('/operacional/estoque')"><ArrowLeft :size="16"/> Voltar ao estoque</button><button class="btn btn-primary" @click="router.push('/operacional/estoque/movimentos/nova')"><Plus :size="18"/> Nova movimentação</button></div></div>
  <div v-if="error" class="alert alert-error">{{ error }}</div>
  <section class="panel"><form class="search-bar movement-filters" @submit.prevent="load">
    <label class="movement-search"><span>Pesquisar</span><div class="search-field"><Search :size="18"/><input v-model="q" type="search" placeholder="Produto, referência, fornecedor ou documento"/></div></label>
    <label class="movement-type"><span>Tipo</span><select v-model="tipo"><option value="">Todos</option><option value="EN">Entrada</option><option value="SA">Saída</option><option value="AP">Ajuste positivo</option><option value="AN">Ajuste negativo</option></select></label>
    <div class="movement-actions"><button class="btn btn-primary" type="submit" :disabled="loading">Filtrar</button><button v-if="q||tipo" class="btn btn-secondary" type="button" @click="q='';tipo='';load()">Limpar</button><button class="btn btn-ghost" type="button" @click="load" :disabled="loading"><RefreshCw :size="16"/> Atualizar</button></div>
  </form></section>
  <section class="panel"><div class="panel-header"><div><h2>Histórico</h2><p>{{ total.toLocaleString('pt-BR') }} movimentação(ões) encontrada(s) · exibindo até 500</p></div></div>
    <div class="table-wrap"><table class="data-table"><thead><tr><th>Data</th><th>Produto</th><th>Referência</th><th>Tipo</th><th>Quantidade</th><th>Valor unitário</th><th>Documento</th><th>Fornecedor</th><th>Observação</th></tr></thead><tbody>
      <tr v-for="item in items" :key="item.id"><td>{{ dateBR(item.data) }}</td><td>{{ item.produto_nome }} ({{ item.produto_codigo }})</td><td>{{ item.referencia || '—' }}</td><td>{{ labels[item.tipo] || item.tipo }}</td><td>{{ qty(item.quantidade) }}</td><td>{{ money(item.valor_unitario) }}</td><td>{{ item.documento || '—' }}</td><td>{{ item.fornecedor || '—' }}</td><td>{{ item.observacao || '—' }}</td></tr>
      <tr v-if="loading"><td colspan="9" class="empty-table">Carregando movimentações...</td></tr><tr v-else-if="!items.length"><td colspan="9" class="empty-table">Nenhuma movimentação encontrada.</td></tr>
    </tbody></table></div>
  </section>
</template>

<style scoped>
.heading-actions{display:flex;gap:8px;flex-wrap:wrap}.movement-filters{align-items:end;flex-wrap:wrap}.movement-search,.movement-type{display:grid;gap:6px}.movement-search{flex:1 1 280px}.movement-search>span,.movement-type>span{font-size:11px;color:#718096;font-weight:600}.movement-type select{height:40px;min-width:170px;border:1px solid #dce3ec;border-radius:8px;padding:0 10px;background:#fff;color:#26364b}.movement-actions{display:flex;gap:7px;flex-wrap:wrap}@media(max-width:700px){.heading-actions,.movement-actions{width:100%}}
</style>
