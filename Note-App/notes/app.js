// app.js
const stats = document.getElementById("stats");
const notes_conteiner = document.getElementById("content");
const usernameDisplay = document.getElementById("username-display");

let notes = [];

// Проверка авторизации
function checkAuth() {
    const userId = localStorage.getItem('userId');
    if (!userId) {
        window.location.href = '/login.html';
        return false;
    }
    return true;
}

// Выход из системы
function logout() {
    localStorage.removeItem('userId');
    localStorage.removeItem('username');
    window.location.href = '/login.html';
}

// Загрузка заметок
async function loadNotes() {
    if (!checkAuth()) return;
    
    const userId = localStorage.getItem('userId');
    try {
        const res = await fetch("/api/notes", {
            headers: { "userid": userId }
        });
        notes = await res.json();
        if (notes.length === 0) {
            stats.innerHTML = "📭 У вас нет заметок. Создайте свою первую заметку!";
        } else {
            stats.innerHTML = `📊 Всего заметок: ${notes.length}`;
        }
    } catch (error) {
        console.log("Ошибка", error);
        stats.innerHTML = `❌ Ошибка загрузки заметок`;
    }
}

// Добавление заметки
async function addNote() {
    if (!checkAuth()) return;
    
    const title = prompt("📝 Введите название заметки:");
    const content = prompt("📄 Введите содержание заметки:");
    
    if (!title || !content) {
        alert("❌ Заметка не может содержать пустое название или содержание!");
        return;
    }
    
    try {
        const userId = localStorage.getItem('userId');
        const response = await fetch("/api/notes", {
            method: "POST",
            headers: { 
                "Content-Type": "application/json",
                "userid": userId
            },
            body: JSON.stringify({ title, content }),
        });
        
        if (response.ok) {
            alert("✅ Заметка успешно добавлена!");
            await showNotes();
        }
    } catch (error) {
        console.log("ERROR", error.message);
        alert("❌ Ошибка при добавлении заметки");
    }
}

// Показать заметки
async function showNotes() {
    if (!checkAuth()) return;
    
    await loadNotes();
    if (notes.length === 0) {
        notes_conteiner.innerHTML = `
            <div style="text-align: center; padding: 50px;">
                <h2>📭 Пока у вас нет заметок!</h2>
                <p>Нажмите "Добавить заметку", чтобы создать первую</p>
            </div>
        `;
        return;
    }
    
    let html = "<h2>📋 Мои заметки</h2>";
    notes.forEach((note) => {
        html += `
            <div class="note-container">
                <small>📌 [#${note.id}] ${note.date}</small>
                <strong>${escapeHtml(note.title)}</strong>
                <div>${escapeHtml(note.content)}</div>
            </div>
        `;
    });
    notes_conteiner.innerHTML = html;
}

// Удаление заметки
async function deleteNote() {
    if (!checkAuth()) return;
    
    await loadNotes();
    if (notes.length === 0) {
        alert("📭 Пока нечего удалить! Заметок нет!");
        return;
    }
    
    let list = notes.map((note) => `  ${note.id} - ${note.title}`).join("\n");
    const input = prompt(`🗑️ Введите номер заметки для удаления:\n\n${list}\n\n(Введите 0 для отмены)`);

    const id_input = parseInt(input);
    if (!id_input || id_input === 0) {
        return;
    }

    const noteExists = notes.some(note => note.id === id_input);
    if (noteExists) {
        const userId = localStorage.getItem('userId');
        const res = await fetch(`/api/notes/${id_input}`, { 
            method: "DELETE",
            headers: { "userid": userId }
        });
        if (res.ok) {
            alert("✅ Заметка удалена!");
            await showNotes();
        } else {
            alert("❌ Ошибка при удалении");
        }
    } else {
        alert("❌ Заметка с таким номером не найдена!");
    }
}

// Редактирование заметки
async function editNote() {
    if (!checkAuth()) return;
    
    await loadNotes();
    if (notes.length === 0) {
        alert("📭 Пока нечего редактировать! Создайте заметку!");
        return;
    }
    
    let list = notes.map((note) => `  ${note.id} - ${note.title}`).join("\n");
    const input = prompt(`✏️ Введите номер заметки для редактирования:\n\n${list}\n\n(Введите 0 для отмены)`);

    const id_input = parseInt(input);
    if (!id_input || id_input === 0) {
        return;
    }

    const note = notes.find((note) => note.id === id_input);
    if (!note) {
        alert("❌ Заметка не найдена!");
        return;
    }

    const title = prompt("📝 Введите новое название:", note.title);
    const content = prompt("📄 Введите новое содержание:", note.content);
    
    if (!title || !content) {
        alert("❌ Заметка не может содержать пустое название или содержание!");
        return;
    }
    
    try {
        const userId = localStorage.getItem('userId');
        const response = await fetch(`/api/notes/${id_input}`, {
            method: "PUT",
            headers: { 
                "Content-Type": "application/json",
                "userid": userId
            },
            body: JSON.stringify({ title, content }),
        });
        
        if (response.ok) {
            alert("✅ Заметка успешно обновлена!");
            await showNotes();
        }
    } catch (error) {
        console.log("ERROR", error.message);
        alert("❌ Ошибка при редактировании заметки");
    }
}

// Отображение имени пользователя
function displayUsername() {
    const username = localStorage.getItem('username');
    if (username && usernameDisplay) {
        usernameDisplay.textContent = username;
    }
}

// Защита от XSS
function escapeHtml(str) {
    if (!str) return '';
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// Инициализация
if (checkAuth()) {
    displayUsername();
    loadNotes();
}

// Экспорт функций для глобального доступа
window.showNotes = showNotes;
window.addNote = addNote;
window.deleteNote = deleteNote;
window.editNote = editNote;
window.logout = logout;