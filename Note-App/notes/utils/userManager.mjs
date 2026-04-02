import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const usersFilePath = path.join(__dirname, "..", "data", "users.json");

// Гарантируем существование директории data
const dataDir = path.join(__dirname, "..", "data");
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
}

// Загрузка пользователей из файла
export function loadUsers() {
    try {
        if (!fs.existsSync(usersFilePath)) {
            return [];
        }
        const data = fs.readFileSync(usersFilePath, "utf8");
        return JSON.parse(data);
    } catch (error) {
        console.error("Ошибка загрузки пользователей:", error);
        return [];
    }
}

// Сохранение пользователей в файл
export function saveUsers(users) {
    try {
        fs.writeFileSync(usersFilePath, JSON.stringify(users, null, 2), "utf8");
        return true;
    } catch (error) {
        console.error("Ошибка сохранения пользователей:", error);
        return false;
    }
}

// Регистрация нового пользователя
export function registerUser(username, password) {
    const users = loadUsers();
    
    // Проверка существования пользователя
    if (users.find(u => u.username === username)) {
        return { success: false, error: "Пользователь с таким именем уже существует" };
    }
    
    // Проверка длины пароля
    if (password.length < 4) {
        return { success: false, error: "Пароль должен содержать минимум 4 символа" };
    }
    
    // Создание нового пользователя
    const newUser = {
        id: Date.now(),
        username,
        password
    };
    
    users.push(newUser);
    
    if (saveUsers(users)) {
        return { success: true, user: { id: newUser.id, username: newUser.username } };
    }
    
    return { success: false, error: "Ошибка при сохранении пользователя" };
}

// Вход пользователя
export function loginUser(username, password) {
    const users = loadUsers();
    const user = users.find(u => u.username === username && u.password === password);
    
    if (user) {
        return { success: true, user: { id: user.id, username: user.username } };
    }
    
    return { success: false, error: "Неверное имя пользователя или пароль" };
}

// Получение пользователя по ID
export function getUserById(userId) {
    const users = loadUsers();
    return users.find(u => u.id === userId);
}