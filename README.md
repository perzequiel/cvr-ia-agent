# 🤖 WhatsApp Conversational Agent

Agente conversacional inteligente para WhatsApp Business utilizando **Twilio API**, construido con Bun.js, Elysia.js y LangChain.js.

## 🚀 Características

- ✅ **Integración con Twilio WhatsApp API**
- 🧠 **IA conversacional con LangChain.js**
- 💾 **Memoria persistente en MongoDB**
- ⚡ **Alto rendimiento con Bun.js** (< 4s respuesta promedio)
- 🔒 **Rate limiting y prevención de loops**
- 📝 **Logging estructurado con Pino**
- 🐳 **Docker & Docker Compose ready**
- 🧪 **Tests con Vitest**
- 📊 **Health checks y monitoreo**
- 🎯 **Soporte para mensajes con media**
- 🔄 **Compatible con Meta API (opcional)**

## 📋 Requisitos

- **Bun.js** >= 1.0
- **MongoDB** >= 6.0
- **Cuenta de Twilio** con WhatsApp habilitado
- **API Key** de OpenAI o Anthropic

> 💡 **Nota**: Twilio ofrece un sandbox gratuito para desarrollo. Ver [TWILIO_SETUP.md](TWILIO_SETUP.md) para más detalles.

## ⚡ Quick Start

**¿Primera vez?** Sigue la [guía de inicio rápido con Twilio](QUICKSTART_TWILIO.md) - ¡listo en 10 minutos!

## 🛠️ Instalación

### 1. Clonar el repositorio

```bash
git clone <repository-url>
cd whatsapp-agent
```

### 2. Instalar dependencias

```bash
bun install
```

### 3. Configurar variables de entorno

```bash
cp .env.example .env
```

Edita `.env` con tus credenciales:

```env
# Twilio WhatsApp API
WHATSAPP_PROVIDER=twilio
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=tu_auth_token
TWILIO_PHONE_NUMBER=whatsapp:+14155238886

# LLM (OpenAI o Anthropic)
LLM_PROVIDER=openai
LLM_API_KEY=tu_api_key

# MongoDB
MONGO_URI=mongodb://localhost:27017/whatsapp-agent
```

> 📖 **Guía completa de configuración**: Ver [TWILIO_SETUP.md](TWILIO_SETUP.md)

### 4. Iniciar MongoDB (local o Docker)

```bash
# Con Docker
docker run -d -p 27017:27017 --name mongodb mongo:7

# O usa docker-compose (ver sección Docker)
```

### 5. Iniciar el servidor

```bash
# Desarrollo con hot-reload
bun dev

# Producción
bun start
```

El servidor estará disponible en `http://localhost:3000`

## 🐳 Docker

### Desarrollo con Docker Compose

```bash
# Iniciar todos los servicios
docker-compose up -d

# Ver logs
docker-compose logs -f app

# Detener servicios
docker-compose down
```

### Build manual

```bash
# Build imagen
docker build -t whatsapp-agent .

# Run container
docker run -p 3000:3000 --env-file .env whatsapp-agent
```

## 📡 Configuración de Webhook en Twilio

### Opción A: Sandbox (Desarrollo)

