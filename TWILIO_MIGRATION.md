# 🔄 Migración a Twilio - Resumen de Cambios

## ✅ Cambios Implementados

El proyecto ha sido actualizado para usar **Twilio WhatsApp API** como proveedor principal. Aquí está el resumen de todos los cambios:

### 1. Configuración (`src/config.ts`)

**Antes (Meta API):**
```typescript
whatsapp: {
  token: string;
  verifyToken: string;
  phoneNumberId: string;
}
```

**Ahora (Twilio):**
```typescript
whatsapp: {
  provider: 'twilio' | 'meta';  // Selecciona el proveedor
  accountSid: string;            // Twilio Account SID
  authToken: string;             // Twilio Auth Token
  phoneNumber: string;           // whatsapp:+1234567890
  // Meta credentials (opcional)
}
```

### 2. Cliente WhatsApp (`src/services/whatsappClient.ts`)

**Cambios principales:**
- ✅ Usa Twilio REST API en lugar de Meta Graph API
- ✅ Autenticación con Basic Auth (SID + Token)
- ✅ Formato de número: `whatsapp:+1234567890`
- ✅ Soporte para media messages (imágenes, documentos)
- ✅ Validación de firma de webhook (seguridad)
- ✅ Método para obtener status de mensajes

**Nuevos métodos:**
```typescript
sendTextMessage(to: string, text: string): Promise<string>
sendMediaMessage(to: string, text: string, mediaUrl: string): Promise<string>
getMessageStatus(messageSid: string): Promise<string>
validateSignature(signature: string, url: string, params: Object): boolean
```

### 3. Webhook Handler (`src/api/webhook.ts`)

**Cambios principales:**
- ✅ Acepta `application/x-www-form-urlencoded` (formato Twilio)
- ✅ Responde con TwiML XML en lugar de JSON
- ✅ Procesa payloads de Twilio (`MessageSid`, `From`, `Body`, etc.)
- ✅ Endpoint adicional `/webhook/status` para status callbacks
- ✅ Soporte opcional para validación de firma

**Formato de payload Twilio:**
```typescript
{
  MessageSid: string;
  From: "whatsapp:+1234567890";
  Body: string;
  NumMedia: string;
  MediaUrl0?: string;
  ProfileName?: string;
}
```

### 4. Variables de Entorno

**Archivo `.env` actualizado:**
```env
# Provider selection
WHATSAPP_PROVIDER=twilio

# Twilio credentials
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_PHONE_NUMBER=whatsapp:+14155238886

# Meta (legacy - opcional)
WHATSAPP_TOKEN=...
WHATSAPP_VERIFY_TOKEN=...
```

### 5. Docker Compose

**Actualizado para incluir variables de Twilio:**
```yaml
environment:
  WHATSAPP_PROVIDER: twilio
  TWILIO_ACCOUNT_SID: ${TWILIO_ACCOUNT_SID}
  TWILIO_AUTH_TOKEN: ${TWILIO_AUTH_TOKEN}
  TWILIO_PHONE_NUMBER: ${TWILIO_PHONE_NUMBER}
```

### 6. Documentación

**Nuevos archivos:**
- ✅ `TWILIO_SETUP.md` - Guía completa de configuración con Twilio
- ✅ `TWILIO_MIGRATION.md` - Este archivo
- ✅ `scripts/test-webhook-twilio.sh` - Script de test para Twilio
- ✅ `examples/twilio-send-message.ts` - Ejemplo de envío de mensajes

**Actualizados:**
- ✅ `README.md` - Referencia a Twilio como proveedor principal
- ✅ `CHANGELOG.md` - Cambios documentados
- ✅ `PROJECT_SUMMARY.md` - Arquitectura actualizada
- ✅ `.env.example` - Nuevas variables

## 🚀 Cómo Usar

### Quick Start

