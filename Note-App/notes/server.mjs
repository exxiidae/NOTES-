import http from "http";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import * as userManager from "./utils/userManager.mjs";
import * as fileManager from "./utils/fileManager.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

const MIME_TYPES = {
    ".html": "text/html",
    ".js": "application/javascript",
    ".css": "text/css",
    ".json": "application/json",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".gif": "image/gif",
    ".svg": "image/svg+xml",
    ".ico": "image/x-icon"
};

// Парсинг тела запроса
function parseBody(req) {
    return new Promise((resolve, reject) => {
        let body = "";
        req.on("data", chunk => {
            body += chunk.toString();
        });
        req.on("end", () => {
            try {
                resolve(body ? JSON.parse(body) : {});
            } catch (error) {
                reject(error);
            }
        });
        req.on("error", reject);
    });
}

// Получение параметров из URL
function getUrlParams(url) {
    const urlParts = url.split("?");
    const pathname = urlParts[0];
    const params = {};
    
    if (urlParts[1]) {
        urlParts[1].split("&").forEach(param => {
            const [key, value] = param.split("=");
            params[key] = decodeURIComponent(value || "");
        });
    }
    
    return { pathname, params };
}

// Обработка статических файлов
async function serveStaticFile(req, res, filepath) {
    const ext = path.extname(filepath);
    const contentType = MIME_TYPES[ext] || "application/octet-stream";
    
    try {
        const content = await fs.promises.readFile(filepath);
        res.writeHead(200, { "Content-Type": contentType });
        res.end(content);
        return true;
    } catch (error) {
        return false;
    }
}

const server = http.createServer(async (req, res) => {
    const { pathname, params } = getUrlParams(req.url);
    
    // CORS headers
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, userId");
    
    if (req.method === "OPTIONS") {
        res.writeHead(200);
        res.end();
        return;
    }
    
    // Регистрация
    if (pathname === "/api/register" && req.method === "POST") {
        try {
            const body = await parseBody(req);
            const result = await userManager.registerUser(body.username, body.password);
            res.writeHead(200, { "Content-Type": "application/json" });
            res.end(JSON.stringify(result));
        } catch (error) {
            res.writeHead(500, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ success: false, error: "Ошибка сервера" }));
        }
        return;
    }
    
    // Вход
    if (pathname === "/api/login" && req.method === "POST") {
        try {
            const body = await parseBody(req);
            const result = await userManager.loginUser(body.username, body.password);
            res.writeHead(200, { "Content-Type": "application/json" });
            res.end(JSON.stringify(result));
        } catch (error) {
            res.writeHead(500, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ success: false, error: "Ошибка сервера" }));
        }
        return;
    }
    
    // Получение заметок пользователя
    if (pathname === "/api/notes" && req.method === "GET") {
        const userId = parseInt(req.headers.userid);
        if (!userId) {
            res.writeHead(401, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ error: "Не авторизован" }));
            return;
        }
        
        const notes = fileManager.getUserNotes(userId);
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify(notes));
        return;
    }
    
    // Создание заметки
    if (pathname === "/api/notes" && req.method === "POST") {
        const userId = parseInt(req.headers.userid);
        if (!userId) {
            res.writeHead(401, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ error: "Не авторизован" }));
            return;
        }
        
        try {
            const body = await parseBody(req);
            const result = fileManager.createNote(userId, body.title, body.content);
            res.writeHead(200, { "Content-Type": "application/json" });
            res.end(JSON.stringify(result));
        } catch (error) {
            res.writeHead(500, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ error: "Ошибка сервера" }));
        }
        return;
    }
    
    // Удаление заметки
    if (pathname.startsWith("/api/notes/") && req.method === "DELETE") {
        const noteId = parseInt(pathname.split("/").pop());
        const userId = parseInt(req.headers.userid);
        
        if (!userId) {
            res.writeHead(401, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ error: "Не авторизован" }));
            return;
        }
        
        const result = fileManager.deleteNote(userId, noteId);
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify(result));
        return;
    }
    
    // Обновление заметки
    if (pathname.startsWith("/api/notes/") && req.method === "PUT") {
        const noteId = parseInt(pathname.split("/").pop());
        const userId = parseInt(req.headers.userid);
        
        if (!userId) {
            res.writeHead(401, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ error: "Не авторизован" }));
            return;
        }
        
        try {
            const body = await parseBody(req);
            const result = fileManager.updateNote(userId, noteId, body.title, body.content);
            res.writeHead(200, { "Content-Type": "application/json" });
            res.end(JSON.stringify(result));
        } catch (error) {
            res.writeHead(500, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ error: "Ошибка сервера" }));
        }
        return;
    }
    
    // Статические файлы
    let filePath = pathname === "/" ? "/index.html" : pathname;
    filePath = path.join(__dirname, filePath);
    
    // Проверка безопасности - не выходить за пределы директории
    if (!filePath.startsWith(__dirname)) {
        res.writeHead(403);
        res.end("Forbidden");
        return;
    }
    
    const served = await serveStaticFile(req, res, filePath);
    if (!served) {
        res.writeHead(404, { "Content-Type": "text/html" });
        res.end("<h1>404 - Страница не найдена</h1>");
    }
});

server.listen(PORT, () => {
    console.log(`Сервер запущен на http://localhost:${PORT}`);
    console.log(`Для входа откройте http://localhost:${PORT}/login.html`);
});