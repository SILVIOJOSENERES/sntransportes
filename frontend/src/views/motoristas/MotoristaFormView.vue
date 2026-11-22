<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ArrowLeft, Save } from 'lucide-vue-next';
import { motoristasApi } from '../../services/api.js';

const route = useRoute();
const router = useRouter();
const editing = computed(() => Boolean(route.params.id));
const originalId = computed(() => route.params.id ? Number(route.params.id) : null);
const loading = ref(false);
const saving = ref(false);
const error = ref('');
const form = reactive({ nome: '', rg: '', cpf: '', telefone: '', rua: '', bairro: '', cidade: '', fones: '', observacao: '' });
const groups = [
  { title: 'Identificação', fields: [
    ['nome', 'Nome', 40, 'wide'], ['rg', 'RG', 20], ['cpf', 'CPF', 14],
  ]},
  { title: 'Contato e endereço', fields: [
    ['telefone', 'Telefone', 20], ['fones', 'Fones adicionais', 100, 'wide'],
    ['rua', 'Rua', 100, 'wide'], ['bairro', 'Bairro', 60], ['cidade', 'Cidade', 60],
  ]},
];

onMounted(async () => {
  if (!editing.value) return;
  loading.value = true;
  try {
    const data = await motoristasApi.get(originalId.value);
    for (const key of Object.keys(form)) form[key] = data[key] ?? '';
  } catch (err) { error.value = err.message; }
  finally { loading.value = false; }
});

async function save() {
  error.value = '';
  if (!String(form.nome).trim()) {
    error.value = 'O nome do motorista é obrigatório.';
    return;
  }
  saving.value = true;
  try {
    const payload = { ...form, nome: form.nome.trim().toUpperCase(), cpf: form.cpf.trim() };
    if (editing.value) await motoristasApi.update(originalId.value, payload);
    else await motoristasApi.create(payload);
    router.push('/cadastros/motoristas');
  } catch (err) { error.value = err.message; }
  finally { saving.value = false; }
}
</script>

<template>
  <div class="page-heading">
    <div><div class="eyebrow">CADASTROS / MOTORISTAS</div><h1>{{ editing ? `Editar motorista · ${originalId}` : 'Novo motorista' }}</h1><p>Preencha os dados pessoais e de contato do motorista.</p></div>
    <button class="btn btn-secondary" @click="router.push('/cadastros/motoristas')"><ArrowLeft :size="17"/> Voltar à lista</button>
  </div>
  <div v-if="error" class="alert alert-error">{{ error }}</div>
  <div v-if="loading" class="panel loading-panel">Carregando cadastro...</div>
  <form v-else class="panel student-form" @submit.prevent="save">
    <section v-for="group in groups" :key="group.title" class="form-section">
      <h2>{{ group.title }}</h2>
      <div class="form-grid">
        <div v-for="field in group.fields" :key="field[0]" class="form-field" :class="{ 'span-2': field[3] === 'wide' }">
          <label :for="field[0]">{{ field[1] }}<span v-if="field[0] === 'nome'"> *</span></label>
          <input :id="field[0]" v-model="form[field[0]]" type="text" :maxlength="field[2]" :required="field[0] === 'nome'" :autocomplete="field[0] === 'nome' ? 'off' : 'on'" :style="field[0] === 'nome' ? 'text-transform:uppercase' : undefined"/>
        </div>
      </div>
    </section>
    <section class="form-section">
      <h2>Observações</h2>
      <div class="form-field"><label for="observacao">Observação</label><textarea id="observacao" v-model="form.observacao" rows="4"></textarea></div>
    </section>
    <div class="form-actions"><button class="btn btn-secondary" type="button" @click="router.push('/cadastros/motoristas')">Cancelar</button><button class="btn btn-primary" type="submit" :disabled="saving"><Save :size="16"/> {{ saving ? 'Salvando...' : 'Salvar motorista' }}</button></div>
  </form>
</template>
