# AI Money Mentor 🇮🇳

AI-powered personal finance mentor for Indian users — expense tracking, investment planning, tax optimization, FIRE planning, and more.

## Tech Stack

- **Frontend**: Next.js 14, TypeScript, TailwindCSS, Framer Motion, Recharts, Zustand
- **Backend**: Node.js, Express, TypeScript, MongoDB, Mongoose
- **AI**: OpenAI API (GPT-4o-mini) / Amazon Bedrock compatible
- **Auth**: JWT + Google OAuth

## Quick Start

### Prerequisites
- Node.js 18+
- MongoDB Atlas account
- OpenAI API key

### 1. Clone & Setup

```bash
git clone <repo>
cd AiMoneyMentor
```

### 2. Backend Setup

```bash
cd backend
cp .env.example .env
# Fill in your .env values
npm install
npm run dev
```

### 3. Frontend Setup

```bash
cd frontend
cp .env.local.example .env.local
# Fill in your .env.local values
npm install
npm run dev
```

### 4. Open App

- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

## Environment Variables

### Backend `.env`
```
PORT=5000
MONGODB_URI=mongodb+srv://<user>:<pass>@cluster.mongodb.net/aimoneymentor
JWT_SECRET=your_jwt_secret_min_32_chars
OPENAI_API_KEY=sk-...
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_CALLBACK_URL=http://localhost:5000/api/auth/google/callback
FRONTEND_URL=http://localhost:3000
```

### Frontend `.env.local`
```
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

## Docker Deployment

```bash
cp backend/.env.example backend/.env
cp frontend/.env.local.example frontend/.env.local
# Fill in all values

docker-compose up --build
```

## Features

| Module | Description |
|--------|-------------|
| 🔐 Auth | JWT + Google OAuth + Onboarding wizard |
| 💸 Expenses | Manual entry + AI category detection + analytics |
| 📈 Investments | Portfolio tracking + net worth + allocation |
| 🔥 FIRE Planner | Retirement corpus + SIP calculator + milestones |
| 🛡️ Health Score | 6-dimension financial wellness score + radar chart |
| 📋 Tax Wizard | Old vs New regime + 80C/80D/NPS optimization |
| 📊 Portfolio X-Ray | CAMS/KFintech PDF parsing + XIRR + rebalancing |
| 🤖 AI Chat | WhatsApp-style mentor + auto expense logging |
| ❤️ Life Advisor | Event-based financial advice (marriage, job loss, etc.) |
| 👫 Couple Planner | Joint income + HRA/NPS optimization |

## API Endpoints

```
POST   /api/auth/register
POST   /api/auth/login
GET    /api/auth/me
GET    /api/auth/google

GET    /api/expenses
POST   /api/expenses
GET    /api/expenses/analytics
POST   /api/expenses/detect

GET    /api/investments
POST   /api/investments
GET    /api/investments/networth

POST   /api/chat
GET    /api/chat/sessions

GET    /api/fire/plan
GET    /api/fire/goals
POST   /api/fire/goals

GET    /api/score

GET    /api/tax
POST   /api/tax
POST   /api/tax/upload-form16

GET    /api/portfolio
POST   /api/portfolio/upload
GET    /api/portfolio/rebalancing

POST   /api/advisor/life-event
GET    /api/advisor/couple-plan
POST   /api/advisor/invite-partner
```

## Project Structure

```
AiMoneyMentor/
├── backend/
│   ├── src/
│   │   ├── config/         # DB, AI, Passport config
│   │   ├── controllers/    # Route handlers
│   │   ├── middleware/     # Auth, error handling
│   │   ├── models/         # Mongoose schemas
│   │   ├── routes/         # Express routers
│   │   ├── services/       # AI & portfolio services
│   │   └── index.ts        # Entry point
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── app/            # Next.js App Router pages
│   │   ├── components/     # UI components
│   │   ├── hooks/          # Custom hooks
│   │   ├── lib/            # API client, utils
│   │   └── store/          # Zustand stores
│   └── package.json
└── docker-compose.yml
```
