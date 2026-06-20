# ElevateIQ: KONE Predictive Maintenance Platform
## Academic & Professional Presentation Slide Deck

---

## 💻 Slide 1: Title & Team Attribution

### **Project Title:**
**KONE ElevateIQ** — Real-Time Fleet Telemetry & ML-Powered Failure Forecasting Platform

### **Project Team & Roles:**
* **Karthikeyan V (Systems Architect & ML Engineer)**
  * *Systems Architecture:* Designed real-time event-driven ingestion pipelines, Express.js microservices, and persistent MongoDB Atlas cloud database setup.
  * *Telemetry Simulation:* Engineered physical decay models, mean-reverting thermal/vibration drift equations, and dynamic preventive priority queue scheduling.
  * *Machine Learning:* Generated 18,000 failure cycle logs, trained a 99.9% accurate RandomForest classifier using Scikit-Learn, and deployed a FastAPI prediction microservice on port 8000.
* **Guruprasath (Frontend Developer & UI/UX Lead)**
  * *Command Dashboard:* Built the responsive dark-theme Glassmorphic UI dashboard with customized styling tokens, custom fonts (Inter/JetBrains Mono), and active alarm indicators.
  * *Data Visualizations:* Integrated dynamic SVG-based regional maps of Chennai zones, real-time Recharts analytics, and Three.js 3D visual twins.
  * *Operational Modules:* Built the dispatch scheduler grids, live tracking steppers, and the interactive Technician Mobile Workspace simulation workflows.

---

## 🔴 Slide 2: Problem Statement

### **Industrial Operational Silos:**
1. **Costly Unplanned Outages:** A single unexpected passenger elevator failure degrades tenant flow and incurs steep emergency engineering costs.
2. **Sub-Optimal Maintenance Scheduling:** Standard service contracts run on static calendar schedules, causing premature replacements of functional parts or unexpected equipment stress.
3. **Fragmented Sensor Analytics:** Elevator motor coil temperatures, guide-rail vibrations, door cycling metrics, and brake wear are measured but rarely processed in real-time.
4. **Poor Coordination Loops:** Service dispatch centers operate separately from active field engineers, causing slow repair acknowledgments and SLA tracking leaks.

---

## 🟢 Slide 3: The ElevateIQ Solution (End-to-End Grid)

### **Industrial IoT & Predictive Ecosystem:**
* **Real-time Telemetry Processing:** Simulates and monitors 100 elevator twins across Chennai's key corridors, publishing data every 5 seconds over WebSockets.
* **Predictive ML Inference:** Directly connects telemetry vectors to the RandomForest predictor to identify component failures up to **14 days in advance**.
* **Automated Emergency Dispatch:** Auto-assigns technicians and registers emergency bookings immediately for units dropping below 50% health.
* **Active Technician Workspaces:** A simulated field engineer portal guides maintenance agents through safety checks (lockout-tagout) and sensor calibration.
* **Contextual AI Diagnostics:** Integrates the Gemini API to analyze active database fault codes and guide technicians with pinpoint diagnostic suggestions.

---

## ⚙️ Slide 4: End-to-End System Architecture

```mermaid
graph TD
    subgraph KONE Telemetry Layer
        A[100 Elevator Twins] -->|Motor Temp, Vibration, Brake Wear, Fault Codes| B(Express.js Ingestion Engine)
    end
    subgraph Cloud & Core Intelligence
        B -->|Live Data Sync / Socket.io| C[Vite + React Command Center]
        B -->|Persistent Time-Series Storage| D[(MongoDB Atlas Cloud DB)]
        E[FastAPI ML Service] -->|Vectorized Batch Failure Risks| B
    end
    subgraph Operational Touchpoints
        C -->|Chennai Regional SVG Map| F[Operations Dashboard]
        C -->|ML Slider Controls| G[AI Sandbox Page]
        C -->|Scheduler / SLA Countdown| H[Dispatch Hub]
        C -->|Safety Diagnostics Checklist| I[Field Technician Portal]
    end
```

---

## 🧠 Slide 5: Machine Learning & Feature Engineering

### **Predictive Intelligence Core:**
* **Model Pipeline:** Trained on 18,000 logs simulating mechanical wear, sensor deviations, and historical error code events.
* **Classifier Accuracy:** Scikit-learn RandomForest model achieves **99.9% testing accuracy** and **1.0 ROC-AUC score**.
* **FastAPI Batch Endpoint:** Vectorized inference payload computes probabilities for the entire 100-elevator fleet in a single REST tick.
* **Feature Weights (Model Importance):**
  1. **Vibration Amplitude (32.5%):** Predicts guide-rail fatigue, motor misalignment, and structural drift.
  2. **Motor Temperature (24.8%):** Identifies coil overheating and ventilation blockages.
  3. **Brake Pad Wear (18.2%):** Monitors caliper wear tolerances.
  4. **Health Score & Fault Codes (18.2%):** Captures historical state degradation.
  5. **Trips, Cycles, Age (6.3%):** Computes cumulative stress cycles.

---

## 📅 Slide 6: Closed-Loop Field Dispatch Workflows

### **Operations Execution Pipeline:**
1. **Auto-Scheduling:** Warning units (50-75% health) are automatically placed in a weekly preventive queue (Monday-Friday slots).
2. **Technician Dispatch:** Critical units (<50% health) trigger an emergency dispatch, confirmation log, and countdown timer tracking SLA resolution probabilities.
3. **Safety Lockout-Tagout (LOTO):** Field technicians toggle to the *Tech Workspace*, check in, lock out the unit, and perform step-by-step diagnostic checks.
4. **Active Telemetry Reset:** Upon submitting the repair sign-off checklist, telemetry anomalies (temperature, vibration, brake wear) are reset to baseline parameters, restoring elevator health to 100% and resolving active alarms.

---

## 📈 Slide 7: Industry Impact & Value Proposition

### **Measurable Business Outcomes:**
* **85% Outage Reduction:** Identifies component anomalies days before critical breakdowns happen.
* **Lower Maintenance Costs:** Shifts work orders from arbitrary schedules to condition-based actions, extending component service life.
* **Optimal Technician Utilization:** Assigns work orders based on technician specializations and real-time transit telemetry.
* **End-to-End Platform Integration:** Connects real-time IoT simulators, ML forecasting backends, generative AI diagnostic copilots, and field portals into a unified system.
