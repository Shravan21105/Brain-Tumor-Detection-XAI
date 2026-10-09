# NeuroXAI - Brain Tumor Detection & Explainable AI Platform

**End-to-End Brain Tumor Detection and Analysis using Deep Learning and Explainable AI**

A research-oriented platform for brain MRI classification using VGG16 with comprehensive Explainable AI visualizations and reliability metrics.

## 🎯 Project Overview

NeuroXAI classifies brain MRI images into four categories:
- Glioma
- Meningioma
- Pituitary Tumor
- No Tumor

The platform provides:
- VGG16-based deep learning classification
- Explainable AI visualizations (Grad-CAM, Grad-CAM++, SHAP, LIME)
- XAI reliability analysis (faithfulness, stability, consistency)
- Persistent analysis history with database storage
- Research-oriented PDF reports

**⚠️ Research Prototype:** This is an academic research project and not intended for clinical diagnosis.

## 🏗️ Architecture

```
React + TypeScript Frontend (Vite)
            ↓
        FastAPI Backend
            ↓
    ┌───────┴───────┐
    ↓               ↓
VGG16 Model    PostgreSQL
(TensorFlow)    Database
    ↓
XAI Methods
(Grad-CAM, SHAP, LIME)
    ↓
Reliability Analysis
    ↓
PDF Reports
```

## 🚀 Technology Stack

### Frontend
- React 18 + TypeScript
- Vite (build tool)
- Tailwind CSS
- React Router DOM
- Axios
- Lucide React (icons)
- Framer Motion

### Backend
- FastAPI (Python web framework)
- TensorFlow 2.15 + Keras 2.15
- PostgreSQL + SQLAlchemy
- SHAP 0.43.0
- LIME 0.2.0.1
- OpenCV + Pillow
- ReportLab (PDF generation)

### Model
- VGG16 architecture
- Trained on brain MRI dataset (7,200 images)
- Input size: 224×224×3
- 4 output classes

## 📋 Prerequisites

- Python 3.11+
- Node.js 18+ & npm
- PostgreSQL 14+
- Git

## 🔧 Installation & Setup

### 1. Clone Repository

```bash
git clone <repository-url>
cd "Brain Tumor Explainable AI VGG16"
```

### 2. Backend Setup

#### Create Python Virtual Environment

```bash
cd backend
python -m venv venv

# Windows
.\venv\Scripts\Activate.ps1

# Linux/Mac
source venv/bin/activate
```

#### Install Dependencies

```bash
pip install -r requirements.txt
```

#### Configure Environment

Create `.env` file in `backend/` directory:

```bash
cp .env.example .env
```

Edit `.env` with your configuration:
```env
DATABASE_URL=postgresql://postgres:your_password@localhost:5432/neuroxai
MODEL_PATH=../Models/BrainTumor_VGG16.keras
```

#### Setup PostgreSQL Database

```bash
# Create database
psql -U postgres
CREATE DATABASE neuroxai;
\q
```

The database tables will be created automatically on first run.

#### Verify Model File

Ensure the trained VGG16 model exists at:
```
Models/BrainTumor_VGG16.keras
```

### 3. Frontend Setup

```bash
cd frontend
npm install
```

Configure API endpoint in `frontend/.env`:
```env
VITE_API_BASE_URL=http://localhost:8000
```

## 🏃 Running the Application

### Start Backend Server

```bash
cd backend

# Activate virtual environment
.\venv\Scripts\Activate.ps1  # Windows
source venv/bin/activate      # Linux/Mac

# Run FastAPI server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Backend will be available at: `http://localhost:8000`
API Documentation: `http://localhost:8000/docs`

### Start Frontend Development Server

```bash
cd frontend
npm run dev
```

Frontend will be available at: `http://localhost:5173`

## 📁 Project Structure

```
Brain Tumor Explainable AI VGG16/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── v1/
│   │   │       ├── analysis.py      # Analysis endpoints
│   │   │       ├── health.py        # Health check endpoints
│   │   │       └── xai.py           # XAI & reliability endpoints
│   │   ├── core/
│   │   │   └── config.py            # Configuration management
│   │   ├── database/
│   │   │   ├── connection.py        # Database connection
│   │   │   └── models.py            # SQLAlchemy models
│   │   ├── ml/
│   │   │   ├── model_loader.py      # VGG16 model loader
│   │   │   ├── inference.py         # Prediction service
│   │   │   ├── preprocessing.py     # Image preprocessing
│   │   │   ├── gradcam.py           # Grad-CAM implementation
│   │   │   ├── explainability.py    # SHAP & LIME
│   │   │   └── reliability.py       # Reliability analysis
│   │   ├── schemas/
│   │   │   └── analysis.py          # Pydantic schemas
│   │   └── main.py                  # FastAPI application
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── layout/
│   │   │       ├── Navbar.tsx
│   │   │       └── Footer.tsx
│   │   ├── contexts/
│   │   │   └── ThemeContext.tsx     # Theme management
│   │   ├── pages/
│   │   │   ├── LandingPage.tsx      # Home page
│   │   │   ├── AnalyzePage.tsx      # Main analysis page
│   │   │   ├── HistoryPage.tsx      # Analysis history
│   │   │   ├── HowItWorksPage.tsx   # Documentation
│   │   │   ├── SettingsPage.tsx     # Settings & health
│   │   │   └── NotFoundPage.tsx     # 404 page
│   │   ├── services/
│   │   │   ├── apiClient.ts         # Axios configuration
│   │   │   ├── analysisService.ts   # Analysis API calls
│   │   │   └── healthService.ts     # Health check API
│   │   ├── types/
│   │   │   └── index.ts             # TypeScript types
│   │   ├── App.tsx                  # Main app component
│   │   ├── main.tsx                 # Entry point
│   │   └── index.css                # Global styles
│   ├── package.json
│   └── .env
│
├── Models/
│   └── BrainTumor_VGG16.keras       # Trained VGG16 model (93 MB)
│
├── MRI Data/
│   ├── Training/                    # 5,600 images
│   └── Testing/                     # 1,600 images
│
└── README.md
```

