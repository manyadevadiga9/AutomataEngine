
from flask import Flask, render_template, request, jsonify
from collections import defaultdict, deque

app = Flask(__name__)


# ---------------- REGEX PARSER ----------------

def to_postfix(regex):
    regex = regex.replace(" ", "").replace("ε", "")

    if not regex:
        raise ValueError("Please enter a regular expression.")

    tokens = list(regex)
    expanded = []

    for i, char in enumerate(tokens):
        if char not in "()+*":
            if char in ".|":
                raise ValueError("Use + for union and implicit concatenation.")
        if i > 0:
            prev = tokens[i - 1]
            if (prev not in "(+") and (char not in ")+*"):
                expanded.append(".")
        expanded.append(char)

    output = []
    stack = []
    precedence = {"+": 1, ".": 2}

    for char in expanded:
        if char == "(":
            stack.append(char)
        elif char == ")":
            while stack and stack[-1] != "(":
                output.append(stack.pop())
            if not stack:
                raise ValueError("Unmatched closing parenthesis.")
            stack.pop()
        elif char == "*":
            output.append(char)
        elif char in "+.":
            while stack and stack[-1] != "(" and precedence[stack[-1]] >= precedence[char]:
                output.append(stack.pop())
            stack.append(char)
        else:
            output.append(char)

    while stack:
        if stack[-1] == "(":
            raise ValueError("Unmatched opening parenthesis.")
        output.append(stack.pop())

    return output


# ---------------- THOMPSON ε-NFA ----------------

def build_nfa(regex):
    postfix = to_postfix(regex)
    transitions = defaultdict(list)
    states = 0
    stack = []

    def new_state():
        nonlocal states
        value = states
        states += 1
        return value

    def edge(a, symbol, b):
        transitions[(a, symbol)].append(b)

    for token in postfix:
        if token not in "+*.":
            start, end = new_state(), new_state()
            edge(start, token, end)
            stack.append((start, end))

        elif token == ".":
            if len(stack) < 2:
                raise ValueError("Invalid concatenation.")
            b = stack.pop()
            a = stack.pop()
            edge(a[1], "ε", b[0])
            stack.append((a[0], b[1]))

        elif token == "+":
            if len(stack) < 2:
                raise ValueError("Invalid union.")
            b = stack.pop()
            a = stack.pop()
            start, end = new_state(), new_state()
            edge(start, "ε", a[0])
            edge(start, "ε", b[0])
            edge(a[1], "ε", end)
            edge(b[1], "ε", end)
            stack.append((start, end))

        elif token == "*":
            if not stack:
                raise ValueError("Invalid Kleene star.")
            a = stack.pop()
            start, end = new_state(), new_state()
            edge(start, "ε", a[0])
            edge(start, "ε", end)
            edge(a[1], "ε", a[0])
            edge(a[1], "ε", end)
            stack.append((start, end))

    if len(stack) != 1:
        raise ValueError("Invalid regular expression.")

    start, accept = stack[0]

    return {
        "states": list(range(states)),
        "start": start,
        "accept": accept,
        "transitions": transitions
    }


def epsilon_closure(nfa, states):
    result = set(states)
    todo = list(states)

    while todo:
        state = todo.pop()
        for nxt in nfa["transitions"].get((state, "ε"), []):
            if nxt not in result:
                result.add(nxt)
                todo.append(nxt)

    return frozenset(result)


# ---------------- ε-NFA TO DFA ----------------

def build_dfa(nfa):
    alphabet = sorted({
        symbol
        for (state, symbol) in nfa["transitions"]
        if symbol != "ε"
    })

    start = epsilon_closure(nfa, [nfa["start"]])
    subsets = [start]
    names = {start: "q0"}
    transitions = {}
    queue = deque([start])

    while queue:
        current = queue.popleft()
        current_name = names[current]

        for symbol in alphabet:
            moved = set()

            for state in current:
                moved.update(nfa["transitions"].get((state, symbol), []))

            target = epsilon_closure(nfa, moved)

            if target not in names:
                names[target] = f"q{len(names)}"
                subsets.append(target)
                queue.append(target)

            transitions[(current_name, symbol)] = names[target]

    accepting = {
        names[s]
        for s in subsets
        if nfa["accept"] in s
    }

    return {
        "states": list(names.values()),
        "alphabet": alphabet,
        "start": "q0",
        "accept": list(accepting),
        "transitions": transitions
    }


# ---------------- DFA MINIMIZATION ----------------

