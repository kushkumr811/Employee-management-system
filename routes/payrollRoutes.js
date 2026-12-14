const express = require('express');
const router = express.Router();
const Payslip = require('../models/Payslip');
const Employee = require('../models/Employee');
const Attendance = require('../models/Attendance');
const nodemailer = require('nodemailer');

// Configure nodemailer with environment variables
let transporter;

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
    
    console.log('Nodemailer configured with SMTP server');
}

// Set up the mailer when the server starts
setupMailer();

// Get all payslips
router.get('/payslips', async (req, res) => {
    try {
        const payslips = await Payslip.find().populate('employee', 'name position email');
        res.json(payslips);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get payslips for a specific employee
router.get('/payslips/employee/:employeeId', async (req, res) => {
    try {
        const payslips = await Payslip.find({ employee: req.params.employeeId })
            .sort({ year: -1, month: -1 })
            .populate('employee', 'name position email');

        res.json(payslips);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get payslips for a specific month and year
router.get('/payslips/period/:month/:year', async (req, res) => {
    try {
        const payslips = await Payslip.find({
            month: req.params.month,
            year: req.params.year
        }).populate('employee', 'name position email');

        res.json(payslips);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Generate payslips for all employees for the current month
router.post('/generate-payslips', async (req, res) => {
    try {
        const { month, year } = req.body;
        
        // Get all active employees
        const employees = await Employee.find({ status: 'Active' });
        
        const results = {
            success: [],
            failed: [],
            skipped: []
        };

        // For each employee, generate a payslip
        for (const employee of employees) {
            try {
                // Check if payslip already exists for this employee in this month/year
                const existingPayslip = await Payslip.findOne({
                    employee: employee._id,
                    month: month,
                    year: year
                });

                if (existingPayslip) {
                    results.skipped.push({
                        employee: employee.name,
                        reason: 'Payslip already exists for this period'
                    });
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
                results.success.push({
                    employee: employee.name,
                    totalHours: totalHours,
                    totalAmount: totalHours * (employee.salary || 1000)
                });
            } catch (err) {
                results.failed.push({
                    employee: employee.name,
                    error: err.message
                });
            }
        }

        res.status(201).json({
            message: `Generated ${results.success.length} payslips, skipped ${results.skipped.length}, failed ${results.failed.length}`,
            results
        });
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Get a specific payslip by ID
router.get('/payslips/:id', async (req, res) => {
    try {
        const payslip = await Payslip.findById(req.params.id)
            .populate('employee', 'name position email phone address joiningDate');
        
        if (!payslip) {
            return res.status(404).json({ message: 'Payslip not found' });
        }
        
        res.json(payslip);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Send payslip to employee's email
router.post('/payslips/:id/send', async (req, res) => {
    try {
        const payslip = await Payslip.findById(req.params.id)
            .populate('employee', 'name email');
        
        if (!payslip) {
            return res.status(404).json({ message: 'Payslip not found' });
        }
        
        if (!payslip.employee.email) {
            return res.status(400).json({ message: 'Employee does not have an email address' });
        }
        
        // Generate the HTML payslip
        const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 
            'July', 'August', 'September', 'October', 'November', 'December'];
            
        const html = generatePayslipHTML(payslip, monthNames);
        
        // Send the email
        const info = await transporter.sendMail({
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
        
        res.json({ 
            message: `Payslip sent to ${payslip.employee.name} at ${payslip.employee.email}`, 
            payslip
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Generate HTML payslip
router.get('/payslips/:id/html', async (req, res) => {
    try {
        const payslip = await Payslip.findById(req.params.id)
            .populate('employee', 'name position email phone address joiningDate');
        
        if (!payslip) {
            return res.status(404).json({ message: 'Payslip not found' });
        }
        
        // Generate HTML for the payslip
        const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 
            'July', 'August', 'September', 'October', 'November', 'December'];
            
        const html = generatePayslipHTML(payslip, monthNames);
        
        res.setHeader('Content-Type', 'text/html');
        res.send(html);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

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

module.exports = router;