1. **Obtener credenciales de Twilio:**
   - Crea cuenta en [twilio.com](https://www.twilio.com/try-twilio)
   - Copia Account SID y Auth Token
   - Únete al WhatsApp Sandbox

2. **Configurar variables:**
   ```bash
   cp .env.example .env
   nano .env  # Editar con credenciales de Twilio
   ```

3. **Iniciar servidor:**
   ```bash
   bun install
   make mongodb-start
   bun dev
   ```

4. **Configurar webhook:**
   - Usa ngrok para desarrollo local: `ngrok http 3000`
   - Configura en Twilio Console: `https://abc123.ngrok.io/webhook`

5. **Probar:**
   - Envía mensaje desde WhatsApp al número sandbox
   - Deberías recibir respuesta del bot

## 🔍 Diferencias Clave: Twilio vs Meta

| Aspecto | Twilio | Meta API |
|---------|--------|----------|
| **Setup** | Rápido (minutos) | Lento (días/semanas) |
| **Sandbox** | ✅ Sí, gratis | ❌ No |
| **Webhook** | Form data (POST) | JSON (POST) + Verification (GET) |
| **Autenticación** | Basic Auth | Bearer Token |
| **Formato número** | `whatsapp:+1234567890` | Solo número |
| **Respuesta webhook** | TwiML XML | JSON |
| **Costos** | Por mensaje | Gratis (límites) |
| **Aprobación** | Rápida | Estricta |

## 📝 Testing

### Test del webhook:

```bash
# Twilio format
./scripts/test-webhook-twilio.sh

# Original Meta format (si usas WHATSAPP_PROVIDER=meta)
./scripts/test-webhook.sh
```

### Enviar mensaje programáticamente:

```bash
# Nuevo ejemplo con Twilio
bun examples/twilio-send-message.ts
```

## ⚠️ Notas Importantes

1. **Sandbox de Twilio:**
   - Gratis para desarrollo
   - Solo usuarios que se unan pueden recibir mensajes
   - Ideal para testing

2. **Producción:**
   - Requiere número de WhatsApp Business aprobado
   - Solicitar en Twilio Console
   - Aprobación en 1-3 días

3. **Costos:**
   - Sandbox: Gratis
   - Producción: ~$0.005 por mensaje entrante, ~$0.025 saliente
   - Variable por país

4. **Límites:**
   - Ajustables en Twilio Console
   - Rate limiting configurado en el agente

## 🔄 Retrocompatibilidad

El proyecto mantiene soporte para Meta API:

```env
# Para usar Meta API en lugar de Twilio
WHATSAPP_PROVIDER=meta

# Luego configura las variables de Meta
WHATSAPP_TOKEN=...
WHATSAPP_VERIFY_TOKEN=...
WHATSAPP_PHONE_NUMBER_ID=...
```

**Nota**: El código de webhook y client detectará automáticamente el provider.

## 🐛 Troubleshooting

### "Invalid credentials"
- Verifica TWILIO_ACCOUNT_SID y TWILIO_AUTH_TOKEN
- Asegúrate de no tener espacios extras

### "Message failed"
- Verifica formato del número: `whatsapp:+[country][number]`
- Asegúrate que el destinatario se haya unido al sandbox

### "Webhook not receiving messages"
- Verifica que ngrok esté corriendo
- Confirma URL en Twilio Console
- Revisa logs: `docker-compose logs -f app`

### "Authentication failed"
- Revisa que Auth Token sea correcto
- Verifica que Account SID coincida

## 📚 Recursos

- [Documentación Twilio WhatsApp](https://www.twilio.com/docs/whatsapp)
- [Twilio Console](https://console.twilio.com)
- [TWILIO_SETUP.md](./TWILIO_SETUP.md) - Guía completa
- [Twilio Pricing](https://www.twilio.com/whatsapp/pricing)

## ✨ Ventajas de Twilio

1. **Desarrollo rápido**: Sandbox listo en minutos
2. **Sin aprobaciones complejas**: Ideal para MVPs
3. **Documentación clara**: Ejemplos y guías completas
4. **Soporte 24/7**: Chat y email support
5. **Escalable**: Desde prototipo a producción
6. **Flexibilidad**: Fácil cambio de número, configuración

## 🎯 Próximos Pasos

1. ✅ Configura Twilio Sandbox
2. ✅ Prueba el bot localmente
3. ⬜ Personaliza el agente conversacional
4. ⬜ Solicita número de producción (cuando estés listo)
5. ⬜ Deploy a producción

---

**¿Preguntas?** Ver [TWILIO_SETUP.md](./TWILIO_SETUP.md) o abrir un issue.

**¡Listo para crear tu agente! 🚀**
