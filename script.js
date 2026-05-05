const analyzeBtn = document.getElementById("analyzeBtn");
const statusDiv = document.getElementById("status");

function normalizeName(name) {
    return name
        .trim()
        .replace(/[^\p{L}\p{N}\s]/gu, "")
        .replace(/\s+/g, " ")
        .toLowerCase();
}

function extractPossibleNames(text) {
    const lines = text
        .split("\n")
        .map(line => line.trim())
        .filter(line => line.length > 1);

    const blacklist = [
        "beitreten", "ersatz", "nachrichten", "löschen", "abgestimmt",
        "keine kämpfe", "schwadron kraft"
    ];

    return lines.filter(line => {
        const lower = line.toLowerCase();
        if (blacklist.some(word => lower.includes(word))) return false;
        if (/\d/.test(line) && line.length < 10) return false;
        return /[a-zA-Z]/.test(line);
    });
}

async function runOCR(file) {
    const result = await Tesseract.recognize(file, "deu+eng");
    return result.data.text;
}

function renderList(elementId, items) {
    const ul = document.getElementById(elementId);
    ul.innerHTML = "";
    items.forEach(item => {
        const li = document.createElement("li");
        li.textContent = item;
        ul.appendChild(li);
    });
}

analyzeBtn.addEventListener("click", async () => {
    const registeredFile = document.getElementById("registeredImage").files[0];
    const presentFile = document.getElementById("presentImage").files[0];

    if (!registeredFile || !presentFile) {
        alert("Bitte beide Screenshots auswählen.");
        return;
    }

    statusDiv.textContent = "OCR läuft, bitte warten...";

    try {
        const registeredText = await runOCR(registeredFile);
        const presentText = await runOCR(presentFile);

        const registeredRaw = extractPossibleNames(registeredText);
        const presentRaw = extractPossibleNames(presentText);

        const registeredMap = new Map();
        registeredRaw.forEach(name => registeredMap.set(normalizeName(name), name));

        const presentMap = new Map();
        presentRaw.forEach(name => presentMap.set(normalizeName(name), name));

        const registeredNames = [...registeredMap.values()];
        const presentNames = [...presentMap.values()];

        const missing = registeredNames.filter(name =>
            !presentMap.has(normalizeName(name))
        );

        renderList("registeredList", registeredNames);
        renderList("presentList", presentNames);
        renderList("missingList", missing);

        statusDiv.textContent = "Fertig.";
    } catch (error) {
        console.error(error);
        statusDiv.textContent = "Fehler bei der Analyse.";
    }
});