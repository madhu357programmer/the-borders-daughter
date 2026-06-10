// ── The Border's Daughter — Analytics Dashboard ──────────────────────────────

const PALETTE = {
  amber:    '#d4915a',
  amberPale:'#e8c4a0',
  crimson:  '#8b3a3a',
  tidefoam: '#c8d8d4',
  tideMuted:'#8fa9a3',
  slate:    '#1c232d',
  ink:      '#e8e4dc',
  inkDim:   '#9fa8a0',
  joy:      '#d4b96e',
  fear:     '#7a8fa6',
  trust:    '#c8d8d4',
  sadness:  '#8fa9a3',
  anger:    '#8b3a3a',
  pride:    '#d4915a',
};

async function loadAnalytics() {
  const root = document.getElementById('analytics-root');
  try {
    const res = await fetch('/api/analytics');
    const data = await res.json();
    render(root, data);
  } catch(e) {
    root.innerHTML = `<div class="loading">Could not load analytics data.</div>`;
  }
}

function render(root, data) {
  root.innerHTML = `
    <div class="analytics-grid">

      <!-- Stats row -->
      <div class="card fade-up">
        <span class="card-eyebrow">Overview</span>
        <h2>Players &amp; Scores</h2>
        <div class="stat-row">
          <div class="stat-box">
            <span class="big">${data.total_players}</span>
            <span class="small">Total Players</span>
          </div>
          <div class="stat-box">
            <span class="big" style="color:${PALETTE.amber}">${data.avg_scores.patriotism}</span>
            <span class="small">Avg Patriotism</span>
          </div>
          <div class="stat-box">
            <span class="big" style="color:${PALETTE.tidefoam}">${data.avg_scores.grief}</span>
            <span class="small">Avg Grief</span>
          </div>
          <div class="stat-box" style="grid-column: span 3">
            <span class="big" style="color:${PALETTE.amberPale};font-size:1.6rem">${data.avg_scores.identity}</span>
            <span class="small">Avg Identity</span>
          </div>
        </div>
      </div>

      <!-- Ending distribution -->
      <div class="card fade-up fade-up-delay-1">
        <span class="card-eyebrow">Endings</span>
        <h2>How Players' Stories Ended</h2>
        <div id="endings-chart"></div>
      </div>

      <!-- Sentiment -->
      <div class="card fade-up fade-up-delay-2">
        <span class="card-eyebrow">TextBlob Sentiment Analysis</span>
        <h2>Chapter Sentiment Arc</h2>
        <div id="sentiment-chart"></div>
      </div>

      <!-- Emotions -->
      <div class="card fade-up fade-up-delay-3">
        <span class="card-eyebrow">Lexicon-Based Emotion Detection</span>
        <h2>Dominant Emotions by Chapter</h2>
        <div id="emotion-chart"></div>
        <div id="emotion-totals"></div>
      </div>

      <!-- Character graph -->
      <div class="card fade-up fade-up-delay-4">
        <span class="card-eyebrow">NetworkX Character Graph</span>
        <h2>Character Relationships</h2>
        <div id="character-graph"></div>
      </div>

    </div>
  `;

  renderEndings(data.endings);
  renderSentiment(data.sentiment);
  renderEmotions(data.emotions);
  renderGraph(data.graph);
}

// ── Endings bar chart ─────────────────────────────────────────────────────────
function renderEndings(endings) {
  const container = document.getElementById('endings-chart');
  endings.forEach(e => {
    const pct = e.pct || 0;
    container.innerHTML += `
      <div class="ending-bar-item">
        <div class="ending-bar-label">
          <span>${e.name}</span>
          <span>${pct}% (${e.count})</span>
        </div>
        <div class="ending-bar-track">
          <div class="ending-bar-fill" style="width:0%" data-target="${pct}"></div>
        </div>
      </div>
    `;
  });
  // Animate bars
  setTimeout(() => {
    document.querySelectorAll('.ending-bar-fill').forEach(el => {
      el.style.width = el.dataset.target + '%';
    });
  }, 100);
}

