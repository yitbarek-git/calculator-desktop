const display = document.getElementById("display");
const preview = document.getElementById("expression-preview");

function appendToDisplay(input) {
  if (display.value === "Error" || display.value === "Infinity" || display.value === "NaN") {
    display.value = "";
    preview.textContent = "";
  }

  if (preview.textContent.endsWith("=")) {
    const startsNewEntry = /^[0-9.(√]|^(sin|cos|tan|log|ln)\(/.test(input);
    if (startsNewEntry) {
      display.value = "";
      preview.textContent = "";
    } else {
      preview.textContent = "";
    }
  }
  display.value += input;
}

function clearDisplay() {
  display.value = "";
  preview.textContent = "";
}

function deleteLast() {
  if (display.value === "Error" || display.value === "Infinity" || display.value === "NaN") {
    clearDisplay();
    return;
  }
  preview.textContent = "";
  const tokenMatch = display.value.match(/(sin\(|cos\(|tan\(|log\(|ln\(|√\()$/);
  if (tokenMatch) {
    display.value = display.value.slice(0, -tokenMatch[0].length);
  } else {
    display.value = display.value.slice(0, -1);
  }
}

function toggleSign() {
  if (!display.value || display.value === "Error" || display.value === "Infinity" || display.value === "NaN") return;
  if (display.value.startsWith("-(") && display.value.endsWith(")")) {
    display.value = display.value.slice(2, -1);
  } else if (display.value.startsWith("-") && !/[+×÷^%]/.test(display.value)) {
    display.value = display.value.slice(1);
  } else {
    display.value = "-(" + display.value + ")";
  }
}

function applySquare() {
  if (!display.value || display.value === "Error") return;
  try {
    const val = evaluateMath(display.value);
    preview.textContent = `(${display.value})² =`;
    display.value = formatResult(Math.pow(val, 2));
  } catch {
    display.value = "Error";
  }
}

function formatResult(num) {
  if (!Number.isFinite(num)) return "Error";
  return Number(num.toPrecision(12)).toString();
}

function evaluateMath(rawExpr) {
  if (!rawExpr || typeof rawExpr !== "string") {
    throw new Error("Invalid math");
  }

  const expr = rawExpr.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-");
  let position = 0;

  function skipWhitespace() {
    while (/\s/.test(expr[position] || "")) position++;
  }

  function parseNumber() {
    skipWhitespace();
    const match = expr.slice(position).match(/^(\d+\.?\d*|\.\d+)/);
    if (!match) return null;
    position += match[0].length;
    return Number(match[0]);
  }

  function parsePrimary() {
    skipWhitespace();
    if (expr[position] === "(") {
      position++;
      const value = parseExpression();
      if (expr[position] !== ")") throw new Error("Missing closing parenthesis");
      position++;
      return applyPostfix(value);
    }

    const nameMatch = expr.slice(position).match(/^(sin|cos|tan|log|ln)(?=\()/);
    if (nameMatch) {
      position += nameMatch[0].length;
      if (expr[position] !== "(") throw new Error("Missing function argument");
      position++;
      const value = parseExpression();
      if (expr[position] !== ")") throw new Error("Missing closing parenthesis");
      position++;
      let result;
      const radians = value * Math.PI / 180;
      if (nameMatch[0] === "sin") result = Math.sin(radians);
      if (nameMatch[0] === "cos") result = Math.cos(radians);
      if (nameMatch[0] === "tan") result = Math.tan(radians);
      if (nameMatch[0] === "log") result = Math.log10(value);
      if (nameMatch[0] === "ln") result = Math.log(value);
      if (["sin", "cos", "tan"].includes(nameMatch[0]) && Math.abs(result) < 1e-12) {
        result = 0;
      }
      if (["sin", "cos"].includes(nameMatch[0]) && Math.abs(Math.abs(result) - 1) < 1e-12) {
        result = result > 0 ? 1 : -1;
      }
      if (nameMatch[0] === "tan" && Math.abs(Math.cos(radians)) < 1e-12) {
        throw new Error("Undefined tangent");
      }
      return applyPostfix(result);
    }

    if (expr.startsWith("√", position)) {
      position++;
      skipWhitespace();
      let value;
      if (expr[position] === "(") {
        position++;
        value = parseExpression();
        if (expr[position] !== ")") throw new Error("Missing closing parenthesis");
        position++;
      } else {
        value = parsePrimary();
      }
      return applyPostfix(Math.sqrt(value));
    }

    if (expr[position] === "π") {
      position++;
      return applyPostfix(Math.PI);
    }

    const number = parseNumber();
    if (number !== null) return applyPostfix(number);
    throw new Error("Invalid expression");
  }

  function applyPostfix(value) {
    skipWhitespace();
    while (expr[position] === "%") {
      value /= 100;
      position++;
      skipWhitespace();
    }
    return value;
  }

  function parsePower() {
    let value = parsePrimary();
    skipWhitespace();
    if (expr[position] === "^") {
      position++;
      value = Math.pow(value, parseUnary());
    }
    return value;
  }

  function parseUnary() {
    skipWhitespace();
    if (expr[position] === "+" || expr[position] === "-") {
      const sign = expr[position];
      position++;
      return sign === "-" ? -parseUnary() : parseUnary();
    }
    return parsePower();
  }

  function parseTerm() {
    let value = parseUnary();
    while (true) {
      skipWhitespace();
      let operator = null;
      if (expr[position] === "*" || expr[position] === "/") {
        operator = expr[position++];
      } else if (
        expr[position] === "(" ||
        expr[position] === "π" ||
        expr.startsWith("√", position) ||
        expr.startsWith("sin", position) ||
        expr.startsWith("cos", position) ||
        expr.startsWith("tan", position) ||
        expr.startsWith("log", position) ||
        expr.startsWith("ln", position) ||
        /\d/.test(expr[position] || "") ||
        expr[position] === "."
      ) {
        operator = "*";
      } else {
        break;
      }
      const right = parseUnary();
      value = operator === "/" ? value / right : value * right;
    }
    return value;
  }

  function parseExpression() {
    let value = parseTerm();
    while (true) {
      skipWhitespace();
      if (expr[position] !== "+" && expr[position] !== "-") break;
      const operator = expr[position++];
      const right = parseTerm();
      value = operator === "+" ? value + right : value - right;
    }
    return value;
  }

  const result = parseExpression();
  skipWhitespace();
  if (position !== expr.length) throw new Error("Invalid expression");
  if (typeof result !== "number" || Number.isNaN(result) || !Number.isFinite(result)) {
    throw new Error("Invalid math");
  }
  return result;
}

function calculate() {
  try {
    if (display.value.trim() === "") return;
    const original = display.value;
    const result = evaluateMath(original);
    preview.textContent = `${original} =`;
    display.value = formatResult(result);
  } catch {
    display.value = "Error";
  }
}

// Highlight matching button briefly when pressed via keyboard
function flashButton(keyName) {
  const btn = document.querySelector(`button[data-key="${CSS.escape(keyName)}"]`);
  if (!btn) return;
  btn.classList.add("key-active");
  setTimeout(() => btn.classList.remove("key-active"), 110);
}

// Physical Keyboard Controls
document.addEventListener("keydown", (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;

  const key = event.key;

  // Toggle Fullscreen with F11
  if (key === "F11") {
    event.preventDefault();
    if (window.pywebview?.api?.toggle_fullscreen) {
      window.pywebview.api.toggle_fullscreen();
    }
    return;
  }

  if ((key >= "0" && key <= "9") || key === ".") {
    event.preventDefault();
    appendToDisplay(key);
    flashButton(key);
  } else if (key === "+") {
    event.preventDefault();
    appendToDisplay("+");
    flashButton("+");
  } else if (key === "-") {
    event.preventDefault();
    appendToDisplay("-");
    flashButton("-");
  } else if (key === "*") {
    event.preventDefault();
    appendToDisplay("×");
    flashButton("*");
  } else if (key === "/") {
    event.preventDefault();
    appendToDisplay("÷");
    flashButton("/");
  } else if (key === "^" || key === "(" || key === ")" || key === "%") {
    event.preventDefault();
    appendToDisplay(key);
    flashButton(key);
  } else if (key.toLowerCase() === "r") {
    event.preventDefault();
    appendToDisplay("√(");
    flashButton("r");
  } else if (key.toLowerCase() === "p") {
    event.preventDefault();
    appendToDisplay("π");
    flashButton("p");
  } else if (key.toLowerCase() === "s") {
    event.preventDefault();
    appendToDisplay("sin(");
    flashButton("s");
  } else if (key.toLowerCase() === "o") {
    event.preventDefault();
    appendToDisplay("cos(");
    flashButton("o");
  } else if (key.toLowerCase() === "t") {
    event.preventDefault();
    appendToDisplay("tan(");
  } else if (key === "Enter" || key === "=") {
    event.preventDefault();
    calculate();
    flashButton("Enter");
  } else if (key === "Backspace" || key === "Delete") {
    event.preventDefault();
    deleteLast();
    flashButton("Backspace");
  } else if (key === "Escape" || key.toLowerCase() === "c") {
    event.preventDefault();
    clearDisplay();
    flashButton("Escape");
  }
});
