<script setup>
import { onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ArrowLeft, Save, SlidersHorizontal } from 'lucide-vue-next';
import { estoqueApi } from '../../services/api.js';

const route=useRoute(); const router=useRouter();
const loading=ref(false); const saving=ref(false); const error=ref(''); const produto=ref(null);
const form=reactive({estoque_minimo:'0.000',localizacao:'',ativo:true});
onMounted(async()=>{loading.value=true;try{const result=await estoqueApi.getConfig(route.params.codigo);produto.value=result.produto;form.estoque_minimo=result.config.estoque_minimo?.toString()??'0.000';form.localizacao=result.config.localizacao??'';form.ativo=Boolean(result.config.ativo);}catch(err){error.value=err.message;}finally{loading.value=false;}});
async function save(){error.value='';if(Number(form.estoque_minimo)<0){error.value='O estoque mínimo não pode ser negativo.';return;}saving.value=true;try{await estoqueApi.saveConfig(route.params.codigo,{...form});router.push('/operacional/estoque');}catch(err){error.value=err.message;}finally{saving.value=false;}}
</script>

<template>
  <div class="page-heading"><div><div class="eyebrow">ESTOQUE / PARÂMETROS</div><h1>Parâmetros do produto</h1><p v-if="produto">{{ produto.codigo }} · {{ produto.nome }}</p></div><button class="btn btn-secondary" @click="router.push('/operacional/estoque')"><ArrowLeft :size="16"/> Voltar ao estoque</button></div>
  <div v-if="error" class="alert alert-error">{{ error }}</div>
  <div v-if="loading" class="panel loading-panel">Carregando parâmetros...</div>
  <form v-else-if="produto" class="panel student-form" @submit.prevent="save"><section class="form-section"><h2><SlidersHorizontal :size="17"/> Configuração do controle de estoque</h2><div class="form-grid">
    <div class="form-field"><label for="estoque_minimo">Estoque mínimo</label><input id="estoque_minimo" v-model="form.estoque_minimo" type="number" min="0" step="0.001"/></div>
    <div class="form-field"><label for="localizacao">Localização</label><input id="localizacao" v-model="form.localizacao" maxlength="80" placeholder="Ex.: Prateleira A / Depósito"/></div>
    <div class="form-field form-field-wide"><label class="stock-checkbox"><input v-model="form.ativo" type="checkbox"/> Produto ativo no controle de estoque</label></div>
  </div></section><div class="form-actions"><button class="btn btn-secondary" type="button" @click="router.push('/operacional/estoque')">Cancelar</button><button class="btn btn-primary" type="submit" :disabled="saving"><Save :size="16"/> {{ saving?'Salvando...':'Salvar parâmetros' }}</button></div></form>
</template>
<style scoped>.stock-checkbox{display:flex;align-items:center;gap:9px;font-weight:600}.stock-checkbox input{width:17px;height:17px}</style>
