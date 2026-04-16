export interface ProductionData {
  week: string | number;
  // Production
  injectionOutput?: number;
  blowingOutput?: number;
  slRolling?: number;
  slPo?: number;
  slBudget?: number;
  slActual?: number;
  // Headcount
  directHeadcount?: number;
  outsourceHeadcount?: number;
  totalEmployees?: number;
  targetProductionHeadcount?: number;
  onWorkEmployees?: number;
  prodHeadcount?: number;
  // Machines
  injectionMachines?: number;
  blowingMachines?: number;
  targetMachines?: number;
  runningMachines?: number;
  // Utilization
  machineUtilizationPercent?: number;
  utilizationTargetPercent?: number;
  // Electricity
  avgElectricityConsumptionRate?: number;
  sumOfElectricity?: number;
  electricityTarget?: number;
  // OEE
  avgOeePercent?: number;
  oeeTarget?: number;
  // A, P, Q
  avgA?: number;
  aTarget?: number;
  avgP?: number;
  pTarget?: number;
  avgQ?: number;
  qTarget?: number;
  // Downtime
  sumUnplannedDowntime?: number;
  avgDowntimePerMachine?: number;
  // NG Rate
  avgProductionNgRate?: number;
  ngRateTarget?: number;
  blowingNgRate?: number;
  injectionNgRate?: number;
  // Inventory
  daysInventoryOutstanding?: number;
  semiFgInventory?: number;
  semiFgDioTarget?: number;
  fgInventory?: number;
  resinInventory?: number;
  fgInventoryLimit?: number;
  // Material
  regrindInventory?: number;
  regrindUsagePercent?: number;
  regrindInventoryTarget?: number;
  // Delivery
  otifPercent?: number;
  otifTarget?: number;
}

export type SectionKey = 'PRODUCTION' | 'QUALITY_ENERGY' | 'PRODUCTION_LOSS' | 'INVENTORY' | 'MATERIAL' | 'DELIVERY';
