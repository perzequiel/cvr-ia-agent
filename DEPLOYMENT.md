# 🚀 Deployment Guide

Guía completa para desplegar WhatsApp Agent en producción.

## 📋 Pre-requisitos

- Servidor con acceso a internet (VPS, Cloud, etc.)
- Dominio con HTTPS (requerido por Meta)
- MongoDB accesible
- Cuenta de WhatsApp Business aprobada
- API Key de OpenAI o Anthropic

## 🔧 Configuración de WhatsApp Business

### 1. Crear Meta App

1. Ve a [Meta for Developers](https://developers.facebook.com/)
2. Crea una nueva App
3. Añade el producto "WhatsApp"
4. Completa la configuración de WhatsApp Business

### 2. Obtener Credenciales

```env
WHATSAPP_TOKEN=EAAxxxxx...          # Token de acceso de la API
WHATSAPP_PHONE_NUMBER_ID=123456789  # ID del número de teléfono
WHATSAPP_VERIFY_TOKEN=mi_token_secreto  # Token personalizado para verificación
```

### 3. Configurar Webhook

En el dashboard de Meta:
- URL: `https://tu-dominio.com/webhook`
- Verify Token: El mismo que `WHATSAPP_VERIFY_TOKEN`
- Eventos: Marca `messages`

## 🐳 Deployment con Docker

### Opción 1: Docker Compose (Recomendado)

```bash
# 1. Clonar repositorio
git clone <repo-url>
cd whatsapp-agent

# 2. Configurar variables de entorno
cp .env.example .env
nano .env  # Editar con tus credenciales

# 3. Iniciar servicios
docker-compose up -d

# 4. Verificar logs
docker-compose logs -f app
```

### Opción 2: Docker manual

```bash
# Build
docker build -t whatsapp-agent .

# Run
docker run -d \
  --name whatsapp-agent \
  -p 3000:3000 \
  --env-file .env \
  whatsapp-agent
```

## ☁️ Deployment en Cloud Providers

### Railway

```bash
# 1. Instalar Railway CLI
npm i -g @railway/cli

# 2. Login
railway login

# 3. Iniciar proyecto
railway init

# 4. Añadir MongoDB
railway add

# 5. Configurar variables de entorno
railway variables set WHATSAPP_TOKEN=xxx
railway variables set LLM_API_KEY=xxx
# ... otras variables

# 6. Deploy
railway up
```

### Render

1. Conecta tu repositorio GitHub
2. Crea un nuevo Web Service
3. Configuración:
   - Build Command: `bun install`
   - Start Command: `bun start`
   - Añade variables de entorno
4. Crea MongoDB database en Render
5. Deploy

### AWS EC2

```bash
# 1. Conectar a EC2
ssh -i key.pem ubuntu@ec2-xx-xx-xx-xx.compute.amazonaws.com

# 2. Instalar Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# 3. Instalar Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/download/v2.20.0/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# 4. Clonar y configurar proyecto
git clone <repo-url>
cd whatsapp-agent
cp .env.example .env
nano .env

# 5. Iniciar
docker-compose up -d

# 6. Configurar Nginx como reverse proxy (opcional)
sudo apt install nginx
# Configurar proxy_pass a localhost:3000
```

### Digital Ocean

Usa el App Platform:

1. Conecta GitHub
2. Selecciona repositorio
3. Configura:
   - Type: Web Service
   - Build Command: `bun install`
   - Run Command: `bun start`
4. Añade MongoDB Managed Database
5. Configura variables de entorno
6. Deploy

## 🔐 HTTPS y Dominio

Meta requiere HTTPS para webhooks. Opciones:

### Opción 1: Cloudflare (Gratis)

1. Añade tu dominio a Cloudflare
2. Configura DNS apuntando a tu servidor
3. Activa SSL/TLS (modo "Full" o "Flexible")
4. El tráfico será automáticamente HTTPS

### Opción 2: Let's Encrypt + Nginx

```bash
# Instalar Certbot
sudo apt install certbot python3-certbot-nginx

# Configurar Nginx
sudo nano /etc/nginx/sites-available/whatsapp-agent

# Contenido:
server {
    server_name tu-dominio.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}

# Habilitar sitio
sudo ln -s /etc/nginx/sites-available/whatsapp-agent /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx

# Obtener certificado SSL
sudo certbot --nginx -d tu-dominio.com
```

### Opción 3: ngrok (Desarrollo)

```bash
# Instalar ngrok
brew install ngrok  # macOS
# o descargar de ngrok.com

# Exponer puerto 3000
ngrok http 3000

# Usar URL HTTPS proporcionada como webhook
```

## 📊 Monitoreo

### Logs

```bash
# Docker Compose
docker-compose logs -f app

# Docker
docker logs -f whatsapp-agent

# Filtrar errores
docker-compose logs app | grep ERROR
```

### Health Checks

Configura monitoreo automático con:

- **UptimeRobot**: Ping a `https://tu-dominio.com/health`
- **Datadog**: Integración APM
- **New Relic**: Monitoreo de performance

### Alertas

```bash
# Script para alertas por email
*/5 * * * * /path/to/scripts/healthcheck.sh || mail -s "WhatsApp Agent Down" admin@example.com
```

## 🔄 CI/CD

### GitHub Actions

Crea `.github/workflows/deploy.yml`:

```yaml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Install Bun
        uses: oven-sh/setup-bun@v1

      - name: Install dependencies
        run: bun install

      - name: Run tests
        run: bun test

      - name: Deploy to Railway
        run: |
          npm i -g @railway/cli
          railway up
        env:
          RAILWAY_TOKEN: ${{ secrets.RAILWAY_TOKEN }}
```

## 🛡️ Seguridad

### Variables de Entorno

Nunca commites `.env`. Usa:
- Variables de entorno del proveedor
- Secrets management (AWS Secrets Manager, etc.)
- Vault para producción

### Firewall

```bash
# UFW (Ubuntu)
sudo ufw allow 22    # SSH
sudo ufw allow 80    # HTTP
sudo ufw allow 443   # HTTPS
sudo ufw enable
```

### Rate Limiting en Nginx

```nginx
http {
    limit_req_zone $binary_remote_addr zone=webhook:10m rate=10r/s;

    server {
        location /webhook {
            limit_req zone=webhook burst=20;
            proxy_pass http://localhost:3000;
        }
    }
}
```

## 📈 Escalado

### Horizontal

Usa load balancer con múltiples instancias:

```yaml
# docker-compose-scaled.yml
services:
  app:
    build: .
    deploy:
      replicas: 3
    environment:
      - MONGO_URI=mongodb://shared-mongodb:27017/whatsapp-agent
```

### Vertical

Ajusta recursos de Docker:

```yaml
services:
  app:
    deploy:
      resources:
        limits:
          cpus: '2'
          memory: 4G
        reservations:
          cpus: '1'
          memory: 2G
```

### Redis para Rate Limiting

Reemplaza rate limiter en memoria con Redis para multi-instancia.

## 🔧 Troubleshooting

### El webhook no responde

```bash
# 1. Verifica que el servidor esté corriendo
curl https://tu-dominio.com/health

# 2. Verifica logs
docker-compose logs app | tail -50

# 3. Test manual del webhook
./scripts/test-webhook.sh https://tu-dominio.com/webhook
```

### MongoDB no conecta

```bash
# Verifica conectividad
docker-compose exec app bun run -e "import {connectDatabase} from './src/models/memory.js'; await connectDatabase(); console.log('OK')"
```

### Alta latencia

1. Verifica recursos: `docker stats`
2. Optimiza queries de MongoDB con índices
3. Considera caché con Redis
4. Ajusta timeout del LLM
5. Usa CDN para assets estáticos

## 📞 Soporte

- Issues: GitHub Issues
- Email: support@example.com
- Docs: Ver README.md

---

**¡Listo para producción! 🚀**
