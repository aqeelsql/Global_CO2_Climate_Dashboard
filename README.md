# Global CO2 & Climate Intelligence Dashboard

This is a complete Data Visualization Techniques project aligned with CLO-5:

> Develop a web-based system using interactive visualization techniques and libraries.

The project uses HTML, CSS, JavaScript, and D3.js to create an interactive climate/CO2 dashboard similar in structure to professional dashboards such as Climate & Disaster Intelligence Dashboard and PropertyPulse.

---

## Project Features

- Dark/light professional dashboard UI
- Real dashboard-style global filters
- KPI cards
- Insight cards
- Multiple tabs/views
- D3.js interactive visualizations
- Tooltips
- Dynamic filtering
- Zoomable map-style bubble chart
- Brush selection on scatter plot
- Donut chart
- Bar chart
- Line chart
- Heatmap
- Stacked area chart
- Country explorer
- Preprocessing script
- Jupyter notebook for EDA

---

## Folder Structure

```text
Global_CO2_Climate_Dashboard/
│
├── index.html
├── style.css
├── script.js
├── README.md
│
├── data/
│   └── dashboard_data.js
│
├── dataset/
│   ├── raw_climate_co2_dataset.csv
│   └── clean_climate_co2_dataset.csv
│
├── scripts/
│   └── preprocess.py
│
├── notebook/
│   └── Global_CO2_EDA.ipynb
│
├── report/
│   └── report_outline.md
│
└── presentation/
    └── presentation_outline.md
```

---

## Dataset

The included dataset contains:

- Country
- ISO code
- Continent
- Year
- Latitude/longitude
- Total CO2 emissions
- CO2 per capita
- Population
- GDP
- GDP per capita
- Coal CO2
- Oil CO2
- Gas CO2
- Cement CO2
- Renewable energy share
- Temperature anomaly
- Emission intensity

Included data range:

- Years: 1990–2024
- Countries: 32
- Clean rows: 1,120

Recommended official source if you want to replace the included CSV:

- Our World in Data CO2 and Greenhouse Gas Emissions dataset
- GitHub repository: `https://github.com/owid/co2-data`
- CSV file: `owid-co2-data.csv`

The terminal environment blocked direct online CSV saving, so this project includes a local classroom-ready dataset with OWID-style fields. The dashboard is fully runnable immediately.

---

## How to Run

### Option 1: Open directly

Open `index.html` in your browser.

### Option 2: Recommended local server

Open terminal inside the project folder and run:

```bash
python -m http.server 8000
```

Then open:

```text
http://localhost:8000
```

---

## How to Regenerate Data

If you change the dataset or preprocessing:

```bash
python scripts/preprocess.py
```

This regenerates:

```text
dataset/clean_climate_co2_dataset.csv
data/dashboard_data.js
```

---

## Dashboard Views

### 1. Global Overview

- CO2 trend by continent
- Emission share by continent
- Top 10 countries
- Zoomable world bubble map

### 2. Climate Signals

- Global CO2 vs temperature anomaly
- GDP vs CO2 per capita scatter plot
- Brush selection
- Emission intensity heatmap

### 3. Emission Drivers

- Stacked area chart by fuel source
- Fuel mix chart
- Renewables vs emissions chart

### 4. Country Explorer

- Country CO2 trend
- Country fuel breakdown
- Country summary table

---

## Interaction Techniques Implemented

- Dropdown filtering
- Year range filtering
- Country/continent filtering
- Metric switching
- Tooltips
- Zoom and pan
- Brush selection
- Dynamic chart updates
- Click-to-focus ranking/country selection
- Dark/light mode

---

## Visualization Design Justification

| Visualization | Marks | Channels | Purpose |
|---|---|---|---|
| Line chart | Lines/points | Position, color | Show CO2 trend over time |
| Donut chart | Arcs | Angle, color | Show emission share |
| Bar chart | Rectangles | Length, color | Compare countries |
| Bubble map | Circles | Position, size, color | Show geographic emission distribution |
| Scatter plot | Circles | X/Y position, size, color | Show relation between GDP and CO2 per capita |
| Heatmap | Rectangles | Color intensity | Show emission intensity |
| Stacked area | Areas | Vertical position, color | Show fuel source contribution |

---

## Technologies Used

- HTML5
- CSS3
- JavaScript
- D3.js v7
- Python
- Pandas
- Jupyter Notebook

---

## GitHub Pages Hosting

To host:

1. Create a GitHub repository.
2. Upload all project files.
3. Go to repository settings.
4. Open Pages.
5. Select branch `main`.
6. Select root folder.
7. Save.

Your hosted link will look like:

```text
https://yourusername.github.io/Global_CO2_Climate_Dashboard/
```
