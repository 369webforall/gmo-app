FROM node:26-bookworm-slim

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && mkdir -p /opt/chat-preview \
    && openssl req -x509 -newkey rsa:2048 -nodes -days 365 \
      -keyout /opt/chat-preview/key.pem \
      -out /opt/chat-preview/cert.pem \
      -subj "/CN=preview-gateway" \
      -addext "subjectAltName=DNS:preview-gateway"

COPY package.json package-lock.json ./
RUN npm ci
COPY . .

RUN DATABASE_URL="postgresql://synthetic:synthetic@db:5432/gmo_preview" \
    BETTER_AUTH_SECRET="synthetic-only-preview-secret-not-for-production" \
    BETTER_AUTH_URL="http://localhost:31890" \
    NEXT_PUBLIC_BASE_URL="http://localhost:31890" \
    NEXT_PUBLIC_APP_URL="http://localhost:31890" \
    npm run build

ENV NODE_EXTRA_CA_CERTS=/opt/chat-preview/cert.pem

CMD ["npm", "run", "start:web"]
