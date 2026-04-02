// index.js (обновленная версия с поддержкой пользователей)
import readline from "readline";
import Decorator from "./utils/decorator.js";
import * as fileManager from "./utils/fileManager.mjs";
import * as userManager from "./utils/userManager.mjs";

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
});

let currentUser = null;
let notes = [];

const question = async (query) => {
    return new Promise((resolve) => {
        rl.question(query, resolve);
    });
};

const showAuthMenu = async () => {
    Decorator.drawLine(50, 1);
    console.log("Добро пожаловать в Менеджер заметок!");
    Decorator.drawLine(50, 1);
    console.log("1. Вход");
    console.log("2. Регистрация");
    console.log("3. Выход");
    Decorator.drawLine(50);
    
    const choice = await question("Выберите пункт: ");
    
    switch(choice) {
        case "1":
            await login();
            break;
        case "2":
            await register();
            break;
        case "3":
            console.log("До свидания!");
            rl.close();
            break;
        default:
            console.log("Неверный выбор!");
            await showAuthMenu();
    }
};

const login = async () => {
    const username = await question("Имя пользователя: ");
    const password = await question("Пароль: ");
    
    const result = await userManager.loginUser(username, password);
    if (result.success) {
        currentUser = result.user;
        console.log(`Добро пожаловать, ${currentUser.username}!`);
        await showMainMenu();
    } else {
        console.log(result.error);
        await showAuthMenu();
    }
};

const register = async () => {
    const username = await question("Имя пользователя: ");
    const password = await question("Пароль (мин. 4 символа): ");
    
    const result = await userManager.registerUser(username, password);
    if (result.success) {
        console.log("Регистрация успешна! Теперь вы можете войти.");
    } else {
        console.log(result.error);
    }
    await showAuthMenu();
};

const loadUserNotes = () => {
    notes = fileManager.getUserNotes(currentUser.id);
};

const addNote = async () => {
    const title = await question("Введите заголовок: ");
    const content = await question("Напишите текст заметки: ");
    
    fileManager.createNote(currentUser.id, title, content);
    console.log(`✅ Заметка "${title}" сохранена!`);
    await showMainMenu();
};

const showNotes = async () => {
    loadUserNotes();
    if (notes.length === 0) {
        console.log("📭 У вас пока нет заметок!");
    } else {
        Decorator.showFormatAllNotes(notes);
    }
    await showMainMenu();
};

const deleteNote = async () => {
    loadUserNotes();
    if (notes.length === 0) {
        console.log("📭 У вас пока нет заметок!");
        await showMainMenu();
        return;
    }
    
    notes.forEach((note) => {
        console.log(`\n * [${note.id}] * ${note.title} *`);
    });
    
    const choice = await question("Введите номер заметки для удаления или 0 для отмены: ");
    let num = parseInt(choice);
    
    if (num === 0) {
        await showMainMenu();
    } else if (num > 0 && num <= notes.length) {
        fileManager.deleteNote(currentUser.id, num);
        console.log(`✅ Заметка удалена!`);
    } else {
        console.log("❌ Нет подходящей заметки!");
    }
    await showMainMenu();
};

const showMainMenu = async () => {
    loadUserNotes();
    console.log(`\n📊 Статистика: ${notes.length} заметок\n`);
    Decorator.presentMenu();
    
    const choice = await question("Выберите пункт от 1 до 4: ");
    try {
        switch (choice) {
            case "1":
                await addNote();
                break;
            case "2":
                await showNotes();
                break;
            case "3":
                await deleteNote();
                break;
            case "4":
                console.log("Выход из аккаунта...");
                currentUser = null;
                await showAuthMenu();
                break;
            default:
                console.log("Нет такого пункта!");
                await showMainMenu();
        }
    } catch (e) {
        console.log("Ошибка! Закрытие приложения!");
        rl.close();
    }
};

// Запуск приложения
showAuthMenu();