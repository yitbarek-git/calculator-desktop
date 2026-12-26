"use strict";
const display = document.getElementById("display");
const preview = document.getElementById("expression-preview");

const ERROR_TOKENS = new Set(["Error", "Infinity", "-Infinity", "NaN"]);
const FUNCTION_NAMES = ["sin", "cos", "tan", "log", "ln"];
const FUNCTION_REGEX = new RegExp(`^(${FUNCTION_NAMES.join("|")})\\(`);
const TOKEN_END_REGEX = /(sin\(|cos\(|tan\(|log\(|ln\(|√\()$/;
const STARTS_NEW_ENTRY_REGEX = /^[0-9.(√π]|^(sin|cos|tan|log|ln)\(/;

const NUM_REGEX = /^(\d+\.?\d*|\.\d+)/;
const FUNC_NAME_REGEX = /^(sin|cos|tan|log|ln)(?=\()/;
const WHITESPACE_REGEX = /\s/;
const DIGIT_REGEX = /\d/;

const OPEN_PARENS = new Set(["(", "sin(", "cos(", "tan(", "log(", "ln(", "√("]);
const CLOSE_PAREN = ")";

function isErrorState(value) {
  return ERROR_TOKENS.has(value);
}

function resetIfError() {
  if (isErrorState(display.value)) {
    display.value = "";
    preview.textContent = "";
    return true;
  }
  return false;
}

function countUnmatchedOpen(expr) {
  let depth = 0;
  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if (ch === "(") depth++;
    else if (ch === ")") depth = Math.max(0, depth - 1);
  }
  return depth;
}

function hasOpenFunction(expr) {
  return /(sin|cos|tan|log|ln|√)\($/.test(expr);
}

function appendToDisplay(input) {
  resetIfError();

  if (preview.textContent.endsWith("=")) {
    if (STARTS_NEW_ENTRY_REGEX.test(input)) {
      display.value = "";
    }
    preview.textContent = "";
  }

  display.value += input;
}

function clearDisplay() {
  display.value = "";
  preview.textContent = "";
}

function deleteLast() {
  if (isErrorState(display.value)) {
    clearDisplay();
    return;
  }
  preview.textContent = "";

  const match = display.value.match(TOKEN_END_REGEX);
  display.value = match
    ? display.value.slice(0, -match[0].length)
    : display.value.slice(0, -1);
}

function toggleSign() {
  const value = display.value;
  if (!value || isErrorState(value)) return;

  if (value.startsWith("-(") && value.endsWith(")")) {
    display.value = value.slice(2, -1);
  } else if (value.startsWith("-") && !/[+×÷^%]/.test(value)) {
    display.value = value.slice(1);
  } else {
    display.value = `-(${value})`;
  }
}

function formatResult(num) {
  if (!Number.isFinite(num)) return "Error";
  const rounded = Number(num.toPrecision(12));
  return Object.is(rounded, -0) ? "0" : String(rounded);
}

function autoCloseParens(expr) {
  let depth = 0;
  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if (ch === "(") depth++;
    else if (ch === ")") depth = Math.max(0, depth - 1);
  }
  return expr + CLOSE_PAREN.repeat(depth);
}

function applySquare() {
  if (!display.value || isErrorState(display.value)) return;
  try {
    const closed = autoCloseParens(display.value);
    const val = evaluateMath(closed);
    preview.textContent = `(${display.value})² =`;
    display.value = formatResult(val * val);
  } catch {
    display.value = "Error";
  }
}

function calculate() {
  const original = display.value.trim();
  if (!original) return;
  try {
    const closed = autoCloseParens(original);
    const result = evaluateMath(closed);
    preview.textContent = `${original} =`;
    display.value = formatResult(result);
  } catch {
    display.value = "Error";
  }
}

function evaluateMath(rawExpr) {
  if (typeof rawExpr !== "string" || !rawExpr.trim()) {
    throw new Error("Invalid math");
  }

  const expr = rawExpr
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-");

  let pos = 0;

  const skipWs = () => {
    while (pos < expr.length && WHITESPACE_REGEX.test(expr[pos])) pos++;
  };

  function parsePrimary() {
    skipWs();
    const ch = expr[pos];
    if (ch === undefined) throw new Error("Unexpected end");

    if (ch === "(") {
      pos++;
      const value = parseExpression();
      if (expr[pos] !== ")") throw new Error("Missing closing parenthesis");
      pos++;
      return applyPostfix(value);
    }

    const funcMatch = expr.slice(pos).match(FUNC_NAME_REGEX);
    if (funcMatch) {
      const name = funcMatch[1];
      pos += name.length;
      if (expr[pos] !== "(") throw new Error("Missing function argument");
      pos++;
      const arg = parseExpression();
      if (expr[pos] !== ")") throw new Error("Missing closing parenthesis");
      pos++;
      return applyPostfix(applyFunction(name, arg));
    }

    if (ch === "√") {
      pos++;
      skipWs();
      let value;
      if (expr[pos] === "(") {
        pos++;
        value = parseExpression();
        if (expr[pos] !== ")") throw new Error("Missing closing parenthesis");
        pos++;
      } else {
        value = parsePrimary();
      }
      if (value < 0) throw new Error("Square root of negative");
      return applyPostfix(Math.sqrt(value));
    }

    if (ch === "π") {
      pos++;
      return applyPostfix(Math.PI);
    }

    const numMatch = expr.slice(pos).match(NUM_REGEX);
    if (numMatch) {
      pos += numMatch[0].length;
      return applyPostfix(Number(numMatch[0]));
    }

    throw new Error("Invalid expression");
  }

  function applyFunction(name, value) {
    switch (name) {
      case "sin": {
        const r = Math.sin((value * Math.PI) / 180);
        return Math.abs(r) < 1e-12 ? 0 : r;
      }
      case "cos": {
        const r = Math.cos((value * Math.PI) / 180);
        if (Math.abs(r) < 1e-12) return 0;
        if (Math.abs(Math.abs(r) - 1) < 1e-12) return r > 0 ? 1 : -1;
        return r;
      }
      case "tan": {
        const rad = (value * Math.PI) / 180;
        if (Math.abs(Math.cos(rad)) < 1e-12) throw new Error("Undefined tangent");
        const r = Math.tan(rad);
        return Math.abs(r) < 1e-12 ? 0 : r;
      }
      case "log":
        if (value <= 0) throw new Error("Log of non-positive");
        return Math.log10(value);
      case "ln":
        if (value <= 0) throw new Error("Ln of non-positive");
        return Math.log(value);
      default:
        throw new Error("Unknown function");
    }
  }

  function applyPostfix(value) {
    skipWs();
    while (expr[pos] === "%") {
      value /= 100;
      pos++;
      skipWs();
    }
    return value;
  }

  function parsePower() {
    const base = parsePrimary();
    skipWs();
    if (expr[pos] === "^") {
      pos++;
      return Math.pow(base, parseUnary());
    }
    return base;
  }

  function parseUnary() {
    skipWs();
    const ch = expr[pos];
    if (ch === "+" || ch === "-") {
      pos++;
      const val = parseUnary();
      return ch === "-" ? -val : val;
    }
    return parsePower();
  }

  function parseTerm() {
    let value = parseUnary();
    while (true) {
      skipWs();
      const ch = expr[pos];
      let op = null;

      if (ch === "*" || ch === "/") {
        op = ch;
        pos++;
      } else if (isImplicitMultiplyStart(ch)) {
        op = "*";
      } else {
        break;
      }

      const right = parseUnary();
      if (op === "/" && right === 0) throw new Error("Division by zero");
      value = op === "/" ? value / right : value * right;
    }
    return value;
  }

  function isImplicitMultiplyStart(ch) {
    if (ch === undefined) return false;
    if (ch === "(" || ch === "π" || ch === "√") return true;
    if (DIGIT_REGEX.test(ch) || ch === ".") return true;
    return FUNCTION_NAMES.some((fn) => expr.startsWith(fn, pos));
  }

  function parseExpression() {
    let value = parseTerm();
    while (true) {
      skipWs();
      const ch = expr[pos];
      if (ch !== "+" && ch !== "-") break;
      pos++;
      const right = parseTerm();
      value = ch === "+" ? value + right : value - right;
    }
    return value;
  }

  const result = parseExpression();
  skipWs();
  if (pos !== expr.length) throw new Error("Invalid expression");
  if (!Number.isFinite(result)) throw new Error("Non-finite result");
  return result;
}

const KEY_ACTIONS = {
  "+": () => appendToDisplay("+"),
  "-": () => appendToDisplay("-"),
  "*": () => appendToDisplay("×"),
  "/": () => appendToDisplay("÷"),
  "^": () => appendToDisplay("^"),
  "(": () => appendToDisplay("("),
  ")": () => appendToDisplay(")"),
  "%": () => appendToDisplay("%"),
  r: () => appendToDisplay("√("),
  p: () => appendToDisplay("π"),
  s: () => appendToDisplay("sin("),
  o: () => appendToDisplay("cos("),
  t: () => appendToDisplay("tan("),
  c: () => clearDisplay(),
  Enter: () => calculate(),
  "=": () => calculate(),
  Backspace: () => deleteLast(),
  Delete: () => deleteLast(),
  Escape: () => clearDisplay(),
};

function flashButton(keyName) {
  const btn = document.querySelector(`button[data-key="${CSS.escape(keyName)}"]`);
  if (!btn) return;
  btn.classList.add("key-active");
  setTimeout(() => btn.classList.remove("key-active"), 110);
}

document.addEventListener("keydown", (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;

  const key = event.key;

  if (key === "F11") {
    event.preventDefault();
    window.pywebview?.api?.toggle_fullscreen?.();
    return;
  }

  if ((key >= "0" && key <= "9") || key === ".") {
    event.preventDefault();
    appendToDisplay(key);
    flashButton(key);
    return;
  }

  const lower = key.length === 1 ? key.toLowerCase() : key;
  const action = KEY_ACTIONS[key] || KEY_ACTIONS[lower];

  if (action) {
    event.preventDefault();
    action();
    flashButton(key);
  }
});