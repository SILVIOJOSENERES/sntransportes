<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ArrowLeft, Save } from 'lucide-vue-next';
import { credoresApi } from '../../services/api.js';

const route = useRoute();
const router = useRouter();
const editing = computed(() => Boolean(route.params.conta));
const originalConta = computed(() => route.params.conta ? Number(route.params.conta) : null);
const loading = ref(false);
const saving = ref(false);
const error = ref('');
const form = reactive({
  conta: '', descricao: '', razaosocial: '', rua: '', bairro: '', cidade: '', uf: 'PE',
  cep: '', fone: '', fax: '', celular: '', contato: '', email: '', site: '',
});
const states = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];
const rows = [
  { class: 'row-identification', fields: [
    { key: 'conta', label: 'Conta', type: 'number', max: 10 },
    { key: 'descricao', label: 'Descrição', max: 40, required: true },
    { key: 'razaosocial', label: 'Razão social', max: 40 },
  ]},
  { class: 'row-address', fields: [
    { key: 'rua', label: 'Rua', max: 60 },
    { key: 'bairro', label: 'Bairro', max: 30 },
    { key: 'cidade', label: 'Cidade', max: 30 },
    { key: 'uf', label: 'UF' },
    { key: 'cep', label: 'CEP', max: 10 },
  ]},
  { class: 'row-contact', fields: [
    { key: 'fone', label: 'Fone', max: 14 },
    { key: 'fax', label: 'Fax', max: 14 },
    { key: 'celular', label: 'Celular', max: 14 },
    { key: 'contato', label: 'Contato', max: 30 },
  ]},
  { class: 'row-online', fields: [
    { key: 'email', label: 'E-mail', max: 60 },
    { key: 'site', label: 'Site', max: 60 },
  ]},
];

onMounted(async () => {
  loading.value = true;
  error.value = '';
  try {
    if (editing.value) {
      const data = await credoresApi.get(originalConta.value);
      for (const key of Object.keys(form)) {
        form[key] = key === 'uf' && !data[key] ? 'PE' : (data[key] ?? '');
      }
    } else {
      const result = await credoresApi.nextCode();
      form.conta = result.conta;
    }
  } catch (err) { error.value = err.message; }
  finally { loading.value = false; }
});

function navigateFields(event) {
  if (!['Enter', 'Escape'].includes(event.key) || !event.target.matches('input, select')) return;
  const fields = [...event.currentTarget.querySelectorAll('input:not([type="hidden"]):not([disabled]), select:not([disabled])')];
  const index = fields.indexOf(event.target);
  const destination = fields[index + (event.key === 'Enter' ? 1 : -1)];
  event.preventDefault();
  destination?.focus();
}

async function save() {
  error.value = '';
  if (!String(form.conta).trim() || !String(form.descricao).trim()) {
    error.value = 'Conta e descrição são obrigatórias.';
    return;
  }
  saving.value = true;
  try {
    const payload = { ...form, conta: Number(form.conta) };
    if (editing.value) await credoresApi.update(originalConta.value, payload);
    else await credoresApi.create(payload);
    router.push('/cadastros/credores');
  } catch (err) { error.value = err.message; }
  finally { saving.value = false; }
}
</script>

<template>
  <div class="page-heading">
    <div><div class="eyebrow">CADASTROS / CREDORES</div><h1>{{ editing ? `Editar credor · ${originalConta}` : 'Novo credor' }}</h1><p>Dados cadastrais do credor no plano de contas.</p></div>
    <button class="btn btn-secondary" @click="router.push('/cadastros/credores')"><ArrowLeft :size="17"/> Voltar à lista</button>
  </div>
  <div v-if="error" class="alert alert-error">{{ error }}</div>
  <div v-if="loading" class="panel loading-panel">Carregando cadastro...</div>
  <form v-else class="panel student-form credor-form" @submit.prevent="save" @keydown="navigateFields">
    <section class="form-section"><h2>Dados do credor</h2>
      <div v-for="row in rows" :key="row.class" class="form-grid student-grid" :class="row.class">
        <div v-for="field in row.fields" :key="field.key" class="form-field">
          <label :for="field.key">{{ field.label }}<span v-if="field.required"> *</span></label>
          <select v-if="field.key === 'uf'" :id="field.key" v-model="form.uf">
            <option v-for="state in states" :key="state" :value="state">{{ state }}</option>
          </select>
          <input v-else :id="field.key" v-model="form[field.key]" :type="field.type || 'text'" :maxlength="field.max" :min="field.key === 'conta' ? 1 : undefined" :readonly="field.key === 'conta'" :required="field.required" :inputmode="field.key === 'conta' ? 'numeric' : undefined"/>
        </div>
      </div>
    </section>
    <p class="form-help" style="padding: 0 22px">A conta é gerada sequencialmente e não pode ser alterada. Descrição é obrigatória; os demais campos são opcionais.</p>
    <div class="form-actions"><button class="btn btn-secondary" type="button" @click="router.push('/cadastros/credores')">Cancelar</button><button class="btn btn-primary" type="submit" :disabled="saving || loading"><Save :size="16"/> {{ saving ? 'Salvando...' : 'Salvar credor' }}</button></div>
  </form>
</template>

<style scoped>
.credor-form .row-identification{grid-template-columns:1fr 2fr 2fr}
.credor-form .row-address{grid-template-columns:2fr 1.3fr 1.3fr .6fr 1fr}
.credor-form .row-contact{grid-template-columns:1fr 1fr 1fr 2fr}
.credor-form .row-online{grid-template-columns:1fr 1fr}
.credor-form :deep(.form-section h2){font-size:18px}
.credor-form :deep(.form-field label){font-size:14px}
.credor-form :deep(.form-field input),
.credor-form :deep(.form-field select){min-height:46px;padding:10px 12px;font-size:15px}
.credor-form :deep(.form-help){font-size:14px}
.credor-form :deep(.form-actions .btn){min-height:44px;padding:10px 16px;font-size:14px}
@media(max-width:900px){
  .credor-form .row-identification,
  .credor-form .row-address,
  .credor-form .row-contact,
  .credor-form .row-online{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media(max-width:520px){
  .credor-form .row-identification,
  .credor-form .row-address,
  .credor-form .row-contact,
  .credor-form .row-online{grid-template-columns:1fr}
}
</style>
