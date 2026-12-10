<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ArrowLeft, Save } from 'lucide-vue-next';
import { contasPagarApi, credoresApi } from '../../services/api.js';

const route = useRoute();
const router = useRouter();
const conta = Number(route.params.conta);
const id = computed(() => route.params.id ? String(route.params.id) : null);
const editing = computed(() => Boolean(id.value));
const loading = ref(false);
const saving = ref(false);
const error = ref('');
const credor = ref(null);
const form = reactive({
  documento: '', referencia: '', vencimento: '', pagamento: '', valorreal: '', valorpago: '',
});
const fields = [
  { key: 'conta', label: 'Conta', type: 'text', readonly: true },
  { key: 'descricao', label: 'Descrição', type: 'text', readonly: true },
  { key: 'documento', label: 'Documento', max: 15 },
  { key: 'referencia', label: 'Referência', max: 30 },
  { key: 'vencimento', label: 'Vencimento', type: 'date' },
  { key: 'pagamento', label: 'Pagamento', type: 'date' },
  { key: 'valorreal', label: 'Valor real', type: 'number', money: true },
  { key: 'valorpago', label: 'Valor pago', type: 'number', money: true },
];
function dateInput(value) { return value ? String(value).slice(0, 10) : ''; }
function formatMoneyInput(value) {
  const raw = String(value ?? '').trim().replace(/[^\d.,]/g, '');
  if (!raw) return '';
  const commaIndex = raw.lastIndexOf(',');
  const dotCount = (raw.match(/\./g) || []).length;
  const dotIndex = raw.lastIndexOf('.');
  let whole;
  let fraction;
  if (commaIndex >= 0) {
    whole = raw.slice(0, commaIndex).replace(/\D/g, '');
    fraction = raw.slice(commaIndex + 1).replace(/\D/g, '');
  } else if (dotCount === 1 && raw.length - dotIndex - 1 <= 2) {
    whole = raw.slice(0, dotIndex).replace(/\D/g, '');
    fraction = raw.slice(dotIndex + 1).replace(/\D/g, '');
  } else {
    whole = raw.replace(/\D/g, '');
    fraction = '';
  }
  whole = (whole || '0').replace(/^0+(?=\d)/, '');
  fraction = fraction.slice(0, 2).padEnd(2, '0');
  const groupedWhole = whole.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${groupedWhole},${fraction}`;
}
function moneyPayload(value) {
  const formatted = formatMoneyInput(value);
  return formatted ? formatted.replace(/\./g, '').replace(',', '.') : null;
}

onMounted(async () => {
  loading.value = true;
  error.value = '';
  try {
    credor.value = await credoresApi.get(conta);
    if (editing.value) {
      const title = await contasPagarApi.get(id.value);
      if (Number(title.conta) !== conta) throw new Error('Este título não pertence ao credor selecionado.');
      for (const key of Object.keys(form)) {
        form[key] = ['vencimento', 'pagamento'].includes(key)
          ? dateInput(title[key])
          : ['valorreal', 'valorpago'].includes(key)
            ? formatMoneyInput(title[key])
            : (title[key] ?? '');
      }
    }
  } catch (err) { error.value = err.message; }
  finally { loading.value = false; }
});

function navigateFields(event) {
  if (!['Enter', 'Escape'].includes(event.key) || !event.target.matches('input, select')) return;
  const inputs = [...event.currentTarget.querySelectorAll('input:not([type="hidden"]):not([disabled]), select:not([disabled])')];
  const next = inputs[inputs.indexOf(event.target) + (event.key === 'Enter' ? 1 : -1)];
  event.preventDefault();
  next?.focus();
}

async function save() {
  if (!credor.value) return;
  error.value = '';
  saving.value = true;
  try {
    const payload = {
      ...form,
      valorreal: moneyPayload(form.valorreal),
      valorpago: moneyPayload(form.valorpago),
    };
    if (editing.value) await contasPagarApi.update(id.value, payload);
    else await contasPagarApi.create(conta, payload);
    router.push(`/financeiro/credores/${conta}/titulos`);
  } catch (err) { error.value = err.message; }
  finally { saving.value = false; }
}
</script>

<template>
  <div class="creditor-title-form">
    <div class="page-heading">
      <div><div class="eyebrow">CADASTROS / CREDORES / TÍTULOS</div><h1>{{ editing ? `Alterar título · ${id}` : 'Incluir título' }}</h1><p v-if="credor">Credor {{ credor.conta }} · {{ credor.descricao }}</p></div>
      <button class="btn btn-secondary" @click="router.push(`/financeiro/credores/${conta}/titulos`)"><ArrowLeft :size="17"/> Voltar aos títulos</button>
    </div>
    <div v-if="error" class="alert alert-error">{{ error }}</div>
    <div v-if="loading" class="panel loading-panel">Carregando título...</div>
    <form v-else class="panel student-form creditor-title-form-card" @submit.prevent="save" @keydown="navigateFields">
      <section class="form-section">
        <h2>Dados do título</h2>
        <div class="form-grid title-form-grid">
          <div v-for="field in fields" :key="field.key" class="form-field">
            <label :for="field.key">{{ field.label }}</label>
            <input v-if="field.readonly" :id="field.key" :value="field.key === 'conta' ? credor?.conta ?? '' : credor?.descricao ?? ''" readonly/>
            <input v-else :id="field.key" v-model="form[field.key]" :type="field.money ? 'text' : field.type || 'text'" :inputmode="field.money ? 'decimal' : undefined" :maxlength="field.max" @blur="field.money && (form[field.key] = formatMoneyInput(form[field.key]))"/>
          </div>
        </div>
      </section>
      <p class="form-help" style="padding: 0 22px">Conta e descrição vêm do cadastro do credor e não podem ser alteradas. Os demais campos são opcionais.</p>
      <div class="form-actions"><button class="btn btn-secondary" type="button" @click="router.push(`/financeiro/credores/${conta}/titulos`)">Cancelar</button><button class="btn btn-primary" type="submit" :disabled="saving || !credor"><Save :size="16"/> {{ saving ? 'Salvando...' : 'Salvar título' }}</button></div>
    </form>
  </div>
</template>

<style scoped>
.creditor-title-form .page-heading h1{font-size:30px}
.creditor-title-form .page-heading p{font-size:15px}
.creditor-title-form-card .form-section h2{font-size:18px}
.title-form-grid{grid-template-columns:repeat(4,minmax(0,1fr))}
.creditor-title-form .title-form-grid .form-field label{font-size:14px}
.creditor-title-form .title-form-grid .form-field input{min-height:46px;padding:10px 12px;font-size:15px}
.creditor-title-form-card .form-help{font-size:14px}
.creditor-title-form-card .form-actions .btn{min-height:44px;padding:10px 16px;font-size:14px}
@media(max-width:900px){.title-form-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:520px){
  .title-form-grid{grid-template-columns:1fr}
  .creditor-title-form .page-heading h1{font-size:26px}
}
</style>
