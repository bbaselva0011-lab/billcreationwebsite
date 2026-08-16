/**
 * SmartBill - Professional Invoice & Billing Application Engine
 * Pure Vanilla JavaScript ES6+ Implementation
 */

// Global State
let state = {
    bills: [],
    customers: [],
    products: [],
    settings: {
        bizName: 'SmartBill Enterprises',
        bizPhone: '+91 98765 43210',
        bizEmail: 'contact@smartbill.com',
        bizAddress: '123 Business Hub, Tech Street, City',
        bizGst: '33AAAAA0000A1Z5'
    }
};

// DOM Initialization & Event Wiring
document.addEventListener('DOMContentLoaded', () => {
    loadLocalStorageData();
    initTheme();
    initNavigation();
    initBillForm();
    initSearchListeners();
    renderAll();
});

// Storage Engine
function loadLocalStorageData() {
    const localBills = localStorage.getItem('sb_bills');
    const localCust = localStorage.getItem('sb_customers');
    const localProd = localStorage.getItem('sb_products');
    const localSet = localStorage.getItem('sb_settings');

    if (localBills) state.bills = JSON.parse(localBills);
    if (localCust) state.customers = JSON.parse(localCust);
    if (localProd) state.products = JSON.parse(localProd);
    if (localSet) state.settings = JSON.parse(localSet);
}

function saveData(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

// Theme Handling
function initTheme() {
    const toggle = document.getElementById('theme-toggle');
    const savedTheme = localStorage.getItem('sb_theme') || 'light';
    
    if (savedTheme === 'dark') {
        document.body.classList.replace('light-theme', 'dark-theme');
        toggle.checked = true;
    }

    toggle.addEventListener('change', (e) => {
        if (e.target.checked) {
            document.body.classList.replace('light-theme', 'dark-theme');
            localStorage.setItem('sb_theme', 'dark');
        } else {
            document.body.classList.replace('dark-theme', 'light-theme');
            localStorage.setItem('sb_theme', 'light');
        }
    });
}

// Navigation Router
function initNavigation() {
    const navButtons = document.querySelectorAll('.nav-btn');
    const sections = document.querySelectorAll('.app-section');
    const sidebar = document.getElementById('sidebar');
    const mobileBtn = document.getElementById('mobile-menu-btn');

    navButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const target = btn.getAttribute('data-target');
            
            navButtons.forEach(b => b.classList.remove('active'));
            sections.forEach(s => s.classList.remove('active-section'));

            btn.classList.add('active');
            document.getElementById(target).classList.add('active-section');

            if (window.innerWidth <= 768) {
                sidebar.classList.remove('open');
            }

            renderAll();
        });
    });

    mobileBtn.addEventListener('click', () => {
        sidebar.classList.toggle('open');
    });
}

function navigateTo(sectionId) {
    const targetBtn = document.querySelector(`[data-target="${sectionId}"]`);
    if (targetBtn) targetBtn.click();
}

// Global Render Coordinator
function renderAll() {
    renderDashboard();
    renderBillsHistory();
    renderCustomers();
    renderProducts();
    renderReports();
    populateSettingsForm();
    populateCustomerDropdown();
}

// Dashboard Controller
function renderDashboard() {
    document.getElementById('dash-total-bills').innerText = state.bills.length;
    
    const todayStr = new Date().toISOString().split('T')[0];
    const todaySales = state.bills
        .filter(b => b.date === todayStr)
        .reduce((sum, b) => sum + parseFloat(b.grandTotal || 0), 0);
    
    document.getElementById('dash-today-sales').innerText = `₹${todaySales.toFixed(2)}`;
    document.getElementById('dash-total-customers').innerText = state.customers.length;
    document.getElementById('dash-total-products').innerText = state.products.length;

    // Recent 5 Bills
    const tbody = document.getElementById('dash-recent-bills-body');
    tbody.innerHTML = '';
    const recent = [...state.bills].reverse().slice(0, 5);

    if (recent.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center">No bills created yet.</td></tr>';
        return;
    }

    recent.forEach(bill => {
        const tr = document.createElement('tr');
        const statusBadge = bill.status === 'Paid' ? 'badge-paid' : 'badge-pending';
        tr.innerHTML = `
            <td><strong>${bill.invoiceNumber}</strong></td>
            <td>${bill.customer.name}</td>
            <td>${bill.date}</td>
            <td>₹${parseFloat(bill.grandTotal).toFixed(2)}</td>
            <td><span class="badge ${statusBadge}">${bill.status}</span></td>
        `;
        tbody.appendChild(tr);
    });
}

