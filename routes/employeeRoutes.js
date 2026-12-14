const express = require('express');
const router = express.Router();
const Employee = require('../models/Employee');

// Get all employees
router.get('/', async (req, res) => {
    try {
        const employees = await Employee.find();
        res.json(employees);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get employee by ID
router.get('/:id', async (req, res) => {
    try {
        const employee = await Employee.findById(req.params.id);
        if (!employee) {
            return res.status(404).json({ message: 'Employee not found' });
        }
        res.json(employee);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Create new employee
router.post('/', async (req, res) => {
    try {
        const employee = new Employee({
            name: req.body.name,
            position: req.body.position,
            email: req.body.email,
            phone: req.body.phone,
            address: req.body.address,
            joiningDate: req.body.joiningDate,
            salary: req.body.salary || 1000, // Default hourly rate is ₹1000
            status: req.body.status || 'Active'
        });

        const newEmployee = await employee.save();
        res.status(201).json(newEmployee);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Update employee
router.patch('/:id', async (req, res) => {
    try {
        const employee = await Employee.findById(req.params.id);
        if (!employee) {
            return res.status(404).json({ message: 'Employee not found' });
        }

        // Update fields
        if (req.body.name) employee.name = req.body.name;
        if (req.body.position) employee.position = req.body.position;
        if (req.body.email) employee.email = req.body.email;
        if (req.body.phone) employee.phone = req.body.phone;
        if (req.body.address) employee.address = req.body.address;
        if (req.body.joiningDate) employee.joiningDate = req.body.joiningDate;
        if (req.body.salary) employee.salary = req.body.salary;
        if (req.body.status) employee.status = req.body.status;

        const updatedEmployee = await employee.save();
        res.json(updatedEmployee);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Delete employee
router.delete('/:id', async (req, res) => {
    try {
        const employee = await Employee.findById(req.params.id);
        if (!employee) {
            return res.status(404).json({ message: 'Employee not found' });
        }

        await Employee.findByIdAndDelete(req.params.id);
        res.json({ message: 'Employee deleted' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;