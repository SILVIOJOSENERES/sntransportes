<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ArrowLeft, Save, PackagePlus } from 'lucide-vue-next';
import { estoqueApi } from '../../services/api.js';

const router = useRouter();
const loading = ref(false);
const saving = ref(false);
const error = ref('');
const produtos = ref([]);
const form = reactive({ produto_codigo: '', tipo: 'EN', data: '', quantidade: '', valor_unitario: '0.00', documento: '', fornecedor: '', observacao: '' });
const selectedProduct = computed(() => produtos.value.find((item) => String(item.codigo) === String(form.produto_codigo)));
const typeHelp = computed(() => ['SA','AN'].includes(form.tipo) ? 'A quantidade será subtraída do saldo disponível.' : 'A quantidade será adicionada ao saldo disponível.');
onMounted(async () => { loading.value=true; try { const result=await estoqueApi.options(); produtos.value=result.produtos; form.data=result.data; } catch(err) { error.value=err.message; } finally { loading.value=false; } });
async function save() {
  error.value='';
  if (!form.produto_codigo) { error.value='Selecione o produto.'; return; }
  if (!form.tipo) { error.value='Selecione o tipo de movimentação.'; return; }
  if (!form.data) { error.value='Informe a data.'; return; }
  if (!(Number(form.quantidade)>0)) { error.value='A quantidade deve ser maior que zero.'; return; }
  if (Number(form.valor_unitario)<0) { error.value='O valor unitário não pode ser negativo.'; return; }
  saving.value=true;
  try { await estoqueApi.createMovement({ ...form, produto_codigo:Number(form.produto_codigo) }); router.push('/operacional/estoque/movimentos'); }
  catch(err) { error.value=err.message; }
  finally { saving.value=false; }
}
</script>

<template>
  <div class="page-heading"><div><div class="eyebrow">ESTOQUE / MOVIMENTAÇÃO</div><h1>Nova movimentação</h1><p>Registre uma entrada, saída ou ajuste físico de um produto.</p></div><button class="btn btn-secondary" @click="router.push('/operacional/estoque/movimentos')"><ArrowLeft :size="16"/> Voltar ao histórico</button></div>
  <div v-if="error" class="alert alert-error">{{ error }}</div>
  <div v-if="loading" class="panel loading-panel">Carregando produtos...</div>
  <form v-else class="panel student-form" @submit.prevent="save">
    <section class="form-section"><h2><PackagePlus :size="17"/> Dados da movimentação</h2><div class="form-grid">
      <div class="form-field form-field-wide"><label for="produto">Produto <span>*</span></label><select id="produto" v-model="form.produto_codigo" required><option value="">Selecione o produto</option><option v-for="p in produtos" :key="p.codigo" :value="String(p.codigo)">{{ p.codigo }} · {{ p.nome }}{{ p.referencia ? ` · REF-${p.referencia}` : '' }}</option></select><small v-if="selectedProduct" class="form-help">Fornecedor cadastrado: {{ selectedProduct.fornecedor || 'não informado' }} · Valor cadastrado: R$ {{ selectedProduct.valor }}</small></div>
      <div class="form-field"><label for="tipo">Tipo de movimentação <span>*</span></label><select id="tipo" v-model="form.tipo" required><option value="EN">Entrada</option><option value="SA">Saída</option><option value="AP">Ajuste positivo</option><option value="AN">Ajuste negativo</option></select></div>
      <div class="form-field"><label for="data">Data <span>*</span></label><input id="data" v-model="form.data" type="date" required/></div>
      <div class="form-field"><label for="quantidade">Quantidade <span>*</span></label><input id="quantidade" v-model="form.quantidade" type="number" min="0.001" step="0.001" required/></div>
      <div class="form-field"><label for="valor_unitario">Valor unitário (R$)</label><input id="valor_unitario" v-model="form.valor_unitario" type="number" min="0" step="0.01"/></div>
      <div class="form-field"><label for="documento">Documento / nota</label><input id="documento" v-model="form.documento" maxlength="40"/></div>
      <div class="form-field"><label for="fornecedor">Fornecedor</label><input id="fornecedor" v-model="form.fornecedor" maxlength="80"/></div>
      <div class="form-field form-field-wide"><label for="observacao">Observação</label><textarea id="observacao" v-model="form.observacao" rows="3" maxlength="500"/></div>
    </div><p class="form-help">{{ typeHelp }} Saídas e ajustes negativos não podem exceder o saldo disponível. Informe sempre uma quantidade positiva; o tipo define o efeito no saldo.</p></section>
    <div class="form-actions"><button class="btn btn-secondary" type="button" @click="router.push('/operacional/estoque/movimentos')">Cancelar</button><button class="btn btn-primary" type="submit" :disabled="saving"><Save :size="16"/> {{ saving ? 'Gravando...' : 'Gravar movimentação' }}</button></div>
  </form>
</template>
