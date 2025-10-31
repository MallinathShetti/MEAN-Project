const express = require('express');
const router = express.Router();
const Loan = require('../models/Loan');
const auth = require('../middleware/auth');

// EMI Calculation Function
const calculateEMI = (principal, annualRate, months) => {
  const monthlyRate = annualRate / (12 * 100);
  const emi = (principal * monthlyRate * Math.pow(1 + monthlyRate, months)) / 
              (Math.pow(1 + monthlyRate, months) - 1);
  return Math.round(emi * 100) / 100;
};

// Generate Amortization Schedule
const generateAmortizationSchedule = (principal, annualRate, months, startDate) => {
  const schedule = [];
  const monthlyRate = annualRate / (12 * 100);
  const emi = calculateEMI(principal, annualRate, months);
  let balance = principal;

  for (let month = 1; month <= months; month++) {
    const interestPaid = balance * monthlyRate;
    const principalPaid = emi - interestPaid;
    balance = balance - principalPaid;

    const paymentDate = new Date(startDate);
    paymentDate.setMonth(paymentDate.getMonth() + month);

    schedule.push({
      month,
      emiAmount: Math.round(emi * 100) / 100,
      principalPaid: Math.round(principalPaid * 100) / 100,
      interestPaid: Math.round(interestPaid * 100) / 100,
      balance: Math.round(Math.max(0, balance) * 100) / 100,
      date: paymentDate
    });
  }

  return schedule;
};

// Calculate EMI (without saving)
router.post('/calculate', auth, async (req, res) => {
  try {
    const { principalAmount, interestRate, tenureMonths } = req.body;

    const emi = calculateEMI(principalAmount, interestRate, tenureMonths);
    const totalAmount = emi * tenureMonths;
    const totalInterest = totalAmount - principalAmount;

    res.json({
      emi: Math.round(emi * 100) / 100,
      totalInterest: Math.round(totalInterest * 100) / 100,
      totalAmount: Math.round(totalAmount * 100) / 100,
      principalAmount,
      interestRate,
      tenureMonths
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create Loan
router.post('/', auth, async (req, res) => {
  try {
    const { 
      loanName, 
      principalAmount, 
      interestRate, 
      tenureMonths, 
      loanType,
      startDate 
    } = req.body;

    const emi = calculateEMI(principalAmount, interestRate, tenureMonths);
    const totalAmount = emi * tenureMonths;
    const totalInterest = totalAmount - principalAmount;
    
    const loanStartDate = startDate ? new Date(startDate) : new Date();
    const amortizationSchedule = generateAmortizationSchedule(
      principalAmount, 
      interestRate, 
      tenureMonths, 
      loanStartDate
    );

    const loan = new Loan({
      userId: req.user._id,
      loanName,
      principalAmount,
      interestRate,
      tenureMonths,
      emi: Math.round(emi * 100) / 100,
      totalInterest: Math.round(totalInterest * 100) / 100,
      totalAmount: Math.round(totalAmount * 100) / 100,
      loanType: loanType || 'Personal Loan',
      startDate: loanStartDate,
      amortizationSchedule
    });

    await loan.save();
    res.status(201).json(loan);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get All Loans for User
router.get('/', auth, async (req, res) => {
  try {
    const loans = await Loan.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json(loans);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get Single Loan
router.get('/:id', auth, async (req, res) => {
  try {
    const loan = await Loan.findOne({ 
      _id: req.params.id, 
      userId: req.user._id 
    });

    if (!loan) {
      return res.status(404).json({ message: 'Loan not found' });
    }

    res.json(loan);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update Loan
router.put('/:id', auth, async (req, res) => {
  try {
    const { loanName, status, loanType } = req.body;
    
    const loan = await Loan.findOne({ 
      _id: req.params.id, 
      userId: req.user._id 
    });

    if (!loan) {
      return res.status(404).json({ message: 'Loan not found' });
    }

    if (loanName) loan.loanName = loanName;
    if (status) loan.status = status;
    if (loanType) loan.loanType = loanType;

    await loan.save();
    res.json(loan);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete Loan
router.delete('/:id', auth, async (req, res) => {
  try {
    const loan = await Loan.findOneAndDelete({ 
      _id: req.params.id, 
      userId: req.user._id 
    });

    if (!loan) {
      return res.status(404).json({ message: 'Loan not found' });
    }

    res.json({ message: 'Loan deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Compare Multiple Loan Plans
router.post('/compare', auth, async (req, res) => {
  try {
    const { plans } = req.body; // Array of {principalAmount, interestRate, tenureMonths}
    
    const comparisons = plans.map((plan, index) => {
      const emi = calculateEMI(plan.principalAmount, plan.interestRate, plan.tenureMonths);
      const totalAmount = emi * plan.tenureMonths;
      const totalInterest = totalAmount - plan.principalAmount;

      return {
        planNumber: index + 1,
        principalAmount: plan.principalAmount,
        interestRate: plan.interestRate,
        tenureMonths: plan.tenureMonths,
        emi: Math.round(emi * 100) / 100,
        totalInterest: Math.round(totalInterest * 100) / 100,
        totalAmount: Math.round(totalAmount * 100) / 100
      };
    });

    res.json({ comparisons });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;