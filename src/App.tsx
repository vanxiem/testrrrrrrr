/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useCallback } from 'react';
import { Upload, Filter, LayoutDashboard, ChevronRight, FileSpreadsheet, AlertCircle, CheckCheck, FilterX } from 'lucide-react';
import { ProductionData } from './types/dashboard';
import { parseExcelFile } from './utils/excelParser';
import ChartCard from './components/ChartCard';
import { cn } from './lib/utils';

const COLORS = {
  bar: '#2dd4bf', // Teal 400
  line: '#a855f7', // Purple 500
  target: '#ef4444', // Red 500
  secondaryBar: '#0d9488', // Teal 600
  secondaryLine: '#7c3aed', // Violet 600
  tertiaryLine: '#ec4899', // Pink 500
};

export default function App() {
  const [data, setData] = useState<ProductionData[]>([]);
  const [selectedWeeks, setSelectedWeeks] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detectedHeaders, setDetectedHeaders] = useState<string[]>([]);
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [currentSheetIndex, setCurrentSheetIndex] = useState(0);
  const [currentFile, setCurrentFile] = useState<File | null>(null);

  const processFile = useCallback(async (file: File, sheetIndex: number = 0) => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await parseExcelFile(file, sheetIndex);
      console.log('Parse Result:', result);
      
      setSheetNames(result.sheetNames);
      setDetectedHeaders(result.headers);
      setCurrentSheetIndex(sheetIndex);

      if (result.data.length === 0) {
        setError('The selected sheet appears to be empty or has no readable data.');
        setIsLoading(false);
        return;
      }

      // Check if we have at least some valid data (not just N/A weeks)
      const validData = result.data.filter(d => d.week !== 'N/A');
      if (validData.length === 0) {
        console.warn('No valid week column found. Rows:', result.data);
        setError('Could not find a "Week" column in this sheet. Please ensure your file has a column named "Week" or "Tuần".');
        setIsLoading(false);
        return;
      }

      setData(result.data);
      
      // Default select all weeks
      const allWeeks = Array.from(new Set(result.data.map(d => String(d.week))));
      setSelectedWeeks(allWeeks);
    } catch (err) {
      console.error('Error parsing excel:', err);
      setError(`Error: ${err instanceof Error ? err.message : 'Failed to parse Excel file'}`);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setCurrentFile(file);
    processFile(file, 0);
  };

  const handleSheetChange = (index: number) => {
    if (currentFile) {
      processFile(currentFile, index);
    }
  };

  const filteredData = useMemo(() => {
    return data.filter(d => selectedWeeks.includes(String(d.week)));
  }, [data, selectedWeeks]);

  const allWeeks = useMemo(() => {
    return Array.from(new Set(data.map(d => String(d.week)))).sort((a: string, b: string) => {
      // Try to sort numerically if possible (e.g., "Week 1", "Week 2")
      const numA = parseInt(a.replace(/\D/g, ''));
      const numB = parseInt(b.replace(/\D/g, ''));
      if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
      return a.localeCompare(b);
    });
  }, [data]);

  const toggleWeek = (week: string) => {
    setSelectedWeeks(prev => 
      prev.includes(week) ? prev.filter(w => w !== week) : [...prev, week]
    );
  };

  const selectAllWeeks = () => setSelectedWeeks(allWeeks);
  const deselectAllWeeks = () => setSelectedWeeks([]);

  const loadSampleData = () => {
    const sample: ProductionData[] = Array.from({ length: 10 }, (_, i) => {
      const isWeek8 = (i + 1) === 8;
      return {
        week: `Week ${i + 1}`,
        injectionOutput: isWeek8 ? 0 : 5000 + Math.random() * 2000,
        blowingOutput: isWeek8 ? 0 : 4000 + Math.random() * 2000,
        slRolling: isWeek8 ? 0 : 4500 + Math.random() * 1000,
        slPo: isWeek8 ? 0 : 4800 + Math.random() * 1000,
        slBudget: 5000,
        slActual: isWeek8 ? 0 : 5200 + Math.random() * 500,
        directHeadcount: isWeek8 ? 0 : 150,
        outsourceHeadcount: isWeek8 ? 0 : 50,
        totalEmployees: isWeek8 ? 0 : 200,
        targetProductionHeadcount: 190,
        onWorkEmployees: isWeek8 ? 0 : 185,
        prodHeadcount: isWeek8 ? 0 : 170,
        injectionMachines: isWeek8 ? 0 : 20,
        blowingMachines: isWeek8 ? 0 : 15,
        targetMachines: 35,
        runningMachines: isWeek8 ? 0 : 32,
        machineUtilizationPercent: isWeek8 ? 0 : 85 + Math.random() * 10,
        utilizationTargetPercent: 90,
        avgElectricityConsumptionRate: isWeek8 ? 0 : 0.45 + Math.random() * 0.1,
        sumOfElectricity: isWeek8 ? 0 : 12000 + Math.random() * 2000,
        electricityTarget: 13000,
        avgOeePercent: isWeek8 ? 0 : 75 + Math.random() * 15,
        oeeTarget: 80,
        avgA: isWeek8 ? 0 : 90 + Math.random() * 5,
        aTarget: 95,
        avgP: isWeek8 ? 0 : 85 + Math.random() * 10,
        pTarget: 90,
        avgQ: isWeek8 ? 0 : 98 + Math.random() * 2,
        qTarget: 99,
        sumUnplannedDowntime: isWeek8 ? 0 : 120 + Math.random() * 100,
        avgDowntimePerMachine: isWeek8 ? 0 : 5 + Math.random() * 5,
        avgProductionNgRate: isWeek8 ? 0 : 2 + Math.random() * 2,
        ngRateTarget: 1.5,
        blowingNgRate: isWeek8 ? 0 : 1.8 + Math.random() * 1,
        injectionNgRate: isWeek8 ? 0 : 2.2 + Math.random() * 1,
        daysInventoryOutstanding: 12 + Math.random() * 5,
        semiFgInventory: 50000 + Math.random() * 10000,
        semiFgDioTarget: 10,
        fgInventory: 30000 + Math.random() * 5000,
        resinInventory: 15000 + Math.random() * 3000,
        fgInventoryLimit: 40000,
        regrindInventory: 2000 + Math.random() * 500,
        regrindUsagePercent: 15 + Math.random() * 5,
        regrindInventoryTarget: 2500,
        otifPercent: isWeek8 ? 0 : 92 + Math.random() * 7,
        otifTarget: 95,
      };
    });
    setData(sample);
    setSelectedWeeks(sample.map(d => String(d.week)));
    setDetectedHeaders([]);
    setSheetNames([]);
    setError(null);
  };

  return (
    <div className="flex h-screen bg-slate-50 font-sans text-slate-900 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-72 bg-white border-r border-slate-200 flex flex-col shadow-sm z-10">
        <div className="p-6 border-bottom border-slate-100 overflow-y-auto custom-scrollbar">
          <div className="flex items-center gap-2 mb-8">
            <div className="p-2 bg-teal-500 rounded-lg text-white">
              <LayoutDashboard size={20} />
            </div>
            <h1 className="font-bold text-lg tracking-tight">DTBD OPS</h1>
          </div>

          <div className="space-y-6">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
                Data Source
              </label>
              <div className="space-y-3">
                <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50 transition-colors group">
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <Upload className="w-8 h-8 mb-3 text-slate-400 group-hover:text-teal-500 transition-colors" />
                    <p className="text-xs text-slate-500 font-medium">Upload Excel (.xlsx)</p>
                  </div>
                  <input type="file" className="hidden" accept=".xlsx" onChange={handleFileUpload} />
                </label>
                
                {sheetNames.length > 1 && (
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Select Sheet</label>
                    <select 
                      value={currentSheetIndex}
                      onChange={(e) => handleSheetChange(Number(e.target.value))}
                      className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-teal-500 outline-none"
                    >
                      {sheetNames.map((name, idx) => (
                        <option key={idx} value={idx}>{name}</option>
                      ))}
                    </select>
                  </div>
                )}

                <button 
                  onClick={loadSampleData}
                  className="w-full py-2 px-4 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  <FileSpreadsheet size={14} />
                  Load Sample Data
                </button>
              </div>
            </div>

            {data.length > 0 && (
              <div className="border-t border-slate-100 pt-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-800">Week</h3>
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={selectAllWeeks} 
                      title="Select All"
                      className="p-1 text-slate-500 hover:text-teal-600 hover:bg-slate-100 rounded transition-colors"
                    >
                      <CheckCheck size={16} />
                    </button>
                    <button 
                      onClick={deselectAllWeeks} 
                      title="Clear Filter"
                      className="p-1 text-slate-500 hover:text-red-500 hover:bg-slate-100 rounded transition-colors"
                    >
                      <FilterX size={16} />
                    </button>
                  </div>
                </div>
                
                <div className="grid grid-cols-4 gap-2 max-h-[400px] overflow-y-auto pr-1 custom-scrollbar">
                  {allWeeks.map(week => {
                    const isSelected = selectedWeeks.includes(week);
                    // Extract just the number if it's "Week X"
                    const displayLabel = week.replace(/\D/g, '') || week;
                    
                    return (
                      <button
                        key={week}
                        onClick={() => toggleWeek(week)}
                        className={cn(
                          "h-8 flex items-center justify-center text-xs font-semibold rounded border transition-all",
                          isSelected 
                            ? "bg-[#94aedb] border-[#5a78af] text-slate-900 shadow-sm" 
                            : "bg-[#e2e8f3] border-[#cbd5e1] text-slate-500 hover:bg-[#d1dceb]"
                        )}
                      >
                        {displayLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
        
        <div className="mt-auto p-6 border-t border-slate-100">
          <div className="flex items-center gap-3 text-slate-400">
            <AlertCircle size={16} />
            <span className="text-xs font-medium italic">2026 Operation Data</span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-8 custom-scrollbar">
        <header className="mb-10">
          <div className="flex items-center gap-2 text-slate-400 text-sm mb-2">
            <span>Dashboard</span>
            <ChevronRight size={14} />
            <span className="text-slate-900 font-medium">Operation Analysis</span>
          </div>
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            DTBD OPERATION DASHBOARD - 2026
          </h2>
          {data.length === 0 && !isLoading && (
            <div className="mt-12 flex flex-col items-center justify-center p-20 bg-white rounded-2xl border border-slate-200 shadow-sm">
              <FileSpreadsheet size={64} className="text-slate-200 mb-4" />
              <h3 className="text-xl font-bold text-slate-800 mb-2">No Data Loaded</h3>
              <p className="text-slate-500 text-center max-w-md mb-6">
                Please upload an Excel file containing production data or use sample data to see the dashboard.
              </p>
              <button 
                onClick={loadSampleData}
                className="px-6 py-3 bg-teal-500 hover:bg-teal-600 text-white font-bold rounded-xl transition-all shadow-lg shadow-teal-500/20 flex items-center gap-2"
              >
                <LayoutDashboard size={18} />
                Try with Sample Data
              </button>
            </div>
          )}
          {isLoading && (
            <div className="mt-12 flex flex-col items-center justify-center p-20">
              <div className="w-12 h-12 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mb-4"></div>
              <p className="text-slate-500 font-medium">Processing your data...</p>
            </div>
          )}
          {error && (
            <div className="mt-6 p-4 bg-red-50 border border-red-100 rounded-xl flex items-center gap-3 text-red-600">
              <AlertCircle size={20} />
              <p className="text-sm font-medium">{error}</p>
            </div>
          )}
        </header>

        {data.length > 0 && (
          <div className="space-y-12 pb-20">
            {/* Raw Data Preview for Debugging */}
            <details className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
              <summary className="p-4 cursor-pointer font-bold text-slate-700 hover:bg-slate-50 transition-colors flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileSpreadsheet size={18} className="text-teal-500" />
                  Bảng kiểm tra dữ liệu (Raw Data Table)
                </div>
                <div className="flex items-center gap-4">
                  <div className="hidden md:flex items-center gap-2 px-3 py-1 bg-teal-50 rounded-full">
                    <span className="text-[10px] text-teal-600 font-bold uppercase">Rows:</span>
                    <span className="text-[10px] text-teal-700 font-bold">{data.length}</span>
                  </div>
                  {detectedHeaders.length > 0 && (
                    <div className="hidden md:flex items-center gap-2 px-3 py-1 bg-slate-100 rounded-full">
                      <span className="text-[10px] text-slate-400 font-bold uppercase">Headers Found:</span>
                      <span className="text-[10px] text-slate-600 font-medium truncate max-w-[200px]">
                        {detectedHeaders.join(', ')}
                      </span>
                    </div>
                  )}
                  <span className="text-xs font-normal text-slate-400">Nhấn để xem chi tiết</span>
                </div>
              </summary>
              <div className="overflow-x-auto p-4 border-t border-slate-100">
                <table className="w-full text-[10px] text-left border-collapse min-w-[1200px]">
                  <thead>
                    <tr className="bg-slate-50">
                      <th className="p-2 border border-slate-200 sticky left-0 bg-slate-50 z-10">Week</th>
                      <th className="p-2 border border-slate-200 bg-teal-50">Inj. Output</th>
                      <th className="p-2 border border-slate-200 bg-teal-50">Blow. Output</th>
                      <th className="p-2 border border-slate-200">SL Rolling</th>
                      <th className="p-2 border border-slate-200">SL PO</th>
                      <th className="p-2 border border-slate-200">SL Budget</th>
                      <th className="p-2 border border-slate-200">SL Actual</th>
                      <th className="p-2 border border-slate-200 bg-purple-50">OEE %</th>
                      <th className="p-2 border border-slate-200 bg-purple-50">A %</th>
                      <th className="p-2 border border-slate-200 bg-purple-50">P %</th>
                      <th className="p-2 border border-slate-200 bg-purple-50">Q %</th>
                      <th className="p-2 border border-slate-200 bg-red-50">NG Rate %</th>
                      <th className="p-2 border border-slate-200">Downtime</th>
                      <th className="p-2 border border-slate-200">OTIF %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.map((d, i) => (
                      <tr key={i} className={cn("hover:bg-slate-50", !selectedWeeks.includes(String(d.week)) && "opacity-40")}>
                        <td className="p-2 border border-slate-200 font-bold sticky left-0 bg-white z-10">{String(d.week)}</td>
                        <td className="p-2 border border-slate-200">{typeof d.injectionOutput === 'number' ? d.injectionOutput.toLocaleString('vi-VN') : String(d.injectionOutput ?? '-')}</td>
                        <td className="p-2 border border-slate-200">{typeof d.blowingOutput === 'number' ? d.blowingOutput.toLocaleString('vi-VN') : String(d.blowingOutput ?? '-')}</td>
                        <td className="p-2 border border-slate-200">{typeof d.slRolling === 'number' ? d.slRolling.toLocaleString('vi-VN') : String(d.slRolling ?? '-')}</td>
                        <td className="p-2 border border-slate-200">{typeof d.slPo === 'number' ? d.slPo.toLocaleString('vi-VN') : String(d.slPo ?? '-')}</td>
                        <td className="p-2 border border-slate-200">{typeof d.slBudget === 'number' ? d.slBudget.toLocaleString('vi-VN') : String(d.slBudget ?? '-')}</td>
                        <td className="p-2 border border-slate-200">{typeof d.slActual === 'number' ? d.slActual.toLocaleString('vi-VN') : String(d.slActual ?? '-')}</td>
                        <td className="p-2 border border-slate-200 font-medium text-purple-700">
                          {typeof d.avgOeePercent === 'number' ? `${d.avgOeePercent.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%` : String(d.avgOeePercent ?? '-')}
                        </td>
                        <td className="p-2 border border-slate-200">
                          {typeof d.avgA === 'number' ? `${d.avgA.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%` : String(d.avgA ?? '-')}
                        </td>
                        <td className="p-2 border border-slate-200">
                          {typeof d.avgP === 'number' ? `${d.avgP.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%` : String(d.avgP ?? '-')}
                        </td>
                        <td className="p-2 border border-slate-200">
                          {typeof d.avgQ === 'number' ? `${d.avgQ.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%` : String(d.avgQ ?? '-')}
                        </td>
                        <td className="p-2 border border-slate-200 font-medium text-red-600">
                          {typeof d.avgProductionNgRate === 'number' ? `${d.avgProductionNgRate.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%` : String(d.avgProductionNgRate ?? '-')}
                        </td>
                        <td className="p-2 border border-slate-200">{typeof d.sumUnplannedDowntime === 'number' ? d.sumUnplannedDowntime.toLocaleString('vi-VN') : String(d.sumUnplannedDowntime ?? '-')}</td>
                        <td className="p-2 border border-slate-200">
                          {typeof d.otifPercent === 'number' ? `${d.otifPercent.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%` : String(d.otifPercent ?? '-')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>

            {filteredData.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-20 bg-white rounded-2xl border border-slate-200 shadow-sm">
                <Filter size={48} className="text-slate-200 mb-4" />
                <h3 className="text-xl font-bold text-slate-800 mb-2">No Weeks Selected</h3>
                <p className="text-slate-500 text-center max-w-md mb-6">
                  Please select at least one week from the sidebar to see the charts.
                </p>
                <button 
                  onClick={selectAllWeeks}
                  className="px-6 py-2 bg-teal-500 hover:bg-teal-600 text-white font-bold rounded-lg transition-all"
                >
                  Select All Weeks
                </button>
              </div>
            ) : (
              <>
                {/* Section 1: PRODUCTION */}
            <section>
              <div className="flex items-center gap-4 mb-6">
                <h3 className="text-lg font-bold text-slate-800 uppercase tracking-widest">PHẦN 1 – PRODUCTION</h3>
                <div className="h-px flex-1 bg-slate-200"></div>
              </div>
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <ChartCard 
                  title="VOLUME"
                  data={filteredData}
                  bars={[
                    { key: 'injectionOutput', name: 'Sum of Injection output', color: '#00f2ff', stackId: 'v' },
                    { key: 'blowingOutput', name: 'Sum of Blowing output', color: '#f58231', stackId: 'v' },
                  ]}
                  lines={[
                    { key: 'slBudget', name: 'Sum of SL Ngân sách', color: '#a5a5a5', strokeDasharray: '5 5' },
                    { key: 'slRolling', name: 'Sum of SL Rolling', color: '#ffc000', strokeDasharray: '3 3' },
                    { key: 'slPo', name: 'Sum of SL PO', color: '#4472c4' },
                    { key: 'slActual', name: 'Sum of SL Thực tế', color: '#70ad47', hideLine: true, dotSize: 2 },
                  ]}
                />
                <ChartCard 
                  title="HEADCOUNT"
                  data={filteredData}
                  bars={[
                    { key: 'directHeadcount', name: 'Average of Prod HC ee\'s', color: '#00f2ff', stackId: 'h' },
                    { key: 'outsourceHeadcount', name: 'Average of Outsource', color: '#e600e6', stackId: 'h' },
                  ]}
                  lines={[
                    { key: 'targetProductionHeadcount', name: 'Average of Target prod headcount', color: '#ff0000' },
                    { key: 'prodHeadcount', name: 'Average of Prod headcount', color: '#00f2ff', hideLine: true, dotType: 'square', dotSize: 4 },
                    { key: 'totalEmployees', name: 'Average of Total ee\'s', color: '#4472c4', strokeDasharray: '5 5', dotType: 'diamond', dotSize: 4, showLabels: true },
                    { key: 'onWorkEmployees', name: 'Average of On-work ee\'s', color: '#7030a0', strokeDasharray: '3 3' },
                  ]}
                />
                <ChartCard 
                  title="MACHINES"
                  data={filteredData}
                  bars={[
                    { key: 'injectionMachines', name: 'Injection Machines', color: COLORS.bar },
                    { key: 'blowingMachines', name: 'Blowing Machines', color: COLORS.secondaryBar },
                  ]}
                  lines={[
                    { key: 'targetMachines', name: 'Target Machines', color: COLORS.target },
                    { key: 'runningMachines', name: 'Running Machines', color: COLORS.line },
                  ]}
                />
                <ChartCard 
                  title="UTILIZATION"
                  data={filteredData}
                  isPercentage
                  bars={[
                    { key: 'machineUtilizationPercent', name: 'Machine Utilization %', color: COLORS.bar },
                  ]}
                  lines={[
                    { key: 'utilizationTargetPercent', name: 'Utilization Target %', color: COLORS.target },
                  ]}
                />
              </div>
            </section>

            {/* Section 2: QUALITY & ENERGY */}
            <section>
              <div className="flex items-center gap-4 mb-6">
                <h3 className="text-lg font-bold text-slate-800 uppercase tracking-widest">PHẦN 2 – QUALITY & ENERGY</h3>
                <div className="h-px flex-1 bg-slate-200"></div>
              </div>
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <ChartCard 
                  title="ELECTRICITY"
                  data={filteredData}
                  bars={[
                    { key: 'avgElectricityConsumptionRate', name: 'Avg Consumption Rate', color: COLORS.bar },
                  ]}
                  lines={[
                    { key: 'sumOfElectricity', name: 'Sum of Electricity', color: COLORS.line },
                    { key: 'electricityTarget', name: 'Electricity Target', color: COLORS.target },
                  ]}
                />
                <ChartCard 
                  title="OEE"
                  data={filteredData}
                  isPercentage
                  bars={[
                    { key: 'avgOeePercent', name: 'Average OEE %', color: COLORS.bar },
                  ]}
                  lines={[
                    { key: 'oeeTarget', name: 'OEE Target', color: COLORS.target },
                  ]}
                />
                <ChartCard 
                  title="A"
                  data={filteredData}
                  bars={[
                    { key: 'avgA', name: 'Average of A', color: COLORS.bar },
                  ]}
                  lines={[
                    { key: 'aTarget', name: 'A Target', color: COLORS.target },
                  ]}
                />
                <ChartCard 
                  title="P"
                  data={filteredData}
                  bars={[
                    { key: 'avgP', name: 'Average of P', color: COLORS.bar },
                  ]}
                  lines={[
                    { key: 'pTarget', name: 'P Target', color: COLORS.target },
                  ]}
                />
                <ChartCard 
                  title="Q"
                  data={filteredData}
                  bars={[
                    { key: 'avgQ', name: 'Average of Q', color: COLORS.bar },
                  ]}
                  lines={[
                    { key: 'qTarget', name: 'Q Target', color: COLORS.target },
                  ]}
                />
              </div>
            </section>

            {/* Section 3: PRODUCTION LOSS */}
            <section>
              <div className="flex items-center gap-4 mb-6">
                <h3 className="text-lg font-bold text-slate-800 uppercase tracking-widest">PHẦN 3 – PRODUCTION LOSS</h3>
                <div className="h-px flex-1 bg-slate-200"></div>
              </div>
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <ChartCard 
                  title="DOWNTIME"
                  data={filteredData}
                  bars={[
                    { key: 'sumUnplannedDowntime', name: 'Sum of Unplanned Downtime', color: COLORS.bar },
                  ]}
                  lines={[
                    { key: 'avgDowntimePerMachine', name: 'Avg Downtime per Machine', color: COLORS.line },
                  ]}
                />
                <ChartCard 
                  title="NG RATE"
                  data={filteredData}
                  isPercentage
                  bars={[
                    { key: 'avgProductionNgRate', name: 'Average Production NG Rate', color: COLORS.bar },
                  ]}
                  lines={[
                    { key: 'ngRateTarget', name: 'NG Rate Target', color: COLORS.target },
                    { key: 'blowingNgRate', name: 'Blowing NG Rate', color: COLORS.line },
                    { key: 'injectionNgRate', name: 'Injection NG Rate', color: COLORS.secondaryLine },
                  ]}
                />
              </div>
            </section>

            {/* Section 4: INVENTORY */}
            <section>
              <div className="flex items-center gap-4 mb-6">
                <h3 className="text-lg font-bold text-slate-800 uppercase tracking-widest">PHẦN 4 – INVENTORY</h3>
                <div className="h-px flex-1 bg-slate-200"></div>
              </div>
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <ChartCard 
                  title="SEMI-FG INVENTORY"
                  data={filteredData}
                  bars={[
                    { key: 'daysInventoryOutstanding', name: 'Days Inventory Outstanding', color: COLORS.bar },
                  ]}
                  lines={[
                    { key: 'semiFgInventory', name: 'Semi FG Inventory', color: COLORS.line },
                    { key: 'semiFgDioTarget', name: 'Semi FG DIO Target', color: COLORS.target },
                  ]}
                />
                <ChartCard 
                  title="FG & RESIN INVENTORY"
                  data={filteredData}
                  bars={[
                    { key: 'fgInventory', name: 'FG Inventory', color: COLORS.bar },
                  ]}
                  lines={[
                    { key: 'resinInventory', name: 'Resin Inventory', color: COLORS.line },
                    { key: 'fgInventoryLimit', name: 'FG Inventory Limit', color: COLORS.target },
                  ]}
                />
              </div>
            </section>

            {/* Section 5: MATERIAL */}
            <section>
              <div className="flex items-center gap-4 mb-6">
                <h3 className="text-lg font-bold text-slate-800 uppercase tracking-widest">PHẦN 5 – MATERIAL</h3>
                <div className="h-px flex-1 bg-slate-200"></div>
              </div>
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <ChartCard 
                  title="REGRIND"
                  data={filteredData}
                  bars={[
                    { key: 'regrindInventory', name: 'Regrind Inventory', color: COLORS.bar },
                  ]}
                  lines={[
                    { key: 'regrindUsagePercent', name: 'Regrind Usage %', color: COLORS.line },
                    { key: 'regrindInventoryTarget', name: 'Regrind Inventory Target', color: COLORS.target },
                  ]}
                />
              </div>
            </section>

            {/* Section 6: DELIVERY */}
            <section>
              <div className="flex items-center gap-4 mb-6">
                <h3 className="text-lg font-bold text-slate-800 uppercase tracking-widest">PHẦN 6 – DELIVERY</h3>
                <div className="h-px flex-1 bg-slate-200"></div>
              </div>
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <ChartCard 
                  title="OTIF"
                  data={filteredData}
                  isPercentage
                  bars={[
                    { key: 'otifPercent', name: 'OTIF %', color: COLORS.bar },
                  ]}
                  lines={[
                    { key: 'otifTarget', name: 'OTIF Target', color: COLORS.target },
                  ]}
                />
              </div>
            </section>
          </>
        )}
      </div>
    )}
  </main>
</div>
  );
}
