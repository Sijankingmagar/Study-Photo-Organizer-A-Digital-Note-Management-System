// Application State
const state = {
    currentView: 'subjects',
    currentSubject: null,
    currentChapter: null,
    currentNote: null,
    data: JSON.parse(localStorage.getItem('studyData')) || { subjects: [] }
};

// Migrate old data
function migrateData() {
    state.data.subjects.forEach(subject => {
        subject.chapters.forEach(chapter => {
            if (!chapter.notes) {
                chapter.notes = [];
            }
        });
    });
    saveData();
}

// Save data to localStorage
function saveData() {
    localStorage.setItem('studyData', JSON.stringify(state.data));
}

// Auto-save with debounce
let saveTimeout;
function autoSave() {
    clearTimeout(saveTimeout);
    saveTimeout = setTimeout(() => {
        saveData();
    }, 500);
}

// Render Functions
function renderSubjects() {
    state.currentView = 'subjects';
    state.currentSubject = null;
    state.currentChapter = null;
    document.getElementById('headerTitle').textContent = 'Study Photo Organizer';
    document.getElementById('backBtn').style.display = 'none';

    const content = document.getElementById('content');
    
    if (state.data.subjects.length === 0) {
        content.innerHTML = `
            <button class="add-btn" onclick="openModal('subject')">+ Add Subject</button>
            <div class="empty-state">
                <span>📚</span>
                <h3>No Subjects Yet</h3>
                <p>Start by adding your first subject</p>
            </div>
        `;
        return;
    }

    let html = `<button class="add-btn" onclick="openModal('subject')">+ Add Subject</button>`;
    html += `<div class="item-list">`;
    
    state.data.subjects.forEach((subject, index) => {
        const chapterCount = subject.chapters.length;
        const noteCount = subject.chapters.reduce((sum, ch) => sum + (ch.notes ? ch.notes.length : 0), 0);
        html += `
            <div class="item-card" onclick="viewSubject(${index})">
                <div class="item-info">
                    <h3>📚 ${subject.name}</h3>
                    <p>${chapterCount} chapters • ${noteCount} notes</p>
                </div>
                <button class="delete-btn" onclick="deleteSubject(event, ${index})">Delete</button>
            </div>
        `;
    });
    
    html += `</div>`;
    content.innerHTML = html;
}

function renderChapters() {
    state.currentView = 'chapters';
    const subject = state.data.subjects[state.currentSubject];
    document.getElementById('headerTitle').textContent = subject.name;
    document.getElementById('backBtn').style.display = 'block';

    const content = document.getElementById('content');
    
    if (subject.chapters.length === 0) {
        content.innerHTML = `
            <button class="add-btn" onclick="openModal('chapter')">+ Add Chapter</button>
            <div class="empty-state">
                <span>📖</span>
                <h3>No Chapters Yet</h3>
                <p>Add chapters to organize your notes</p>
            </div>
        `;
        return;
    }

    let html = `<button class="add-btn" onclick="openModal('chapter')">+ Add Chapter</button>`;
    html += `<div class="item-list">`;
    
    subject.chapters.forEach((chapter, index) => {
        const noteCount = chapter.notes ? chapter.notes.length : 0;
        html += `
            <div class="item-card" onclick="viewChapter(${index})">
                <div class="item-info">
                    <h3>📖 ${chapter.name}</h3>
                    <p>${noteCount} notes</p>
                </div>
                <button class="delete-btn" onclick="deleteChapter(event, ${index})">Delete</button>
            </div>
        `;
    });
    
    html += `</div>`;
    content.innerHTML = html;
}