// ── Sentiment line chart (D3) ─────────────────────────────────────────────────
function renderSentiment(sentiment) {
  const el = document.getElementById('sentiment-chart');
  const W = el.offsetWidth || 660, H = 200;
  const margin = {top: 20, right: 20, bottom: 40, left: 48};
  const w = W - margin.left - margin.right;
  const h = H - margin.top - margin.bottom;

  const svg = d3.select('#sentiment-chart').append('svg')
    .attr('width', '100%').attr('viewBox', `0 0 ${W} ${H}`);
  const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

  const x = d3.scalePoint().domain(sentiment.map(d => `Ch.${d.chapter}`)).range([0, w]).padding(0.3);
  const y = d3.scaleLinear().domain([-1, 1]).range([h, 0]);

  // Zero line
  g.append('line').attr('x1', 0).attr('x2', w)
   .attr('y1', y(0)).attr('y2', y(0))
   .attr('stroke', 'rgba(200,216,212,0.15)').attr('stroke-dasharray', '4,4');

  // Area
  const area = d3.area()
    .x(d => x(`Ch.${d.chapter}`))
    .y0(y(0))
    .y1(d => y(d.sentiment))
    .curve(d3.curveCatmullRom);

  g.append('path').datum(sentiment).attr('d', area)
   .attr('fill', 'rgba(212,145,90,0.12)');

  // Line
  const line = d3.line()
    .x(d => x(`Ch.${d.chapter}`))
    .y(d => y(d.sentiment))
    .curve(d3.curveCatmullRom);

  g.append('path').datum(sentiment).attr('d', line)
   .attr('fill', 'none').attr('stroke', PALETTE.amber).attr('stroke-width', 2);

  // Dots
  g.selectAll('.dot').data(sentiment).enter().append('circle')
   .attr('cx', d => x(`Ch.${d.chapter}`))
   .attr('cy', d => y(d.sentiment))
   .attr('r', 5).attr('fill', d => d.sentiment >= 0 ? PALETTE.amber : PALETTE.crimson);

  // Labels
  g.selectAll('.slabel').data(sentiment).enter().append('text')
   .attr('x', d => x(`Ch.${d.chapter}`))
   .attr('y', d => y(d.sentiment) - 10)
   .attr('text-anchor', 'middle')
   .attr('font-size', '10px')
   .attr('fill', PALETTE.inkDim)
   .text(d => d.sentiment.toFixed(2));

  // Axes
  g.append('g').attr('transform', `translate(0,${h})`)
   .call(d3.axisBottom(x))
   .selectAll('text').attr('fill', PALETTE.inkDim).attr('font-size', '11px');
  g.append('g').call(d3.axisLeft(y).ticks(5))
   .selectAll('text').attr('fill', PALETTE.inkDim).attr('font-size', '10px');
  g.selectAll('.domain, .tick line').attr('stroke', 'rgba(200,216,212,0.15)');
}

// ── Emotion grouped bar chart (D3) ────────────────────────────────────────────
function renderEmotions(emotions) {
  const { chapters, totals } = emotions;
  const emotionKeys = ['joy','fear','trust','sadness','anger','pride'];
  const colors = emotionKeys.map(e => PALETTE[e]);

  const el = document.getElementById('emotion-chart');
  const W = el.offsetWidth || 660, H = 220;
  const margin = {top: 20, right: 20, bottom: 50, left: 36};
  const w = W - margin.left - margin.right;
  const h = H - margin.top - margin.bottom;

  const svg = d3.select('#emotion-chart').append('svg')
    .attr('width', '100%').attr('viewBox', `0 0 ${W} ${H}`);
  const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

  const x0 = d3.scaleBand().domain(chapters.map(d => `Ch.${d.chapter}`)).range([0, w]).padding(0.25);
  const x1 = d3.scaleBand().domain(emotionKeys).range([0, x0.bandwidth()]).padding(0.05);
  const maxVal = d3.max(chapters, ch => d3.max(emotionKeys, e => ch.scores[e])) || 1;
  const y = d3.scaleLinear().domain([0, maxVal + 1]).range([h, 0]);

  chapters.forEach(ch => {
    const xOff = x0(`Ch.${ch.chapter}`);
    emotionKeys.forEach((emo, ei) => {
      g.append('rect')
       .attr('x', xOff + x1(emo))
       .attr('y', y(ch.scores[emo]))
       .attr('width', x1.bandwidth())
       .attr('height', h - y(ch.scores[emo]))
       .attr('fill', colors[ei])
       .attr('opacity', ch.dominant === emo ? 1 : 0.35);
    });
  });

  g.append('g').attr('transform', `translate(0,${h})`)
   .call(d3.axisBottom(x0))
   .selectAll('text').attr('fill', PALETTE.inkDim).attr('font-size', '11px');
  g.append('g').call(d3.axisLeft(y).ticks(4))
   .selectAll('text').attr('fill', PALETTE.inkDim).attr('font-size', '10px');
  g.selectAll('.domain, .tick line').attr('stroke', 'rgba(200,216,212,0.15)');

  // Legend
  const legendSvg = svg.append('g').attr('transform', `translate(${margin.left},${H - 14})`);
  emotionKeys.forEach((e, i) => {
    legendSvg.append('rect').attr('x', i * 80).attr('y', 0).attr('width', 10).attr('height', 10).attr('fill', colors[i]);
    legendSvg.append('text').attr('x', i * 80 + 14).attr('y', 9).attr('fill', PALETTE.inkDim).attr('font-size', '10px').text(e);
  });

  // Totals pills
  const totalsEl = document.getElementById('emotion-totals');
  totalsEl.className = 'emotion-grid';
  emotionKeys.forEach(e => {
    totalsEl.innerHTML += `
      <div class="emotion-pill ${e}">
        <span class="em-val">${totals[e]}</span>
        <span>${e}</span>
      </div>
    `;
  });
}

