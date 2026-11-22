<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ArrowLeft, Save } from 'lucide-vue-next';
import { viagensApi } from '../../services/api.js';

const route = useRoute();
const router = useRouter();
const editing = computed(() => route.params.codigo !== undefined);
const codigoOriginal = computed(() => route.params.codigo ? Number(route.params.codigo) : null);
const loading = ref(false);
const saving = ref(false);
const error = ref('');
const options = reactive({ clientes: [], veiculos: [], motoristas: [] });
const form = reactive({
  clienteCodigo: '', data: '', nome: '', origem: '', destino: '', data_saida: '', data_chegada: '',
  hora_saida: '', hora_chegada: '', obs: '', forma: '', valor: '', roteiro: '', valor_pago: '',
  veiculo_codigo: '', motorista_id: '',
});
const remaining = computed(() => {
  const total = Number(String(form.valor || '0').replace(',', '.')) || 0;
  const paid = Number(String(form.valor_pago || '0').replace(',', '.')) || 0;
  return (total - paid).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
});
function dateOnly(value) { return value ? String(value).slice(0, 10) : ''; }
function recifeToday() { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Recife', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }

onMounted(async () => {
  loading.value = true;
  try {
    const data = await viagensApi.options();
    options.clientes = data.clientes;
    options.veiculos = data.veiculos;
    options.motoristas = data.motoristas;
    if (!editing.value) {
      form.data = recifeToday();
      return;
    }
    const item = await viagensApi.get(codigoOriginal.value);
    form.clienteCodigo = String(item.clienteCodigo);
    for (const field of ['nome', 'origem', 'destino', 'hora_saida', 'hora_chegada', 'obs', 'forma', 'roteiro']) form[field] = item[field] ?? '';
    for (const field of ['data', 'data_saida', 'data_chegada']) form[field] = dateOnly(item[field]);
    form.valor = item.valor ?? '';
    form.valor_pago = item.valor_pago ?? '';
    const selectedVehicle = options.veiculos.find((v) => v.nome === item.veiculo);
    const selectedDriver = options.motoristas.find((m) => m.nome === item.motorista);
    form.veiculo_codigo = selectedVehicle ? String(selectedVehicle.codigo) : '';
    form.motorista_id = selectedDriver ? String(selectedDriver.id) : '';
  } catch (err) { error.value = err.message; }
  finally { loading.value = false; }
});

async function save() {
  error.value = '';
  if (!form.clienteCodigo) { error.value = 'Selecione o cliente contratante.'; return; }
  if (form.data_saida && form.data_chegada && form.data_chegada < form.data_saida) {
    error.value = 'A data de retorno não pode ser anterior à data de saída.';
    return;
  }
  saving.value = true;
  try {
    const payload = { ...form, clienteCodigo: Number(form.clienteCodigo), veiculo_codigo: form.veiculo_codigo ? Number(form.veiculo_codigo) : null, motorista_id: form.motorista_id ? Number(form.motorista_id) : null };
    if (editing.value) await viagensApi.update(codigoOriginal.value, payload);
    else await viagensApi.create(payload);
    router.push('/operacional/viagens');
  } catch (err) { error.value = err.message; }
  finally { saving.value = false; }
}
</script>

<template>
  <div class="page-heading">
    <div><div class="eyebrow">OPERACIONAL / VIAGENS</div><h1>{{ editing ? `Editar viagem · ${codigoOriginal}` : 'Nova viagem' }}</h1><p>Preencha os dados da viagem e do contrato.</p></div>
    <button class="btn btn-secondary" @click="router.push('/operacional/viagens')"><ArrowLeft :size="17"/> Voltar à lista</button>
  </div>
  <div v-if="error" class="alert alert-error">{{ error }}</div>
  <div v-if="loading" class="panel loading-panel">Carregando dados da viagem...</div>
  <form v-else class="panel student-form" @submit.prevent="save">
    <section class="form-section">
      <h2>Identificação e contratante</h2>
      <div class="form-grid">
        <div class="form-field"><label for="cliente">Cliente contratante *</label><select id="cliente" v-model="form.clienteCodigo" required><option value="">Selecione um cliente</option><option v-for="cliente in options.clientes" :key="cliente.codigo" :value="String(cliente.codigo)">{{ cliente.codigo }} — {{ cliente.nome || 'Sem nome' }}</option></select></div>
        <div class="form-field"><label for="data">Data do registro</label><input id="data" v-model="form.data" type="date"/></div>
        <div class="form-field"><label for="nome">Responsável / referência</label><input id="nome" v-model="form.nome" maxlength="40" type="text"/></div>
        <div class="form-field"><label for="forma">Forma de pagamento</label><input id="forma" v-model="form.forma" maxlength="30" type="text"/></div>
      </div>
    </section>
    <section class="form-section">
      <h2>Itinerário e horários</h2>
      <div class="form-grid">
        <div class="form-field"><label for="origem">Origem</label><input id="origem" v-model="form.origem" maxlength="40" type="text"/></div>
        <div class="form-field"><label for="destino">Destino</label><input id="destino" v-model="form.destino" maxlength="40" type="text"/></div>
        <div class="form-field"><label for="data_saida">Data da saída</label><input id="data_saida" v-model="form.data_saida" type="date"/></div>
        <div class="form-field"><label for="data_chegada">Data do retorno</label><input id="data_chegada" v-model="form.data_chegada" type="date" :min="form.data_saida || undefined"/></div>
        <div class="form-field"><label for="hora_saida">Hora da saída</label><input id="hora_saida" v-model="form.hora_saida" type="time"/></div>
        <div class="form-field"><label for="hora_chegada">Hora do retorno</label><input id="hora_chegada" v-model="form.hora_chegada" type="time"/></div>
        <div class="form-field"><label for="veiculo">Veículo</label><select id="veiculo" v-model="form.veiculo_codigo"><option value="">Selecione um veículo</option><option v-for="veiculo in options.veiculos" :key="veiculo.codigo" :value="String(veiculo.codigo)">{{ veiculo.nome }}</option></select></div>
        <div class="form-field"><label for="motorista">Motorista</label><select id="motorista" v-model="form.motorista_id"><option value="">Selecione um motorista</option><option v-for="motorista in options.motoristas" :key="motorista.id" :value="String(motorista.id)">{{ motorista.nome }}</option></select></div>
      </div>
    </section>
    <section class="form-section">
      <h2>Valores e observações</h2>
      <div class="form-grid">
        <div class="form-field"><label for="valor">Valor total (R$)</label><input id="valor" v-model="form.valor" type="number" step="0.01" inputmode="decimal"/></div>
        <div class="form-field"><label for="valor_pago">Valor pago (R$)</label><input id="valor_pago" v-model="form.valor_pago" type="number" step="0.01" inputmode="decimal"/></div>
        <div class="form-field"><label>Valor restante (calculado)</label><input :value="`R$ ${remaining}`" type="text" readonly/></div>
        <div class="form-field form-field-wide"><label for="roteiro">Roteiro da viagem</label><textarea id="roteiro" v-model="form.roteiro" rows="4" maxlength="500"></textarea></div>
        <div class="form-field form-field-wide"><label for="obs">Observações</label><textarea id="obs" v-model="form.obs" rows="3" maxlength="200"></textarea></div>
      </div>
      <p class="form-help">O valor restante é calculado automaticamente como valor total menos valor pago. Os campos opcionais permanecem em branco quando não informados.</p>
    </section>
    <div class="form-actions"><button class="btn btn-secondary" type="button" @click="router.push('/operacional/viagens')">Cancelar</button><button class="btn btn-primary" type="submit" :disabled="saving"><Save :size="16"/> {{ saving ? 'Salvando...' : 'Salvar viagem' }}</button></div>
  </form>
</template>
