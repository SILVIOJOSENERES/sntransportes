<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ArrowLeft, Save } from 'lucide-vue-next';
import { alunosApi } from '../../services/api.js';

const route = useRoute();
const router = useRouter();
const editing = computed(() => Boolean(route.params.codigo));
const originalCode = computed(() => route.params.codigo ? Number(route.params.codigo) : null);
const loading = ref(false);
const saving = ref(false);
const error = ref('');
const escolas = ref([]);
const veiculos = ref([]);
const form = reactive({
  codigo: '', nome: '', rua: '', complemento: '', bairro: '', cidade: '', uf: '', cep: '',
  fone1: '', fone2: '', celular: '', email: '', nascimento: '', cpf: '', rg: '',
  painome: '', pacpf: '', maenome: '', maecpf: '', situacao: '', valor: '',
  diadevencimento: '', serie: '', periodo: '', turno: '', aluno2: '', serie2: '',
  nascimento2: '', diadevencimento2: '', aluno3: '', serie3: '', nascimento3: '',
  diadevencimento3: '', escolacodigo: '', veiculocodigo: '', obs: '',
});
const days = Array.from({ length: 30 }, (_, i) => String(i + 1).padStart(2, '0'));
const groups = [
  { title: 'Identificação e endereço', fields: [
    ['codigo','Código','number'], ['nome','Nome do aluno','text','wide'], ['rua','Rua','text','wide'], ['complemento','Complemento'], ['bairro','Bairro'], ['cidade','Cidade'], ['uf','UF'], ['cep','CEP'], ['fone1','Telefone 1'], ['fone2','Telefone 2'], ['celular','Celular'], ['email','E-mail','email','wide'], ['nascimento','Nascimento','date'], ['cpf','CPF'], ['rg','RG'],
  ]},
  { title: 'Responsáveis', fields: [['painome','Nome do pai'],['pacpf','CPF do pai'],['maenome','Nome da mãe'],['maecpf','CPF da mãe']] },
  { title: 'Informações escolares e transporte', fields: [['situacao','Situação','select'],['serie','Série'],['periodo','Período'],['turno','Turno'],['valor','Valor mensal','number'],['diadevencimento','Dia de vencimento','day'],['escolacodigo','Escola','school','wide'],['veiculocodigo','Veículo','vehicle','wide']] },
  { title: 'Outros alunos vinculados ao cadastro', fields: [['aluno2','Segundo aluno'],['serie2','Série do segundo aluno'],['nascimento2','Nascimento do segundo aluno','date'],['diadevencimento2','Vencimento do segundo aluno','day'],['aluno3','Terceiro aluno'],['serie3','Série do terceiro aluno'],['nascimento3','Nascimento do terceiro aluno','date'],['diadevencimento3','Vencimento do terceiro aluno','day']] },
];
const dateValue = (value) => value ? String(value).slice(0,10) : '';

onMounted(async () => {
  loading.value = true; error.value = '';
  try {
    const options = await alunosApi.options(); escolas.value = options.escolas; veiculos.value = options.veiculos;
    if (editing.value) {
      const data = await alunosApi.get(originalCode.value);
      for (const key of Object.keys(form)) {
        if (key in data) form[key] = dateFields.includes(key) ? dateValue(data[key]) : (data[key] ?? '');
      }
    }
  } catch (err) { error.value = err.message; }
  finally { loading.value = false; }
});
const dateFields = ['nascimento','nascimento2','nascimento3'];
function fieldValue(field) { return form[field] ?? ''; }
async function save() {
  error.value = '';
  if (!String(form.codigo).trim() || !String(form.nome).trim()) { error.value = 'Código e nome do aluno são obrigatórios.'; return; }
  saving.value = true;
  try {
    const payload = { ...form, codigo: Number(form.codigo), escolacodigo: form.escolacodigo || null, veiculocodigo: form.veiculocodigo || null };
    if (editing.value) await alunosApi.update(originalCode.value, payload); else await alunosApi.create(payload);
    router.push('/cadastros/alunos');
  } catch (err) { error.value = err.message; }
  finally { saving.value = false; }
}
</script>

<template>
  <div class="page-heading"><div><div class="eyebrow">CADASTROS / ALUNOS</div><h1>{{ editing ? `Editar aluno · ${originalCode}` : 'Novo aluno' }}</h1><p>Preencha os dados conforme o cadastro legado do TRANSPORTE.</p></div><button class="btn btn-secondary" @click="router.push('/cadastros/alunos')"><ArrowLeft :size="17"/> Voltar à lista</button></div>
  <div v-if="error" class="alert alert-error">{{ error }}</div>
  <div v-if="loading" class="panel loading-panel">Carregando cadastro...</div>
  <form v-else class="panel student-form" @submit.prevent="save">
    <section v-for="group in groups" :key="group.title" class="form-section"><h2>{{ group.title }}</h2><div class="form-grid">
      <div v-for="field in group.fields" :key="field[0]" class="form-field" :class="{ 'span-2': field[3]==='wide' }"><label :for="field[0]">{{ field[1] }}<span v-if="['codigo','nome'].includes(field[0])"> *</span></label>
        <input v-if="!['select','day','school','vehicle'].includes(field[2])" :id="field[0]" v-model="form[field[0]]" :type="field[2] || 'text'" :step="field[2]==='number' && field[0]==='valor' ? '0.01' : undefined" :required="['codigo','nome'].includes(field[0])" :maxlength="field[0]==='uf' ? 2 : undefined" :placeholder="field[0]==='uf' ? 'Ex.: PE' : ''"/>
        <select v-else-if="field[2]==='select'" :id="field[0]" v-model="form[field[0]]"><option value="">Selecione</option><option value="ATIVO">Ativo</option><option value="INATIVO">Inativo</option></select>
        <select v-else-if="field[2]==='day'" :id="field[0]" v-model="form[field[0]]"><option value="">Selecione</option><option v-for="day in days" :key="day" :value="day">{{ day }}</option></select>
        <select v-else-if="field[2]==='school'" :id="field[0]" v-model="form.escolacodigo"><option value="">Selecione uma escola</option><option v-for="school in escolas" :key="school.codigo" :value="school.codigo">{{ school.codigo }} — {{ school.nome }}</option></select>
        <select v-else :id="field[0]" v-model="form.veiculocodigo"><option value="">Selecione um veículo</option><option v-for="vehicle in veiculos" :key="vehicle.codigo" :value="vehicle.codigo">{{ vehicle.codigo }} — {{ vehicle.nome }}</option></select>
      </div>
    </div></section>
    <section class="form-section"><h2>Observações</h2><textarea v-model="form.obs" rows="4" maxlength="1000" placeholder="Informações adicionais sobre o aluno..."></textarea></section>
    <div class="form-actions"><button type="button" class="btn btn-secondary" @click="router.push('/cadastros/alunos')">Cancelar</button><button type="submit" class="btn btn-primary" :disabled="saving"><Save :size="17"/> {{ saving ? 'Salvando...' : 'Salvar cadastro' }}</button></div>
  </form>
</template>
