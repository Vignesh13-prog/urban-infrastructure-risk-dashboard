// ------------------------ Configuration ------------------------

const API_BASE_URL = "http://127.0.0.1:8001/api";

let currentAssessment = null;
let marker = null;


// ------------------------ Map Initialization (ONLY ONCE) ------------------------

document.addEventListener("DOMContentLoaded", function () {

    const defaultLat = 13.0827;
    const defaultLng = 80.2707;

    // Create map
    window.map = L.map("map").setView([defaultLat, defaultLng], 7);

    // Add tile layer
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap contributors"
    }).addTo(window.map);

    // Default marker
    marker = L.marker([defaultLat, defaultLng])
        .addTo(window.map)
        .bindPopup("Default Location")
        .openPopup();

    // Click to select location
    window.map.on("click", function (e) {

        const lat = e.latlng.lat;
        const lng = e.latlng.lng;

        if (marker) {
            window.map.removeLayer(marker);
        }

        marker = L.marker([lat, lng])
            .addTo(window.map)
            .bindPopup(
                "Selected Location<br>Lat: " +
                lat.toFixed(5) +
                "<br>Lng: " +
                lng.toFixed(5)
            )
            .openPopup();

        console.log("Selected:", lat, lng);

    });

});


// ------------------------ DOM references ------------------------

const cityInput = document.getElementById("cityInput");
const assetType = document.getElementById("assetType");
const assetAge = document.getElementById("assetAge");
const usageLevel = document.getElementById("usageLevel");
const rainLevel = document.getElementById("rainLevel");

const analyzeBtn = document.querySelector(".primary-btn");

const kpiRiskLevel = document.querySelector(".kpi-risk .kpi-value");
const kpiRiskScore = document.querySelector(".kpi-score .kpi-value");
const kpiStatusText = document.querySelector(".kpi-status .kpi-value");

const chatWindow = document.getElementById("chatWindow");
const chatInput = document.getElementById("chatInput");
const chatSend = document.getElementById("chatSend");


// ------------------------ Helpers ------------------------

function getFloodProneValue() {

    const radios = document.getElementsByName("floodProne");

    for (const r of radios) {

        if (r.checked) return r.value;

    }

    return "no";

}


function collectFormData() {

    return {

        name: assetType.value + " in " + cityInput.value,
        city: cityInput.value,
        asset_type: assetType.value,
        age: parseInt(assetAge.value) || 0,
        usage_level: usageLevel.value,
        flood_prone: getFloodProneValue() === "yes",
        rain_level: parseInt(rainLevel.value) || 0

    };

}


// ------------------------ Risk API ------------------------
async function assessRisk(data) {

    try {

        const response = await fetch(API_BASE_URL + "/assess-risk", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        });

        const result = await response.json();

        console.log("API RESULT:", result);

        if (!result.success) {
            alert("API failed");
            return;
        }

        const assessment = result.assessment;

        kpiRiskScore.innerText = assessment.riskScore + "%";
        kpiRiskLevel.innerText = assessment.riskLevel;
        kpiStatusText.innerText = assessment.status.label;

    } catch (error) {
        console.error("API ERROR:", error);
    }
}

        // Move map
        moveMapToCity(data.city);

        return result;

    }
    catch (error) {

        console.error("Risk API error:", error);

    }

}


// ------------------------ Move map ------------------------

function moveMapToCity(city) {

    if (!city || !window.map) return;

    const cities = {

        chennai: [13.0827, 80.2707],
        pondicherry: [11.9416, 79.8083],
        puducherry: [11.9416, 79.8083],
        mumbai: [19.0760, 72.8777],
        delhi: [28.6139, 77.2090],
        kolkata: [22.5726, 88.3639]

    };

    const key = (city || "").toLowerCase().trim();

    if (!cities[key]) return;

    const coords = cities[key];

    window.map.setView(coords, 12);

    if (marker) {
        window.map.removeLayer(marker);
    }

    marker = L.marker(coords)
        .addTo(window.map)
        .bindPopup(city)
        .openPopup();

}


// ------------------------ Analyze Button ------------------------

if (analyzeBtn) {

    analyzeBtn.addEventListener("click", async function () {

        analyzeBtn.innerText = "Analyzing...";
        analyzeBtn.disabled = true;

        try {

            const data = collectFormData();

            const result = await assessRisk(data);

            currentAssessment = result;

        }
        catch (e) {

            console.error(e);

        }

        analyzeBtn.innerText = "Analyze Infrastructure";
        analyzeBtn.disabled = false;

    });

}


// ------------------------ Chat UI ------------------------

function addMessage(text, bot) {

    const div = document.createElement("div");

    div.textContent = (bot ? "Bot: " : "You: ") + text;

    chatWindow.appendChild(div);

}


// ------------------------ Chat Send ------------------------

if (chatSend) {

    chatSend.addEventListener("click", async function () {

        const text = chatInput.value;

        if (!text) return;

        addMessage(text, false);

        chatInput.value = "";

        const result = await sendChatMessage(text, currentAssessment);

        if (result && result.message)
            addMessage(result.message, true);

    });

}


// ------------------------ Chat API Function ------------------------

async function sendChatMessage(message, context) {

    try {

        const response = await fetch(API_BASE_URL + "/chat", {

            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({

                message: message,
                context: context

            })

        });

        const result = await response.json();

        return result;

    }
    catch (error) {

        console.error(error);

        return {

            success: false,
            message: "Backend not connected"

        };

    }

}


// ------------------------ Map Render Fix ------------------------

window.addEventListener("load", function () {

    setTimeout(function () {

        if (window.map)
            window.map.invalidateSize();

    }, 500);

});

