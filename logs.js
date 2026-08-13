/**API response
 *
 *
 *
 *
 *
 */


import { API_BASE_URL } from "./config.js";
let logs = [];
let currentFile = "";
const token =
        localStorage.getItem("token") ||
        "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjYxMjYiLCJ1c2VybmFtZSI6ImRpbmhkdW5nIiwicm9sZXMiOiJbMSwyLDMsNCw1LDExLDEyLDEzLDE0LDE1LDE2LDE3LDE4LDE5LDIwLDIxLDIyLDIzLDI0LDI1LDI2LDI3LDI4LDI5LDMwLDMxLDMyLDMzLDM0LDM1LDM2LDM3LDM4LDM5LDQwLDQxXSIsInByb3ZpZGVySWQiOiItMSIsIm5iZiI6MTc4NjU5NDk3MywiZXhwIjoxNzg2NjgxMzczLCJpYXQiOjE3ODY1OTQ5NzN9.LNSn3TyoMAlv9_l9HP5tAVn1-dLNqdgs8L8QRYdtynM";

async function getAllFiles(){
    try{
        const response = await fetch(
            `${ API_BASE_URL}/api/Log4NetFile/GetFiles`,
            {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${token}`,
                }
            },
        );

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json();
        const files = data.jsonData ?? [];

        const select = document.getElementById("fileFilter");

        select.innerHTML = files.map(file => `
            <option value="${file.fileName}">
                ${file.fileName}
            </option>
        `).join("");

        console.log(files[0].fileName);
        
        if (files.length > 0) {
            currentFile = files[0].fileName;
            select.value = currentFile;

            fetchLogs(currentFile);
        }

    }catch(error){
        console.error("Lỗi fetch log:" ,error);
    }
}

async function fetchLogs(fileName) {
    try {
        const response = await fetch(
            `${ API_BASE_URL}/api/Log4NetFile/GetContent?fileName=${encodeURIComponent(fileName)}`,
            {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            },
        );
        const data = await response.json();



        const lines = data.jsonData?.lines ?? [];

        logs = groupLogLines(lines);

        filterLogs();
    } catch (error) {
        console.error("Lỗi fetch log:", error);
    }
}

function groupLogLines(lines) {
    const startPattern =
        /^(\d{4}-\d{2}-\d{2}[ ,]\d{2}:\d{2}:\d{2},\d{3})\s+\{(\w+)\s*\}.*?\(([^)]+)\)/;

    const entries = [];
    let current = null;

    for (const line of lines) {
        const match = line.match(startPattern);

        if (match) {
            if (current) entries.push(current);

            current = {
                time: match[1],
                level: match[2],
                method: match[3],
                text: line,
            };
        } else if (current) {
            current.text += "\n" + line;
        }
    }

    if (current) entries.push(current);

    return entries.reverse();
}

function renderLogs(logs) {
    const container = document.getElementById("logAccordion");

    container.innerHTML = logs
        .map(
            (log, index) => `
        <div class="accordion-item">

            <h2 class="accordion-header">
                <button
                    class="accordion-button collapsed"
                    type="button"
                    data-bs-toggle="collapse"
                    data-bs-target="#log-${index}"
                >
                    <span class="me-3">${log.time}</span>
                    <span class="me-3">${log.level}</span>
                    <span>${log.method}</span>
                </button>
            </h2>

            <div
                id="log-${index}"
                class="accordion-collapse collapse"
                data-bs-parent="#logAccordion"
            >
                <div class="accordion-body">
                    <pre class="log-content">${log.text}</pre>
                </div>
            </div>

        </div>
    `,
        )
        .join("");
}

function filterLogs() {
    const level = document.getElementById("levelFilter").value;

    const keyword = document.getElementById("searchInput").value.trim().toLowerCase();

    const filteredLogs = logs.filter(log => {

        const matchLevel =
            level === "ALL" ||
            log.level == level;

        const matchSearch =
            !keyword ||
            log.text.toLowerCase().includes(keyword);

        return matchLevel && matchSearch;
    });

    renderLogs(filteredLogs);
}

let autoRefreshInterval = null;
let countdownInterval = null;
let countdown;

const autoRefreshBtn = document.getElementById("autoRefreshBtn");
const refreshCountdown = document.getElementById("refreshCountdown");

function startAutoRefresh() {
    countdown = 10;
    refreshCountdown.textContent = `${countdown}s`;

    fetchLogs(currentFile);

    autoRefreshInterval = setInterval(() => {
        fetchLogs(currentFile);

        countdown = 10;

    }, 10000);

    countdownInterval = setInterval(() => {

        countdown--;

        refreshCountdown.textContent = `${countdown}s`;

        if (countdown <= 0) {
            countdown = 10;
        }

    }, 1000);
}


function stopAutoRefresh() {

    clearInterval(autoRefreshInterval);
    clearInterval(countdownInterval);

    autoRefreshInterval = null;
    countdownInterval = null;

    refreshCountdown.textContent = "OFF";
}

document.addEventListener("DOMContentLoaded", getAllFiles);

document
    .getElementById("fileFilter")
    .addEventListener("change", function () {
        console.log(this.value);
        currentFile = this.value;
        fetchLogs(currentFile);
    })

document
    .getElementById("levelFilter")
    .addEventListener("change", filterLogs);

document
    .getElementById("searchInput")
    .addEventListener("input", filterLogs);

autoRefreshBtn.addEventListener("change", () => {

    if (autoRefreshBtn.checked) {
        startAutoRefresh();
    } else {
        stopAutoRefresh();
    }

});