// ── Character graph (D3 force) ────────────────────────────────────────────────
function renderGraph(graph) {
  const el = document.getElementById('character-graph');
  const W = el.offsetWidth || 660, H = 360;

  const svg = d3.select('#character-graph').append('svg')
    .attr('width', '100%').attr('viewBox', `0 0 ${W} ${H}`)
    .style('background', 'rgba(15,19,24,0.4)');

  // Use fixed positions from backend, scaled to SVG
  const xScale = d3.scaleLinear().domain([-2, 2]).range([60, W - 60]);
  const yScale = d3.scaleLinear().domain([-2, 2]).range([H - 40, 40]);

  const nodeById = {};
  graph.nodes.forEach(n => {
    n.x = xScale(n.pos[0]);
    n.y = yScale(n.pos[1]);
    nodeById[n.id] = n;
  });

  // Draw edges
  graph.edges.forEach(e => {
    const s = nodeById[e.source], t = nodeById[e.target];
    if (!s || !t) return;
    const thick = e.weight >= 4 ? 2 : 1;
    svg.append('line')
       .attr('x1', s.x).attr('y1', s.y).attr('x2', t.x).attr('y2', t.y)
       .attr('stroke', 'rgba(200,216,212,0.18)')
       .attr('stroke-width', thick);

    // Edge label midpoint
    const mx = (s.x + t.x) / 2, my = (s.y + t.y) / 2;
    svg.append('text').attr('x', mx).attr('y', my)
       .attr('text-anchor', 'middle')
       .attr('font-size', '8px').attr('fill', 'rgba(159,168,160,0.6)')
       .text(e.relation);
  });

  // Draw nodes
  graph.nodes.forEach(n => {
    const isMain = n.id === 'Sandhiya';
    const r = isMain ? 16 : 11;
    const col = isMain ? PALETTE.amber : (n.id.includes('Officials') ? PALETTE.crimson : PALETTE.tidefoam);

    svg.append('circle')
       .attr('cx', n.x).attr('cy', n.y).attr('r', r)
       .attr('fill', col).attr('fill-opacity', 0.15)
       .attr('stroke', col).attr('stroke-width', isMain ? 2 : 1.5);

    // Wrap long names
    const words = n.id.split(' ');
    const line1 = words.slice(0, 2).join(' ');
    const line2 = words.slice(2).join(' ');
    svg.append('text').attr('x', n.x).attr('y', n.y + r + 13)
       .attr('text-anchor', 'middle').attr('font-size', '9px').attr('fill', PALETTE.inkDim)
       .text(line1);
    if (line2) {
      svg.append('text').attr('x', n.x).attr('y', n.y + r + 24)
         .attr('text-anchor', 'middle').attr('font-size', '9px').attr('fill', PALETTE.inkDim)
         .text(line2);
    }
  });
}

document.addEventListener('DOMContentLoaded', loadAnalytics);
