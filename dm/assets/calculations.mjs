const integer = (unit, max = 1e7) => ({ unit, min: 1, max, integer:true });
const quantity = (unit, min = 0, max = 1e12) => ({ unit, min, max });
const positive = (unit, max = 1e12) => ({ unit, min:1e-6, max });
const percentage = (positiveOnly = false) => ({ unit:'%', min:positiveOnly ? 0.01 : 0, max:100 });

export const calculators = {
  flow: {
    inputs:{ load:quantity('kW'), delta:positive('K',1000), heat:positive('kJ/(kg·K)',100), density:positive('kg/m³',100_000) },
    formula:'ṁ = Q / (Cp × ΔT); V̇ = ṁ / ρ',
    solve:({load,delta,heat,density}) => {
      const mass = load / (heat * delta);
      return [[mass,'kg/s'],[mass/density*60_000,'L/min'],[mass/density*3600,'m³/h']];
    },
  },
  cdu: {
    inputs:{ load:quantity('kW'), coverage:percentage(), margin:percentage(), rating:positive('kW') },
    formula:'Q = IT × coverage × (1 + margin); N = ceil(Q / rated capacity)',
    solve:({load,coverage,margin,rating}) => {
      const duty = load * coverage / 100 * (1 + margin / 100);
      const ratio = duty/rating;
      const nearest = Math.round(ratio);
      const n = nearest > 0 && Math.abs(ratio-nearest) <= Number.EPSILON*ratio*2 ? nearest : Math.ceil(ratio);
      return [[duty,'kW'],[n,'N'],[n ? n+1 : 0,'N+1'],[n*rating,'kW (N)'],[(n ? n+1 : 0)*rating,'kW (N+1)']];
    },
  },
  rack: {
    inputs:{ servers:integer('units'), power:quantity('kW'), usage:percentage() },
    formula:'P = server count × server kW × utilization; Q ≈ P',
    solve:({servers,power,usage}) => [[servers*power*usage/100,'kW electrical'],[servers*power*usage/100,'kW thermal'],[servers*power,'kW connected load']],
  },
  ups: {
    inputs:{ load:quantity('kW'), minutes:quantity('min',0,1440), efficiency:percentage(true), discharge:percentage(true) },
    formula:'E = P × (minutes / 60) / (efficiency × usable fraction)',
    solve:({load,minutes,efficiency,discharge}) => [[load*(minutes/60)/(efficiency/100)/(discharge/100),'kWh']],
  },
  pue: {
    inputs:{ power:quantity('kW'), pue:quantity('ratio',1,10), hours:quantity('h/year',0,8784) },
    formula:'Eᵢₜ = Pᵢₜ × h; Efacility = Eᵢₜ × PUE; Enon-IT = Efacility − Eᵢₜ',
    solve:({power,pue,hours}) => [[power*hours,'kWh IT'],[power*hours*pue,'kWh facility'],[power*hours*(pue-1),'kWh non-IT']],
  },
  savings: {
    inputs:{ baseline:quantity('kWh/year'), optimized:quantity('kWh/year'), tariff:quantity('currency/kWh'), cost:quantity('currency') },
    formula:'ΔE = Ebaseline − Eoptimized; annual saving = ΔE × tariff; payback = cost / annual saving',
    solve:({baseline,optimized,tariff,cost}) => {
      const saving = (baseline-optimized)*tariff;
      return [[baseline-optimized,'kWh/year'],[saving,'currency/year'],[saving>0 ? cost/saving : null,'years']];
    },
  },
  fov: {
    inputs:{ width:positive('mm'), pixels:integer('px'), target:positive('mm') },
    formula:'Sampling = FOV / pixels; target pixels = target size / sampling',
    solve:({width,pixels,target}) => [[width/pixels,'mm/px'],[target*pixels/width,'px across target']],
  },
  line: {
    inputs:{ speed:quantity('m/s'), pitch:positive('mm/line') },
    formula:'Line rate = (speed × 1,000) / line pitch',
    solve:({speed,pitch}) => [[speed*1000/pitch,'lines/s']],
  },
  throughput: {
    inputs:{ cycle:positive('ms'), stations:integer('stations',1000), availability:percentage() },
    formula:'Throughput = stations × (60,000 / cycle ms) × availability',
    solve:({cycle,stations,availability}) => [[stations*60_000/cycle*availability/100,'parts/min']],
  },
};

export function calculate(key, values) {
  if (!Object.hasOwn(calculators,key)) throw new RangeError('Unknown calculator');
  const calculator = calculators[key];
  for (const [field,{min,max,integer}] of Object.entries(calculator.inputs)) {
    const value = values[field];
    if (!Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value))) throw new RangeError(field);
  }
  return calculator.solve(values);
}