// Create Bill Controller & Dynamic Calculations
function initBillForm() {
    const addItemBtn = document.getElementById('add-item-btn');
    const saveBtn = document.getElementById('save-bill-btn');
    const resetBtn = document.getElementById('reset-bill-btn');
    const previewBtn = document.getElementById('preview-bill-btn');
    const taxTypeSelect = document.getElementById('tax-type');
    const custSelect = document.getElementById('customer-select');

    addItemBtn.addEventListener('click', () => addBillItemRow());
    saveBtn.addEventListener('click', () => saveBill());
    resetBtn.addEventListener('click', () => resetBillForm());
    previewBtn.addEventListener('click', () => {
        if (validateBillForm()) {
            openInvoicePreview(getBillFormData());
        }
    });

    taxTypeSelect.addEventListener('change', (e) => {
        const isIGST = e.target.value === 'IGST';
        document.querySelector('.tax-cgst').style.display = isIGST ? 'none' : 'flex';
        document.querySelector('.tax-sgst').style.display = isIGST ? 'none' : 'flex';
        document.querySelector('.tax-igst').style.display = isIGST ? 'flex' : 'none';
        calculateTotals();
    });

    custSelect.addEventListener('change', (e) => {
        const custId = e.target.value;
        if (!custId) return;
        const cust = state.customers.find(c => c.id === custId);
        if (cust) {
            document.getElementById('cust-name').value = cust.name;
            document.getElementById('cust-phone').value = cust.phone;
            document.getElementById('cust-address').value = cust.address || '';
            document.getElementById('cust-gst').value = cust.gst || '';
        }
    });

    document.getElementById('calc-paid').addEventListener('input', calculateTotals);

    // Initial State Setup
    resetBillForm();
}

function resetBillForm() {
    document.getElementById('bill-form-title').innerText = 'Create New Bill';
    document.getElementById('editing-bill-id').value = '';
    
    // Business defaults
    document.getElementById('biz-name').value = state.settings.bizName;
    document.getElementById('biz-phone').value = state.settings.bizPhone;
    document.getElementById('biz-email').value = state.settings.bizEmail;
    document.getElementById('biz-address').value = state.settings.bizAddress;
    document.getElementById('biz-gst').value = state.settings.bizGst;

    // Customer defaults reset
    document.getElementById('customer-select').value = '';
    document.getElementById('cust-name').value = '';
    document.getElementById('cust-phone').value = '';
    document.getElementById('cust-address').value = '';
    document.getElementById('cust-gst').value = '';

    // Meta defaults
    document.getElementById('invoice-number').value = 'INV-' + Date.now().toString().slice(-6);
    document.getElementById('invoice-date').value = new Date().toISOString().split('T')[0];
    document.getElementById('payment-status').value = 'Paid';
    document.getElementById('tax-type').value = 'CGST_SGST';

    // Clear items table
    document.getElementById('items-table-body').innerHTML = '';
    addBillItemRow(); // Add default empty line item
    
    document.getElementById('calc-paid').value = '0.00';
    calculateTotals();
}

function addBillItemRow(data = null) {
    const tbody = document.getElementById('items-table-body');
    const rowId = 'item-' + Date.now() + Math.random().toString(36).substring(2, 4);
    const tr = document.createElement('tr');
    tr.id = rowId;

    let productOptions = '<option value="">Custom Item / Select</option>';
    state.products.forEach(p => {
        productOptions += `<option value="${p.id}">${p.name} (₹${p.price})</option>`;
    });

    tr.innerHTML = `
        <td class="row-number">1</td>
        <td>
            <select class="prod-select mb-5" onchange="onProductSelect('${rowId}', this.value)">
                ${productOptions}
            </select>
            <input type="text" class="item-name" placeholder="Item Name / Description" value="${data ? data.name : ''}" required>
        </td>
        <td><input type="number" class="item-qty" min="1" value="${data ? data.qty : 1}" oninput="calculateTotals()" required></td>
        <td><input type="number" class="item-price" min="0" step="0.01" value="${data ? data.price : 0}" oninput="calculateTotals()" required></td>
        <td><input type="number" class="item-disc" min="0" max="100" value="${data ? data.disc : 0}" oninput="calculateTotals()"></td>
        <td><input type="number" class="item-gst" min="0" max="100" value="${data ? data.gst : 0}" oninput="calculateTotals()"></td>
        <td class="item-amount">₹0.00</td>
        <td><button type="button" class="btn btn-danger btn-sm" onclick="removeBillItemRow('${rowId}')"><i class="fa-solid fa-trash"></i></button></td>
    `;

    tbody.appendChild(tr);
    updateRowIndices();
    calculateTotals();
}

