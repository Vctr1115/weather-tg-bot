const sqlite3 = require('sqlite3').verbose();
const config = require('./config');

class Database {
    constructor() {
        this.db = new sqlite3.Database(config.DB_PATH);
        this.initTables();
    }

    initTables() {
        const usersTable = `
            CREATE TABLE IF NOT EXISTS users (
                chat_id INTEGER PRIMARY KEY,
                city TEXT NOT NULL,
                active INTEGER DEFAULT 1,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `;

        const weatherLogsTable = `
            CREATE TABLE IF NOT EXISTS weather_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                chat_id INTEGER,
                city TEXT,
                temperature REAL,
                rain_probability INTEGER,
                description TEXT,
                checked_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (chat_id) REFERENCES users (chat_id)
            )
        `;

        this.db.serialize(() => {
            this.db.run(usersTable);
            this.db.run(weatherLogsTable);
        });
    }

    addUser(chatId, city) {
        return new Promise((resolve, reject) => {
            const stmt = this.db.prepare("INSERT OR REPLACE INTO users (chat_id, city, active) VALUES (?, ?, 1)");
            stmt.run([chatId, city], function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve(this.lastID);
                }
            });
            stmt.finalize();
        });
    }

    updateUserCity(chatId, city) {
        return new Promise((resolve, reject) => {
            const stmt = this.db.prepare("UPDATE users SET city = ? WHERE chat_id = ?");
            stmt.run([city, chatId], function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve(this.changes);
                }
            });
            stmt.finalize();
        });
    }

    deactivateUser(chatId) {
        return new Promise((resolve, reject) => {
            const stmt = this.db.prepare("UPDATE users SET active = 0 WHERE chat_id = ?");
            stmt.run([chatId], function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve(this.changes);
                }
            });
            stmt.finalize();
        });
    }

    getActiveUsers() {
        return new Promise((resolve, reject) => {
            this.db.all("SELECT * FROM users WHERE active = 1", (err, rows) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(rows);
                }
            });
        });
    }

    logWeatherCheck(chatId, city, temperature, rainProbability, description) {
        return new Promise((resolve, reject) => {
            const stmt = this.db.prepare("INSERT INTO weather_logs (chat_id, city, temperature, rain_probability, description) VALUES (?, ?, ?, ?, ?)");
            stmt.run([chatId, city, temperature, rainProbability, description], function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve(this.lastID);
                }
            });
            stmt.finalize();
        });
    }

    close() {
        this.db.close();
    }
}

module.exports = Database;