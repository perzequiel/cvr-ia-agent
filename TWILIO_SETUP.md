# 📱 Configuración con Twilio WhatsApp

Guía completa para configurar el agente conversacional usando Twilio API para WhatsApp.

## 🎯 ¿Por qué Twilio?

Twilio ofrece una API sencilla y flexible para WhatsApp Business con:
- ✅ Setup más rápido que Meta API oficial
- ✅ Menos requisitos de verificación
- ✅ Ideal para prototipos y MVPs
- ✅ Soporte para sandbox en desarrollo
- ✅ Precios claros y predecibles

## 📋 Requisitos

1. Cuenta de Twilio (crear en [twilio.com](https://www.twilio.com/try-twilio))
2. Número de teléfono con WhatsApp habilitado (o usar sandbox para desarrollo)
3. MongoDB (local o en la nube)
4. API Key de OpenAI o Anthropic

## 🚀 Setup Paso a Paso

### 1. Crear Cuenta de Twilio

1. Ve a [Twilio Console](https://www.twilio.com/console)
2. Regístrate o inicia sesión
3. Verifica tu email y número de teléfono

### 2. Configurar WhatsApp Sandbox (Desarrollo)

El sandbox permite probar sin necesitar aprobación de WhatsApp Business:

1. En Twilio Console, ve a **Messaging > Try it out > Send a WhatsApp message**
2. Sigue las instrucciones:
   - Envía un mensaje desde tu WhatsApp personal a tu número de sandbox de Twilio
   - Ejemplo: Envía `join <sandbox-word>` a `+1 415 523 8886`
3. Una vez conectado, verás tu número sandbox

**Ejemplo:**
```
Envía desde WhatsApp:
  join correct-horse

A: +1 415 523 8886
```

### 3. Obtener Credenciales

En Twilio Console:

1. **Account SID**: Copia desde el dashboard principal
2. **Auth Token**: Haz clic en "Show" para revelarlo
3. **Número de WhatsApp**:
   - Sandbox: `whatsapp:+14155238886` (o el tuyo)
   - Producción: Tu número aprobado con formato `whatsapp:+1234567890`

### 4. Configurar Variables de Entorno

Edita tu archivo `.env`:

```env
# WhatsApp Provider
WHATSAPP_PROVIDER=twilio

# Twilio Configuration
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token_here
TWILIO_PHONE_NUMBER=whatsapp:+14155238886

# LLM Configuration
LLM_PROVIDER=openai
LLM_API_KEY=sk-...
LLM_MODEL=gpt-4o-mini

# MongoDB
MONGO_URI=mongodb://localhost:27017/whatsapp-agent
```

### 5. Configurar Webhook en Twilio

1. En Twilio Console, ve a **Messaging > Settings > WhatsApp Sandbox Settings**
2. En "WHEN A MESSAGE COMES IN", configura:
   ```
   https://tu-dominio.com/webhook
   ```
   - Método: `HTTP POST`
3. (Opcional) En "STATUS CALLBACK URL":
   ```
   https://tu-dominio.com/webhook/status
   ```

**Para desarrollo local, usa ngrok:**
```bash
# Instalar ngrok
brew install ngrok  # macOS

# Exponer puerto 3000
ngrok http 3000

# Usa la URL HTTPS generada, ej:
# https://abc123.ngrok.io/webhook
```

### 6. Iniciar el Servidor

```bash
# Instalar dependencias
bun install

# Iniciar MongoDB
make mongodb-start

# Iniciar servidor
bun dev
```

Tu servidor estará en `http://localhost:3000`

### 7. Probar la Integración

#### Opción A: Enviar mensaje desde WhatsApp

1. Abre WhatsApp en tu teléfono
2. Envía un mensaje al número de sandbox de Twilio
3. Deberías recibir una respuesta del bot

#### Opción B: Test con script

```bash
# Probar webhook localmente
./scripts/test-webhook-twilio.sh http://localhost:3000/webhook "whatsapp:+15551234567" "Hola bot"
```

## 📊 Verificar que Funciona

1. **Logs del servidor:**
   ```bash
   # Deberías ver:
   Twilio webhook received
   Processing incoming message
   Twilio WhatsApp message sent successfully
   ```

2. **En Twilio Console:**
   - Ve a **Monitor > Logs > Messaging**
   - Verás los mensajes enviados y recibidos

3. **En tu WhatsApp:**
   - Envía: "Hola, ¿cómo estás?"
   - Deberías recibir una respuesta del bot en ~2-3 segundos

## 🔧 Configuración Avanzada

### Validar Firma de Twilio (Seguridad)

Para producción, descomenta la validación de firma en `src/api/webhook.ts`:

```typescript
// Descomentar estas líneas:
const signature = headers['x-twilio-signature'];
if (signature) {
  const url = `${headers['x-forwarded-proto'] || 'https'}://${headers.host}/webhook`;
  const isValid = WhatsAppClient.validateSignature(
    signature as string,
    url,
    payload as any
  );
  if (!isValid) {
    logger.warn('Invalid Twilio signature');
    set.status = 403;
    return '<?xml version="1.0" encoding="UTF-8"?><Response></Response>';
  }
}
```

### Soporte para Media (Imágenes, Documentos)

El webhook ya detecta mensajes con media. Para procesarlos:

```typescript
if (NumMedia && parseInt(NumMedia) > 0) {
  const mediaUrl = payload.MediaUrl0;
  const mediaType = payload.MediaContentType0;

  // Procesar imagen/documento aquí
  // Puedes descargarla, analizarla con IA, etc.
}
```

### Respuestas con Media

```typescript
// Enviar imagen
await whatsappClient.sendMediaMessage(
  'whatsapp:+15551234567',
  'Aquí está tu imagen',
  'https://example.com/image.jpg'
);
```

## 🌐 Pasar a Producción

### 1. Solicitar Número de WhatsApp Business

1. En Twilio Console: **Messaging > Senders > WhatsApp senders**
2. Click **Request to enable WhatsApp**
3. Completa el formulario:
   - Nombre del negocio
   - Sitio web
   - Descripción del caso de uso
4. Espera aprobación (1-3 días)

### 2. Templates Aprobados

WhatsApp Business requiere templates pre-aprobados para mensajes iniciados por el negocio:

1. En Twilio Console: **Messaging > Content Editor**
2. Crea templates (ej: "welcome_message", "order_confirmation")
3. Espera aprobación de WhatsApp

### 3. Configurar Dominio de Producción

```bash
# Configurar webhook en Twilio
https://tu-dominio.com/webhook

# Asegúrate de tener HTTPS válido
# Usa Let's Encrypt, Cloudflare, o tu proveedor de SSL
```

## 💰 Costos de Twilio

### Sandbox (Gratis)
- Desarrollo ilimitado
- Solo usuarios que se unan con código

### Producción
- **Conversaciones entrantes**: ~$0.005 por mensaje
- **Conversaciones salientes**: ~$0.025 por mensaje
- **Variables por país**

Ver precios actualizados: [Twilio WhatsApp Pricing](https://www.twilio.com/whatsapp/pricing)

## 🐛 Troubleshooting

### "Webhook no recibe mensajes"

1. **Verifica que el webhook esté configurado:**
   ```bash
   curl https://tu-dominio.com/webhook
   # Debería responder con status: ok
   ```

2. **Revisa logs de Twilio:**
   - Console > Monitor > Logs > Errors

3. **Verifica ngrok (desarrollo):**
   ```bash
   # Verifica que ngrok esté corriendo
   curl http://localhost:4040/api/tunnels
   ```

### "Message failed to send"

1. **Verifica credenciales:**
   ```bash
   # Test con curl
   curl -X POST "https://api.twilio.com/2010-04-01/Accounts/$TWILIO_ACCOUNT_SID/Messages.json" \
   --data-urlencode "From=whatsapp:+14155238886" \
   --data-urlencode "Body=Test" \
   --data-urlencode "To=whatsapp:+1555123456" \
   -u $TWILIO_ACCOUNT_SID:$TWILIO_AUTH_TOKEN
   ```

2. **Verifica formato del número:**
   - Debe ser: `whatsapp:+[country_code][number]`
   - Ejemplo: `whatsapp:+15551234567`

### "Rate limit errors"

Twilio tiene límites por defecto:
- Ajusta `RATE_LIMIT_MAX_REQUESTS` en `.env`
- O solicita aumento de límites a Twilio Support

## 📚 Recursos Adicionales

- [Twilio WhatsApp API Docs](https://www.twilio.com/docs/whatsapp/api)
- [Twilio WhatsApp Quick Start](https://www.twilio.com/docs/whatsapp/quickstart)
- [Twilio Console](https://console.twilio.com)
- [WhatsApp Business Policy](https://www.whatsapp.com/legal/business-policy)

## 🔄 Migrar de Meta API a Twilio

Si ya tienes el proyecto con Meta API:

1. **Actualiza `.env`:**
   ```env
   WHATSAPP_PROVIDER=twilio
   # Añade credenciales de Twilio
   ```

2. **El código soporta ambos:**
   - El proyecto detecta automáticamente el provider

3. **Sin cambios de código necesarios**

## ⚡ Comparación: Twilio vs Meta API

| Característica | Twilio | Meta API |
|----------------|--------|----------|
| Setup inicial | ⭐⭐⭐⭐⭐ Fácil | ⭐⭐⭐ Medio |
| Sandbox desarrollo | ✅ Sí | ❌ No |
| Aprobación negocio | Rápido (días) | Lento (semanas) |
| Costos | Por mensaje | Gratis (límites) |
| Documentación | Excelente | Buena |
| Soporte | 24/7 | Community |
| Templates | Requeridos | Requeridos |
| Límites API | Configurables | Estrictos |

## 🎯 Próximos Pasos

1. ✅ Configurar sandbox y probar
2. ✅ Integrar con tu LLM preferido
3. ✅ Personalizar el agente conversacional
4. ⬜ Solicitar número de producción
5. ⬜ Crear templates aprobados
6. ⬜ Deploy a producción

---

**¿Preguntas?** Abre un issue en GitHub o consulta la documentación de Twilio.

**¡Listo para crear tu agente conversacional! 🚀**
