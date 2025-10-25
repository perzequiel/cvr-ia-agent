# ⚡ Quick Start - Twilio WhatsApp

Guía de inicio rápido para tener tu agente conversacional funcionando en **menos de 10 minutos**.

## 📋 Antes de Empezar

Necesitarás:
- [ ] Cuenta de Twilio (gratis) - [Crear aquí](https://www.twilio.com/try-twilio)
- [ ] API Key de OpenAI o Anthropic
- [ ] Bun.js instalado
- [ ] MongoDB (local o Docker)

## 🚀 Paso 1: Configurar Twilio (2 minutos)

### 1.1 Crear cuenta
1. Ve a https://www.twilio.com/try-twilio
2. Regístrate con tu email
3. Verifica tu cuenta

### 1.2 Unirse al WhatsApp Sandbox
1. En Twilio Console, busca "WhatsApp Sandbox"
2. Verás un código como: `join correct-horse`
3. Desde tu WhatsApp personal, envía ese código a: `+1 415 523 8886`
4. Recibirás confirmación en WhatsApp

### 1.3 Copiar credenciales
En Twilio Console (dashboard principal):
- **Account SID**: `ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`
- **Auth Token**: Click "Show" para revelarlo
- **Sandbox Number**: Aparece en la página del sandbox (ej: `+1 415 523 8886`)

## 💻 Paso 2: Configurar el Proyecto (3 minutos)

### 2.1 Clonar e instalar
```bash
# Si aún no lo has hecho
git clone <tu-repo>
cd whatsapp-agent

# Instalar dependencias
bun install
```

### 2.2 Configurar variables de entorno
```bash
# Copiar template
cp .env.example .env

# Editar .env
nano .env  # o usa tu editor favorito
```

**Edita `.env` con tus credenciales:**
```env
PORT=3000
NODE_ENV=development

# Twilio WhatsApp
WHATSAPP_PROVIDER=twilio
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx  # Tu Account SID
TWILIO_AUTH_TOKEN=tu_auth_token_aqui                   # Tu Auth Token
TWILIO_PHONE_NUMBER=whatsapp:+14155238886              # Tu número sandbox

# LLM (OpenAI)
LLM_PROVIDER=openai
LLM_API_KEY=sk-...                                     # Tu API key
LLM_MODEL=gpt-4o-mini
LLM_TEMPERATURE=0.7

# MongoDB
MONGO_URI=mongodb://localhost:27017/whatsapp-agent

# Logs
LOG_LEVEL=info
```

### 2.3 Iniciar MongoDB
```bash
# Opción A: Docker (recomendado)
make mongodb-start

# Opción B: Local (si ya tienes MongoDB)
# Asegúrate que esté corriendo en puerto 27017
```

## 🌐 Paso 3: Exponer Webhook con ngrok (2 minutos)

### 3.1 Instalar ngrok
```bash
# macOS
brew install ngrok

# Linux
curl -s https://ngrok-agent.s3.amazonaws.com/ngrok.asc | \
  sudo tee /etc/apt/trusted.gpg.d/ngrok.asc >/dev/null && \
  echo "deb https://ngrok-agent.s3.amazonaws.com buster main" | \
  sudo tee /etc/apt/sources.list.d/ngrok.list && \
  sudo apt update && sudo apt install ngrok

# Windows
# Descargar de: https://ngrok.com/download
```

### 3.2 Exponer puerto 3000
```bash
ngrok http 3000
```

**Verás algo como:**
```
Session Status                online
Account                       tu_email@example.com
Forwarding                    https://abc123.ngrok.io -> http://localhost:3000
```

**Copia la URL HTTPS**: `https://abc123.ngrok.io`

## ⚙️ Paso 4: Configurar Webhook en Twilio (1 minuto)

1. Ve a Twilio Console > WhatsApp Sandbox Settings
2. En **"When a message comes in"**:
   - URL: `https://abc123.ngrok.io/webhook`
   - Método: `HTTP POST`
3. Click **Save**

## ▶️ Paso 5: Iniciar el Servidor (1 minuto)

```bash
# Iniciar servidor en modo desarrollo
bun dev
```

**Deberías ver:**
```
🚀 Server running at http://0.0.0.0:3000
MongoDB connected successfully
Agent initialized
```

## 🎉 Paso 6: ¡Probar! (1 minuto)

### Desde WhatsApp:
1. Abre WhatsApp en tu teléfono
2. Busca la conversación con el sandbox de Twilio
3. Envía: `Hola, ¿cómo estás?`
4. En ~2-3 segundos deberías recibir una respuesta del bot 🤖

### Desde terminal (opcional):
```bash
# Test webhook
./scripts/test-webhook-twilio.sh

# Enviar mensaje programáticamente
bun examples/twilio-send-message.ts
```

## ✅ Verificar que Funciona

### En el servidor (terminal donde corre `bun dev`):
```
[INFO] Twilio webhook received
[INFO] Processing incoming message
[INFO] Twilio WhatsApp message sent successfully
[INFO] message.complete completed in 2341ms
```

### En WhatsApp:
- Deberías recibir respuesta del bot
- El bot mantiene contexto de conversación
- Responde en español por defecto

### En Twilio Console:
- Ve a **Monitor > Logs > Messaging**
- Verás los mensajes enviados/recibidos

## 🎨 Personalizar el Bot

### Cambiar la personalidad:
Edita `src/agents/whatsappAgent.ts`:

```typescript
const SYSTEM_PROMPT = `
Eres un asistente virtual para [TU NEGOCIO].

Tu personalidad:
- Amigable y profesional
- Experto en [TU ÁREA]
- [MÁS CARACTERÍSTICAS]

Instrucciones:
- Siempre saluda con entusiasmo
- [MÁS INSTRUCCIONES]
`;
```

### Cambiar modelo LLM:
En `.env`:
```env
# OpenAI GPT-4
LLM_PROVIDER=openai
LLM_MODEL=gpt-4o

# Anthropic Claude
LLM_PROVIDER=anthropic
LLM_MODEL=claude-3-5-sonnet-20241022

# Mock (testing sin API)
LLM_PROVIDER=mock
```

### Ajustar rate limiting:
En `.env`:
```env
RATE_LIMIT_MAX_REQUESTS=20    # Mensajes por ventana
RATE_LIMIT_WINDOW_MS=60000    # Ventana de 1 minuto
```

## 🐛 Problemas Comunes

### ❌ "Error: Invalid credentials"
**Solución**: Verifica TWILIO_ACCOUNT_SID y TWILIO_AUTH_TOKEN en `.env`

### ❌ "Webhook not receiving messages"
**Soluciones**:
1. Verifica que ngrok esté corriendo
2. Confirma URL en Twilio Console
3. Asegúrate que el servidor esté corriendo (`bun dev`)

### ❌ "MongoDB connection error"
**Soluciones**:
1. Verifica que MongoDB esté corriendo: `docker ps`
2. O inicia: `make mongodb-start`
3. Verifica MONGO_URI en `.env`

### ❌ "LLM timeout"
**Soluciones**:
1. Verifica LLM_API_KEY en `.env`
2. Aumenta timeout: `LLM_TIMEOUT=20000`
3. Prueba con `LLM_PROVIDER=mock` para descartar

### ❌ "No response from bot"
**Soluciones**:
1. Revisa logs del servidor
2. Verifica que estés usando el número sandbox correcto
3. Asegúrate de haberte unido al sandbox

## 📚 Próximos Pasos

- 📖 Lee la [guía completa de Twilio](TWILIO_SETUP.md)
- 🔧 Personaliza el agente en `src/agents/whatsappAgent.ts`
- 🎨 Ajusta rate limiting y configuraciones
- 📊 Revisa los logs y estadísticas en `/health/status`
- 🚀 Cuando estés listo, solicita número de producción en Twilio

## 💡 Tips

- **Logs en vivo**: Abre otra terminal y ejecuta `docker-compose logs -f app`
- **Ver base de datos**: Usa MongoDB Compass: `mongodb://localhost:27017/whatsapp-agent`
- **Debugging**: Cambia `LOG_LEVEL=debug` en `.env` para más detalles
- **Resetear conversación**: El bot mantiene historial. Para limpiar, usa el endpoint o DB

## 🆘 Ayuda

- **Documentación completa**: [README.md](README.md)
- **Setup detallado**: [TWILIO_SETUP.md](TWILIO_SETUP.md)
- **Migración desde Meta**: [TWILIO_MIGRATION.md](TWILIO_MIGRATION.md)
- **Deployment**: [DEPLOYMENT.md](DEPLOYMENT.md)

---

**¡Disfruta tu agente conversacional! 🎉**

Si algo no funciona, revisa los logs con `bun dev` y verifica cada paso de esta guía.
