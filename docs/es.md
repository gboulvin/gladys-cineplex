# Cineplex

Sesiones de Cineplex de hoy, próxima sesión y nuevas películas.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Cineplex** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Cineplex es una cadena de cines canadiense, por lo que la integración se limita a Canadá y usa la nube de Cineplex (requiere conexión a internet). Rellene:

- **Clave de API**: su clave de suscripción a la API de Cineplex (Cineplex no publica oficialmente su API: la clave procede de su propia suscripción);
- **Identificador del cine**: el identificador numérico de Cineplex de su cine;
- **Idioma de los títulos**, **Zona horaria del cine** (por defecto `America/Toronto`) e **Intervalo de actualización** (mínimo 5 minutos).

Use **Probar la conexión con Cineplex** para comprobar la clave y el cine; después añada el dispositivo encontrado en la pestaña Descubrimiento.

## Escenas y paneles

El dispositivo del cine tiene dos funciones: la **próxima sesión** (película y hora) y los **minutos que faltan**. Las escenas pueden usar:

- el disparador **Nueva película en cartelera**: una película aparece en la programación de hoy (variables: título, duración, primera sesión, número de sesiones). La primera lectura tras un arranque solo aprende la programación y no dispara nada;
- la acción **Actualizar las sesiones**: lee la programación ahora y devuelve el número de películas y de sesiones restantes hoy;
- el widget **Sesiones de hoy**: las películas del día con sus horarios y un botón para actualizar.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-cineplex/issues).
