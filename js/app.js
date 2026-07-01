/* STATE */
let currentYear = new Date().getFullYear();
let currentMonth = new Date().getMonth();
let dashYear = currentYear, dashMonth = currentMonth;
let repYear = currentYear, repMonth = currentMonth;
let selectedCategoria = 'INGRESO';
let selectedTipo = 'EFECTIVO';
let cachedTransactions = [];
let pdfBlob = null;
let pdfFileName = '';

const MONTHS = [
  'ENERO','FEBRERO','MARZO','ABRIL','MAYO','JUNIO',
  'JULIO','AGOSTO','SEPTIEMBRE','OCTUBRE','NOVIEMBRE','DICIEMBRE'
];

/* CHART INSTANCES */
let donutChart = null;
let barChart = null;

/* ===================== NAVIGATION ===================== */
function navigateTo(screen) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(`screen-${screen}`).classList.add('active');
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.querySelector(`.nav-item[data-screen="${screen}"]`)?.classList.add('active');

  const header = document.getElementById('mainHeader');
  header.style.display = screen === 'reporte' ? 'none' : 'flex';

  if (screen === 'movimientos') renderMovimientos();
  if (screen === 'dashboard') renderDashboard();
  if (screen === 'reporte') renderReporte();
}

/* ===================== MOVIMIENTOS ===================== */
function prevMonth() {
  currentMonth--; if (currentMonth < 0) { currentMonth = 11; currentYear--; }
  renderMovimientos();
}
function nextMonth() {
  currentMonth++; if (currentMonth > 11) { currentMonth = 0; currentYear++; }
  renderMovimientos();
}

function prevMonthDash() {
  dashMonth--; if (dashMonth < 0) { dashMonth = 11; dashYear--; }
  renderDashboard();
}
function nextMonthDash() {
  dashMonth++; if (dashMonth > 11) { dashMonth = 0; dashYear++; }
  renderDashboard();
}

function prevMonthRep() {
  repMonth--; if (repMonth < 0) { repMonth = 11; repYear--; }
  renderReporte();
}
function nextMonthRep() {
  repMonth++; if (repMonth > 11) { repMonth = 0; repYear++; }
  renderReporte();
}

