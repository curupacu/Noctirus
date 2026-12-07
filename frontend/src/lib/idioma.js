import { lerPreferencias, usePreferencias } from "./preferencias";
import { EN, ES } from "./traducoes";

// Troca de idioma (07/12/2026, pedido da banca): inglês e espanhol nas telas principais
// (home, entrada, menus, acessibilidade e triagem). As traduções ficam indexadas pelo
// próprio texto em português, então um texto sem tradução simplesmente aparece em português.
const DICIONARIOS = { en: EN, es: ES };

export function traduzir(texto, idioma = lerPreferencias().idioma) {
  return DICIONARIOS[idioma]?.[texto] ?? texto;
}

export function useT() {
  const { idioma } = usePreferencias();
  return (texto) => traduzir(texto, idioma);
}
