<script setup>
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Search, Plus, RefreshCw, ClipboardList, Package, AlertTriangle, MapPin, Settings2 } from 'lucide-vue-next';
import { estoqueApi } from '../../services/api.js';

const router = useRouter();
const q = ref('');
const linhas = ref([]);
const movimentos = ref([]);
const totalProdutos = ref(0);
const totalBaixo = ref(0);
const loading = ref(false);
const error = ref('');
const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const tipoLabel = { EN: 'Entrada', SA: 'Saída', AP: 'Ajuste positivo', AN: 'Ajuste negativo' };

function dateBR(value) {
  if (!value) return '—';
  const [year, month, day] = String(value).slice(0, 10).split('-');
  return `${day}/${month}/${year}`;
}
function quantity(value) { return Number(value || 0).toLocaleString('pt-BR', { minimumFractionDigits: 3, maximumFractionDigits: 3 }); }
async function load() {
  loading.value = true; error.value = '';
  try {
    const result = await estoqueApi.dashboard(q.value);
    linhas.value = result.linhas;
    movimentos.value = result.movimentos;
    totalProdutos.value = result.total_produtos;
    totalBaixo.value = result.total_baixo;
  } catch (err) { error.value = err.message; }
  finally { loading.value = false; }
}
function configure(code) { router.push(`/operacional/estoque/produto/${code}/configurar`); }
onMounted(load);
</script>

<template>
  <div class="page-heading">
    <div><div class="eyebrow">CONTROLE DE MATERIAIS</div><h1>Estoque</h1><p>Saldo calculado pelo histórico de entradas, saídas e ajustes. O cadastro PRODUTO permanece inalterado.</p></div>
    <button class="btn btn-primary" @click="router.push('/operacional/estoque/movimentos/nova')"><Plus :size="18"/> Nova movimentação</button>
  </div>
  <div v-if="error" class="alert alert-error">{{ error }}</div>

  <div class="stock-summary">
    <article class="stock-stat"><span><Package :size="15"/> Produtos acompanhados</span><strong>{{ totalProdutos.toLocaleString('pt-BR') }}</strong></article>
    <article class="stock-stat"><span><AlertTriangle :size="15"/> Abaixo do mínimo</span><strong>{{ totalBaixo.toLocaleString('pt-BR') }}</strong></article>
  </div>

  <section class="panel">
    <form class="search-bar stock-search" @submit.prevent="load">
      <label class="stock-search-field"><span>Pesquisar produto</span><div class="search-field"><Search :size="18"/><input v-model="q" type="search" placeholder="Nome, código, referência ou fornecedor"/></div></label>
      <div class="stock-actions"><button class="btn btn-primary" type="submit" :disabled="loading">Pesquisar</button><button v-if="q" class="btn btn-secondary" type="button" @click="q='';load()">Limpar</button><button class="btn btn-ghost" type="button" :disabled="loading" @click="load"><RefreshCw :size="16"/> Atualizar</button><button class="btn btn-secondary" type="button" @click="router.push('/operacional/estoque/movimentos')"><ClipboardList :size="16"/> Histórico</button></div>
    </form>
  </section>

  <section class="panel">
    <div class="panel-header"><div><h2>Saldo por produto</h2><p>Exibindo até 500 produtos do tipo P</p></div></div>
    <div class="table-wrap">
      <table class="data-table">
        <thead><tr><th>Código</th><th>Produto</th><th>Referência</th><th>Saldo atual</th><th>Estoque mínimo</th><th>Localização</th><th>Situação</th><th>Ações</th></tr></thead>
        <tbody>
          <tr v-for="line in linhas" :key="line.produto.codigo">
            <td>{{ line.produto.codigo }}</td><td><strong>{{ line.produto.nome }}</strong></td><td>{{ line.produto.referencia || '—' }}</td>
            <td class="stock-number">{{ quantity(line.saldo) }}</td><td>{{ quantity(line.minimo) }}</td>
            <td><span class="stock-location"><MapPin :size="13"/>{{ line.localizacao || '—' }}</span></td>
            <td><span class="status-pill" :class="line.baixo ? 'status-danger' : (line.ativo ? 'status-ok' : '')">{{ line.situacao }}</span></td>
            <td><button class="btn btn-ghost btn-small" @click="configure(line.produto.codigo)"><Settings2 :size="14"/> Configurar</button></td>
          </tr>
          <tr v-if="!loading && !linhas.length"><td colspan="8" class="empty-table">Nenhum produto encontrado.</td></tr>
          <tr v-if="loading"><td colspan="8" class="empty-table">Carregando estoque...</td></tr>
        </tbody>
      </table>
    </div>
  </section>

  <section class="panel">
    <div class="panel-header"><div><h2>Movimentações recentes</h2><p>Últimos 12 lançamentos</p></div><button class="btn btn-ghost" @click="router.push('/operacional/estoque/movimentos')">Ver histórico</button></div>
    <div class="table-wrap"><table class="data-table"><thead><tr><th>Data</th><th>Produto</th><th>Tipo</th><th>Quantidade</th><th>Documento</th></tr></thead><tbody>
      <tr v-for="movement in movimentos" :key="movement.id"><td>{{ dateBR(movement.data) }}</td><td>{{ movement.produto_nome }} ({{ movement.produto_codigo }})</td><td>{{ tipoLabel[movement.tipo] || movement.tipo }}</td><td>{{ quantity(movement.quantidade) }}</td><td>{{ movement.documento || '—' }}</td></tr>
      <tr v-if="!movimentos.length"><td colspan="5" class="empty-table">Ainda não há movimentações.</td></tr>
    </tbody></table></div>
  </section>
  <p class="form-help stock-note">O saldo inicial é zero. Para registrar o estoque físico existente, será necessário lançar uma entrada do tipo “Ajuste positivo” com a quantidade conferida. A tabela PRODUTO não contém saldo inicial.</p>
</template>

<style scoped>
.stock-summary{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px;margin-bottom:16px}.stock-stat{background:#fff;border:1px solid #e6ebf2;border-radius:12px;padding:17px 19px;display:grid;gap:9px}.stock-stat span{display:flex;align-items:center;gap:7px;color:#718096;font-size:12px;font-weight:600}.stock-stat strong{font:800 23px Manrope,sans-serif;color:#1e3554}.stock-search{align-items:end;flex-wrap:wrap}.stock-search-field{display:grid;gap:6px;flex:1 1 280px}.stock-search-field>span{font-size:11px;color:#718096;font-weight:600}.stock-actions{display:flex;gap:7px;flex-wrap:wrap}.stock-number{font-variant-numeric:tabular-nums;font-weight:700}.stock-location{display:inline-flex;align-items:center;gap:4px}.stock-note{margin:14px 2px 0}.btn-small{padding:7px 9px;font-size:11px}@media(max-width:680px){.stock-summary{grid-template-columns:1fr 1fr}.stock-actions{width:100%}}
</style>
