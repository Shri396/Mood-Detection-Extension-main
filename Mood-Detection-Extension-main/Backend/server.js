const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;
const DATA_FILE = path.join(__dirname, 'sentiments.json');

// ✅ Helper to read/write local data
const getLocalData = () => {
    if (!fs.existsSync(DATA_FILE)) return [];
    try {
        const data = fs.readFileSync(DATA_FILE, 'utf8');
        return JSON.parse(data);
    } catch (e) {
        return [];
    }
};

const saveLocalData = (data) => {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
};

// ✅ Middleware
app.use(cors());
app.use(bodyParser.json());

// ✅ Save Sentiment to Local JSON
app.post('/save-sentiment', (req, res) => {
    try {
        const { text, emotions } = req.body;
        if (!text || !emotions) {
            return res.status(400).json({ error: "Missing text or emotions" });
        }

        const sentiments = getLocalData();
        const newEntry = {
            id: Date.now().toString(),
            text,
            emotions,
            timestamp: new Date().toISOString()
        };
        
        sentiments.push(newEntry);
        saveLocalData(sentiments);

        res.json({ success: true, id: newEntry.id, message: "Sentiment saved locally!" });
    } catch (error) {
        console.error("❌ Error saving sentiment:", error);
        res.status(500).json({ error: "Internal server error" });
    }
});

// ✅ Get All Saved Sentiments from Local JSON
app.get('/get-sentiments', (req, res) => {
    try {
        const sentiments = getLocalData();
        res.json(sentiments.reverse()); // Latest first
    } catch (error) {
        console.error("❌ Error fetching sentiments:", error);
        res.status(500).json({ error: "Failed to fetch sentiments" });
    }
});

// ✅ Start Server
app.listen(PORT, () => {
    console.log(`🚀 Server running locally at http://localhost:${PORT}`);
    console.log(`📂 Data is being saved to: ${DATA_FILE}`);
});

