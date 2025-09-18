# Lead Scoring Backend Service

A AI-powered lead scoring service that combines rule-based logic with Gemini AI to assess lead buying intent for B2B products and offers.

## 🚀 Features

- **Product/Offer Management**: Create and manage product offerings with value propositions and ideal use cases
- **CSV Lead Upload**: Bulk upload leads via CSV with validation and parsing
- **Hybrid Scoring System**: 
  - Rule-based scoring (50 points max): Role relevance, industry match, data completeness
  - AI-powered scoring (50 points max): Gemini AI intent analysis
- **Results Export**: JSON API and CSV download for scoring results
- **RESTful API**: Clean, documented endpoints for all operations

## 📋 Prerequisites

- Node.js 16+ 
- PostgreSQL database (Neon recommended)
- Google Gemini API key

## 🛠️ Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd lead-scoring-backend
```

2. **Install dependencies**
```bash
npm install
```

3. **Environment Setup**
```bash
cp .env.example .env
```

Edit `.env` with your configuration:
```env
DATABASE_URL=postgresql://username:password@host:5432/database
GEMINI_API_KEY=your_gemini_api_key_here
PORT=3000
NODE_ENV=development
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRES_IN=24h
```

4. **Database Setup**
The service will automatically create the required tables on first run:
- `offers` - Product/offer information
- `leads` - Lead data from CSV uploads  
- `scoring_results` - Scoring results with AI analysis

5. **Start the server**
```bash
# Development
npm run dev

# Production
npm start
```

## 📊 API Usage

### Base URL
```
https://scoring-api-plyu.onrender.com/
```

### 1. Create/Update Product Offer

```bash
curl -X POST https://scoring-api-plyu.onrender.com/api/offer \
  -H "Content-Type: application/json" \
  -d '{
    "name": "AI Outreach Automation",
    "value_props": ["24/7 automated outreach", "6x more qualified meetings", "Personalized messaging at scale"],
    "ideal_use_cases": ["B2B SaaS mid-market", "Sales teams 10-50 reps", "Companies with $1M+ ARR"]
  }'
```

### 2. Upload Leads CSV

```bash
curl -X POST https://scoring-api-plyu.onrender.com/api/leads/upload \
  -F "leads=@sample_leads.csv"
```

**Required CSV Columns:**
- `name` - Lead's full name
- `role` - Job title/role
- `company` - Company name
- `industry` - Industry/sector
- `location` - Geographic location
- `linkedin_bio` - LinkedIn bio or description

### 3. Run Scoring

```bash
curl -X POST https://scoring-api-plyu.onrender.com/api/score \
  -H "Content-Type: application/json" \
  -d '{}'
```

Optional parameters:
- `batch_id` - Specific lead batch to score
- `offer_id` - Specific offer to use for scoring

### 4. Get Results (JSON)

```bash
curl https://scoring-api-plyu.onrender.com/api/results
```

### 5. Export Results (CSV)

```bash
curl https://scoring-api-plyu.onrender.com/api/results/csv -o scoring_results.csv
```

## 🧮 Scoring Logic

### Rule-Based Scoring (Max 50 points)

1. **Role Relevance (20 points max)**
   - Decision Maker (+20): CEO, CTO, CFO, Founder, President, Director, VP, Head of, Chief
   - Influencer (+10): Manager, Lead, Senior, Principal, Architect, Specialist
   - Other roles: 0 points

2. **Industry Match (20 points max)**
   - Exact match with ideal use cases: +20 points
   - Adjacent industry match: +10 points
   - No match: 0 points

3. **Data Completeness (10 points max)**
   - All required fields present: +10 points
   - Missing data reduces score proportionally

### AI Scoring (Max 50 points)

Uses Google Gemini AI to analyze:
- Role-product fit assessment
- Need indicators from LinkedIn bio
- Company context and stage
- Decision-making authority likelihood

**Intent Mapping:**
- High intent: 50 points
- Medium intent: 30 points  
- Low intent: 10 points

**Final Score = Rule Score + AI Score (0-100)**





### Render Deployment

1. **Create new Web Service** on Render
2. **Connect GitHub repository**
3. **Configure settings:**
   - Build Command: `npm install`
   - Start Command: `npm start`
4. **Add environment variables** in Render dashboard



## 📚 API Documentation

### Offers
- `POST /api/offer` - Create/update offer
- `GET /api/offer` - List all offers
- `GET /api/offer/latest` - Get latest offer
- `GET /api/offer/:id` - Get specific offer

### Leads  
- `POST /api/leads/upload` - Upload CSV leads
- `GET /api/leads` - List leads (optional ?batch_id filter)
- `GET /api/leads/latest-batch` - Get latest batch info

### Scoring
- `POST /api/score` - Run scoring pipeline
- `GET /api/results` - Get results as JSON
- `GET /api/results/csv` - Download results as CSV
- `DELETE /api/results` - Clear all results (testing)