function removeBillItemRow(rowId) {
    const tbody = document.getElementById('items-table-body');
    if (tbody.children.length <= 1) {
        alert("A bill requires at least one line item.");
        return;
    }
    const row = document.getElementById(rowId);
    if (row) row.remove();
    updateRowIndices();
    calculateTotals();
}

function updateRowIndices() {
    const rows = document.querySelectorAll('#items-table-body tr');
    rows.forEach((row, index) => {
        row.querySelector('.row-number').innerText = index + 1;
    });
}

function onProductSelect(rowId, productId) {
    if (!productId) return;
    const prod = state.products.find(p => p.id === productId);
    if (!prod) return;

    const row = document.getElementById(rowId);
    row.querySelector('.item-name').value = prod.name;
    row.querySelector('.item-price').value = prod.price;
    row.querySelector('.item-gst').value = prod.gst;
    calculateTotals();
}

function calculateTotals() {
    const rows = document.querySelectorAll('#items-table-body tr');
    let subtotal = 0;
    let totalDiscount = 0;
    let totalTax = 0;

    rows.forEach(row => {
        const qty = parseFloat(row.querySelector('.item-qty').value) || 0;
        const price = parseFloat(row.querySelector('.item-price').value) || 0;
        const discPct = parseFloat(row.querySelector('.item-disc').value) || 0;
        const gstPct = parseFloat(row.querySelector('.item-gst').value) || 0;

        const rawTotal = qty * price;
        const discVal = rawTotal * (discPct / 100);
        const taxableVal = rawTotal - discVal;
        const taxVal = taxableVal * (gstPct / 100);
        const lineAmount = taxableVal + taxVal;

        row.querySelector('.item-amount').innerText = `₹${lineAmount.toFixed(2)}`;

        subtotal += rawTotal;
        totalDiscount += discVal;
        totalTax += taxVal;
    });

    const taxType = document.getElementById('tax-type').value;
    const grandTotal = (subtotal - totalDiscount) + totalTax;
    const amountPaid = parseFloat(document.getElementById('calc-paid').value) || 0;
    const balanceDue = grandTotal - amountPaid;

    document.getElementById('calc-subtotal').innerText = `₹${subtotal.toFixed(2)}`;
    document.getElementById('calc-discount').innerText = `₹${totalDiscount.toFixed(2)}`;

    if (taxType === 'IGST') {
        document.getElementById('calc-igst').innerText = `₹${totalTax.toFixed(2)}`;
    } else {
        const halfTax = totalTax / 2;
        document.getElementById('calc-cgst').innerText = `₹${halfTax.toFixed(2)}`;
        document.getElementById('calc-sgst').innerText = `₹${halfTax.toFixed(2)}`;
    }

    document.getElementById('calc-grand-total').innerText = `₹${grandTotal.toFixed(2)}`;
    document.getElementById('calc-balance').innerText = `₹${Math.max(0, balanceDue).toFixed(2)}`;
}

// Bill Persistence
function validateBillForm() {
    const custName = document.getElementById('cust-name').value.trim();
    const custPhone = document.getElementById('cust-phone').value.trim();

    if (!custName || !custPhone) {
        alert('Please fill in Customer Name and Phone Number.');
        return false;
    }
    
    // Check if phone format is reasonable
    if (!/^\+?[\d\s-]{8,15}$/.test(custPhone)) {
        alert('Please provide a valid Customer Phone number.');
        return false;
    }

    return true;
}

