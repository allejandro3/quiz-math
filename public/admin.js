// Admin Panel JavaScript
(function () {
    // Verificar autenticación
    const adminId = localStorage.getItem('adminId');
    if (!adminId) {
        window.location.href = 'admin-login.html';
        return;
    }

    document.getElementById('admin-username').textContent = `Admin: ${localStorage.getItem('adminUsername')}`;

    let currentTab = 'zonas';
    let currentEntity = null;
    let currentId = null;
    let zonasData = [];

    // Cargar datos iniciales
    loadZonas();
    loadDesafios();
    loadLogros();

    // Cambiar pestaña
    window.switchTab = (tab) => {
        currentTab = tab;
        document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        document.querySelector(`[onclick="switchTab('${tab}')"]`).classList.add('active');
        document.getElementById(`tab-${tab}`).classList.add('active');
    };

    // Logout
    window.logout = () => {
        localStorage.removeItem('adminId');
        localStorage.removeItem('adminUsername');
        window.location.href = 'admin-login.html';
    };

    // === ZONAS ===
    async function loadZonas() {
        const res = await fetch('/api/admin/zonas');
        zonasData = await res.json();
        const tbody = document.querySelector('#table-zonas tbody');
        tbody.innerHTML = zonasData.map(z => `
            <tr>
                <td>${z.id_zona}</td>
                <td>${z.nombre}</td>
                <td>${z.descripcion}</td>
                <td>${z.requisito_puntos}</td>
                <td>
                    <button class="btn-small btn-edit" onclick="editZona(${z.id_zona})">Editar</button>
                    <button class="btn-small btn-delete" onclick="deleteZona(${z.id_zona})">Eliminar</button>
                </td>
            </tr>
        `).join('');
    }

    window.editZona = (id) => {
        const zona = zonasData.find(z => z.id_zona === id);
        openModal('zona', zona);
    };

    window.deleteZona = async (id) => {
        if (!confirm('¿Eliminar esta zona y todos sus desafíos?')) return;
        await fetch(`/api/admin/zonas/${id}`, { method: 'DELETE' });
        loadZonas();
        loadDesafios();
    };

    // === DESAFÍOS ===
    async function loadDesafios() {
        const res = await fetch('/api/admin/desafios');
        const desafios = await res.json();
        const tbody = document.querySelector('#table-desafios tbody');
        tbody.innerHTML = desafios.map(d => `
            <tr>
                <td>${d.id_desafio}</td>
                <td>${d.zona_nombre || d.id_zona}</td>
                <td>${d.enunciado.substring(0, 50)}...</td>
                <td>${d.respuesta_correcta}</td>
                <td>${d.puntos}</td>
                <td>
                    <button class="btn-small btn-edit" onclick="editDesafio(${d.id_desafio}, ${JSON.stringify(d).replace(/"/g, '&quot;')})">Editar</button>
                    <button class="btn-small btn-delete" onclick="deleteDesafio(${d.id_desafio})">Eliminar</button>
                </td>
            </tr>
        `).join('');
    }

    window.editDesafio = (id, data) => {
        openModal('desafio', typeof data === 'string' ? JSON.parse(data.replace(/&quot;/g, '"')) : data);
    };

    window.deleteDesafio = async (id) => {
        if (!confirm('¿Eliminar este desafío?')) return;
        await fetch(`/api/admin/desafios/${id}`, { method: 'DELETE' });
        loadDesafios();
    };

    // === LOGROS ===
    async function loadLogros() {
        const res = await fetch('/api/admin/logros');
        const logros = await res.json();
        const tbody = document.querySelector('#table-logros tbody');
        tbody.innerHTML = logros.map(l => `
            <tr>
                <td>${l.id_logro}</td>
                <td>${l.nombre}</td>
                <td>${l.descripcion}</td>
                <td>${l.puntos_requeridos}</td>
                <td>
                    <button class="btn-small btn-edit" onclick="editLogro(${l.id_logro}, ${JSON.stringify(l).replace(/"/g, '&quot;')})">Editar</button>
                    <button class="btn-small btn-delete" onclick="deleteLogro(${l.id_logro})">Eliminar</button>
                </td>
            </tr>
        `).join('');
    }

    window.editLogro = (id, data) => {
        openModal('logro', typeof data === 'string' ? JSON.parse(data.replace(/&quot;/g, '"')) : data);
    };

    window.deleteLogro = async (id) => {
        if (!confirm('¿Eliminar este logro?')) return;
        await fetch(`/api/admin/logros/${id}`, { method: 'DELETE' });
        loadLogros();
    };

    // === MODAL ===
    window.openModal = (entity, data = null) => {
        currentEntity = entity;
        currentId = data ? (data.id_zona || data.id_desafio || data.id_logro) : null;

        const modal = document.getElementById('modal');
        const title = document.getElementById('modal-title');
        const form = document.getElementById('modal-form');

        title.textContent = data ? `Editar ${entity}` : `Nueva ${entity}`;

        if (entity === 'zona') {
            form.innerHTML = `
                <div class="form-row"><label>Nombre*</label><input id="nombre" value="${data?.nombre || ''}" required></div>
                <div class="form-row"><label>Descripción</label><textarea id="descripcion">${data?.descripcion || ''}</textarea></div>
                <div class="form-row"><label>Puntos Requeridos</label><input type="number" id="requisito_puntos" value="${data?.requisito_puntos || 0}"></div>
                <div class="modal-actions">
                    <button type="submit" class="button">Guardar</button>
                    <button type="button" class="secondary-button" onclick="closeModal()">Cancelar</button>
                </div>
            `;
        } else if (entity === 'desafio') {
            form.innerHTML = `
                <div class="form-row"><label>Zona*</label><select id="id_zona" required>${zonasData.map(z => `<option value="${z.id_zona}" ${data?.id_zona === z.id_zona ? 'selected' : ''}>${z.nombre}</option>`).join('')}</select></div>
                <div class="form-row"><label>Enunciado*</label><textarea id="enunciado" required>${data?.enunciado || ''}</textarea></div>
                <div class="form-row"><label>Respuesta Correcta*</label><input id="respuesta_correcta" value="${data?.respuesta_correcta || ''}" required></div>
                <div class="form-row"><label>Pista</label><input id="pista" value="${data?.pista || ''}"></div>
                <div class="form-row"><label>Explicación</label><textarea id="explicacion">${data?.explicacion || ''}</textarea></div>
                <div class="form-row"><label>Puntos</label><input type="number" id="puntos" value="${data?.puntos || 10}"></div>
                <div class="modal-actions">
                    <button type="submit" class="button">Guardar</button>
                    <button type="button" class="secondary-button" onclick="closeModal()">Cancelar</button>
                </div>
            `;
        } else if (entity === 'logro') {
            form.innerHTML = `
                <div class="form-row"><label>Nombre*</label><input id="nombre" value="${data?.nombre || ''}" required></div>
                <div class="form-row"><label>Descripción</label><textarea id="descripcion">${data?.descripcion || ''}</textarea></div>
                <div class="form-row"><label>Puntos Requeridos*</label><input type="number" id="puntos_requeridos" value="${data?.puntos_requeridos || 0}" required></div>
                <div class="modal-actions">
                    <button type="submit" class="button">Guardar</button>
                    <button type="button" class="secondary-button" onclick="closeModal()">Cancelar</button>
                </div>
            `;
        }

        form.onsubmit = (e) => {
            e.preventDefault();
            saveEntity();
        };

        modal.classList.add('active');
    };

    window.closeModal = () => {
        document.getElementById('modal').classList.remove('active');
    };

    async function saveEntity() {
        const formData = {};
        document.querySelectorAll('#modal-form input, #modal-form textarea, #modal-form select').forEach(el => {
            formData[el.id] = el.value;
        });

        const method = currentId ? 'PUT' : 'POST';
        const url = currentId
            ? `/api/admin/${currentEntity}s/${currentId}`
            : `/api/admin/${currentEntity}s`;

        await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });

        closeModal();

        if (currentEntity === 'zona') loadZonas();
        else if (currentEntity === 'desafio') loadDesafios();
        else if (currentEntity === 'logro') loadLogros();
    }
})();
