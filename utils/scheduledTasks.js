const cron = require('node-cron');
const Payslip = require('../models/Payslip');
const Employee = require('../models/Employee');
const Attendance = require('../models/Attendance');
const nodemailer = require('nodemailer');

// Configure nodemailer
let transporter;
// Track attendance counts to trigger payslip generation
let attendanceCounter = {};

function setupMailer() {
    // Create transporter using SMTP settings from .env
    transporter = nodemailer.createTransport({
        host: process.env.SMTP_SERVER,
        port: process.env.SMTP_PORT,
        secure: process.env.SMTP_PORT === '465', // true for 465, false for other ports
        auth: {
            user: process.env.SMTP_USERNAME,
            pass: process.env.SMTP_PASSWORD,
        },
    });
    
    console.log('Nodemailer configured with SMTP server for scheduled tasks');
}

// Helper function to generate payslip HTML
function generatePayslipHTML(payslip, monthNames) {
    return `
    <!DOCTYPE html>
    <html>
    <head>
        <title>Payslip - ${payslip.employee.name} - ${monthNames[payslip.month - 1]} ${payslip.year}</title>
        <style>
            body { font-family: Arial, sans-serif; margin: 0; padding: 20px; color: #333; }
            .payslip { max-width: 800px; margin: 0 auto; border: 1px solid #ddd; padding: 20px; }
            .header { text-align: center; margin-bottom: 20px; border-bottom: 2px solid #2980b9; padding-bottom: 10px; }
            .company-name { font-size: 24px; font-weight: bold; color: #2980b9; }
            .payslip-title { font-size: 20px; margin: 10px 0; }
            .info-section { margin: 15px 0; }
            .info-row { display: flex; margin-bottom: 8px; }
            .info-label { font-weight: bold; width: 150px; }
            .info-value { flex: 1; }
            .summary { margin-top: 30px; border-top: 1px solid #eee; padding-top: 20px; }
            .summary-table { width: 100%; border-collapse: collapse; }
            .summary-table th, .summary-table td { padding: 8px; text-align: left; border-bottom: 1px solid #eee; }
            .total-row { font-weight: bold; }
            .footer { margin-top: 30px; font-size: 12px; color: #777; text-align: center; }
        </style>
    </head>
    <body>
        <div class="payslip">
            <div class="header">
                <div class="company-name">Public English Boarding School</div>
                <div class="payslip-title">Payslip for ${monthNames[payslip.month - 1]} ${payslip.year}</div>
            </div>
            
            <div class="info-section">
                <h3>Employee Information</h3>
                <div class="info-row">
                    <div class="info-label">Name:</div>
                    <div class="info-value">${payslip.employee.name}</div>
                </div>
                <div class="info-row">
                    <div class="info-label">Position:</div>
                    <div class="info-value">${payslip.employee.position}</div>
                </div>
                <div class="info-row">
                    <div class="info-label">Email:</div>
                    <div class="info-value">${payslip.employee.email || 'N/A'}</div>
                </div>
                <div class="info-row">
                    <div class="info-label">Phone:</div>
                    <div class="info-value">${payslip.employee.phone || 'N/A'}</div>
                </div>
                <div class="info-row">
                    <div class="info-label">Joining Date:</div>
                    <div class="info-value">${new Date(payslip.employee.joiningDate).toLocaleDateString()}</div>
                </div>
            </div>
            
            <div class="info-section">
                <h3>Payslip Details</h3>
                <div class="info-row">
                    <div class="info-label">Pay Period:</div>
                    <div class="info-value">${monthNames[payslip.month - 1]} ${payslip.year}</div>
                </div>
                <div class="info-row">
                    <div class="info-label">Days Worked:</div>
                    <div class="info-value">${payslip.daysWorked}</div>
                </div>
                <div class="info-row">
                    <div class="info-label">Hourly Rate:</div>
                    <div class="info-value">₹${payslip.hourlyRate.toLocaleString()}</div>
                </div>
            </div>
            
            <div class="summary">
                <h3>Payment Summary</h3>
                <table class="summary-table">
                    <thead>
                        <tr>
                            <th>Description</th>
                            <th>Hours</th>
                            <th>Rate</th>
                            <th>Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Regular Hours</td>
                            <td>${payslip.totalHours}</td>
                            <td>₹${payslip.hourlyRate.toLocaleString()}</td>
                            <td>₹${payslip.totalAmount.toLocaleString()}</td>
                        </tr>
                        <tr class="total-row">
                            <td colspan="3">Total Earnings</td>
                            <td>₹${payslip.totalAmount.toLocaleString()}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            
            <div class="footer">
                <p>This is an automatically generated payslip. Generated on ${new Date(payslip.generatedDate).toLocaleDateString()}.</p>
                <p>Public English Boarding School</p>
            </div>
        </div>
    </body>
    </html>
    `;
}

