
// BLOCK DATA
// Each block has a name, an emoji (for display), and a value.

var blockNames  = ["Dirt", "Cobblestone", "Iron Block", "Gold Block", "Diamond Block", "Emerald Block"];
var blockEmojis = ["🟫",  "🪨",          "⬜",         "🟡",         "💎",            "💚"];
var blockValues = [1,      2,             4,            7,            11,              15];

var taxes = [0, 1, 5, 10, 20];


// TAB SWITCHING

function switchTab(clickedButton, tabName) {
  var allPanels = document.querySelectorAll(".panel");
  var allTabs   = document.querySelectorAll(".tab");

  // Deactivate everything
  for (var i = 0; i < allPanels.length; i++) {
    allPanels[i].classList.remove("active");
  }
  for (var i = 0; i < allTabs.length; i++) {
    allTabs[i].classList.remove("active");
  }

  // Activate the selected one
  document.getElementById("tab-" + tabName).classList.add("active");
  clickedButton.classList.add("active");
}


// PAD NUMBER

function padNumber(n) {
  if (n < 10) {
    return "0" + n;
  }
  return "" + n;
}


// FIND ALL VALID COMBINATIONS FOR A LETTER POSITION

function findCombos(position) {
  var combos = [];

  for (var b = 0; b < blockValues.length; b++) {
    for (var qty = 1; qty <= 26; qty++) {
      var base = blockValues[b] * qty;

 
      if (base > position) {
        break;
      }

      for (var t = 0; t < taxes.length; t++) {
        if (base + taxes[t] === position) {
          combos.push({ blockIndex: b, qty: qty, tax: taxes[t] });
        }
      }
    }
  }

  return combos;
}


function pickRandom(arr) {
  var randomIndex = Math.floor(Math.random() * arr.length);
  return arr[randomIndex];
}


// ENCRYPT

function encrypt() {
  var inputBox  = document.getElementById("encInput");
  var outputBox = document.getElementById("encOutput");
  var message   = inputBox.value.toUpperCase();

  if (message.trim() === "") {
    outputBox.innerHTML = '<span class="log-empty">Please enter a message first.</span>';
    return;
  }

  var lines       = [];  
  var entryNumber = 1;

  for (var i = 0; i < message.length; i++) {
    var character = message[i];

  
    if (character === " ") {
      lines.push("[" + padNumber(entryNumber) + "] -- SPACE --");
      entryNumber++;
      continue;  // move on to the next character
    }

    
    if (character < "A" || character > "Z") {
      continue;
    }

  
    var position = character.charCodeAt(0) - 64;  
    var combos   = findCombos(position);

    if (combos.length === 0) {
      continue;  
    }

    var chosen = pickRandom(combos);
    var b      = chosen.blockIndex;

   
    var line = "[" + padNumber(entryNumber) + "] "
             + blockEmojis[b] + " " + blockNames[b]
             + " x" + chosen.qty
             + " | Tax: ₱" + chosen.tax;

    lines.push(line);
    entryNumber++;
  }

  if (lines.length === 0) {
    outputBox.innerHTML = '<span class="log-empty">No valid characters found.</span>';
    return;
  }


  outputBox.textContent = lines.join("\n");
}


// STRIP EMOJIS FROM A STRING

function stripEmojis(text) {
  var result = "";
  for (var i = 0; i < text.length; i++) {
    var code = text.charCodeAt(i);
    if ((code >= 32 && code <= 126) || code === 8369) {
      result = result + text[i];
    }
  }
  return result;
}


// DECRYPT (paste mode)

