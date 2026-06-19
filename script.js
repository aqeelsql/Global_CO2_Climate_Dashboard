const DATA = window.DASHBOARD_DATA;

const state = {
  metric: "co2_mt",
  continent: "All",
  country: "All",
  yearFrom: DATA.meta.startYear,
  yearTo: DATA.meta.endYear,
  minCo2: 0,
  activeTab: "overview",
  focusContinent: null,
};

const colors = {
  Asia: "#3b82f6",
  Europe: "#22d3ee",
  "North America": "#f43f5e",
  "South America": "#f59e0b",
  Africa: "#2df58c",
  Oceania: "#a855f7",
};

const fuelColors = {
  coal_co2_mt: "#64748b",
  oil_co2_mt: "#f97316",
  gas_co2_mt: "#38bdf8",
  cement_co2_mt: "#a855f7",
};

const metricInfo = {
  co2_mt: { label: "Total CO2", unit: "Mt", aggregate: "sum", icon: "🏭" },
  co2_per_capita_t: { label: "CO2 per capita", unit: "t/person", aggregate: "mean", icon: "👤" },
  temperature_anomaly_c: { label: "Temperature anomaly", unit: "°C", aggregate: "mean", icon: "🌡️" },
  renewable_share_pct: { label: "Renewable share", unit: "%", aggregate: "mean", icon: "🍃" },
};

const fmt = d3.format(",");
const fmt1 = d3.format(",.1f");
const fmt2 = d3.format(",.2f");
const compact = d3.format(".3s");
const tt = d3.select("#tooltip");

function showTT(html, event) {
  tt.html(html)
    .style("opacity", 1)
    .style("left", `${Math.min(event.clientX + 16, window.innerWidth - 310)}px`)
    .style("top", `${Math.min(event.clientY + 16, window.innerHeight - 220)}px`);
}

function hideTT() {
  tt.style("opacity", 0);
}

function clear(id) {
  d3.select(`#${id}`).html("");
}

function chartBox(id, height = 350) {
  const el = document.getElementById(id);
  const width = Math.max(el.clientWidth || 800, 320);
  const svg = d3.select(el).append("svg").attr("width", width).attr("height", height);
  return { el, svg, width, height };
}

function metricValueLabel(value, metric = state.metric) {
  const info = metricInfo[metric];
  if (metric === "co2_mt") return `${fmt1(value)} ${info.unit}`;
  if (metric === "co2_per_capita_t") return `${fmt2(value)} ${info.unit}`;
  if (metric === "temperature_anomaly_c") return `${fmt2(value)}${info.unit}`;
  return `${fmt1(value)}${info.unit}`;
}

function groupMetric(records, groupKey, metric = state.metric) {
  const info = metricInfo[metric];
  const grouped = d3.rollups(
    records,
    v => info.aggregate === "sum" ? d3.sum(v, d => +d[metric]) : d3.mean(v, d => +d[metric]),
    d => d[groupKey]
  );
  return grouped.map(([key, value]) => ({ key, value }));
}

function filteredRecords() {
  return DATA.rawRecords.filter(d =>
    d.year >= state.yearFrom &&
    d.year <= state.yearTo &&
    (state.continent === "All" || d.continent === state.continent) &&
    (state.country === "All" || d.country === state.country) &&
    d.co2_mt >= state.minCo2
  );
}

function selectedYearRecords() {
  return DATA.rawRecords.filter(d =>
    d.year === state.yearTo &&
    (state.continent === "All" || d.continent === state.continent) &&
    (state.country === "All" || d.country === state.country) &&
    d.co2_mt >= state.minCo2
  );
}

function aggregateByYear(records) {
  return d3.rollups(
    records,
    v => ({
      year: v[0].year,
      co2_mt: d3.sum(v, d => d.co2_mt),
      population: d3.sum(v, d => d.population),
      temperature_anomaly_c: d3.mean(v, d => d.temperature_anomaly_c),
      renewable_share_pct: d3.mean(v, d => d.renewable_share_pct),
      coal_co2_mt: d3.sum(v, d => d.coal_co2_mt),
      oil_co2_mt: d3.sum(v, d => d.oil_co2_mt),
      gas_co2_mt: d3.sum(v, d => d.gas_co2_mt),
      cement_co2_mt: d3.sum(v, d => d.cement_co2_mt),
    }),
    d => d.year
  ).map(([, v]) => ({
    ...v,
    co2_per_capita_t: v.co2_mt * 1_000_000 / v.population,
  })).sort((a, b) => a.year - b.year);
}

function correlation(xs, ys) {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) return 0;
  const mx = d3.mean(xs), my = d3.mean(ys);
  const cov = d3.sum(xs, (x, i) => (x - mx) * (ys[i] - my));
  const sx = Math.sqrt(d3.sum(xs, x => (x - mx) ** 2));
  const sy = Math.sqrt(d3.sum(ys, y => (y - my) ** 2));
  return sx && sy ? cov / (sx * sy) : 0;
}