function getBillFormData() {
    const rows = document.querySelectorAll('#items-table-body tr');
    const items = [];
    rows.forEach(row => {
        items.push({
            name: row.querySelector('.item-name').value,
            qty: parseFloat(row.querySelector('.item-qty').value) || 0,
            price: parseFloat(row.querySelector('.item-price').value) || 0,
            disc: parseFloat(row.querySelector('.item-disc').value) || 0,
            gst: parseFloat(row.querySelector('.item-gst').value) || 0,
        });
    });

    const subtotal = parseFloat(document.getElementById('calc-subtotal').innerText.replace('₹', ''));
    const discount = parseFloat(document.getElementById('calc-discount').innerText.replace('₹', ''));
    const grandTotal = parseFloat(document.getElementById('calc-grand-total').innerText.replace('₹', ''));
    const paid = parseFloat(document.getElementById('calc-paid').value) || 0;
    const taxType = document.getElementById('tax-type').value;

    return {
        id: document.getElementById('editing-bill-id').value || 'bill_' + Date.now(),
        invoiceNumber: document.getElementById('invoice-number').value,
        date: document.getElementById('invoice-date').value,
        status: document.getElementById('payment-status').value,
        taxType: taxType,
        business: {
            name: document.getElementById('biz-name').value,
            phone: document.getElementById('biz-phone').value,
            email: document.getElementById('biz-email').value,
            address: document.getElementById('biz-address').value,
            gst: document.getElementById('biz-gst').value
        },
        customer: {
            name: document.getElementById('cust-name').value,
            phone: document.getElementById('cust-phone').value,
            address: document.getElementById('cust-address').value,
            gst: document.getElementById('cust-gst').value
        },
        items: items,
        subtotal: subtotal,
        discount: discount,
        taxTotal: taxType === 'IGST' 
            ? parseFloat(document.getElementById('calc-igst').innerText.replace('₹', ''))
            : (parseFloat(document.getElementById('calc-cgst').innerText.replace('₹', '')) * 2),
        grandTotal: grandTotal,
        paid: paid,
        balance: grandTotal - paid
    };
}

function saveBill() {
    if (!validateBillForm()) return;

    const billData = getBillFormData();
    const existingIndex = state.bills.findIndex(b => b.id === billData.id);

    if (existingIndex > -1) {
        state.bills[existingIndex] = billData;
    } else {
        state.bills.push(billData);
    }

    saveData('sb_bills', state.bills);
    alert('Bill saved successfully!');
    resetBillForm();
    navigateTo('bills-history-section');
}

