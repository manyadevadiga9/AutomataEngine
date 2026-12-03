
async function convertRegex() {
    const regex = document.getElementById("regex").value.trim();
    const message = document.getElementById("message");
    const results = document.getElementById("results");

    if (!regex) {
        message.textContent = "Please enter a regular expression.";
        return;
    }

    message.textContent = "Converting automata...";

    try {
        const response = await fetch("/api/convert", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({regex})
        });

        const data = await response.json();

        if (!data.success) throw new Error(data.error);

        showAutomaton("nfaResult", data.nfa);
        showAutomaton("dfaResult", data.dfa);
        showAutomaton("minResult", data.minimized);

        results.classList.remove("hidden");
        message.textContent = "✓ Automata generated successfully!";
        results.scrollIntoView({behavior: "smooth"});

    } catch (error) {
        message.textContent = "Error: " + error.message;
        results.classList.add("hidden");
    }
}


function showAutomaton(elementId, automaton) {
    const container = document.getElementById(elementId);

    let html = `
        <p><b>Start state:</b> ${escapeHTML(automaton.start)}</p>
        <p><b>Final states:</b> ${automaton.accept.map(escapeHTML).join(", ") || "None"}</p>
        <p><b>Total states:</b> ${automaton.states.length}</p>

        <div class="state-list">
    `;

    automaton.states.forEach(state => {
        const isFinal = automaton.accept.includes(state);

        html += `
            <span class="state ${isFinal ? "final" : ""}">
                ${escapeHTML(state)}
                ${state === automaton.start ? " →" : ""}
            </span>
        `;
    });

    html += `
        </div>

        <h3>State Transition Diagram</h3>

        <div class="diagram-panel">

    <div class="diagram-toolbar">

        <button onclick="zoomDiagram(this, 0.25)">
            +
        </button>

        <span class="zoom-level">100%</span>

        <button onclick="zoomDiagram(this, -0.25)">
            −
        </button>

        <button onclick="resetZoom(this)">
            Reset
        </button>

        <button onclick="downloadDiagram(this)">
            ↓ PNG
        </button>

        <button onclick="fullscreenDiagram(this)">
            ⛶
        </button>

    </div>

    <div class="diagram-scroll">
        ${generateDiagram(automaton)}
    </div>

</div>

        <h3>Transition Table</h3>

        <div class="table-scroll">
            <table>
                <tr>
                    <th>From</th>
                    <th>Symbol</th>
                    <th>To</th>
                </tr>
    `;

    automaton.edges.forEach(edge => {
        html += `
            <tr>
                <td>${escapeHTML(edge.from)}</td>
                <td>${escapeHTML(edge.symbol)}</td>
                <td>${escapeHTML(edge.to)}</td>
            </tr>
        `;
    });

    html += `
            </table>
        </div>
    `;

    container.innerHTML = html;
}


// Generate SVG State Diagram

