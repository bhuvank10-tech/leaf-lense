
# Plant Stress Prediction System

## Overview
A green-themed, mobile-responsive web app that uses PlantNet API to identify plants from images, then combines that with user-provided environmental data to predict plant stress conditions.

## Pages & Flow

### 1. Home Page (`/`)
- Hero section with leaf/plant illustration (CSS-based)
- Title: "Plant Stress Prediction System"
- Description of what the app does
- "Start Prediction" CTA button → navigates to `/predict`

### 2. Prediction Page (`/predict`)
- **Image Upload** section with drag-and-drop + file picker, image preview
- **Environmental Inputs** form:
  - Temperature (°C) — number input
  - Humidity (%) — number input
  - Soil Moisture (%) — number input
  - pH Level — number input (0-14, step 0.1)
- "Analyze Plant" submit button
- Loading animation during API call

### 3. Results Page (`/results`)
- Result card showing:
  - Plant Name (from PlantNet API)
  - Stress Type (derived from environmental inputs)
  - Confidence Score (from API)
  - Suggested Solution (based on stress type)
- "New Prediction" button to go back

## Backend — Lovable Cloud Edge Function

### `identify-plant` Edge Function
- Receives the uploaded image as FormData
- Forwards it to PlantNet API: `POST https://my-api.plantnet.org/v2/identify/all`
- Returns plant species + confidence score
- API key stored as a Lovable Cloud secret (never exposed to frontend)

## Stress Detection Logic (Frontend)
Based on environmental inputs after receiving API plant ID:
- **Soil Moisture < 30%** → "Drought Stress" → "Increase watering frequency and monitor soil moisture levels"
- **pH < 5.5** → "Nutrient Deficiency" → "Apply lime to raise soil pH and add balanced fertilizer"
- **Temperature > 35°C** → "Heat Stress" → "Provide shade and increase watering during peak hours"
- **Humidity > 85%** → "Fungal Risk" → "Improve air circulation and reduce overhead watering"
- **Multiple triggers** → show most severe; if none → "Healthy"

## Design
- Green color palette (emerald/green-600 primary tones)
- Clean card-based layout with subtle shadows
- Mobile-first responsive design
- Loading spinner with plant-themed animation
- Error toasts for failed API calls or invalid inputs