// Function to generate payslip for a specific employee
async function generatePayslipForEmployee(employeeId) {
    console.log(`Generating payslip for employee ID: ${employeeId}`);
    
    const now = new Date();
    const month = now.getMonth() + 1; // Month is 0-indexed in JavaScript
    const year = now.getFullYear();
    
    try {
        // Get employee details
        const employee = await Employee.findById(employeeId);
        if (!employee) {
            console.error(`Employee with ID ${employeeId} not found`);
            return;
        }
        
        // Check if payslip already exists for this employee in this month/year
        const existingPayslip = await Payslip.findOne({
            employee: employeeId,
            month: month,
            year: year
        });

        if (existingPayslip) {
            console.log(`Payslip already exists for ${employee.name} for ${month}/${year}`);
            return;
        }

        // Calculate total hours worked in the month
        const startDate = new Date(year, month - 1, 1); // Month is 0-indexed in Date
        const endDate = new Date(year, month, 0); // Last day of the month

        const attendanceRecords = await Attendance.find({
            employee: employeeId,
            date: { $gte: startDate, $lte: endDate },
            status: { $in: ['Present', 'Half-Day'] } // Only consider days when employee was present
        });

        let totalHours = 0;
        attendanceRecords.forEach(record => {
            totalHours += record.hoursWorked;
        });

        // Create new payslip
        const payslip = new Payslip({
            employee: employeeId,
            month: month,
            year: year,
            totalHours: totalHours,
            hourlyRate: employee.salary || 1000, // Use employee's salary or default
            totalAmount: totalHours * (employee.salary || 1000),
            daysWorked: attendanceRecords.length,
            status: 'Generated',
            generatedDate: new Date()
        });

        await payslip.save();
        console.log(`Generated payslip for ${employee.name}`);
        
        // Send the payslip immediately
        setTimeout(() => {
            sendPayslip(payslip._id);
        }, 2000); // Small delay to ensure the payslip is saved
        
        return payslip;
        
    } catch (err) {
        console.error(`Error generating payslip for employee ${employeeId}:`, err.message);
        return null;
    }
}

// Function to generate payslips for all active employees
async function generatePayslips() {
    console.log('Starting automatic payslip generation');
    
    const now = new Date();
    const month = now.getMonth() + 1; // Month is 0-indexed in JavaScript
    const year = now.getFullYear();
    
    try {
        // Get all active employees
        const employees = await Employee.find({ status: 'Active' });
        
        console.log(`Found ${employees.length} active employees`);
        
        let generatedCount = 0;
        let skippedCount = 0;
        
        // For each employee, generate a payslip if it doesn't exist
        for (const employee of employees) {
            try {
                // Check if payslip already exists for this employee in this month/year
                const existingPayslip = await Payslip.findOne({
                    employee: employee._id,
                    month: month,
                    year: year
                });

                if (existingPayslip) {
                    console.log(`Payslip already exists for ${employee.name} for ${month}/${year}`);
                    skippedCount++;
                    continue;
                }

                // Calculate total hours worked in the month
                const startDate = new Date(year, month - 1, 1); // Month is 0-indexed in Date
                const endDate = new Date(year, month, 0); // Last day of the month

                const attendanceRecords = await Attendance.find({
                    employee: employee._id,
                    date: { $gte: startDate, $lte: endDate },
                    status: { $in: ['Present', 'Half-Day'] } // Only consider days when employee was present
                });

                let totalHours = 0;
                attendanceRecords.forEach(record => {
                    totalHours += record.hoursWorked;
                });

                // Create new payslip
                const payslip = new Payslip({
                    employee: employee._id,
                    month: month,
                    year: year,
                    totalHours: totalHours,
                    hourlyRate: employee.salary || 1000, // Use employee's salary or default
                    totalAmount: totalHours * (employee.salary || 1000),
                    daysWorked: attendanceRecords.length,
                    status: 'Generated',
                    generatedDate: new Date()
                });

                await payslip.save();
                generatedCount++;
                console.log(`Generated payslip for ${employee.name}`);
                
                // Queue the payslip for sending
                setTimeout(() => {
                    sendPayslip(payslip._id);
                }, 5000); // Delay sending by 5 seconds to avoid overwhelming the server
                
            } catch (err) {
                console.error(`Error generating payslip for ${employee.name}:`, err.message);
            }
        }

        console.log(`Payslip generation completed: ${generatedCount} generated, ${skippedCount} skipped`);
    } catch (err) {
        console.error('Error in automated payslip generation:', err.message);
    }
}

// Function to send a payslip by email
async function sendPayslip(payslipId) {
    try {
        const payslip = await Payslip.findById(payslipId)
            .populate('employee', 'name position email phone address joiningDate');
        
        if (!payslip) {
            console.error(`Payslip with ID ${payslipId} not found`);
            return;
        }
        
        if (payslip.status === 'Sent') {
            console.log(`Payslip for ${payslip.employee.name} already sent`);
            return;
        }
        
        if (!payslip.employee.email) {
            console.error(`Employee ${payslip.employee.name} does not have an email address`);
            return;
        }
        
        const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 
            'July', 'August', 'September', 'October', 'November', 'December'];
        
        // Generate HTML for the payslip
        const html = generatePayslipHTML(payslip, monthNames);
        
        // Send the email
        await transporter.sendMail({
            from: process.env.EMAIL_FROM,
            to: payslip.employee.email,
            subject: `Payslip for ${monthNames[payslip.month - 1]} ${payslip.year}`,
            html: html,
            text: `Your payslip for ${monthNames[payslip.month - 1]} ${payslip.year} is attached. Total amount: ₹${payslip.totalAmount.toLocaleString()}`
        });
        
        // Update payslip status
        payslip.status = 'Sent';
        payslip.sentDate = new Date();
        await payslip.save();
        
        console.log(`Payslip sent to ${payslip.employee.name} at ${payslip.employee.email}`);
    } catch (err) {
        console.error(`Error sending payslip ${payslipId}:`, err.message);
    }
}