function decrypt() {
  var inputBox  = document.getElementById("decInput");
  var outputBox = document.getElementById("decOutput");
  var rawText   = inputBox.value;

  if (rawText.trim() === "") {
    outputBox.innerHTML = '<span class="log-empty">Please paste a log first.</span>';
    return;
  }

  var lines        = rawText.split("\n");
  var resultLines  = [];
  var finalMessage = "";
  var entryCount   = 0;

  for (var i = 0; i < lines.length; i++) {
    var line = lines[i].trim();


    if (line === "") {
      continue;
    }

    entryCount++;
    var label = "[" + padNumber(entryCount) + "]";


    if (line.indexOf("SPACE") !== -1) {
      finalMessage = finalMessage + " ";
      resultLines.push(label + " -- SPACE --");
      continue;
    }


    var cleanLine = stripEmojis(line);


    var closeBracket = cleanLine.indexOf("]");
    if (closeBracket === -1) {
      resultLines.push(label + " (could not read this line)");
      continue;
    }
    var afterIndex = cleanLine.substring(closeBracket + 1).trim();


    var pipePosition = afterIndex.indexOf("|");
    if (pipePosition === -1) {
      resultLines.push(label + " (missing | separator on this line)");
      continue;
    }

    var blockSide = afterIndex.substring(0, pipePosition).trim();
    var taxSide   = afterIndex.substring(pipePosition + 1).trim();

    //  Get the tax number
    // Find ₱ first. Fall back to P just in case of old logs.
    var pPosition = taxSide.indexOf("₱");
    if (pPosition === -1) {
      pPosition = taxSide.indexOf("P");
    }
    if (pPosition === -1) {
      resultLines.push(label + " (missing ₱ in tax on this line)");
      continue;
    }
    var taxNumber = parseInt(taxSide.substring(pPosition + 1));


    var xPosition = blockSide.lastIndexOf(" x");
    if (xPosition === -1) {
      resultLines.push(label + " (missing x quantity on this line)");
      continue;
    }

    var blockName = blockSide.substring(0, xPosition).trim();
    var quantity  = parseInt(blockSide.substring(xPosition + 2).trim());

    // Find which block this name matches 
    var foundIndex = -1;
    for (var b = 0; b < blockNames.length; b++) {
      if (blockNames[b].toLowerCase() === blockName.toLowerCase()) {
        foundIndex = b;
        break;
      }
    }

    if (foundIndex === -1) {
      resultLines.push(label + " (unknown block: " + blockName + ")");
      continue;
    }

    //  Apply the formula 
    var position = blockValues[foundIndex] * quantity + taxNumber;
    var letter   = "?";

    if (position >= 1 && position <= 26) {
      letter = String.fromCharCode(position + 64);
    }

    finalMessage = finalMessage + letter;

    resultLines.push(
      label + " " + blockNames[foundIndex]
      + " (" + blockValues[foundIndex] + ")"
      + " x " + quantity
      + " + ₱" + taxNumber
      + " = " + position
      + "   ->   " + letter
    );
  }

  resultLines.push("");
  resultLines.push("Decrypted message: " + finalMessage.trim());
  outputBox.textContent = resultLines.join("\n");
}


// COPY LOG

function copyLog() {
  var logText = document.getElementById("encOutput").textContent;

  navigator.clipboard.writeText(logText).then(function() {
    var toast = document.getElementById("toast");
    toast.classList.add("show");
    setTimeout(function() {
      toast.classList.remove("show");
    }, 2000);
  });
}

// CLEAR BUTTONS

function clearEncrypt() {
  document.getElementById("encInput").value = "";
  document.getElementById("encOutput").innerHTML = '<span class="log-empty">Your encrypted log will appear here.</span>';
}

function clearDecrypt() {
  document.getElementById("decInput").value = "";
  document.getElementById("entryList").innerHTML = "";
  document.getElementById("decOutput").innerHTML = '<span class="log-empty">The decryption steps and final message will appear here.</span>';
}


// DECRYPT MODE SWITCHING

function switchDecryptMode(mode) {
  var manualDiv = document.getElementById("manualMode");
  var pasteDiv  = document.getElementById("pasteMode");
  var btnManual = document.getElementById("modeManual");
  var btnPaste  = document.getElementById("modePaste");

  if (mode === "manual") {
    manualDiv.style.display = "block";
    pasteDiv.style.display  = "none";
    btnManual.classList.add("active");
    btnPaste.classList.remove("active");
  } else {
    manualDiv.style.display = "none";
    pasteDiv.style.display  = "block";
    btnManual.classList.remove("active");
    btnPaste.classList.add("active");
  }

  document.getElementById("decOutput").innerHTML =
    '<span class="log-empty">The decryption steps and final message will appear here.</span>';
}


// ADD A LETTER ROW (manual entry form)

