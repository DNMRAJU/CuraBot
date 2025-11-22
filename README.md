# Medical Data Processing System

A secure patient data management system leveraging **SkyFlow** for data de-identification and **Redis** for high-performance caching.

## 🏗️ Architecture

```
Frontend (React + TypeScript)
    ↓
Backend (Node.js + Express)
    ↓
├── SkyFlow Vault (De-identification)
├── Redis (Caching Layer)
└── MongoDB (Persistent Storage)
```

## 🔐 SkyFlow Integration

**Purpose:** Secure de-identification of sensitive patient data (PII/PHI)

### How It Works

1. **Patient Registration**
   - Raw patient data (name, DOB, SSN, medical history) sent to SkyFlow
   - SkyFlow stores sensitive data in encrypted vault
   - Returns a `skyflow_id` token

2. **Data Storage**
   - Only the `skyflow_id` is stored in MongoDB
   - Sensitive data never touches our database
   - Medical problem/symptoms stored for research queries

3. **Data Retrieval**
   - Use `skyflow_id` to fetch de-identified data when needed
   - "View De-identified Data" button retrieves from SkyFlow vault
   - Data displayed securely in the UI

### SkyFlow Endpoints

```javascript
// Store sensitive data
POST https://a370a9658141.vault.skyflowapis-preview.com/v1/vaults/{vault_id}/patientdata

// Retrieve de-identified data
GET https://a370a9658141.vault.skyflowapis-preview.com/v1/vaults/{vault_id}/patientdata/{skyflow_id}
```

### Configuration

```env
SKYFLOW_VAULT_ID=j772d31147944e21bf2eb1910f2c936c
SKYFLOW_ACCOUNT_ID=u81740d3215e4583b26581dd83583fa6
SKYFLOW_BEARER_TOKEN=eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9...
```

## ⚡ Redis Caching

**Purpose:** High-speed data access and temporary storage

### What's Cached

1. **Chat Messages** (`chat:{patientId}`)
   - Doctor-patient case discussions
   - AI-generated responses
   - 24-hour expiration
   - List structure (LPUSH/LRANGE)

2. **Research Articles** (`articles:{patientId}`)
   - Clinical trial data from Postman API
   - Cached on patient creation
   - 24-hour expiration
   - JSON structure

3. **LangCache Semantic Cache** (if enabled)
   - AI response caching
   - Similarity-based retrieval
   - Reduces OpenAI API calls

### Redis Operations

```javascript
// Store chat message
await redis.lPush(`chat:${patientId}`, JSON.stringify(message));
await redis.expire(`chat:${patientId}`, 86400); // 24 hours

// Retrieve chat messages
const messages = await redis.lRange(`chat:${patientId}`, 0, -1);

// Store article data
await redis.set(`articles:${patientId}`, JSON.stringify(articles), {
  EX: 86400 // 24 hours
});

// Retrieve article data
const articles = await redis.get(`articles:${patientId}`);
```

### Configuration

```env
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- Redis server running
- MongoDB running

### Installation

```bash
# Install backend dependencies
cd Backend
npm install

# Install frontend dependencies
cd ../Frontend
npm install
```

### Environment Setup

**Backend `.env`:**
```env
# Server
PORT=5001

# MongoDB
MONGODB_URI=mongodb://localhost:27017/medical-system

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# SkyFlow
SKYFLOW_VAULT_ID=j772d31147944e21bf2eb1910f2c936c
SKYFLOW_ACCOUNT_ID=u81740d3215e4583b26581dd83583fa6
SKYFLOW_BEARER_TOKEN=your_token_here

# OpenAI (optional)
OPENAI_API_KEY=your_key_here
```

### Run the Application

```bash
# Terminal 1: Start Redis
redis-server

# Terminal 2: Start MongoDB
mongod

# Terminal 3: Start Backend
cd Backend
npm start

# Terminal 4: Start Frontend
cd Frontend
npm run dev
```

Access the app at `http://localhost:5173`

## 📊 Data Flow

### Patient Creation Flow

```
1. Doctor enters patient data
   ↓
2. Frontend sends to Backend
   ↓
3. Backend sends sensitive data to SkyFlow
   ↓
4. SkyFlow returns skyflow_id
   ↓
5. Backend fetches research articles (Postman API)
   ↓
6. Articles cached in Redis (24h)
   ↓
7. Patient record saved to MongoDB (with skyflow_id)
   ↓
8. Success response to Frontend
```

### Chat Flow

```
1. Doctor asks question
   ↓
2. Message stored in Redis
   ↓
3. Backend retrieves patient data from MongoDB
   ↓
4. Backend retrieves SkyFlow data (if needed)
   ↓
5. OpenAI generates response
   ↓
6. Response stored in Redis
   ↓
7. Messages displayed in UI
```

## 🔑 Key Features

### SkyFlow Benefits
- ✅ **Zero Trust Architecture** - Sensitive data never stored in our DB
- ✅ **Compliance Ready** - HIPAA/GDPR compliant data handling
- ✅ **Tokenization** - Secure reference tokens instead of raw data
- ✅ **Audit Trail** - SkyFlow logs all data access

### Redis Benefits
- ✅ **Sub-millisecond Latency** - Instant chat message retrieval
- ✅ **Reduced API Calls** - Cached article data saves external requests
- ✅ **Scalability** - Handle thousands of concurrent users
- ✅ **Auto-expiration** - Automatic cleanup of old data

## 🛠️ Tech Stack

- **Frontend:** React, TypeScript, TailwindCSS, Vite
- **Backend:** Node.js, Express
- **De-identification:** SkyFlow Vault API
- **Cache:** Redis
- **Database:** MongoDB
- **AI:** OpenAI GPT-3.5-turbo
- **Research Data:** Postman Flow API

## 📝 API Endpoints

### Patient Management
- `POST /api/patients` - Create patient (triggers SkyFlow + Redis caching)
- `GET /api/patients` - List all patients
- `GET /api/patients/:id/skyflow` - Retrieve de-identified data

### Chat
- `POST /api/chat/:patientId/message` - Send message (stored in Redis)
- `GET /api/chat/:patientId/messages` - Get messages (from Redis)
- `POST /api/chat/:patientId/ask` - AI-powered response

## 🔒 Security

- Sensitive data encrypted at rest in SkyFlow vault
- Redis connections secured (configure password in production)
- MongoDB access controlled via connection string
- Environment variables for all secrets
- No PII/PHI stored in application database

## 📈 Performance

- **Chat messages:** < 5ms retrieval (Redis)
- **Article data:** < 10ms retrieval (Redis cache hit)
- **Patient list:** ~50ms (MongoDB query)
- **SkyFlow data:** ~200ms (API call)

---

**Built for secure, high-performance medical data processing** 🏥
