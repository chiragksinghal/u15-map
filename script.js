// ---------- 1. Basic settings ----------
const width = 960;
const height = 420;
const SQUARE_SIZE = 11; // width and height of each square, in pixels

const svg = d3.select("#map");
const wrap = document.getElementById("wrap");
const tooltip = d3.select("#tooltip");

// Universities that are NOT part of Scholars at Risk (drawn as hollow squares).
// Uses the short_name column from data/u15_universities.csv.
const NON_MEMBERS = new Set(["UCalgary", "Laval", "USask"]);

// ---------- 2. Matching QGIS: lon/lat → pixels ----------
// The QGIS layout is in EPSG:3347 (Statistics Canada Lambert), so its
// Extents are in METRES, not degrees. proj4 converts each university's
// lon/lat into those same metres, then the scales turn metres into pixels.
proj4.defs(
  "EPSG:3347",
  "+proj=lcc +lat_0=63.390675 +lon_0=-91.8666666666667 +lat_1=49 +lat_2=77 " +
  "+x_0=6200000 +y_0=3000000 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs"
);

// MUST match QGIS → map item → Item Properties → Extents
const extent = { xmin: 3550000, xmax: 9150000, ymin: 450000, ymax: 2900000 };

const x = d3.scaleLinear().domain([extent.xmin, extent.xmax]).range([0, width]);
const y = d3.scaleLinear().domain([extent.ymin, extent.ymax]).range([height, 0]);

const project = ([lon, lat]) => {
  const [mx, my] = proj4("EPSG:4326", "EPSG:3347", [lon, lat]);
  return [x(mx), y(my)];
};

// Small pixel nudges for dots that overlap (McGill and UdeM are ~3 km apart)
const NUDGE = {
  "McGill": [5, 3],
  "UdeM": [-5, -3]
};

// ---------- 3. The QGIS map as background ----------
svg.append("image")
  .attr("href", "basemap.png")
  .attr("width", width)
  .attr("height", height);

// ---------- 4. University squares ----------
d3.csv("data/u15_universities.csv", d3.autoType).then(universities => {

  universities.forEach(d => {
    const [px, py] = project([d.longitude, d.latitude]);
    const [nx, ny] = NUDGE[d.short_name] || [0, 0];
    d.px = px + nx;
    d.py = py + ny;
    d.sar = !NON_MEMBERS.has(d.short_name); // true = Scholars at Risk member
  });

  svg.append("g")
    .selectAll("rect")
    .data(universities)
    .join("rect")
    .attr("class", d => d.sar ? "uni member" : "uni non-member")
    .attr("width", SQUARE_SIZE)
    .attr("height", SQUARE_SIZE)
    // x/y is a square's top-left corner, so shift back by half its size
    // to keep the square centred on the university's location
    .attr("x", d => d.px - SQUARE_SIZE / 2)
    .attr("y", d => d.py - SQUARE_SIZE / 2)
    .attr("tabindex", 0) // lets keyboard users Tab between dots
    .attr("aria-label", d => `${d.name}, ${membershipText(d)}`)
    .on("pointerenter", (event, d) => showTooltip(event, d))
    .on("pointermove", (event) => moveTooltip(event))
    .on("pointerleave", hideTooltip)
    .on("focus", (event, d) => showTooltipAtDot(event, d))
    .on("blur", hideTooltip);

  sendHeight();

}).catch(err => {
  console.error("Could not load data:", err);
});

// ---------- 5. Tooltip helpers ----------
function membershipText(d) {
  return d.sar ? "Member of Scholars at Risk" : "Not a member of Scholars at Risk";
}

function tooltipHTML(d) {
  return `${d.name}<span class="tip-sub">${membershipText(d)}</span>`;
}

function showTooltip(event, d) {
  tooltip.html(tooltipHTML(d)).style("opacity", 1);
  moveTooltip(event);
}

function moveTooltip(event) {
  // Mouse position relative to the #wrap box
  const [mx, my] = d3.pointer(event, wrap);
  placeTooltip(mx, my);
}

function showTooltipAtDot(event, d) {
  // For keyboard focus: place the tooltip next to the dot itself
  const dot = event.target.getBoundingClientRect();
  const box = wrap.getBoundingClientRect();
  tooltip.html(tooltipHTML(d)).style("opacity", 1);
  placeTooltip(dot.left - box.left + dot.width / 2, dot.top - box.top);
}

function placeTooltip(px, py) {
  const tipW = tooltip.node().offsetWidth;
  const boxW = wrap.clientWidth;

  // Flip to the left of the cursor if it would run off the right edge
  let left = px + 14;
  if (left + tipW > boxW) left = px - tipW - 14;

  tooltip
    .style("left", `${Math.max(0, left)}px`)
    .style("top", `${Math.max(0, py - 48)}px`);
}

function hideTooltip() {
  tooltip.style("opacity", 0);
}

// ---------- 6. Tell the article how tall the graphic is ----------
// The legend adds height above the map, so the iframe can't rely on a fixed
// aspect ratio. embed.js listens for this message and resizes the iframe.
function sendHeight() {
  const h = Math.ceil(wrap.getBoundingClientRect().height);
  window.parent.postMessage({ gazetteHeight: h }, "*");
}

new ResizeObserver(sendHeight).observe(wrap);
window.addEventListener("load", sendHeight);