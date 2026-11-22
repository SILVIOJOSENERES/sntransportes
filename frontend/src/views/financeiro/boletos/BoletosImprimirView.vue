<script setup>
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ArrowLeft, Printer } from 'lucide-vue-next';
import { boletosApi } from '../../../services/api.js';
const router = useRouter();
const fila = ref([]);
const dataEmissao = ref('');
const loading = ref(true);
const error = ref('');
const dateBR = (value) => value ? new Date(`${String(value).slice(0, 10)}T12:00:00`).toLocaleDateString('pt-BR') : '—';
const printNow = () => window.print();
onMounted(async () => {
  try { const result = await boletosApi.printQueue(); fila.value = result.fila; dataEmissao.value = result.data_emissao; }
  catch (err) { error.value = err.message; }
  finally { loading.value = false; }
});
</script>
<template>
  <div class="print-page">
    <div class="print-toolbar"><button class="btn btn-secondary" @click="router.push('/financeiro/boletos')"><ArrowLeft :size="16"/> Voltar</button><button class="btn btn-primary" :disabled="loading || !fila.length" @click="printNow"><Printer :size="16"/> Imprimir</button><span>Data: {{ dateBR(dataEmissao) }} · {{ fila.length }} documento(s)</span></div>
    <p v-if="loading">Carregando documentos...</p><p v-else-if="error" class="error">{{ error }}</p>
    <template v-else-if="fila.length"><article v-for="item in fila" :key="item.id" class="documento"><h2>DOCUMENTO DE COBRANÇA</h2><div>Vencimento: <strong>{{ dateBR(item.vencimento) }}</strong></div><div class="valor">Valor: {{ Number(item.valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) }}</div><div class="linha">{{ item.linha1 }}</div><div class="linha">{{ item.linha2 }}</div></article></template>
    <p v-else class="empty">Não há documentos na fila de impressão.</p>
  </div>
</template>
<style scoped>
.print-page{color:#111}.print-toolbar{display:flex;align-items:center;gap:12px;margin:0 auto 18px;max-width:800px}.print-toolbar span{color:#555}.btn{display:inline-flex;align-items:center;gap:7px;border:1px solid #dfe4ec;border-radius:8px;padding:9px 13px;font-weight:600;cursor:pointer}.btn-primary{background:#2563eb;color:#fff;border-color:#2563eb}.btn-secondary{background:#f3f5f8;color:#263244}.btn:disabled{opacity:.5}.documento{max-width:800px;margin:0 auto 18px;padding:22px;border:1px dashed #777;page-break-inside:avoid;background:#fff}.documento h2{font-size:16px;margin:0 0 22px}.valor{text-align:right;font-size:18px;font-weight:bold;margin:12px 0}.linha{margin:10px 0;min-height:18px}.empty{text-align:center;padding:40px;color:#555}.error{color:#a32118}@media print{.print-toolbar{display:none}.documento{border:1px dashed #999;margin-bottom:10mm}.print-page{background:#fff}}
</style>