function initControls() {
  document.getElementById("dataBadge").textContent =
    `${DATA.meta.recordCount.toLocaleString()} records loaded`;

  const continentSelect = d3.select("#continentSelect");
  DATA.continents.forEach(c => continentSelect.append("option").attr("value", c).text(c));

  const countrySelect = d3.select("#countrySelect");
  DATA.countries.forEach(c => countrySelect.append("option").attr("value", c).text(c));

  const years = d3.range(DATA.meta.startYear, DATA.meta.endYear + 1);
  const yFrom = d3.select("#yearFrom");
  const yTo = d3.select("#yearTo");
  years.forEach(y => {
    yFrom.append("option").attr("value", y).text(y);
    yTo.append("option").attr("value", y).text(y);
  });
  yFrom.property("value", state.yearFrom);
  yTo.property("value", state.yearTo);

  d3.select("#metricSelect").on("change", e => { state.metric = e.target.value; renderAll(); });
  d3.select("#continentSelect").on("change", e => {
    state.continent = e.target.value;
    if (state.continent !== "All") state.country = "All";
    d3.select("#countrySelect").property("value", state.country);
    renderAll();
  });
  d3.select("#countrySelect").on("change", e => {
    state.country = e.target.value;
    if (state.country !== "All") {
      const rec = DATA.rawRecords.find(d => d.country === state.country);
      state.continent = rec ? rec.continent : "All";
      d3.select("#continentSelect").property("value", state.continent);
    }
    renderAll();
  });
  d3.select("#yearFrom").on("change", e => {
    state.yearFrom = +e.target.value;
    if (state.yearFrom > state.yearTo) {
      state.yearTo = state.yearFrom;
      d3.select("#yearTo").property("value", state.yearTo);
    }
    renderAll();
  });
  d3.select("#yearTo").on("change", e => {
    state.yearTo = +e.target.value;
    if (state.yearTo < state.yearFrom) {
      state.yearFrom = state.yearTo;
      d3.select("#yearFrom").property("value", state.yearFrom);
    }
    renderAll();
  });
  d3.select("#minCo2").on("change", e => { state.minCo2 = +e.target.value; renderAll(); });

  d3.select("#resetBtn").on("click", () => {
    state.metric = "co2_mt";
    state.continent = "All";
    state.country = "All";
    state.yearFrom = DATA.meta.startYear;
    state.yearTo = DATA.meta.endYear;
    state.minCo2 = 0;
    state.focusContinent = null;
    d3.select("#metricSelect").property("value", state.metric);
    d3.select("#continentSelect").property("value", state.continent);
    d3.select("#countrySelect").property("value", state.country);
    d3.select("#yearFrom").property("value", state.yearFrom);
    d3.select("#yearTo").property("value", state.yearTo);
    d3.select("#minCo2").property("value", state.minCo2);
    renderAll();
  });

  d3.select("#themeToggle").on("click", () => {
    document.body.classList.toggle("light");
    const light = document.body.classList.contains("light");
    d3.select("#themeToggle").text(light ? "☀️ Light" : "🌙 Dark");
  });

  d3.selectAll(".tabs button").on("click", e => {
    state.activeTab = e.currentTarget.dataset.tab;
    d3.selectAll(".tabs button").classed("active", d => false);
    d3.select(e.currentTarget).classed("active", true);
    d3.selectAll(".tab-panel").classed("active", false);
    d3.select(`#tab-${state.activeTab}`).classed("active", true);
    renderAll();
  });
}

function renderKPIs() {
  const latest = selectedYearRecords();
  const totalCo2 = d3.sum(latest, d => d.co2_mt);
  const totalPop = d3.sum(latest, d => d.population);
  const avgPc = totalCo2 * 1_000_000 / totalPop;
  const topCountry = d3.greatest(latest, d => d.co2_mt);
  const topPerCapita = d3.greatest(latest, d => d.co2_per_capita_t);
  const yearly = aggregateByYear(filteredRecords());
  const corr = correlation(yearly.map(d => d.co2_mt), yearly.map(d => d.temperature_anomaly_c));

  const kpis = [
    { icon: "🏭", label: "Total CO2", value: `${fmt1(totalCo2)} Mt`, sub: `selected year ${state.yearTo}` },
    { icon: "👑", label: "Highest emitter", value: topCountry?.country || "N/A", sub: topCountry ? `${fmt1(topCountry.co2_mt)} Mt` : "no data" },
    { icon: "👤", label: "Avg per capita", value: `${fmt2(avgPc)} t`, sub: "weighted by population" },
    { icon: "🌍", label: "Population covered", value: compact(totalPop), sub: `${latest.length} countries in view` },
    { icon: "⚡", label: "Highest per capita", value: topPerCapita?.country || "N/A", sub: topPerCapita ? `${fmt2(topPerCapita.co2_per_capita_t)} t/person` : "no data" },
    { icon: "🌡️", label: "Climate signal", value: `r=${fmt2(corr)}`, sub: "CO2 vs temp anomaly" },
  ];

  const cards = d3.select("#kpiGrid").selectAll(".kpi-card").data(kpis);
  const entered = cards.enter().append("div").attr("class", "kpi-card");
  entered.append("div").attr("class", "kpi-icon");
  entered.append("div").attr("class", "kpi-label");
  entered.append("div").attr("class", "kpi-value");
  entered.append("div").attr("class", "kpi-sub");
  cards.merge(entered).select(".kpi-icon").text(d => d.icon);
  cards.merge(entered).select(".kpi-label").text(d => d.label);
  cards.merge(entered).select(".kpi-value").text(d => d.value);
  cards.merge(entered).select(".kpi-sub").text(d => d.sub);
  cards.exit().remove();
}

