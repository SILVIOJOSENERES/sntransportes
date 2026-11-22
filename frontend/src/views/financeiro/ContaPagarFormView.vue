<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ArrowLeft, Save } from 'lucide-vue-next';
import { contasPagarApi, credoresApi } from '../../services/api.js';

const route = useRoute();
const router = useRouter();
const editing = computed(() => Boolean(route.params.id));
const id = computed(() => Number(route.params.id));
const conta = computed(() => Number(route.params.conta));
const loading = ref(false);
const saving = ref(false);
const error = ref('');
const credor = ref(null);
const form = reactive({ documento: '', vencimento: '', pagamento: '', valorreal: '', valorpago: '', referencia: '' });
const fields = [
  ['documento', 'Documento', 'text', 15],
  ['vencimento', 'Vencimento', 'date'],
  ['pagamento', 'Data do pagamento', 'date'],
  ['valorreal', 'A pagar', 'number'],
  ['valorpago', 'Valor pago', 'number'],
  ['referencia', 'Referência', 'text', 30],
];
function dateInput(value) { return value ? String(value).slice(0, 10) : ''; }

onMounted(async () => {
  loading.value = true; error.value = '';
  try {
    if (editing.value) {
      const data = await contasPagarApi.get(id.value);
      credor.value = { conta: data.conta, descricao: data.descricao };
      for (const key of Object.keys(form)) form[key] = key === 'vencimento' || key === 'pagamento' ? dateInput(data[key]) : (data[key] ?? '');
    } else {
      // O cadastro é iniciado a partir do credor, como em conta_pagar_create(conta).
      credor.value = await credoresApi.get(conta.value);
    }
  } catch (err) { error.value = err.message; }
  finally { loading.value = false; }
});

async function save() {
  error.value = '';
  saving.value = true;
  try {
    const payload = { ...form };
    if (editing.value) await contasPagarApi.update(id.value, payload);
    else await contasPagarApi.create(conta.value, payload);
    router.push('/financeiro/contas-a-pagar');
  } catch (err) { error.value = err.message; }
  finally { saving.value = false; }
}
</script>

<template>
  <div class="page-heading">
    <div><div class="eyebrow">FINANCEIRO / CONTAS A PAGAR</div><h1>{{ editing ? `Editar título · ${id}` : 'Novo título a pagar' }}</h1><p v-if="credor">Credor: {{ credor.conta }} — {{ credor.descricao }}</p></div>
    <button class="btn btn-secondary" @click="router.push('/financeiro/contas-a-pagar')"><ArrowLeft :size="17"/> Voltar à lista</button>
  </div>
  <div v-if="error" class="alert alert-error">{{ error }}</div>
  <div v-if="loading" class="panel loading-panel">Carregando título...</div>
  <form v-else class="panel student-form" @submit.prevent="save">
    <section class="form-section"><h2>Dados do título</h2><div class="form-grid">
      <div v-for="field in fields" :key="field[0]" class="form-field" :class="{ 'span-2': field[0] === 'referencia' }">
        <label :for="field[0]">{{ field[1] }}</label>
        <input :id="field[0]" v-model="form[field[0]]" :type="field[2]" :maxlength="field[3] || undefined" :step="field[0].startsWith('valor') ? '0.01' : undefined" :min="field[0].startsWith('valor') ? '0' : undefined"/>
      </div>
    </div></section>
    <p class="form-help" style="padding: 0 22px">Todos os campos deste formulário são opcionais no Django. O credor e sua descrição são definidos automaticamente a partir do cadastro do credor.</p>
    <div class="form-actions"><button class="btn btn-secondary" type="button" @click="router.push('/financeiro/contas-a-pagar')">Cancelar</button><button class="btn btn-primary" type="submit" :disabled="saving || !credor"><Save :size="16"/> {{ saving ? 'Salvando...' : 'Salvar lançamento' }}</button></div>
  </form>
</template>