// Bills History Controller & Actions
function renderBillsHistory(filterText = '') {
    const tbody = document.getElementById('bills-history-body');
    tbody.innerHTML = '';

    const filtered = state.bills.filter(b => 
        b.invoiceNumber.toLowerCase().includes(filterText.toLowerCase()) ||
        b.customer.name.toLowerCase().includes(filterText.toLowerCase()) ||
        b.date.includes(filterText)
    );

    if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">No bills found.</td></tr>';
        return;
    }

    filtered.forEach(bill => {
        const tr = document.createElement('tr');
        const statusBadge = bill.status === 'Paid' ? 'badge-paid' : 'badge-pending';
        tr.innerHTML = `
            <td><strong>${bill.invoiceNumber}</strong></td>
            <td>${bill.date}</td>
            <td>${bill.customer.name}</td>
            <td>₹${parseFloat(bill.grandTotal).toFixed(2)}</td>
            <td><span class="badge ${statusBadge}">${bill.status}</span></td>
            <td>
                <button class="btn btn-secondary btn-sm" onclick="viewBillDetails('${bill.id}')"><i class="fa-solid fa-eye"></i></button>
                <button class="btn btn-primary btn-sm" onclick="editBill('${bill.id}')"><i class="fa-solid fa-pen"></i></button>
                <button class="btn btn-danger btn-sm" onclick="deleteBill('${bill.id}')"><i class="fa-solid fa-trash"></i></button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function viewBillDetails(billId) {
    const bill = state.bills.find(b => b.id === billId);
    if (bill) openInvoicePreview(bill);
}

function editBill(billId) {
    const bill = state.bills.find(b => b.id === billId);
    if (!bill) return;

    navigateTo('create-bill-section');
    document.getElementById('bill-form-title').innerText = 'Edit Bill (' + bill.invoiceNumber + ')';
    document.getElementById('editing-bill-id').value = bill.id;
    document.getElementById('invoice-number').value = bill.invoiceNumber;
    document.getElementById('invoice-date').value = bill.date;
    document.getElementById('payment-status').value = bill.status;
    document.getElementById('tax-type').value = bill.taxType;

    document.getElementById('biz-name').value = bill.business.name;
    document.getElementById('biz-phone').value = bill.business.phone;
    document.getElementById('biz-email').value = bill.business.email;
    document.getElementById('biz-address').value = bill.business.address;
    document.getElementById('biz-gst').value = bill.business.gst;

    document.getElementById('cust-name').value = bill.customer.name;
    document.getElementById('cust-phone').value = bill.customer.phone;
    document.getElementById('cust-address').value = bill.customer.address;
    document.getElementById('cust-gst').value = bill.customer.gst;

    const tbody = document.getElementById('items-table-body');
    tbody.innerHTML = '';
    bill.items.forEach(item => addBillItemRow(item));

    document.getElementById('calc-paid').value = bill.paid;
    calculateTotals();
}

function deleteBill(billId) {
    if (confirm('Are you sure you want to delete this bill?')) {
        state.bills = state.bills.filter(b => b.id !== billId);
        saveData('sb_bills', state.bills);
        renderAll();
    }
}

// Modal & Invoice Preview Controller
function openInvoicePreview(bill) {
    document.getElementById('inv-view-biz-name').innerText = bill.business.name;
    document.getElementById('inv-view-biz-addr').innerText = bill.business.address;
    document.getElementById('inv-view-biz-phone').innerText = bill.business.phone;
    document.getElementById('inv-view-biz-email').innerText = bill.business.email;
    document.getElementById('inv-view-biz-gst').innerText = bill.business.gst || 'N/A';

    document.getElementById('inv-view-number').innerText = bill.invoiceNumber;
    document.getElementById('inv-view-date').innerText = bill.date;
    document.getElementById('inv-view-status').innerText = bill.status;

    document.getElementById('inv-view-cust-name').innerText = bill.customer.name;
    document.getElementById('inv-view-cust-addr').innerText = bill.customer.address || 'N/A';
    document.getElementById('inv-view-cust-phone').innerText = bill.customer.phone;
    document.getElementById('inv-view-cust-gst').innerText = bill.customer.gst || 'N/A';

    const itemsBody = document.getElementById('inv-view-items-body');
    itemsBody.innerHTML = '';

    bill.items.forEach((item, index) => {
        const raw = item.qty * item.price;
        const disc = raw * (item.disc / 100);
        const tax = (raw - disc) * (item.gst / 100);
        const total = (raw - disc) + tax;

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${index + 1}</td>
            <td>${item.name}</td>
            <td>${item.qty}</td>
            <td>₹${parseFloat(item.price).toFixed(2)}</td>
            <td>${item.disc}%</td>
            <td>${item.gst}%</td>
            <td>₹${total.toFixed(2)}</td>
        `;
        itemsBody.appendChild(tr);
    });

    document.getElementById('inv-view-subtotal').innerText = `₹${bill.subtotal.toFixed(2)}`;
    document.getElementById('inv-view-discount').innerText = `₹${bill.discount.toFixed(2)}`;

    if (bill.taxType === 'IGST') {
        document.getElementById('inv-view-igst-row').style.display = 'flex';
        document.getElementById('inv-view-cgst-row').style.display = 'none';
        document.getElementById('inv-view-sgst-row').style.display = 'none';
        document.getElementById('inv-view-igst').innerText = `₹${bill.taxTotal.toFixed(2)}`;
    } else {
        document.getElementById('inv-view-igst-row').style.display = 'none';
        document.getElementById('inv-view-cgst-row').style.display = 'flex';
        document.getElementById('inv-view-sgst-row').style.display = 'flex';
        const half = bill.taxTotal / 2;
        document.getElementById('inv-view-cgst').innerText = `₹${half.toFixed(2)}`;
        document.getElementById('inv-view-sgst').innerText = `₹${half.toFixed(2)}`;
    }

    document.getElementById('inv-view-grand').innerText = `₹${bill.grandTotal.toFixed(2)}`;
    document.getElementById('inv-view-paid').innerText = `₹${bill.paid.toFixed(2)}`;
    document.getElementById('inv-view-balance').innerText = `₹${bill.balance.toFixed(2)}`;

    document.getElementById('invoice-preview-modal').classList.add('active');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