function renderInsights() {
  const latest = selectedYearRecords();
  const yearly = aggregateByYear(filteredRecords());
  const first = yearly[0], last = yearly.at(-1);
  const movement = first && last ? ((last.co2_mt - first.co2_mt) / first.co2_mt) * 100 : 0;
  const continentRank = groupMetric(latest, "continent", "co2_mt").sort((a, b) => b.value - a.value)[0];
  const fastest = DATA.countries.map(country => {
    const r = DATA.rawRecords.filter(d => d.country === country && d.year >= state.yearFrom && d.year <= state.yearTo);
    if (r.length < 2) return null;
    return { country, change: ((r.at(-1).co2_mt - r[0].co2_mt) / r[0].co2_mt) * 100 };
  }).filter(Boolean).sort((a, b) => b.change - a.change)[0];
  const corr = correlation(yearly.map(d => d.co2_mt), yearly.map(d => d.temperature_anomaly_c));

  const insights = [
    {
      title: "Period movement",
      strong: `${movement >= 0 ? "+" : ""}${fmt1(movement)}% CO2 change`,
      text: `From ${state.yearFrom} to ${state.yearTo}, the selected view shows ${movement >= 0 ? "growth" : "decline"} in total emissions.`,
    },
    {
      title: "Regional impact",
      strong: continentRank ? continentRank.key : "N/A",
      text: continentRank ? `Largest regional contributor with ${fmt1(continentRank.value)} Mt CO2 in ${state.yearTo}.` : "No records found.",
    },
    {
      title: "Fastest growth",
      strong: fastest ? fastest.country : "N/A",
      text: fastest ? `Emissions changed by ${fmt1(fastest.change)}% in the selected period.` : "No growth calculation available.",
    },
    {
      title: "Climate signal",
      strong: `CO2 r=${fmt2(corr)}`,
      text: "Correlation is descriptive and should not be interpreted as direct causation.",
    },
  ];

  const cards = d3.select("#insightGrid").selectAll(".insight-card").data(insights);
  const entered = cards.enter().append("div").attr("class", "insight-card");
  entered.append("h3");
  entered.append("strong");
  entered.append("p");
  cards.merge(entered).select("h3").text(d => d.title);
  cards.merge(entered).select("strong").text(d => d.strong);
  cards.merge(entered).select("p").text(d => d.text);
  cards.exit().remove();
}

function drawAxes(g, xAxis, yAxis, innerHeight) {
  g.append("g").attr("class", "axis").attr("transform", `translate(0,${innerHeight})`).call(xAxis);
  g.append("g").attr("class", "axis").call(yAxis);
  g.append("g").attr("class", "gridline").call(yAxis.tickSize(-g.node().getBBox().width).tickFormat(""));
}

function buildContinentTrend() {
  clear("continentTrendChart");
  const { svg, width, height } = chartBox("continentTrendChart", 430);
  const margin = { top: 24, right: 30, bottom: 46, left: 64 };
  const iw = width - margin.left - margin.right;
  const ih = height - margin.top - margin.bottom;
  const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);

  const records = filteredRecords().filter(d => !state.focusContinent || d.continent === state.focusContinent);
  const nested = d3.groups(records, d => d.continent).map(([continent, values]) => {
    const byYear = d3.rollups(
      values,
      v => metricInfo[state.metric].aggregate === "sum" ? d3.sum(v, d => d[state.metric]) : d3.mean(v, d => d[state.metric]),
      d => d.year
    ).map(([year, value]) => ({ year, value })).sort((a, b) => a.year - b.year);
    return { continent, values: byYear };
  });

  const x = d3.scaleLinear().domain([state.yearFrom, state.yearTo]).range([0, iw]);
  const yMax = d3.max(nested, d => d3.max(d.values, v => v.value)) || 1;
  const y = d3.scaleLinear().domain([0, yMax * 1.12]).nice().range([ih, 0]);
  const line = d3.line().x(d => x(d.year)).y(d => y(d.value)).curve(d3.curveMonotoneX);

  drawAxes(g, d3.axisBottom(x).tickFormat(d3.format("d")), d3.axisLeft(y).ticks(6), ih);

  g.selectAll(".trend-line")
    .data(nested)
    .enter()
    .append("path")
    .attr("class", "trend-line")
    .attr("fill", "none")
    .attr("stroke", d => colors[d.continent])
    .attr("stroke-width", 3)
    .attr("d", d => line(d.values));

  g.selectAll(".trend-point")
    .data(nested.flatMap(d => d.values.map(v => ({ ...v, continent: d.continent }))))
    .enter()
    .append("circle")
    .attr("cx", d => x(d.year))
    .attr("cy", d => y(d.value))
    .attr("r", 4)
    .attr("fill", d => colors[d.continent])
    .attr("opacity", 0)
    .on("mouseenter", function (event, d) {
      d3.select(this).attr("opacity", 1).attr("r", 6);
      showTT(`<b>${d.continent}</b><br>${d.year}<br>${metricInfo[state.metric].label}: ${metricValueLabel(d.value)}`, event);
    })
    .on("mouseleave", function () {
      d3.select(this).attr("opacity", 0).attr("r", 4);
      hideTT();
    });

  const legend = d3.select("#continentTrendChart").append("div").attr("class", "legend");
  DATA.continents.forEach(c => {
    const item = legend.append("div").attr("class", "legend-item")
      .style("opacity", state.focusContinent && state.focusContinent !== c ? 0.45 : 1)
      .on("click", () => {
        state.focusContinent = state.focusContinent === c ? null : c;
        buildContinentTrend();
      });
    item.append("span").attr("class", "swatch").style("background", colors[c]);
    item.append("span").text(c);
  });
}

