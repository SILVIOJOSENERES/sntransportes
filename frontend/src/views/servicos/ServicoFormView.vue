<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ArrowLeft, Save, Wrench, Package } from 'lucide-vue-next';
import { servicosApi } from '../../services/api.js';

const route = useRoute();
const router = useRouter();
const editing = computed(() => route.params.id !== undefined);
const originalId = computed(() => route.params.id ? String(route.params.id) : null);
const loading = ref(false);
const saving = ref(false);
const error = ref('');
const vehicles = ref([]);
const products = ref([]);
const form = reactive({
  codigoveiculo: '', datadoservico: '', proximoservico: '', kmdoservico: '', kmproximoservico: '',
  localdoservico: '', localdacompra: '', fornecedor: '', referencia: '', mecanicos: '',
  maodeobra: '', valorpecas: '', valor: '', pecas: '', obs: '', concluido: 'N',
  qtdcomprada: '', qtdutilizada: '', produto: '',
});

function dateOnly(value) { return value ? String(value).slice(0, 10) : ''; }
function decimalValue(value) { return value == null ? '' : String(value); }

onMounted(async () => {
  loading.value = true;
  try {
    const [options, defaults] = await Promise.all([servicosApi.options(), servicosApi.defaults()]);
    vehicles.value = options.veiculos;
    products.value = options.produtos;
    form.datadoservico = defaults.datadoservico;
    form.concluido = defaults.concluido;
    if (!editing.value) return;
    const item = await servicosApi.get(originalId.value);
    for (const field of [
      'codigoveiculo', 'kmdoservico', 'kmproximoservico', 'localdoservico', 'localdacompra',
      'fornecedor', 'referencia', 'mecanicos', 'pecas', 'obs', 'concluido', 'qtdcomprada', 'qtdutilizada',
    ]) form[field] = item[field] == null ? '' : String(item[field]);
    for (const field of ['maodeobra', 'valorpecas', 'valor']) form[field] = decimalValue(item[field]);
    form.datadoservico = dateOnly(item.datadoservico);
    form.proximoservico = dateOnly(item.proximoservico);
  } catch (err) { error.value = err.message; }
  finally { loading.value = false; }
});

async function save() {
  error.value = '';
  if (!form.codigoveiculo) { error.value = 'Selecione o veículo.'; return; }
  if (form.concluido && !['S', 'N'].includes(form.concluido)) { error.value = 'Selecione uma situação válida.'; return; }
  saving.value = true;
  try {
    const payload = { ...form, codigoveiculo: Number(form.codigoveiculo) };
    delete payload.produto;
    payload.produto = form.produto || null;
    if (editing.value) await servicosApi.update(originalId.value, payload);
    else await servicosApi.create(payload);
    router.push('/operacional/servicos');
  } catch (err) { error.value = err.message; }
  finally { saving.value = false; }
}
</script>

