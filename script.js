const STORAGE_KEY = 'pro-notes-v1';

let state = {
    notes: [],
    view: 'grid',
    filter: 'all',
    theme: 'light',
    editing: null,
    query: '',
    sort: 'newest',
    sidebarCollapsed: false,
};

/* -------------------- Storage -------------------- */
function load() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            state = { ...state, ...parsed };
        }
    } catch (err) {
        console.error("Error loading from localStorage:", err);
    }

    // Apply theme & sidebar state
    document.body.classList.toggle('light', state.theme === 'light');
    document.body.classList.toggle('dark', state.theme !== 'light');
    document.querySelector('.sidebar').classList.toggle('collapsed', state.sidebarCollapsed);
}

function save() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
        console.error("Error saving to localStorage:", err);
    }
}

/* -------------------- DOM Refs -------------------- */
const notesWrap = document.getElementById('notesWrap');
const emptyState = document.getElementById('emptyState');
const fab = document.getElementById('fab');
const modal = document.getElementById('modal');
const titleInput = document.getElementById('titleInput');
const descInput = document.getElementById('descInput');
const tagInput = document.getElementById('tagInput');
const favInput = document.getElementById('favInput');
const saveBtn = document.getElementById('saveBtn');
const cancelBtn = document.getElementById('cancelBtn');
const deleteBtn = document.getElementById('deleteBtn');
const viewToggle = document.getElementById('viewToggle');
const sortSelect = document.getElementById('sortSelect');
const searchInput = document.getElementById('searchInput');
const searchClear = document.getElementById('searchClear');
const themeBtn = document.getElementById('themeBtn');
const sideItems = document.querySelectorAll('.side-item');
const hamburgerBtn = document.getElementById('hamburgerBtn');
const collapseBtn = document.getElementById('collapseBtn');

/* -------------------- Helpers -------------------- */
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

function openModal(editId = null) {
    state.editing = editId;
    document.getElementById('sheetTitle').textContent = editId ? 'Edit Note' : 'New Note';
    deleteBtn.style.display = editId ? '' : 'none';

    if (editId) {
        const n = state.notes.find(x => x.id === editId);
        if (!n) return;
        titleInput.value = n.title;
        descInput.value = n.desc;
        tagInput.value = n.tag;
        favInput.checked = !!n.favorite;
    } else {
        titleInput.value = '';
        descInput.value = '';
        tagInput.value = 'work';
        favInput.checked = false;
    }

    modal.classList.add('show');
    modal.setAttribute('aria-hidden', 'false');
    titleInput.focus();
}

function closeModal() {
    modal.classList.remove('show');
    modal.setAttribute('aria-hidden', 'true');
    state.editing = null;
}

function fmtDate(ts) {
    return new Date(ts).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
}

/* -------------------- CRUD -------------------- */
function createNote({ title, desc, tag, favorite }) {
    state.notes.unshift({
        id: uid(),
        title,
        desc,
        tag,
        favorite: !!favorite,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        trashed: false,
    });
    save();
    render();
}

function updateNote(id, patch) {
    const n = state.notes.find(n => n.id === id);
    if (!n) return;
    Object.assign(n, patch, { updatedAt: Date.now() });
    save();
    render();
}

function softDelete(id) {
    updateNote(id, { trashed: true });
}

function restore(id) {
    updateNote(id, { trashed: false });
}

function hardDelete(id) {
    state.notes = state.notes.filter(n => n.id !== id);
    save();
    render();
}

/* -------------------- Render -------------------- */
function filteredNotes() {
    let list = [...state.notes];
    if (state.filter === 'favorites') list = list.filter(n => n.favorite && !n.trashed);
    else if (state.filter === 'trash') list = list.filter(n => n.trashed);
    else if (['work', 'study', 'personal'].includes(state.filter)) list = list.filter(n => n.tag === state.filter && !n.trashed);
    else list = list.filter(n => !n.trashed);

    const q = state.query.trim().toLowerCase();
    if (q) list = list.filter(n => (n.title + n.desc + n.tag).toLowerCase().includes(q));

    if (state.sort === 'newest') list.sort((a, b) => b.updatedAt - a.updatedAt);
    if (state.sort === 'oldest') list.sort((a, b) => a.updatedAt - b.updatedAt);
    if (state.sort === 'title') list.sort((a, b) => a.title.localeCompare(b.title));

    return list;
}

