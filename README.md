# ⟡ Automata Engine

A web-based Theory of Computation (TOC) application for universal automata conversion, optimization, visualization and language equivalence verification.

## 🌐 Live Demo

🚀 **[Launch Automata Engine](https://automataengine.onrender.com)**

The application is deployed on Render and can be accessed directly through a web browser. No local installation is required.

## 📌 Project Overview

Automata Engine simplifies the construction and conversion of finite automata by automatically generating ε-NFA, DFA and Minimized DFA from a given regular expression.

It provides interactive state transition diagrams, transition tables and language equivalence verification, making Theory of Computation concepts easier to understand.

## ✨ Features

- Regular Expression to ε-NFA conversion
- ε-NFA to DFA conversion
- DFA minimization
- Automatic state transition diagrams
- Transition tables for all three automata
- Clearly labelled transition arrows
- Interactive zoom and reset controls
- Fullscreen diagram visualization
- Download diagrams as PNG
- Language equivalence checker
- Counterexample generation

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| HTML | Website structure |
| CSS | User interface and styling |
| JavaScript | Interactive functionality |
| Python | Automata conversion algorithms |
| Flask | Backend framework |
| Dagre | Automatic graph layout |
| SVG | State diagram visualization |
| Git & GitHub | Version control |
| Render | Web application deployment |

## 📚 Theory of Computation Concepts

- Regular Expressions
- Regular Languages
- Nondeterministic Finite Automata (NFA)
- Epsilon-NFA (ε-NFA)
- Deterministic Finite Automata (DFA)
- Epsilon Closure
- Subset Construction
- DFA Minimization
- State Transition Functions
- Language Equivalence
- Counterexample Generation

## ⚙️ System Workflow

Regular Expression → ε-NFA → DFA → Minimized DFA → State Transition Diagrams and Transition Tables

## 🧪 Example Regular Expressions

| Expression | Language Accepted |
|---|---|
| `a+b` | Either a or b |
| `ab` | Exactly ab |
| `(a+b)*` | All strings over a and b |
| `(a+b)*abb` | Strings ending with abb |
| `(ab)*` | Zero or more repetitions of ab |
| `a*b*` | Zero or more a's followed by zero or more b's |

## 🔍 Language Equivalence Checker

The application compares two regular expressions to determine whether they represent the same language.

If the expressions are not equivalent, the system generates a counterexample that is accepted by one language but rejected by the other.

| Expression 1 | Expression 2 | Result |
|---|---|---|
| `a+b` | `b+a` | Equivalent |
| `a*` | `aa*` | Not Equivalent |
| `(a+b)*` | `(b+a)*` | Equivalent |
| `ab` | `ba` | Not Equivalent |

## 🎯 Project Objectives

- Automate finite automata construction and conversion.
- Reduce manual calculations and human errors.
- Improve understanding of Theory of Computation.
- Provide interactive visualization of finite automata.
- Simplify language equivalence verification.

## 💡 Applications

- Theory of Computation education
- Automata visualization
- Compiler design
- Lexical analysis concepts
- Regular language analysis
- Pattern matching concepts

## 🚀 Future Scope

- Animated string testing simulator
- Step-by-step state traversal
- Pushdown automata visualization
- Turing machine simulation
- Context-free grammar conversion

## 🔗 Project Links

- **Live Website:** [Automata Engine](https://automataengine.onrender.com)
- **Source Code:** [GitHub Repository](https://github.com/manyadevadiga9/AutomataEngine)

## 📝 Note

An internet connection is required to access the deployed application and load the Dagre visualization library. The initial loading time may be longer when the Render service is inactive.

---

**Developed for the Theory of Computation Hackathon.**

*Transforming theoretical concepts into interactive visual experiences.*