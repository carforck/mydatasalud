// Constantes de tema seguras para el servidor (layout, manifest).

export type Tema = "sistema" | "claro" | "oscuro";

export const CLAVE_TEMA = "ds-tema";
export const CLAVE_NAV = "ds-nav";
/** Color de la barra de estado / navegador (= --bg de cada tema). */
export const COLOR_CLARO = "#f6f5f2";
export const COLOR_OSCURO = "#0e0e0f";

/** Script inline (antes de pintar): tema, color de barra y barra lateral colapsada. */
export const scriptTema = `(function(){try{var d=document.documentElement,t=localStorage.getItem("${CLAVE_TEMA}");if(t==="claro"||t==="oscuro"){d.setAttribute("data-theme",t==="oscuro"?"dark":"light");var m=document.createElement("meta");m.name="theme-color";m.id="tema-color";m.content=t==="oscuro"?"${COLOR_OSCURO}":"${COLOR_CLARO}";document.head.prepend(m)}if(localStorage.getItem("${CLAVE_NAV}")==="mini")d.setAttribute("data-nav","mini")}catch(e){}})();`;

