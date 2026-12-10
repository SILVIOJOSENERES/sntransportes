<script setup>
import { ref, watch } from "vue";
import { useRoute, useRouter, RouterLink, RouterView } from "vue-router";
import { useAuthStore } from "./stores/auth.js";
import { Bus, LayoutDashboard, Users, Settings, Menu, X, ChevronDown, BarChart3, Palette } from "lucide-vue-next";
import { useThemeStore } from "./stores/theme.js";
const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const themeStore = useThemeStore();
const menuOpen = ref(false);
const expandedGroups = ref({});
watch(() => themeStore.currentTheme, (themeId) => {
 const theme = themeStore.getTheme(themeId);
 if (!theme) return;
 document.body.dataset.theme = theme.id;
 for (const [name, value] of Object.entries(theme.colors)) {
  document.body.style.setProperty(`--theme-${name}`, value);
 }
}, { immediate: true });
async function signOut() { await auth.logout(); await router.replace("/login"); }
function toggleGroup(id) {
 expandedGroups.value[id] = !expandedGroups.value[id];
}
const groups = [
 { title: "Visão geral", icon: LayoutDashboard, items: [{ label: "Dashboard", path: "/", icon: LayoutDashboard }] },
 { id: "cadastros", title: "Cadastros", icon: Users, collapsible: true, items: [{label:"Alunos e Títulos",path:"/cadastros/alunos"}, {label:"Clientes e Viagens",path:"/cadastros/clientes"}, ...["escolas","motoristas","veiculos"].map(x=>({label:x[0].toUpperCase()+x.slice(1),path:`/cadastros/${x}`})), {label:"Credores",path:"/cadastros/credores"}, {label:"Usuários",path:"/cadastros/usuarios"}, {label:"Consulta de Viagens",path:"/operacional/viagens"}, {label:"Recibo",path:"/financeiro/recibo"}, {label:"Boleto dos alunos",path:"/financeiro/boletos-alunos"}] },
 { id: "relatorios", title: "Relatórios", icon: BarChart3, collapsible: true, items: [
    {label:"Títulos a receber",path:"/relatorios/titulos-a-receber"},
  {label:"Títulos a pagar",path:"/relatorios/titulos-a-pagar"},
  {label:"Alunos",path:"/relatorios/alunos"},
    {label:"Alunos aniversariantes",path:"/relatorios/alunos-aniversariantes"},
  {label:"Viagens",path:"/relatorios/viagens"},
 ] },
 { id: "sistema", title: "Sistema", icon: Settings, collapsible: true, items: [{label:"Empresa",path:"/sistema/empresa"}, {label:"Personalização de cores",path:"/sistema/personalizacao"}] },
];
</script>
<template>
 <RouterView v-if="route.name === 'login'" />
 <main v-else-if="route.name === 'personalizacao' && !auth.isAuthenticated" class="guest-personalization">
  <div class="guest-personalization-inner">
   <RouterLink class="guest-personalization-back" to="/login">Voltar para o acesso</RouterLink>
   <RouterView/>
  </div>
 </main>
 <div class="shell" v-else>
  <aside class="sidebar" :class="{open:menuOpen}">
   <div class="brand"><span class="brand-icon"><Bus :size="22"/></span><div><strong>TRANSPORTE</strong><small>GESTÃO INTEGRADA</small></div><button class="close-menu" @click="menuOpen=false"><X/></button></div>
   <nav><section v-for="group in groups" :key="group.title">
    <button v-if="group.collapsible" class="nav-heading nav-group-toggle" type="button" :aria-expanded="Boolean(expandedGroups[group.id])" :aria-controls="`submenu-${group.id}`" @click="toggleGroup(group.id)">
     <component :is="group.icon" class="nav-group-icon" :size="16"/><span>{{group.title}}</span><ChevronDown class="nav-chevron" :class="{expanded:expandedGroups[group.id]}" :size="15"/>
    </button>
    <p v-else class="nav-heading">{{group.title}}</p>
    <div v-if="!group.collapsible || expandedGroups[group.id]" :id="group.collapsible ? `submenu-${group.id}` : undefined" class="nav-items">
    <RouterLink v-for="(item, index) in group.items" :key="item.path" :to="item.path" class="nav-link" :class="{active:`${route.path}${route.hash}`===item.path}" @click="menuOpen=false">{{item.number ?? String(index + 1).padStart(2, '0')}}. {{item.label}}</RouterLink>
    </div>
   </section></nav>
   <div class="sidebar-user"><span class="user-avatar">{{ (auth.displayName || "U").slice(0, 1).toUpperCase() }}</span><div class="user-meta"><strong>{{ auth.displayName }}</strong><small>{{ auth.user?.isStaff ? "Equipe autorizada" : "Usuário" }}</small></div><button class="logout-button" title="Sair do sistema" @click="signOut">Sair</button></div><div class="sidebar-footer">TRANSPORTE WEB · Nova interface</div>
  </aside>
  <main class="main"><header class="topbar"><button class="menu-toggle" @click="menuOpen=!menuOpen"><Menu/></button><div><span class="eyebrow">SISTEMA DE GESTÃO</span><strong>TRANSPORTE WEB</strong></div><RouterLink class="topbar-personalization" to="/sistema/personalizacao" title="Personalizar cores" aria-label="Personalizar cores"><Palette :size="17"/><span>Personalizar cores</span></RouterLink><div class="topbar-right"><span class="status-dot"></span><span>Ambiente de desenvolvimento</span></div></header><div class="content"><RouterView/></div></main>
  <div v-if="menuOpen" class="scrim" @click="menuOpen=false"></div>
 </div>
</template>