function buildContinentDonut() {
  clear("continentDonutChart");
  const { svg, width, height } = chartBox("continentDonutChart", 350);
  const radius = Math.min(width, height) / 2 - 34;
  const g = svg.append("g").attr("transform", `translate(${width / 2},${height / 2})`);
  const data = groupMetric(selectedYearRecords(), "continent").filter(d => d.value > 0);
  const pie = d3.pie().value(d => d.value).sort(null);
  const arc = d3.arc().innerRadius(radius * 0.58).outerRadius(radius);

  g.selectAll("path")
    .data(pie(data))
    .enter()
    .append("path")
    .attr("d", arc)
    .attr("fill", d => colors[d.data.key])
    .attr("stroke", "var(--panel)")
    .attr("stroke-width", 3)
    .on("mouseenter", (event, d) => {
      showTT(`<b>${d.data.key}</b><br>${metricInfo[state.metric].label}: ${metricValueLabel(d.data.value)}<br>Share: ${fmt1((d.endAngle - d.startAngle) / (Math.PI * 2) * 100)}%`, event);
    })
    .on("mouseleave", hideTT);

  const total = d3.sum(data, d => d.value);
  g.append("text").attr("text-anchor", "middle").attr("y", -6).attr("fill", "var(--text)").attr("font-size", 24).attr("font-weight", 900).text(metricValueLabel(total));
  g.append("text").attr("text-anchor", "middle").attr("y", 20).attr("fill", "var(--muted)").attr("font-size", 12).text(`in ${state.yearTo}`);
}

function buildTopCountries() {
  clear("topCountriesChart");
  const { svg, width, height } = chartBox("topCountriesChart", 350);
  const margin = { top: 10, right: 72, bottom: 34, left: 136 };
  const iw = width - margin.left - margin.right;
  const ih = height - margin.top - margin.bottom;
  const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);
  const data = selectedYearRecords().sort((a, b) => b[state.metric] - a[state.metric]).slice(0, 10);
  const x = d3.scaleLinear().domain([0, d3.max(data, d => d[state.metric]) || 1]).nice().range([0, iw]);
  const y = d3.scaleBand().domain(data.map(d => d.country)).range([0, ih]).padding(0.25);

  g.append("g").attr("class", "axis").call(d3.axisLeft(y).tickSize(0));
  g.append("g").attr("class", "axis").attr("transform", `translate(0,${ih})`).call(d3.axisBottom(x).ticks(5).tickFormat(compact));

  g.selectAll("rect")
    .data(data)
    .enter()
    .append("rect")
    .attr("x", 0)
    .attr("y", d => y(d.country))
    .attr("height", y.bandwidth())
    .attr("rx", 8)
    .attr("width", d => x(d[state.metric]))
    .attr("fill", d => colors[d.continent])
    .on("click", (_, d) => {
      state.country = d.country;
      state.continent = d.continent;
      d3.select("#countrySelect").property("value", state.country);
      d3.select("#continentSelect").property("value", state.continent);
      renderAll();
    })
    .on("mouseenter", (event, d) => {
      showTT(`<b>${d.country}</b><br>${d.continent}<br>${metricInfo[state.metric].label}: ${metricValueLabel(d[state.metric])}<br>CO2: ${fmt1(d.co2_mt)} Mt`, event);
    })
    .on("mouseleave", hideTT);

  g.selectAll(".bar-label")
    .data(data)
    .enter()
    .append("text")
    .attr("class", "bar-label")
    .attr("x", d => x(d[state.metric]) + 8)
    .attr("y", d => y(d.country) + y.bandwidth() / 2 + 4)
    .attr("fill", "var(--text)")
    .attr("font-weight", 800)
    .attr("font-size", 12)
    .text(d => metricValueLabel(d[state.metric]));
}