function generateDiagram(automaton) {
    if (typeof dagre === "undefined") {
        return "<p>Diagram library failed to load. Please refresh.</p>";
    }

    const states = automaton.states || [];
    const accept = automaton.accept || [];
    const start = automaton.start;
    const rawEdges = automaton.edges || [];

    if (!states.length) {
        return "<p>No states available.</p>";
    }

    // Merge transitions having same from and to
    const mergedMap = new Map();

    rawEdges.forEach(edge => {
        const key = `${edge.from}___${edge.to}`;
        if (!mergedMap.has(key)) {
            mergedMap.set(key, {
                from: edge.from,
                to: edge.to,
                labels: []
            });
        }
        mergedMap.get(key).labels.push(String(edge.symbol));
    });

    const mergedEdges = Array.from(mergedMap.values()).map(edge => ({
        from: edge.from,
        to: edge.to,
        label: [...new Set(edge.labels)].join(", ")
    }));

    // Special case: only one state
    if (states.length === 1) {
        return generateSingleStateDiagram(states[0], start, accept, mergedEdges);
    }

    const graph = new dagre.graphlib.Graph();
    graph.setGraph({
        rankdir: "LR",
        nodesep: 45,
        ranksep: 70,
        edgesep: 20,
        marginx: 30,
        marginy: 30
    });

    graph.setDefaultEdgeLabel(() => ({}));

    states.forEach(state => {
        graph.setNode(state, {
            width: 60,
            height: 60
        });
    });

    const selfLoops = [];
    const normalEdges = [];

    mergedEdges.forEach(edge => {
        if (edge.from === edge.to) {
            selfLoops.push(edge);
        } else {
            normalEdges.push(edge);
        }
    });

    normalEdges.forEach(edge => {
    graph.setEdge(edge.from, edge.to, {
        label: edge.label,
        width: Math.max(30, edge.label.length * 10),
        height: 25,
        labelpos: "c",
        labeloffset: 10
    });
});

    dagre.layout(graph);

    const g = graph.graph();
    const width = Math.max(g.width || 0, 420);
    const height = Math.max(g.height || 0, 240);

    const markerId = "arrow-" + Math.random().toString(36).slice(2, 9);

    let svg = `
        <svg
            viewBox="0 0 ${width} ${height}"
            class="automata-svg"
            xmlns="http://www.w3.org/2000/svg"
            preserveAspectRatio="xMidYMid meet"
            role="img"
            aria-label="Automata state transition diagram">

            <defs>
                <marker id="${markerId}"
                        markerWidth="10"
                        markerHeight="10"
                        refX="8"
                        refY="3"
                        orient="auto"
                        markerUnits="strokeWidth">
                    <path d="M0,0 L0,6 L9,3 z" fill="#a5b4fc"/>
                </marker>
            </defs>
    `;

    // Draw normal edges
    graph.edges().forEach(edgeRef => {
        const edge = graph.edge(edgeRef);
        if (!edge.points || !edge.points.length) return;

        const pathData = edge.points.map((p, i) =>
            `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`
        ).join(" ");

        svg += `
            <path
                d="${pathData}"
                fill="none"
                stroke="#a5b4fc"
                stroke-width="2.2"
                marker-end="url(#${markerId})"
                stroke-linecap="round"
                stroke-linejoin="round"
            />
        `;

        if (edge.label) {
            svg += `
                <text
                    x="${edge.x}"
                    y="${edge.y - 8}"
                    fill="#fbbf24"
                    font-size="15"
                    font-weight="bold"
                    text-anchor="middle"
                    paint-order="stroke"
                    stroke="#081224"
                    stroke-width="4"
                    stroke-linejoin="round">
                    ${escapeHTML(edge.label)}
                </text>
            `;
        }
    });

    // Draw self-loops manually
    selfLoops.forEach(loop => {
        const node = graph.node(loop.from);
        if (!node) return;

        const x = node.x;
        const y = node.y;

        const loopPath = `
            M ${x - 18} ${y - 22}
            C ${x - 50} ${y - 80},
              ${x + 50} ${y - 80},
              ${x + 18} ${y - 22}
        `;

        svg += `
            <path
                d="${loopPath}"
                fill="none"
                stroke="#a5b4fc"
                stroke-width="2.2"
                marker-end="url(#${markerId})"
                stroke-linecap="round"
                stroke-linejoin="round"
            />
            <text
                x="${x}"
                y="${y - 82}"
                fill="#fbbf24"
                font-size="15"
                font-weight="bold"
                text-anchor="middle"
                paint-order="stroke"
                stroke="#081224"
                stroke-width="4"
                stroke-linejoin="round">
                ${escapeHTML(loop.label)}
            </text>
        `;
    });

    // Draw start arrow
    const startNode = graph.node(start);
    if (startNode) {
        svg += `
            <path
                d="M ${startNode.x - 60} ${startNode.y}
                   L ${startNode.x - 32} ${startNode.y}"
                stroke="#34d399"
                stroke-width="2.6"
                fill="none"
                marker-end="url(#${markerId})"
            />
        `;
    }

    // Draw nodes
    states.forEach(state => {
        const node = graph.node(state);
        if (!node) return;

        const isFinal = accept.includes(state);

        svg += `
            <circle
                cx="${node.x}"
                cy="${node.y}"
                r="24"
                fill="${isFinal ? "#064e3b" : "#253858"}"
                stroke="${isFinal ? "#34d399" : "#818cf8"}"
                stroke-width="2.5"
            />
        `;

        if (isFinal) {
            svg += `
                <circle
                    cx="${node.x}"
                    cy="${node.y}"
                    r="19"
                    fill="none"
                    stroke="#34d399"
                    stroke-width="1.6"
                />
            `;
        }

        svg += `
            <text
                x="${node.x}"
                y="${node.y + 5}"
                fill="white"
                font-size="14"
                font-weight="bold"
                text-anchor="middle">
                ${escapeHTML(state)}
            </text>
        `;
    });

    svg += `</svg>`;
    return svg;
}

