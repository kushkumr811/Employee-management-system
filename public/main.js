// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    // Set current date for date inputs
    setCurrentDates();
    
    // Initialize navigation
    initNavigation();
    
    // Initialize modals
    initModals();
    
    // Initialize forms
    initForms();
    
    // Load dashboard data
    loadDashboardData();
    
    // Load employee data
    loadEmployees();
    
    // Populate year dropdowns
    populateYearDropdowns();
});

// Navigation Functions
function initNavigation() {
    const navItems = document.querySelectorAll('nav li');
    navItems.forEach(item => {
        item.addEventListener('click', function() {
            const sectionId = this.getAttribute('data-section');
            
            // Update active nav item
            navItems.forEach(nav => nav.classList.remove('active'));
            this.classList.add('active');
            
            // Show selected section
            const sections = document.querySelectorAll('main section');
            sections.forEach(section => section.classList.remove('active'));
            document.getElementById(sectionId).classList.add('active');
            
            // Load section-specific data
            if (sectionId === 'employees') {
                loadEmployees();
            } else if (sectionId === 'attendance') {
                loadAttendanceForDate();
            } else if (sectionId === 'payslips') {
                loadPayslipsForPeriod();
            }
        });
    });
}

// Modal Functions
function initModals() {
    // Employee Modal
    const employeeModal = document.getElementById('employee-modal');
    const addEmployeeBtn = document.getElementById('add-employee-btn');
    const cancelEmployeeBtn = document.getElementById('cancel-employee');
    const employeeModalClose = employeeModal.querySelector('.close');
    
    addEmployeeBtn.addEventListener('click', function() {
        document.getElementById('employee-form-title').textContent = 'Add New Employee';
        document.getElementById('employee-form').reset();
        document.getElementById('employee-id').value = '';
        document.getElementById('joining-date').valueAsDate = new Date();
        employeeModal.style.display = 'block';
    });
    
    cancelEmployeeBtn.addEventListener('click', function() {
        employeeModal.style.display = 'none';
    });
    
    employeeModalClose.addEventListener('click', function() {
        employeeModal.style.display = 'none';
    });
    
    // Attendance Modal
    const attendanceModal = document.getElementById('attendance-modal');
    const recordAttendanceBtn = document.getElementById('record-attendance-btn');
    const cancelAttendanceBtn = document.getElementById('cancel-attendance');
    const attendanceModalClose = attendanceModal.querySelector('.close');
    
    recordAttendanceBtn.addEventListener('click', function() {
        document.getElementById('attendance-form-title').textContent = 'Record Attendance';
        document.getElementById('attendance-form').reset();
        document.getElementById('attendance-id').value = '';
        document.getElementById('attendance-date-input').valueAsDate = new Date();
        loadEmployeeOptions();
        attendanceModal.style.display = 'block';
    });
    
    cancelAttendanceBtn.addEventListener('click', function() {
        attendanceModal.style.display = 'none';
    });
    
    attendanceModalClose.addEventListener('click', function() {
        attendanceModal.style.display = 'none';
    });
    
    // Attendance status change event
    const attendanceStatus = document.getElementById('attendance-status');
    attendanceStatus.addEventListener('change', function() {
        const hoursGroup = document.getElementById('hours-group');
        const hoursWorked = document.getElementById('hours-worked');
        
        if (this.value === 'Present') {
            hoursWorked.value = 8;
            hoursGroup.style.display = 'block';
        } else if (this.value === 'Half-Day') {
            hoursWorked.value = 4;
            hoursGroup.style.display = 'block';
        } else if (this.value === 'Absent') {
            hoursWorked.value = 0;
            hoursGroup.style.display = 'none';
        } else if (this.value === 'Leave') {
            hoursWorked.value = 0;
            hoursGroup.style.display = 'none';
        }
    });
    
    // Generate Payslips Modal
    const generatePayslipsModal = document.getElementById('generate-payslips-modal');
    const generatePayslipsBtn = document.getElementById('generate-payslips-btn');
    const cancelGeneratePayslipsBtn = document.getElementById('cancel-generate-payslips');
    const generatePayslipsModalClose = generatePayslipsModal.querySelector('.close');
    
    generatePayslipsBtn.addEventListener('click', function() {
        // Set current month and year
        const now = new Date();
        document.getElementById('payslips-month-select').value = now.getMonth() + 1;
        
        const currentYear = now.getFullYear();
        const yearSelect = document.getElementById('payslips-year-select');
        yearSelect.innerHTML = '';
        
        for (let year = currentYear - 2; year <= currentYear; year++) {
            const option = document.createElement('option');
            option.value = year;
            option.textContent = year;
            if (year === currentYear) option.selected = true;
            yearSelect.appendChild(option);
        }
        
        generatePayslipsModal.style.display = 'block';
    });
    
    cancelGeneratePayslipsBtn.addEventListener('click', function() {
        generatePayslipsModal.style.display = 'none';
    });
    
    generatePayslipsModalClose.addEventListener('click', function() {
        generatePayslipsModal.style.display = 'none';
    });
    
    // View Payslip Modal
    const viewPayslipModal = document.getElementById('view-payslip-modal');
    const closePayslipBtn = document.getElementById('close-payslip');
    const viewPayslipModalClose = viewPayslipModal.querySelector('.close');
    
    closePayslipBtn.addEventListener('click', function() {
        viewPayslipModal.style.display = 'none';
    });
    
    viewPayslipModalClose.addEventListener('click', function() {
        viewPayslipModal.style.display = 'none';
    });
    
    // Send Payslip button
    const sendPayslipBtn = document.getElementById('send-payslip');
    sendPayslipBtn.addEventListener('click', function() {
        const payslipId = this.getAttribute('data-id');
        sendPayslip(payslipId);
    });
    
    // Print Payslip button
    const printPayslipBtn = document.getElementById('print-payslip');
    printPayslipBtn.addEventListener('click', function() {
        const iframe = document.getElementById('payslip-iframe');
        iframe.contentWindow.print();
    });
    
    // Close modals when clicking outside
    window.addEventListener('click', function(event) {
        if (event.target === employeeModal) {
            employeeModal.style.display = 'none';
        } else if (event.target === attendanceModal) {
            attendanceModal.style.display = 'none';
        } else if (event.target === generatePayslipsModal) {
            generatePayslipsModal.style.display = 'none';
        } else if (event.target === viewPayslipModal) {
            viewPayslipModal.style.display = 'none';
        }
    });
}

