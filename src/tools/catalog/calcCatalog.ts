import type { CategoryId } from '../../types/tool';

export interface CalcField {
  key: string;
  label: string;
  type: 'number' | 'date' | 'text';
  defaultValue: string;
  step?: string;
}

export interface CalcOutputRow {
  label: string;
  value: string;
  highlight?: boolean;
}

export interface CalcToolSpec {
  id: string;
  category: CategoryId;
  title: string;
  summary: string;
  fields: CalcField[];
  compute: (vals: Record<string, string>) => CalcOutputRow[];
}

const num = (v: string | undefined, fallback = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};
const money = (n: number) =>
  Number.isFinite(n)
    ? n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 })
    : '—';
const fmt = (n: number, d = 2) =>
  Number.isFinite(n) ? Number(n.toFixed(d)).toLocaleString('en-US', { maximumFractionDigits: d }) : '—';
const pct = (n: number, d = 2) => (Number.isFinite(n) ? `${fmt(n, d)}%` : '—');

export const CALC_CATALOG: CalcToolSpec[] = [
  // BUSINESS & FINANCE (38)
  {
    id: 'compound-interest',
    category: 'business',
    title: 'Compound Interest Calculator',
    summary: 'Compute future value with compounding frequency',
    fields: [
      { key: 'p', label: 'Principal ($)', type: 'number', defaultValue: '10000' },
      { key: 'r', label: 'Annual Rate (%)', type: 'number', defaultValue: '7.5', step: '0.1' },
      { key: 't', label: 'Years', type: 'number', defaultValue: '10' },
      { key: 'n', label: 'Compounds / Year', type: 'number', defaultValue: '12' },
    ],
    compute: (v) => {
      const p = num(v.p), r = num(v.r) / 100, t = num(v.t), n = Math.max(1, num(v.n, 1));
      const fv = p * Math.pow(1 + r / n, n * t);
      return [
        { label: 'Final Balance', value: money(fv), highlight: true },
        { label: 'Total Interest Earned', value: money(fv - p) },
        { label: 'Effective APY', value: pct((Math.pow(1 + r / n, n) - 1) * 100) },
      ];
    },
  },
  {
    id: 'simple-interest',
    category: 'business',
    title: 'Simple Interest Calculator',
    summary: 'Calculate linear interest I = P × r × t',
    fields: [
      { key: 'p', label: 'Principal ($)', type: 'number', defaultValue: '5000' },
      { key: 'r', label: 'Annual Rate (%)', type: 'number', defaultValue: '6', step: '0.1' },
      { key: 't', label: 'Years', type: 'number', defaultValue: '3', step: '0.5' },
    ],
    compute: (v) => {
      const p = num(v.p), r = num(v.r) / 100, t = num(v.t);
      const interest = p * r * t;
      return [
        { label: 'Total Amount', value: money(p + interest), highlight: true },
        { label: 'Interest Accrued', value: money(interest) },
      ];
    },
  },
  {
    id: 'loan-emi-calculator',
    category: 'business',
    title: 'Loan & EMI Calculator',
    summary: 'Calculate monthly payment, total interest & payoff',
    fields: [
      { key: 'p', label: 'Loan Amount ($)', type: 'number', defaultValue: '25000' },
      { key: 'r', label: 'Annual Interest (%)', type: 'number', defaultValue: '6.5', step: '0.1' },
      { key: 'm', label: 'Term (Months)', type: 'number', defaultValue: '60' },
    ],
    compute: (v) => {
      const p = num(v.p), mr = num(v.r) / 100 / 12, n = Math.max(1, num(v.m, 1));
      const emi = mr === 0 ? p / n : (p * mr * Math.pow(1 + mr, n)) / (Math.pow(1 + mr, n) - 1);
      const total = emi * n;
      return [
        { label: 'Monthly Payment (EMI)', value: money(emi), highlight: true },
        { label: 'Total Interest', value: money(total - p) },
        { label: 'Total Repayment', value: money(total) },
      ];
    },
  },
  {
    id: 'mortgage-calculator',
    category: 'business',
    title: 'Mortgage Payment Calculator',
    summary: 'Estimate monthly home loan principal & interest',
    fields: [
      { key: 'price', label: 'Home Price ($)', type: 'number', defaultValue: '400000' },
      { key: 'down', label: 'Down Payment ($)', type: 'number', defaultValue: '80000' },
      { key: 'rate', label: 'Interest Rate (%)', type: 'number', defaultValue: '6.25', step: '0.05' },
      { key: 'years', label: 'Loan Term (Years)', type: 'number', defaultValue: '30' },
    ],
    compute: (v) => {
      const loan = Math.max(0, num(v.price) - num(v.down));
      const mr = num(v.rate) / 100 / 12, n = Math.max(1, num(v.years, 30) * 12);
      const pmt = mr === 0 ? loan / n : (loan * mr * Math.pow(1 + mr, n)) / (Math.pow(1 + mr, n) - 1);
      return [
        { label: 'Monthly P&I', value: money(pmt), highlight: true },
        { label: 'Loan Principal', value: money(loan) },
        { label: 'Lifetime Interest', value: money(pmt * n - loan) },
      ];
    },
  },
  {
    id: 'roi-calculator',
    category: 'business',
    title: 'ROI Calculator',
    summary: 'Calculate Return on Investment and net gain',
    fields: [
      { key: 'cost', label: 'Initial Investment ($)', type: 'number', defaultValue: '15000' },
      { key: 'returned', label: 'Final Value ($)', type: 'number', defaultValue: '21500' },
    ],
    compute: (v) => {
      const c = num(v.cost), f = num(v.returned), gain = f - c;
      return [
        { label: 'ROI Percentage', value: pct(c === 0 ? 0 : (gain / c) * 100), highlight: true },
        { label: 'Net Profit / Loss', value: money(gain) },
      ];
    },
  },
  {
    id: 'cagr-calculator',
    category: 'business',
    title: 'CAGR Growth Calculator',
    summary: 'Compound Annual Growth Rate across N years',
    fields: [
      { key: 'start', label: 'Starting Value ($)', type: 'number', defaultValue: '10000' },
      { key: 'end', label: 'Ending Value ($)', type: 'number', defaultValue: '24000' },
      { key: 'years', label: 'Years', type: 'number', defaultValue: '5' },
    ],
    compute: (v) => {
      const s = Math.max(0.0001, num(v.start)), e = Math.max(0, num(v.end)), y = Math.max(0.1, num(v.years));
      const cagr = (Math.pow(e / s, 1 / y) - 1) * 100;
      return [
        { label: 'CAGR (Annualized)', value: pct(cagr), highlight: true },
        { label: 'Total Growth', value: pct(((e - s) / s) * 100) },
      ];
    },
  },
  {
    id: 'profit-margin-calculator',
    category: 'business',
    title: 'Profit Margin Calculator',
    summary: 'Compute gross profit, margin %, and markup %',
    fields: [
      { key: 'cost', label: 'Unit Cost ($)', type: 'number', defaultValue: '42' },
      { key: 'price', label: 'Selling Price ($)', type: 'number', defaultValue: '75' },
    ],
    compute: (v) => {
      const c = num(v.cost), p = num(v.price), profit = p - c;
      return [
        { label: 'Profit Margin', value: pct(p === 0 ? 0 : (profit / p) * 100), highlight: true },
        { label: 'Markup', value: pct(c === 0 ? 0 : (profit / c) * 100) },
        { label: 'Gross Profit', value: money(profit) },
      ];
    },
  },
  {
    id: 'markup-calculator',
    category: 'business',
    title: 'Retail Markup Pricing Calculator',
    summary: 'Calculate selling price from cost and target markup %',
    fields: [
      { key: 'cost', label: 'Cost ($)', type: 'number', defaultValue: '50' },
      { key: 'markup', label: 'Markup (%)', type: 'number', defaultValue: '60' },
    ],
    compute: (v) => {
      const c = num(v.cost), m = num(v.markup) / 100, price = c * (1 + m);
      return [
        { label: 'Selling Price', value: money(price), highlight: true },
        { label: 'Profit per Unit', value: money(price - c) },
        { label: 'Resulting Margin', value: pct(price === 0 ? 0 : ((price - c) / price) * 100) },
      ];
    },
  },
  {
    id: 'gross-margin-calculator',
    category: 'business',
    title: 'Gross Margin Target Pricer',
    summary: 'Find required price from cost and desired margin %',
    fields: [
      { key: 'cost', label: 'Cost ($)', type: 'number', defaultValue: '60' },
      { key: 'margin', label: 'Target Margin (%)', type: 'number', defaultValue: '40' },
    ],
    compute: (v) => {
      const c = num(v.cost), m = Math.min(99.9, num(v.margin)) / 100;
      const price = c / (1 - m);
      return [
        { label: 'Required Price', value: money(price), highlight: true },
        { label: 'Gross Profit', value: money(price - c) },
      ];
    },
  },
  {
    id: 'discount-calculator',
    category: 'business',
    title: 'Discount & Sale Price Calculator',
    summary: 'Compute final price and total savings after discount',
    fields: [
      { key: 'price', label: 'Original Price ($)', type: 'number', defaultValue: '129.99' },
      { key: 'disc', label: 'Discount (%)', type: 'number', defaultValue: '25' },
    ],
    compute: (v) => {
      const p = num(v.price), d = num(v.disc) / 100, saved = p * d;
      return [
        { label: 'Sale Price', value: money(p - saved), highlight: true },
        { label: 'You Save', value: money(saved) },
      ];
    },
  },
  {
    id: 'sales-tax-calculator',
    category: 'business',
    title: 'Sales Tax / Price + Tax',
    summary: 'Add sales tax to subtotal or extract pre-tax amount',
    fields: [
      { key: 'amount', label: 'Pre-Tax Amount ($)', type: 'number', defaultValue: '200' },
      { key: 'tax', label: 'Tax Rate (%)', type: 'number', defaultValue: '8.25', step: '0.05' },
    ],
    compute: (v) => {
      const a = num(v.amount), r = num(v.tax) / 100, t = a * r;
      return [
        { label: 'Total with Tax', value: money(a + t), highlight: true },
        { label: 'Tax Amount', value: money(t) },
      ];
    },
  },
  {
    id: 'vat-gst-calculator',
    category: 'business',
    title: 'VAT / GST Inclusive & Exclusive',
    summary: 'Split VAT/GST from gross price or add to net',
    fields: [
      { key: 'gross', label: 'Gross Amount ($)', type: 'number', defaultValue: '118' },
      { key: 'rate', label: 'VAT / GST (%)', type: 'number', defaultValue: '18' },
    ],
    compute: (v) => {
      const g = num(v.gross), r = num(v.rate) / 100, net = g / (1 + r);
      return [
        { label: 'Net Price (Excl. Tax)', value: money(net), highlight: true },
        { label: 'Embedded VAT / GST', value: money(g - net) },
        { label: 'If Added to Gross', value: money(g * (1 + r)) },
      ];
    },
  },
  {
    id: 'tip-split-calculator',
    category: 'business',
    title: 'Tip & Bill Splitter',
    summary: 'Split restaurant bills with tip per person',
    fields: [
      { key: 'bill', label: 'Bill Total ($)', type: 'number', defaultValue: '148.50' },
      { key: 'tip', label: 'Tip (%)', type: 'number', defaultValue: '18' },
      { key: 'people', label: 'People', type: 'number', defaultValue: '4' },
    ],
    compute: (v) => {
      const b = num(v.bill), t = b * (num(v.tip) / 100), ppl = Math.max(1, num(v.people, 1));
      return [
        { label: 'Per Person Total', value: money((b + t) / ppl), highlight: true },
        { label: 'Tip Amount', value: money(t) },
        { label: 'Grand Total', value: money(b + t) },
      ];
    },
  },
  {
    id: 'break-even-calculator',
    category: 'business',
    title: 'Break-Even Point Calculator',
    summary: 'Units & revenue needed to cover fixed + variable costs',
    fields: [
      { key: 'fixed', label: 'Fixed Costs ($)', type: 'number', defaultValue: '12000' },
      { key: 'varCost', label: 'Variable Cost / Unit ($)', type: 'number', defaultValue: '15' },
      { key: 'price', label: 'Price / Unit ($)', type: 'number', defaultValue: '40' },
    ],
    compute: (v) => {
      const contrib = num(v.price) - num(v.varCost);
      const units = contrib > 0 ? Math.ceil(num(v.fixed) / contrib) : Infinity;
      return [
        { label: 'Break-Even Units', value: Number.isFinite(units) ? fmt(units, 0) : 'Never (Price <= Variable Cost)', highlight: true },
        { label: 'Contribution / Unit', value: money(contrib) },
        { label: 'Break-Even Revenue', value: Number.isFinite(units) ? money(units * num(v.price)) : '—' },
      ];
    },
  },
  {
    id: 'hourly-to-salary',
    category: 'business',
    title: 'Hourly Wage to Annual Salary',
    summary: 'Convert hourly rate to weekly, monthly & annual pay',
    fields: [
      { key: 'rate', label: 'Hourly Rate ($)', type: 'number', defaultValue: '45' },
      { key: 'hours', label: 'Hours / Week', type: 'number', defaultValue: '40' },
      { key: 'weeks', label: 'Weeks / Year', type: 'number', defaultValue: '52' },
    ],
    compute: (v) => {
      const annual = num(v.rate) * num(v.hours) * num(v.weeks);
      return [
        { label: 'Annual Salary', value: money(annual), highlight: true },
        { label: 'Monthly Gross', value: money(annual / 12) },
        { label: 'Weekly Gross', value: money(num(v.rate) * num(v.hours)) },
      ];
    },
  },
  {
    id: 'salary-to-hourly',
    category: 'business',
    title: 'Annual Salary to Hourly Rate',
    summary: 'Convert annual compensation to hourly & daily rate',
    fields: [
      { key: 'salary', label: 'Annual Salary ($)', type: 'number', defaultValue: '120000' },
      { key: 'hours', label: 'Hours / Week', type: 'number', defaultValue: '40' },
    ],
    compute: (v) => {
      const s = num(v.salary), h = Math.max(1, num(v.hours) * 52);
      return [
        { label: 'Hourly Rate', value: money(s / h), highlight: true },
        { label: 'Daily Rate (8h)', value: money((s / h) * 8) },
        { label: 'Biweekly Gross', value: money(s / 26) },
      ];
    },
  },
  {
    id: 'freelance-rate-calculator',
    category: 'business',
    title: 'Freelance Hourly Rate Calculator',
    summary: 'Price billable hours accounting for expenses & utilization',
    fields: [
      { key: 'target', label: 'Target Net Income ($)', type: 'number', defaultValue: '100000' },
      { key: 'expenses', label: 'Annual Expenses ($)', type: 'number', defaultValue: '15000' },
      { key: 'billable', label: 'Billable Hours / Year', type: 'number', defaultValue: '1200' },
    ],
    compute: (v) => {
      const rate = (num(v.target) + num(v.expenses)) / Math.max(1, num(v.billable));
      return [
        { label: 'Minimum Hourly Rate', value: money(rate), highlight: true },
        { label: 'Day Rate (8h)', value: money(rate * 8) },
      ];
    },
  },
  {
    id: 'savings-goal-calculator',
    category: 'business',
    title: 'Monthly Savings Goal Calculator',
    summary: 'Find monthly deposit needed to hit a target savings goal',
    fields: [
      { key: 'goal', label: 'Target Goal ($)', type: 'number', defaultValue: '50000' },
      { key: 'current', label: 'Starting Savings ($)', type: 'number', defaultValue: '5000' },
      { key: 'months', label: 'Months', type: 'number', defaultValue: '36' },
      { key: 'apr', label: 'Annual Yield (%)', type: 'number', defaultValue: '4.5', step: '0.1' },
    ],
    compute: (v) => {
      const g = num(v.goal), c = num(v.current), n = Math.max(1, num(v.months, 1)), mr = num(v.apr) / 100 / 12;
      const fvStart = c * Math.pow(1 + mr, n);
      const rem = Math.max(0, g - fvStart);
      const pmt = mr === 0 ? rem / n : (rem * mr) / (Math.pow(1 + mr, n) - 1);
      return [
        { label: 'Monthly Contribution', value: money(pmt), highlight: true },
        { label: 'Total Contributions', value: money(c + pmt * n) },
      ];
    },
  },
  {
    id: 'inflation-calculator',
    category: 'business',
    title: 'Inflation Purchasing Power',
    summary: 'Project future cost & purchasing power erosion',
    fields: [
      { key: 'amount', label: 'Current Amount ($)', type: 'number', defaultValue: '10000' },
      { key: 'inf', label: 'Annual Inflation (%)', type: 'number', defaultValue: '3.2', step: '0.1' },
      { key: 'years', label: 'Years', type: 'number', defaultValue: '10' },
    ],
    compute: (v) => {
      const a = num(v.amount), r = num(v.inf) / 100, y = num(v.years);
      return [
        { label: 'Future Equivalent Cost', value: money(a * Math.pow(1 + r, y)), highlight: true },
        { label: 'Real Value in Today $', value: money(a / Math.pow(1 + r, y)) },
      ];
    },
  },
  {
    id: 'rule-of-72',
    category: 'business',
    title: 'Rule of 72 Doubling Time',
    summary: 'Estimate years required to double an investment',
    fields: [{ key: 'rate', label: 'Annual Return (%)', type: 'number', defaultValue: '8', step: '0.25' }],
    compute: (v) => {
      const r = Math.max(0.01, num(v.rate));
      return [
        { label: 'Approx. Years (Rule of 72)', value: `${fmt(72 / r, 2)} yrs`, highlight: true },
        { label: 'Exact Doubling Time', value: `${fmt(Math.log(2) / Math.log(1 + r / 100), 2)} yrs` },
      ];
    },
  },
  {
    id: 'present-value-pv',
    category: 'business',
    title: 'Present Value (PV) Calculator',
    summary: 'Discount a future cashflow back to present value',
    fields: [
      { key: 'fv', label: 'Future Value ($)', type: 'number', defaultValue: '50000' },
      { key: 'r', label: 'Discount Rate (%)', type: 'number', defaultValue: '8' },
      { key: 'n', label: 'Periods (Years)', type: 'number', defaultValue: '5' },
    ],
    compute: (v) => {
      const pv = num(v.fv) / Math.pow(1 + num(v.r) / 100, num(v.n));
      return [{ label: 'Present Value', value: money(pv), highlight: true }];
    },
  },
  {
    id: 'future-value-fv',
    category: 'business',
    title: 'Future Value (FV) Annuity',
    summary: 'Project value with recurring monthly contributions',
    fields: [
      { key: 'pmt', label: 'Monthly Deposit ($)', type: 'number', defaultValue: '500' },
      { key: 'r', label: 'Annual Return (%)', type: 'number', defaultValue: '8' },
      { key: 'years', label: 'Years', type: 'number', defaultValue: '15' },
    ],
    compute: (v) => {
      const pmt = num(v.pmt), mr = num(v.r) / 100 / 12, n = Math.max(1, num(v.years) * 12);
      const fv = mr === 0 ? pmt * n : pmt * ((Math.pow(1 + mr, n) - 1) / mr);
      return [
        { label: 'Future Value', value: money(fv), highlight: true },
        { label: 'Principal Deposited', value: money(pmt * n) },
        { label: 'Investment Gains', value: money(fv - pmt * n) },
      ];
    },
  },
  {
    id: 'stripe-fee-calculator',
    category: 'business',
    title: 'Card / Stripe Fee Calculator',
    summary: 'Calculate processing fees (2.9% + $0.30) and net payout',
    fields: [
      { key: 'charge', label: 'Charge Amount ($)', type: 'number', defaultValue: '100' },
      { key: 'pctFee', label: 'Percentage Fee (%)', type: 'number', defaultValue: '2.9', step: '0.1' },
      { key: 'fixedFee', label: 'Fixed Fee ($)', type: 'number', defaultValue: '0.30', step: '0.05' },
    ],
    compute: (v) => {
      const amt = num(v.charge), p = num(v.pctFee) / 100, f = num(v.fixedFee);
      const fee = amt * p + f;
      const chargeToNet = (amt + f) / (1 - p);
      return [
        { label: 'You Receive (Net)', value: money(amt - fee), highlight: true },
        { label: 'Processing Fee', value: money(fee) },
        { label: 'Charge to Net $' + fmt(amt, 0), value: money(chargeToNet) },
      ];
    },
  },
  {
    id: 'paypal-fee-calculator',
    category: 'business',
    title: 'PayPal Fee Calculator',
    summary: 'Estimate PayPal commercial fee (3.49% + $0.49)',
    fields: [{ key: 'amt', label: 'Amount ($)', type: 'number', defaultValue: '250' }],
    compute: (v) => {
      const a = num(v.amt), fee = a * 0.0349 + 0.49;
      return [
        { label: 'Net Received', value: money(a - fee), highlight: true },
        { label: 'Estimated Fee', value: money(fee) },
        { label: 'Gross Up to Net $' + fmt(a, 0), value: money((a + 0.49) / (1 - 0.0349)) },
      ];
    },
  },
  {
    id: 'burn-rate-runway',
    category: 'business',
    title: 'Startup Burn Rate & Runway',
    summary: 'Compute net monthly burn and cash runway in months',
    fields: [
      { key: 'cash', label: 'Cash Balance ($)', type: 'number', defaultValue: '500000' },
      { key: 'rev', label: 'Monthly Revenue ($)', type: 'number', defaultValue: '18000' },
      { key: 'exp', label: 'Monthly Expenses ($)', type: 'number', defaultValue: '52000' },
    ],
    compute: (v) => {
      const netBurn = num(v.exp) - num(v.rev);
      const runway = netBurn > 0 ? num(v.cash) / netBurn : Infinity;
      return [
        { label: 'Cash Runway', value: Number.isFinite(runway) ? `${fmt(runway, 1)} months` : 'Cash-flow Positive', highlight: true },
        { label: 'Net Monthly Burn', value: money(netBurn) },
      ];
    },
  },
  {
    id: 'saas-mrr-arr-calculator',
    category: 'business',
    title: 'SaaS MRR & ARR Calculator',
    summary: 'Project Monthly & Annual Recurring Revenue',
    fields: [
      { key: 'customers', label: 'Active Customers', type: 'number', defaultValue: '240' },
      { key: 'arpu', label: 'ARPU / Month ($)', type: 'number', defaultValue: '49' },
      { key: 'growth', label: 'Monthly Growth (%)', type: 'number', defaultValue: '8' },
    ],
    compute: (v) => {
      const mrr = num(v.customers) * num(v.arpu);
      const mrr12 = mrr * Math.pow(1 + num(v.growth) / 100, 12);
      return [
        { label: 'Current MRR', value: money(mrr), highlight: true },
        { label: 'Current ARR', value: money(mrr * 12) },
        { label: 'Projected MRR (12 mo)', value: money(mrr12) },
      ];
    },
  },
  {
    id: 'churn-rate-calculator',
    category: 'business',
    title: 'Customer Churn & Lifetime',
    summary: 'Calculate monthly/annual churn & average customer lifespan',
    fields: [
      { key: 'start', label: 'Start Customers', type: 'number', defaultValue: '500' },
      { key: 'lost', label: 'Churned This Month', type: 'number', defaultValue: '15' },
    ],
    compute: (v) => {
      const churn = num(v.lost) / Math.max(1, num(v.start));
      return [
        { label: 'Monthly Churn Rate', value: pct(churn * 100), highlight: true },
        { label: 'Implied Annual Churn', value: pct((1 - Math.pow(1 - churn, 12)) * 100) },
        { label: 'Avg Customer Lifespan', value: churn > 0 ? `${fmt(1 / churn, 1)} months` : '∞' },
      ];
    },
  },
  {
    id: 'ltv-cac-ratio',
    category: 'business',
    title: 'SaaS LTV : CAC Ratio',
    summary: 'Evaluate customer lifetime value vs acquisition cost',
    fields: [
      { key: 'arpu', label: 'Monthly ARPU ($)', type: 'number', defaultValue: '79' },
      { key: 'gm', label: 'Gross Margin (%)', type: 'number', defaultValue: '80' },
      { key: 'churn', label: 'Monthly Churn (%)', type: 'number', defaultValue: '3' },
      { key: 'cac', label: 'CAC ($)', type: 'number', defaultValue: '500' },
    ],
    compute: (v) => {
      const ltv = (num(v.arpu) * (num(v.gm) / 100)) / Math.max(0.001, num(v.churn) / 100);
      const ratio = ltv / Math.max(1, num(v.cac));
      return [
        { label: 'LTV : CAC Ratio', value: `${fmt(ratio, 2)}x`, highlight: true },
        { label: 'Customer LTV', value: money(ltv) },
        { label: 'CAC Payback', value: `${fmt(num(v.cac) / Math.max(1, num(v.arpu) * (num(v.gm) / 100)), 1)} months` },
      ];
    },
  },
  {
    id: 'conversion-rate-calculator',
    category: 'business',
    title: 'Conversion Rate Calculator',
    summary: 'Calculate funnel conversion percentage',
    fields: [
      { key: 'visits', label: 'Total Visitors', type: 'number', defaultValue: '12500' },
      { key: 'conv', label: 'Conversions', type: 'number', defaultValue: '425' },
    ],
    compute: (v) => [
      { label: 'Conversion Rate', value: pct((num(v.conv) / Math.max(1, num(v.visits))) * 100), highlight: true },
    ],
  },
  {
    id: 'cpc-cpm-roas-calculator',
    category: 'business',
    title: 'Ad CPC, CPM & ROAS',
    summary: 'Evaluate ad spend efficiency across clicks & revenue',
    fields: [
      { key: 'spend', label: 'Ad Spend ($)', type: 'number', defaultValue: '2000' },
      { key: 'imp', label: 'Impressions', type: 'number', defaultValue: '150000' },
      { key: 'clicks', label: 'Clicks', type: 'number', defaultValue: '3200' },
      { key: 'rev', label: 'Attributed Revenue ($)', type: 'number', defaultValue: '8400' },
    ],
    compute: (v) => {
      const s = num(v.spend), imp = Math.max(1, num(v.imp)), cl = Math.max(1, num(v.clicks));
      return [
        { label: 'ROAS', value: `${fmt(num(v.rev) / Math.max(1, s), 2)}x`, highlight: true },
        { label: 'CPC (Cost / Click)', value: money(s / cl) },
        { label: 'CPM (Cost / 1k Imp)', value: money((s / imp) * 1000) },
        { label: 'CTR', value: pct((cl / imp) * 100) },
      ];
    },
  },
  {
    id: 'ctr-calculator',
    category: 'business',
    title: 'Click-Through Rate (CTR)',
    summary: 'Compute ad or email CTR from impressions & clicks',
    fields: [
      { key: 'clicks', label: 'Clicks', type: 'number', defaultValue: '340' },
      { key: 'impressions', label: 'Impressions', type: 'number', defaultValue: '12000' },
    ],
    compute: (v) => [{ label: 'CTR', value: pct((num(v.clicks) / Math.max(1, num(v.impressions))) * 100), highlight: true }],
  },
  {
    id: 'aov-calculator',
    category: 'business',
    title: 'Average Order Value (AOV)',
    summary: 'Compute average revenue per order',
    fields: [
      { key: 'rev', label: 'Total Revenue ($)', type: 'number', defaultValue: '48500' },
      { key: 'orders', label: 'Number of Orders', type: 'number', defaultValue: '620' },
    ],
    compute: (v) => [{ label: 'Average Order Value', value: money(num(v.rev) / Math.max(1, num(v.orders))), highlight: true }],
  },
  {
    id: 'unit-price-comparator',
    category: 'business',
    title: 'Unit Price Deal Comparator',
    summary: 'Compare two package sizes to find cheaper cost per unit',
    fields: [
      { key: 'p1', label: 'Option A Price ($)', type: 'number', defaultValue: '6.99' },
      { key: 'q1', label: 'Option A Quantity', type: 'number', defaultValue: '500' },
      { key: 'p2', label: 'Option B Price ($)', type: 'number', defaultValue: '11.49' },
      { key: 'q2', label: 'Option B Quantity', type: 'number', defaultValue: '900' },
    ],
    compute: (v) => {
      const u1 = num(v.p1) / Math.max(0.001, num(v.q1)), u2 = num(v.p2) / Math.max(0.001, num(v.q2));
      return [
        { label: 'Best Value', value: u1 < u2 ? 'Option A is cheaper' : u2 < u1 ? 'Option B is cheaper' : 'Equal value', highlight: true },
        { label: 'Option A / Unit', value: `$${u1.toFixed(4)}` },
        { label: 'Option B / Unit', value: `$${u2.toFixed(4)}` },
      ];
    },
  },
  {
    id: 'commission-calculator',
    category: 'business',
    title: 'Sales Commission Calculator',
    summary: 'Calculate sales commission & total compensation',
    fields: [
      { key: 'sales', label: 'Total Sales ($)', type: 'number', defaultValue: '45000' },
      { key: 'rate', label: 'Commission Rate (%)', type: 'number', defaultValue: '12' },
      { key: 'base', label: 'Base Pay ($)', type: 'number', defaultValue: '3000' },
    ],
    compute: (v) => {
      const comm = num(v.sales) * (num(v.rate) / 100);
      return [
        { label: 'Total Pay', value: money(num(v.base) + comm), highlight: true },
        { label: 'Commission Earned', value: money(comm) },
      ];
    },
  },
  {
    id: 'overtime-pay-calculator',
    category: 'business',
    title: 'Overtime Pay Calculator',
    summary: 'Compute regular + 1.5x overtime weekly earnings',
    fields: [
      { key: 'rate', label: 'Hourly Rate ($)', type: 'number', defaultValue: '28' },
      { key: 'reg', label: 'Regular Hours', type: 'number', defaultValue: '40' },
      { key: 'ot', label: 'Overtime Hours', type: 'number', defaultValue: '8' },
      { key: 'mult', label: 'Overtime Multiplier', type: 'number', defaultValue: '1.5', step: '0.1' },
    ],
    compute: (v) => {
      const rPay = num(v.rate) * num(v.reg), otPay = num(v.rate) * num(v.mult) * num(v.ot);
      return [
        { label: 'Total Gross Pay', value: money(rPay + otPay), highlight: true },
        { label: 'Overtime Pay', value: money(otPay) },
      ];
    },
  },
  {
    id: 'invoice-total-calculator',
    category: 'business',
    title: 'Invoice Subtotal, Discount & Tax',
    summary: 'Calculate line total after discount and tax',
    fields: [
      { key: 'qty', label: 'Quantity / Hours', type: 'number', defaultValue: '16' },
      { key: 'rate', label: 'Rate ($)', type: 'number', defaultValue: '125' },
      { key: 'disc', label: 'Discount (%)', type: 'number', defaultValue: '5' },
      { key: 'tax', label: 'Tax (%)', type: 'number', defaultValue: '10' },
    ],
    compute: (v) => {
      const sub = num(v.qty) * num(v.rate);
      const afterDisc = sub * (1 - num(v.disc) / 100);
      const tax = afterDisc * (num(v.tax) / 100);
      return [
        { label: 'Invoice Total', value: money(afterDisc + tax), highlight: true },
        { label: 'Subtotal', value: money(sub) },
        { label: 'Tax', value: money(tax) },
      ];
    },
  },
  {
    id: 'ebitda-margin-calculator',
    category: 'business',
    title: 'EBITDA & Operating Margin',
    summary: 'Compute operating margin from revenue and expenses',
    fields: [
      { key: 'rev', label: 'Revenue ($)', type: 'number', defaultValue: '850000' },
      { key: 'opex', label: 'Operating Costs excl. D&A ($)', type: 'number', defaultValue: '610000' },
    ],
    compute: (v) => {
      const eb = num(v.rev) - num(v.opex);
      return [
        { label: 'EBITDA Margin', value: pct((eb / Math.max(1, num(v.rev))) * 100), highlight: true },
        { label: 'EBITDA', value: money(eb) },
      ];
    },
  },
  {
    id: 'payback-period-calculator',
    category: 'business',
    title: 'Investment Payback Period',
    summary: 'Calculate years to recover upfront project cost',
    fields: [
      { key: 'invest', label: 'Upfront Cost ($)', type: 'number', defaultValue: '60000' },
      { key: 'annual', label: 'Annual Cashflow ($)', type: 'number', defaultValue: '18000' },
    ],
    compute: (v) => [{ label: 'Payback Period', value: `${fmt(num(v.invest) / Math.max(0.01, num(v.annual)), 2)} years`, highlight: true }],
  },

  // MATH, GEOMETRY, DATE & HEALTH (57)
  {
    id: 'percentage-calculator',
    category: 'utilities',
    title: 'Percentage Calculator',
    summary: 'Compute X% of Y and what % X is of Y',
    fields: [
      { key: 'x', label: 'Value X', type: 'number', defaultValue: '25' },
      { key: 'y', label: 'Value Y', type: 'number', defaultValue: '200' },
    ],
    compute: (v) => {
      const x = num(v.x), y = num(v.y);
      return [
        { label: `${x}% of ${y}`, value: fmt((x / 100) * y, 4), highlight: true },
        { label: `${x} as % of ${y}`, value: pct(y === 0 ? 0 : (x / y) * 100) },
      ];
    },
  },
  {
    id: 'percentage-change',
    category: 'utilities',
    title: 'Percentage Change Calculator',
    summary: 'Calculate % increase or decrease from A to B',
    fields: [
      { key: 'a', label: 'Original Value', type: 'number', defaultValue: '80' },
      { key: 'b', label: 'New Value', type: 'number', defaultValue: '112' },
    ],
    compute: (v) => {
      const a = num(v.a), b = num(v.b), diff = b - a;
      return [
        { label: 'Percentage Change', value: pct(a === 0 ? 0 : (diff / Math.abs(a)) * 100), highlight: true },
        { label: 'Absolute Delta', value: fmt(diff) },
      ];
    },
  },
  {
    id: 'percentage-difference',
    category: 'utilities',
    title: 'Percentage Difference Calculator',
    summary: 'Symmetric % difference between two numbers',
    fields: [
      { key: 'a', label: 'Value A', type: 'number', defaultValue: '120' },
      { key: 'b', label: 'Value B', type: 'number', defaultValue: '150' },
    ],
    compute: (v) => {
      const a = num(v.a), b = num(v.b), avg = (Math.abs(a) + Math.abs(b)) / 2;
      return [{ label: 'Percent Difference', value: pct(avg === 0 ? 0 : (Math.abs(a - b) / avg) * 100), highlight: true }];
    },
  },
  {
    id: 'ratio-calculator',
    category: 'utilities',
    title: 'Ratio Simplifier & Scaler',
    summary: 'Reduce A:B to lowest terms and scale to target',
    fields: [
      { key: 'a', label: 'A', type: 'number', defaultValue: '1920' },
      { key: 'b', label: 'B', type: 'number', defaultValue: '1080' },
    ],
    compute: (v) => {
      const gcd = (x: number, y: number): number => (y === 0 ? x : gcd(y, x % y));
      const a = Math.abs(Math.round(num(v.a))), b = Math.abs(Math.round(num(v.b)));
      const d = Math.max(1, gcd(a, b));
      return [
        { label: 'Simplified Ratio', value: `${a / d} : ${b / d}`, highlight: true },
        { label: 'Decimal (A / B)', value: fmt(b === 0 ? 0 : a / b, 4) },
      ];
    },
  },
  {
    id: 'proportion-solver',
    category: 'utilities',
    title: 'Rule of 3 Proportion Solver',
    summary: 'Solve A / B = C / X for X',
    fields: [
      { key: 'a', label: 'A', type: 'number', defaultValue: '3' },
      { key: 'b', label: 'B', type: 'number', defaultValue: '12' },
      { key: 'c', label: 'C', type: 'number', defaultValue: '7' },
    ],
    compute: (v) => [{ label: 'X = (B × C) / A', value: fmt((num(v.b) * num(v.c)) / (num(v.a) || 1), 4), highlight: true }],
  },
  {
    id: 'average-mean-median',
    category: 'utilities',
    title: 'Mean, Median & Mode Calculator',
    summary: 'Compute descriptive statistics for a number list',
    fields: [{ key: 'list', label: 'Numbers (comma or space separated)', type: 'text', defaultValue: '12, 15, 18, 22, 22, 29, 34' }],
    compute: (v) => {
      const nums = (v.list ?? '').split(/[\s,;]+/).map(Number).filter(Number.isFinite).sort((a, b) => a - b);
      if (nums.length === 0) return [{ label: 'Result', value: 'Enter numbers' }];
      const sum = nums.reduce((a, b) => a + b, 0);
      const mean = sum / nums.length;
      const mid = Math.floor(nums.length / 2);
      const median = nums.length % 2 === 0 ? (nums[mid - 1] + nums[mid]) / 2 : nums[mid];
      return [
        { label: 'Mean (Average)', value: fmt(mean, 4), highlight: true },
        { label: 'Median', value: fmt(median, 4) },
        { label: 'Sum / Count', value: `${fmt(sum)} (${nums.length} items)` },
        { label: 'Min / Max', value: `${nums[0]} / ${nums[nums.length - 1]}` },
      ];
    },
  },
  {
    id: 'standard-deviation-calc',
    category: 'utilities',
    title: 'Standard Deviation & Variance',
    summary: 'Compute sample & population σ and σ²',
    fields: [{ key: 'list', label: 'Dataset', type: 'text', defaultValue: '10, 12, 23, 23, 16, 23, 21, 16' }],
    compute: (v) => {
      const nums = (v.list ?? '').split(/[\s,;]+/).map(Number).filter(Number.isFinite);
      if (nums.length < 2) return [{ label: 'Error', value: 'Need at least 2 numbers' }];
      const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
      const ss = nums.reduce((a, b) => a + Math.pow(b - mean, 2), 0);
      return [
        { label: 'Sample Std Dev (s)', value: fmt(Math.sqrt(ss / (nums.length - 1)), 4), highlight: true },
        { label: 'Population Std Dev (σ)', value: fmt(Math.sqrt(ss / nums.length), 4) },
        { label: 'Sample Variance (s²)', value: fmt(ss / (nums.length - 1), 4) },
      ];
    },
  },
  {
    id: 'variance-calculator',
    category: 'utilities',
    title: 'Variance Calculator',
    summary: 'Calculate sample and population variance',
    fields: [{ key: 'list', label: 'Values', type: 'text', defaultValue: '4, 8, 6, 5, 3, 2, 8, 9, 2, 5' }],
    compute: (v) => {
      const nums = (v.list ?? '').split(/[\s,;]+/).map(Number).filter(Number.isFinite);
      if (nums.length < 2) return [{ label: 'Error', value: 'Enter >= 2 numbers' }];
      const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
      const ss = nums.reduce((a, b) => a + (b - mean) ** 2, 0);
      return [
        { label: 'Population Variance', value: fmt(ss / nums.length, 4), highlight: true },
        { label: 'Sample Variance', value: fmt(ss / (nums.length - 1), 4) },
      ];
    },
  },
  {
    id: 'weighted-average',
    category: 'utilities',
    title: 'Weighted Average Calculator',
    summary: 'Enter value:weight pairs for weighted mean',
    fields: [{ key: 'pairs', label: 'value:weight pairs', type: 'text', defaultValue: '90:0.3, 85:0.3, 95:0.4' }],
    compute: (v) => {
      let sw = 0, sv = 0;
      for (const pair of (v.pairs ?? '').split(/[\s,;]+/)) {
        const [val, w] = pair.split(':').map(Number);
        if (Number.isFinite(val) && Number.isFinite(w)) {
          sv += val * w;
          sw += w;
        }
      }
      return [{ label: 'Weighted Average', value: sw ? fmt(sv / sw, 4) : '—', highlight: true }];
    },
  },
  {
    id: 'gpa-calculator',
    category: 'utilities',
    title: '4.0 GPA Calculator',
    summary: 'Calculate GPA from grade:credits pairs',
    fields: [{ key: 'pairs', label: 'gradePoints:credits', type: 'text', defaultValue: '4.0:3, 3.7:4, 3.3:3, 4.0:2' }],
    compute: (v) => {
      let pts = 0, cr = 0;
      for (const pair of (v.pairs ?? '').split(/[\s,;]+/)) {
        const [g, c] = pair.split(':').map(Number);
        if (Number.isFinite(g) && Number.isFinite(c) && c > 0) {
          pts += g * c;
          cr += c;
        }
      }
      return [
        { label: 'Cumulative GPA', value: cr ? fmt(pts / cr, 3) : '—', highlight: true },
        { label: 'Total Credits', value: fmt(cr, 1) },
      ];
    },
  },
  {
    id: 'prime-number-checker',
    category: 'utilities',
    title: 'Prime Number Checker',
    summary: 'Test primality and find nearest primes',
    fields: [{ key: 'n', label: 'Integer', type: 'number', defaultValue: '7919' }],
    compute: (v) => {
      const n = Math.floor(num(v.n));
      const isPrime = (k: number) => {
        if (k < 2) return false;
        for (let i = 2; i * i <= k; i++) if (k % i === 0) return false;
        return true;
      };
      let next = n + 1;
      while (!isPrime(next) && next < n + 10000) next++;
      return [
        { label: `${n} is Prime?`, value: isPrime(n) ? 'YES — Prime' : 'NO — Composite', highlight: true },
        { label: 'Next Prime', value: String(next) },
      ];
    },
  },
  {
    id: 'prime-factorization',
    category: 'utilities',
    title: 'Prime Factorization',
    summary: 'Factor any positive integer into prime powers',
    fields: [{ key: 'n', label: 'Integer (>= 2)', type: 'number', defaultValue: '360' }],
    compute: (v) => {
      let n = Math.max(2, Math.floor(Math.abs(num(v.n, 2))));
      const factors: number[] = [];
      for (let d = 2; d * d <= n; d++) {
        while (n % d === 0) {
          factors.push(d);
          n /= d;
        }
      }
      if (n > 1) factors.push(n);
      return [{ label: 'Prime Factors', value: factors.join(' × '), highlight: true }];
    },
  },
  {
    id: 'gcd-lcm-calculator',
    category: 'utilities',
    title: 'GCD & LCM Calculator',
    summary: 'Greatest Common Divisor & Least Common Multiple',
    fields: [
      { key: 'a', label: 'Integer A', type: 'number', defaultValue: '48' },
      { key: 'b', label: 'Integer B', type: 'number', defaultValue: '180' },
    ],
    compute: (v) => {
      const gcd = (x: number, y: number): number => (y === 0 ? x : gcd(y, x % y));
      const a = Math.abs(Math.round(num(v.a))), b = Math.abs(Math.round(num(v.b)));
      const g = gcd(a, b);
      const l = g === 0 ? 0 : (a * b) / g;
      return [
        { label: 'GCD', value: String(g), highlight: true },
        { label: 'LCM', value: String(l) },
      ];
    },
  },
  {
    id: 'factorial-calculator',
    category: 'utilities',
    title: 'Factorial (n!) Calculator',
    summary: 'Exact BigInt factorial up to 500!',
    fields: [{ key: 'n', label: 'n (0–500)', type: 'number', defaultValue: '20' }],
    compute: (v) => {
      const n = Math.max(0, Math.min(500, Math.floor(num(v.n))));
      let res = 1n;
      for (let i = 2n; i <= BigInt(n); i++) res *= i;
      const s = res.toString();
      return [
        { label: `${n}!`, value: s.length > 60 ? `${s.slice(0, 36)}… (${s.length} digits)` : s, highlight: true },
        { label: 'Digit Count', value: String(s.length) },
      ];
    },
  },
  {
    id: 'permutation-npr',
    category: 'utilities',
    title: 'Permutations (nPr) Calculator',
    summary: 'Calculate ordered arrangements P(n, r)',
    fields: [
      { key: 'n', label: 'Total items (n)', type: 'number', defaultValue: '10' },
      { key: 'r', label: 'Chosen (r)', type: 'number', defaultValue: '4' },
    ],
    compute: (v) => {
      const n = Math.max(0, Math.min(100, Math.floor(num(v.n))));
      const r = Math.max(0, Math.min(n, Math.floor(num(v.r))));
      let p = 1n;
      for (let i = 0; i < r; i++) p *= BigInt(n - i);
      return [{ label: `P(${n}, ${r})`, value: p.toString(), highlight: true }];
    },
  },
  {
    id: 'combination-ncr',
    category: 'utilities',
    title: 'Combinations (nCr) Calculator',
    summary: 'Calculate unordered combinations C(n, r)',
    fields: [
      { key: 'n', label: 'Total items (n)', type: 'number', defaultValue: '52' },
      { key: 'r', label: 'Chosen (r)', type: 'number', defaultValue: '5' },
    ],
    compute: (v) => {
      const n = Math.max(0, Math.min(200, Math.floor(num(v.n))));
      const r = Math.max(0, Math.min(n, Math.floor(num(v.r))));
      let res = 1n;
      for (let i = 1; i <= r; i++) {
        res = (res * BigInt(n - i + 1)) / BigInt(i);
      }
      return [{ label: `C(${n}, ${r})`, value: res.toString(), highlight: true }];
    },
  },
  {
    id: 'fibonacci-generator',
    category: 'utilities',
    title: 'Fibonacci Sequence Generator',
    summary: 'Generate up to 100 exact Fibonacci terms',
    fields: [{ key: 'count', label: 'Terms (1–100)', type: 'number', defaultValue: '15' }],
    compute: (v) => {
      const count = Math.max(1, Math.min(100, Math.floor(num(v.count, 10))));
      const seq: bigint[] = [0n, 1n];
      while (seq.length < count) seq.push(seq[seq.length - 1] + seq[seq.length - 2]);
      const slice = seq.slice(0, count);
      return [
        { label: `F(${count - 1})`, value: slice[slice.length - 1].toString(), highlight: true },
        { label: 'Sequence', value: slice.map((x) => x.toString()).join(', ') },
      ];
    },
  },
  {
    id: 'power-exponent-calc',
    category: 'utilities',
    title: 'Exponent & Power Calculator',
    summary: 'Compute x^y for integers and decimals',
    fields: [
      { key: 'base', label: 'Base (x)', type: 'number', defaultValue: '2' },
      { key: 'exp', label: 'Exponent (y)', type: 'number', defaultValue: '16' },
    ],
    compute: (v) => [{ label: 'Result', value: fmt(Math.pow(num(v.base), num(v.exp)), 6), highlight: true }],
  },
  {
    id: 'nth-root-calculator',
    category: 'utilities',
    title: 'Square & Nth Root Calculator',
    summary: 'Compute √x, ∛x, and custom nth root',
    fields: [
      { key: 'x', label: 'Number (x)', type: 'number', defaultValue: '625' },
      { key: 'n', label: 'Root (n)', type: 'number', defaultValue: '4' },
    ],
    compute: (v) => [{ label: `${num(v.n)}th root of ${num(v.x)}`, value: fmt(Math.pow(num(v.x), 1 / Math.max(0.0001, num(v.n))), 6), highlight: true }],
  },
  {
    id: 'logarithm-calculator',
    category: 'utilities',
    title: 'Logarithm (log, ln, log₂)',
    summary: 'Compute natural log, base-10, base-2 & custom base',
    fields: [
      { key: 'x', label: 'Value (x > 0)', type: 'number', defaultValue: '1024' },
      { key: 'base', label: 'Custom Base', type: 'number', defaultValue: '2' },
    ],
    compute: (v) => {
      const x = Math.max(1e-12, num(v.x)), b = Math.max(1e-12, num(v.base));
      return [
        { label: `log_${b}(${x})`, value: fmt(Math.log(x) / Math.log(b), 6), highlight: true },
        { label: 'ln(x)', value: fmt(Math.log(x), 6) },
        { label: 'log₁₀(x)', value: fmt(Math.log10(x), 6) },
      ];
    },
  },
  {
    id: 'modulo-calculator',
    category: 'utilities',
    title: 'Modulo & Euclidean Remainder',
    summary: 'Compute quotient and remainder A mod B',
    fields: [
      { key: 'a', label: 'Dividend (A)', type: 'number', defaultValue: '100' },
      { key: 'b', label: 'Divisor (B)', type: 'number', defaultValue: '7' },
    ],
    compute: (v) => {
      const a = num(v.a), b = num(v.b) || 1;
      return [
        { label: `${a} mod ${b}`, value: String(((a % b) + b) % b), highlight: true },
        { label: 'Integer Quotient', value: String(Math.floor(a / b)) },
      ];
    },
  },
  {
    id: 'quadratic-solver',
    category: 'utilities',
    title: 'Quadratic Equation Solver',
    summary: 'Solve ax² + bx + c = 0 including complex roots',
    fields: [
      { key: 'a', label: 'a', type: 'number', defaultValue: '1' },
      { key: 'b', label: 'b', type: 'number', defaultValue: '-5' },
      { key: 'c', label: 'c', type: 'number', defaultValue: '6' },
    ],
    compute: (v) => {
      const a = num(v.a) || 1, b = num(v.b), c = num(v.c);
      const d = b * b - 4 * a * c;
      if (d >= 0) {
        const x1 = (-b + Math.sqrt(d)) / (2 * a);
        const x2 = (-b - Math.sqrt(d)) / (2 * a);
        return [
          { label: 'Roots', value: `x₁ = ${fmt(x1, 4)}, x₂ = ${fmt(x2, 4)}`, highlight: true },
          { label: 'Discriminant (Δ)', value: fmt(d) },
        ];
      }
      const real = -b / (2 * a), imag = Math.sqrt(-d) / (2 * a);
      return [
        { label: 'Complex Roots', value: `${fmt(real, 3)} ± ${fmt(imag, 3)}i`, highlight: true },
        { label: 'Discriminant (Δ)', value: fmt(d) },
      ];
    },
  },
  {
    id: 'linear-equation-2x2',
    category: 'utilities',
    title: '2×2 Linear System Solver',
    summary: 'Solve a₁x + b₁y = c₁ and a₂x + b₂y = c₂',
    fields: [
      { key: 'a1', label: 'a₁', type: 'number', defaultValue: '2' },
      { key: 'b1', label: 'b₁', type: 'number', defaultValue: '3' },
      { key: 'c1', label: 'c₁', type: 'number', defaultValue: '13' },
      { key: 'a2', label: 'a₂', type: 'number', defaultValue: '1' },
      { key: 'b2', label: 'b₂', type: 'number', defaultValue: '-1' },
      { key: 'c2', label: 'c₂', type: 'number', defaultValue: '-1' },
    ],
    compute: (v) => {
      const a1 = num(v.a1), b1 = num(v.b1), c1 = num(v.c1), a2 = num(v.a2), b2 = num(v.b2), c2 = num(v.c2);
      const det = a1 * b2 - a2 * b1;
      if (det === 0) return [{ label: 'Solution', value: 'Parallel or coincident lines (det = 0)' }];
      return [
        { label: '(x, y)', value: `x = ${fmt((c1 * b2 - c2 * b1) / det, 4)}, y = ${fmt((a1 * c2 - a2 * c1) / det, 4)}`, highlight: true },
      ];
    },
  },
  {
    id: 'pythagorean-theorem',
    category: 'utilities',
    title: 'Pythagorean Hypotenuse Calculator',
    summary: 'Calculate right-triangle hypotenuse c = √(a² + b²)',
    fields: [
      { key: 'a', label: 'Side a', type: 'number', defaultValue: '3' },
      { key: 'b', label: 'Side b', type: 'number', defaultValue: '4' },
    ],
    compute: (v) => {
      const a = num(v.a), b = num(v.b), c = Math.hypot(a, b);
      return [
        { label: 'Hypotenuse (c)', value: fmt(c, 4), highlight: true },
        { label: 'Area', value: fmt((a * b) / 2, 4) },
        { label: 'Perimeter', value: fmt(a + b + c, 4) },
      ];
    },
  },
  {
    id: 'triangle-area-heron',
    category: 'utilities',
    title: 'Triangle Area (Heron’s Formula)',
    summary: 'Find area & angles from three side lengths',
    fields: [
      { key: 'a', label: 'Side a', type: 'number', defaultValue: '5' },
      { key: 'b', label: 'Side b', type: 'number', defaultValue: '6' },
      { key: 'c', label: 'Side c', type: 'number', defaultValue: '7' },
    ],
    compute: (v) => {
      const a = num(v.a), b = num(v.b), c = num(v.c), s = (a + b + c) / 2;
      const sq = s * (s - a) * (s - b) * (s - c);
      return sq <= 0
        ? [{ label: 'Error', value: 'Invalid triangle inequality' }]
        : [
            { label: 'Area', value: fmt(Math.sqrt(sq), 4), highlight: true },
            { label: 'Perimeter', value: fmt(a + b + c, 4) },
          ];
    },
  },
  {
    id: 'circle-calculator',
    category: 'utilities',
    title: 'Circle Area & Circumference',
    summary: 'Compute diameter, circumference & area from radius',
    fields: [{ key: 'r', label: 'Radius (r)', type: 'number', defaultValue: '10' }],
    compute: (v) => {
      const r = Math.max(0, num(v.r));
      return [
        { label: 'Area (πr²)', value: fmt(Math.PI * r * r, 4), highlight: true },
        { label: 'Circumference (2πr)', value: fmt(2 * Math.PI * r, 4) },
        { label: 'Diameter (2r)', value: fmt(2 * r, 4) },
      ];
    },
  },
  {
    id: 'rectangle-perimeter-area',
    category: 'utilities',
    title: 'Rectangle Area & Diagonal',
    summary: 'Compute area, perimeter & diagonal length',
    fields: [
      { key: 'w', label: 'Width', type: 'number', defaultValue: '12' },
      { key: 'h', label: 'Height', type: 'number', defaultValue: '9' },
    ],
    compute: (v) => {
      const w = num(v.w), h = num(v.h);
      return [
        { label: 'Area', value: fmt(w * h, 4), highlight: true },
        { label: 'Perimeter', value: fmt(2 * (w + h), 4) },
        { label: 'Diagonal', value: fmt(Math.hypot(w, h), 4) },
      ];
    },
  },
  {
    id: 'trapezoid-area',
    category: 'utilities',
    title: 'Trapezoid Area Calculator',
    summary: 'Compute area ((a + b) / 2) × h',
    fields: [
      { key: 'a', label: 'Top Base (a)', type: 'number', defaultValue: '8' },
      { key: 'b', label: 'Bottom Base (b)', type: 'number', defaultValue: '14' },
      { key: 'h', label: 'Height (h)', type: 'number', defaultValue: '6' },
    ],
    compute: (v) => [{ label: 'Area', value: fmt(((num(v.a) + num(v.b)) / 2) * num(v.h), 4), highlight: true }],
  },
  {
    id: 'sphere-volume-surface',
    category: 'utilities',
    title: 'Sphere Volume & Surface Area',
    summary: 'Compute 4/3πr³ volume and 4πr² surface area',
    fields: [{ key: 'r', label: 'Radius (r)', type: 'number', defaultValue: '5' }],
    compute: (v) => {
      const r = Math.max(0, num(v.r));
      return [
        { label: 'Volume', value: fmt((4 / 3) * Math.PI * r ** 3, 4), highlight: true },
        { label: 'Surface Area', value: fmt(4 * Math.PI * r ** 2, 4) },
      ];
    },
  },
  {
    id: 'cylinder-volume-surface',
    category: 'utilities',
    title: 'Cylinder Volume & Surface Area',
    summary: 'Compute πr²h volume and lateral/total surface area',
    fields: [
      { key: 'r', label: 'Radius (r)', type: 'number', defaultValue: '4' },
      { key: 'h', label: 'Height (h)', type: 'number', defaultValue: '10' },
    ],
    compute: (v) => {
      const r = Math.max(0, num(v.r)), h = Math.max(0, num(v.h));
      return [
        { label: 'Volume', value: fmt(Math.PI * r * r * h, 4), highlight: true },
        { label: 'Total Surface Area', value: fmt(2 * Math.PI * r * (r + h), 4) },
      ];
    },
  },
  {
    id: 'cone-volume-surface',
    category: 'utilities',
    title: 'Cone Volume & Slant Area',
    summary: 'Compute circular cone volume and surface area',
    fields: [
      { key: 'r', label: 'Radius (r)', type: 'number', defaultValue: '3' },
      { key: 'h', label: 'Height (h)', type: 'number', defaultValue: '7' },
    ],
    compute: (v) => {
      const r = Math.max(0, num(v.r)), h = Math.max(0, num(v.h)), slant = Math.hypot(r, h);
      return [
        { label: 'Volume', value: fmt((Math.PI * r * r * h) / 3, 4), highlight: true },
        { label: 'Surface Area', value: fmt(Math.PI * r * (r + slant), 4) },
      ];
    },
  },
  {
    id: 'cube-volume-surface',
    category: 'utilities',
    title: 'Cube & Cuboid Volume',
    summary: 'Compute volume, surface area & space diagonal',
    fields: [
      { key: 'l', label: 'Length', type: 'number', defaultValue: '5' },
      { key: 'w', label: 'Width', type: 'number', defaultValue: '5' },
      { key: 'h', label: 'Height', type: 'number', defaultValue: '5' },
    ],
    compute: (v) => {
      const l = num(v.l), w = num(v.w), h = num(v.h);
      return [
        { label: 'Volume', value: fmt(l * w * h, 4), highlight: true },
        { label: 'Surface Area', value: fmt(2 * (l * w + l * h + w * h), 4) },
        { label: 'Space Diagonal', value: fmt(Math.hypot(l, w, h), 4) },
      ];
    },
  },
  {
    id: 'distance-2d-points',
    category: 'utilities',
    title: '2D Distance & Slope Calculator',
    summary: 'Distance, midpoint, and slope between (x₁,y₁) and (x₂,y₂)',
    fields: [
      { key: 'x1', label: 'x₁', type: 'number', defaultValue: '2' },
      { key: 'y1', label: 'y₁', type: 'number', defaultValue: '3' },
      { key: 'x2', label: 'x₂', type: 'number', defaultValue: '8' },
      { key: 'y2', label: 'y₂', type: 'number', defaultValue: '11' },
    ],
    compute: (v) => {
      const x1 = num(v.x1), y1 = num(v.y1), x2 = num(v.x2), y2 = num(v.y2);
      const dx = x2 - x1, dy = y2 - y1;
      return [
        { label: 'Euclidean Distance', value: fmt(Math.hypot(dx, dy), 4), highlight: true },
        { label: 'Midpoint', value: `(${fmt((x1 + x2) / 2, 2)}, ${fmt((y1 + y2) / 2, 2)})` },
        { label: 'Slope (m)', value: dx === 0 ? 'Undefined (vertical)' : fmt(dy / dx, 4) },
      ];
    },
  },
  {
    id: 'days-between-dates',
    category: 'utilities',
    title: 'Days Between Two Dates',
    summary: 'Calculate exact days, weeks, and hours between dates',
    fields: [
      { key: 'd1', label: 'Start Date', type: 'date', defaultValue: '2026-01-01' },
      { key: 'd2', label: 'End Date', type: 'date', defaultValue: '2026-12-31' },
    ],
    compute: (v) => {
      const t1 = Date.parse(v.d1 || ''), t2 = Date.parse(v.d2 || '');
      if (Number.isNaN(t1) || Number.isNaN(t2)) return [{ label: 'Error', value: 'Select valid dates' }];
      const days = Math.round((t2 - t1) / 86400000);
      return [
        { label: 'Total Days', value: `${Math.abs(days)} days`, highlight: true },
        { label: 'Weeks + Days', value: `${Math.floor(Math.abs(days) / 7)}w ${Math.abs(days) % 7}d` },
        { label: 'Hours', value: fmt(Math.abs(days) * 24, 0) },
      ];
    },
  },
  {
    id: 'add-days-to-date',
    category: 'utilities',
    title: 'Add Days to Date',
    summary: 'Find target calendar date after adding N days',
    fields: [
      { key: 'd', label: 'Start Date', type: 'date', defaultValue: '2026-12-07' },
      { key: 'days', label: 'Days to Add', type: 'number', defaultValue: '90' },
    ],
    compute: (v) => {
      const t = Date.parse(v.d || '');
      if (Number.isNaN(t)) return [{ label: 'Error', value: 'Invalid date' }];
      const out = new Date(t + Math.round(num(v.days)) * 86400000);
      return [
        { label: 'Result Date', value: out.toISOString().slice(0, 10), highlight: true },
        { label: 'Day of Week', value: out.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }) },
      ];
    },
  },
  {
    id: 'subtract-days-date',
    category: 'utilities',
    title: 'Subtract Days from Date',
    summary: 'Find past calendar date by subtracting N days',
    fields: [
      { key: 'd', label: 'Reference Date', type: 'date', defaultValue: '2026-12-07' },
      { key: 'days', label: 'Days to Subtract', type: 'number', defaultValue: '30' },
    ],
    compute: (v) => {
      const t = Date.parse(v.d || '');
      if (Number.isNaN(t)) return [{ label: 'Error', value: 'Invalid date' }];
      const out = new Date(t - Math.round(num(v.days)) * 86400000);
      return [
        { label: 'Result Date', value: out.toISOString().slice(0, 10), highlight: true },
        { label: 'Day of Week', value: out.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }) },
      ];
    },
  },
  {
    id: 'age-calculator',
    category: 'utilities',
    title: 'Exact Age Calculator',
    summary: 'Calculate age in years, months, and total days lived',
    fields: [{ key: 'dob', label: 'Date of Birth', type: 'date', defaultValue: '1998-06-15' }],
    compute: (v) => {
      const dob = new Date(v.dob || '');
      if (Number.isNaN(dob.getTime())) return [{ label: 'Error', value: 'Invalid birth date' }];
      const now = new Date();
      let years = now.getFullYear() - dob.getFullYear();
      let months = now.getMonth() - dob.getMonth();
      if (now.getDate() < dob.getDate()) months--;
      if (months < 0) {
        years--;
        months += 12;
      }
      const totalDays = Math.floor((now.getTime() - dob.getTime()) / 86400000);
      return [
        { label: 'Age', value: `${years} years, ${months} months`, highlight: true },
        { label: 'Total Days', value: fmt(totalDays, 0) },
      ];
    },
  },
  {
    id: 'weekday-finder',
    category: 'utilities',
    title: 'Day of Week Finder',
    summary: 'Find exact weekday & ISO week number for any date',
    fields: [{ key: 'd', label: 'Date', type: 'date', defaultValue: '2026-12-07' }],
    compute: (v) => {
      const dt = new Date(v.d || '');
      if (Number.isNaN(dt.getTime())) return [{ label: 'Error', value: 'Invalid date' }];
      return [
        { label: 'Weekday', value: dt.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }), highlight: true },
        { label: 'Month', value: dt.toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' }) },
      ];
    },
  },
  {
    id: 'leap-year-checker',
    category: 'utilities',
    title: 'Leap Year Checker',
    summary: 'Check Gregorian leap year status & nearby leap years',
    fields: [{ key: 'year', label: 'Year', type: 'number', defaultValue: '2028' }],
    compute: (v) => {
      const y = Math.round(num(v.year));
      const isLeap = (yr: number) => (yr % 4 === 0 && yr % 100 !== 0) || yr % 400 === 0;
      let next = y + 1;
      while (!isLeap(next)) next++;
      return [
        { label: `${y} Leap Year?`, value: isLeap(y) ? 'YES (366 days)' : 'NO (365 days)', highlight: true },
        { label: 'Next Leap Year', value: String(next) },
      ];
    },
  },
  {
    id: 'working-days-counter',
    category: 'utilities',
    title: 'Business / Working Days Counter',
    summary: 'Count weekdays (Mon–Fri) between two dates',
    fields: [
      { key: 'd1', label: 'Start Date', type: 'date', defaultValue: '2026-12-01' },
      { key: 'd2', label: 'End Date', type: 'date', defaultValue: '2026-12-31' },
    ],
    compute: (v) => {
      const s = new Date(v.d1 || ''), e = new Date(v.d2 || '');
      if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return [{ label: 'Error', value: 'Invalid dates' }];
      const cur = new Date(Math.min(s.getTime(), e.getTime()));
      const end = new Date(Math.max(s.getTime(), e.getTime()));
      let work = 0, weekend = 0;
      while (cur <= end && work + weekend < 20000) {
        const day = cur.getUTCDay();
        if (day === 0 || day === 6) weekend++;
        else work++;
        cur.setUTCDate(cur.getUTCDate() + 1);
      }
      return [
        { label: 'Working Days (Mon–Fri)', value: String(work), highlight: true },
        { label: 'Weekend Days', value: String(weekend) },
      ];
    },
  },
  {
    id: 'bmi-calculator',
    category: 'utilities',
    title: 'BMI (Body Mass Index) Calculator',
    summary: 'Compute BMI & WHO weight category locally',
    fields: [
      { key: 'kg', label: 'Weight (kg)', type: 'number', defaultValue: '70' },
      { key: 'cm', label: 'Height (cm)', type: 'number', defaultValue: '175' },
    ],
    compute: (v) => {
      const h = Math.max(0.5, num(v.cm) / 100), bmi = num(v.kg) / (h * h);
      const cat = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal weight' : bmi < 30 ? 'Overweight' : 'Obesity';
      return [
        { label: 'BMI', value: fmt(bmi, 1), highlight: true },
        { label: 'Category', value: cat },
      ];
    },
  },
  {
    id: 'bmr-calorie-calculator',
    category: 'utilities',
    title: 'BMR Basal Metabolic Rate',
    summary: 'Mifflin-St Jeor daily resting calorie burn',
    fields: [
      { key: 'kg', label: 'Weight (kg)', type: 'number', defaultValue: '72' },
      { key: 'cm', label: 'Height (cm)', type: 'number', defaultValue: '178' },
      { key: 'age', label: 'Age', type: 'number', defaultValue: '28' },
    ],
    compute: (v) => {
      const base = 10 * num(v.kg) + 6.25 * num(v.cm) - 5 * num(v.age);
      return [
        { label: 'BMR (Male formula)', value: `${fmt(base + 5, 0)} kcal/day`, highlight: true },
        { label: 'BMR (Female formula)', value: `${fmt(base - 161, 0)} kcal/day` },
      ];
    },
  },
  {
    id: 'tdee-macro-calculator',
    category: 'utilities',
    title: 'TDEE & Daily Calorie Estimator',
    summary: 'Estimate maintenance calories by activity multiplier',
    fields: [
      { key: 'bmr', label: 'BMR (kcal)', type: 'number', defaultValue: '1700' },
      { key: 'act', label: 'Activity Multiplier (1.2–1.9)', type: 'number', defaultValue: '1.55', step: '0.05' },
    ],
    compute: (v) => {
      const tdee = num(v.bmr) * num(v.act);
      return [
        { label: 'Maintenance (TDEE)', value: `${fmt(tdee, 0)} kcal/day`, highlight: true },
        { label: 'Mild Cut (-400 kcal)', value: `${fmt(tdee - 400, 0)} kcal/day` },
        { label: 'Lean Bulk (+300 kcal)', value: `${fmt(tdee + 300, 0)} kcal/day` },
      ];
    },
  },
  {
    id: 'water-intake-calculator',
    category: 'utilities',
    title: 'Daily Hydration Estimator',
    summary: 'Estimate daily water intake in liters & cups',
    fields: [
      { key: 'kg', label: 'Weight (kg)', type: 'number', defaultValue: '70' },
      { key: 'ex', label: 'Exercise Minutes / Day', type: 'number', defaultValue: '45' },
    ],
    compute: (v) => {
      const l = num(v.kg) * 0.033 + (num(v.ex) / 30) * 0.35;
      return [
        { label: 'Recommended Water', value: `${fmt(l, 2)} L / day`, highlight: true },
        { label: '250mL Glasses', value: `${fmt(l / 0.25, 0)} glasses` },
      ];
    },
  },
  {
    id: 'heart-rate-zones',
    category: 'utilities',
    title: 'Heart Rate Training Zones',
    summary: 'Compute Zone 1–5 BPM bands from age',
    fields: [{ key: 'age', label: 'Age', type: 'number', defaultValue: '30' }],
    compute: (v) => {
      const maxHr = 220 - num(v.age);
      return [
        { label: 'Estimated Max HR', value: `${maxHr} bpm`, highlight: true },
        { label: 'Zone 2 (Aerobic 60–70%)', value: `${Math.round(maxHr * 0.6)}–${Math.round(maxHr * 0.7)} bpm` },
        { label: 'Zone 4 (Threshold 80–90%)', value: `${Math.round(maxHr * 0.8)}–${Math.round(maxHr * 0.9)} bpm` },
      ];
    },
  },
  {
    id: 'running-pace-calculator',
    category: 'utilities',
    title: 'Running Pace & Speed Calculator',
    summary: 'Calculate min/km, min/mile & km/h from distance & time',
    fields: [
      { key: 'km', label: 'Distance (km)', type: 'number', defaultValue: '10', step: '0.1' },
      { key: 'min', label: 'Total Time (minutes)', type: 'number', defaultValue: '48' },
    ],
    compute: (v) => {
      const km = Math.max(0.01, num(v.km)), m = Math.max(0.01, num(v.min));
      const pKm = m / km, pMi = pKm * 1.60934;
      const fmtPace = (p: number) => `${Math.floor(p)}:${String(Math.round((p % 1) * 60)).padStart(2, '0')}`;
      return [
        { label: 'Pace / km', value: `${fmtPace(pKm)} /km`, highlight: true },
        { label: 'Pace / mile', value: `${fmtPace(pMi)} /mi` },
        { label: 'Average Speed', value: `${fmt((km / m) * 60, 2)} km/h` },
      ];
    },
  },
  {
    id: 'aspect-ratio-calc',
    category: 'utilities',
    title: 'Aspect Ratio Dimension Scaler',
    summary: 'Compute missing width or height keeping exact aspect ratio',
    fields: [
      { key: 'w', label: 'Original Width', type: 'number', defaultValue: '1920' },
      { key: 'h', label: 'Original Height', type: 'number', defaultValue: '1080' },
      { key: 'nw', label: 'New Width', type: 'number', defaultValue: '1280' },
    ],
    compute: (v) => {
      const w = Math.max(1, num(v.w)), h = Math.max(1, num(v.h)), nw = Math.max(1, num(v.nw));
      return [
        { label: 'Scaled Dimensions', value: `${nw} × ${Math.round((nw * h) / w)} px`, highlight: true },
        { label: 'Ratio', value: fmt(w / h, 4) },
      ];
    },
  },
  {
    id: 'ppi-dpi-calculator',
    category: 'utilities',
    title: 'Screen PPI / DPI Calculator',
    summary: 'Compute pixel density from resolution and diagonal inches',
    fields: [
      { key: 'w', label: 'Width (px)', type: 'number', defaultValue: '2560' },
      { key: 'h', label: 'Height (px)', type: 'number', defaultValue: '1440' },
      { key: 'diag', label: 'Diagonal (inches)', type: 'number', defaultValue: '27', step: '0.1' },
    ],
    compute: (v) => {
      const diagPx = Math.hypot(num(v.w), num(v.h)), ppi = diagPx / Math.max(0.1, num(v.diag));
      return [
        { label: 'Pixel Density', value: `${fmt(ppi, 1)} PPI`, highlight: true },
        { label: 'Total Megapixels', value: `${fmt((num(v.w) * num(v.h)) / 1e6, 2)} MP` },
      ];
    },
  },
  {
    id: 'megapixel-calculator',
    category: 'utilities',
    title: 'Image Megapixel & Print Size',
    summary: 'Calculate MP and 300 DPI print dimensions',
    fields: [
      { key: 'w', label: 'Width (px)', type: 'number', defaultValue: '6000' },
      { key: 'h', label: 'Height (px)', type: 'number', defaultValue: '4000' },
    ],
    compute: (v) => {
      const w = num(v.w), h = num(v.h);
      return [
        { label: 'Megapixels', value: `${fmt((w * h) / 1e6, 2)} MP`, highlight: true },
        { label: '300 DPI Print Size', value: `${fmt(w / 300, 1)}" × ${fmt(h / 300, 1)}"` },
      ];
    },
  },
  {
    id: 'fuel-cost-calculator',
    category: 'utilities',
    title: 'Trip Fuel Cost Calculator',
    summary: 'Estimate fuel required and trip cost by distance & MPG/L100km',
    fields: [
      { key: 'dist', label: 'Distance (km)', type: 'number', defaultValue: '450' },
      { key: 'eff', label: 'Liters / 100 km', type: 'number', defaultValue: '7.2', step: '0.1' },
      { key: 'price', label: 'Fuel Price / Liter ($)', type: 'number', defaultValue: '1.65', step: '0.05' },
    ],
    compute: (v) => {
      const liters = (num(v.dist) / 100) * num(v.eff);
      return [
        { label: 'Estimated Fuel Cost', value: money(liters * num(v.price)), highlight: true },
        { label: 'Fuel Needed', value: `${fmt(liters, 2)} L` },
      ];
    },
  },
  {
    id: 'electricity-cost-calc',
    category: 'utilities',
    title: 'Electricity Usage & Cost',
    summary: 'Calculate daily & monthly kWh energy bill from Wattage',
    fields: [
      { key: 'watts', label: 'Appliance Power (W)', type: 'number', defaultValue: '1200' },
      { key: 'hrs', label: 'Hours / Day', type: 'number', defaultValue: '6' },
      { key: 'rate', label: 'Rate ($ / kWh)', type: 'number', defaultValue: '0.16', step: '0.01' },
    ],
    compute: (v) => {
      const kwhDay = (num(v.watts) / 1000) * num(v.hrs);
      return [
        { label: 'Monthly Cost (30d)', value: money(kwhDay * 30 * num(v.rate)), highlight: true },
        { label: 'Daily Energy', value: `${fmt(kwhDay, 2)} kWh` },
        { label: 'Annual Cost', value: money(kwhDay * 365 * num(v.rate)) },
      ];
    },
  },
  {
    id: 'download-time-calc',
    category: 'utilities',
    title: 'Download Time Calculator',
    summary: 'Estimate transfer time from file size (GB) and speed (Mbps)',
    fields: [
      { key: 'gb', label: 'File Size (GB)', type: 'number', defaultValue: '12.5', step: '0.5' },
      { key: 'mbps', label: 'Connection Speed (Mbps)', type: 'number', defaultValue: '150' },
    ],
    compute: (v) => {
      const bits = num(v.gb) * 8000; // gigabits
      const sec = bits / Math.max(0.1, num(v.mbps));
      const min = Math.floor(sec / 60);
      return [
        { label: 'Estimated Transfer Time', value: min > 0 ? `${min}m ${Math.round(sec % 60)}s` : `${fmt(sec, 1)}s`, highlight: true },
        { label: 'Effective Rate', value: `${fmt(num(v.mbps) / 8, 2)} MB/s` },
      ];
    },
  },
  {
    id: 'ohms-law-calculator',
    category: 'utilities',
    title: 'Ohm’s Law & Power Calculator',
    summary: 'Compute Voltage (V), Resistance (Ω) & Watts from I and R',
    fields: [
      { key: 'v', label: 'Voltage (V)', type: 'number', defaultValue: '12' },
      { key: 'r', label: 'Resistance (Ω)', type: 'number', defaultValue: '100' },
    ],
    compute: (v) => {
      const volts = num(v.v), ohms = Math.max(0.001, num(v.r)), amps = volts / ohms;
      return [
        { label: 'Current (I)', value: `${fmt(amps, 4)} A (${fmt(amps * 1000, 1)} mA)`, highlight: true },
        { label: 'Power (P = V×I)', value: `${fmt(volts * amps, 4)} W` },
      ];
    },
  },
  {
    id: 'resistor-led-calculator',
    category: 'utilities',
    title: 'LED Series Resistor Calculator',
    summary: 'Calculate limiting resistor (Ω) for an LED circuit',
    fields: [
      { key: 'vs', label: 'Supply Voltage (V)', type: 'number', defaultValue: '5' },
      { key: 'vf', label: 'LED Forward Voltage (V)', type: 'number', defaultValue: '2.0', step: '0.1' },
      { key: 'ma', label: 'LED Current (mA)', type: 'number', defaultValue: '20' },
    ],
    compute: (v) => {
      const r = (num(v.vs) - num(v.vf)) / (Math.max(0.1, num(v.ma)) / 1000);
      return [
        { label: 'Recommended Resistor', value: `${fmt(Math.max(0, r), 0)} Ω`, highlight: true },
        { label: 'Resistor Dissipation', value: `${fmt(((num(v.vs) - num(v.vf)) * num(v.ma)) / 1000, 3)} W` },
      ];
    },
  },
  {
    id: 'linear-interpolation-lerp',
    category: 'utilities',
    title: 'Linear Interpolation (LERP)',
    summary: 'Interpolate value between A and B at progress t (0–1)',
    fields: [
      { key: 'a', label: 'Start (A)', type: 'number', defaultValue: '10' },
      { key: 'b', label: 'End (B)', type: 'number', defaultValue: '50' },
      { key: 't', label: 't (0.0 – 1.0)', type: 'number', defaultValue: '0.35', step: '0.05' },
    ],
    compute: (v) => [{ label: 'Interpolated Value', value: fmt(num(v.a) + (num(v.b) - num(v.a)) * num(v.t), 4), highlight: true }],
  },
];
