<script setup>
import { ref } from "vue";
import { useRoute, useRouter, RouterLink, RouterView } from "vue-router";
import { useAuthStore } from "./stores/auth.js";
import { Bus, LayoutDashboard, Users, Route, Wallet, Settings, Menu, X } from "lucide-vue-next";
const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const menuOpen = ref(false);
async function signOut() { await auth.logout(); await router.replace("/login"); }
const groups = [
 { title: "Visão geral", icon: LayoutDashboard, items: [{ label: "Dashboard", path: "/", icon: LayoutDashboard }] },
 { title: "Cadastros", icon: Users, items: ["alunos","clientes","escolas","motoristas","veiculos","produtos"].map(x=>({label:x[0].toUpperCase()+x.slice(1),path:`/cadastros/${x}`})) },
 { title: "Operacional", icon: Route, items: ["viagens","servicos","abastecimentos","estoque"].map(x=>({label:x[0].toUpperCase()+x.slice(1),path:`/operacional/${x}`})) },
 { title: "Financeiro", icon: Wallet, items: [{label:"Credores",path:"/financeiro/credores"},{label:"Contas a pagar",path:"/financeiro/contas-a-pagar"},{label:"Contas a receber",path:"/financeiro/contas-a-receber"},{label:"Boletos",path:"/financeiro/boletos"}] },
 { title: "Sistema", icon: Settings, items: [{label:"Empresa",path:"/sistema/empresa"},{label:"Relatórios",path:"/sistema/relatorios"}] },
];
</script>
<template>
 <RouterView v-if="route.name === 'login'" />
 <div class="shell" v-else>
  <aside class="sidebar" :class="{open:menuOpen}">
   <div class="brand"><span class="brand-icon"><Bus :size="22"/></span><div><strong>TRANSPORTE</strong><small>GESTÃO INTEGRADA</small></div><button class="close-menu" @click="menuOpen=false"><X/></button></div>
   <nav><section v-for="group in groups" :key="group.title"><p class="nav-heading">{{group.title}}</p><RouterLink v-for="item in group.items" :key="item.path" :to="item.path" class="nav-link" :class="{active:route.path===item.path}" @click="menuOpen=false">{{item.label}}</RouterLink></section></nav>
   <div class="sidebar-user"><span class="user-avatar">{{ (auth.displayName || "U").slice(0, 1).toUpperCase() }}</span><div class="user-meta"><strong>{{ auth.displayName }}</strong><small>{{ auth.user?.isStaff ? "Equipe autorizada" : "Usuário" }}</small></div><button class="logout-button" title="Sair do sistema" @click="signOut">Sair</button></div><div class="sidebar-footer">TRANSPORTE WEB · Nova interface</div>
  </aside>
  <main class="main"><header class="topbar"><button class="menu-toggle" @click="menuOpen=!menuOpen"><Menu/></button><div><span class="eyebrow">SISTEMA DE GESTÃO</span><strong>TRANSPORTE WEB</strong></div><div class="topbar-right"><span class="status-dot"></span><span>Ambiente de desenvolvimento</span></div></header><div class="content"><RouterView/></div></main>
  <div v-if="menuOpen" class="scrim" @click="menuOpen=false"></div>
 </div>
</template>
