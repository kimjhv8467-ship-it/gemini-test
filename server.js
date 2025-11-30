const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const port = 3000;

// --- Database ---
const dbFilePath = path.join(__dirname, 'db.json');

function readDb() {
    try {
        if (fs.existsSync(dbFilePath)) {
            const data = fs.readFileSync(dbFilePath);
            return JSON.parse(data);
        }
    } catch (error) {
        console.error('Error reading db.json:', error);
    }
    // Default structure if file doesn't exist or is invalid
    return { views: 0, likes: 0, image: null };
}

function writeDb(data) {
    try {
        fs.writeFileSync(dbFilePath, JSON.stringify(data, null, 2));
    } catch (error) {
        console.error('Error writing to db.json:', error);
    }
}

// --- Multer Setup for File Uploads ---
const storage = multer.diskStorage({
    destination: './uploads',
    filename: function(req, file, cb) {
        cb(null, file.fieldname + '-' + Date.now() + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 10000000 }, // 10MB limit
    fileFilter: function(req, file, cb) {
        checkFileType(file, cb);
    }
}).single('myImage');

function checkFileType(file, cb) {
    const filetypes = /jpeg|jpg|png|gif/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);

    if (mimetype && extname) {
        return cb(null, true);
    } else {
        cb('Error: Images Only!');
    }
}

// Create uploads directory if it doesn't exist
const uploadsDir = './uploads';
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir);
}

app.use('/uploads', express.static('uploads'));
app.use(express.json()); // for parsing application/json

// --- Routes ---
app.get('/', (req, res) => {
    const db = readDb();
    db.views++;
    writeDb(db);
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/stats', (req, res) => {
    const db = readDb();
    res.json(db);
});

app.post('/upload', (req, res) => {
    upload(req, res, (err) => {
        if (err) {
            res.status(400).json({ msg: err });
        } else {
            if (req.file == undefined) {
                res.status(400).json({ msg: 'No file selected!' });
            } else {
                const db = readDb();
                db.image = req.file.path;
                writeDb(db);
                res.json({
                    msg: 'File uploaded!',
                    file: req.file.path
                });
            }
        }
    });
});

app.post('/like', (req, res) => {
    const db = readDb();
    db.likes++;
    writeDb(db);
    res.json({ likes: db.likes });
});

// --- Server Start ---
app.listen(port, () => {
    console.log(`Server started on http://localhost:${port}`);
});
