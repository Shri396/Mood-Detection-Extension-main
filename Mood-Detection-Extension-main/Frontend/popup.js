let emotionChartInstance = null;

document.addEventListener("DOMContentLoaded", function () {
    const sentimentDisplay = document.getElementById("sentiment-content");
    const savedSentimentsDiv = document.getElementById("saved-sentiments");
    const viewButton = document.getElementById("view-sentiments-btn");

    // Fetch stored sentiments
    chrome.storage.local.get("sentimentHistory", (data) => {
        if (chrome.runtime.lastError) {
            console.error("❌ Error fetching sentiment:", chrome.runtime.lastError);
            sentimentDisplay.innerHTML = "<span class='loader'>Failed to load sentiments.</span>";
            return;
        }

        const sentiments = data.sentimentHistory || [];

        if (!Array.isArray(sentiments) || sentiments.length === 0) {
            sentimentDisplay.innerHTML = "No sentiment data found. Select text on a page and right-click to analyze.";
            return;
        }

        // Get the latest sentiment (last item in the array)
        const latestSentiment = sentiments[sentiments.length - 1];

        // Ensure the latest sentiment has a valid structure
        if (!latestSentiment || !latestSentiment.sentiment || !latestSentiment.sentiment.emotions) {
            sentimentDisplay.innerHTML = "Invalid sentiment data format.";
            return;
        }

        // Update textual summary
        sentimentDisplay.innerHTML = `
            <div><span class="strong-text">Text:</span> "${latestSentiment.text || "N/A"}"</div>
        `;

        // Render Chart
        renderEmotionChart(latestSentiment.sentiment.emotions);

        // Event listener for "View Saved Sentiments" button
        viewButton.addEventListener("click", function () {
            if (savedSentimentsDiv.style.display === "none") {
                savedSentimentsDiv.style.display = "block";

                // Display all saved sentiments in reverse order (latest first)
                savedSentimentsDiv.innerHTML = `
                    <h3>Saved Sentiments History</h3>
                    ${sentiments.reverse().map((sentiment, index) => {
                        if (!sentiment || !sentiment.sentiment || !sentiment.sentiment.emotions) {
                            return `<div class="sentiment-entry"><p><strong>${index + 1}.</strong> Invalid data.</p></div>`;
                        }
                        return `
                            <div class="sentiment-entry">
                                <p><span class="strong-text">Text:</span> "${sentiment.text || "N/A"}"</p>
                                <ul class="emotions-list">${formatEmotionsAsTags(sentiment.sentiment.emotions)}</ul>
                            </div>
                        `;
                    }).join("")}
                `;

                viewButton.innerHTML = `<span class="icon">🔼</span> Hide History`;
            } else {
                savedSentimentsDiv.style.display = "none";
                viewButton.innerHTML = `<span class="icon">📜</span> View History`;
            }
        });
    });
});

function renderEmotionChart(emotions) {
    const ctx = document.getElementById('emotion-chart').getContext('2d');
    
    const labels = Object.keys(emotions).map(e => e.charAt(0).toUpperCase() + e.slice(1));
    const dataPoints = Object.values(emotions);

    if (emotionChartInstance) {
        emotionChartInstance.destroy();
    }

    Chart.defaults.color = '#a0aabf';
    Chart.defaults.font.family = "'Outfit', sans-serif";

    emotionChartInstance = new Chart(ctx, {
        type: 'radar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Emotion Intensity',
                data: dataPoints,
                backgroundColor: 'rgba(123, 97, 255, 0.4)',
                borderColor: '#7b61ff',
                pointBackgroundColor: '#00e676',
                pointBorderColor: '#fff',
                pointHoverBackgroundColor: '#fff',
                pointHoverBorderColor: '#00e676',
                borderWidth: 2,
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                r: {
                    angleLines: { color: 'rgba(255, 255, 255, 0.1)' },
                    grid: { color: 'rgba(255, 255, 255, 0.1)' },
                    pointLabels: {
                        color: '#ffffff',
                        font: { size: 11, weight: '600' }
                    },
                    ticks: {
                        display: false,
                        min: 0,
                        max: 1
                    }
                }
            },
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(20, 25, 40, 0.9)',
                    titleColor: '#fff',
                    bodyColor: '#a0aabf',
                    borderColor: 'rgba(255, 255, 255, 0.1)',
                    borderWidth: 1,
                    padding: 10,
                    displayColors: false,
                    callbacks: {
                        label: function(context) {
                            return `Score: ${context.raw.toFixed(2)}`;
                        }
                    }
                }
            }
        }
    });
}

function formatEmotionsAsTags(emotions) {
    if (!emotions || typeof emotions !== "object") return "<li>No emotions available</li>";

    return Object.entries(emotions)
        .map(([emotion, score]) => {
            let emoji = {
                anger: "😡", disgust: "🤢", fear: "😨", joy: "😊",
                neutral: "😐", sadness: "😢", surprise: "😲"
            }[emotion] || "❓";

            return `<li class="emotion-tag">${emoji} ${emotion.charAt(0).toUpperCase() + emotion.slice(1)}: ${score.toFixed(2)}</li>`;
        }).join("");
}

document.getElementById('save-sentiment').addEventListener('click', async () => {
    // Note: Since we use Chrome Storage to get the latest, we'll re-fetch it instead of scraping DOM.
    chrome.storage.local.get("sentimentHistory", async (data) => {
        const sentiments = data.sentimentHistory || [];
        if (sentiments.length === 0) {
            alert("No sentiment available to save.");
            return;
        }

        const latestSentiment = sentiments[sentiments.length - 1];
        const payload = {
            text: latestSentiment.text,
            emotions: latestSentiment.sentiment.emotions
        };

        const saveBtn = document.getElementById('save-sentiment');
        const originalText = saveBtn.innerHTML;
        saveBtn.innerHTML = `<span class="icon">⏳</span> Saving...`;

        try {
            const response = await fetch("http://localhost:3000/save-sentiment", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });

            if (!response.ok) throw new Error(`Server Error`);
            
            saveBtn.innerHTML = `<span class="icon">✅</span> Saved!`;
            setTimeout(() => saveBtn.innerHTML = originalText, 2000);
        } catch (error) {
            console.error("❌ Error saving sentiment:", error);
            saveBtn.innerHTML = `<span class="icon">❌</span> Error`;
            setTimeout(() => saveBtn.innerHTML = originalText, 2000);
            alert("Failed to save sentiment in the local backend. Ensure server.js is running.");
        }
    });
});