function renderNotes() {
    state.currentView = 'notes';
    const chapter = state.data.subjects[state.currentSubject].chapters[state.currentChapter];
    document.getElementById('headerTitle').textContent = chapter.name;
    document.getElementById('backBtn').style.display = 'block';

    const content = document.getElementById('content');
    
    if (!chapter.notes || chapter.notes.length === 0) {
        content.innerHTML = `
            <button class="add-note-btn" onclick="addNote()">
                <span>📝</span> Create First Note
            </button>
            <div class="empty-state">
                <span>📄</span>
                <h3>No Notes Yet</h3>
                <p>Create notes with mixed text and photos</p>
            </div>
        `;
        return;
    }

    let html = '';
    
    chapter.notes.forEach((note, noteIndex) => {
        html += `
            <div class="note-page">
                <div class="note-header">
                    <div class="note-title">
                        <input 
                            type="text" 
                            value="${note.title || ''}" 
                            placeholder="Note Title (optional)..."
                            onchange="updateNoteTitle(${noteIndex}, this.value)"
                        >
                    </div>
                    <button class="delete-note-btn" onclick="deleteNote(${noteIndex})">×</button>
                </div>
                
                <div class="note-blocks" id="blocks-${noteIndex}">
        `;
        
        // Render all blocks
        if (note.blocks && note.blocks.length > 0) {
            note.blocks.forEach((block, blockIndex) => {
                if (block.type === 'text') {
                    html += `
                        <div class="content-block text-block">
                            <textarea 
                                placeholder="Write something..."
                                onchange="updateBlockText(${noteIndex}, ${blockIndex}, this.value)"
                            >${block.content || ''}</textarea>
                            <button class="delete-block-btn" onclick="deleteBlock(${noteIndex}, ${blockIndex})">×</button>
                        </div>
                    `;
                } else if (block.type === 'photo') {
                    html += `
                        <div class="content-block photo-block">
                            <img src="${block.content}" alt="Photo" onclick="viewFullscreen('${block.content}')">
                            <button class="delete-block-btn" onclick="deleteBlock(${noteIndex}, ${blockIndex})">×</button>
                        </div>
                    `;
                }
            });
        }
        
        html += `
                </div>
                
                <div class="add-block-buttons">
                    <button class="add-block-btn" onclick="addTextBlock(${noteIndex})">
                        <span>✏️</span> Add Text
                    </button>
                    <label class="add-block-btn" onclick="setCurrentNote(${noteIndex})">
                        <span>📁</span> Add Photo
                        <input type="file" id="file-${noteIndex}" accept="image/*" multiple style="display:none" onchange="addPhotoBlocks(${noteIndex}, event)">
                    </label>
                    <label class="add-block-btn" onclick="setCurrentNote(${noteIndex})">
                        <span>📷</span> Camera
                        <input type="file" id="camera-${noteIndex}" accept="image/*" capture="environment" multiple style="display:none" onchange="addPhotoBlocks(${noteIndex}, event)">
                    </label>
                </div>
            </div>
        `;
    });
    
    html += `
        <button class="add-note-btn" onclick="addNote()">
            <span>📝</span> Add New Note
        </button>
    `;
    
    content.innerHTML = html;
}

// Navigation
function viewSubject(index) {
    state.currentSubject = index;
    renderChapters();
}

function viewChapter(index) {
    state.currentChapter = index;
    renderNotes();
}

// Modal Functions
function openModal(type) {
    const modal = document.getElementById('modal');
    const title = document.getElementById('modalTitle');
    const input = document.getElementById('modalInput');
    
    if (type === 'subject') {
        title.textContent = 'Add Subject';
        input.placeholder = 'e.g., Mathematics, Science';
    } else if (type === 'chapter') {
        title.textContent = 'Add Chapter';
        input.placeholder = 'e.g., Chapter 1 - Algebra';
    }
    
    input.value = '';
    modal.classList.add('active');
    input.focus();
}

function closeModal() {
    document.getElementById('modal').classList.remove('active');
}

function saveItem() {
    const input = document.getElementById('modalInput');
    const name = input.value.trim();
    
    if (!name) {
        alert('Please enter a name');
        return;
    }

    if (state.currentView === 'subjects') {
        state.data.subjects.push({ name, chapters: [] });
    } else if (state.currentView === 'chapters') {
        state.data.subjects[state.currentSubject].chapters.push({ 
            name, 
            notes: []
        });
    }

    saveData();
    closeModal();
    
    if (state.currentView === 'subjects') {
        renderSubjects();
    } else if (state.currentView === 'chapters') {
        renderChapters();
    }
}