// Function to find and send unsent payslips
async function processUnsentPayslips() {
    try {
        const unsentPayslips = await Payslip.find({ status: 'Generated' });
        
        console.log(`Found ${unsentPayslips.length} unsent payslips`);
        
        for (const payslip of unsentPayslips) {
            // Stagger the sending to avoid overwhelming the server
            setTimeout(() => {
                sendPayslip(payslip._id);
            }, 10000 * Math.random()); // Random delay up to 10 seconds
        }
    } catch (err) {
        console.error('Error processing unsent payslips:', err.message);
    }
}

// Monitor new attendance records and trigger payslip generation
async function setupAttendanceMonitoring() {
    // Initialize attendance counter for all employees
    try {
        const employees = await Employee.find({ status: 'Active' });
        employees.forEach(employee => {
            attendanceCounter[employee._id.toString()] = 0;
        });
        console.log('Initialized attendance counter for all employees');
    } catch (error) {
        console.error('Error initializing attendance counter:', error);
    }
    
    // Set up a regular check every minute to monitor new attendance records
    cron.schedule('* * * * *', async () => {
        try {
            // Get the last 10 minutes timeframe to check for new records
            const now = new Date();
            const tenMinutesAgo = new Date(now.getTime() - 10 * 60 * 1000);
            
            // Find recent attendance records
            const recentAttendance = await Attendance.find({
                createdAt: { $gte: tenMinutesAgo }
            }).populate('employee', 'name');
            
            if (recentAttendance.length > 0) {
                console.log(`Found ${recentAttendance.length} recent attendance records`);
                
                // Count attendance by employee
                const employeeCounts = {};
                
                recentAttendance.forEach(record => {
                    if (record.status === 'Present' || record.status === 'Half-Day') {
                        const employeeId = record.employee._id.toString();
                        employeeCounts[employeeId] = (employeeCounts[employeeId] || 0) + 1;
                    }
                });
                
                // Update our counter
                for (const employeeId in employeeCounts) {
                    attendanceCounter[employeeId] = (attendanceCounter[employeeId] || 0) + employeeCounts[employeeId];
                    console.log(`Employee ${employeeId} now has ${attendanceCounter[employeeId]} attendance records`);
                    
                    // If employee has EXACTLY 5 new attendance records, generate payslip
                    if (attendanceCounter[employeeId] === 5) {
                        console.log(`Triggering payslip generation for employee ${employeeId} at exactly 5 attendance records`);
                        await generatePayslipForEmployee(employeeId);
                        // Reset counter after generating payslip
                        attendanceCounter[employeeId] = 0;
                    } else {
                        console.log(`Employee ${employeeId} has ${attendanceCounter[employeeId]} attendance records, waiting until count=5`);
                    }
                }
            }
        } catch (error) {
            console.error('Error monitoring attendance records:', error);
        }
    });
    
    console.log('Attendance monitoring initialized');
}

// Initialize the scheduled tasks
function initScheduledTasks() {
    // Set up email transporter
    setupMailer();
    
    // Set up attendance monitoring to trigger payslip generation
    setupAttendanceMonitoring();
    
    // Still keep a daily payslip check for any missed payslips
    cron.schedule('0 0 * * *', async () => {
        console.log('Running daily payslip check at:', new Date().toLocaleString());
        
        // First, process any unsent payslips
        await processUnsentPayslips();
        
        // Then generate new payslips if needed
        await generatePayslips();
    });
    
    console.log('Scheduled tasks initialized');
}

// Setup a hook for the attendance routes to use
function trackNewAttendance(employeeId) {
    if (!attendanceCounter[employeeId]) {
        attendanceCounter[employeeId] = 0;
    }
    attendanceCounter[employeeId]++;
    
    console.log(`Tracked new attendance for employee ${employeeId}, count: ${attendanceCounter[employeeId]}`);
    
    // Check if we've reached EXACTLY 5 records and should generate a payslip
    if (attendanceCounter[employeeId] === 5) {
        console.log(`Triggering immediate payslip generation for employee ${employeeId} at count=5`);
        generatePayslipForEmployee(employeeId);
        // Reset counter
        attendanceCounter[employeeId] = 0;
    } else {
        console.log(`Employee ${employeeId} has ${attendanceCounter[employeeId]} attendance records, waiting until count=5`);
    }
}

module.exports = { 
    initScheduledTasks,
    trackNewAttendance
}; 