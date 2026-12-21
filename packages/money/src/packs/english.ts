// Words printed on statements in English, wherever the bank is. A pack for a country that prints in English starts from these.
import type { Pack } from '../pack.ts';

export const columns: Pack['columns'] = {
  other: ['value date', 'value dt', 'posting date', 'branch', 'branch code', 'init br', 'reward points', 'rewards', 'sr no', 's no', 'sl no', 'category', 'time'],
  mark: ['dr cr', 'cr dr', 'debit credit', 'type', 'transaction type'],
  debit: ['withdrawal', 'withdrawals', 'withdrawal amt', 'debit', 'debits', 'paid out', 'money out', 'payments'],
  credit: ['deposit', 'deposits', 'deposit amt', 'credit', 'credits', 'paid in', 'money in', 'receipts'],
  balance: ['balance', 'closing balance', 'running balance', 'available balance'],
  ref: ['ref', 'ref no', 'reference', 'reference no', 'reference number', 'chq ref no', 'cheque no', 'chq no', 'cheque', 'transaction id', 'utr', 'serno', 'chq ref number'],
  date: ['date', 'txn date', 'tran date', 'transaction date', 'trans date', 'date time'],
  text: ['narration', 'description', 'details', 'particulars', 'transaction details', 'transaction description', 'transaction remarks', 'remarks', 'merchant'],
  amount: ['amount', 'transaction amount', 'billing amount'],
};
export const labels: Pack['labels'] = {
  opening: ['opening balance', 'opening bal', 'balance at start', 'starting balance'],
  closing: ['closing balance', 'closing bal', 'balance at end', 'ending balance'],
  previousDue: ['previous balance', 'previous due', 'previous statement dues', 'previous statement balance', 'last statement balance', 'previous outstanding'],
  totalDue: ['total amount due', 'total payment due', 'total due', 'total dues', 'new balance', 'total outstanding'],
  leastDue: ['minimum amount due', 'minimum payment due', 'minimum due', 'min amount due'],
  dueBy: ['payment due date', 'due date', 'pay by'],
  sent: ['total sent', 'sent', 'total debit', 'total paid'], received: ['total received', 'received', 'total credit'],
  account: ['account no', 'account number', 'a c no', 'account', 'card no', 'card number', 'credit card no', 'card ending', 'account ending', 'iban', 'paid from', 'debited from', 'paid by'],
  holder: ['name', 'account holder', 'customer name', 'cardholder', 'account name', 'statement for'],
  period: ['statement period', 'period', 'statement from', 'from', 'transactions from', 'for the period'],
  currency: ['currency', 'account currency'],
  total: ['total', 'grand total', 'sub total', 'statement summary', 'page total', 'end of statement'],
  forward: ['b f', 'c f', 'brought forward', 'carried forward', 'balance forward'],
  noise: ['page', 'continued', 'this is a computer generated', 'this is a system generated', 'computer generated statement', 'registered office'],
};
