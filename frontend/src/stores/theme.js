import { defineStore } from "pinia";
import { ref } from "vue";

const STORAGE_KEY = "sntransportes-theme";
const DEFAULT_THEME = "azul-classico";

export const themes = [
  {
    id: "azul-classico",
    name: "Azul clássico",
    description: "Visual profissional em azul e marinho.",
    colors: {
      primary: "#2465c5", primaryHover: "#1b53a6", accent: "#2866bd",
      sidebar: "#111d31", sidebarBorder: "#26344a", sidebarText: "#d9e2ef",
      sidebarMuted: "#8fa1bb", navActive: "#223a5c", surface: "#ffffff",
      page: "#f4f7fb", heading: "#17263c", text: "#40516a", muted: "#718096",
      border: "#e6ebf2", soft: "#edf4ff", tableHead: "#f7f9fc",
      focus: "#2465c5", heroStart: "#173b70", heroEnd: "#2566bd",
    },
  },
  {
    id: "netflix",
    name: "Netflix",
    description: "Contraste marcante com vermelho e carvão.",
    colors: {
      primary: "#e50914", primaryHover: "#b20710", accent: "#e50914",
      sidebar: "#1f1014", sidebarBorder: "#422026", sidebarText: "#f5e7e9",
      sidebarMuted: "#c49ba0", navActive: "#4b1b22", surface: "#ffffff",
      page: "#f8f5f5", heading: "#301419", text: "#503b3e", muted: "#806d70",
      border: "#eadfe1", soft: "#fff0f1", tableHead: "#faf5f5",
      focus: "#e50914", heroStart: "#5c0b12", heroEnd: "#e50914",
    },
  },
  {
    id: "amazon",
    name: "Amazon",
    description: "Azul profundo com energia em laranja.",
    colors: {
      primary: "#e88900", primaryHover: "#c97500", accent: "#146eb4",
      sidebar: "#101820", sidebarBorder: "#293844", sidebarText: "#e3eaf0",
      sidebarMuted: "#9bacb9", navActive: "#293a49", surface: "#ffffff",
      page: "#f5f7f8", heading: "#1b2834", text: "#3d4d5b", muted: "#71808c",
      border: "#dfe6eb", soft: "#fff4e3", tableHead: "#f5f8fa",
      focus: "#e88900", heroStart: "#17334a", heroEnd: "#e88900",
    },
  },
  {
    id: "globo",
    name: "Globo.com",
    description: "Roxo elegante com detalhes vibrantes.",
    colors: {
      primary: "#7041c8", primaryHover: "#592fa9", accent: "#f06b45",
      sidebar: "#241c46", sidebarBorder: "#3b3261", sidebarText: "#e9e4f7",
      sidebarMuted: "#aaa0cd", navActive: "#40336e", surface: "#ffffff",
      page: "#f7f5fc", heading: "#2c2248", text: "#4c4365", muted: "#7d7495",
      border: "#e6e0f0", soft: "#f2edfc", tableHead: "#f8f6fc",
      focus: "#7041c8", heroStart: "#39216b", heroEnd: "#7837d5",
    },
  },
  {
    id: "oceano",
    name: "Oceano",
    description: "Tons refrescantes de azul e turquesa.",
    colors: {
      primary: "#0088a9", primaryHover: "#006d88", accent: "#00a6a6",
      sidebar: "#0b2537", sidebarBorder: "#1e4053", sidebarText: "#dcecf2",
      sidebarMuted: "#91b2c0", navActive: "#17455c", surface: "#ffffff",
      page: "#f1f8fa", heading: "#123449", text: "#365666", muted: "#6d8793",
      border: "#d9e9ee", soft: "#e7f5f7", tableHead: "#f1f8fa",
      focus: "#0088a9", heroStart: "#07516b", heroEnd: "#00a6a6",
    },
  },
  {
    id: "floresta",
    name: "Floresta",
    description: "Verde natural com aparência acolhedora.",
    colors: {
      primary: "#16845b", primaryHover: "#116a49", accent: "#16845b",
      sidebar: "#12281f", sidebarBorder: "#29483a", sidebarText: "#e0eee6",
      sidebarMuted: "#9db8a8", navActive: "#234b39", surface: "#ffffff",
      page: "#f3f8f4", heading: "#1c3829", text: "#40594a", muted: "#748779",
      border: "#deebe1", soft: "#eaf5ed", tableHead: "#f4f9f5",
      focus: "#16845b", heroStart: "#174d35", heroEnd: "#258b5d",
    },
  },
  {
    id: "aurora",
    name: "Aurora",
    description: "Violeta contemporâneo com toque rosado.",
    colors: {
      primary: "#8054c7", primaryHover: "#6841a8", accent: "#c55291",
      sidebar: "#252038", sidebarBorder: "#403956", sidebarText: "#ece8f5",
      sidebarMuted: "#b0a9c7", navActive: "#443864", surface: "#ffffff",
      page: "#f7f5fa", heading: "#302844", text: "#4d445f", muted: "#7d748d",
      border: "#e7e1ed", soft: "#f3edfa", tableHead: "#f8f6fa",
      focus: "#8054c7", heroStart: "#49316d", heroEnd: "#bd4f9a",
    },
  },
  {
    id: "por-do-sol",
    name: "Pôr do sol",
    description: "Coral e âmbar em uma composição calorosa.",
    colors: {
      primary: "#df673e", primaryHover: "#c24e2d", accent: "#df673e",
      sidebar: "#332016", sidebarBorder: "#573a2b", sidebarText: "#f4e8df",
      sidebarMuted: "#c1a28e", navActive: "#62402c", surface: "#ffffff",
      page: "#fbf6f1", heading: "#452c20", text: "#5b4739", muted: "#887666",
      border: "#eee2d8", soft: "#fff0e5", tableHead: "#fbf6f1",
      focus: "#df673e", heroStart: "#8e3b24", heroEnd: "#ed9a3e",
    },
  },
  {
    id: "rubi",
    name: "Rubi",
    description: "Bordô sofisticado com tons rosados.",
    colors: {
      primary: "#a52e5e", primaryHover: "#87234b", accent: "#c44770",
      sidebar: "#321926", sidebarBorder: "#553142", sidebarText: "#f2e6ec",
      sidebarMuted: "#c0a0b0", navActive: "#5a2c43", surface: "#ffffff",
      page: "#faf5f7", heading: "#432537", text: "#5a4150", muted: "#866e7b",
      border: "#ecdee5", soft: "#f9edf2", tableHead: "#faf5f7",
      focus: "#a52e5e", heroStart: "#642842", heroEnd: "#bd3d6c",
    },
  },
  {
    id: "grafite",
    name: "Grafite",
    description: "Cinza moderno com acento verde-azulado.",
    colors: {
      primary: "#526b7d", primaryHover: "#3e5668", accent: "#198f8a",
      sidebar: "#202932", sidebarBorder: "#394752", sidebarText: "#e3e9ed",
      sidebarMuted: "#a5b1b9", navActive: "#394a57", surface: "#ffffff",
      page: "#f4f6f7", heading: "#263540", text: "#43535d", muted: "#75828a",
      border: "#e0e6e9", soft: "#eaf4f3", tableHead: "#f5f7f8",
      focus: "#198f8a", heroStart: "#344955", heroEnd: "#198f8a",
    },
  },
];

export const useThemeStore = defineStore("theme", () => {
  const storageError = ref("");
  let savedTheme;
  try {
    savedTheme = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    storageError.value = "Não foi possível ler a preferência de cores salva neste navegador.";
  }
  const currentTheme = ref(
    themes.some((theme) => theme.id === savedTheme) ? savedTheme : DEFAULT_THEME,
  );

  function setTheme(themeId) {
    if (!themes.some((theme) => theme.id === themeId)) {
      throw new Error("O tema selecionado não é válido.");
    }

    window.localStorage.setItem(STORAGE_KEY, themeId);
    currentTheme.value = themeId;
    storageError.value = "";
  }

  function getTheme(themeId) {
    return themes.find((theme) => theme.id === themeId);
  }

  return { currentTheme, storageError, setTheme, getTheme };
});