function buildBubbleMap() {
  clear("bubbleMap");
  const { svg, width, height } = chartBox("bubbleMap", 470);
  const projection = d3.geoNaturalEarth1().scale(width / 6.2).translate([width / 2, height / 2]);
  const path = d3.geoPath(projection);
  const g = svg.append("g");

  g.append("path")
    .datum({ type: "Sphere" })
    .attr("d", path)
    .attr("fill", "rgba(56,189,248,0.05)")
    .attr("stroke", "rgba(120,157,200,0.24)");

  const graticule = d3.geoGraticule10();
  g.append("path").datum(graticule).attr("d", path).attr("fill", "none").attr("stroke", "rgba(120,157,200,0.13)");

  const data = selectedYearRecords();
  const r = d3.scaleSqrt().domain([0, d3.max(data, d => d.co2_mt) || 1]).range([4, 38]);

  g.selectAll("circle")
    .data(data)
    .enter()
    .append("circle")
    .attr("cx", d => projection([d.longitude, d.latitude])[0])
    .attr("cy", d => projection([d.longitude, d.latitude])[1])
    .attr("r", d => r(d.co2_mt))
    .attr("fill", d => colors[d.continent])
    .attr("fill-opacity", 0.72)
    .attr("stroke", "white")
    .attr("stroke-opacity", 0.35)
    .on("mouseenter", (event, d) => {
      showTT(`<b>${d.country}</b><br>${d.continent}<br>CO2: ${fmt1(d.co2_mt)} Mt<br>Per capita: ${fmt2(d.co2_per_capita_t)} t/person`, event);
    })
    .on("mouseleave", hideTT);

  svg.call(d3.zoom().scaleExtent([1, 7]).on("zoom", event => g.attr("transform", event.transform)));
}

function buildClimateSignal() {
  clear("climateSignalChart");
  const { svg, width, height } = chartBox("climateSignalChart", 350);
  const margin = { top: 20, right: 58, bottom: 42, left: 64 };
  const iw = width - margin.left - margin.right;
  const ih = height - margin.top - margin.bottom;
  const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);
  const data = aggregateByYear(filteredRecords());
  const x = d3.scaleLinear().domain(d3.extent(data, d => d.year)).range([0, iw]);
  const y1 = d3.scaleLinear().domain([0, d3.max(data, d => d.co2_mt) || 1]).nice().range([ih, 0]);
  const y2 = d3.scaleLinear().domain(d3.extent(data, d => d.temperature_anomaly_c)).nice().range([ih, 0]);

  g.append("g").attr("class", "axis").attr("transform", `translate(0,${ih})`).call(d3.axisBottom(x).tickFormat(d3.format("d")));
  g.append("g").attr("class", "axis").call(d3.axisLeft(y1).ticks(5).tickFormat(d => compact(d)));
  g.append("g").attr("class", "axis").attr("transform", `translate(${iw},0)`).call(d3.axisRight(y2).ticks(5));

  const co2Line = d3.line().x(d => x(d.year)).y(d => y1(d.co2_mt)).curve(d3.curveMonotoneX);
  const tempLine = d3.line().x(d => x(d.year)).y(d => y2(d.temperature_anomaly_c)).curve(d3.curveMonotoneX);

  g.append("path").datum(data).attr("fill", "none").attr("stroke", "#38bdf8").attr("stroke-width", 3).attr("d", co2Line);
  g.append("path").datum(data).attr("fill", "none").attr("stroke", "#f43f5e").attr("stroke-width", 3).attr("stroke-dasharray", "6 5").attr("d", tempLine);

  g.selectAll("circle.co2")
    .data(data)
    .enter().append("circle")
    .attr("cx", d => x(d.year)).attr("cy", d => y1(d.co2_mt)).attr("r", 4)
    .attr("fill", "#38bdf8").attr("opacity", 0)
    .on("mouseenter", function (event, d) {
      d3.select(this).attr("opacity", 1);
      showTT(`<b>${d.year}</b><br>CO2: ${fmt1(d.co2_mt)} Mt<br>Temp anomaly: ${fmt2(d.temperature_anomaly_c)}°C`, event);
    }).on("mouseleave", function () { d3.select(this).attr("opacity", 0); hideTT(); });

  const legend = d3.select("#climateSignalChart").append("div").attr("class", "legend");
  [["#38bdf8", "CO2 emissions"], ["#f43f5e", "Temperature anomaly"]].forEach(([c, t]) => {
    const item = legend.append("div").attr("class", "legend-item");
    item.append("span").attr("class", "swatch").style("background", c);
    item.append("span").text(t);
  });
}

