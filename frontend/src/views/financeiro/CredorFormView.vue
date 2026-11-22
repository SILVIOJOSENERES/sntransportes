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
  conta: '', descricao: '', razaosocial: '', rua: '', bairro: '', cidade: '', uf: '',
  cep: '', fone: '', fax: '', celular: '', email: '', contato: '', site: '',
});
const sections = [
  { title: 'Identificação', fields: [
    ['conta', 'Código', 'number', 10], ['descricao', 'Nome', 'text', 40], ['razaosocial', 'Razão social', 'text', 40],
  ]},
  { title: 'Endereço', fields: [
    ['rua', 'Rua', 'text', 60], ['bairro', 'Bairro', 'text', 30], ['cidade', 'Cidade', 'text', 30],
    ['uf', 'UF', 'text', 2], ['cep', 'CEP', 'text', 10],
  ]},
  { title: 'Contato', fields: [
    ['fone', 'Telefone', 'text', 14], ['fax', 'Fax', 'text', 14], ['celular', 'Celular', 'text', 14],
    ['email', 'E-mail', 'text', 60], ['contato', 'Contato', 'text', 30], ['site', 'Site', 'text', 60],
  ]},
];

onMounted(async () => {
  loading.value = true;
  error.value = '';
  try {
    if (editing.value) {
      const data = await credoresApi.get(originalConta.value);
      for (const key of Object.keys(form)) form[key] = data[key] ?? '';
    } else {
      const result = await credoresApi.nextCode();
      form.conta = result.conta;
    }
  } catch (err) { error.value = err.message; }
  finally { loading.value = false; }
});

async function save() {
  error.value = '';
  if (!String(form.conta).trim() || !String(form.descricao).trim()) {
    error.value = 'Código e nome são obrigatórios.';
    return;
  }
  saving.value = true;
  try {
    const payload = { ...form, conta: Number(form.conta) };
    if (editing.value) await credoresApi.update(originalConta.value, payload);
    else await credoresApi.create(payload);
    router.push('/financeiro/credores');
  } catch (err) { error.value = err.message; }
  finally { saving.value = false; }
}
</script>

<template>
  <div class="page-heading">
    <div><div class="eyebrow">FINANCEIRO / CREDORES</div><h1>{{ editing ? `Editar credor · ${originalConta}` : 'Novo credor' }}</h1><p>Dados cadastrais do credor, conforme o formulário original do Django.</p></div>
    <button class="btn btn-secondary" @click="router.push('/financeiro/credores')"><ArrowLeft :size="17"/> Voltar à lista</button>
  </div>
  <div v-if="error" class="alert alert-error">{{ error }}</div>
  <div v-if="loading" class="panel loading-panel">Carregando cadastro...</div>
  <form v-else class="panel student-form" @submit.prevent="save">
    <section v-for="section in sections" :key="section.title" class="form-section">
      <h2>{{ section.title }}</h2>
      <div class="form-grid">
        <div v-for="field in section.fields" :key="field[0]" class="form-field" :class="{ 'span-2': ['descricao','razaosocial','rua','email','site'].includes(field[0]) }">
          <label :for="field[0]">{{ field[1] }}<span v-if="['conta','descricao'].includes(field[0])"> *</span></label>
          <input :id="field[0]" v-model="form[field[0]]" :type="field[2]" :maxlength="field[3]" :min="field[0]==='conta' ? 1 : undefined" :required="['conta','descricao'].includes(field[0])" :inputmode="field[0]==='conta' ? 'numeric' : undefined"/>
        </div>
      </div>
    </section>
    <p class="form-help" style="padding: 0 22px">Somente Código e Nome são obrigatórios no formulário Django. Os demais campos são opcionais.</p>
    <div class="form-actions"><button class="btn btn-secondary" type="button" @click="router.push('/financeiro/credores')">Cancelar</button><button class="btn btn-primary" type="submit" :disabled="saving"><Save :size="16"/> {{ saving ? 'Salvando...' : 'Salvar credor' }}</button></div>
  </form>
</template>
