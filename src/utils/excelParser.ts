import * as XLSX from 'xlsx';
import { ProductionData } from '../types/dashboard';

// Normalize keys by removing accents, non-alphanumeric characters and converting to lowercase
const normalizeKey = (key: string) => {
  return String(key)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove accents
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]/g, '')
    .trim();
};

const getVal = (row: any, ...possibleKeys: string[]) => {
  const normalizedPossibleKeys = possibleKeys.map(normalizeKey);
  
  // 1. Try exact matches first (highest priority)
  for (const key in row) {
    const normalizedKeyInRow = normalizeKey(key);
    if (normalizedPossibleKeys.includes(normalizedKeyInRow)) {
      return processValue(row[key]);
    }
  }

  // 2. Try partial matches only for longer keys (to avoid 'A' matching 'Actual')
  for (const key in row) {
    const normalizedKeyInRow = normalizeKey(key);
    const isMatch = normalizedPossibleKeys.some(pk => {
      if (pk.length <= 2) return normalizedKeyInRow === pk; // Strict for 'A', 'P', 'Q'
      return normalizedKeyInRow.includes(pk) || pk.includes(normalizedKeyInRow);
    });

    if (isMatch) {
      return processValue(row[key]);
    }
  }
  return undefined;
};

const processValue = (val: any) => {
  if (val === null || val === undefined || val === '') return undefined;
  
  // Handle Excel dates
  if (val instanceof Date) return val;
  if (typeof val === 'number' && val > 40000 && val < 60000) {
    // Likely an Excel serial date
    const dateObj = XLSX.SSF.parse_date_code(val);
    if (dateObj) {
      return new Date(dateObj.y, dateObj.m - 1, dateObj.d);
    }
  }

  if (typeof val === 'number') return val;
  
  if (typeof val === 'string') {
    let cleanVal = val.replace(/,/g, '').trim();
    const isPercentage = cleanVal.endsWith('%');
    if (isPercentage) {
      cleanVal = cleanVal.slice(0, -1);
    }
    
    const num = Number(cleanVal);
    if (!isNaN(num)) {
      return num;
    }
    return val;
  }
  return val;
};

const getWeekFromDate = (date: any) => {
  if (!date) return undefined;
  let d: Date;
  if (date instanceof Date) {
    d = date;
  } else if (typeof date === 'object' && date.y && date.m && date.d) {
    d = new Date(date.y, date.m - 1, date.d);
  } else {
    return undefined;
  }

  // Monday to Sunday rule (ISO 8601)
  const target = new Date(d.valueOf());
  const dayNr = (d.getDay() + 6) % 7; // 0 is Monday, 6 is Sunday
  target.setDate(target.getDate() - dayNr + 3);
  const firstThursday = target.valueOf();
  target.setMonth(0, 1);
  if (target.getDay() !== 4) {
    target.setMonth(0, 1 + ((4 - target.getDay()) + 7) % 7);
  }
  const weekNum = 1 + Math.ceil((firstThursday - target.valueOf()) / 604800000);
  return `Week ${weekNum}`;
};

export interface ParseResult {
  data: ProductionData[];
  headers: string[];
  sheetNames: string[];
}