function buildGdpScatter() {
  clear("gdpScatterChart");
  const { svg, width, height } = chartBox("gdpScatterChart", 330);
  const margin = { top: 15, right: 28, bottom: 52, left: 60 };
  const iw = width - margin.left - margin.right;
  const ih = height - margin.top - margin.bottom;
  const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);
  const data = selectedYearRecords().filter(d => d.gdp_per_capita > 0 && d.co2_per_capita_t > 0);
  const x = d3.scaleLog().domain(d3.extent(data, d => d.gdp_per_capita)).nice().range([0, iw]);
  const y = d3.scaleLinear().domain([0, d3.max(data, d => d.co2_per_capita_t) || 1]).nice().range([ih, 0]);
  const r = d3.scaleSqrt().domain([0, d3.max(data, d => d.co2_mt) || 1]).range([4, 24]);

  g.append("g").attr("class", "axis").attr("transform", `translate(0,${ih})`).call(d3.axisBottom(x).ticks(5, "~s"));
  g.append("g").attr("class", "axis").call(d3.axisLeft(y).ticks(6));
  g.append("text").attr("x", iw / 2).attr("y", ih + 42).attr("fill", "var(--muted)").attr("text-anchor", "middle").text("GDP per capita");
  g.append("text").attr("transform", "rotate(-90)").attr("x", -ih / 2).attr("y", -44).attr("fill", "var(--muted)").attr("text-anchor", "middle").text("CO2 per capita");

  const dots = g.selectAll("circle.dot").data(data).enter().append("circle")
    .attr("class", "dot")
    .attr("cx", d => x(d.gdp_per_capita))
    .attr("cy", d => y(d.co2_per_capita_t))
    .attr("r", d => r(d.co2_mt))
    .attr("fill", d => colors[d.continent])
    .attr("fill-opacity", 0.72)
    .attr("stroke", "white")
    .attr("stroke-opacity", 0.3)
    .on("mouseenter", (event, d) => showTT(`<b>${d.country}</b><br>GDP/capita: $${fmt(d.gdp_per_capita)}<br>CO2/capita: ${fmt2(d.co2_per_capita_t)} t<br>Total CO2: ${fmt1(d.co2_mt)} Mt`, event))
    .on("mouseleave", hideTT);

  const brush = d3.brush()
    .extent([[0, 0], [iw, ih]])
    .on("brush end", event => {
      if (!event.selection) {
        dots.attr("stroke-width", 1);
        d3.select("#scatterInfo").text("Drag on the scatter plot to select countries.");
        return;
      }
      const [[x0, y0], [x1, y1]] = event.selection;
      const selected = data.filter(d => {
        const cx = x(d.gdp_per_capita), cy = y(d.co2_per_capita_t);
        return cx >= x0 && cx <= x1 && cy >= y0 && cy <= y1;
      });
      dots.attr("stroke-width", d => selected.includes(d) ? 3 : 1).attr("opacity", d => selected.includes(d) ? 1 : 0.25);
      d3.select("#scatterInfo").text(selected.length ? `Selected: ${selected.map(d => d.country).join(", ")}` : "No countries selected.");
    });
  g.append("g").attr("class", "brush").call(brush);
}

function buildHeatmap() {
  clear("heatmapChart");
  const { svg, width, height } = chartBox("heatmapChart", 430);
  const margin = { top: 24, right: 20, bottom: 40, left: 118 };
  const iw = width - margin.left - margin.right;
  const ih = height - margin.top - margin.bottom;
  const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);

  const latest = selectedYearRecords().sort((a, b) => b.co2_mt - a.co2_mt).slice(0, 14);
  const countries = latest.map(d => d.country);
  const years = d3.range(state.yearFrom, state.yearTo + 1).filter(y => y % 2 === 0 || y === state.yearTo);
  const data = DATA.rawRecords.filter(d => countries.includes(d.country) && years.includes(d.year));

  const x = d3.scaleBand().domain(years).range([0, iw]).padding(0.05);
  const y = d3.scaleBand().domain(countries).range([0, ih]).padding(0.08);
  const color = d3.scaleSequential(d3.interpolateYlOrRd).domain(d3.extent(data, d => d.emissions_intensity));

  g.append("g").attr("class", "axis").attr("transform", `translate(0,${ih})`).call(d3.axisBottom(x).tickValues(years.filter((_, i) => i % 3 === 0 || years.length < 12)));
  g.append("g").attr("class", "axis").call(d3.axisLeft(y).tickSize(0));

  g.selectAll("rect")
    .data(data)
    .enter()
    .append("rect")
    .attr("x", d => x(d.year))
    .attr("y", d => y(d.country))
    .attr("width", x.bandwidth())
    .attr("height", y.bandwidth())
    .attr("rx", 4)
    .attr("fill", d => color(d.emissions_intensity))
    .on("mouseenter", (event, d) => showTT(`<b>${d.country}</b><br>${d.year}<br>Intensity: ${fmt2(d.emissions_intensity)}<br>CO2: ${fmt1(d.co2_mt)} Mt`, event))
    .on("mouseleave", hideTT);
}

