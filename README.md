# NEXUS · Laboratorio de vida artificial

Simulador experimental local con licencia MIT. Cada navegador conserva sus mundos en IndexedDB. No usa cuentas, claves, telemetría, modelos externos ni un servidor de datos.

## Inicio

Con Node 24, ejecuta en esta carpeta

    npm ci
    npm test
    npm run dev

Abre la dirección indicada por Vite. Para ver el resultado de producción usa npm run build y luego npx vite preview --base=/nexus/. No abras el HTML mediante file:// porque los módulos y workers necesitan HTTP.

## Experimento guiado

1. En Nuevo mundo usa Aurelia, 96 habitantes, límite 300, ritmo biológico 3 y mutación 4 %. Conserva los demás valores. El mundo comienza después del primer paso.
2. Selecciona un punto del mapa y usa Seguir individuo. La rueda ajusta el zoom. En Individuo abre los detalles para ver memoria, puntuaciones, pesos, parentesco, relaciones e inventario. Los enlaces de progenitores e hijos recorren el árbol. El individuo seleccionado puede morir.
3. En Sociedad localiza una comunidad. Las casas naranjas indican centros de grupos. Los círculos de Territorios representan influencia aproximada por tamaño, sin fronteras legales. La ficha incluye liderazgo, miembros, tecnología, comercio y símbolos compartidos.
4. En Datos avanza uno o 24 pasos, elige una serie y guarda una instantánea. La gráfica usa hasta 1.000 muestras diarias más el estado actual. El CSV contiene las mismas métricas. El registro conserva 300 eventos recientes.
5. Crea otro mundo con la misma semilla y desactiva la red. Compara en el mismo paso. Crear, repetir o restaurar guarda antes una copia del mundo saliente. Restaurar mantiene la velocidad actual. El autoguardado ocurre cada ocho segundos y al pausar. Evita dos pestañas simultáneas porque comparten el guardado. La versión anterior queda separada en nexus-v1 y no se migra. Borrar los datos del sitio elimina las partidas.

## Arquitectura y supuestos

- world.ts combina ruido interpolado y centros de relieve fijos. La semilla cambia terreno y recursos. Los ríos siguen curvas. Toda agua, incluso la costera, es potable e ilimitada. El alimento se agota y regenera. El mineral es finito.
- engine.ts avanza una hora por paso. Hay estaciones de diez días y episodios de lluvia o sequía. Temperatura, luz y fertilidad influyen en sed, visión y alimento. Las escalas biológicas son experimentales.
- mind.ts y cognition.ts separan la puntuación por reglas de una red 5–3–4. Sed, hambre, energía y proximidades entran en una capa tanh. La salida modifica cada utilidad hasta ±6. Una búsqueda en anchura planifica movimiento hasta poder comer o beber dentro del campo visible. Fuera de él se aproxima al recuerdo. Es un planificador limitado a esos objetivos. Una amenaza puede activar la huida. El refuerzo actualiza la salida elegida y la capa oculta con la recompensa inmediata. No estima retornos a largo plazo. La memoria conserva hasta 300 posiciones y ocho episodios recientes.
- evolution.ts usa partición espacial para encuentros, edad, energía, salud, parentesco y distancia para reproducción. Se recombinan rasgos y pesos iniciales con mutación configurable. Los pesos aprendidos no se heredan directamente. No hay función externa que elija ganadores. La esperanza de vida depende de la resistencia. El máximo de población limita nacimientos. La prioridad por identificador puede sesgar la competencia.
- society.ts resuelve interacciones cada seis pasos. La confianza permite crear grupos. Familias, reputación, intercambio de ubicaciones, conflictos y enseñanza afectan resultados. El liderazgo usa prestigio. Las categorías sociales son umbrales de habitantes, viviendas y tecnología. La convención cultural modelada es una palabra para agua elegida entre cuatro símbolos.
- economy.ts asigna oficios según rasgos. Los hogares intercambian alimento a precios sensibles a reservas y demanda. Las comunidades conectadas comercian y el granero colectivo puede cubrir déficit. Las transacciones dentro del grupo abstraen transporte. Investigar exige especialización, conocimiento previo, alimento, mineral y energía. Diez etapas aumentan la eficiencia de recolección mediante conocimiento transmitido. No hay industrias físicas separadas para cada etapa.
- worker.ts ejecuta los pasos fuera de React, conserva el estado y envía cambios de habitantes al renderizador. map.ts prepara el terreno. main.tsx y panels.tsx presentan las decisiones y las series. Se conserva la genealogía, por lo que el tamaño del guardado crece. El navegador puede ralentizar pestañas en segundo plano. Cerrar la aplicación detiene el universo.

## Mediciones

    npm run benchmark -- 1200

benchmark.ts ejecuta dos semillas, ritmo 3, con red entrenable y sin aporte neuronal. resultados.jsonl contiene una corrida local. Los milisegundos por paso excluyen interfaz y persistencia. La generación es la mayor entre individuos vivos. La diversidad es la desviación estándar del metabolismo, no de todo el genoma. Recompensa promedia el retorno inmediato medio de los supervivientes. Comercio cuenta transferencias entre comunidades. Tecnología es el máximo histórico de las comunidades registradas.

npm test comprueba reproducibilidad y continuación tras clonar, movimiento, clima, consumo, pesos, herencia, mutación, muerte, formación social, comercio, investigación y escasez. Los cambios observados no demuestran adaptación general, aprendizaje beneficioso ni conciencia. Para inferir adaptación se necesitan más semillas, controles con pesos congelados, pruebas en entornos nuevos y seguimiento del éxito reproductivo sin saturar el límite.

## Publicación opcional

npm run build produce dist para /nexus/. El flujo de GitHub Actions prueba main y las solicitudes de cambios. El despliegue requiere activar GitHub Actions como fuente de Pages en el repositorio nexus y ejecutar el flujo NEXUS manualmente en main. El sitio estático excluye las partidas locales.
