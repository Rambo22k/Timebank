# Auditoría de seguridad de TimeBank

**Fecha:** 2026-11-17  
**Alcance:** código local, configuración y migraciones versionadas. No se ejecutaron migraciones ni pruebas destructivas contra el proyecto remoto.

## Diagnóstico inicial

TimeBank es una aplicación Angular 22/Ionic 9 con Supabase Auth y PostgreSQL. Usa Supabase JS en el navegador con PKCE, renovación automática de sesión y sesiones persistentes. Las rutas privadas tienen guards de Angular; las autorizaciones reales dependen de RLS, grants y funciones SQL.

Hallazgos principales:

- **Permisos excesivos sobre `skills`:** las concesiones de tabla permitían a una cuenta autenticada editar campos reservados a moderación, incluidos `status`, `moderation_note`, `moderated_by` e `is_featured`, aunque la política restringía las filas a su propietario. Se añadieron permisos por columna y una RPC administrativa auditada.
- **Contraseñas:** registro aceptaba seis caracteres, mientras los flujos de cambio/recuperación pedían ocho. La configuración local de Supabase no exigía complejidad ni reautenticación segura para cambios.
- **Secretos locales:** `.gitignore` no excluía `.env`.
- **Dependencias:** la auditoría inicial encontró 3 vulnerabilidades críticas, 5 altas y 10 moderadas en dependencias instaladas; incluía Angular build/CLI, Vitest y paquetes transitivos.
- **Configuración externa sin verificar:** no se pudo inspeccionar el estado efectivo de RLS, Auth, Storage, SMTP ni secretos en el proyecto remoto. La configuración local no demuestra que el Dashboard tenga los mismos valores.
- **Credencial compartida fuera del repositorio:** una contraseña de aplicación de Gmail fue compartida en una conversación anterior. No apareció en los archivos o blobs revisados, pero debe revocarse y reemplazarse en Google; no la reutilices.

El escaneo de archivos y de los 534 blobs alcanzables del historial no encontró claves privadas, claves `sb_secret`, JWT de `service_role`, secretos de Google OAuth ni credenciales SMTP con patrones de alta confianza. La clave JWT `anon` existente en `src/environments` es una clave pública antigua de Supabase, no una `service_role`; el código la usa como valor público. Supabase recomienda migrar a una Publishable Key cuando esté disponible.

## Cambios realizados

- `.gitignore`: excluye `.env` y `.env.*`, conservando los archivos de ejemplo.
- `supabase/config.toml`: exige 8 caracteres, minúscula, mayúscula y número; también activa el cambio seguro de contraseña.
- Formularios de registro, cambio y recuperación: comparten validadores para los mismos requisitos. El inicio de sesión mantiene compatibilidad con cuentas antiguas.
- `supabase/migrations/20261117120000_restrict_skill_moderation_fields.sql`: limita columnas modificables por usuarios y crea `moderate_skill`, que comprueba el rol admin, valida la nota, modifica campos de moderación y escribe en la auditoría.
- `admin.service.ts`: usa la RPC anterior para retirar una habilidad; `skills.service.ts` omite `is_featured` y deja que actúe el valor predeterminado seguro de la tabla.
- `password-policy.ts` y su spec: centralizan y prueban la política de contraseña.
- `package.json` y `package-lock.json`: se actualizaron Angular a 22.2.6, Angular CLI/build a 22.2.7, Vitest a 4.1.12 y parches compatibles de ESLint/TypeScript-ESLint.

No se cambiaron las pantallas ni se eliminaron funcionalidades.

## Estado de las 20 medidas