function render() {
    notesWrap.className = state.view === 'grid' ? 'grid' : 'list';
    const list = filteredNotes();
    notesWrap.innerHTML = '';
    emptyState.style.display = list.length === 0 ? '' : 'none';

    list.forEach(n => {
        const card = document.createElement('article');
        card.className = 'card' + (state.view === 'list' ? ' list' : '');

        const title = document.createElement('h3');
        title.textContent = n.title || '(Untitled)';

        const meta = document.createElement('div');
        meta.className = 'meta';
        const tagSpan = document.createElement('span');
        tagSpan.className = 'tag';
        tagSpan.textContent = '#' + n.tag;
        const updatedSpan = document.createElement('span');
        updatedSpan.className = 'updated';
        updatedSpan.textContent = 'Updated ' + fmtDate(n.updatedAt);
        meta.appendChild(tagSpan);
        meta.appendChild(updatedSpan);

        const desc = document.createElement('p');
        desc.textContent = n.desc;

        const actions = document.createElement('div');
        actions.className = 'card-actions';

        const favBtn = document.createElement('button');
        favBtn.className = 'chipFav';
        favBtn.innerText = n.favorite ? 'Unfavorite ★' : 'Favorite ☆';
        favBtn.onclick = () => updateNote(n.id, { favorite: !n.favorite });

        const editBtn = document.createElement('button');
        editBtn.className = 'chipEdit';
        editBtn.textContent = 'Edit ✏️';
        editBtn.onclick = () => openModal(n.id);

        const delBtn = document.createElement('button');
        delBtn.className = 'chipDanger';
        delBtn.textContent = 'Delete 🗑️';
        delBtn.onclick = () => softDelete(n.id);

        const restoreBtn = document.createElement('button');
        restoreBtn.className = 'chip warn';
        restoreBtn.textContent = 'Restore ↩';
        restoreBtn.onclick = () => restore(n.id);

        const hardBtn = document.createElement('button');
        hardBtn.className = 'chip danger';
        hardBtn.textContent = 'Permanent Delete ❌';
        hardBtn.onclick = () => {
            if (confirm('Permanently delete this note?')) hardDelete(n.id);
        };

        actions.appendChild(favBtn);
        if (!n.trashed) {
            actions.appendChild(editBtn);
            actions.appendChild(delBtn);
        } else {
            actions.appendChild(restoreBtn);
            actions.appendChild(hardBtn);
        }

        card.appendChild(title);
        card.appendChild(meta);
        card.appendChild(desc);
        card.appendChild(actions);
        notesWrap.appendChild(card);
    });
}

/* -------------------- Events -------------------- */
fab.addEventListener('click', () => openModal());
cancelBtn.addEventListener('click', closeModal);

modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
});

saveBtn.addEventListener('click', () => {
    const payload = {
        title: titleInput.value.trim(),
        desc: descInput.value.trim(),
        tag: tagInput.value,
        favorite: favInput.checked,
    };
    if (!payload.title && !payload.desc) {
        alert('Please add a title or description.');
        return;
    }
    if (state.editing) updateNote(state.editing, payload);
    else createNote(payload);
    closeModal();
});

deleteBtn.addEventListener('click', () => {
    if (state.editing) {
        softDelete(state.editing);
        closeModal();
    }
});

viewToggle.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    state.view = btn.dataset.view;
    save();
    viewToggle.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.view === state.view));
    render();
});

sortSelect.addEventListener('change', () => {
    state.sort = sortSelect.value;
    save();
    render();
});

searchInput.addEventListener('input', () => {
    state.query = searchInput.value;
    searchClear.classList.toggle('show', state.query.length > 0);
    render();
});

searchClear.addEventListener('click', () => {
    searchInput.value = '';
    state.query = '';
    searchClear.classList.remove('show');
    render();
});

themeBtn.addEventListener('click', () => {
    state.theme = state.theme === 'light' ? 'dark' : 'light';
    document.body.classList.toggle('light', state.theme === 'light');
    document.body.classList.toggle('dark', state.theme !== 'light');
    save();
});

hamburgerBtn.addEventListener('click', () => {
    document.querySelector('.sidebar').classList.toggle('show');
});

collapseBtn.addEventListener('click', () => {
    state.sidebarCollapsed = !state.sidebarCollapsed;
    document.querySelector('.sidebar').classList.toggle('collapsed', state.sidebarCollapsed);
    save();
});

sideItems.forEach(item => {
    item.addEventListener('click', () => {
        sideItems.forEach(i => i.classList.remove('active'));
        item.classList.add('active');
        state.filter = item.dataset.filter;
        save();
        render();
        if (window.innerWidth <= 768) {
            document.querySelector('.sidebar').classList.remove('show');
        }
    });
});

/* -------------------- Keyboard Shortcuts -------------------- */
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('show')) closeModal();
    if ((e.ctrlKey || e.metaKey) && e.key === '/' && !modal.classList.contains('show')) {
        searchInput.focus();
        e.preventDefault();
    }
});

/* -------------------- Boot -------------------- */
load();
render();