function buildFuelStack() {
  clear("fuelStackChart");
  const { svg, width, height } = chartBox("fuelStackChart", 430);
  const margin = { top: 20, right: 25, bottom: 46, left: 65 };
  const iw = width - margin.left - margin.right;
  const ih = height - margin.top - margin.bottom;
  const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);
  const data = aggregateByYear(filteredRecords());
  const keys = Object.keys(fuelColors);
  const stacked = d3.stack().keys(keys)(data);
  const x = d3.scaleLinear().domain(d3.extent(data, d => d.year)).range([0, iw]);
  const y = d3.scaleLinear().domain([0, d3.max(stacked, layer => d3.max(layer, d => d[1])) || 1]).nice().range([ih, 0]);
  const area = d3.area().x(d => x(d.data.year)).y0(d => y(d[0])).y1(d => y(d[1])).curve(d3.curveMonotoneX);

  g.append("g").attr("class", "axis").attr("transform", `translate(0,${ih})`).call(d3.axisBottom(x).tickFormat(d3.format("d")));
  g.append("g").attr("class", "axis").call(d3.axisLeft(y).tickFormat(compact));

  g.selectAll("path.layer")
    .data(stacked)
    .enter()
    .append("path")
    .attr("class", "layer")
    .attr("fill", d => fuelColors[d.key])
    .attr("fill-opacity", 0.82)
    .attr("d", area)
    .on("mouseenter", (event, d) => showTT(`<b>${fuelLabel(d.key)}</b><br>Fuel contribution over selected years`, event))
    .on("mouseleave", hideTT);

  const legend = d3.select("#fuelStackChart").append("div").attr("class", "legend");
  keys.forEach(k => {
    const item = legend.append("div").attr("class", "legend-item");
    item.append("span").attr("class", "swatch").style("background", fuelColors[k]);
    item.append("span").text(fuelLabel(k));
  });
}

function fuelLabel(key) {
  return key.replace("_co2_mt", "").replace(/^\w/, c => c.toUpperCase());
}

function buildFuelMix() {
  clear("fuelMixChart");
  const { svg, width, height } = chartBox("fuelMixChart", 350);
  const data = aggregateByYear(filteredRecords()).find(d => d.year === state.yearTo) || {};
  const fuels = Object.keys(fuelColors).map(k => ({ key: k, label: fuelLabel(k), value: data[k] || 0 }));
  const radius = Math.min(width, height) / 2 - 35;
  const g = svg.append("g").attr("transform", `translate(${width / 2},${height / 2})`);
  const arc = d3.arc().innerRadius(0).outerRadius(radius);

  g.selectAll("path")
    .data(d3.pie().value(d => d.value)(fuels))
    .enter()
    .append("path")
    .attr("d", arc)
    .attr("fill", d => fuelColors[d.data.key])
    .attr("stroke", "var(--panel)")
    .attr("stroke-width", 2)
    .on("mouseenter", (event, d) => showTT(`<b>${d.data.label}</b><br>${fmt1(d.data.value)} Mt<br>${fmt1((d.endAngle - d.startAngle) / (Math.PI * 2) * 100)}%`, event))
    .on("mouseleave", hideTT);
}

function buildRenewables() {
  clear("renewablesChart");
  const { svg, width, height } = chartBox("renewablesChart", 350);
  const margin = { top: 15, right: 30, bottom: 50, left: 60 };
  const iw = width - margin.left - margin.right;
  const ih = height - margin.top - margin.bottom;
  const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);
  const data = selectedYearRecords();
  const x = d3.scaleLinear().domain([0, d3.max(data, d => d.renewable_share_pct) || 1]).nice().range([0, iw]);
  const y = d3.scaleLinear().domain([0, d3.max(data, d => d.co2_per_capita_t) || 1]).nice().range([ih, 0]);
  const r = d3.scaleSqrt().domain([0, d3.max(data, d => d.co2_mt) || 1]).range([4, 25]);
  g.append("g").attr("class", "axis").attr("transform", `translate(0,${ih})`).call(d3.axisBottom(x).ticks(6));
  g.append("g").attr("class", "axis").call(d3.axisLeft(y).ticks(6));
  g.append("text").attr("x", iw / 2).attr("y", ih + 40).attr("text-anchor", "middle").attr("fill", "var(--muted)").text("Renewable share (%)");
  g.append("text").attr("transform", "rotate(-90)").attr("x", -ih / 2).attr("y", -43).attr("text-anchor", "middle").attr("fill", "var(--muted)").text("CO2 per capita");

  g.selectAll("circle")
    .data(data)
    .enter().append("circle")
    .attr("cx", d => x(d.renewable_share_pct))
    .attr("cy", d => y(d.co2_per_capita_t))
    .attr("r", d => r(d.co2_mt))
    .attr("fill", d => colors[d.continent])
    .attr("fill-opacity", 0.75)
    .on("mouseenter", (event, d) => showTT(`<b>${d.country}</b><br>Renewables: ${fmt1(d.renewable_share_pct)}%<br>CO2/capita: ${fmt2(d.co2_per_capita_t)} t`, event))
    .on("mouseleave", hideTT);
}

function selectedCountryName() {
  if (state.country !== "All") return state.country;
  const top = d3.greatest(selectedYearRecords(), d => d.co2_mt);
  return top ? top.country : DATA.countries[0];
}