## 🔬 Usage Workflow

1. **Upload MRI**: Navigate to "Scan & Analyse MRI" and upload a brain MRI image (JPEG/PNG)
2. **View Prediction**: See VGG16 classification results with confidence scores
3. **Generate XAI**: Click "Generate XAI" to create Grad-CAM, Grad-CAM++, SHAP, and LIME visualizations
4. **Reliability Analysis**: Generate faithfulness, stability, and consistency metrics
5. **Review History**: Access past analyses in the History page
6. **Delete Records**: Remove individual analyses as needed

## 🧪 API Endpoints

### Health Checks
- `GET /api/v1/health` - Backend health
- `GET /api/v1/health/model` - VGG16 model status
- `GET /api/v1/health/database` - Database connection

### Analysis
- `POST /api/v1/analysis` - Upload MRI and create analysis
- `GET /api/v1/analysis/{id}` - Get analysis by ID
- `DELETE /api/v1/analysis/{id}` - Delete analysis
- `GET /api/v1/history` - Get analysis history

### XAI & Reliability
- `POST /api/v1/analysis/{id}/xai` - Generate XAI explanations
- `POST /api/v1/analysis/{id}/reliability` - Generate reliability metrics

## 🎨 Features

### Implemented
✅ VGG16 brain tumor classification  
✅ Real-time model inference  
✅ Grad-CAM & Grad-CAM++ visualizations  
✅ SHAP explanations  
✅ LIME explanations  
✅ Faithfulness analysis (deletion curves)  
✅ Stability analysis (perturbation testing)  
✅ Consistency analysis (method comparison)  
✅ PostgreSQL database persistence  
✅ Analysis history with search/filter  
✅ Individual record deletion  
✅ Responsive UI (Light/Dark/System themes)  
✅ Health status monitoring  

### In Progress
🚧 PDF report generation  
🚧 XAI visualization image serving  
🚧 Detailed analysis view pages  

## 🐛 Troubleshooting

### Backend Issues

**Model not loading:**
- Verify model file exists at `Models/BrainTumor_VGG16.keras`
- Check Python version (3.11+)
- Ensure TensorFlow 2.15 is installed correctly

**Database connection failed:**
- Verify PostgreSQL is running
- Check DATABASE_URL in `.env`
- Ensure database `neuroxai` exists

**Import errors:**
- Activate virtual environment
- Reinstall dependencies: `pip install -r requirements.txt`

### Frontend Issues

**API connection failed:**
- Verify backend is running on port 8000
- Check VITE_API_BASE_URL in `.env`
- Check browser console for CORS errors

**Build errors:**
- Delete `node_modules` and `package-lock.json`
- Run `npm install` again
- Check Node.js version (18+)

## 📊 Model Information

- **Architecture**: VGG16 (transfer learning)
- **Framework**: TensorFlow 2.15 + Keras 2.15
- **Input Size**: 224×224×3 (RGB)
- **Output Classes**: 4
- **Training Dataset**: 5,600 images (1,400 per class)
- **Test Dataset**: 1,600 images (400 per class)
- **Model Size**: 92.99 MB

## ⚖️ License & Disclaimer

This is an academic research project for educational purposes.

**⚠️ IMPORTANT DISCLAIMER:**
- This system is a research prototype
- NOT intended for clinical diagnosis
- NOT validated for medical use
- NOT a substitute for professional medical advice
- For research and educational purposes only

## 👥 Contributors

Final Year Engineering Research Project - 2026

## 📚 References

- Grad-CAM: Visual Explanations from Deep Networks
- Grad-CAM++: Improved Visual Explanations
- SHAP: A Unified Approach to Interpreting Model Predictions
- LIME: Local Interpretable Model-agnostic Explanations

---

**Built with React + TypeScript + FastAPI + TensorFlow**