function generateSingleStateDiagram(state, start, accept, edges) {
    const width = 360;
    const height = 240;
    const x = 180;
    const y = 130;
    const isFinal = accept.includes(state);
    const markerId = "arrow-" + Math.random().toString(36).slice(2, 9);

    const loopLabel = edges
        .filter(e => e.from === state && e.to === state)
        .map(e => e.label)
        .join(", ");

    let svg = `
        <svg
            viewBox="0 0 ${width} ${height}"
            class="automata-svg"
            xmlns="http://www.w3.org/2000/svg"
            preserveAspectRatio="xMidYMid meet"
            role="img"
            aria-label="Automata state transition diagram">

            <defs>
                <marker id="${markerId}"
                        markerWidth="10"
                        markerHeight="10"
                        refX="8"
                        refY="3"
                        orient="auto"
                        markerUnits="strokeWidth">
                    <path d="M0,0 L0,6 L9,3 z" fill="#a5b4fc"/>
                </marker>
            </defs>
    `;

    // Start arrow
    if (start === state) {
        svg += `
            <path
                d="M ${x - 75} ${y}
                   L ${x - 32} ${y}"
                stroke="#34d399"
                stroke-width="2.6"
                fill="none"
                marker-end="url(#${markerId})"
            />
        `;
    }

    // Self loop
    if (loopLabel) {
        svg += `
            <path
                d="M ${x - 18} ${y - 22}
                   C ${x - 55} ${y - 88},
                     ${x + 55} ${y - 88},
                     ${x + 18} ${y - 22}"
                fill="none"
                stroke="#a5b4fc"
                stroke-width="2.2"
                marker-end="url(#${markerId})"
                stroke-linecap="round"
                stroke-linejoin="round"
            />
            <text
                x="${x}"
                y="${y - 90}"
                fill="#fbbf24"
                font-size="15"
                font-weight="bold"
                text-anchor="middle"
                paint-order="stroke"
                stroke="#081224"
                stroke-width="4"
                stroke-linejoin="round">
                ${escapeHTML(loopLabel)}
            </text>
        `;
    }

    // State
    svg += `
        <circle
            cx="${x}"
            cy="${y}"
            r="28"
            fill="${isFinal ? "#064e3b" : "#253858"}"
            stroke="${isFinal ? "#34d399" : "#818cf8"}"
            stroke-width="2.5"
        />
    `;

    if (isFinal) {
        svg += `
            <circle
                cx="${x}"
                cy="${y}"
                r="22"
                fill="none"
                stroke="#34d399"
                stroke-width="1.6"
            />
        `;
    }

    svg += `
        <text
            x="${x}"
            y="${y + 6}"
            fill="white"
            font-size="15"
            font-weight="bold"
            text-anchor="middle">
            ${escapeHTML(state)}
        </text>
    `;

    svg += `</svg>`;
    return svg;
}
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// Zoom In and Zoom Out
function zoomDiagram(button, change) {

    const panel = button.closest(".diagram-panel");
    const svg = panel.querySelector("svg");

    if (!svg) return;

    let zoom = Number(panel.dataset.zoom || 1);

    zoom = Math.max(0.5, Math.min(3, zoom + change));

    panel.dataset.zoom = zoom;

    svg.style.width = `${zoom * 100}%`;
    svg.style.height = `${zoom * 300}px`;
    svg.style.maxWidth = "none";
    svg.style.maxHeight = "none";

    panel.querySelector(".zoom-level").textContent =
        Math.round(zoom * 100) + "%";
}


