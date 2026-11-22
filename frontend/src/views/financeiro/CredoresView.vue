<script setup>
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Search, Plus, Pencil, Trash2, RefreshCw, WalletCards } from 'lucide-vue-next';
import { credoresApi } from '../../services/api.js';

const router = useRouter();
const rows = ref([]);
const q = ref('');
const loading = ref(false);
const error = ref('');
const total = ref(0);

async function load() {
  loading.value = true;
  error.value = '';
  try {
    const result = await credoresApi.list(q.value);
    rows.value = result.items;
    total.value = result.total;
  } catch (err) { error.value = err.message; }
  finally { loading.value = false; }
}
function edit(conta) { router.push(`/financeiro/credores/${conta}/editar`); }
function create() { router.push('/financeiro/credores/novo'); }
async function remove(credor) {
  const ok = window.confirm(`Confirma a exclusão do credor ${credor.conta} — ${credor.descricao}? A exclusão será impedida se houver títulos a pagar vinculados.`);
  if (!ok) return;
  error.value = '';
  try { await credoresApi.remove(credor.conta); await load(); }
  catch (err) { error.value = err.message; }
}
onMounted(load);
</script>

<template>
  <div class="page-heading">
    <div><div class="eyebrow">FINANCEIRO</div><h1>Credores</h1><p>Cadastro de fornecedores e credores do plano de contas.</p></div>
    <button class="btn btn-primary" @click="create"><Plus :size="18"/> Novo credor</button>
  </div>
  <div v-if="error" class="alert alert-error">{{ error }}</div>
  <section class="panel">
    <div class="panel-header">
      <div><h2>Cadastro de credores</h2><p>{{ total.toLocaleString('pt-BR') }} registro(s) encontrado(s) · exibindo até 300</p></div>
      <button class="btn btn-ghost" :disabled="loading" @click="load"><RefreshCw :size="16"/> Atualizar</button>
    </div>
    <form class="search-bar" @submit.prevent="load">
      <div class="search-field"><Search :size="18"/><input v-model="q" type="search" placeholder="Pesquisar código, nome ou razão social"/></div>
      <button class="btn btn-primary" type="submit" :disabled="loading">Pesquisar</button>
      <button v-if="q" class="btn btn-secondary" type="button" @click="q='';load()">Limpar</button>
    </form>
    <div class="table-container">
      <table class="data-table">
        <thead><tr><th>Código</th><th>Nome</th><th>Razão social</th><th>Cidade / UF</th><th>Telefone</th><th class="align-right">Ações</th></tr></thead>
        <tbody>
          <tr v-if="loading"><td colspan="6" class="empty-state">Carregando credores...</td></tr>
          <tr v-else-if="!rows.length"><td colspan="6" class="empty-state"><WalletCards :size="24"/><strong>Nenhum credor encontrado.</strong><span>Experimente alterar os termos da pesquisa.</span></td></tr>
          <tr v-for="credor in rows" :key="credor.conta">
            <td class="code">{{ credor.conta }}</td><td><strong>{{ credor.descricao }}</strong></td><td>{{ credor.razaosocial || '—' }}</td>
            <td>{{ credor.cidade || '—' }}<template v-if="credor.uf">/{{ credor.uf }}</template></td><td>{{ credor.fone || '—' }}</td>
            <td class="row-actions"><button class="icon-button" title="Editar credor" @click="edit(credor.conta)"><Pencil :size="16"/></button><button class="icon-button danger" title="Excluir credor" @click="remove(credor)"><Trash2 :size="16"/></button></td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
