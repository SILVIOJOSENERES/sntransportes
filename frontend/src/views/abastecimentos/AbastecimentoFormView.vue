<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ArrowLeft, Save, Fuel } from 'lucide-vue-next';
import { abastecimentosApi } from '../../services/api.js';

const route = useRoute();
const router = useRouter();
const editing = computed(() => route.params.id !== undefined);
const originalId = computed(() => route.params.id ? String(route.params.id) : null);
const loading = ref(false);
const saving = ref(false);
const error = ref('');
const vehicles = ref([]);
const form = reactive({
  data: '', codigoveiculo: '', kminicial: '', kmfinal: '', qtdlitro: '',
  valortotal: '', fornecedor: '', motorista: '',
});
const kmDriven = computed(() => {
  if (form.kminicial === '' || form.kmfinal === '') return '—';
  const start = Number(form.kminicial); const end = Number(form.kmfinal);
  return Number.isFinite(start) && Number.isFinite(end) ? String(end - start) : '—';
});
const pricePerLiter = computed(() => {
  const liters = Number(String(form.qtdlitro || '').replace(',', '.'));
  const total = Number(String(form.valortotal || '').replace(',', '.'));
  if (!Number.isFinite(liters) || liters <= 0 || !Number.isFinite(total)) return '—';
  return (total / liters).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
});
function dateOnly(value) { return value ? String(value).slice(0, 10) : ''; }

async function refreshSuggestedKm(code) {
  if (editing.value || !code) return;
  try {
    const result = await abastecimentosApi.options(code);
    if ((form.kminicial === '' || form.kminicial == null) && result.suggestedKm !== null && result.suggestedKm !== undefined) form.kminicial = String(result.suggestedKm);
  } catch (err) { error.value = err.message; }
}
watch(() => form.codigoveiculo, (next, previous) => {
  if (next && next !== previous) refreshSuggestedKm(next);
});

onMounted(async () => {
  loading.value = true;
  try {
    const [options, defaults] = await Promise.all([abastecimentosApi.options(), abastecimentosApi.defaults()]);
    vehicles.value = options.veiculos;
    form.data = defaults.data;
    if (!editing.value) return;
    const item = await abastecimentosApi.get(originalId.value);
    for (const field of ['codigoveiculo', 'kminicial', 'kmfinal', 'qtdlitro', 'valortotal', 'fornecedor', 'motorista']) {
      form[field] = item[field] == null ? '' : String(item[field]);
    }
    form.data = dateOnly(item.data);
  } catch (err) { error.value = err.message; }
  finally { loading.value = false; }
});

async function save() {
  error.value = '';
  if (!form.data) { error.value = 'Informe a data do abastecimento.'; return; }
  if (!form.codigoveiculo) { error.value = 'Selecione o veículo.'; return; }
  if (form.kmfinal === '') { error.value = 'Informe a quilometragem atual.'; return; }
  if (form.qtdlitro === '') { error.value = 'Informe a quantidade de litros.'; return; }
  if (form.valortotal === '') { error.value = 'Informe o valor total.'; return; }
  saving.value = true;
  try {
    const payload = {
      ...form,
      codigoveiculo: Number(form.codigoveiculo),
      kminicial: form.kminicial === '' ? null : Number(form.kminicial),
      kmfinal: Number(form.kmfinal),
    };
    if (editing.value) await abastecimentosApi.update(originalId.value, payload);
    else await abastecimentosApi.create(payload);
    router.push('/operacional/abastecimentos');
  } catch (err) { error.value = err.message; }
  finally { saving.value = false; }
}
</script>

<template>
  <div class="page-heading">
    <div><div class="eyebrow">CONTROLE DE FROTA / ABASTECIMENTOS</div><h1>{{ editing ? `Editar abastecimento · ${originalId}` : 'Novo abastecimento' }}</h1><p>Quilometragem percorrida e valor por litro são calculados automaticamente.</p></div>
    <button class="btn btn-secondary" @click="router.push('/operacional/abastecimentos')"><ArrowLeft :size="17"/> Voltar à lista</button>
  </div>
  <div v-if="error" class="alert alert-error">{{ error }}</div>
  <div v-if="loading" class="panel loading-panel">Carregando dados do abastecimento...</div>
  <form v-else class="panel student-form" @submit.prevent="save">
    <section class="form-section">
      <h2><Fuel :size="16"/> Dados do abastecimento</h2>
      <div class="form-grid">
        <div class="form-field"><label for="data">Data <span>*</span></label><input id="data" v-model="form.data" type="date" required/></div>
        <div class="form-field"><label for="veiculo">Veículo <span>*</span></label><select id="veiculo" v-model="form.codigoveiculo" required><option value="">Selecione um veículo</option><option v-for="v in vehicles" :key="v.codigo" :value="String(v.codigo)">{{ v.codigo }} — {{ v.nome || 'Sem nome' }}</option></select></div>
        <div class="form-field"><label for="motorista">Motorista</label><input id="motorista" v-model="form.motorista" maxlength="20" type="text" placeholder="Nome do motorista"/></div>
        <div class="form-field"><label for="fornecedor">Fornecedor</label><input id="fornecedor" v-model="form.fornecedor" maxlength="40" type="text"/></div>
      </div>
    </section>
    <section class="form-section">
      <h2>Quilometragem</h2>
      <div class="form-grid">
        <div class="form-field"><label for="kminicial">Km anterior</label><input id="kminicial" v-model="form.kminicial" type="number" step="1"/></div>
        <div class="form-field"><label for="kmfinal">Km atual <span>*</span></label><input id="kmfinal" v-model="form.kmfinal" type="number" step="1" required/></div>
        <div class="form-field"><label>Km percorrido (calculado)</label><input :value="kmDriven" type="text" readonly/></div>
      </div>
      <p class="form-help">Ao selecionar um veículo, o sistema sugere o maior KM final já registrado para ele. Confira a quilometragem antes de gravar. Se o campo Km anterior ficar vazio, o sistema utiliza essa referência automaticamente.</p>
    </section>
    <section class="form-section">
      <h2>Consumo e valores</h2>
      <div class="form-grid">
        <div class="form-field"><label for="qtdlitro">Quantidade de litros <span>*</span></label><input id="qtdlitro" v-model="form.qtdlitro" type="number" step="0.01" required inputmode="decimal"/></div>
        <div class="form-field"><label for="valortotal">Valor total (R$) <span>*</span></label><input id="valortotal" v-model="form.valortotal" type="number" step="0.01" required inputmode="decimal"/></div>
        <div class="form-field"><label>Valor por litro (calculado)</label><input :value="pricePerLiter === '—' ? '—' : `R$ ${pricePerLiter}`" type="text" readonly/></div>
      </div>
      <p class="form-help">O valor por litro é calculado automaticamente pela divisão do valor total pela quantidade de litros, com duas casas decimais.</p>
    </section>
    <div class="form-actions"><button class="btn btn-secondary" type="button" @click="router.push('/operacional/abastecimentos')">Cancelar</button><button class="btn btn-primary" type="submit" :disabled="saving"><Save :size="16"/> {{ saving ? 'Salvando...' : 'Gravar abastecimento' }}</button></div>
  </form>
</template>