// Form Initialization and Handling
function initForms() {
    // Employee Form
    const employeeForm = document.getElementById('employee-form');
    employeeForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const employeeId = document.getElementById('employee-id').value;
        const formData = {
            name: document.getElementById('name').value,
            position: document.getElementById('position').value,
            email: document.getElementById('email').value,
            phone: document.getElementById('phone').value,
            address: document.getElementById('address').value,
            joiningDate: document.getElementById('joining-date').value,
            salary: document.getElementById('salary').value,
            status: document.getElementById('status').value
        };
        
        if (employeeId) {
            // Update existing employee
            updateEmployee(employeeId, formData);
        } else {
            // Create new employee
            createEmployee(formData);
        }
    });
    
    // Attendance Form
    const attendanceForm = document.getElementById('attendance-form');
    attendanceForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const attendanceId = document.getElementById('attendance-id').value;
        const formData = {
            employee: document.getElementById('employee-select').value,
            date: document.getElementById('attendance-date-input').value,
            status: document.getElementById('attendance-status').value,
            hoursWorked: document.getElementById('hours-worked').value,
            notes: document.getElementById('attendance-notes').value
        };
        
        if (attendanceId) {
            // Update existing attendance
            updateAttendance(attendanceId, formData);
        } else {
            // Create new attendance
            recordAttendance(formData);
        }
    });
    
    // Generate Payslips Form
    const generatePayslipsForm = document.getElementById('generate-payslips-form');
    generatePayslipsForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const formData = {
            month: document.getElementById('payslips-month-select').value,
            year: document.getElementById('payslips-year-select').value
        };
        
        generatePayslips(formData);
    });
    
    // Date filter for attendance
    const attendanceDate = document.getElementById('attendance-date');
    attendanceDate.addEventListener('change', function() {
        loadAttendanceForDate();
    });
    
    // Period filter for payslips
    const payslipsMonth = document.getElementById('payslips-month');
    const payslipsYear = document.getElementById('payslips-year');
    
    payslipsMonth.addEventListener('change', function() {
        loadPayslipsForPeriod();
    });
    
    payslipsYear.addEventListener('change', function() {
        loadPayslipsForPeriod();
    });
    
    // Settings forms
    const systemSettingsForm = document.getElementById('system-settings-form');
    systemSettingsForm.addEventListener('submit', function(e) {
        e.preventDefault();
        // In a real app, this would save to server or localStorage
        alert('System preferences saved!');
    });
    
    // Employee search
    const employeeSearch = document.getElementById('employee-search');
    employeeSearch.addEventListener('input', function() {
        const searchTerm = this.value.toLowerCase();
        const rows = document.querySelectorAll('#employees-table tbody tr');
        
        rows.forEach(row => {
            const name = row.querySelector('td:first-child').textContent.toLowerCase();
            const position = row.querySelector('td:nth-child(2)').textContent.toLowerCase();
            const email = row.querySelector('td:nth-child(3)').textContent.toLowerCase();
            
            if (name.includes(searchTerm) || position.includes(searchTerm) || email.includes(searchTerm)) {
                row.style.display = '';
            } else {
                row.style.display = 'none';
            }
        });
    });
}

