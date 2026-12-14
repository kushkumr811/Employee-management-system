const express = require('express');
const router = express.Router();
const Attendance = require('../models/Attendance');
const Employee = require('../models/Employee');
const { trackNewAttendance } = require('../utils/scheduledTasks');

// Get all attendance records
router.get('/', async (req, res) => {
    try {
        const attendanceRecords = await Attendance.find().populate('employee', 'name position');
        res.json(attendanceRecords);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get attendance records for a specific employee
router.get('/employee/:employeeId', async (req, res) => {
    try {
        const attendanceRecords = await Attendance.find({ employee: req.params.employeeId })
            .sort({ date: -1 })
            .populate('employee', 'name position');

        res.json(attendanceRecords);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get attendance records for a specific date
router.get('/date/:date', async (req, res) => {
    try {
        const date = new Date(req.params.date);
        date.setHours(0, 0, 0, 0);
        const nextDay = new Date(date);
        nextDay.setDate(date.getDate() + 1);

        const attendanceRecords = await Attendance.find({
            date: { $gte: date, $lt: nextDay }
        }).populate('employee', 'name position');

        res.json(attendanceRecords);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Record new attendance
router.post('/', async (req, res) => {
    try {
        // Verify employee exists
        const employee = await Employee.findById(req.body.employee);
        if (!employee) {
            return res.status(404).json({ message: 'Employee not found' });
        }

        // Check if attendance already recorded for this employee and date
        const date = new Date(req.body.date);
        date.setHours(0, 0, 0, 0);
        const nextDay = new Date(date);
        nextDay.setDate(date.getDate() + 1);

        const existingAttendance = await Attendance.findOne({
            employee: req.body.employee,
            date: { $gte: date, $lt: nextDay }
        });

        if (existingAttendance) {
            return res.status(400).json({ message: 'Attendance already recorded for this employee on this date' });
        }

        // Adjust hours worked based on status
        let hoursWorked = parseFloat(req.body.hoursWorked) || 0;
        if (req.body.status === 'Absent' || req.body.status === 'Leave') {
            hoursWorked = 0;
        } else if (req.body.status === 'Half-Day' && hoursWorked > 4) {
            hoursWorked = 4;
        }

        // Create new attendance record
        const attendance = new Attendance({
            employee: req.body.employee,
            date: date,
            status: req.body.status,
            hoursWorked: hoursWorked,
            notes: req.body.notes
        });

        const newAttendance = await attendance.save();
        await newAttendance.populate('employee', 'name position');
        
        // Track this new attendance for payslip generation
        if (req.body.status === 'Present' || req.body.status === 'Half-Day') {
            trackNewAttendance(req.body.employee);
        }
        
        res.status(201).json(newAttendance);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Update attendance record
router.patch('/:id', async (req, res) => {
    try {
        const attendance = await Attendance.findById(req.params.id);
        if (!attendance) {
            return res.status(404).json({ message: 'Attendance record not found' });
        }

        // Adjust hours worked based on status
        let hoursWorked = req.body.hoursWorked !== undefined ? parseFloat(req.body.hoursWorked) : attendance.hoursWorked;
        if (req.body.status === 'Absent' || req.body.status === 'Leave') {
            hoursWorked = 0;
        } else if (req.body.status === 'Half-Day' && hoursWorked > 4) {
            hoursWorked = 4;
        }

        // Update fields
        if (req.body.status) attendance.status = req.body.status;
        attendance.hoursWorked = hoursWorked;
        if (req.body.notes !== undefined) attendance.notes = req.body.notes;

        const updatedAttendance = await attendance.save();
        await updatedAttendance.populate('employee', 'name position');
        
        // If it's an update to present status, track it for payslip generation
        if (req.body.status === 'Present' || req.body.status === 'Half-Day') {
            trackNewAttendance(attendance.employee.toString());
        }
        
        res.json(updatedAttendance);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Delete attendance record
router.delete('/:id', async (req, res) => {
    try {
        const attendance = await Attendance.findById(req.params.id);
        if (!attendance) {
            return res.status(404).json({ message: 'Attendance record not found' });
        }

        await Attendance.findByIdAndDelete(req.params.id);
        res.json({ message: 'Attendance record deleted' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;