// Customers Management Controller
function renderCustomers(filterText = '') {
    const tbody = document.getElementById('customers-table-body');
    tbody.innerHTML = '';

    const filtered = state.customers.filter(c => 
        c.name.toLowerCase().includes(filterText.toLowerCase()) ||
        c.phone.includes(filterText)
    );

    if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center">No customers saved.</td></tr>';
        return;
    }

    filtered.forEach(c => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${c.name}</strong></td>
            <td>${c.phone}</td>
            <td>${c.address || '-'}</td>
            <td>${c.gst || '-'}</td>
            <td>
                <button class="btn btn-primary btn-sm" onclick="editCustomer('${c.id}')"><i class="fa-solid fa-pen"></i></button>
                <button class="btn btn-danger btn-sm" onclick="deleteCustomer('${c.id}')"><i class="fa-solid fa-trash"></i></button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function openCustomerModal(id = null) {
    const form = document.getElementById('customer-form');
    form.reset();
    document.getElementById('cust-id').value = '';
    document.getElementById('cust-modal-title').innerText = 'Add New Customer';

    if (id) {
        const c = state.customers.find(item => item.id === id);
        if (c) {
            document.getElementById('cust-id').value = c.id;
            document.getElementById('modal-cust-name').value = c.name;
            document.getElementById('modal-cust-phone').value = c.phone;
            document.getElementById('modal-cust-address').value = c.address;
            document.getElementById('modal-cust-gst').value = c.gst;
            document.getElementById('cust-modal-title').innerText = 'Edit Customer';
        }
    }
    document.getElementById('customer-modal').classList.add('active');
}

function saveCustomer(e) {
    e.preventDefault();
    const id = document.getElementById('cust-id').value;
    const custData = {
        id: id || 'cust_' + Date.now(),
        name: document.getElementById('modal-cust-name').value,
        phone: document.getElementById('modal-cust-phone').value,
        address: document.getElementById('modal-cust-address').value,
        gst: document.getElementById('modal-cust-gst').value
    };

    if (id) {
        const idx = state.customers.findIndex(c => c.id === id);
        state.customers[idx] = custData;
    } else {
        state.customers.push(custData);
    }

    saveData('sb_customers', state.customers);
    closeModal('customer-modal');
    renderAll();
}

function editCustomer(id) { openCustomerModal(id); }

function deleteCustomer(id) {
    if (confirm('Delete customer?')) {
        state.customers = state.customers.filter(c => c.id !== id);
        saveData('sb_customers', state.customers);
        renderAll();
    }
}

function populateCustomerDropdown() {
    const select = document.getElementById('customer-select');
    select.innerHTML = '<option value="">-- Select Saved Customer --</option>';
    state.customers.forEach(c => {
        select.innerHTML += `<option value="${c.id}">${c.name} (${c.phone})</option>`;
    });
}

// Products Management Controller
function renderProducts(filterText = '') {
    const tbody = document.getElementById('products-table-body');
    tbody.innerHTML = '';

    const filtered = state.products.filter(p => 
        p.name.toLowerCase().includes(filterText.toLowerCase()) ||
        p.code.toLowerCase().includes(filterText.toLowerCase())
    );

    if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">No products saved.</td></tr>';
        return;
    }

    filtered.forEach(p => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${p.code}</strong></td>
            <td>${p.name}</td>
            <td>₹${parseFloat(p.price).toFixed(2)}</td>
            <td>${p.gst}%</td>
            <td>${p.stock}</td>
            <td>
                <button class="btn btn-primary btn-sm" onclick="editProduct('${p.id}')"><i class="fa-solid fa-pen"></i></button>
                <button class="btn btn-danger btn-sm" onclick="deleteProduct('${p.id}')"><i class="fa-solid fa-trash"></i></button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function openProductModal(id = null) {
    const form = document.getElementById('product-form');
    form.reset();
    document.getElementById('prod-id').value = '';
    document.getElementById('prod-modal-title').innerText = 'Add New Product';

    if (id) {
        const p = state.products.find(item => item.id === id);
        if (p) {
            document.getElementById('prod-id').value = p.id;
            document.getElementById('modal-prod-code').value = p.code;
            document.getElementById('modal-prod-name').value = p.name;
            document.getElementById('modal-prod-price').value = p.price;
            document.getElementById('modal-prod-gst').value = p.gst;
            document.getElementById('modal-prod-stock').value = p.stock;
            document.getElementById('prod-modal-title').innerText = 'Edit Product';
        }
    }
    document.getElementById('product-modal').classList.add('active');
}

function saveProduct(e) {
    e.preventDefault();
    const id = document.getElementById('prod-id').value;
    const prodData = {
        id: id || 'prod_' + Date.now(),
        code: document.getElementById('modal-prod-code').value,
        name: document.getElementById('modal-prod-name').value,
        price: parseFloat(document.getElementById('modal-prod-price').value),
        gst: parseFloat(document.getElementById('modal-prod-gst').value),
        stock: parseInt(document.getElementById('modal-prod-stock').value)
    };

    if (id) {
        const idx = state.products.findIndex(p => p.id === id);
        state.products[idx] = prodData;
    } else {
        state.products.push(prodData);
    }

    saveData('sb_products', state.products);
    closeModal('product-modal');
    renderAll();
}

function editProduct(id) { openProductModal(id); }

function deleteProduct(id) {
    if (confirm('Delete product?')) {
        state.products = state.products.filter(p => p.id !== id);
        saveData('sb_products', state.products);
        renderAll();
    }
}

// Search Filtering Wiring
function initSearchListeners() {
    document.getElementById('search-bills').addEventListener('input', (e) => {
        renderBillsHistory(e.target.value);
    });

    document.getElementById('search-customers').addEventListener('input', (e) => {
        renderCustomers(e.target.value);
    });

    document.getElementById('search-products').addEventListener('input', (e) => {
        renderProducts(e.target.value);
    });
}

// Reports & Analytics Engine
function renderReports() {
    const totalSales = state.bills.reduce((sum, b) => sum + (b.grandTotal || 0), 0);
    const totalPaid = state.bills.reduce((sum, b) => sum + (b.paid || 0), 0);
    const totalPending = state.bills.reduce((sum, b) => sum + (b.balance || 0), 0);

    document.getElementById('rep-total-sales').innerText = `₹${totalSales.toFixed(2)}`;
    document.getElementById('rep-paid-amount').innerText = `₹${totalPaid.toFixed(2)}`;
    document.getElementById('rep-pending-amount').innerText = `₹${totalPending.toFixed(2)}`;

    // Generate Custom CSS Bar Chart for Sales by Last 5 Bills
    const barChartContainer = document.getElementById('reports-bar-chart');
    barChartContainer.innerHTML = '';

    const recentBills = [...state.bills].slice(-5);
    const maxVal = Math.max(...recentBills.map(b => b.grandTotal), 100);

    if (recentBills.length === 0) {
        barChartContainer.innerHTML = '<p class="text-center w-100">Insufficient data for chart.</p>';
        return;
    }

    recentBills.forEach(b => {
        const pct = (b.grandTotal / maxVal) * 100;
        const group = document.createElement('div');
        group.className = 'bar-group';
        group.innerHTML = `
            <div class="bar" style="height: ${pct}%" title="₹${b.grandTotal.toFixed(2)}"></div>
            <span class="bar-label">${b.invoiceNumber}</span>
        `;
        barChartContainer.appendChild(group);
    });
}

// Settings Engine
function populateSettingsForm() {
    document.getElementById('set-biz-name').value = state.settings.bizName;
    document.getElementById('set-biz-phone').value = state.settings.bizPhone;
    document.getElementById('set-biz-email').value = state.settings.bizEmail;
    document.getElementById('set-biz-address').value = state.settings.bizAddress;
    document.getElementById('set-biz-gst').value = state.settings.bizGst;
}

function saveDefaultSettings(e) {
    e.preventDefault();
    state.settings = {
        bizName: document.getElementById('set-biz-name').value,
        bizPhone: document.getElementById('set-biz-phone').value,
        bizEmail: document.getElementById('set-biz-email').value,
        bizAddress: document.getElementById('set-biz-address').value,
        bizGst: document.getElementById('set-biz-gst').value
    };

    saveData('sb_settings', state.settings);
    alert('Settings updated successfully!');
}