// API Functions - Employees
function loadEmployees() {
    fetch('/api/employees')
        .then(response => response.json())
        .then(data => {
            const tableBody = document.querySelector('#employees-table tbody');
            tableBody.innerHTML = '';
            
            data.forEach(employee => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${employee.name}</td>
                    <td>${employee.position}</td>
                    <td>${employee.email || 'N/A'}</td>
                    <td>${employee.phone || 'N/A'}</td>
                    <td><span class="status-badge ${employee.status.toLowerCase()}">${employee.status}</span></td>
                    <td>
                        <button class="btn primary edit-employee" data-id="${employee._id}"><i class="fas fa-edit"></i></button>
                        <button class="btn danger delete-employee" data-id="${employee._id}"><i class="fas fa-trash"></i></button>
                    </td>
                `;
                tableBody.appendChild(row);
            });
            
            // Update dashboard counter
            document.getElementById('total-employees').textContent = data.length;
            
            // Add event listeners to edit and delete buttons
            addEmployeeActionListeners();
        })
        .catch(error => console.error('Error loading employees:', error));
}

function addEmployeeActionListeners() {
    // Edit employee buttons
    const editButtons = document.querySelectorAll('.edit-employee');
    editButtons.forEach(button => {
        button.addEventListener('click', function() {
            const employeeId = this.getAttribute('data-id');
            loadEmployeeForEdit(employeeId);
        });
    });
    
    // Delete employee buttons
    const deleteButtons = document.querySelectorAll('.delete-employee');
    deleteButtons.forEach(button => {
        button.addEventListener('click', function() {
            const employeeId = this.getAttribute('data-id');
            if (confirm('Are you sure you want to delete this employee?')) {
                deleteEmployee(employeeId);
            }
        });
    });
}

function loadEmployeeForEdit(employeeId) {
    fetch(`/api/employees/${employeeId}`)
        .then(response => response.json())
        .then(employee => {
            document.getElementById('employee-form-title').textContent = 'Edit Employee';
            document.getElementById('employee-id').value = employee._id;
            document.getElementById('name').value = employee.name;
            document.getElementById('position').value = employee.position;
            document.getElementById('email').value = employee.email || '';
            document.getElementById('phone').value = employee.phone || '';
            document.getElementById('address').value = employee.address || '';
            document.getElementById('joining-date').value = employee.joiningDate ? new Date(employee.joiningDate).toISOString().split('T')[0] : '';
            document.getElementById('salary').value = employee.salary;
            document.getElementById('status').value = employee.status;
            
            document.getElementById('employee-modal').style.display = 'block';
        })
        .catch(error => console.error('Error loading employee for edit:', error));
}

function createEmployee(formData) {
    fetch('/api/employees', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
    })
    .then(response => response.json())
    .then(data => {
        document.getElementById('employee-modal').style.display = 'none';
        loadEmployees();
        alert('Employee added successfully!');
    })
    .catch(error => console.error('Error creating employee:', error));
}

function updateEmployee(employeeId, formData) {
    fetch(`/api/employees/${employeeId}`, {
        method: 'PATCH',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
    })
    .then(response => response.json())
    .then(data => {
        document.getElementById('employee-modal').style.display = 'none';
        loadEmployees();
        alert('Employee updated successfully!');
    })
    .catch(error => console.error('Error updating employee:', error));
}

function deleteEmployee(employeeId) {
    fetch(`/api/employees/${employeeId}`, {
        method: 'DELETE'
    })
    .then(response => response.json())
    .then(data => {
        loadEmployees();
        alert('Employee deleted successfully!');
    })
    .catch(error => console.error('Error deleting employee:', error));
}

// API Functions - Attendance
function loadAttendanceForDate() {
    const dateInput = document.getElementById('attendance-date');
    const date = dateInput.value;
    
    fetch(`/api/attendance/date/${date}`)
        .then(response => response.json())
        .then(data => {
            const tableBody = document.querySelector('#attendance-table tbody');
            tableBody.innerHTML = '';
            
            data.forEach(attendance => {
                const row = document.createElement('tr');
                const attendanceDate = new Date(attendance.date).toLocaleDateString();
                row.innerHTML = `
                    <td>${attendance.employee ? attendance.employee.name : 'Unknown'}</td>
                    <td>${attendanceDate}</td>
                    <td><span class="status-badge ${attendance.status.toLowerCase()}">${attendance.status}</span></td>
                    <td>${attendance.hoursWorked}</td>
                    <td>${attendance.notes || '-'}</td>
                    <td>
                        <button class="btn primary edit-attendance" data-id="${attendance._id}"><i class="fas fa-edit"></i></button>
                        <button class="btn danger delete-attendance" data-id="${attendance._id}"><i class="fas fa-trash"></i></button>
                    </td>
                `;
                tableBody.appendChild(row);
            });
            
            // Update dashboard counter if today's date
            const today = new Date().toISOString().split('T')[0];
            if (date === today) {
                const presentCount = data.filter(a => a.status === 'Present' || a.status === 'Half-Day').length;
                document.getElementById('present-today').textContent = presentCount;
            }
            
            // Add event listeners to edit and delete buttons
            addAttendanceActionListeners();
        })
        .catch(error => console.error('Error loading attendance:', error));
}

function loadEmployeeOptions() {
    fetch('/api/employees')
        .then(response => response.json())
        .then(data => {
            const selectElement = document.getElementById('employee-select');
            selectElement.innerHTML = '<option value="">Select Employee</option>';
            
            data.forEach(employee => {
                const option = document.createElement('option');
                option.value = employee._id;
                option.textContent = employee.name;
                selectElement.appendChild(option);
            });
        })
        .catch(error => console.error('Error loading employee options:', error));
}

function addAttendanceActionListeners() {
    // Edit attendance buttons
    const editButtons = document.querySelectorAll('.edit-attendance');
    editButtons.forEach(button => {
        button.addEventListener('click', function() {
            const attendanceId = this.getAttribute('data-id');
            loadAttendanceForEdit(attendanceId);
        });
    });
    
    // Delete attendance buttons
    const deleteButtons = document.querySelectorAll('.delete-attendance');
    deleteButtons.forEach(button => {
        button.addEventListener('click', function() {
            const attendanceId = this.getAttribute('data-id');
            if (confirm('Are you sure you want to delete this attendance record?')) {
                deleteAttendance(attendanceId);
            }
        });
    });
}

function loadAttendanceForEdit(attendanceId) {
    fetch(`/api/attendance/${attendanceId}`)
        .then(response => response.json())
        .then(attendance => {
            loadEmployeeOptions().then(() => {
                document.getElementById('attendance-form-title').textContent = 'Edit Attendance';
                document.getElementById('attendance-id').value = attendance._id;
                document.getElementById('employee-select').value = attendance.employee;
                document.getElementById('attendance-date-input').value = new Date(attendance.date).toISOString().split('T')[0];
                document.getElementById('attendance-status').value = attendance.status;
                document.getElementById('hours-worked').value = attendance.hoursWorked;
                document.getElementById('attendance-notes').value = attendance.notes || '';
                
                // Show/hide hours based on status
                const hoursGroup = document.getElementById('hours-group');
                if (attendance.status === 'Absent' || attendance.status === 'Leave') {
                    hoursGroup.style.display = 'none';
                } else {
                    hoursGroup.style.display = 'block';
                }
                
                document.getElementById('attendance-modal').style.display = 'block';
            });
        })
        .catch(error => console.error('Error loading attendance for edit:', error));
}

function recordAttendance(formData) {
    fetch('/api/attendance', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
    })
    .then(response => response.json())
    .then(data => {
        document.getElementById('attendance-modal').style.display = 'none';
        loadAttendanceForDate();
        alert('Attendance recorded successfully!');
    })
    .catch(error => console.error('Error recording attendance:', error));
}

function updateAttendance(attendanceId, formData) {
    fetch(`/api/attendance/${attendanceId}`, {
        method: 'PATCH',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
    })
    .then(response => response.json())
    .then(data => {
        document.getElementById('attendance-modal').style.display = 'none';
        loadAttendanceForDate();
        alert('Attendance updated successfully!');
    })
    .catch(error => console.error('Error updating attendance:', error));
}

function deleteAttendance(attendanceId) {
    fetch(`/api/attendance/${attendanceId}`, {
        method: 'DELETE'
    })
    .then(response => response.json())
    .then(data => {
        loadAttendanceForDate();
        alert('Attendance record deleted successfully!');
    })
    .catch(error => console.error('Error deleting attendance:', error));
}

// API Functions - Payslips
function loadPayslipsForPeriod() {
    const month = document.getElementById('payslips-month').value;
    const year = document.getElementById('payslips-year').value;
    
    fetch(`/api/payroll/payslips/period/${month}/${year}`)
        .then(response => response.json())
        .then(data => {
            const tableBody = document.querySelector('#payslips-table tbody');
            tableBody.innerHTML = '';
            
            data.forEach(payslip => {
                const row = document.createElement('tr');
                const period = `${getMonthName(payslip.month)} ${payslip.year}`;
                row.innerHTML = `
                    <td>${payslip.employee ? payslip.employee.name : 'Unknown'}</td>
                    <td>${period}</td>
                    <td>${payslip.daysWorked}</td>
                    <td>${payslip.totalHours}</td>
                    <td>₹${payslip.totalAmount.toLocaleString()}</td>
                    <td><span class="status-badge ${payslip.status.toLowerCase()}">${payslip.status}</span></td>
                    <td>
                        <button class="btn primary view-payslip" data-id="${payslip._id}"><i class="fas fa-eye"></i> View</button>
                        ${payslip.status === 'Generated' ? 
                            `<button class="btn primary send-payslip-btn" data-id="${payslip._id}"><i class="fas fa-envelope"></i></button>` : 
                            ''
                        }
                    </td>
                `;
                tableBody.appendChild(row);
            });
            
            // Update dashboard counter
            document.getElementById('total-payslips').textContent = data.length;
            
            // Add event listeners to payslip buttons
            addPayslipActionListeners();
        })
        .catch(error => console.error('Error loading payslips:', error));
}

function addPayslipActionListeners() {
    // View payslip buttons
    const viewButtons = document.querySelectorAll('.view-payslip');
    viewButtons.forEach(button => {
        button.addEventListener('click', function() {
            const payslipId = this.getAttribute('data-id');
            viewPayslip(payslipId);
        });
    });
    
    // Send payslip buttons from the table
    const sendButtons = document.querySelectorAll('.send-payslip-btn');
    sendButtons.forEach(button => {
        button.addEventListener('click', function() {
            const payslipId = this.getAttribute('data-id');
            sendPayslip(payslipId);
        });
    });
}

function viewPayslip(payslipId) {
    // Set the payslip ID for the send button
    document.getElementById('send-payslip').setAttribute('data-id', payslipId);
    
    // Load the payslip HTML into the iframe
    const iframe = document.getElementById('payslip-iframe');
    iframe.src = `/api/payroll/payslips/${payslipId}/html`;
    
    // Show the modal
    document.getElementById('view-payslip-modal').style.display = 'block';
}

function sendPayslip(payslipId) {
    fetch(`/api/payroll/payslips/${payslipId}/send`, {
        method: 'POST'
    })
    .then(response => response.json())
    .then(data => {
        alert('Payslip sent successfully!');
        loadPayslipsForPeriod();
    })
    .catch(error => console.error('Error sending payslip:', error));
}

function generatePayslips(formData) {
    fetch('/api/payroll/generate-payslips', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
    })
    .then(response => response.json())
    .then(data => {
        document.getElementById('generate-payslips-modal').style.display = 'none';
        loadPayslipsForPeriod();
        alert(`${data.message}`);
    })
    .catch(error => {
        console.error('Error generating payslips:', error);
        alert('Error: Could not generate payslips. Please try again.');
    });
}

// Dashboard Functions
function loadDashboardData() {
    // Load total employees
    fetch('/api/employees')
        .then(response => response.json())
        .then(data => {
            document.getElementById('total-employees').textContent = data.length;
        })
        .catch(error => console.error('Error loading employee count:', error));
    
    // Load present today
    const today = new Date().toISOString().split('T')[0];
    fetch(`/api/attendance/date/${today}`)
        .then(response => response.json())
        .then(data => {
            const presentCount = data.filter(a => a.status === 'Present' || a.status === 'Half-Day').length;
            document.getElementById('present-today').textContent = presentCount;
        })
        .catch(error => console.error('Error loading attendance count:', error));
    
    // Load total hours this month
    document.getElementById('total-hours').textContent = '180';
    
    // Load total payslips generated this month
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();
    
    fetch(`/api/payroll/payslips/period/${month}/${year}`)
        .then(response => response.json())
        .then(data => {
            document.getElementById('total-payslips').textContent = data.length;
        })
        .catch(error => console.error('Error loading payslip count:', error));
}

// Utility Functions
function setCurrentDates() {
    const today = new Date().toISOString().split('T')[0];
    
    // Set attendance date filter to today
    const attendanceDate = document.getElementById('attendance-date');
    if (attendanceDate) attendanceDate.value = today;
    
    // Set current month and year for payslips filter
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();
    
    const payslipsMonth = document.getElementById('payslips-month');
    if (payslipsMonth) payslipsMonth.value = currentMonth;
    
    const payslipsYear = document.getElementById('payslips-year');
    if (payslipsYear) {
        // Clear existing options
        payslipsYear.innerHTML = '';
        
        // Add options for the past 3 years and current year
        for (let year = currentYear - 2; year <= currentYear; year++) {
            const option = document.createElement('option');
            option.value = year;
            option.textContent = year;
            if (year === currentYear) option.selected = true;
            payslipsYear.appendChild(option);
        }
    }
}

function populateYearDropdowns() {
    const currentYear = new Date().getFullYear();
    const yearDropdowns = [
        document.getElementById('payslips-year')
    ];
    
    yearDropdowns.forEach(dropdown => {
        if (dropdown) {
            dropdown.innerHTML = '';
            for (let year = currentYear - 2; year <= currentYear; year++) {
                const option = document.createElement('option');
                option.value = year;
                option.textContent = year;
                if (year === currentYear) option.selected = true;
                dropdown.appendChild(option);
            }
        }
    });
}

function getMonthName(monthNumber) {
    const months = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];
    return months[monthNumber - 1];
}