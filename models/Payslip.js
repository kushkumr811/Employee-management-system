const mongoose = require('mongoose');

const payslipSchema = new mongoose.Schema({
    employee: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Employee',
        required: true
    },
    month: {
        type: Number,
        required: true
    },
    year: {
        type: Number,
        required: true
    },
    totalHours: {
        type: Number,
        required: true
    },
    hourlyRate: {
        type: Number,
        required: true,
        default: 1000
    },
    totalAmount: {
        type: Number,
        required: true
    },
    daysWorked: {
        type: Number,
        required: true
    },
    status: {
        type: String,
        enum: ['Generated', 'Sent'],
        default: 'Generated'
    },
    generatedDate: {
        type: Date,
        default: Date.now
    },
    sentDate: {
        type: Date
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Payslip', payslipSchema); 