import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const notesFilePath = path.join(__dirname, "..", "data", "notes.json");

// Гарантируем существование директории data
const dataDir = path.join(__dirname, "..", "data");
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
}

// Загрузка всех заметок
function loadNotes() {
    try {
        if (!fs.existsSync(notesFilePath)) {
            return [];
        }
        const data = fs.readFileSync(notesFilePath, "utf8");
        return JSON.parse(data);
    } catch (error) {
        console.error("Ошибка загрузки заметок:", error);
        return [];
    }
}

// Сохранение заметок
function saveNotes(notes) {
    try {
        fs.writeFileSync(notesFilePath, JSON.stringify(notes, null, 2), "utf8");
        return true;
    } catch (error) {
        console.error("Ошибка сохранения заметок:", error);
        return false;
    }
}

// Получение заметок конкретного пользователя
export function getUserNotes(userId) {
    const notes = loadNotes();
    const userNotes = notes.filter(note => note.owner_id === userId);
    
    // Сортируем по id
    userNotes.sort((a, b) => a.id - b.id);
    return userNotes;
}

// Создание новой заметки
export function createNote(userId, title, content) {
    const notes = loadNotes();
    const userNotes = notes.filter(note => note.owner_id === userId);
    
    // Генерация ID для заметок пользователя
    let maxId = 0;
    userNotes.forEach(note => {
        if (note.id > maxId) maxId = note.id;
    });
    const newId = maxId + 1;
    
    const newNote = {
        id: newId,
        owner_id: userId,
        title,
        content,
        date: new Date().toLocaleString()
    };
    
    notes.push(newNote);
    
    if (saveNotes(notes)) {
        return { success: true, note: newNote };
    }
    
    return { success: false, error: "Ошибка при сохранении заметки" };
}

// Обновление заметки
export function updateNote(userId, noteId, title, content) {
    const notes = loadNotes();
    const noteIndex = notes.findIndex(note => note.id === noteId && note.owner_id === userId);
    
    if (noteIndex === -1) {
        return { success: false, error: "Заметка не найдена или доступ запрещен" };
    }
    
    notes[noteIndex] = {
        ...notes[noteIndex],
        title,
        content,
        date: new Date().toLocaleString() + " (изменено)"
    };
    
    if (saveNotes(notes)) {
        return { success: true, note: notes[noteIndex] };
    }
    
    return { success: false, error: "Ошибка при обновлении заметки" };
}

// Удаление заметки
export function deleteNote(userId, noteId) {
    const notes = loadNotes();
    const noteIndex = notes.findIndex(note => note.id === noteId && note.owner_id === userId);
    
    if (noteIndex === -1) {
        return { success: false, error: "Заметка не найдена или доступ запрещен" };
    }
    
    notes.splice(noteIndex, 1);
    
    if (saveNotes(notes)) {
        // Переиндексация ID оставшихся заметок пользователя
        reindexUserNotes(userId);
        return { success: true };
    }
    
    return { success: false, error: "Ошибка при удалении заметки" };
}

// Переиндексация ID заметок пользователя
function reindexUserNotes(userId) {
    const notes = loadNotes();
    const userNotes = notes.filter(note => note.owner_id === userId);
    const otherNotes = notes.filter(note => note.owner_id !== userId);
    
    userNotes.sort((a, b) => a.id - b.id);
    
    let newId = 1;
    const reindexedUserNotes = userNotes.map(note => ({
        ...note,
        id: newId++
    }));
    
    const newNotes = [...otherNotes, ...reindexedUserNotes];
    saveNotes(newNotes);
}