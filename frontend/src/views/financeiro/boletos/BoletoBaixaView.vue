<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { ArrowLeft, Search, CircleAlert, CheckCircle2, CreditCard } from 'lucide-vue-next';
import { boletosApi } from '../../../services/api.js';
const router = useRouter();
const doc = ref('');
const alunoCodigo = ref('');
const aluno = ref(null);
const titulo = ref(null);
const loading = ref(false);
const confirming = ref(false);
const error = ref('');
const notice = ref('');
const searched = ref(false);
const dateBR = (value) => value ? new Date(`${String(value).slice(0, 10)}T12:00:00`).toLocaleDateString('pt-BR') : '—';
const brl = (value) => Number(value ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
async function search() {
  loading.value = true; error.value = ''; notice.value = ''; searched.value = true; titulo.value = null; aluno.value = null;
  try { const result = await boletosApi.searchTitle({ doc: doc.value, aluno: alunoCodigo.value }); aluno.value = result.aluno; titulo.value = result.titulo; }
  catch (err) { error.value = err.message; }
  finally { loading.value = false; }
}
async function confirmPayment() {
  if (!titulo.value || !window.confirm('Confirma registrar o pagamento integral deste título na data de hoje?')) return;
  confirming.value = true; error.value = ''; notice.value = '';
  try { const result = await boletosApi.confirmPayment(titulo.value.id); titulo.value = result.titulo; notice.value = result.message; }
  catch (err) { error.value = err.message; }
  finally { confirming.value = false; }
}
</script>
<template>
  <div class="page-stack">
    <header class="page-heading"><div><span class="eyebrow">FINANCEIRO</span><h1>Baixa por número do documento</h1><p>Consulta equivalente à rotina BAIXABOLETO do sistema original.</p></div><button class="btn btn-secondary" @click="router.push('/financeiro/boletos')"><ArrowLeft :size="17"/> Voltar</button></header>
    <div v-if="error" class="alert alert-error"><CircleAlert :size="18"/>{{ error }}</div><div v-if="notice" class="alert alert-success"><CheckCircle2 :size="18"/>{{ notice }}</div>
    <section class="panel"><div class="panel-heading"><div><h2><Search :size="19"/> Localizar título</h2><p>Informe o número do documento e o código do aluno.</p></div></div>
      <form class="search-form" @submit.prevent="search"><label>Número do documento<input v-model.trim="doc" class="form-control" required maxlength="30" placeholder="Número do documento"/></label><label>Código do aluno<input v-model.trim="alunoCodigo" class="form-control" required inputmode="numeric" placeholder="Código do aluno"/></label><button class="btn btn-primary" type="submit" :disabled="loading || !doc || !alunoCodigo"><Search :size="17"/> {{ loading ? 'Pesquisando...' : 'Pesquisar' }}</button></form>
      <div v-if="searched && !loading && !titulo && !error" class="empty-result">Número não encontrado para o código de aluno informado.</div>
      <div v-if="titulo" class="title-result"><h2>Título localizado</h2><p><strong>Aluno:</strong> {{ aluno?.nome || '—' }}</p><p><strong>Documento:</strong> {{ titulo.doc || titulo.id }}</p><p><strong>Vencimento:</strong> {{ dateBR(titulo.vencimento) }}</p><p><strong>Valor:</strong> {{ brl(titulo.valor_real) }}</p><p><strong>Pagamento:</strong> {{ dateBR(titulo.pagamento) === '—' ? 'Em aberto' : dateBR(titulo.pagamento) }}</p><button v-if="!titulo.pagamento" class="btn btn-primary" :disabled="confirming" @click="confirmPayment"><CreditCard :size="17"/> {{ confirming ? 'Registrando...' : 'Confirmar baixa integral' }}</button><div v-else class="paid-note"><CheckCircle2 :size="18"/> Este título já está marcado como pago.</div></div>
    </section>
  </div>
</template>
<style scoped>
.page-stack{display:flex;flex-direction:column;gap:20px}.page-heading{display:flex;justify-content:space-between;align-items:flex-end;gap:16px}.page-heading h1{margin:5px 0;font-size:clamp(1.55rem,3vw,2rem)}.page-heading p,.panel-heading p{margin:5px 0 0;color:var(--muted,#687386)}.panel{background:var(--surface,#fff);border:1px solid var(--border,#e4e8ef);border-radius:14px;overflow:hidden}.panel-heading{padding:18px 20px;border-bottom:1px solid var(--border,#e4e8ef)}.panel-heading h2{display:flex;align-items:center;gap:8px;margin:0;font-size:1.05rem}.search-form{padding:20px;display:flex;align-items:flex-end;gap:12px;flex-wrap:wrap}.search-form label{display:flex;flex-direction:column;gap:7px;flex:1;min-width:220px;font-weight:600;font-size:.88rem}.form-control{border:1px solid var(--border,#d8dee8);border-radius:8px;padding:10px 12px;background:#fff;color:inherit}.btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;border:1px solid transparent;border-radius:8px;padding:10px 14px;font-weight:600;cursor:pointer}.btn:disabled{opacity:.55;cursor:not-allowed}.btn-primary{background:var(--primary,#2563eb);color:#fff}.btn-secondary{background:#f3f5f8;border-color:#dfe4ec;color:#263244}.title-result{padding:4px 20px 22px}.title-result h2{margin:12px 0 16px}.title-result p{margin:9px 0}.empty-result{padding:22px;color:var(--muted,#687386)}.alert{padding:12px 14px;border-radius:9px;display:flex;gap:9px;align-items:center}.alert-error{background:#fff1f0;color:#a32118}.alert-success{background:#edfbf2;color:#176b3a}.paid-note{display:flex;align-items:center;gap:8px;color:#176b3a;background:#edfbf2;border-radius:8px;padding:12px;width:max-content;max-width:100%}@media(max-width:600px){.page-heading{align-items:stretch;flex-direction:column}.search-form{flex-direction:column;align-items:stretch}.search-form label{min-width:0}}
</style>
