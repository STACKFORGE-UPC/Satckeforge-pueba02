# Stackforge — Sistema de Alerta Temprana Estudiantil

Proyecto desarrollado para la hackatón **Build with Gemini · Ingeniería UPC** (Eje **A · Educación**).

## Arquitectura
- `backend/`: API REST en Node.js + Express que convierte el dataset plano `xAPI-Edu-Data.csv` en un servicio de analítica, detección de riesgo académico, simulación en vivo y explicaciones listas para Gemini.
- `frontend/`: Dashboard interactivo en React + Vite + TypeScript para docentes y tutores.

## Cómo ejecutar

### 1. Backend
```bash
cd backend
npm install
npm start
```
El servidor corre en `http://localhost:4000`.

Opcionalmente, para habilitar explicaciones generadas con Gemini:
```bash
set GEMINI_API_KEY=tu_api_key
npm start
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
La aplicación corre en `http://localhost:5173`.

## Fuente de datos y licencia
- **Dataset**: *Students' Academic Performance (xAPI-Edu-Data)* — Kaggle (`aljarah/xAPI-Edu-Data`).
- **Licencia**: CC BY-SA 4.0.
