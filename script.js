// Esperar a que el DOM se cargue completamente
document.addEventListener("DOMContentLoaded", () => {
    
    // --- ESTADO DE LA APLICACIÓN (LOCALSTORAGE) ---
    let ventas = JSON.parse(localStorage.getItem("AM_ventas")) || [];
    
    // MEJORA: El histórico ahora guarda objetos { producto: "Nombre", precio: 1.50 }
    let productosHistorico = JSON.parse(localStorage.getItem("AM_productos_historico")) || [];
    
    let configuracion = JSON.parse(localStorage.getItem("AM_configuracion")) || {
        nombre: "Mi Minimarket",
        direccion: "Av. Principal 123",
        telefono: "987654321"
    };

    // --- ELEMENTOS DEL DOM ---
    const loader = document.getElementById("loader");
    const sidebar = document.getElementById("sidebar");
    const mobileToggle = document.getElementById("mobile-toggle");
    const menuItems = document.querySelectorAll(".menu-item");
    const sections = document.querySelectorAll(".app-section");
    const pageTitle = document.getElementById("page-title");
    const currentDateDisplay = document.getElementById("current-date-display");
    const bizNavName = document.getElementById("biz-nav-name");
    
    // Botones Globales
    const btnNuevaVenta = document.getElementById("btn-nueva-venta");
    const btnNuevaJornada = document.getElementById("btn-nueva-jornada");
    
    // Elementos de Configuración
    const formConfig = document.getElementById("form-config");
    const cfgName = document.getElementById("cfg-name");
    const cfgAddress = document.getElementById("cfg-address");
    const cfgPhone = document.getElementById("cfg-phone");

    // Elementos de Cierre
    const btnCalcCierre = document.getElementById("btn-calc-cierre");
    const btnPrintCierre = document.getElementById("btn-print-cierre");
    const btnPdfCierre = document.getElementById("btn-pdf-cierre");
    const btnExportExcel = document.getElementById("btn-export-excel");
    const btnExportJSON = document.getElementById("btn-export-json");
    const importExcelFile = document.getElementById("import-excel-file");
    const importJSONFile = document.getElementById("import-json-file");

    // --- EFECTO DE PANTALLA DE CARGA ---
    setTimeout(() => {
        loader.style.opacity = "0";
        loader.style.visibility = "hidden";
    }, 1500);

    // --- RELOJ / FECHA EN TIEMPO REAL ---
    function actualizarFecha() {
        const ahora = new Date();
        const opciones = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' };
        currentDateDisplay.textContent = ahora.toLocaleDateString('es-PE', opciones);
    }
    setInterval(actualizarFecha, 1000);
    actualizarFecha();

    // --- INICIALIZAR INTERFAZ ---
    function initUI() {
        bizNavName.textContent = configuracion.nombre;
        cfgName.value = configuracion.nombre;
        cfgAddress.value = configuracion.direccion;
        cfgPhone.value = configuracion.telefono;
        
        renderDashboard();
        renderVentasTable(ventas);
        calcularCierreDelDia();
    }

    // --- NAVEGACIÓN (SPA) ---
    menuItems.forEach(item => {
        item.addEventListener("click", (e) => {
            e.preventDefault();
            const targetSection = item.getAttribute("data-target");
            
            menuItems.forEach(i => i.classList.remove("active"));
            sections.forEach(s => s.classList.remove("active"));
            
            item.classList.add("active");
            document.getElementById(targetSection).classList.add("active");
            
            pageTitle.textContent = item.textContent.trim();
            sidebar.classList.remove("mobile-open");
        });
    });

    mobileToggle.addEventListener("click", () => {
        sidebar.classList.toggle("mobile-open");
    });

    // --- MANEJO DE DATOS LOCALSTORAGE ---
    function guardarDatos() {
        localStorage.setItem("AM_ventas", JSON.stringify(ventas));
        localStorage.setItem("AM_productos_historico", JSON.stringify(productosHistorico));
        localStorage.setItem("AM_configuracion", JSON.stringify(configuracion));
    }

    // --- LOGICA DEL DASHBOARD ---
    function renderDashboard() {
        let totalVendido = 0;
        let totalEfectivo = 0;
        let totalPlin = 0;
        let totalItems = 0;

        ventas.forEach(v => {
            totalVendido += v.total;
            totalItems += v.cantidad;
            if (v.metodo.toLowerCase() === "efectivo") totalEfectivo += v.total;
            if (v.metodo.toLowerCase() === "plin") totalPlin += v.total;
        });

        document.getElementById("stat-total-hoy").textContent = `S/ ${totalVendido.toFixed(2)}`;
        document.getElementById("stat-count-hoy").textContent = ventas.length;
        document.getElementById("stat-items-hoy").textContent = `${totalItems} u.`;
        document.getElementById("stat-efectivo-hoy").textContent = `S/ ${totalEfectivo.toFixed(2)}`;
        document.getElementById("stat-plin-hoy").textContent = `S/ ${totalPlin.toFixed(2)}`;

        const conteoProd = {};
        ventas.forEach(v => {
            conteoProd[v.producto] = (conteoProd[v.producto] || 0) + v.cantidad;
        });

        const sortedProd = Object.keys(conteoProd).map(name => {
            return { name: name, qty: conteoProd[name] };
        }).sort((a, b) => b.qty - a.qty).slice(0, 5);

        const listContainer = document.getElementById("top-products-list");
        listContainer.innerHTML = "";
        
        if(sortedProd.length === 0) {
            listContainer.innerHTML = "<li class='top-item'><span class='top-item-name'>Sin ventas registradas aún</span></li>";
        } else {
            sortedProd.forEach(p => {
                const li = document.createElement("li");
                li.className = "top-item";
                li.innerHTML = `<span class="top-item-name">${p.name}</span> <span class="top-item-qty">${p.qty} vendidas</span>`;
                listContainer.appendChild(li);
            });
        }
    }

    // --- REGISTRAR NUEVA VENTA ---
    btnNuevaVenta.addEventListener("click", () => {
        abrirFormularioVenta();
    });

    function abrirFormularioVenta(ventaEditar = null) {
        const esEditar = ventaEditar !== null;
        
        Swal.fire({
            title: esEditar ? '✏️ Editar Venta' : '➕ Registrar Nueva Venta',
            html: `
                <div class="swal-autocomplete-container" style="margin-bottom:15px;">
                    <label style="display:block;margin-bottom:5px;font-weight:600;font-size:0.9rem;">Producto *</label>
                    <input type="text" id="swal-producto" class="swal2-input" style="width:100%;margin:0;" placeholder="Nombre del producto" value="${esEditar ? ventaEditar.producto : ''}" autocomplete="off">
                    <div id="autocomplete-list" class="autocomplete-suggestions" style="display:none;"></div>
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:15px;">
                    <div>
                        <label style="display:block;margin-bottom:5px;font-weight:600;font-size:0.9rem;">Cantidad *</label>
                        <input type="number" id="swal-cantidad" class="swal2-input" style="width:100%;margin:0;" min="1" value="${esEditar ? ventaEditar.cantidad : 1}">
                    </div>
                    <div>
                        <label style="display:block;margin-bottom:5px;font-weight:600;font-size:0.9rem;">Precio Unitario (S/) *</label>
                        <input type="number" id="swal-precio" class="swal2-input" style="width:100%;margin:0;" step="0.01" min="0" value="${esEditar ? ventaEditar.precio : ''}">
                    </div>
                </div>
                <div style="margin-bottom:15px;">
                    <label style="display:block;margin-bottom:5px;font-weight:600;font-size:0.9rem;">Total Estimado (S/)</label>
                    <input type="text" id="swal-total" class="swal2-input" style="width:100%;margin:0;background:#e2e8f0;" readonly value="${esEditar ? (ventaEditar.cantidad * ventaEditar.precio).toFixed(2) : '0.00'}">
                </div>
                <div style="margin-bottom:15px;">
                    <label style="display:block;margin-bottom:5px;font-weight:600;font-size:0.9rem;">Método de Pago *</label>
                    <select id="swal-metodo" class="swal2-input" style="width:100%;margin:0;">
                        <option value="Efectivo" ${esEditar && ventaEditar.metodo === 'Efectivo' ? 'selected' : ''}>💵 Efectivo</option>
                        <option value="Plin" ${esEditar && ventaEditar.metodo === 'Plin' ? 'selected' : ''}>📱 Plin</option>
                    </select>
                </div>
                <div>
                    <label style="display:block;margin-bottom:5px;font-weight:600;font-size:0.9rem;">Observación (Opcional)</label>
                    <input type="text" id="swal-observacion" class="swal2-input" style="width:100%;margin:0;" placeholder="Notas adicionales" value="${esEditar ? ventaEditar.observacion : ''}">
                </div>
            `,
            focusConfirm: false,
            showCancelButton: true,
            confirmButtonText: esEditar ? 'Guardar Cambios' : 'Registrar Venta',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#10b981',
            didOpen: () => {
                const prodInput = document.getElementById("swal-producto");
                const cantInput = document.getElementById("swal-cantidad");
                const precInput = document.getElementById("swal-precio");
                const totInput = document.getElementById("swal-total");
                const sugList = document.getElementById("autocomplete-list");

                const calcularTotalSwal = () => {
                    const c = parseFloat(cantInput.value) || 0;
                    const p = parseFloat(precInput.value) || 0;
                    totInput.value = (c * p).toFixed(2);
                };
                cantInput.addEventListener("input", calcularTotalSwal);
                precInput.addEventListener("input", calcularTotalSwal);

                // Autocompletado inteligente adaptado para manejar objetos (Nombre y Precio)
                prodInput.addEventListener("input", () => {
                    const val = prodInput.value.toLowerCase().trim();
                    sugList.innerHTML = "";
                    if (!val) { sugList.style.display = "none"; return; }

                    // Filtrado tolerante para estructura antigua (por si acaso quedan textos planos en LocalStorage)
                    const filtrados = productosHistorico.filter(p => {
                        const nombre = typeof p === 'object' ? p.producto : p;
                        return nombre.toLowerCase().includes(val);
                    });

                    if(filtrados.length === 0) {
                        sugList.style.display = "none";
                        return;
                    }

                    sugList.style.display = "block";
                    filtrados.forEach(item => {
                        const esObjeto = typeof item === 'object';
                        const nombreProd = esObjeto ? item.producto : item;
                        const precioProd = esObjeto ? item.precio : 0;

                        const div = document.createElement("div");
                        div.className = "suggestion-item";
                        div.style.display = "flex";
                        div.style.justifyContent = "space-between";
                        div.innerHTML = `<span>${nombreProd}</span> <span style="color:var(--success); font-weight:bold;">${precioProd > 0 ? 'S/ ' + precioProd.toFixed(2) : ''}</span>`;
                        
                        div.addEventListener("click", () => {
                            prodInput.value = nombreProd;
                            if (precioProd > 0) {
                                precInput.value = precioProd; // MEJORA: Asigna automáticamente el precio recordado
                            }
                            calcularTotalSwal(); // Recalcula el total de inmediato
                            sugList.style.display = "none";
                        });
                        sugList.appendChild(div);
                    });
                });

                document.addEventListener("click", (e) => {
                    if (e.target !== prodInput) sugList.style.display = "none";
                });
            },
            preConfirm: () => {
                const producto = document.getElementById("swal-producto").value.trim();
                const cantidad = parseInt(document.getElementById("swal-cantidad").value) || 0;
                const precio = parseFloat(document.getElementById("swal-precio").value) || 0;
                const metodo = document.getElementById("swal-metodo").value;
                const observacion = document.getElementById("swal-observacion").value.trim();

                if (!producto || cantidad <= 0 || precio <= 0) {
                    Swal.showValidationMessage('Por favor completa todos los campos obligatorios con valores válidos');
                    return false;
                }

                return { producto, cantidad, precio, metodo, observacion, total: cantidad * precio };
            }
        }).then((result) => {
            if (result.isConfirmed) {
                const datos = result.value;
                const ahora = new Date();
                
                if (esEditar) {
                    ventaEditar.producto = datos.producto;
                    ventaEditar.cantidad = datos.cantidad;
                    ventaEditar.precio = datos.precio;
                    ventaEditar.total = datos.total;
                    ventaEditar.metodo = datos.metodo;
                    ventaEditar.observacion = datos.observacion;
                } else {
                    const nuevaVenta = {
                        id: 'V-' + Date.now(),
                        fecha: ahora.toLocaleDateString('es-PE'),
                        hora: ahora.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' }),
                        ...datos
                    };
                    ventas.unshift(nuevaVenta); // Se agrega de primero
                }

                // MEJORA: Guardamos o actualizamos tanto el nombre como el precio en el histórico
                const indiceExistente = productosHistorico.findIndex(p => {
                    const nombre = typeof p === 'object' ? p.producto : p;
                    return nombre.toLowerCase() === datos.producto.toLowerCase();
                });

                const nuevoRegistroHistorico = { producto: datos.producto, precio: datos.precio };

                if (indiceExistente !== -1) {
                    // Si ya existía, actualizamos su precio por si cambió
                    productosHistorico[indiceExistente] = nuevoRegistroHistorico;
                } else {
                    // Si es totalmente nuevo, lo agregamos al registro inteligente
                    productosHistorico.push(nuevoRegistroHistorico);
                }

                guardarDatos();
                initUI();

                Swal.fire({
                    icon: 'success',
                    title: esEditar ? 'Venta Actualizada' : 'Venta Registrada Exitosamente',
                    timer: 1200,
                    showConfirmButton: false
                });
            }
        });
    }

    // --- TABLA DE VENTAS Y RENDERIZADO ---
    function renderVentasTable(listaVentas) {
        const tbody = document.getElementById("tbody-ventas");
        tbody.innerHTML = "";

        if(listaVentas.length === 0) {
            tbody.innerHTML = `<tr><td colspan="9" style="text-align:center;color:var(--text-muted);">No hay registros de ventas para mostrar.</td></tr>`;
            return;
        }

        listaVentas.forEach(v => {
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td>${v.fecha}</td>
                <td>${v.hora}</td>
                <td style="font-weight:600;">${v.producto}</td>
                <td>${v.cantidad}</td>
                <td>S/ ${v.precio.toFixed(2)}</td>
                <td style="font-weight:700;color:var(--primary);">S/ ${v.total.toFixed(2)}</td>
                <td><span class="badge-pago ${v.metodo.toLowerCase()}">${v.metodo === 'Efectivo' ? '💵' : '📱'} ${v.metodo}</span></td>
                <td style="font-style:italic;color:var(--text-muted);">${v.observacion || '-'}</td>
                <td>
                    <div class="table-actions">
                        <button class="btn-action view" data-id="${v.id}" title="Ver"><i class="fas fa-eye"></i></button>
                        <button class="btn-action edit" data-id="${v.id}" title="Editar"><i class="fas fa-edit"></i></button>
                        <button class="btn-action delete" data-id="${v.id}" title="Eliminar"><i class="fas fa-trash-alt"></i></button>
                    </div>
                </td>
            `;
            tbody.appendChild(tr);
        });

        asignarEventosAcciones();
    }

    // --- ACCIONES SOBRE TABLA ---
    function asignarEventosAcciones() {
        document.querySelectorAll(".btn-action.view").forEach(btn => {
            btn.onclick = () => {
                const v = ventas.find(x => x.id === btn.getAttribute("data-id"));
                Swal.fire({
                    title: '🔎 Detalle de la Venta',
                    html: `
                        <div style="text-align:left;line-height:1.8;">
                            <p><strong>Fecha/Hora:</strong> ${v.fecha} a las ${v.hora}</p>
                            <p><strong>Producto:</strong> ${v.producto}</p>
                            <p><strong>Cantidad:</strong> ${v.cantidad} unidades</p>
                            <p><strong>Precio Unitario:</strong> S/ ${v.precio.toFixed(2)}</p>
                            <p><strong>Total de Venta:</strong> S/ ${v.total.toFixed(2)}</p>
                            <p><strong>Método Pago:</strong> ${v.metodo}</p>
                            <p><strong>Observaciones:</strong> ${v.observacion || 'Ninguna'}</p>
                        </div>
                    `,
                    confirmButtonColor: '#06b6d4'
                });
            };
        });

        document.querySelectorAll(".btn-action.edit").forEach(btn => {
            btn.onclick = () => {
                const v = ventas.find(x => x.id === btn.getAttribute("data-id"));
                abrirFormularioVenta(v);
            };
        });

        document.querySelectorAll(".btn-action.delete").forEach(btn => {
            btn.onclick = () => {
                const id = btn.getAttribute("data-id");
                Swal.fire({
                    title: '¿Estás seguro de eliminar?',
                    text: "Esta acción descontará la venta por completo de las métricas.",
                    icon: 'warning',
                    showCancelButton: true,
                    confirmButtonColor: '#ef4444',
                    cancelButtonColor: '#64748b',
                    confirmButtonText: 'Sí, eliminar',
                    cancelButtonText: 'Cancelar'
                }).then((result) => {
                    if (result.isConfirmed) {
                        ventas = ventas.filter(x => x.id !== id);
                        guardarDatos();
                        initUI();
                        Swal.fire('Eliminado', 'El registro de venta ha sido removido.', 'success');
                    }
                });
            };
        });
    }

    // --- BUSCADOR INTELIGENTE EN TIEMPO REAL ---
    document.getElementById("sales-search").addEventListener("input", (e) => {
        const query = e.target.value.toLowerCase().trim();
        const filtradas = ventas.filter(v => 
            v.producto.toLowerCase().includes(query) ||
            v.fecha.includes(query) ||
            v.metodo.toLowerCase().includes(query) ||
            (v.observacion && v.observacion.toLowerCase().includes(query))
        );
        renderVentasTable(filtradas);
    });

    // --- PROCESAMIENTO: CIERRE DE CAJA ---
    let productosConsolidadosGlobal = [];
    
    function calcularCierreDelDia() {
        const productosAgrupados = {};
        let totalUnidades = 0;
        let totalCash = 0;
        let totalPlin = 0;

        ventas.forEach(v => {
            productosAgrupados[v.producto] = productosAgrupados[v.producto] || { cantidad: 0, total: 0 };
            productosAgrupados[v.producto].cantidad += v.cantidad;
            productosAgrupados[v.producto].total += v.total;

            totalUnidades += v.cantidad;
            if(v.metodo.toLowerCase() === "efectivo") totalCash += v.total;
            if(v.metodo.toLowerCase() === "plin") totalPlin += v.total;
        });

        const tbodyCierre = document.getElementById("tbody-cierre-productos");
        tbodyCierre.innerHTML = "";

        productosConsolidadosGlobal = Object.keys(productosAgrupados).map(name => ({
            producto: name,
            cantidad: productosAgrupados[name].cantidad,
            total: productosAgrupados[name].total
        }));

        if(productosConsolidadosGlobal.length === 0) {
            tbodyCierre.innerHTML = `<tr><td colspan="3" style="text-align:center;color:var(--text-muted);">Sin datos consolidados.</td></tr>`;
        } else {
            productosConsolidadosGlobal.forEach(p => {
                const tr = document.createElement("tr");
                tr.innerHTML = `
                    <td style="font-weight:600;">${p.producto}</td>
                    <td>${p.cantidad}</td>
                    <td style="font-weight:700;color:var(--success);">S/ ${p.total.toFixed(2)}</td>
                `;
                tbodyCierre.appendChild(tr);
            });
        }

        document.getElementById("sum-diff-prod").textContent = productosConsolidadosGlobal.length;
        document.getElementById("sum-total-units").textContent = totalUnidades;
        document.getElementById("sum-total-cash").textContent = `S/ ${totalCash.toFixed(2)}`;
        document.getElementById("sum-total-plin").textContent = `S/ ${totalPlin.toFixed(2)}`;
        document.getElementById("sum-total-general").textContent = `S/ ${(totalCash + totalPlin).toFixed(2)}`;
    }

    btnCalcCierre.addEventListener("click", () => {
        calcularCierreDelDia();
        Swal.fire({ icon: 'success', title: 'Cierre Actualizado', text: 'Datos agrupados del día refrescados correctamente.', timer: 1500, showConfirmButton: false });
    });

    // --- CONFIGURACIÓN ESTABLECIMIENTO ---
    formConfig.addEventListener("submit", (e) => {
        e.preventDefault();
        configuracion.nombre = cfgName.value.trim();
        configuracion.direccion = cfgAddress.value.trim();
        configuracion.telefono = cfgPhone.value.trim();
        
        guardarDatos();
        initUI();
        Swal.fire('Configuración Guardada', 'Los datos comerciales se han actualizado con éxito.', 'success');
    });

    // --- NUEVA JORNADA ---
    btnNuevaJornada.addEventListener("click", () => {
        Swal.fire({
            title: '¿Desea iniciar una nueva jornada?',
            text: "Esta acción eliminará únicamente las ventas registradas del día y reiniciará el dashboard. ¡El autocompletado inteligente de productos se conservará!",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sí, Iniciar Nueva Jornada',
            cancelButtonText: 'Cancelar'
        }).then((result) => {
            if(result.isConfirmed) {
                ventas = [];
                guardarDatos();
                initUI();
                Swal.fire('Jornada Reiniciada', 'El sistema está listo para nuevos registros en limpio.', 'success');
            }
        });
    });

    // --- EXPORTAR EXCEL ---
    btnExportExcel.addEventListener("click", () => {
        if(ventas.length === 0) return Swal.fire('Sin Datos', 'No existen ventas hoy para exportar.', 'info');
        
        const wb = XLSX.utils.book_new();
        
        const wsVentas = XLSX.utils.json_to_sheet(ventas.map(v => ({
            Fecha: v.fecha, Hora: v.hora, Producto: v.producto, Cantidad: v.cantidad, Precio: v.precio, Total: v.total, Pago: v.metodo, Notas: v.observacion
        })));
        XLSX.utils.book_append_sheet(wb, wsVentas, "Ventas Individuales");

        const wsCierre = XLSX.utils.json_to_sheet(productosConsolidadosGlobal.map(p => ({
            Producto: p.producto, 'Cantidad Acumulada': p.cantidad, 'Total Recaudado (S/)': p.total
        })));
        XLSX.utils.book_append_sheet(wb, wsCierre, "Resumen Productos");

        XLSX.writeFile(wb, `Cierre_${configuracion.nombre.replace(/\s+/g, '_')}_${new Date().toLocaleDateString('es-PE').replace(/\//g, '-')}.xlsx`);
    });

    // --- EXPORTAR BASE DE DATOS JSON ---
    btnExportJSON.addEventListener("click", () => {
        const backupData = { ventas, productosHistorico, configuracion };
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupData));
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute("href", dataStr);
        downloadAnchor.setAttribute("download", `Backup_ADMINMARKET_${Date.now()}.json`);
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
    });

    // --- IMPORTAR JSON ---
    importJSONFile.addEventListener("change", (e) => {
        const file = e.target.files[0];
        if(!file) return;
        const reader = new FileReader();
        reader.onload = function(evt) {
            try {
                const parsed = JSON.parse(evt.target.result);
                if(parsed.ventas && parsed.productosHistorico && parsed.configuracion) {
                    ventas = parsed.ventas;
                    productosHistorico = parsed.productosHistorico;
                    configuracion = parsed.configuracion;
                    guardarDatos();
                    initUI();
                    Swal.fire('Importación Exitosa', 'La base de datos completa fue restaurada.', 'success');
                } else {
                    Swal.fire('Error de Formato', 'El archivo no tiene el esquema de ADMIN_MARKET.', 'error');
                }
            } catch(err) {
                Swal.fire('Error', 'No se pudo leer el archivo JSON correctamente.', 'error');
            }
        };
        reader.readAsText(file);
    });

    // --- IMPORTAR EXCEL ---
    importExcelFile.addEventListener("change", (e) => {
        const file = e.target.files[0];
        if(!file) return;
        const reader = new FileReader();
        reader.onload = function(evt) {
            try {
                const data = new Uint8Array(evt.target.result);
                const workbook = XLSX.read(data, {type: 'array'});
                const firstSheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[firstSheetName];
                const excelRows = XLSX.utils.sheet_to_json(worksheet);

                const importadas = excelRows.map((r, index) => ({
                    id: 'V-IMP-' + Date.now() + '-' + index,
                    fecha: r.Fecha || new Date().toLocaleDateString('es-PE'),
                    hora: r.Hora || new Date().toLocaleTimeString('es-PE', {hour:'2-digit', minute:'2-digit'}),
                    producto: r.Producto || 'Producto Importado',
                    cantidad: parseInt(r.Cantidad) || 1,
                    precio: parseFloat(r.Precio) || 0,
                    total: parseFloat(r.Total) || (parseInt(r.Cantidad || 1) * parseFloat(r.Precio || 0)),
                    metodo: r.Pago || 'Efectivo',
                    observacion: r.Notas || ''
                }));

                ventas = [...importadas, ...ventas];
                importadas.forEach(i => {
                    const existe = productosHistorico.some(p => {
                        const nombre = typeof p === 'object' ? p.producto : p;
                        return nombre.toLowerCase() === i.producto.toLowerCase();
                    });
                    if(!existe) {
                        productosHistorico.push({ producto: i.producto, precio: i.precio });
                    }
                });

                guardarDatos();
                initUI();
                Swal.fire('Excel Importado', `Se acaban de añadir ${importadas.length} transacciones.`, 'success');
            } catch(err) {
                Swal.fire('Error', 'Asegúrate de que el formato de columnas sea el adecuado.', 'error');
            }
        };
        reader.readAsArrayBuffer(file);
    });

    // --- DISEÑO ANGOSTO Y COMPACTO ESTILO BOLETA TÉRMICA REAL (58mm/80mm) ---
    function generarContenidoReporteEstructurado() {
        let itemsHTML = "";
        productosConsolidadosGlobal.forEach(p => {
            itemsHTML += `
                <tr style="font-size: 11px;">
                    <td style="padding: 3px 0; text-align: left;">${p.producto}</td>
                    <td style="padding: 3px 0; text-align: center;">${p.cantidad}</td>
                    <td style="padding: 3px 0; text-align: right;">${p.total.toFixed(2)}</td>
                </tr>
            `;
        });

        const totalG = document.getElementById("sum-total-general").textContent;
        const totalCash = document.getElementById("sum-total-cash").textContent;
        const totalPlin = document.getElementById("sum-total-plin").textContent;

        return `
            <div style="font-family: 'Courier New', Courier, monospace; width: 280px; margin: 0; padding: 5px; color: #000; background: #fff;">
                <div style="text-align: center; margin-bottom: 10px;">
                    <h2 style="margin: 0 0 4px 0; font-size: 14px; text-transform: uppercase; font-weight: bold;">${configuracion.nombre}</h2>
                    <p style="margin: 2px 0; font-size: 10px; line-height: 1.2;">${configuracion.direccion}</p>
                    <p style="margin: 2px 0; font-size: 10px;">Telf: ${configuracion.telefono}</p>
                    <p style="margin: 6px 0; font-size: 11px; font-weight: bold;">--------------------------------</p>
                    <h3 style="margin: 4px 0; font-size: 12px; font-weight: bold; letter-spacing: 0.5px;">CIERRE DE CAJA JORNADA</h3>
                    <p style="margin: 2px 0; font-size: 9px; color:#333;">Fecha: ${new Date().toLocaleString('es-PE')}</p>
                    <p style="margin: 6px 0; font-size: 11px; font-weight: bold;">--------------------------------</p>
                </div>
                
                <table style="width: 100%; border-collapse: collapse; margin-bottom: 5px;">
                    <thead>
                        <tr style="font-size: 11px; font-weight: bold;">
                            <th style="padding: 2px 0; text-align: left; border-bottom: 1px dashed #000;">ARTÍCULO</th>
                            <th style="padding: 2px 0; text-align: center; border-bottom: 1px dashed #000; width: 40px;">CANT</th>
                            <th style="padding: 2px 0; text-align: right; border-bottom: 1px dashed #000; width: 60px;">TOTAL</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${itemsHTML || '<tr><td colspan="3" style="text-align:center; padding:10px; font-size:10px;">Sin ventas en la jornada.</td></tr>'}
                    </tbody>
                </table>
                
                <p style="margin: 4px 0; font-size: 11px; font-weight: bold;">--------------------------------</p>
                
                <div style="font-size: 11px; line-height: 1.4;">
                    <div style="display: flex; justify-content: space-between;"><span>EFECTIVO:</span> <span>${totalCash}</span></div>
                    <div style="display: flex; justify-content: space-between;"><span>PLIN:</span> <span>${totalPlin}</span></div>
                    <p style="margin: 4px 0; font-size: 11px; font-weight: bold;">--------------------------------</p>
                    <div style="display: flex; justify-content: space-between; font-size: 13px; font-weight: bold;">
                        <span>TOTAL DIA:</span> <span>${totalG}</span>
                    </div>
                </div>
                
                <div style="margin-top: 15px; text-align: center; font-size: 9px; text-transform: uppercase;">
                    <p style="margin:0;">¡Jornada Cerrada con Éxito!</p>
                    <p style="margin:3px 0 0 0; font-size: 8px; color: #555;">Admin Market POS</p>
                </div>
            </div>
        `;
    }

    // --- DISPARAR IMPRESIÓN PARA TICKET DE 80MM/58MM ---
    btnPrintCierre.addEventListener("click", () => {
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
            <html>
            <head>
                <title>Ticket Cierre</title>
                <style>
                    @page { margin: 0; }
                    body { margin: 0; padding: 0; background: #fff; }
                </style>
            </head>
            <body>
                ${generarContenidoReporteEstructurado()}
                <script>
                    window.onload = function() { window.print(); window.close(); }
                </script>
            </body>
            </html>
        `);
        printWindow.document.close();
    });

    // --- DISEÑO DE PDF ADAPTADO A FORMATO TICKET ROLL ---
    btnPdfCierre.addEventListener("click", () => {
        const { jsPDF } = window.jspdf;
        
        const anchoTicketMm = 80;
        const altoEstimadoMm = 110 + (productosConsolidadosGlobal.length * 8); 
        
        const doc = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: [anchoTicketMm, altoEstimadoMm]
        });

        doc.setFont("courier", "bold");
        doc.setFontSize(12);
        doc.text(configuracion.nombre.toUpperCase(), 40, 10, { align: "center" });
        
        doc.setFont("courier", "normal");
        doc.setFontSize(8);
        doc.text(configuracion.direccion, 40, 15, { align: "center" });
        doc.text(`Telf: ${configuracion.telefono}`, 40, 19, { align: "center" });
        doc.text("----------------------------------", 40, 23, { align: "center" });
        
        doc.setFont("courier", "bold");
        doc.setFontSize(9);
        doc.text("CIERRE DE CAJA JORNADA", 40, 27, { align: "center" });
        
        doc.setFont("courier", "normal");
        doc.setFontSize(7);
        doc.text(`Fecha: ${new Date().toLocaleString('es-PE')}`, 40, 31, { align: "center" });
        doc.text("----------------------------------", 40, 35, { align: "center" });

        doc.setFont("courier", "bold");
        doc.setFontSize(8);
        doc.text("ARTICULO", 5, 39);
        doc.text("CANT", 50, 39);
        doc.text("TOTAL", 65, 39);
        doc.text("----------------------------------", 40, 42, { align: "center" });

        let currentY = 46;
        doc.setFont("courier", "normal");
        
        productosConsolidadosGlobal.forEach(p => {
            let prodName = p.producto.substring(0, 18);
            doc.text(prodName, 5, currentY);
            doc.text(p.cantidad.toString(), 52, currentY);
            doc.text(p.total.toFixed(2), 65, currentY);
            currentY += 6;
        });

        doc.setFont("courier", "normal");
        doc.text("----------------------------------", 40, currentY, { align: "center" });
        currentY += 5;

        const totalG = document.getElementById("sum-total-general").textContent;
        const totalCash = document.getElementById("sum-total-cash").textContent;
        const totalPlin = document.getElementById("sum-total-plin").textContent;

        doc.text(`EFECTIVO:      ${totalCash}`, 5, currentY); currentY += 5;
        doc.text(`PLIN:          ${totalPlin}`, 5, currentY); currentY += 5;
        doc.text("----------------------------------", 40, currentY, { align: "center" });
        currentY += 5;
        
        doc.setFont("courier", "bold");
        doc.setFontSize(10);
        doc.text(`TOTAL DIA:     ${totalG}`, 5, currentY);
        currentY += 8;
        
        doc.setFontSize(7);
        doc.setFont("courier", "normal");
        doc.text("¡Jornada Cerrada con Exito!", 40, currentY, { align: "center" });

        doc.save(`Ticket_Cierre_${configuracion.nombre.replace(/\s+/g, '_')}.pdf`);
    });

    initUI();
});
