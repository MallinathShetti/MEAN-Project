const mongoose = require('mongoose');

const LoanSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  loanName: {
    type: String,
    required: true,
    trim: true
  },
  principalAmount: {
    type: Number,
    required: true,
    min: 0
  },
  interestRate: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  },
  tenureMonths: {
    type: Number,
    required: true,
    min: 1
  },
  emi: {
    type: Number,
    required: true
  },
  totalInterest: {
    type: Number,
    required: true
  },
  totalAmount: {
    type: Number,
    required: true
  },
  loanType: {
    type: String,
    enum: ['Home Loan', 'Car Loan', 'Personal Loan', 'Education Loan', 'Business Loan', 'Other'],
    default: 'Personal Loan'
  },
  status: {
    type: String,
    enum: ['active', 'completed', 'archived'],
    default: 'active'
  },
  startDate: {
    type: Date,
    default: Date.now
  },
  amortizationSchedule: [{
    month: Number,
    emiAmount: Number,
    principalPaid: Number,
    interestPaid: Number,
    balance: Number,
    date: Date
  }],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Loan', LoanSchema);