async function renderMovimientos() {
  document.getElementById('monthLabel').textContent = `${MONTHS[currentMonth]} ${currentYear}`;
  const txns = await getTransactionsByMonth(currentYear, currentMonth);
  cachedTransactions = txns;

  const ingresos = txns.filter(t => t.categoria === 'INGRESO').reduce((s, t) => s + t.monto, 0);
  const gastos = txns.filter(t => t.categoria === 'GASTO').reduce((s, t) => s + t.monto, 0);

  document.getElementById('totalIngresos').textContent = `INGRESOS: $${ingresos.toFixed(2)}`;
  document.getElementById('totalGastos').textContent = `GASTOS: $${gastos.toFixed(2)}`;
  document.getElementById('totalNeto').textContent = `NETO: $${(ingresos - gastos).toFixed(2)}`;

  const list = document.getElementById('transactionList');
  const empty = document.getElementById('emptyMsg');
  list.innerHTML = '';

  if (txns.length === 0) {
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';

  txns.forEach(t => {
    const d = new Date(t.fecha);
    const dateStr = `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`;
    const isIng = t.categoria === 'INGRESO';
    const catClass = isIng ? 'ingreso' : 'gasto';
    const prefix = isIng ? '' : '-';

    const card = document.createElement('div');
    card.className = 'tx-card';
    card.innerHTML = `
      <div class="tx-bar ${catClass}"></div>
      <div class="tx-body">
        <div class="tx-top">
          <span class="tx-date">${dateStr}</span>
          <span class="tx-cat ${catClass}">${t.categoria}</span>
          <span class="tx-method">(${t.tipo})</span>
        </div>
        <div class="tx-desc">${t.descripcion || 'Sin descripción'}</div>
      </div>
      <div class="tx-amount ${catClass}">${prefix}$${t.monto.toFixed(2)}</div>
      <span class="tx-del" onclick="deleteTx(${t.id})">🗑</span>
    `;
    list.appendChild(card);
  });
}

async function deleteTx(id) {
  await deleteTransaction(id);
  renderMovimientos();
}

/* ===================== ADD MODAL ===================== */
function openAddModal() {
  document.getElementById('addModal').classList.add('open');
  document.getElementById('inputFecha').value = new Date().toISOString().split('T')[0];
  document.getElementById('inputMonto').value = '';
  document.getElementById('inputDesc').value = '';
  selectedCategoria = 'INGRESO';
  selectedTipo = 'EFECTIVO';
  updateToggleStyles();
}

function closeAddModal(e) {
  if (e) { document.getElementById('addModal').classList.remove('open'); }
  else { document.getElementById('addModal').classList.remove('open'); }
}

function setCategoria(val) {
  selectedCategoria = val;
  updateToggleStyles();
}
function setTipo(val) {
  selectedTipo = val;
  updateToggleStyles();
}

function updateToggleStyles() {
  const catIng = document.getElementById('catIngreso');
  const catGas = document.getElementById('catGasto');
  const tipEfe = document.getElementById('tipEfectivo');
  const tipTar = document.getElementById('tipTarjeta');

  catIng.className = `toggle-btn ${selectedCategoria === 'INGRESO' ? 'active' : ''}`;
  catGas.className = `toggle-btn ${selectedCategoria === 'GASTO' ? 'active red' : ''}`;
  tipEfe.className = `toggle-btn ${selectedTipo === 'EFECTIVO' ? 'active' : ''}`;
  tipTar.className = `toggle-btn ${selectedTipo === 'TARJETA' ? 'active' : ''}`;
}

async function saveTransaction() {
  const fechaVal = document.getElementById('inputFecha').value;
  const montoVal = parseFloat(document.getElementById('inputMonto').value);
  const descVal = document.getElementById('inputDesc').value.trim();

  if (!fechaVal || !montoVal || montoVal <= 0) {
    alert('Ingrese una fecha y un monto válido');
    return;
  }

  const fecha = new Date(fechaVal + 'T00:00:00').getTime();

  await addTransaction({
    fecha,
    tipo: selectedTipo,
    monto: montoVal,
    descripcion: descVal,
    categoria: selectedCategoria
  });

  document.getElementById('addModal').classList.remove('open');
  renderMovimientos();
}

/* ===================== DASHBOARD ===================== */
async function renderDashboard() {
  document.getElementById('dashMonthLabel').textContent = `${MONTHS[dashMonth]} ${dashYear}`;
  const txns = await getTransactionsByMonth(dashYear, dashMonth);
  const ingresos = txns.filter(t => t.categoria === 'INGRESO').reduce((s, t) => s + t.monto, 0);
  const gastos = txns.filter(t => t.categoria === 'GASTO').reduce((s, t) => s + t.monto, 0);

  document.getElementById('dashTotalMes').textContent = `$${(ingresos + gastos).toFixed(2)}`;
  document.getElementById('dashIngLabel').textContent = `Ingresos: $${ingresos.toFixed(2)}`;
  document.getElementById('dashGasLabel').textContent = `Gastos: $${gastos.toFixed(2)}`;
  document.getElementById('dashIngTotal').textContent = `$${ingresos.toFixed(2)}`;
  document.getElementById('dashGasTotal').textContent = `$${gastos.toFixed(2)}`;
  document.getElementById('dashNetoTotal').textContent = `$${(ingresos - gastos).toFixed(2)}`;
  document.getElementById('dashCount').textContent = `${txns.length} transacciones`;

  const donutCtx = document.getElementById('donutChart').getContext('2d');
  const barCtx = document.getElementById('barChart').getContext('2d');

  if (donutChart) donutChart.destroy();
  if (barChart) barChart.destroy();

  const total = ingresos + gastos;
  donutChart = new Chart(donutCtx, {
    type: 'doughnut',
    data: {
      labels: ['Ingresos', 'Gastos'],
      datasets: [{
        data: [ingresos, gastos],
        backgroundColor: ['#2E7D32', '#C62828'],
        borderWidth: 0
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      cutout: '60%',
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => `$${ctx.parsed.toFixed(2)}`
          }
        }
      }
    }
  });

  // Bar chart - daily totals
  const daysInMonth = new Date(dashYear, dashMonth + 1, 0).getDate();
  const dailyTotals = Array(daysInMonth).fill(0);
  txns.forEach(t => {
    const day = new Date(t.fecha).getDate();
    if (day >= 1 && day <= daysInMonth) dailyTotals[day - 1] += t.monto;
  });

  const labels = Array.from({length: daysInMonth}, (_, i) => `${i+1}`);
  barChart = new Chart(barCtx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Total',
        data: dailyTotals,
        backgroundColor: '#2E7D32',
        borderRadius: 3
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { maxTicksLimit: 10, font: { size: 10 } }, grid: { display: false } },
        y: { beginAtZero: true, ticks: { font: { size: 10 } } }
      }
    }
  });
}