function addLetterRow() {
  var list      = document.getElementById("entryList");
  var rowNumber = list.children.length + 1;

  var row = document.createElement("div");
  row.className = "entry-row";

  // Entry number label
  var numLabel = document.createElement("span");
  numLabel.className   = "entry-num";
  numLabel.textContent = "[" + padNumber(rowNumber) + "]";

  // Block dropdown
  var select = document.createElement("select");
  select.className = "entry-block";
  for (var b = 0; b < blockNames.length; b++) {
    var option = document.createElement("option");
    option.value       = b;
    option.textContent = blockEmojis[b] + " " + blockNames[b];
    select.appendChild(option);
  }


  var xLabel = document.createElement("span");
  xLabel.className   = "entry-label";
  xLabel.textContent = "x";


  var qtyInput = document.createElement("input");
  qtyInput.type        = "number";
  qtyInput.className   = "qty-input";
  qtyInput.min         = "1";
  qtyInput.max         = "26";
  qtyInput.value       = "1";
  qtyInput.placeholder = "Qty";


  var taxLabel = document.createElement("span");
  taxLabel.className   = "entry-label";
  taxLabel.textContent = "Tax ₱";

  
  var taxInput = document.createElement("input");
  taxInput.type        = "number";
  taxInput.className   = "tax-input";
  taxInput.min         = "0";
  taxInput.value       = "0";
  taxInput.placeholder = "Tax";

  // Remove button
  var removeBtn = document.createElement("button");
  removeBtn.className   = "btn-remove";
  removeBtn.textContent = "✕";
  removeBtn.onclick = function() {
    list.removeChild(row);
    renumberRows();
  };

  row.appendChild(numLabel);
  row.appendChild(select);
  row.appendChild(xLabel);
  row.appendChild(qtyInput);
  row.appendChild(taxLabel);
  row.appendChild(taxInput);
  row.appendChild(removeBtn);

  list.appendChild(row);
}


// ADD A SPACE ROW (manual entry form)

function addSpaceRow() {
  var list      = document.getElementById("entryList");
  var rowNumber = list.children.length + 1;

  var row = document.createElement("div");
  row.className     = "entry-row";
  row.dataset.space = "true";  // mark this row as a space

  // Entry number label
  var numLabel = document.createElement("span");
  numLabel.className   = "entry-num";
  numLabel.textContent = "[" + padNumber(rowNumber) + "]";

  // Space badge
  var badge = document.createElement("span");
  badge.className   = "space-badge";
  badge.textContent = "── SPACE ──";

  // Remove button
  var removeBtn = document.createElement("button");
  removeBtn.className   = "btn-remove";
  removeBtn.textContent = "✕";
  removeBtn.onclick = function() {
    list.removeChild(row);
    renumberRows();
  };

  row.appendChild(numLabel);
  row.appendChild(badge);
  row.appendChild(removeBtn);

  list.appendChild(row);
}


// RENUMBER ROWS

function renumberRows() {
  var list = document.getElementById("entryList");
  var rows = list.children;
  for (var i = 0; i < rows.length; i++) {
    var numLabel = rows[i].querySelector(".entry-num");
    if (numLabel !== null) {
      numLabel.textContent = "[" + padNumber(i + 1) + "]";
    }
  }
}


// DECRYPT ACTIVE MODE

function decryptActive() {
  var btnManual = document.getElementById("modeManual");
  if (btnManual.classList.contains("active")) {
    decryptManual();
  } else {
    decrypt();
  }
}


// DECRYPT MANUAL

function decryptManual() {
  var list      = document.getElementById("entryList");
  var rows      = list.children;
  var outputBox = document.getElementById("decOutput");

  if (rows.length === 0) {
    outputBox.innerHTML = '<span class="log-empty">Please add at least one entry first.</span>';
    return;
  }

  var resultLines  = [];
  var finalMessage = "";

  for (var i = 0; i < rows.length; i++) {
    var row   = rows[i];
    var label = "[" + padNumber(i + 1) + "]";

    //Space row
    if (row.dataset.space === "true") {
      finalMessage = finalMessage + " ";
      resultLines.push(label + " -- SPACE --");
      continue;
    }

    //  Letter row
    var blockIndex = parseInt(row.querySelector(".entry-block").value);
    var quantity   = parseInt(row.querySelector(".qty-input").value);
    var taxNumber  = parseInt(row.querySelector(".tax-input").value);

    // Basic validation
    if (isNaN(quantity) || quantity < 1) {
      resultLines.push(label + " (quantity must be 1 or more)");
      continue;
    }
    if (isNaN(taxNumber) || taxNumber < 0) {
      resultLines.push(label + " (tax must be 0 or more)");
      continue;
    }

    var position = blockValues[blockIndex] * quantity + taxNumber;
    var letter   = "?";

    if (position >= 1 && position <= 26) {
      letter = String.fromCharCode(position + 64);
    }

    finalMessage = finalMessage + letter;

    resultLines.push(
      label + " " + blockNames[blockIndex]
      + " (" + blockValues[blockIndex] + ")"
      + " x " + quantity
      + " + ₱" + taxNumber
      + " = " + position
      + "   ->   " + letter
    );
  }

  resultLines.push("");
  resultLines.push("Decrypted message: " + finalMessage.trim());
  outputBox.textContent = resultLines.join("\n");
}