<template>
  <div class="page-heading">
    <div><div class="eyebrow">MANUTENÇÃO DA FROTA / SERVIÇOS</div><h1>{{ editing ? `Editar serviço · ${originalId}` : 'Novo serviço' }}</h1><p>Registre a manutenção realizada e, se necessário, programe a próxima.</p></div>
    <button class="btn btn-secondary" @click="router.push('/operacional/servicos')"><ArrowLeft :size="17"/> Voltar à lista</button>
  </div>
  <div v-if="error" class="alert alert-error">{{ error }}</div>
  <div v-if="loading" class="panel loading-panel">Carregando dados do serviço...</div>
  <form v-else class="panel student-form" @submit.prevent="save">
    <section class="form-section">
      <h2><Wrench :size="16"/> Veículo e datas</h2>
      <div class="form-grid">
        <div class="form-field"><label for="veiculo">Veículo <span>*</span></label><select id="veiculo" v-model="form.codigoveiculo" required><option value="">Selecione o veículo</option><option v-for="v in vehicles" :key="v.codigo" :value="String(v.codigo)">{{ v.codigo }} — {{ v.nome || 'Sem nome' }}</option></select></div>
        <div class="form-field"><label for="datadoservico">Data do serviço</label><input id="datadoservico" v-model="form.datadoservico" type="date"/></div>
        <div class="form-field"><label for="proximoservico">Próximo serviço</label><input id="proximoservico" v-model="form.proximoservico" type="date"/></div>
        <div class="form-field"><label for="kmdoservico">Km do serviço</label><input id="kmdoservico" v-model="form.kmdoservico" type="number" step="1"/></div>
        <div class="form-field"><label for="kmproximoservico">Km do próximo serviço</label><input id="kmproximoservico" v-model="form.kmproximoservico" type="number" step="1"/></div>
      </div>
    </section>

    <section class="form-section">
      <h2>Dados da execução</h2>
      <div class="form-grid">
        <div class="form-field"><label for="localdoservico">Local de execução do serviço</label><input id="localdoservico" v-model="form.localdoservico" maxlength="40"/></div>
        <div class="form-field"><label for="localdacompra">Local da compra</label><input id="localdacompra" v-model="form.localdacompra" maxlength="40"/></div>
        <div class="form-field"><label for="fornecedor">Fornecedor</label><input id="fornecedor" v-model="form.fornecedor" maxlength="40"/></div>
        <div class="form-field"><label for="referencia">Referência</label><input id="referencia" v-model="form.referencia" maxlength="20"/></div>
        <div class="form-field"><label for="mecanicos">Mecânicos participantes</label><input id="mecanicos" v-model="form.mecanicos" maxlength="100"/></div>
        <div class="form-field"><label for="concluido">Situação</label><select id="concluido" v-model="form.concluido"><option value="N">Pendente</option><option value="S">Concluído</option></select></div>
      </div>
    </section>

    <section class="form-section">
      <h2><Package :size="16"/> Custos e peças</h2>
      <div class="form-grid">
        <div class="form-field"><label for="maodeobra">Mão de obra (R$)</label><input id="maodeobra" v-model="form.maodeobra" type="number" min="0" step="0.01"/></div>
        <div class="form-field"><label for="valorpecas">Valor das peças (R$)</label><input id="valorpecas" v-model="form.valorpecas" type="number" min="0" step="0.01"/></div>
        <div class="form-field"><label for="valor">Valor total (R$)</label><input id="valor" v-model="form.valor" type="number" min="0" step="0.01"/></div>
        <div class="form-field"><label for="qtdcomprada">Quantidade comprada</label><input id="qtdcomprada" v-model="form.qtdcomprada" type="number" min="0" step="0.01"/></div>
        <div class="form-field"><label for="qtdutilizada">Quantidade utilizada</label><input id="qtdutilizada" v-model="form.qtdutilizada" type="number" min="0" step="0.01"/></div>
        <div class="form-field"><label for="produto">Adicionar produto do cadastro</label><select id="produto" v-model="form.produto"><option value="">Não adicionar produto nesta gravação</option><option v-for="p in products" :key="p.codigo" :value="String(p.codigo)">{{ p.codigo }} · {{ p.nome }}{{ p.referencia ? ` · REF-${p.referencia}` : '' }}</option></select></div>
        <div class="form-field form-field-wide"><label for="pecas">Peças utilizadas</label><textarea id="pecas" v-model="form.pecas" rows="4" maxlength="1000"/></div>
      </div>
      <p class="form-help">Ao selecionar um produto do cadastro, o sistema acrescenta nome, referência e valor ao campo Peças utilizadas, conforme o comportamento do Django. A inclusão não altera automaticamente o estoque.</p>
    </section>

    <section class="form-section">
      <h2>Observações</h2>
      <div class="form-field"><label for="obs">Observações</label><textarea id="obs" v-model="form.obs" rows="3" maxlength="500"/></div>
    </section>
    <div class="form-actions"><button class="btn btn-secondary" type="button" @click="router.push('/operacional/servicos')">Cancelar</button><button class="btn btn-primary" type="submit" :disabled="saving"><Save :size="16"/> {{ saving ? 'Gravando...' : 'Gravar serviço' }}</button></div>
  </form>
</template>