| # | Medida | Estado | Evidencia / pendiente |
|---|---|---|---|
| 1 | Protección de API keys | IMPLEMENTADA, PERO NO VERIFICADA | No se encontraron claves privadas en el código. La clave `anon` es pública/legacy; sustituir por Publishable Key desde Supabase y revisar los secretos remotos. |
| 2 | Secretos en Git | IMPLEMENTADA Y VERIFICADA | `.env` ignorado; escaneo de archivos versionados e historial sin secretos de alta confianza. |
| 3 | Claves públicas y RLS | IMPLEMENTADA, PERO NO VERIFICADA | El cliente usa la clave pública; RLS es el control real. Falta probar el proyecto remoto con usuarios anon/authenticated. |
| 4 | Row-Level Security | IMPLEMENTADA, PERO NO VERIFICADA | Las migraciones locales habilitan RLS en 33/33 tablas detectadas. El remoto no se consultó ni se aplicaron migraciones. |
| 5 | Información sensible | IMPLEMENTADA, PERO NO VERIFICADA | Hay perfil privado y bucket privado para documentos de identidad. Confirmar políticas remotas, retención y acceso administrativo. |
| 6 | Rutas privadas | IMPLEMENTADA, PERO NO VERIFICADA | Guards para las rutas privadas/admin; no reemplazan RLS y no se verificó el flujo con sesión expirada en UI. |
| 7 | Acceso a registros por ID | IMPLEMENTADA, PERO NO VERIFICADA | Políticas/RPCs restringen lectura y escritura por usuario en las migraciones locales; falta prueba directa al API remoto. |
| 8 | Manipulación de campos | IMPLEMENTADA, PERO NO VERIFICADA | Campos de créditos/roles dependen de RPCs; nueva migración cierra edición de metadatos de moderación de habilidades. Requiere aplicar y probar en Supabase. |
| 9 | Sesiones | IMPLEMENTADA, PERO NO VERIFICADA | PKCE, persistencia y refresh automático habilitados; el token persiste en almacenamiento del navegador y no se simuló expiración. |
| 10 | Contraseñas | IMPLEMENTADA, PERO NO VERIFICADA | Auth de Supabase; formularios locales ahora exigen 8 caracteres con letras mayúsculas/minúsculas y número. Aplicar también los ajustes en Dashboard/servidor. |
| 11 | Rate limiting | REQUIERE CONFIGURACIÓN EXTERNA | Supabase Auth tiene límites propios; confirmar límites remotos y definir límites para RPCs/operaciones sensibles. |
| 12 | Protección contra bots | REQUIERE CONFIGURACIÓN EXTERNA | CAPTCHA no está habilitado. Elegir Turnstile o hCaptcha, configurar clave privada y probar registro/reset en Supabase. |
| 13 | Consultas seguras | IMPLEMENTADA, PERO NO VERIFICADA | El cliente usa Supabase Query Builder/RPC; no se halló uso de `innerHTML`/SQL dinámico en las búsquedas realizadas. Completar revisión de todas las funciones contra el esquema remoto. |
| 14 | Validación de entradas | IMPLEMENTADA, PERO NO VERIFICADA | Formularios, restricciones SQL y RPCs validan formatos/longitudes; los validadores de contraseña tienen pruebas unitarias. |
| 15 | Sanitización/XSS | IMPLEMENTADA, PERO NO VERIFICADA | Angular interpola texto escapado y no se encontró uso de `innerHTML` ni bypass de sanitización. Falta prueba dinámica de payloads en la app. |
| 16 | Archivos y Storage | IMPLEMENTADA, PERO NO VERIFICADA | Buckets definen MIME/tamaño y políticas de propietario; el navegador comprueba tipo/tamaño. El MIME puede falsificarse y no hay análisis antivirus/firma de contenido. |
| 17 | Minimización de datos | IMPLEMENTADA, PERO NO VERIFICADA | Los servicios consultados seleccionan campos explícitos; revisar cada endpoint y tablas expuestas con el estado remoto. |
| 18 | Security headers | REQUIERE CONFIGURACIÓN EXTERNA | No se encontró configuración de hosting. Añadir CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy` y `frame-ancestors` en el proveedor, y probar Google Fonts/Supabase/OAuth. |
| 19 | HTTPS | REQUIERE CONFIGURACIÓN EXTERNA | Las URLs de Supabase del cliente son HTTPS, pero el repo no fija el dominio ni la redirección HTTPS del hosting. `ionic serve` permanece en HTTP local para desarrollo. |
| 20 | Dependencias | PENDIENTE | `npm audit --omit=dev`: 0 hallazgos runtime. `npm audit`: 22 hallazgos altos, 0 críticos/moderados, en herramientas de desarrollo. npm no ofrece un conjunto completo compatible; algunas correcciones implican cambios de major o no tienen arreglo. |

## Pruebas y resultados

- `npm run build`: **pasa** (Angular build de producción, 901.21 kB de chunks iniciales sin comprimir).
- `npm run lint`: **pasa**.
- `npm test -- --watch=false`: **pasa**, 2 archivos / 4 pruebas. Incluye la política de contraseñas; no es una suite completa de seguridad.
- `npm audit --omit=dev`: **0 vulnerabilidades**.
- `npm audit`: **22 altas** en dependencias de desarrollo. Se evitó `--force` y no se hicieron downgrades de major.
- Escaneo estático de SQL: **33/33 tablas** definidas en las migraciones locales tienen RLS habilitado. No verifica las políticas efectivamente desplegadas.
- Sin pruebas de manipulación de perfil/habilidad/rol, consultas directas con usuarios anon/authenticated, acceso a Storage ni límites reales: requieren roles y un entorno Supabase aislado; no se probaron contra datos reales.

## Configuración manual pendiente

### Supabase

1. Revisa y aplica la migración `20261117120000_restrict_skill_moderation_fields.sql` en la base correcta. Antes, confirma que el esquema remoto contiene todas las columnas indicadas y conserva una copia/plan de reversión. La migración no borra datos.
2. En **Authentication → Settings/Security**, configura longitud mínima 8, requisitos de contraseña, cambio seguro, confirmación de correo y límites de solicitudes. `supabase/config.toml` solo afecta el proyecto remoto cuando se sincroniza explícitamente.
3. Habilita CAPTCHA (Turnstile o hCaptcha) solo después de guardar el secreto del proveedor en el Dashboard y probar el frontend.
4. En **Authentication → URL Configuration**, conserva URLs locales para desarrollo y añade exclusivamente el dominio real y rutas de callback/reset cuando se publique.
5. En **API Keys**, cambia la clave `anon` legacy por la Publishable Key generada para el proyecto y reemplázala en los archivos `src/environments/environment*.ts`. Nunca coloques `service_role`/secret keys allí.
6. Revisa SMTP/Auth, políticas RLS de Storage y secretos de Edge Functions directamente en el Dashboard; este informe no confirma esos valores remotos.

### Google y correo

Revoca la contraseña de aplicación Gmail compartida previamente y crea otra. Guarda la nueva exclusivamente en la configuración SMTP de Supabase; nunca en Angular, `.env` versionado, commits ni logs. Verifica que los secretos de Google OAuth y cifrado permanezcan solo en Edge Functions.

### Hosting

Configura HTTPS forzado y cabeceras de seguridad en el proveedor elegido. No hay una plataforma de hosting identificada en el repositorio, así que no se añadió una configuración específica. Empieza con CSP en modo report-only; permite solo orígenes usados (app, Supabase, Google OAuth y fuentes), corrige reportes y luego aplícala. Añade HSTS cuando el dominio esté estable y servido únicamente por HTTPS.

## Riesgos pendientes antes de publicar

- Aplicar y verificar la nueva migración y todas las políticas del proyecto remoto.
- Resolver los 22 avisos altos del árbol de desarrollo; no iniciar servidores de desarrollo abiertos a redes no confiables mientras se evalúan.
- Rotar la contraseña de aplicación Gmail compartida previamente.
- Configurar en servidor Supabase la misma política de contraseñas, rate limits, CAPTCHA, SMTP, URL allowlist y confirmación de email.
- Validar headers/HTTPS en el host real y revisar CSP en navegador.
- Ejecutar pruebas negativas con dos usuarios de prueba en un proyecto Supabase aislado, sin datos de producción.
- Confirmar que el proveedor de identidad no devuelve tokens en logs y que se aplica retención adecuada a documentos de identidad.

Esta auditoría no certifica que TimeBank sea completamente seguro ni que esté listo para producción; el estado remoto y el hosting siguen pendientes de verificación.