export const parseExcelFile = (file: File, sheetIndex: number = 0): Promise<ParseResult> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetNames = workbook.SheetNames;
        const firstSheetName = sheetNames[sheetIndex] || sheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        
        // Get all rows as arrays to find the header row
        const rows = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' }) as any[][];
        
        if (!rows || rows.length === 0) {
          resolve({ data: [], headers: [], sheetNames });
          return;
        }

        // Find the header row (the first row that contains "Week" or "Tuần")
        let headerRowIndex = -1;
        for (let i = 0; i < Math.min(rows.length, 50); i++) {
          const row = rows[i];
          if (row && row.some(cell => {
            const s = normalizeKey(String(cell));
            return s === 'week' || s === 'tuan' || s === 'wk';
          })) {
            headerRowIndex = i;
            break;
          }
        }

        // If no "Week" header found, try to find any row with numeric data and assume the row above is header
        if (headerRowIndex === -1) {
          for (let i = 1; i < Math.min(rows.length, 20); i++) {
            if (rows[i].some(cell => typeof cell === 'number')) {
              headerRowIndex = i - 1;
              break;
            }
          }
        }

        if (headerRowIndex === -1) headerRowIndex = 0;

        const headers = rows[headerRowIndex].map(h => String(h).trim()).filter(h => h !== '');
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { range: headerRowIndex, defval: '' });

        const mappedData: ProductionData[] = jsonData
          .filter((row: any) => {
            // Filter out empty rows or "Total" rows
            const weekVal = String(getVal(row, 'Week', 'Tuần', 'Wk') || '');
            return weekVal !== '' && !weekVal.toLowerCase().includes('total') && !weekVal.toLowerCase().includes('tổng');
          })
          .map((row: any) => {
            const dateVal = getVal(row, 'Date', 'Ngày');
            const weekFromDate = getWeekFromDate(dateVal);
            let weekLabel = getVal(row, 'Week', 'Tuần', 'Wk', 'No') || weekFromDate || 'N/A';
            
            // Ensure weekLabel is a string
            if (weekLabel instanceof Date) {
              weekLabel = `Week ${getWeekFromDate(weekLabel)?.replace(/\D/g, '') || '?'}`;
            } else if (typeof weekLabel === 'object') {
              weekLabel = String(weekLabel);
            }

            return {
              week: String(weekLabel),
              // Production
              injectionOutput: getVal(row, 'Injection Output', 'InjectionOutput', 'Output Injection', 'Sản lượng ép', 'Output ép'),
              blowingOutput: getVal(row, 'Blowing Output', 'BlowingOutput', 'Output Blowing', 'Sản lượng thổi', 'Output thổi'),
              slRolling: getVal(row, 'SL Rolling', 'SLRolling', 'Rolling', 'Sản lượng Rolling'),
              slPo: getVal(row, 'SL PO', 'SLPO', 'PO', 'Sản lượng PO'),
              slBudget: getVal(row, 'SL Budget', 'SLBudget', 'Budget', 'Ngân sách'),
              slActual: getVal(row, 'SL Actual', 'SLActual', 'Actual', 'Thực tế'),
              // Headcount
              directHeadcount: getVal(row, 'Direct Headcount', 'DirectHeadcount', 'Direct', 'Trực tiếp'),
              outsourceHeadcount: getVal(row, 'Outsource Headcount', 'OutsourceHeadcount', 'Outsource', 'Thuê ngoài'),
              totalEmployees: getVal(row, 'Total Employees', 'TotalEmployees', 'Total HC', 'Tổng nhân sự'),
              targetProductionHeadcount: getVal(row, 'Target Production Headcount', 'TargetProductionHeadcount', 'Target HC', 'Mục tiêu nhân sự'),
              onWorkEmployees: getVal(row, 'On-work Employees', 'OnWorkEmployees', 'On Work', 'Nhân sự làm việc'),
              prodHeadcount: getVal(row, 'Production Headcount', 'Prod Headcount', 'Nhân sự sản xuất'),
              // Machines
              injectionMachines: getVal(row, 'Injection Machines', 'InjectionMachines', 'MC Injection', 'Máy ép'),
              blowingMachines: getVal(row, 'Blowing Machines', 'BlowingMachines', 'MC Blowing', 'Máy thổi'),
              targetMachines: getVal(row, 'Target Machines', 'TargetMachines', 'Target MC', 'Mục tiêu máy'),
              runningMachines: getVal(row, 'Running Machines', 'RunningMachines', 'Running MC', 'Máy đang chạy'),
              // Utilization
              machineUtilizationPercent: getVal(row, 'Machine Utilization', 'Utilization', 'Util', 'Hiệu suất máy'),
              utilizationTargetPercent: getVal(row, 'Utilization Target', 'Util Target', 'Mục tiêu hiệu suất'),
              // Electricity
              avgElectricityConsumptionRate: getVal(row, 'Electricity Consumption Rate', 'Elec Rate', 'Tỷ lệ điện'),
              sumOfElectricity: getVal(row, 'Sum of Electricity', 'Total Electricity', 'Sum Elec', 'Tổng điện'),
              electricityTarget: getVal(row, 'Electricity Target', 'Elec Target', 'Mục tiêu điện'),
              // OEE
              avgOeePercent: getVal(row, 'OEE', 'Average OEE', 'Hiệu suất OEE'),
              oeeTarget: getVal(row, 'OEE Target', 'Mục tiêu OEE'),
              // A, P, Q
              avgA: getVal(row, 'Average of A', 'Avg A', 'A'),
              aTarget: getVal(row, 'A Target'),
              avgP: getVal(row, 'Average of P', 'Avg P', 'P'),
              pTarget: getVal(row, 'P Target'),
              avgQ: getVal(row, 'Average of Q', 'Avg Q', 'Q'),
              qTarget: getVal(row, 'Q Target'),
              // Downtime
              sumUnplannedDowntime: getVal(row, 'Unplanned Downtime', 'Downtime', 'Thời gian dừng máy'),
              avgDowntimePerMachine: getVal(row, 'Downtime per Machine', 'Dừng máy trung bình'),
              // NG Rate
              avgProductionNgRate: getVal(row, 'Production NG Rate', 'NG Rate', 'Tỷ lệ phế phẩm'),
              ngRateTarget: getVal(row, 'NG Rate Target', 'Mục tiêu phế phẩm'),
              blowingNgRate: getVal(row, 'Blowing NG Rate', 'Tỷ lệ phế thổi'),
              injectionNgRate: getVal(row, 'Injection NG Rate', 'Tỷ lệ phế ép'),
              // Inventory
              daysInventoryOutstanding: getVal(row, 'Days Inventory Outstanding', 'DIO', 'Số ngày tồn kho'),
              semiFgInventory: getVal(row, 'Semi FG Inventory', 'Semi FG', 'Tồn kho bán thành phẩm'),
              semiFgDioTarget: getVal(row, 'Semi FG DIO Target'),
              fgInventory: getVal(row, 'FG Inventory', 'FG', 'Tồn kho thành phẩm'),
              resinInventory: getVal(row, 'Resin Inventory', 'Resin', 'Tồn kho nhựa'),
              fgInventoryLimit: getVal(row, 'FG Inventory Limit'),
              // Material
              regrindInventory: getVal(row, 'Regrind Inventory', 'Regrind', 'Tồn kho nhựa tái chế'),
              regrindUsagePercent: getVal(row, 'Regrind Usage', 'Regrind %', 'Tỷ lệ dùng nhựa tái chế'),
              regrindInventoryTarget: getVal(row, 'Regrind Inventory Target'),
              // Delivery
              otifPercent: getVal(row, 'OTIF', 'OTIF %', 'Giao hàng đúng hạn'),
              otifTarget: getVal(row, 'OTIF Target'),
            } as ProductionData;
          });

        resolve({ data: mappedData, headers, sheetNames });
      } catch (error) {
        reject(error);
      }
    };
    reader.onerror = (error) => reject(error);
    reader.readAsArrayBuffer(file);
  });
};
