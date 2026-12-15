# Trabajo final: Ingeniería de Software Aplicada

Alumna: María Guadalupe Yañez

Aplicación **Blog** hecha con JHipster a partir de un modelo JDL, con tests de unidad y E2E, deploy en Docker, logs centralizados en ELK, una PWA en Ionic que consume su API y un pipeline de integración continua en Jenkins.

## Estructura

```
├── blog/        # App JHipster (Spring Boot + Angular), generada desde blog/blog.jh
├── e2e/         # Tests E2E con Playwright (login por API + Page Objects)
├── deploy/      # Deploy en Docker: app + PostgreSQL + ELK
├── blog-pwa/    # PWA en Ionic + Angular que consume la API (service worker con Workbox)
├── jenkins/     # Servidor de integración continua (Jenkins en Docker)
└── Jenkinsfile  # Pipeline: tests de unidad → imagen Docker → Docker Hub
```

## Requisitos

| # | Requisito | Estado | Dónde |
|---|-----------|--------|-------|
| 1 | App JHipster basada en un modelo JDL | ✅ | [blog/](blog/) — modelo [blog.jh](blog/blog.jh), basado en [jdl-samples](https://github.com/jhipster/jdl-samples/blob/main/blog.jh) |
| 2 | Dos tests de unidad | ✅ | [ValidacionEntidadesTest.java](blog/src/test/java/ar/edu/um/blog/domain/ValidacionEntidadesTest.java) |
| 3 | Tres tests E2E en Playwright (con login por API) | ✅ | [e2e/](e2e/) |
| 4 | Deploy en Docker | ✅ | [deploy/docker-compose.yml](deploy/docker-compose.yml) |
| 5 | Servidor de logs (ELK) que tome los logs en Docker | ✅ | [deploy/](deploy/) |
| 6 | Aplicación progresiva en Ionic que consuma la API de JHipster | ✅ | [blog-pwa/](blog-pwa/) |
| 7 | La app Ionic como PWA que funcione sin conexión | ✅ | [workbox-config.cjs](blog-pwa/workbox-config.cjs) |
| 8 | Integración continua con Jenkins que genere la imagen Docker y la publique en Docker Hub | ✅ | [Jenkinsfile](Jenkinsfile), [jenkins/](jenkins/) |

## 1. App JHipster

El modelo está en [`blog/blog.jh`](blog/blog.jh): tres entidades, **Blog**, **Post** y **Tag**, relacionadas con el usuario de JHipster.

```
Blog (name, handle) ──► User
Post (title, content, date) ──► Blog
Post ◄──► Tag (name)          (muchos a muchos)
```

Configuración elegida sobre el ejemplo original:

| Opción | Valor | Por qué |
|--------|-------|---------|
| `authenticationType` | `jwt` | Login por token, que también usan la PWA y los tests E2E |
| `devDatabaseType` | `postgresql` | La misma base que en producción (factor X de 12-Factor: paridad dev/prod) |
| `prodDatabaseType` | `postgresql` | Base real para el deploy en Docker |
| `testFrameworks` | `[]` | Sin Cypress: los tests E2E se hacen con Playwright, en `e2e/` |
| `nativeLanguage` | `es` | Interfaz en español |

Se generó con JHipster 9.4:

    cd blog
    npx generator-jhipster@9.4.0 jdl blog.jh

### Cómo ejecutarla en desarrollo

Requiere Java 21 y Docker abierto. La primera vez descarga las dependencias y Node, y compila el frontend:

    cd blog
    ./mvnw

Queda en http://localhost:8080 (usuario `admin`, contraseña `admin`).

En desarrollo la base es **PostgreSQL 18.6, la misma que en producción**. No hay que levantarla a mano: al arrancar, Spring Boot ejecuta [`src/main/docker/services.yml`](blog/src/main/docker/services.yml) con Docker Compose y deja PostgreSQL corriendo en `localhost:5432` (el contenedor queda corriendo y los datos se conservan hasta borrarlo con `down`). Así se cumple el factor X de 12-Factor (*dev/prod parity*): no hay una base liviana en desarrollo y otra distinta en producción. Los tests de integración (`./mvnw verify`) también usan PostgreSQL 18.6, en un contenedor que crea Testcontainers.

Para apagar la base de desarrollo: `docker compose -f src/main/docker/services.yml down`.

## 2. Tests de unidad

[`ValidacionEntidadesTest.java`](blog/src/test/java/ar/edu/um/blog/domain/ValidacionEntidadesTest.java) prueba que las reglas del modelo JDL se cumplan en las entidades. Son tests **de unidad**: no levantan Spring ni la base de datos, usan directamente el validador de Bean Validation (JUnit 5 + AssertJ).

| Test | Regla del JDL | Qué comprueba |
|------|---------------|---------------|
| `postSinTituloNoEsValido` | `title String required` | Un Post sin título tiene exactamente un error, en `title`; con título, ninguno |
| `blogConNombreCortoNoEsValido` | `name String required minlength(3)` | Un Blog con nombre `"ab"` tiene un error en `name`; con `"abc"`, ninguno |

Para ejecutarlos:

    cd blog
    ./mvnw test -Dtest=ValidacionEntidadesTest

Resultado esperado: `Tests run: 2, Failures: 0, Errors: 0`.

## 3. Tests E2E con Playwright

Los tests están en la carpeta [`e2e/`](e2e/), un proyecto aparte con [Playwright](https://playwright.dev/) que prueba la app de punta a punta desde el navegador.

```
e2e/
├── playwright.config.ts            # URL de la app, navegador, reportes, setup de login
├── tests/
│   ├── auth.setup.ts               # Login por API: guarda la sesión que usan los tests
│   ├── 01-crear-blog.spec.ts
│   ├── 02-crear-post.spec.ts
│   └── 03-crear-y-borrar-tag.spec.ts
├── pages/                          # Page Objects
│   ├── EntidadPage.ts              # Lo común a las pantallas de JHipster: lista, crear, ordenar, detalle, borrar
│   ├── BlogPage.ts, PostPage.ts, TagPage.ts   # El formulario de cada entidad
└── utils/
    ├── api.ts                      # Login por API y cliente HTTP autenticado
    └── datos.ts                    # Datos de prueba (usuario, clave del token)
```

**Login por API.** El paso de *setup* (`auth.setup.ts`) hace `POST /api/authenticate`, recibe el token JWT y lo guarda en el `localStorage` del navegador, donde lo busca el frontend de JHipster. Esa sesión se guarda en un archivo (`storageState`) y los tres tests arrancan con ella: **ya están logueados sin pasar por la pantalla de login**. Además, los tests usan un cliente HTTP autenticado (`utils/api.ts`) para preparar y limpiar datos por API.

| Test | Qué hace | Qué comprueba |
|------|----------|---------------|
| `01-crear-blog.spec.ts` | Crea un Blog desde el formulario | La API responde 201 y el blog aparece en la lista |
| `02-crear-post.spec.ts` | Crea un Blog **por API** y después un Post asignado a ese blog desde el formulario; abre su detalle | La API responde 201 y el detalle muestra título, contenido y blog |
| `03-crear-y-borrar-tag.spec.ts` | Crea un Tag, lo busca en la lista y lo borra confirmando el diálogo | Aparece en la lista; después del borrado ya no aparece y la API responde 404 |

- **Page Object Model:** cada pantalla se representa con una clase que sabe *cómo* usarla; los tests solo dicen *qué* se comprueba. Las aserciones (`expect`) quedan en los tests.
- **Selectores estables:** las pantallas de JHipster traen atributos `data-cy` pensados para tests; con `testIdAttribute: 'data-cy'` se usan con `getByTestId('entityCreateButton')`.
- **Pasos con nombre:** cada test está dividido en `test.step(...)`, así en el reporte y en el modo UI se ve qué parte pasó o falló.
- **Datos aislados:** cada corrida usa nombres únicos y limpia por API lo que creó, para poder repetirse.
- Como en desarrollo JHipster carga 30 registros de ejemplo y la lista muestra 20 del más viejo al más nuevo, los tests ordenan la lista por ID (clic en la cabecera) para encontrar el registro recién creado.

Para ejecutarlos, con la app corriendo (`./mvnw` en `blog/`) en otra terminal:

    cd e2e
    npm install
    npx playwright install chromium
    npm run test:ui       # modo interactivo, paso a paso
    npm test              # los tres, sin ventana

Resultado esperado: `4 passed` (el login por API y los tres tests). Si alguno falla, Playwright guarda captura, video y traza en `e2e/test-results/`; el reporte se abre con `npm run report`.

## 4. Deploy en Docker

Todo el sistema corre en contenedores, definido en [`deploy/docker-compose.yml`](deploy/docker-compose.yml):

| Servicio | Imagen | Para qué | Puerto |
|----------|--------|----------|--------|
| `app` | `blog:latest` (generada con Jib) | La app JHipster en perfil **prod** | http://localhost:8080 |
| `postgresql` | `postgres:18.6` | Base de datos de producción (datos en el volumen `pgdata`) | interno |
| `elasticsearch` | `elasticsearch:9.4.6` | Guarda e indexa los logs | http://localhost:9200 |
| `logstash` | `logstash:9.4.6` | Recibe los logs de la app, los filtra y enmascara | 5000 |
| `kibana` | `kibana:9.4.6` | Búsqueda, dashboards y alertas | http://localhost:5601 |

**La imagen de la app** se construye con [Jib](https://github.com/GoogleContainerTools/jib), que ya viene configurado en el `pom.xml` de JHipster. No hace falta un Dockerfile: Jib arma la imagen en capas (dependencias, recursos y clases) sobre `eclipse-temurin:25-jre`.

Los contenedores arrancan en orden con *healthchecks*: primero PostgreSQL y Elasticsearch, después Logstash, y la app recién cuando la base y Logstash están listos.

### Cómo levantarlo

Requiere Docker. Construir la imagen de la app (unos minutos la primera vez):

    cd blog
    ./mvnw -Pprod -DskipTests verify jib:dockerBuild

Levantar todo (la primera vez descarga las imágenes de PostgreSQL y Elastic):

    cd ../deploy
    docker compose up -d

Configurar Kibana (una sola vez, con el stack levantado):

    ./kibana-setup.sh

La app queda en http://localhost:8080 (usuario `admin`, contraseña `admin`). Para apagar todo: `docker compose down` (con `-v` también se borran los datos y los logs).

Usa unos 2 GB de RAM: Elasticsearch ~1 GB, la app ~500 MB, Logstash ~200 MB, Kibana y PostgreSQL el resto.

## 5. Logs centralizados con ELK

La app, **desde su contenedor**, envía cada log en JSON a `logstash:5000` por la red interna de Docker. Logstash los filtra y los guarda en Elasticsearch, y en Kibana se consultan.

```
app (contenedor) ──JSON por TCP──► logstash ──► elasticsearch ◄── kibana
```

- **Envío desde la app:** se activa con variables de entorno en el compose (`JHIPSTER_LOGGING_LOGSTASH_ENABLED=true`, host `logstash`, puerto `5000`). El envío es asíncrono: si Logstash no responde, la app sigue funcionando. Se agregó al `pom.xml` la librería `logstash-logback-encoder`, que en JHipster 9 es opcional.
- **Logs con contexto:** con `kv()` de logstash-logback-encoder, algunos datos quedan como campos propios en Elasticsearch y se puede filtrar por ellos:

  | Dónde | Log | Campos |
  |-------|-----|--------|
  | `AuthenticateController` | `WARN Login fallido` / `INFO Login exitoso` | `usuario`, `motivo` (nunca la contraseña) |
  | `PostResource` | `INFO Post creado` | `postId`, `blogId` |
  | `PostResource` | `WARN Se intentó borrar un post que no existe` / `INFO Post borrado` | `postId` |

- **Filtros de Logstash** ([`logstash.conf`](deploy/logstash/pipeline/logstash.conf)): borran los campos `password`, `token` y `authorization` si algún log los trae, enmascaran números de tarjeta (`************1111`) y agregan `env: docker`. Los logs se guardan en índices diarios `jhipster-logs-AAAA.MM.DD`.
- **Retención** ([`kibana-setup.sh`](deploy/kibana-setup.sh)): política ILM que pasa los índices a solo lectura a los 7 días y los borra a los 30. El script también crea el data view **"Logs de JHipster"** en Kibana.

### Qué mirar en Kibana

Kibana → menú → **Discover** → data view **Logs de JHipster**:

| Consulta (KQL) | Qué muestra |
|----------------|-------------|
| `message : "Login fallido"` | Intentos de login fallidos (posible fuerza bruta) |
| `usuario : "admin"` | Todo lo que hizo un usuario |
| `postId : *` | Los posts creados y borrados |
| `level : "WARN" or level : "ERROR"` | Todo lo que merece atención |

## 6. Aplicación Ionic que consume la API

[`blog-pwa/`](blog-pwa/) es una app **Ionic 9 + Angular 21** que consume la API REST de la app JHipster: permite iniciar sesión, ver los posts y publicar uno nuevo.

| Acción | Llamada a la API de JHipster |
|--------|------------------------------|
| Login | `POST /api/authenticate`: devuelve un **JWT** que se guarda en `localStorage` |
| Listar posts | `GET /api/posts?sort=date,desc` |
| Listar blogs (para el formulario) | `GET /api/blogs` |
| Publicar un post | `POST /api/posts` |

- Un **interceptor HTTP** ([`auth.interceptor.ts`](blog-pwa/src/app/services/auth.interceptor.ts)) agrega `Authorization: Bearer <token>` a cada pedido, y un **guard** ([`auth.guard.ts`](blog-pwa/src/app/services/auth.guard.ts)) manda al login si no hay sesión.
- La URL de la API está en [`api.config.ts`](blog-pwa/src/app/api.config.ts) (`http://localhost:8080/api`).
- **CORS:** la app JHipster acepta pedidos desde `http://localhost:8100`, el puerto de la PWA. En desarrollo viene así por defecto; en Docker se configura con las variables `JHIPSTER_CORS_*` del compose.

## 7. PWA que funciona sin conexión (Workbox)

El service worker se genera con **[Workbox](https://developer.chrome.com/docs/workbox)** a partir de [`workbox-config.cjs`](blog-pwa/workbox-config.cjs), después de compilar la app (`ng build && workbox generateSW`), y se registra en [`main.ts`](blog-pwa/src/main.ts) con `workbox-window`.

| Qué guarda | Estrategia | Para qué |
|------------|------------|----------|
| La app (HTML, JS, CSS, íconos, manifest) | **Precaché** al instalar el service worker (44 archivos, ~1,2 MB) | Que la app abra sin conexión |
| Respuestas de `/api/posts` y `/api/blogs` | **NetworkFirst**: primero la red; si no hay conexión o tarda más de 5 s, lo guardado (hasta 100 respuestas, 3 días) | Ver los últimos datos aunque no haya conexión |

Además, el [manifest](blog-pwa/public/manifest.webmanifest) (nombre, íconos, colores y `display: standalone`) permite **instalarla** como una app, y la pantalla de posts muestra un aviso cuando no hay conexión y deshabilita el botón de publicar.

### Cómo ejecutarla

Con la app JHipster corriendo (en Docker o con `./mvnw`):

    cd blog-pwa
    npm install
    npm run serve:pwa

Abrir **http://localhost:8100** en Chrome (con `localhost`, no `127.0.0.1`, por el CORS) e ingresar con `admin` / `admin`. El service worker solo se genera en el build de producción, por eso se sirve con `http-server` y no con `ng serve`.

Para probar el modo sin conexión: F12 → **Application** → *Service workers* (debe figurar `sw.js` activo) y *Cache storage* (`workbox-precache-…` y `api-blog`); después **Network** → *Offline* y recargar: la app abre igual y muestra los posts guardados.

## 8. Integración continua con Jenkins

Jenkins corre en un contenedor ([`jenkins/`](jenkins/)) y ejecuta el pipeline definido en el [`Jenkinsfile`](Jenkinsfile) de la raíz del repositorio:

| Etapa | Qué hace |
|-------|----------|
| **Checkout** | Baja el código del repositorio de GitHub |
| **Tests de unidad** | `./mvnw test`: corre los 54 tests de unidad del backend (incluidos los dos del requisito 2) y publica el reporte en Jenkins |
| **Imagen Docker → Docker Hub** | Con **Jib** construye la imagen de la app en perfil prod (backend + frontend) y la sube a Docker Hub como [`guadayanez/blog`](https://hub.docker.com/r/guadayanez/blog), con el número de build y `latest` |

- **Cuándo corre:** Jenkins revisa el repositorio cada 5 minutos (`pollSCM`) y corre el pipeline si hay commits nuevos en `main`. También se puede lanzar a mano con **Build Now**.
- **Por qué Jib:** sube la imagen directo al registro sin necesitar Docker dentro de Jenkins, así el contenedor de Jenkins es más simple y no necesita acceso al Docker de la máquina.
- **Credenciales:** el token de Docker Hub se guarda como credencial de Jenkins (`dockerhub`) y el pipeline lo usa con `withCredentials`, así nunca queda escrito en el código ni en el log.

### Cómo configurarlo (una sola vez)

**1. Levantar Jenkins** (la primera vez construye la imagen con los plugins):

    cd jenkins
    docker compose up -d --build

**2. Desbloquearlo.** Abrir http://localhost:8081 y pegar la contraseña inicial, que se obtiene con:

    docker compose exec jenkins cat /var/jenkins_home/secrets/initialAdminPassword

Después elegir **Install suggested plugins** y crear el usuario administrador.

**3. Crear el token de Docker Hub.** En https://hub.docker.com → Account settings → **Personal access tokens** → *Generate new token*, con permiso **Read & Write**. Copiar el token (se muestra una sola vez).

**4. Cargar la credencial en Jenkins.** *Manage Jenkins* → **Credentials** → *System* → *Global credentials* → **Add Credentials**:

| Campo | Valor |
|-------|-------|
| Kind | Username with password |
| Username | `guadayanez` |
| Password | el token de Docker Hub |
| ID | `dockerhub` |

**5. Crear el job.** *New Item* → nombre `blog` → **Pipeline** → en la sección *Pipeline*:

| Campo | Valor |
|-------|-------|
| Definition | Pipeline script from SCM |
| SCM | Git |
| Repository URL | `https://github.com/GuadalupeYz/IngSwApp-Ya-ez.git` |
| Branch Specifier | `*/main` |
| Script Path | `Jenkinsfile` |

**6. Correrlo** con **Build Now**. La primera vez tarda varios minutos, porque baja las dependencias de Maven y Node. Al terminar:

- En Jenkins, las tres etapas en verde y el reporte de tests (*Test Result*).
- En Docker Hub, la imagen `guadayanez/blog` con los tags del build y `latest`.

### Desplegar la imagen publicada

El deploy del requisito 4 puede usar la imagen de Docker Hub en lugar de la construida localmente:

    cd deploy
    BLOG_IMAGE=guadayanez/blog:latest docker compose up -d
