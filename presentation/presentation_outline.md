# Presentation Outline: Global CO2 & Climate Intelligence Dashboard

## Slide 1: Title

Global CO2 & Climate Intelligence Dashboard  
Interactive Visualization System using D3.js

## Slide 2: Problem Statement

Climate and CO2 data is large, time-based, and difficult to understand through raw tables. This project converts the data into an interactive web dashboard for easier analysis.

## Slide 3: Objectives

- Analyze CO2 emissions across countries and continents.
- Compare emission levels and per-capita patterns.
- Study fuel source contribution.
- Explore relationship between CO2 and temperature anomaly.
- Build an interactive D3.js web system.

## Slide 4: Dataset

- Country-year climate records.
- Years: 1990–2024.
- Countries: 32.
- Features: CO2, population, GDP, fuel emissions, renewable share, temperature anomaly.

## Slide 5: Data Preprocessing

- Removed duplicates.
- Handled missing values.
- Converted numeric columns.
- Treated outliers.
- Created emissions intensity.
- Exported cleaned data for D3.

## Slide 6: Dashboard Structure

Tabs:

1. Global Overview
2. Climate Signals
3. Emission Drivers
4. Country Explorer

## Slide 7: Key Visualizations

- Line chart for trends.
- Donut chart for continent share.
- Bar chart for top countries.
- Bubble map for geography.
- Scatter plot for relationship analysis.
- Heatmap for intensity.
- Stacked area chart for fuel contribution.

## Slide 8: Interaction Techniques

- Filters by country, continent, year and metric.
- Tooltips.
- Zoom and pan.
- Brush selection.
- Dynamic chart updates.
- Dark/light mode.

## Slide 9: Design Justification

Marks:

- Lines, points, bars, circles, arcs, areas, rectangles.

Channels:

- Position, length, color, size, angle, intensity.

## Slide 10: Conclusion

The system fulfills the CLO-5 requirement by developing a fully functional web-based dashboard using D3.js and interactive visualization techniques.

## Viva Short Answers

**Q: Why D3.js?**  
D3.js gives full control over SVG-based visualizations and supports custom interactions like tooltips, brushing, zooming, and dynamic updates.

**Q: Why line chart for CO2 trend?**  
Because line charts are best for showing continuous change over time.

**Q: Why scatter plot?**  
Because it shows the relationship between two quantitative variables: GDP per capita and CO2 per capita.

**Q: What are marks and channels in your project?**  
Marks include lines, bars, circles, arcs, and rectangles. Channels include position, size, color, length, angle, and intensity.

**Q: What preprocessing did you perform?**  
I removed duplicates, handled missing values, converted data types, treated outliers, and created derived features.
