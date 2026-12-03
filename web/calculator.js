const display = document.getElementById("display");

function appendToDisplay(input) {
  if (display.value === "Error") {
    display.value = "";
  }
  display.value += input;
}

function clearDisplay() {
  display.value = "";
}

function deleteLast() {
  if (display.value === "Error") {
    display.value = "";
    return;
  }
  display.value = display.value.slice(0, -1);
}

function calculate() {
  try {
    if (display.value.trim() === "") return;
    display.value = eval(display.value);
  } catch (error) {
    display.value = "Error";
  }
}

document.addEventListener("keydown", (event) => {
  const key = event.key;

  // Numbers 0-9 and decimal point
  if ((key >= "0" && key <= "9") || key === ".") {
    event.preventDefault();
    appendToDisplay(key);
  }
  // Operators
  else if (["+", "-", "*", "/"].includes(key)) {
    event.preventDefault();
    appendToDisplay(key);
  }
  // Calculate result (Enter or =)
  else if (key === "Enter" || key === "=") {
    event.preventDefault();
    calculate();
  }
  // Delete last digit (Backspace)
  else if (key === "Backspace") {
    event.preventDefault();
    deleteLast();
  }
  // Clear all (Escape or C)
  else if (key === "Escape" || key.toLowerCase() === "c") {
    event.preventDefault();
    clearDisplay();
  }
});
