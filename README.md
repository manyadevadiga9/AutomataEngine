# ⟡ Automata Engine

A web-based Theory of Computation (TOC) tool for universal automata conversion, optimization and language equivalence verification.

## Features

- Regular Expression to ε-NFA conversion
- ε-NFA to DFA conversion
- DFA minimization
- Automatic state transition diagrams
- Transition tables
- Interactive zoom and fullscreen controls
- Download diagrams as PNG
- Language equivalence checker
- Counterexample generation

## Technologies Used

- **Frontend:** HTML, CSS, JavaScript
- **Backend:** Python, Flask
- **Visualization:** Dagre, SVG
- **Version Control:** Git and GitHub

## TOC Concepts

- Regular Expressions
- Finite Automata
- Epsilon Closure
- Subset Construction
- DFA Minimization
- Regular Languages
- Language Equivalence

## How to Run Locally

```bash
git clone https://github.com/manyadevadiga9/AutomataEngine.git
cd AutomataEngine
pip install flask
python app.py
```

Open http://127.0.0.1:5000 in your browser.

An internet connection is required to load the Dagre library from its CDN.

## Example Expressions

- `a+b`
- `(a+b)*`
- `(a+b)*abb`
- `(ab)*`
- `a*b*`

## Applications

- Theory of Computation education
- Automata visualization
- Compiler design concepts
- Regular language analysis

## Project Objective

To simplify automata construction, conversion and optimization through an interactive visual platform that reduces manual calculations and improves conceptual understanding.

---

**Built for the Theory of Computation Hackathon.**