def minimize_dfa(dfa):
    states = set(dfa["states"])
    alphabet = dfa["alphabet"]

    # Complete the DFA with a dead state if necessary
    dead = "__dead__"
    transitions = dict(dfa["transitions"])

    needs_dead = any(
        (state, symbol) not in transitions
        for state in states for symbol in alphabet
    )

    if needs_dead:
        states.add(dead)

        for state in states:
            for symbol in alphabet:
                if (state, symbol) not in transitions:
                    transitions[(state, symbol)] = dead

    accepting = set(dfa["accept"])
    nonaccepting = states - accepting

    partitions = [p for p in (accepting, nonaccepting) if p]

    changed = True
    while changed:
        changed = False
        new_partitions = []

        for group in partitions:
            buckets = defaultdict(set)

            for state in group:
                signature = tuple(
                    next(
                        i for i, part in enumerate(partitions)
                        if transitions.get((state, symbol), dead) in part
                    )
                    for symbol in alphabet
                )
                buckets[signature].add(state)

            new_partitions.extend(buckets.values())

            if len(buckets) > 1:
                changed = True

        partitions = new_partitions

    def group_name(state):
        for i, group in enumerate(partitions):
            if state in group:
                return f"M{i}"
        return "M?"

    start = group_name(dfa["start"])
    result_states = [f"M{i}" for i in range(len(partitions))]
    result_transitions = {}

    for i, group in enumerate(partitions):
        representative = next(iter(group))

        for symbol in alphabet:
            target = transitions.get((representative, symbol), dead)
            result_transitions[(f"M{i}", symbol)] = group_name(target)

    result_accept = [
        f"M{i}" for i, group in enumerate(partitions)
        if group & accepting
    ]

    # Remove an unreachable dead-state partition if present
    reachable = set()
    queue = deque([start])

    while queue:
        state = queue.popleft()
        if state in reachable:
            continue
        reachable.add(state)

        for symbol in alphabet:
            target = result_transitions.get((state, symbol))
            if target is not None:
                queue.append(target)

    return {
        "states": sorted(reachable),
        "alphabet": alphabet,
        "start": start,
        "accept": [s for s in result_accept if s in reachable],
        "transitions": {
            key: value for key, value in result_transitions.items()
            if key[0] in reachable and value in reachable
        }
    }


# ---------------- FORMAT RESULTS ----------------

def format_nfa(nfa):
    edges = []

    for (source, symbol), targets in nfa["transitions"].items():
        for target in targets:
            edges.append({
                "from": f"n{source}",
                "symbol": symbol,
                "to": f"n{target}"
            })

    return {
        "states": [f"n{s}" for s in nfa["states"]],
        "start": f"n{nfa['start']}",
        "accept": [f"n{nfa['accept']}"],
        "edges": edges
    }


def format_dfa(dfa):
    return {
        "states": dfa["states"],
        "alphabet": dfa["alphabet"],
        "start": dfa["start"],
        "accept": dfa["accept"],
        "edges": [
            {"from": a, "symbol": b, "to": c}
            for (a, b), c in dfa["transitions"].items()
        ]
    }


# ---------------- EQUIVALENCE CHECK ----------------

def equivalent(a, b):
    alphabet = sorted(set(a["alphabet"]) | set(b["alphabet"]))

    start = (a["start"], b["start"])
    queue = deque([(start, "")])
    visited = {start}

    def step(dfa, state, symbol):
        return dfa["transitions"].get((state, symbol), "__dead__")

    while queue:
        (sa, sb), word = queue.popleft()

        if ((sa in a["accept"]) != (sb in b["accept"])):
            return {
                "equivalent": False,
                "counterexample": word
            }

        for symbol in alphabet:
            target = (
                step(a, sa, symbol),
                step(b, sb, symbol)
            )

            if target not in visited:
                visited.add(target)
                queue.append((target, word + symbol))

    return {"equivalent": True, "counterexample": None}


# ---------------- FLASK ROUTES ----------------

@app.route("/")
def home():
    return render_template("index.html")


@app.route("/api/convert", methods=["POST"])
def convert():
    try:
        regex = request.json.get("regex", "")

        nfa = build_nfa(regex)
        dfa = build_dfa(nfa)
        minimized = minimize_dfa(dfa)

        return jsonify({
            "success": True,
            "nfa": format_nfa(nfa),
            "dfa": format_dfa(dfa),
            "minimized": format_dfa(minimized)
        })

    except Exception as error:
        return jsonify({
            "success": False,
            "error": str(error)
        }), 400


@app.route("/api/equivalence", methods=["POST"])
def check_equivalence():
    try:
        data = request.json
        first = minimize_dfa(build_dfa(build_nfa(data["regex1"])))
        second = minimize_dfa(build_dfa(build_nfa(data["regex2"])))

        return jsonify({
            "success": True,
            **equivalent(first, second)
        })

    except Exception as error:
        return jsonify({
            "success": False,
            "error": str(error)
        }), 400


if __name__ == "__main__":
    app.run(debug=True)
