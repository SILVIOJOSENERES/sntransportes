<script setup>
import { computed } from "vue";
import { useRoute } from "vue-router";
import { Construction } from "lucide-vue-next";
const route=useRoute();
const title=computed(()=>({alunos:"Alunos",clientes:"Clientes",escolas:"Escolas",motoristas:"Motoristas",veiculos:"Veículos",produtos:"Produtos",viagens:"Viagens",servicos:"Serviços",abastecimentos:"Abastecimentos",estoque:"Estoque",credores:"Credores",receber:"Contas a receber",pagar:"Contas a pagar",boletos:"Boletos",empresa:"Empresa",relatorios:"Relatórios"}[route.params.module]||route.params.module));
</script>
<template><div class="page-head"><div><span class="eyebrow">{{route.params.group}}</span><h1>{{title}}</h1><p>Módulo identificado no projeto Django original.</p></div></div><div class="empty-state"><div class="empty-icon"><Construction :size="28"/></div><h2>Módulo em processo de conversão</h2><p>A estrutura visual está preparada. A implementação das operações, validações e consultas será feita com base nas views e forms do Django, preservando as regras existentes.</p></div></template>