// Reset Zoom
function resetZoom(button) {

    const panel = button.closest(".diagram-panel");
    const svg = panel.querySelector("svg");

    if (!svg) return;

    panel.dataset.zoom = 1;

    svg.style.width = "100%";
    svg.style.height = "300px";

    panel.querySelector(".zoom-level").textContent = "100%";

    const scroll = panel.querySelector(".diagram-scroll");

    scroll.scrollLeft = 0;
    scroll.scrollTop = 0;
}


// Fullscreen Diagram
 
async function checkEquivalence() {

    const regex1 = document.getElementById("regex1").value.trim();
    const regex2 = document.getElementById("regex2").value.trim();
    const output = document.getElementById("equivalenceResult");

    if (!regex1 || !regex2) {
        output.textContent = "Please enter both expressions.";
        return;
    }

    output.textContent = "Checking equivalence...";

    try {
        const response = await fetch("/api/equivalence", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({regex1, regex2})
        });

        const data = await response.json();

        if (!data.success) {
            throw new Error(data.error);
        }

        if (data.equivalent) {
            output.innerHTML = `
                <div class="success">
                    ✓ Equivalent! Both expressions represent
                    the same language.
                </div>
            `;
        } else {
            output.innerHTML = `
                <div class="failure">
                    ✗ Not equivalent.<br>
                    Counterexample:
                    <b>${escapeHTML(data.counterexample ?? "") || "ε (empty string)"}</b>
                </div>
            `;
        }

    } catch (error) {
        output.textContent = "Error: " + error.message;
    }
}



// Download Diagram as PNG
function downloadDiagram(button) {

    const panel = button.closest(".diagram-panel");
    const svg = panel.querySelector("svg");

    if (!svg) return;

    const clone = svg.cloneNode(true);

    const viewBox = svg.viewBox.baseVal;

    const width = viewBox.width;
    const height = viewBox.height;

    clone.removeAttribute("style");
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.setAttribute("width", width);
    clone.setAttribute("height", height);

    const svgData = new XMLSerializer()
        .serializeToString(clone);

    const blob = new Blob([svgData], {
        type: "image/svg+xml;charset=utf-8"
    });

    const url = URL.createObjectURL(blob);

    const image = new Image();

    image.onload = function () {

        const canvas = document.createElement("canvas");

        // High resolution PNG
        canvas.width = width * 3;
        canvas.height = height * 3;

        const ctx = canvas.getContext("2d");

        // Dark background
        ctx.fillStyle = "#0b1630";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.drawImage(
            image,
            0,
            0,
            canvas.width,
            canvas.height
        );

        canvas.toBlob(function (pngBlob) {

            if (!pngBlob) {
                alert("Could not create PNG.");
                return;
            }

            const downloadURL = URL.createObjectURL(pngBlob);

            const link = document.createElement("a");

            const heading = panel.closest(".result-card")
                ?.querySelector("h3")?.textContent || "automata";

            link.download =
                heading.trim().replace(/\s+/g, "-") + ".png";

            link.href = downloadURL;

            document.body.appendChild(link);
            link.click();
            link.remove();

            setTimeout(() => {
                URL.revokeObjectURL(downloadURL);
            }, 1000);

        }, "image/png");

        URL.revokeObjectURL(url);
    };

    image.onerror = function () {

        URL.revokeObjectURL(url);
        alert("Unable to download diagram.");
    };

    image.src = url;
}
