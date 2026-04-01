import pdfParse from 'pdf-parse';

interface ParsedTransaction {
  date: Date;
  description: string;
  amount: number;
  type: 'purchase' | 'redemption' | 'dividend';
  units: number;
  nav: number;
  fundName: string;
  folioNumber: string;
}

export const parseCAMSStatement = async (buffer: Buffer): Promise<ParsedTransaction[]> => {
  const data = await pdfParse(buffer);
  const text = data.text;
  const transactions: ParsedTransaction[] = [];

  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  let currentFund = '';
  let currentFolio = '';

  for (const line of lines) {
    const folioMatch = line.match(/Folio No[:\s]+([A-Z0-9/]+)/i);
    if (folioMatch) currentFolio = folioMatch[1];

    if (line.includes('Fund') && !line.match(/\d{2}[-/]\d{2}[-/]\d{4}/)) {
      currentFund = line;
    }

    const txnMatch = line.match(/(\d{2}[-/]\d{2}[-/]\d{4})\s+([\w\s]+)\s+([\d,]+\.?\d*)\s+([\d,]+\.?\d*)\s+([\d,]+\.?\d*)/);
    if (txnMatch && currentFund) {
      const [, dateStr, desc, amount, nav, units] = txnMatch;
      const [day, month, year] = dateStr.split(/[-/]/);
      transactions.push({
        date: new Date(`${year}-${month}-${day}`),
        description: desc.trim(),
        amount: parseFloat(amount.replace(/,/g, '')),
        type: desc.toLowerCase().includes('redemption') ? 'redemption' : 'purchase',
        units: parseFloat(units.replace(/,/g, '')),
        nav: parseFloat(nav.replace(/,/g, '')),
        fundName: currentFund,
        folioNumber: currentFolio,
      });
    }
  }

  return transactions;
};

export const parseKFintechStatement = async (buffer: Buffer): Promise<ParsedTransaction[]> => {
  const data = await pdfParse(buffer);
  const text = data.text;
  const transactions: ParsedTransaction[] = [];
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);

  let currentFund = '';
  let currentFolio = '';

  for (const line of lines) {
    const folioMatch = line.match(/Folio[:\s]+([A-Z0-9/]+)/i);
    if (folioMatch) currentFolio = folioMatch[1];

    if (line.match(/^[A-Z]/) && !line.match(/\d{2}[-/]\d{2}[-/]\d{4}/)) {
      currentFund = line;
    }

    const txnMatch = line.match(/(\d{2}[-/]\d{2}[-/]\d{4})\s+([\d,]+\.?\d*)\s+([\d,]+\.?\d*)\s+([\d,]+\.?\d*)/);
    if (txnMatch && currentFund) {
      const [, dateStr, amount, nav, units] = txnMatch;
      const [day, month, year] = dateStr.split(/[-/]/);
      transactions.push({
        date: new Date(`${year}-${month}-${day}`),
        description: 'Purchase',
        amount: parseFloat(amount.replace(/,/g, '')),
        type: 'purchase',
        units: parseFloat(units.replace(/,/g, '')),
        nav: parseFloat(nav.replace(/,/g, '')),
        fundName: currentFund,
        folioNumber: currentFolio,
      });
    }
  }

  return transactions;
};

export const calculateXIRR = (cashflows: { date: Date; amount: number }[]): number => {
  if (cashflows.length < 2) return 0;

  const guess = 0.1;
  let rate = guess;

  for (let i = 0; i < 100; i++) {
    let npv = 0;
    let dnpv = 0;
    const firstDate = cashflows[0].date.getTime();

    for (const cf of cashflows) {
      const t = (cf.date.getTime() - firstDate) / (365 * 24 * 60 * 60 * 1000);
      npv += cf.amount / Math.pow(1 + rate, t);
      dnpv -= (t * cf.amount) / Math.pow(1 + rate, t + 1);
    }

    const newRate = rate - npv / dnpv;
    if (Math.abs(newRate - rate) < 1e-7) return newRate;
    rate = newRate;
  }

  return rate;
};
