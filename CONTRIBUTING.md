# Contributing to WhatsApp Agent

¡Gracias por tu interés en contribuir! Este documento proporciona guías para contribuir al proyecto.

## 🚀 Quick Start

1. Fork el repositorio
2. Clona tu fork: `git clone https://github.com/tu-usuario/whatsapp-agent.git`
3. Crea una rama: `git checkout -b feature/mi-funcionalidad`
4. Instala dependencias: `bun install`
5. Realiza tus cambios
6. Ejecuta tests: `bun test`
7. Commit: `git commit -am 'Descripción del cambio'`
8. Push: `git push origin feature/mi-funcionalidad`
9. Abre un Pull Request

## 📋 Código de Conducta

- Sé respetuoso y constructivo
- Acepta feedback con mente abierta
- Enfócate en lo mejor para el proyecto
- Ayuda a otros colaboradores

## 🛠️ Desarrollo

### Estructura del Proyecto

```
src/
├── api/          # Endpoints HTTP
├── agents/       # Lógica de agentes IA
├── services/     # Servicios core (WhatsApp, LLM, etc.)
├── models/       # Modelos de datos y DB
├── utils/        # Utilidades
├── config.ts     # Configuración
└── server.ts     # Bootstrap del servidor
```

### Convenciones de Código

- Usa **TypeScript** con tipos explícitos
- Sigue el estilo de código existente
- Documenta funciones públicas con JSDoc
- Nombres de variables en **camelCase**
- Nombres de archivos en **camelCase**
- Usa **async/await** en lugar de promesas
- Prefiere **const** sobre **let**

### Ejemplo de función bien documentada

```typescript
/**
 * Process a WhatsApp message and generate a response
 * @param userId - The WhatsApp user ID
 * @param message - The text message from the user
 * @returns The generated response text
 */
async function processMessage(userId: string, message: string): Promise<string> {
  // Implementation
}
```

## 🧪 Testing

- Escribe tests para nuevas funcionalidades
- Asegúrate de que todos los tests pasen: `bun test`
- Mantén coverage > 70%

```bash
# Run tests
bun test

# Watch mode
bun test:watch

# Coverage
bun test -- --coverage
```

## 📝 Commits

Usa mensajes de commit descriptivos:

```
feat: añade soporte para mensajes de audio
fix: corrige bug en rate limiter
docs: actualiza README con ejemplos
test: añade tests para webhook
refactor: mejora estructura del agente
perf: optimiza consultas a MongoDB
```

### Formato de Commit

```
<tipo>(<scope>): <descripción>

[cuerpo opcional]

[footer opcional]
```

**Tipos:**
- `feat`: Nueva funcionalidad
- `fix`: Corrección de bug
- `docs`: Documentación
- `style`: Formato, no afecta lógica
- `refactor`: Refactorización
- `perf`: Mejora de performance
- `test`: Tests
- `chore`: Tareas de mantenimiento

## 🔍 Code Review

Los Pull Requests serán revisados considerando:

- ✅ Código limpio y legible
- ✅ Tests pasando
- ✅ Documentación actualizada
- ✅ Sin conflictos con main
- ✅ Sigue convenciones del proyecto
- ✅ Sin warnings de TypeScript
- ✅ Performance no degradada

## 🐛 Reportando Bugs

Usa GitHub Issues con la siguiente información:

```markdown
## Descripción
Descripción clara del bug

## Para Reproducir
1. Paso 1
2. Paso 2
3. Ver error

## Comportamiento Esperado
Lo que debería pasar

## Comportamiento Actual
Lo que realmente pasa

## Entorno
- OS: [e.g., macOS 14]
- Bun: [e.g., 1.0.0]
- Node: [e.g., 20.x]

## Logs
```
Pega logs relevantes
```
```

## 💡 Solicitando Features

Para solicitar una nueva funcionalidad:

1. Verifica que no exista un issue similar
2. Crea un issue describiendo:
   - El problema que resuelve
   - Propuesta de solución
   - Casos de uso
   - Impacto estimado

## 📚 Documentación

- Actualiza README.md si cambias funcionalidad
- Documenta nuevos endpoints en Swagger
- Añade ejemplos en `/examples` si es relevante
- Actualiza CHANGELOG.md

## 🔐 Seguridad

Si encuentras una vulnerabilidad de seguridad:

1. **NO** abras un issue público
2. Envía un email a [security@example.com]
3. Incluye descripción detallada
4. Proporciona PoC si es posible

## 📦 Releases

Los releases siguen [Semantic Versioning](https://semver.org/):

- **MAJOR**: Cambios incompatibles
- **MINOR**: Nueva funcionalidad compatible
- **PATCH**: Correcciones de bugs

## 🙏 Agradecimientos

Gracias a todos los contribuidores que ayudan a mejorar este proyecto.

## 📄 Licencia

Al contribuir, aceptas que tus contribuciones se licencien bajo la licencia MIT del proyecto.

---

¿Preguntas? Abre un issue o contacta a los maintainers.