1. Ve a [Twilio Console > WhatsApp Sandbox](https://console.twilio.com/us1/develop/sms/try-it-out/whatsapp-learn)
2. Únete al sandbox enviando el código desde tu WhatsApp
3. En **Sandbox Configuration**, configura webhook:
   - **When a message comes in**: `https://tu-dominio.com/webhook` (POST)

### Opción B: Desarrollo Local con ngrok

```bash
# Instalar ngrok
brew install ngrok

# Exponer puerto 3000
ngrok http 3000

# Usar URL generada en Twilio webhook
# Ejemplo: https://abc123.ngrok.io/webhook
```

### Opción C: Producción

1. Solicita número de WhatsApp Business en Twilio
2. Configura webhook en número aprobado
3. Ver guía completa: [TWILIO_SETUP.md](TWILIO_SETUP.md)

## 🧪 Testing

```bash
# Ejecutar todos los tests
bun test

# Tests en modo watch
bun test:watch

# Con coverage
bun test -- --coverage
```

## 📚 API Endpoints

### Webhook

- `GET /webhook` - Verificación del webhook (Meta)
- `POST /webhook` - Recepción de mensajes

### Health Checks

- `GET /health` - Health check básico
- `GET /health/status` - Status detallado del sistema
- `GET /health/ready` - Readiness probe
- `GET /health/live` - Liveness probe

### Documentación

- `GET /swagger` - Documentación interactiva de la API

## 🏗️ Arquitectura

```
src/
├── api/                 # Endpoints HTTP
│   ├── webhook.ts      # WhatsApp webhook
│   └── health.ts       # Health checks
├── agents/             # Lógica del agente
│   └── whatsappAgent.ts
├── services/           # Servicios core
│   ├── whatsappClient.ts
│   ├── llmClient.ts
│   └── logger.ts
├── models/             # Modelos de datos
│   └── memory.ts       # MongoDB schemas
├── utils/              # Utilidades
│   ├── rateLimiter.ts
│   ├── dedupe.ts
│   └── templateManager.ts
├── config.ts           # Configuración
└── server.ts           # Bootstrap
```

## 🔧 Configuración Avanzada

### Cambiar proveedor de LLM

```env
# OpenAI
LLM_PROVIDER=openai
LLM_MODEL=gpt-4o-mini

# Anthropic
LLM_PROVIDER=anthropic
LLM_MODEL=claude-3-5-sonnet-20241022

# Mock (testing)
LLM_PROVIDER=mock
```

### Rate Limiting

```env
RATE_LIMIT_MAX_REQUESTS=10    # Mensajes por ventana
RATE_LIMIT_WINDOW_MS=60000    # Ventana en ms (1 minuto)
```

### Personalizar el agente

Edita el `SYSTEM_PROMPT` en `src/agents/whatsappAgent.ts`:

```typescript
const SYSTEM_PROMPT = `Tu personalidad y comportamiento aquí...`;
```

## 📊 Monitoreo

### Logs

Los logs se estructuran en formato JSON (producción) o pretty (desarrollo):

```bash
# Ver logs en producción
docker-compose logs -f app

# Filtrar por nivel
docker-compose logs app | grep ERROR
```

### Métricas

Accede a `/health/status` para ver:
- Estado de MongoDB
- Estadísticas de rate limiter
- Memoria del proceso
- Uptime

## 🚨 Troubleshooting

### El webhook no responde

1. Verifica que el `WHATSAPP_VERIFY_TOKEN` coincida
2. Asegúrate de que el servidor sea accesible públicamente (usa ngrok en desarrollo)
3. Revisa logs: `docker-compose logs app`

### Errores de MongoDB

```bash
# Reinicia MongoDB
docker-compose restart mongodb

# Verifica conexión
bun run -e "import {connectDatabase} from './src/models/memory.js'; await connectDatabase();"
```

### Rate limit excedido

Ajusta los límites en `.env` o resetea manualmente:

```typescript
rateLimiter.reset('userId');
```

## 🤝 Contribución

1. Fork el proyecto
2. Crea una rama: `git checkout -b feature/nueva-funcionalidad`
3. Commit cambios: `git commit -am 'Agrega nueva funcionalidad'`
4. Push: `git push origin feature/nueva-funcionalidad`
5. Abre un Pull Request

## 📄 Licencia

MIT License - ver `LICENSE` para más detalles

## 🔗 Recursos

- [Meta WhatsApp Business API](https://developers.facebook.com/docs/whatsapp)
- [Bun.js Documentation](https://bun.sh/docs)
- [Elysia.js Documentation](https://elysiajs.com)
- [LangChain.js Documentation](https://js.langchain.com)

## 💡 Tips

- **Desarrollo local**: Usa [ngrok](https://ngrok.com) para exponer tu webhook
- **Producción**: Deploy en servicios como Railway, Render, o AWS
- **Escalabilidad**: Considera usar Redis para rate limiting y deduplicación
- **Seguridad**: Habilita validación de firma de webhook en producción

---

**Hecho con ❤️ usando Bun.js**