/* ===================== REPORTE ===================== */
async function renderReporte() {
  document.getElementById('repMonthLabel').textContent = `${MONTHS[repMonth]} ${repYear}`;
  const txns = await getTransactionsByMonth(repYear, repMonth);
  const ingresos = txns.filter(t => t.categoria === 'INGRESO').reduce((s, t) => s + t.monto, 0);
  const gastos = txns.filter(t => t.categoria === 'GASTO').reduce((s, t) => s + t.monto, 0);

  document.getElementById('repIngresos').textContent = `INGRESOS: $${ingresos.toFixed(2)}`;
  document.getElementById('repGastos').textContent = `GASTOS: $${gastos.toFixed(2)}`;
  document.getElementById('repNeto').textContent = `NETO: $${(ingresos - gastos).toFixed(2)}`;
}

/* ===================== PDF ===================== */
async function generatePdf() {
  const txns = await getTransactionsByMonth(repYear, repMonth);
  const ingresos = txns.filter(t => t.categoria === 'INGRESO').reduce((s, t) => s + t.monto, 0);
  const gastos = txns.filter(t => t.categoria === 'GASTO').reduce((s, t) => s + t.monto, 0);

  const mesTexto = `${MONTHS[repMonth]} ${repYear}`;
  pdfFileName = `Reporte_Caja_${MONTHS[repMonth]}_${repYear}.pdf`;

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('REPORTE MENSUAL DE CAJA', 105, 25, { align: 'center' });
  doc.setFontSize(14);
  doc.setFont('helvetica', 'normal');
  doc.text(mesTexto, 105, 35, { align: 'center' });

  const tableData = txns.map(t => {
    const d = new Date(t.fecha);
    const dateStr = `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`;
    return [dateStr, t.descripcion || '-', t.categoria, t.tipo, `$${t.monto.toFixed(2)}`];
  });

  doc.autoTable({
    startY: 45,
    head: [['Fecha', 'Descripción', 'Categoría', 'Tipo', 'Monto']],
    body: tableData,
    headStyles: { fillColor: [46, 125, 50] },
    styles: { fontSize: 9 },
    columnStyles: {
      0: { cellWidth: 30 },
      1: { cellWidth: 60 },
      2: { cellWidth: 30 },
      3: { cellWidth: 30 },
      4: { cellWidth: 30 }
    }
  });

  let finalY = doc.lastAutoTable.finalY + 10;

  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('RESUMEN:', 14, finalY);
  finalY += 8;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(46, 125, 50);
  doc.text(`Total INGRESOS:  $${ingresos.toFixed(2)}`, 18, finalY);
  finalY += 7;
  doc.setTextColor(198, 40, 40);
  doc.text(`Total GASTOS:    $${gastos.toFixed(2)}`, 18, finalY);
  finalY += 7;
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(`NETO:            $${(ingresos - gastos).toFixed(2)}`, 18, finalY);

  pdfBlob = doc.output('blob');
  document.getElementById('pdfModalMsg').textContent = `${pdfFileName} generado correctamente`;
  document.getElementById('pdfModal').classList.add('open');
}

function closePdfModal(e) {
  if (e) document.getElementById('pdfModal').classList.remove('open');
  else document.getElementById('pdfModal').classList.remove('open');
}

function openPdf() {
  if (!pdfBlob) return;
  const url = URL.createObjectURL(pdfBlob);
  window.open(url, '_blank');
  document.getElementById('pdfModal').classList.remove('open');
}

function sharePdf() {
  if (!pdfBlob || !navigator.share) {
    openPdf();
    return;
  }
  const file = new File([pdfBlob], pdfFileName, { type: 'application/pdf' });
  navigator.share({
    title: pdfFileName,
    files: [file]
  }).catch(() => openPdf());
  document.getElementById('pdfModal').classList.remove('open');
}

/* ===================== INIT ===================== */
document.addEventListener('DOMContentLoaded', () => {
  renderMovimientos();
});
