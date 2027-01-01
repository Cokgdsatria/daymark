# Stage 1: Build binary Go statis
FROM golang:alpine AS builder

ENV GOTOOLCHAIN=auto \
    CGO_ENABLED=0 \
    GOOS=linux

WORKDIR /app

# Cache dependensi terlebih dahulu agar rebuild cepat
COPY go.mod go.sum ./
RUN go mod download

# Salin source code backend dan build binary API
COPY . .
RUN go build -trimpath -ldflags="-s -w" -o /app/daymark-api ./cmd/api

# Stage 2: Image runtime minimal & aman
FROM alpine:3.21

# ca-certificates wajib untuk verifikasi HTTPS JWKS Supabase; tzdata wajib untuk timezone profil (Asia/Jakarta)
RUN apk add --no-cache ca-certificates tzdata \
    && adduser -D -H -u 10001 daymark

WORKDIR /app
COPY --from=builder /app/daymark-api /app/daymark-api

USER daymark

EXPOSE 8080

CMD ["/app/daymark-api"]
