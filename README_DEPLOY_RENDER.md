# 🚀 Deploy no Render — Guia para Leigos

> Sem Docker. Sem Node local. Tudo pelo navegador.

---

## Pré-requisitos

- Conta no [Render](https://render.com) (cartão de crédito necessário para planos pagos)
- Código no GitHub (fork ou repo privado)

---

## Passo 1: Subir o código no GitHub

1. Crie um repositório no GitHub (público ou privado)
2. Faça upload de todos os arquivos do ZIP (ou `git push`)
3. Confirme que `render.yaml` está na raiz do repo

---

## Passo 2: Criar o Banco de Dados

1. No Render → **New → PostgreSQL**
2. Configure:
   - **Name**: `erp-mdv-db`
   - **Database**: `erp_mdv`
   - **User**: `erp_user`
   - **Plan**: Basic 256MB ($7/mês) ou o menor disponível
   - **Region**: Oregon (US West)
3. Clique **Create Database**
4. Quando ficar verde, copie a **Internal Database URL** (começa com `postgres://`)

---

## Passo 3: Criar o Backend

1. No Render → **New → Web Service**
2. Conecte seu repositório GitHub
3. Configure:

| Campo | Valor |
|---|---|
| **Name** | `erp-mdv-api` |
| **Region** | Oregon |
| **Runtime** | **Node** |
| **Root Directory** | `apps/backend` |
| **Build Command** | `npm install && npm run build` |
| **Start Command** | `npm run start:prod` |
| **Plan** | Starter ($7/mês) ou o menor |

4. Em **Environment → Environment Variables**, adicione:

| Key | Value |
|---|---|
| `DATABASE_URL` | (colar a Internal Database URL do passo 2) |
| `JWT_SECRET` | (gerar com: `openssl rand -hex 32` ou qualquer string longa aleatória) |
| `NODE_ENV` | `production` |
| `BACKEND_CORS_ORIGIN` | `https://erp-mdv-web.onrender.com` (ajustar com o nome real do frontend) |
| `RUN_MIGRATIONS` | `true` |
| `RUN_SEED` | `true` |
| `ADMIN_DEFAULT_PASSWORD` | `mdv@2026!` (trocar em produção!) |

5. Em **Health Check Path**: `/api/health`
6. Clique **Create Web Service** e aguarde o deploy (5–10 min)

---

## Passo 4: Criar o Frontend

1. No Render → **New → Web Service**
2. Conecte o **mesmo repositório**
3. Configure:

| Campo | Valor |
|---|---|
| **Name** | `erp-mdv-web` |
| **Region** | Oregon |
| **Runtime** | **Node** |
| **Root Directory** | `apps/frontend` |
| **Build Command** | `npm install && npm run build` |
| **Start Command** | `npm run start` |
| **Plan** | Starter ($7/mês) |

4. Em **Environment Variables**, adicione:

| Key | Value |
|---|---|
| `NEXT_PUBLIC_API_URL` | `https://erp-mdv-api.onrender.com` (ajustar com a URL real do backend) |
| `NODE_ENV` | `production` |

5. Clique **Create Web Service** e aguarde o deploy

---

## Passo 5: Ajustar CORS (importante!)

Depois que o frontend estiver no ar, pegue a URL real dele (ex: `https://erp-mdv-web.onrender.com`) e volte no backend:

1. Backend → Environment → edite `BACKEND_CORS_ORIGIN`
2. Cole a URL **exata** do frontend (sem `/` no final)
3. Salve — o backend vai reiniciar automaticamente

---

## Passo 6: Validar

### Backend
Acesse: `https://erp-mdv-api.onrender.com/api/health`

Resposta esperada:
```json
{ "status": "ok", "db": { "status": "connected" } }
```

### Frontend
Acesse: `https://erp-mdv-web.onrender.com`

Faça login:
- **Usuário**: `admin`
- **Senha**: `mdv@2026!` (ou o que configurou em `ADMIN_DEFAULT_PASSWORD`)

---

## Passo 7: Desligar seed (após primeiro deploy)

Depois de validar que tudo funciona:

1. Backend → Environment → mude `RUN_SEED` para `false`
2. Opcionalmente mude `RUN_MIGRATIONS` para `false` (ligá-lo novamente antes de deploys que alterem o schema)
3. **Troque** `ADMIN_DEFAULT_PASSWORD` e `JWT_SECRET` para valores seguros

---

## ✅ Checklist

- [ ] Banco PostgreSQL criado e verde
- [ ] Backend deployado e `/api/health` retorna `ok`
- [ ] Frontend deployado e abre a tela de login
- [ ] `BACKEND_CORS_ORIGIN` aponta para o frontend
- [ ] `NEXT_PUBLIC_API_URL` aponta para o backend
- [ ] Login com admin funciona
- [ ] `RUN_SEED=false` depois do primeiro deploy
- [ ] `JWT_SECRET` trocado para valor seguro
- [ ] `ADMIN_DEFAULT_PASSWORD` trocado para valor seguro

---

## 🔧 Solução de Problemas

### Backend não sobe / health check falha
- Verifique os **Logs** no Render (painel do serviço → Logs)
- Erro `ECONNREFUSED` → `DATABASE_URL` está errada (use a **Internal** URL, não a External)
- Erro `prisma` → rode com `RUN_MIGRATIONS=true` pelo menos uma vez
- Erro `bcrypt` → Node nativo; no Render funciona sem configuração extra

### Frontend mostra erro de API / CORS
- `NEXT_PUBLIC_API_URL` está errado? Deve ser a URL completa do backend (com `https://`)
- `BACKEND_CORS_ORIGIN` no backend não inclui a URL do frontend? Adicione
- Mudou `NEXT_PUBLIC_API_URL`? **Rebuild** o frontend (NEXT_PUBLIC é build-time!)

### Login não funciona
- Verificou se o seed rodou? Olhe nos logs do backend por `✅ seed`
- Se seed não rodou, mude `RUN_SEED=true` e faça redeploy manual (Manual Deploy)

### Banco não conecta
- Use a **Internal Database URL** (começa com `postgres://...@dpg-...`)
- **Não** use a External URL (tem `.render.com:5432` no host)
- Backend e banco devem estar na **mesma região**

### Deploy demora muito
- Primeiro build leva 5–10 min (instalação de dependências)
- Builds seguintes usam cache e são mais rápidos (2–3 min)

---

## 💰 Custos Estimados

| Serviço | Plano | Custo/mês |
|---|---|---|
| PostgreSQL | Basic 256MB | ~$7 |
| Backend | Starter | ~$7 |
| Frontend | Starter | ~$7 |
| **Total** | | **~$21/mês** |

> Render oferece $100 de crédito para novos usuários.