// Delete Functions
function deleteSubject(event, index) {
    event.stopPropagation();
    if (confirm('Delete this subject and all its chapters?')) {
        state.data.subjects.splice(index, 1);
        saveData();
        renderSubjects();
    }
}

function deleteChapter(event, index) {
    event.stopPropagation();
    if (confirm('Delete this chapter and all its notes?')) {
        state.data.subjects[state.currentSubject].chapters.splice(index, 1);
        saveData();
        renderChapters();
    }
}

// Note Functions
function addNote() {
    const chapter = state.data.subjects[state.currentSubject].chapters[state.currentChapter];
    
    if (!chapter.notes) {
        chapter.notes = [];
    }
    
    chapter.notes.push({
        title: '',
        blocks: []
    });
    
    saveData();
    renderNotes();
}

function deleteNote(noteIndex) {
    if (confirm('Delete this entire note?')) {
        const chapter = state.data.subjects[state.currentSubject].chapters[state.currentChapter];
        chapter.notes.splice(noteIndex, 1);
        saveData();
        renderNotes();
    }
}

function updateNoteTitle(noteIndex, value) {
    const chapter = state.data.subjects[state.currentSubject].chapters[state.currentChapter];
    chapter.notes[noteIndex].title = value;
    autoSave();
}

// Block Functions
function addTextBlock(noteIndex) {
    const chapter = state.data.subjects[state.currentSubject].chapters[state.currentChapter];
    const note = chapter.notes[noteIndex];
    
    if (!note.blocks) {
        note.blocks = [];
    }
    
    note.blocks.push({
        type: 'text',
        content: ''
    });
    
    saveData();
    renderNotes();
    
    // Focus on new textarea
    setTimeout(() => {
        const textareas = document.querySelectorAll(`#blocks-${noteIndex} textarea`);
        if (textareas.length > 0) {
            textareas[textareas.length - 1].focus();
        }
    }, 100);
}

function setCurrentNote(noteIndex) {
    state.currentNote = noteIndex;
}

function addPhotoBlocks(noteIndex, event) {
    const files = event.target.files;
    if (!files.length) return;

    const chapter = state.data.subjects[state.currentSubject].chapters[state.currentChapter];
    const note = chapter.notes[noteIndex];
    
    if (!note.blocks) {
        note.blocks = [];
    }
    
    Array.from(files).forEach(file => {
        const reader = new FileReader();
        reader.onload = (e) => {
            note.blocks.push({
                type: 'photo',
                content: e.target.result
            });
            saveData();
            renderNotes();
        };
        reader.readAsDataURL(file);
    });

    event.target.value = '';
}

function updateBlockText(noteIndex, blockIndex, value) {
    const chapter = state.data.subjects[state.currentSubject].chapters[state.currentChapter];
    chapter.notes[noteIndex].blocks[blockIndex].content = value;
    autoSave();
}

function deleteBlock(noteIndex, blockIndex) {
    const chapter = state.data.subjects[state.currentSubject].chapters[state.currentChapter];
    chapter.notes[noteIndex].blocks.splice(blockIndex, 1);
    saveData();
    renderNotes();
}

// Fullscreen
function viewFullscreen(src) {
    document.getElementById('fullscreenImage').src = src;
    document.getElementById('fullscreenModal').classList.add('active');
}

function closeFullscreen() {
    document.getElementById('fullscreenModal').classList.remove('active');
}

// Event Listeners
document.getElementById('backBtn').addEventListener('click', () => {
    if (state.currentView === 'notes') {
        renderChapters();
    } else if (state.currentView === 'chapters') {
        renderSubjects();
    }
});

document.getElementById('modalInput').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') saveItem();
});

document.getElementById('fullscreenModal').addEventListener('click', (e) => {
    if (e.target.id === 'fullscreenModal') closeFullscreen();
});

// Initialize
migrateData();
renderSubjects();