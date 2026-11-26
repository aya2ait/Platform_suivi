# Mission & Vehicle Tracking Platform with ML Anomaly Detection

> A web platform for managing employee field missions: assignment, real-time GPS tracking of vehicles through IoT, expense and budget management, and **machine-learning detection of abnormal trips**.

*Built during a 2-month internship at ONEE (Office National de l'Électricité et de l'Eau Potable), Rabat.*

![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB)
![scikit-learn](https://img.shields.io/badge/scikit--learn-F7931E?logo=scikitlearn&logoColor=white)
![Azure](https://img.shields.io/badge/Azure-IoT%20Hub%20·%20SQL-0078D4?logo=microsoftazure&logoColor=white)
![Leaflet](https://img.shields.io/badge/Leaflet-199900?logo=leaflet&logoColor=white)

---

## Architecture

```mermaid
flowchart LR
    V[🚗 Vehicle GPS<br/>simulated devices] -- telemetry --> IOT[Azure IoT Hub]
    IOT --> API[FastAPI backend]
    API <--> DB[(Azure SQL)]
    API --> ML[Anomaly detection<br/>scikit-learn]
    API --> SAP[SAP export]
    UI[React + Leaflet<br/>dashboards & live map] <--> API
```

## Features

| Area | What it does |
|---|---|
| **Missions & assignments** | Create missions, assign employees and vehicles, check availability, validation workflow |
| **Real-time tracking** | GPS telemetry through Azure IoT Hub, live map of trips (Leaflet) |
| **Anomaly detection** | Flags abnormal trips (detours, unusual stops, speed issues) |
| **Expenses & budgets** | Travel allowances, expense claims, separate budget views for admins and directors |
| **Dashboards** | KPIs and charts (Recharts) |
| **SAP export** | Exports mission expenses for accounting |
| **Security** | Role-based authentication (admin, director, employee) |

## Machine learning: abnormal trip detection

`Backend/app/services/anomaly_detection.py`

1. **Trajectory preprocessing:** smoothing of GPS points, distance (Haversine) and bearing computation.
2. **Feature extraction:** total distance, average/max/min speed, speed variance, duration, number of stops, direction changes, acceleration variance, and more.
3. **Ensemble of models:**
   - **Isolation Forest** and **Local Outlier Factor** for unsupervised outlier detection
   - **DBSCAN** for clustering of usual routes
   - **Random Forest** for classifying the type of anomaly
4. **Anomaly score** combined from the models and shown on the dashboard. A simulator generates normal and abnormal trips for testing.

Trained models are stored in `Backend/models/` (`.pkl`).

## Run locally

**Backend**

```bash
cd Backend
pip install fastapi uvicorn sqlalchemy pyodbc scikit-learn numpy pandas azure-iot-device python-dotenv
# create Backend/.env (see below)
uvicorn app.main:app --reload
```

**Frontend**

```bash
cd Frontend/mon-app-frontend
npm install
npm start
```

**Environment variables** (`Backend/.env`, never committed):

```bash
DATABASE_URL=mssql+pyodbc://<user>:<password>@<server>/<db>?driver=ODBC+Driver+18+for+SQL+Server
IOT_HUB_CONNECTION_STRING=HostName=...;DeviceId=...;SharedAccessKey=...
SECRET_KEY=<random-secret>
```

## Structure

```text
Backend/app/
├── api/endpoints/   # missions, affectations, vehicules, budget, anomaly, map, sap_export, auth…
├── services/        # business logic + anomaly_detection + IoT simulator
├── schemas/         # Pydantic models
├── models/          # SQLAlchemy models
└── core/            # config, database, security, auth
Frontend/mon-app-frontend/   # React, React-Bootstrap, Leaflet, Recharts
```

---

**Author:** Aya Ait Sidi Abdelkrim · [LinkedIn](https://www.linkedin.com/in/aya-ait-sidi-abdelkrim)
