package middleware

import (
	"crypto"
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rsa"
	"daymark-backend/internal/utils"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"math/big"
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
)

const contextUserIDKey = "user_id"

type jwksResponse struct {
	Keys []jwkKey `json:"keys"`
}

type jwkKey struct {
	Kid string `json:"kid"`
	Kty string `json:"kty"`
	Crv string `json:"crv"`
	X   string `json:"x"`
	Y   string `json:"y"`
	N   string `json:"n"`
	E   string `json:"e"`
}

type JWKSVerifier struct {
	jwksURL    string
	issuer     string
	httpClient *http.Client

	mu			sync.RWMutex
	keys		map[string]crypto.PublicKey
	fetchedAt	time.Time
	ttl			time.Duration
}

func NewJWKSVerifier(supabaseURL string) *JWKSVerifier {
	base := strings.TrimRight(strings.TrimSpace(supabaseURL), "/")
	return &JWKSVerifier{
		jwksURL:	base + "/auth/v1/.well-known/jwks.json",
		issuer:		base + "/auth/v1",
		httpClient:	&http.Client{Timeout: 5 * time.Second},
		keys:		make(map[string]crypto.PublicKey),
		ttl:		1 * time.Hour,
	}
}

// AuthMiddleware memvalidasi Bearer JWT dan menyuntikkan user_id (klaim sub) ke Gin context.
func (v *JWKSVerifier) AuthMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		authHeader := c.GetHeader("Authorization")
		if authHeader == "" || !strings.HasPrefix(authHeader, "Bearer ") {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Token authentikasi wajib disertakan"})
			return
		}

		tokenStr := strings.TrimSpace(strings.TrimPrefix(authHeader, "Bearer "))
		if tokenStr == "" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Token tidak valid"})
			return
		}

		claims := &jwt.RegisteredClaims{}
		token, err := jwt.ParseWithClaims(
			tokenStr,
			claims,
			v.keyFunc,
			jwt.WithIssuer(v.issuer),
			jwt.WithValidMethods([]string{"ES256", "RS256"}),
		)

		if err != nil || !token.Valid || strings.TrimSpace(claims.Subject) == "" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Sesi tidak valid atau sudah kadaluwarsa"})
			return
		}

		c.Set(contextUserIDKey, utils.CleanUUID(claims.Subject))
		c.Next()
	}	
}

// GetUserID mengambil user_id terverifikasi dari Gin context (menggantikan mock X-User-ID).
func GetUserID(c *gin.Context) string {
	val, exists := c.Get(contextUserIDKey)
	if !exists {
		return ""
	}
	userID, _ := val.(string)
	return userID
}

func (v *JWKSVerifier) keyFunc(token *jwt.Token) (any, error){
	kid, _ := token.Header["kid"].(string)
	if kid == "" {
		return nil, errors.New("header kid tidak ditemukan pada JWT")
	}

	v.mu.RLock()
	key, found := v.keys[kid]
	expired := time.Since(v.fetchedAt) > v.ttl
	v.mu.RUnlock()

	if found && !expired {
		return key, nil
	}

	if err := v.refreshKeys(); err != nil {
		if found {
			return key, nil
		}
		return nil, err
	}

	v.mu.RLock()
	key, found = v.keys[kid]
	v.mu.RUnlock()
	if !found {
		return nil, fmt.Errorf("public key dengan kid %q tidak ditemukan", kid)
	}
	return key, nil
}

func (v *JWKSVerifier) refreshKeys() error {
	v.mu.Lock()
	defer v.mu.Unlock()

	if time.Since(v.fetchedAt) < 30*time.Second && len(v.keys) > 0 {
		return nil
	}

	resp, err := v.httpClient.Get(v.jwksURL)
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("gagal mengambil JWKSL status %d", resp.StatusCode)
	}

	var payload jwksResponse
	if err := json.NewDecoder(resp.Body).Decode(&payload); err != nil {
		return err
	}

	parsed := make(map[string]crypto.PublicKey, len(payload.Keys))
	for _, k := range payload.Keys {
		pub, err := parseJWK(k)
		if err == nil && k.Kid != "" {
			parsed[k.Kid] = pub
		}
	}

	v.keys = parsed
	v.fetchedAt = time.Now()
	return nil
}

func parseJWK(k jwkKey) (crypto.PublicKey, error) {
	switch k.Kty {
	case "EC":
		var curve elliptic.Curve
		switch k.Crv {
		case "P-256":
			curve = elliptic.P256()
		case "P-384":
			curve = elliptic.P384()
		case "P-521":
			curve = elliptic.P521()
		default:
			return nil, fmt.Errorf("curve EC tidak didukung: %s", k.Crv)
		}
		xBytes, err := base64.RawURLEncoding.DecodeString(k.X)
		if err != nil {
			return nil, err
		}
		yBytes, err := base64.RawURLEncoding.DecodeString(k.Y)
		if err != nil {
			return nil, err
		}
		return &ecdsa.PublicKey{
			Curve: curve,
			X:	new(big.Int).SetBytes(xBytes),
			Y:	new(big.Int).SetBytes(yBytes),
		}, nil

	case "RSA":
		nBytes, err := base64.RawURLEncoding.DecodeString(k.N)
		if err != nil {
			return nil, err
		}
		eBytes, err := base64.RawURLEncoding.DecodeString(k.E)
		if err != nil {
			return nil, err
		}
		return &rsa.PublicKey{
			N: new(big.Int).SetBytes(nBytes),
			E: int(new(big.Int).SetBytes(eBytes).Int64()),
		}, nil

		default:
			return nil, fmt.Errorf("tipe key JWKS tidak didukung: %s", k.Kty)
	}
}