function buildCountryTrend() {
  clear("countryTrendChart");
  const country = selectedCountryName();
  const { svg, width, height } = chartBox("countryTrendChart", 430);
  const margin = { top: 20, right: 28, bottom: 45, left: 65 };
  const iw = width - margin.left - margin.right;
  const ih = height - margin.top - margin.bottom;
  const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);
  const data = DATA.rawRecords.filter(d => d.country === country && d.year >= state.yearFrom && d.year <= state.yearTo);
  const x = d3.scaleLinear().domain(d3.extent(data, d => d.year)).range([0, iw]);
  const y = d3.scaleLinear().domain([0, d3.max(data, d => d.co2_mt) || 1]).nice().range([ih, 0]);

  g.append("g").attr("class", "axis").attr("transform", `translate(0,${ih})`).call(d3.axisBottom(x).tickFormat(d3.format("d")));
  g.append("g").attr("class", "axis").call(d3.axisLeft(y).tickFormat(compact));
  g.append("path")
    .datum(data)
    .attr("fill", "none")
    .attr("stroke", "#38bdf8")
    .attr("stroke-width", 4)
    .attr("d", d3.line().x(d => x(d.year)).y(d => y(d.co2_mt)).curve(d3.curveMonotoneX));
  g.selectAll("circle")
    .data(data)
    .enter().append("circle")
    .attr("cx", d => x(d.year)).attr("cy", d => y(d.co2_mt)).attr("r", 5).attr("fill", "#38bdf8")
    .on("mouseenter", (event, d) => showTT(`<b>${country}</b><br>${d.year}<br>CO2: ${fmt1(d.co2_mt)} Mt<br>Per capita: ${fmt2(d.co2_per_capita_t)} t`, event))
    .on("mouseleave", hideTT);
  g.append("text").attr("x", 4).attr("y", 18).attr("fill", "var(--text)").attr("font-size", 18).attr("font-weight", 900).text(country);
}

function buildCountryFuel() {
  clear("countryFuelChart");
  const country = selectedCountryName();
  const { svg, width, height } = chartBox("countryFuelChart", 350);
  const margin = { top: 15, right: 25, bottom: 45, left: 88 };
  const iw = width - margin.left - margin.right;
  const ih = height - margin.top - margin.bottom;
  const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);
  const row = DATA.rawRecords.find(d => d.country === country && d.year === state.yearTo) ||
    DATA.rawRecords.find(d => d.country === country);
  const data = Object.keys(fuelColors).map(k => ({ key: k, label: fuelLabel(k), value: row ? row[k] : 0 }));
  const x = d3.scaleLinear().domain([0, d3.max(data, d => d.value) || 1]).nice().range([0, iw]);
  const y = d3.scaleBand().domain(data.map(d => d.label)).range([0, ih]).padding(0.25);
  g.append("g").attr("class", "axis").call(d3.axisLeft(y).tickSize(0));
  g.append("g").attr("class", "axis").attr("transform", `translate(0,${ih})`).call(d3.axisBottom(x).ticks(5).tickFormat(compact));
  g.selectAll("rect").data(data).enter().append("rect")
    .attr("x", 0).attr("y", d => y(d.label)).attr("height", y.bandwidth()).attr("width", d => x(d.value)).attr("rx", 8)
    .attr("fill", d => fuelColors[d.key])
    .on("mouseenter", (event, d) => showTT(`<b>${d.label}</b><br>${fmt1(d.value)} Mt`, event))
    .on("mouseleave", hideTT);
}

function buildCountryTable() {
  const country = selectedCountryName();
  const row = DATA.rawRecords.find(d => d.country === country && d.year === state.yearTo) ||
    DATA.rawRecords.find(d => d.country === country);
  const rows = row ? [
    ["Country", row.country],
    ["Continent", row.continent],
    ["Year", row.year],
    ["CO2 emissions", `${fmt1(row.co2_mt)} Mt`],
    ["CO2 per capita", `${fmt2(row.co2_per_capita_t)} t/person`],
    ["Population", fmt(row.population)],
    ["GDP per capita", `$${fmt(row.gdp_per_capita)}`],
    ["Renewable share", `${fmt1(row.renewable_share_pct)}%`],
    ["Temperature anomaly", `${fmt2(row.temperature_anomaly_c)}°C`],
  ] : [["No data", "Try another filter"]];

  d3.select("#countryTable").html(`
    <table class="summary-table">
      <thead><tr><th>Field</th><th>Value</th></tr></thead>
      <tbody>${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join("")}</tbody>
    </table>
  `);
}

function renderChartsForActiveTab() {
  if (state.activeTab === "overview") {
    buildContinentTrend();
    buildContinentDonut();
    buildTopCountries();
    buildBubbleMap();
  }
  if (state.activeTab === "signals") {
    buildClimateSignal();
    buildGdpScatter();
    buildHeatmap();
  }
  if (state.activeTab === "drivers") {
    buildFuelStack();
    buildFuelMix();
    buildRenewables();
  }
  if (state.activeTab === "country") {
    buildCountryTrend();
    buildCountryFuel();
    buildCountryTable();
  }
}

function renderAll() {
  renderKPIs();
  renderInsights();
  renderChartsForActiveTab();
}

window.addEventListener("resize", () => renderAll());
initControls();
renderAll();
